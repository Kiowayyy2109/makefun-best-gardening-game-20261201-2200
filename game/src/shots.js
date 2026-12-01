// shots.js — deterministic scene presets for the entry's screenshots.
// ?shot=<name>&seed=1 builds the exact garden each screenshot needs, so the
// four images show the game at its best: spring planting, summer watering,
// autumn harvest and the end-of-year summary. These are only starting
// states; the game underneath is the same playable game.

import { newPlot } from './crops.js';

/** Fill plots from a layout: [cropKey, growth, watered] per plot index. */
function layPlots(state, layout) {
  state.plots = state.plots.map(() => newPlot());
  for (const [idx, crop, growth, watered] of layout) {
    const p = state.plots[idx];
    p.crop = crop;
    p.growth = growth;
    p.watered = !!watered;
  }
}

/** Apply a named shot preset to a fresh state. Returns true when known. */
export function applyShot(state, name) {
  if (name === 'spring-planting') {
    state.day = 3;
    state.coins = 40;
    state.seeds = { carrot: 6, tomato: 4, pumpkin: 2, sunflower: 3 };
    state.harvest = { carrot: 0, tomato: 0, pumpkin: 0, sunflower: 0 };
    state.water = 10;
    state.player.tool = 'carrot';
    state.player.col = 2;
    state.player.row = 0;
    layPlots(state, [
      [0, 'carrot', 0.2, false],
      [1, 'carrot', 0.4, true],
      [2, 'carrot', 1.2, true],
      [3, 'tomato', 0.3, false],
      [6, 'carrot', 1.6, true],
      [7, 'tomato', 1.1, false],
      [8, 'sunflower', 0.5, true],
      [12, 'carrot', 1.8, false],
      [13, 'tomato', 0.8, true],
    ]);
    state.plots[18].weed = true;
    state.plots[20].weed = true;
    state.message = 'Spring planting — sow seeds, water the beds!';
    return true;
  }
  if (name === 'summer-watering') {
    state.day = 12;
    state.coins = 68;
    state.seeds = { carrot: 3, tomato: 5, pumpkin: 1, sunflower: 2 };
    state.harvest = { carrot: 4, tomato: 2, pumpkin: 0, sunflower: 1 };
    state.water = 7;
    state.player.tool = 'water';
    state.player.col = 3;
    state.player.row = 1;
    layPlots(state, [
      [0, 'tomato', 1.4, true],
      [1, 'tomato', 2.6, false],
      [2, 'sunflower', 3.4, true],
      [3, 'carrot', 2.8, true],
      [4, 'tomato', 4.2, false],
      [6, 'carrot', 1.2, true],
      [7, 'sunflower', 2.2, true],
      [8, 'tomato', 3.8, true],
      [9, 'pumpkin', 2.4, false],
      [12, 'carrot', 2.9, true],
      [13, 'sunflower', 4.6, true],
      [14, 'tomato', 1.8, false],
      [18, 'pumpkin', 4.8, true],
      [19, 'carrot', 1.6, true],
      [20, 'sunflower', 1.1, false],
    ]);
    state.plots[5].weed = true;
    // A burst of water droplets over the plot under the player.
    const rect = { x: 90 + 3 * 106, y: 112 + 1 * 106 };
    for (let i = 0; i < 14; i++) {
      state.particles.push({
        x: rect.x + 30 + i * 5,
        y: rect.y + 30 + (i % 3) * 8,
        vx: 0.4,
        vy: 1.6,
        r: 3,
        color: '#5aa9ff',
        life: 999,
        maxLife: 999,
      });
    }
    state.message = 'Summer watering — the can is in hand!';
    return true;
  }
  if (name === 'autumn-harvest') {
    state.day = 20;
    state.coins = 142;
    state.seeds = { carrot: 2, tomato: 3, pumpkin: 4, sunflower: 1 };
    state.harvest = { carrot: 9, tomato: 6, pumpkin: 3, sunflower: 5 };
    state.water = 10;
    state.player.tool = 'harvest';
    state.player.col = 4;
    state.player.row = 2;
    layPlots(state, [
      [0, 'pumpkin', 6.4, false],
      [1, 'pumpkin', 6.1, true],
      [2, 'tomato', 4.3, false],
      [3, 'sunflower', 5.2, true],
      [4, 'carrot', 3.2, false],
      [6, 'tomato', 4.6, true],
      [7, 'pumpkin', 6.8, false],
      [8, 'carrot', 3.5, true],
      [9, 'sunflower', 5.6, false],
      [12, 'carrot', 3.1, false],
      [13, 'tomato', 4.1, true],
      [14, 'pumpkin', 6.3, true],
      [18, 'sunflower', 5.1, false],
      [19, 'carrot', 2.4, true],
      [20, 'tomato', 3.9, false],
    ]);
    state.message = 'Autumn harvest — ripe crops everywhere!';
    return true;
  }
  if (name === 'season-summary') {
    state.day = 32;
    state.coins = 268;
    state.seeds = { carrot: 1, tomato: 2, pumpkin: 1, sunflower: 0 };
    state.harvest = { carrot: 6, tomato: 4, pumpkin: 2, sunflower: 3 };
    state.totalPlanted = 47;
    state.totalHarvested = 31;
    state.totalWeeds = 12;
    state.totalWatered = 58;
    state.phase = 'summary';
    state.player.tool = 'harvest';
    state.message = 'The year is over — see your final score!';
    layPlots(state, [
      [0, 'pumpkin', 6.2, false],
      [2, 'tomato', 4.4, false],
      [7, 'sunflower', 5.3, false],
      [13, 'carrot', 3.2, false],
    ]);
    return true;
  }
  return false;
}
