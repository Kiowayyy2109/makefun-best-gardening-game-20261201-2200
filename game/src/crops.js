// crops.js — crop definitions and per-plot growth rules for Verdant Acres.
// One crop type knows its seed price, sell price, days to mature and the
// season it loves; a plot holds one crop plus its growth, water and weed state.

export const CROP_ORDER = ['carrot', 'tomato', 'pumpkin', 'sunflower'];

export const CROPS = {
  carrot: {
    key: 'carrot',
    name: 'Carrot',
    seedPrice: 5,
    sellPrice: 12,
    growDays: 3,
    season: 'Spring',
    leaf: '#3f9e3f',
    fruit: '#ff7a2f',
    blurb: 'Quick and hardy. Loves Spring.',
  },
  tomato: {
    key: 'tomato',
    name: 'Tomato',
    seedPrice: 8,
    sellPrice: 20,
    growDays: 4,
    season: 'Summer',
    leaf: '#2f8f2f',
    fruit: '#e5322d',
    blurb: 'Steady earner. Loves Summer.',
  },
  pumpkin: {
    key: 'pumpkin',
    name: 'Pumpkin',
    seedPrice: 12,
    sellPrice: 35,
    growDays: 6,
    season: 'Autumn',
    leaf: '#3d7a2a',
    fruit: '#ff8c1a',
    blurb: 'Slow but pays big. Loves Autumn.',
  },
  sunflower: {
    key: 'sunflower',
    name: 'Sunflower',
    seedPrice: 10,
    sellPrice: 28,
    growDays: 5,
    season: 'Summer',
    leaf: '#4a8f2f',
    fruit: '#ffd23e',
    blurb: 'Tall and bright. Loves Summer.',
  },
};

/** An empty plot: no crop, no growth, dry soil, no weed. */
export function newPlot() {
  return { crop: null, growth: 0, watered: false, weed: false };
}

/** Growth stage of a plot: 0 empty, 1 seed, 2 sprout, 3 growing, 4 ripe, 5 overripe. */
export function stageOf(plot) {
  if (!plot.crop) return 0;
  const def = CROPS[plot.crop];
  const g = plot.growth;
  if (g < 1) return 1;
  if (g < 2) return 2;
  if (g < def.growDays) return 3;
  if (g < def.growDays + 2) return 4;
  return 5;
}

/** True when a plot holds a crop ready to pick (ripe or overripe). */
export function isRipe(plot) {
  const s = stageOf(plot);
  return s === 4 || s === 5;
}

/** Coins a harvest of this plot pays: overripe crops fetch half price. */
export function harvestValue(plot) {
  if (!plot.crop || !isRipe(plot)) return 0;
  const def = CROPS[plot.crop];
  return stageOf(plot) === 5 ? Math.floor(def.sellPrice / 2) : def.sellPrice;
}

/**
 * Advance one plot by one in-game day. Watered soil grows a full day
 * (faster in the crop's favourite season); dry soil creeps. Water is spent.
 */
export function growPlot(plot, seasonName) {
  if (!plot.crop) return;
  const def = CROPS[plot.crop];
  if (plot.watered) {
    plot.growth += seasonName === def.season ? 1.6 : 1.0;
  } else {
    plot.growth += 0.35;
  }
  plot.watered = false;
}

/** Plant a seed in an empty, weed-free plot. Returns true when planted. */
export function plantSeed(plot, cropKey) {
  if (plot.crop || plot.weed) return false;
  plot.crop = cropKey;
  plot.growth = 0;
  plot.watered = false;
  return true;
}

/** Clear a plot back to bare soil (used after harvest or clearing a weed). */
export function clearPlot(plot) {
  plot.crop = null;
  plot.growth = 0;
  plot.watered = false;
  plot.weed = false;
}
