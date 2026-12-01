// Hillside Harvest's rules and state: 18 beds on three terraces, a seed pouch,
// a harvest basket, a watering can, and a year of four ten-day seasons.
// Water and soil carry between days; the market comes every fifth day and pays
// double for the season's star crop; the year ends after winter's tenth day.
import {
  CAN_CAPACITY, COMPOST_PRICE, CROP_ORDER, CROPS, DAYS_PER_SEASON, DAY_SECONDS,
  MARKET_EVERY_DAYS, MAX_FERTILITY, MOISTURE_DRAIN_PER_DAY, MOISTURE_PER_POUR,
  PLOT_COUNT, SEASONS, START_COINS, START_SEEDS,
} from './config.js';
import { dailyGrowth, isRipe, sellPrice } from './crops.js';
import { pick } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_DAY_END = 1 << 0;
export const EVENT_SEASON = 1 << 1;
export const EVENT_YEAR_END = 1 << 2;
export const EVENT_MARKET = 1 << 3;
export const EVENT_RAIN = 1 << 4;

/** The tool in the gardener's hand: plant, water, or harvest. */
export const TOOL_PLANT = 'plant';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';

/** One bed: a crop (or none), how far it has grown, its water and its soil. */
function freshPlot() {
  return { crop: null, progress: 0, regrowsLeft: 0, moisture: 40, fertility: 0 };
}

/** A fresh garden: the purse, the pouch, an empty basket and a full can. */
export function createWorld(random) {
  const state = {
    random,
    plots: Array.from({ length: PLOT_COUNT }, freshPlot),
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROP_ORDER.map((key) => [key, 0])),
    coins: START_COINS,
    compost: 1,
    can: CAN_CAPACITY,
    day: 1,
    season: 0,
    dayInSeason: 1,
    dayClock: 0,
    totalHarvested: 0,
    totalEarned: 0,
    soldToday: 0,
    rainToday: false,
    over: false,
    started: false,
    paused: false,
    message: '',
    messageUntil: 0,
  };
  state.demand = demandFor(state);
  return { state, random };
}

/** The crop the market wants most this season: the season's star crop. */
export function demandFor(state) {
  const star = CROP_ORDER.find((key) => CROPS[key].season === state.season);
  return star ?? 'radish';
}

/** True on the days the market comes to the hill. */
export function isMarketDay(state) {
  return state.day % MARKET_EVERY_DAYS === 0;
}

/** The season's name, and the day number inside the year. */
export function seasonName(state) {
  return SEASONS[state.season];
}

export function yearDay(state) {
  return state.season * DAYS_PER_SEASON + state.dayInSeason;
}

/** A short line for the gardener, shown until `until` seconds of play time. */
function say(state, text, seconds) {
  state.message = text;
  state.messageUntil = state.dayClock + seconds;
}

/** Plant the selected seed in plot `index`. Returns false when it cannot. */
export function plantSeed(world, index, cropKey) {
  const state = world.state;
  const plot = state.plots[index];
  if (plot === null || plot.crop !== null) return false;
  if ((state.seeds[cropKey] ?? 0) <= 0) {
    say(state, `No ${CROPS[cropKey].name} seeds left — buy more in the pouch`, 3);
    return false;
  }
  state.seeds[cropKey] -= 1;
  plot.crop = cropKey;
  plot.progress = 0;
  plot.regrowsLeft = CROPS[cropKey].regrow;
  return true;
}

/** Pour the can on plot `index`. Returns false when the can is empty. */
export function waterPlot(world, index) {
  const state = world.state;
  if (state.can <= 0) {
    say(state, 'The can is empty — dip it in the pond to refill', 3);
    return false;
  }
  state.can -= 1;
  const plot = state.plots[index];
  plot.moisture = Math.min(100, plot.moisture + MOISTURE_PER_POUR);
  return true;
}

/** Dip the can in the pond: a full can, free, as often as the gardener likes. */
export function refillCan(world) {
  world.state.can = CAN_CAPACITY;
  return true;
}

/** Spread compost on a plot: richer soil, faster growth, until the next harvest. */
export function compostPlot(world, index) {
  const state = world.state;
  const plot = state.plots[index];
  if (state.compost <= 0) {
    say(state, 'No compost left — buy a bag for 6 coins', 3);
    return false;
  }
  if (plot.fertility >= MAX_FERTILITY) return false;
  state.compost -= 1;
  plot.fertility += 1;
  return true;
}

/** Buy one seed of `cropKey` from the pouch shop. */
export function buySeed(world, cropKey) {
  const state = world.state;
  const def = CROPS[cropKey];
  if (def === undefined || state.coins < def.price) return false;
  state.coins -= def.price;
  state.seeds[cropKey] = (state.seeds[cropKey] ?? 0) + 1;
  return true;
}

/** Buy a bag of compost for the soil. */
export function buyCompost(world) {
  const state = world.state;
  if (state.coins < COMPOST_PRICE) return false;
  state.coins -= COMPOST_PRICE;
  state.compost += 1;
  return true;
}

/**
 * Pick a ripe crop. Tomatoes fruit again from the same plant; the rest are
 * pulled up, the bed losing one fertility to the harvest.
 */
export function harvestPlot(world, index) {
  const state = world.state;
  const plot = state.plots[index];
  if (plot === null || plot.crop === null || !isRipe(plot.progress)) return false;
  const key = plot.crop;
  state.harvest[key] += 1;
  state.totalHarvested += 1;
  if (plot.regrowsLeft > 0) {
    plot.regrowsLeft -= 1;
    plot.progress = 0.55;
  } else {
    plot.crop = null;
    plot.progress = 0;
    plot.regrowsLeft = 0;
    plot.fertility = Math.max(0, plot.fertility - 1);
  }
  return true;
}

/** Sell the whole harvest basket at today's prices. */
export function sellHarvest(world) {
  const state = world.state;
  const market = isMarketDay(state);
  let earned = 0;
  let sold = 0;
  for (const key of CROP_ORDER) {
    const count = state.harvest[key];
    if (count === 0) continue;
    const price = sellPrice(key, state.season, market, state.demand);
    earned += count * price;
    sold += count;
    state.harvest[key] = 0;
  }
  if (sold === 0) {
    say(state, 'The basket is empty — harvest something ripe first', 3);
    return 0;
  }
  state.coins += earned;
  state.totalEarned += earned;
  state.soldToday = earned;
  say(state, `Sold ${sold} crops for ${earned} coins${market ? ' — market day!' : ''}`, 4);
  return earned;
}

/** Roll the weather for the coming day: one day in five brings rain. */
function rollRain(world) {
  const state = world.state;
  state.rainToday = world.random() < 0.2;
  if (state.rainToday) {
    for (const plot of state.plots) plot.moisture = Math.min(100, plot.moisture + 40);
  }
  return state.rainToday;
}

/**
 * End the day: every crop grows by what its water, season and soil allow,
 * the beds dry a little, and the calendar turns. A season turns every tenth
 * day; the year ends after winter's tenth day.
 */
export function endDay(world) {
  const state = world.state;
  if (state.over) return EVENT_NONE;
  let events = EVENT_DAY_END;
  for (const plot of state.plots) {
    if (plot.crop !== null) {
      plot.progress = Math.min(1, plot.progress + dailyGrowth(plot.crop, plot.moisture, plot.fertility, state.season));
    }
    plot.moisture = Math.max(0, plot.moisture - MOISTURE_DRAIN_PER_DAY);
  }
  state.day += 1;
  state.dayInSeason += 1;
  state.dayClock = 0;
  state.soldToday = 0;
  if (state.dayInSeason > DAYS_PER_SEASON) {
    state.dayInSeason = 1;
    state.season += 1;
    events |= EVENT_SEASON;
    if (state.season >= SEASONS.length) {
      state.season = SEASONS.length - 1;
      state.day = SEASONS.length * DAYS_PER_SEASON;
      state.over = true;
      events |= EVENT_YEAR_END;
      return events;
    }
    state.demand = demandFor(state);
    say(state, `${seasonName(state)} has come to the hillside`, 4);
  }
  if (rollRain(world)) events |= EVENT_RAIN;
  if (isMarketDay(state)) {
    events |= EVENT_MARKET;
    say(state, `Market day! ${CROPS[state.demand].name} pays double today`, 4);
  }
  return events;
}

/** Advance the world by `dt` seconds of play: the day clock and its sunset. */
export function stepWorld(world, dt) {
  const state = world.state;
  if (!state.started || state.over || state.paused) return EVENT_NONE;
  state.dayClock += dt;
  if (state.dayClock >= DAY_SECONDS) return endDay(world);
  return EVENT_NONE;
}

/** Start a fresh year from the title screen. */
export function startGame(world) {
  const fresh = createWorld(world.random);
  world.state = fresh.state;
  world.state.started = true;
}

/** Count the beds holding a crop at each stage, for the playtest and shots. */
export function countStages(state) {
  const counts = { seed: 0, sprout: 0, growing: 0, budding: 0, ripe: 0, empty: 0 };
  for (const plot of state.plots) {
    if (plot.crop === null) counts.empty += 1;
    else if (plot.progress >= 1) counts.ripe += 1;
    else if (plot.progress >= 0.65) counts.budding += 1;
    else if (plot.progress >= 0.3) counts.growing += 1;
    else if (plot.progress > 0.01) counts.sprout += 1;
    else counts.seed += 1;
  }
  return counts;
}
