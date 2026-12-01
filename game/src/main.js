// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and the year's end.
//
// ?seed=N fixes the garden. ?shot=start|play|market|end (with &seed=N) stages
// that scene instead of running the loop, paints it and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import {
  buyCompost, buySeed, compostPlot, createWorld, endDay, harvestPlot,
  plantSeed, refillCan, sellHarvest, startGame, stepWorld, waterPlot,
  EVENT_MARKET, EVENT_SEASON, EVENT_YEAR_END, TOOL_HARVEST, TOOL_PLANT, TOOL_WATER,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART,
  clickAction, createInput, readActions, setZones, zoneAt,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
/** How long the can stays tilted after a pour, in seconds. */
const POUR_SECONDS = 0.6;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const input = createInput();

let screen = SCREEN_TITLE;
let time = 0;
let pourUntil = 0;
let hoverPlot = -1;

/** What the player should be doing right now, as one short line. */
function hintFor(state) {
  if (state.over) return '';
  const ripe = state.plots.findIndex((p) => p.crop !== null && p.progress >= 1);
  if (ripe >= 0) return 'Something is ripe — press H and click it to pick it';
  if (state.can === 0) return 'The can is empty — click the pond to refill it';
  const dry = state.plots.findIndex((p) => p.crop !== null && p.moisture < 20);
  if (dry >= 0) return 'A bed is thirsty — press W and click it to water';
  const empty = state.plots.findIndex((p) => p.crop === null);
  if (empty >= 0 && (state.seeds[input.seedKey] ?? 0) > 0) return 'An empty bed waits — click it to plant';
  if (isMarketDay(state)) return 'Market day! Sell the basket while prices are doubled';
  return 'Water the beds, and press Enter when the day is done';
}

/** Work one click: a zone's button, or the bed under the pointer. */
function applyClick(state) {
  const action = clickAction(input);
  if (action === null) return;
  audio.unlock();
  if (screen === SCREEN_TITLE) {
    if (action.kind === 'start') {
      startGame(world);
      screen = SCREEN_PLAY;
      audio.dayEnd();
    }
    return;
  }
  if (screen === SCREEN_PAUSED) {
    if (action.kind === 'resume') {
      state.paused = false;
      screen = SCREEN_PLAY;
    }
    return;
  }
  if (screen === SCREEN_OVER) {
    if (action.kind === 'restart') restart();
    return;
  }
  switch (action.kind) {
    case 'plot': {
      const index = action.index;
      const plot = state.plots[index];
      if (input.tool === TOOL_WATER) {
        if (waterPlot(world, index)) {
          pourUntil = time + POUR_SECONDS;
          audio.water();
        } else audio.error();
      } else if (input.tool === TOOL_HARVEST) {
        if (harvestPlot(world, index)) audio.harvest();
        else if (plot.crop !== null && plot.progress < 1) audio.error();
        else if (plot.crop === null) audio.error();
      } else if (plot.crop === null) {
        if (plantSeed(world, index, input.seedKey)) audio.plant();
        else audio.error();
      } else if ((state.compost ?? 0) > 0 && plot.fertility < 3) {
        if (compostPlot(world, index)) audio.plant();
      }
      break;
    }
    case 'pond':
      refillCan(world);
      audio.water();
      break;
    case 'seed':
      input.seedKey = action.seedKey;
      input.tool = TOOL_PLANT;
      break;
    case 'buySeed':
      if (buySeed(world, action.seedKey)) audio.coin();
      else audio.error();
      break;
    case 'tool':
      input.tool = action.tool;
      break;
    case 'buyCompost':
      if (buyCompost(world)) audio.coin();
      else audio.error();
      break;
    case 'sell':
      if (sellHarvest(world) > 0) audio.coin();
      else audio.error();
      break;
    case 'endDay':
      finishDay();
      break;
    default:
      break;
  }
}

/** End the day: the crops grow overnight, the calendar turns, sounds answer. */
function finishDay() {
  const events = endDay(world);
  audio.dayEnd();
  if (events & EVENT_SEASON) audio.season();
  if (events & EVENT_YEAR_END) screen = SCREEN_OVER;
}

/** Start a fresh year from the final screen. */
function restart() {
  startGame(world);
  screen = SCREEN_PLAY;
  audio.dayEnd();
}

/** Space waters the hovered bed; Enter ends the day. */
function applyKeys(state, actions) {
  if (actions & ACTION_MUTE) {
    const muted = audio.toggleMute();
    state.message = muted ? 'Sound off — press M to hear the garden again' : 'Sound on';
    state.messageUntil = state.dayClock + 2;
  }
  if (screen === SCREEN_TITLE) {
    if (actions & ACTION_END_DAY) {
      startGame(world);
      screen = SCREEN_PLAY;
      audio.dayEnd();
    }
    return;
  }
  if (screen === SCREEN_OVER) {
    if (actions & ACTION_RESTART) restart();
    return;
  }
  if (actions & ACTION_PAUSE) {
    state.paused = !state.paused;
    screen = state.paused ? SCREEN_PAUSED : SCREEN_PLAY;
    return;
  }
  if (state.paused) return;
  if (actions & ACTION_END_DAY) finishDay();
  if (actions & ACTION_CONFIRM && hoverPlot >= 0) {
    if (waterPlot(world, hoverPlot)) {
      pourUntil = time + POUR_SECONDS;
      audio.water();
    } else audio.error();
  }
}

/** One frame: read the keys, work the click, step the world, paint it. */
function frame(now) {
  const dt = Math.min(MAX_FRAME, (now - frame.last) / 1000 || 0);
  frame.last = now;
  time += dt;
  const state = world.state;
  const pressed = new Set();
  for (const key of input.keys) pressed.add(key);
  input.keys.clear();
  const actions = readActions(input, pressed);
  applyKeys(state, actions);
  applyClick(state);
  const events = stepWorld(world, dt);
  if (events & EVENT_SEASON) audio.season();
  if (events & EVENT_YEAR_END) screen = SCREEN_OVER;
  if (events & EVENT_MARKET) audio.coin();

  const zone = zoneAt(input, input.mouse.x, input.mouse.y);
  hoverPlot = zone !== null && zone.kind === 'plot' ? zone.index : -1;
  const ui = {
    screen,
    hover: hoverPlot,
    tool: input.tool,
    seedKey: input.seedKey,
    hint: screen === SCREEN_PLAY ? hintFor(state) : '',
    pouring: time < pourUntil,
  };
  const zones = renderer.draw(state, ui, time);
  setZones(input, zones);
  status.textContent = `Hillside Harvest, day ${state.day} of ${state.season === 0 ? 'spring' : state.season === 1 ? 'summer' : state.season === 2 ? 'autumn' : 'winter'}, ${state.coins} coins, ${state.totalHarvested} crops picked.`;
  requestAnimationFrame(frame);
}
frame.last = performance.now();

/** Translate a page point into canvas pixels (the canvas scales to fit). */
function toCanvas(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = toCanvas(event);
  input.mouse.x = p.x;
  input.mouse.y = p.y;
  input.mouse.inside = true;
});
canvas.addEventListener('pointerdown', (event) => {
  const p = toCanvas(event);
  input.mouse.x = p.x;
  input.mouse.y = p.y;
  input.clicked = true;
  audio.unlock();
});
window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  input.keys.add(event.key);
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault();
});
window.addEventListener('blur', () => input.keys.clear());

/** A staged scene paints once and flags itself ready for its screenshot. */
function runShot(name) {
  const scene = stageShot(name, world);
  screen = scene.screen;
  const state = world.state;
  const ui = {
    screen,
    hover: name === 'play' ? 7 : -1,
    tool: name === 'play' ? TOOL_WATER : TOOL_PLANT,
    seedKey: 'pumpkin',
    hint: name === 'play' ? 'The beds are thirsty — press W and click to water' : '',
    pouring: name === 'play',
  };
  const zones = renderer.draw(state, ui, 2.4);
  setZones(input, zones);
  renderer.draw(state, ui, 2.4);
  window.__shotReady = true;
}

if (shot !== null) runShot(shot);
else requestAnimationFrame(frame);

// A small handle for the local playtest (and nothing else): the world, so a
// test can read the beds, the purse and the basket after driving the game
// with real clicks and keys.
window.__hillside = { world, endDay, plantSeed, waterPlot, harvestPlot };
