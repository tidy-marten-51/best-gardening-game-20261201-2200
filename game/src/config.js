// Hillside Harvest — every tuning number, colour and crop in one place.
// The garden is a 1280x720 canvas: a top bar (calendar, coins, water), a left
// seed pouch, a right harvest basket and market, and three terraces of beds
// between them. No rule below depends on the window size.

export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;

/** A day lasts this long in real seconds before the sun sets on its own. */
export const DAY_SECONDS = 75;
/** Days in each season; a year is four seasons, then the final score. */
export const DAYS_PER_SEASON = 10;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
/** Every 5th day the market comes to the hill and pays double for one crop. */
export const MARKET_EVERY_DAYS = 5;

/** The watering can holds this many pours; the pond refills it for free. */
export const CAN_CAPACITY = 10;
/** Moisture a plot loses each night, and what one pour adds. */
export const MOISTURE_DRAIN_PER_DAY = 25;
export const MOISTURE_PER_POUR = 55;
/** Compost raises a plot's fertility by one, to this ceiling. */
export const MAX_FERTILITY = 3;
export const COMPOST_PRICE = 6;
/** Starting purse and the seeds the gardener begins with. */
export const START_COINS = 24;
export const START_SEEDS = { radish: 4, lettuce: 3, tomato: 2, sunflower: 2, pumpkin: 1, turnip: 2 };

/**
 * The crops. `days` is how many watered, in-season days a seed needs to ripen;
 * `season` is the season that rewards it (growth x1.25, and the market pays
 * double for it on market days); `price` is what one seed costs, `sell` what
 * one harvest sells for, `regrow` how many extra fruits a plant bears after
 * its first harvest (tomatoes keep fruiting, the rest are pulled up).
 */
export const CROPS = {
  radish: {
    key: 'radish', name: 'Radish', days: 2, season: 0, price: 2, sell: 5,
    regrow: 0, sprout: '#7ec850', leaf: '#3f9e3a', fruit: '#e2492f',
    blurb: 'Fast and sure — ready in 2 days, any season.',
  },
  lettuce: {
    key: 'lettuce', name: 'Lettuce', days: 3, season: 0, price: 3, sell: 8,
    regrow: 0, sprout: '#8fd45e', leaf: '#57b24a', fruit: '#a8d94e',
    blurb: 'Spring leaves — best while the hill is green.',
  },
  sunflower: {
    key: 'sunflower', name: 'Sunflower', days: 3, season: 1, price: 4, sell: 10,
    regrow: 0, sprout: '#8fd45e', leaf: '#3f9e3a', fruit: '#f2b705',
    blurb: 'Summer gold — tall, bright, and quick to sell.',
  },
  tomato: {
    key: 'tomato', name: 'Tomato', days: 5, season: 1, price: 5, sell: 9,
    regrow: 2, sprout: '#7ec850', leaf: '#2f7d32', fruit: '#d9261c',
    blurb: 'Slow to start, then fruits twice more.',
  },
  pumpkin: {
    key: 'pumpkin', name: 'Pumpkin', days: 6, season: 2, price: 6, sell: 22,
    regrow: 0, sprout: '#8fd45e', leaf: '#2f7d32', fruit: '#e8821e',
    blurb: 'The autumn prize — six days, worth the wait.',
  },
  turnip: {
    key: 'turnip', name: 'Turnip', days: 4, season: 3, price: 3, sell: 9,
    regrow: 0, sprout: '#9fd47a', leaf: '#4a7d8c', fruit: '#e8e0c8',
    blurb: 'Hardy roots — the only crop that loves winter.',
  },
};
export const CROP_ORDER = ['radish', 'lettuce', 'sunflower', 'tomato', 'pumpkin', 'turnip'];

/** Three terraces, six beds each: 18 plots a gardener can work. */
export const TERRACES = 3;
export const BEDS_PER_TERRACE = 6;
export const PLOT_COUNT = TERRACES * BEDS_PER_TERRACE;

/** Growth bands a crop passes through, by progress 0..1, with the stage name. */
export const STAGES = [
  { until: 0.01, name: 'seed' },
  { until: 0.3, name: 'sprout' },
  { until: 0.65, name: 'growing' },
  { until: 0.999, name: 'budding' },
  { until: 2, name: 'ripe' },
];

/** The hillside's palette, one sky and grass per season. */
export const SEASON_STYLE = [
  { sky: '#bfe6f2', skyTop: '#8ecfe8', grass: '#7cc46a', hill: '#5da84f', name: 'Spring' },
  { sky: '#a8dcf5', skyTop: '#5fb8e8', grass: '#69b84e', hill: '#4c9a3e', name: 'Summer' },
  { sky: '#f2d3a0', skyTop: '#e8a85c', grass: '#b59a4a', hill: '#8f7a35', name: 'Autumn' },
  { sky: '#dfe9f2', skyTop: '#a9c2d8', grass: '#a8b8a0', hill: '#7d8f74', name: 'Winter' },
];

/** Layout rectangles, in canvas pixels. */
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 62 },
  seedPanel: { x: 0, y: 62, w: 178, h: 658 },
  marketPanel: { x: 1102, y: 62, w: 178, h: 658 },
  garden: { x: 178, y: 62, w: 924, h: 658 },
  pond: { x: 222, y: 596, w: 150, h: 92 },
};
