// The screenshot scenes behind ?shot=start|play|market|end. Each one plays the
// real rules forward from a fresh garden — planting, watering and ending days
// through the world's own functions — so the frame is what a real game looks
// like, and the same seed always stages the same frame.
import { CAN_CAPACITY } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import {
  buySeed, compostPlot, endDay, harvestPlot, isMarketDay, plantSeed, refillCan,
  sellHarvest, startGame, waterPlot,
} from './world.js';

/** Plant a row of crops and water them, the way a gardener would. */
function plantRow(world, terrace, crops) {
  for (let bed = 0; bed < crops.length; bed += 1) {
    const index = terrace * 6 + bed;
    plantSeed(world, index, crops[bed]);
    waterPlot(world, index);
  }
}

/** Water every planted bed once, refilling the can at the pond as needed. */
function waterAll(world) {
  const state = world.state;
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].crop === null) continue;
    if (state.can <= 0) refillCan(world);
    waterPlot(world, i);
  }
}

/** Pick every ripe crop on the hill. */
function harvestAll(world) {
  const state = world.state;
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].crop !== null && state.plots[i].progress >= 1) harvestPlot(world, i);
  }
}

/** Run `days` of garden life: water in the morning, end the day at dusk. */
function liveDays(world, days) {
  for (let d = 0; d < days; d += 1) {
    waterAll(world);
    endDay(world);
  }
}

/** A full working day: water, pick what ripened, sell on market days, sleep. */
function workDay(world) {
  waterAll(world);
  harvestAll(world);
  if (isMarketDay(world.state)) sellHarvest(world);
  endDay(world);
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: a spring morning, the first seeds just sprouting. play: a summer
 * day with beds at every stage, the basket filling and the can in hand.
 * market: autumn market day, pumpkins ripe and the stall paying double.
 * end: the year's last evening, the final score on screen.
 */
export function stageShot(name, world) {
  startGame(world);
  const state = world.state;
  if (name === 'play' || name === 'market' || name === 'end') {
    // Spring: radishes and lettuce go in first, then the summer crops.
    plantRow(world, 0, ['radish', 'radish', 'lettuce', 'lettuce', 'radish', 'lettuce']);
    plantRow(world, 1, ['sunflower', 'tomato', 'tomato', 'sunflower', 'radish', 'lettuce']);
    compostPlot(world, 7);
    compostPlot(world, 8);
    liveDays(world, 2);
    plantRow(world, 2, ['pumpkin', 'pumpkin', 'turnip', 'tomato', 'sunflower', 'pumpkin']);
    liveDays(world, 3);
    harvestPlot(world, 0);
    harvestPlot(world, 1);
    harvestPlot(world, 6);
    waterAll(world);
    // The cover shows a gardener mid-day: a stocked pouch and a full can.
    state.seeds = { radish: 3, lettuce: 2, sunflower: 2, tomato: 1, pumpkin: 1, turnip: 2 };
    state.can = CAN_CAPACITY;
    state.message = '';
    state.messageUntil = 0;
  }
  if (name === 'market' || name === 'end') {
    // Into autumn: keep gardening until a market day in the pumpkin season,
    // so the stall is paying double for the season's star crop.
    let guard = 0;
    while (!(isMarketDay(state) && state.season === 2) && guard < 40) {
      waterAll(world);
      endDay(world);
      guard += 1;
    }
    waterAll(world);
    harvestPlot(world, 2);
    harvestPlot(world, 3);
    sellHarvest(world);
    buySeed(world, 'pumpkin');
    buySeed(world, 'pumpkin');
    state.can = CAN_CAPACITY;
  }
  if (name === 'end') {
    // To the year's last evening, working every day like a real gardener,
    // then the final score.
    let guard = 0;
    while (!state.over && guard < 40) {
      workDay(world);
      guard += 1;
    }
    harvestAll(world);
    sellHarvest(world);
    return { screen: SCREEN_OVER };
  }
  if (name === 'play' || name === 'market') return { screen: SCREEN_PLAY };
  // start: a fresh spring garden, the first sprouts showing.
  plantRow(world, 0, ['radish', 'lettuce', 'radish', 'lettuce', 'radish', 'lettuce']);
  plantRow(world, 1, ['sunflower', 'tomato', 'tomato', 'sunflower', 'radish', 'lettuce']);
  liveDays(world, 1);
  state.message = '';
  state.messageUntil = 0;
  return { screen: SCREEN_TITLE };
}
