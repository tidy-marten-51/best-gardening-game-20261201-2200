// Keyboard and mouse for the garden: the pointer hovers the beds, clicks work
// them, number keys pick seeds, and Enter ends the day. Click zones are
// registered by the renderer (one rectangle per button, packet and plot) and
// looked up here, so input never has to know where anything is drawn.
import { CROP_ORDER } from './config.js';
import { TOOL_HARVEST, TOOL_PLANT, TOOL_WATER } from './world.js';

export const ACTION_NONE = 0;
export const ACTION_CONFIRM = 1 << 0;
export const ACTION_END_DAY = 1 << 1;
export const ACTION_PAUSE = 1 << 2;
export const ACTION_MUTE = 1 << 3;
export const ACTION_RESTART = 1 << 4;

/** The tool the gardener holds, and the seed packet picked for planting. */
export function createInput() {
  return {
    mouse: { x: 0, y: 0, inside: false },
    clicked: false,
    tool: TOOL_PLANT,
    seedKey: 'radish',
    zones: [],
    keys: new Set(),
  };
}

/** Replace the click zones for this frame (plots, packets, buttons). */
export function setZones(input, zones) {
  input.zones = zones;
}

/** The zone under the pointer, if any. */
export function zoneAt(input, x, y) {
  for (const zone of input.zones) {
    if (x >= zone.x && x < zone.x + zone.w && y >= zone.y && y < zone.y + zone.h) return zone;
  }
  return null;
}

/**
 * Read one frame of keys: returns the actions pressed this frame and updates
 * the held tool and seed. Number keys 1-6 pick a seed packet (and the trowel);
 * W picks the watering can, H the harvest basket; Space waters the hovered
 * bed, Enter ends the day, P pauses, M mutes, R restarts at the final screen.
 */
export function readActions(input, pressed) {
  let actions = ACTION_NONE;
  for (const key of pressed) {
    if (key === 'Enter' || key === ' ') {
      if (key === 'Enter') actions |= ACTION_END_DAY;
      else actions |= ACTION_CONFIRM;
    } else if (key === 'p' || key === 'P' || key === 'Escape') actions |= ACTION_PAUSE;
    else if (key === 'm' || key === 'M') actions |= ACTION_MUTE;
    else if (key === 'r' || key === 'R') actions |= ACTION_RESTART;
    else if (key === 'w' || key === 'W') input.tool = TOOL_WATER;
    else if (key === 'h' || key === 'H') input.tool = TOOL_HARVEST;
    else if (key >= '1' && key <= '6') {
      const cropKey = CROP_ORDER[Number(key) - 1];
      if (cropKey !== undefined) {
        input.seedKey = cropKey;
        input.tool = TOOL_PLANT;
      }
    }
  }
  return actions;
}

/**
 * What a click does: the zone it lands on, or the bed under the pointer when
 * it lands on open garden. Returns { kind, ... } or null when it lands on
 * nothing the game answers to.
 */
export function clickAction(input) {
  if (!input.clicked) return null;
  input.clicked = false;
  const zone = zoneAt(input, input.mouse.x, input.mouse.y);
  if (zone !== null) return zone;
  return null;
}
