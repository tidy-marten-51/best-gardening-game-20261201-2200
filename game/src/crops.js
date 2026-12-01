// What a crop is and how it grows: its stages, its season, and the daily
// growth a plot gives it. A crop grows from progress 0 (a seed) to 1 (ripe);
// water, season and soil decide how fast each day carries it.
import { CROPS, STAGES } from './config.js';

/** The crop definition for `key`, or null for an unknown key. */
export function cropDef(key) {
  return CROPS[key] ?? null;
}

/** The growth stage name for a crop at `progress` (0..1). */
export function stageName(progress) {
  for (const stage of STAGES) {
    if (progress < stage.until) return stage.name;
  }
  return 'ripe';
}

/** True when the crop is ripe and ready to pick. */
export function isRipe(progress) {
  return progress >= 1;
}

/** True when this crop is in its favourite season. */
export function inSeason(cropKey, season) {
  const def = cropDef(cropKey);
  return def !== null && def.season === season;
}

/**
 * How much of the way to ripe a crop travels in one day on a plot with
 * `moisture` (0..100) and `fertility` (0..3), in `season`.
 * Thirsty soil crawls, a favourite season hurries, rich soil helps a little.
 */
export function dailyGrowth(cropKey, moisture, fertility, season) {
  const def = cropDef(cropKey);
  if (def === null) return 0;
  const water = moisture >= 50 ? 1 : moisture >= 20 ? 0.6 : 0.25;
  const seasonFactor = def.season === season ? 1.25 : season === 3 && def.season !== 3 ? 0.5 : 0.85;
  const soil = 1 + 0.15 * fertility;
  return (1 / def.days) * water * seasonFactor * soil;
}

/** The price one harvest of this crop sells for today (market day doubles the season's star). */
export function sellPrice(cropKey, season, marketDay, demandKey) {
  const def = cropDef(cropKey);
  if (def === null) return 0;
  let price = def.sell;
  if (marketDay && cropKey === demandKey) price *= 2;
  if (def.season === season) price += 1;
  return price;
}
