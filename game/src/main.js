// main.js — boot and game loop for Verdant Acres.
// Owns the game state, keyboard and mouse input, the day cycle, the shop
// and market, and the deterministic ?shot= presets. Rendering lives in
// render.js, crop rules in crops.js, seasons in seasons.js, sound in
// audio.js and the gardener in player.js.

import { CROPS, CROP_ORDER, newPlot, stageOf, isRipe, harvestValue, growPlot, plantSeed, clearPlot } from './crops.js';
import { SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, seasonOfDay, seasonIndexOfDay, dayInSeason, isLastDay } from './seasons.js';
import { Sfx } from './audio.js';
import { GRID_COLS, GRID_ROWS, TOOLS, toolById, toolForDigit, newPlayer, movePlayer, playerPlotIndex } from './player.js';
import { W, H, BUTTONS, POND, SHOP, plotAt, drawGame } from './render.js';
import { applyShot } from './shots.js';

const WATER_MAX = 10;
const START_COINS = 40;

/** Small deterministic RNG (mulberry32) for weeds and shot variety. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh game state for a new year. */
export function newState(seed) {
  const state = {
    day: 1,
    coins: START_COINS,
    seeds: { carrot: 6, tomato: 4, pumpkin: 2, sunflower: 3 },
    harvest: { carrot: 0, tomato: 0, pumpkin: 0, sunflower: 0 },
    water: WATER_MAX,
    waterMax: WATER_MAX,
    plots: Array.from({ length: GRID_COLS * GRID_ROWS }, () => newPlot()),
    player: newPlayer(),
    particles: [],
    message: 'Welcome to Verdant Acres! Plant seeds with keys 1-4.',
    messageUntil: Date.now() + 6000,
    phase: 'play',
    showHelp: false,
    totalPlanted: 0,
    totalHarvested: 0,
    totalWeeds: 0,
    totalWatered: 0,
    rng: makeRng(seed || 1),
    sfx: new Sfx(),
  };
  return state;
}

/** Coins + the market value of the harvest on hand. */
export function computeScore(state) {
  let s = state.coins;
  for (const key of CROP_ORDER) s += state.harvest[key] * CROPS[key].sellPrice;
  return s;
}

/** Refresh the derived fields render.js reads. */
export function refreshDerived(state) {
  state.season = seasonOfDay(state.day);
  state.score = computeScore(state);
}

/** Show a short toast message above the beds. */
export function say(state, msg, ms) {
  state.message = msg;
  state.messageUntil = Date.now() + (ms || 3500);
}

/** Spawn a few sparkle particles at a canvas point. */
function burst(state, x, y, color, n) {
  for (let i = 0; i < (n || 10); i++) {
    state.particles.push({
      x: x + (state.rng() - 0.5) * 40,
      y: y + (state.rng() - 0.5) * 20,
      vx: (state.rng() - 0.5) * 1.2,
      vy: -state.rng() * 1.5,
      r: 2 + state.rng() * 3,
      color,
      life: 40 + state.rng() * 20,
      maxLife: 60,
    });
  }
}

/** Use the active tool on a plot. Returns true when something happened. */
export function useToolOnPlot(state, idx) {
  if (state.phase !== 'play' || idx < 0 || idx >= state.plots.length) return false;
  const plot = state.plots[idx];
  const tool = state.player.tool;
  const sfx = state.sfx;
  if (TOOLS.find((t) => t.id === tool && t.kind === 'seed')) {
    if (plot.crop) {
      say(state, 'That bed is already planted.');
      sfx.error();
      return false;
    }
    if (plot.weed) {
      say(state, 'Pull the weed first (shovel, key 7).');
      sfx.error();
      return false;
    }
    if (state.seeds[tool] <= 0) {
      say(state, `No ${CROPS[tool].name} seeds left — buy more at the shop!`);
      sfx.error();
      return false;
    }
    if (!plantSeed(plot, tool)) return false;
    state.seeds[tool]--;
    state.totalPlanted++;
    sfx.plant();
    say(state, `${CROPS[tool].name} planted! Water it to grow faster.`);
    return true;
  }
  if (tool === 'water') {
    if (!plot.crop) {
      say(state, 'Nothing to water here — plant a seed first.');
      sfx.error();
      return false;
    }
    if (plot.watered) {
      say(state, 'Already watered today.');
      return false;
    }
    if (state.water <= 0) {
      say(state, 'The can is empty! Refill at the pond (R).');
      sfx.error();
      return false;
    }
    plot.watered = true;
    state.water--;
    state.totalWatered++;
    sfx.water();
    const rect = { x: 90 + (idx % GRID_COLS) * 106, y: 112 + Math.floor(idx / GRID_COLS) * 106 };
    burst(state, rect.x + 48, rect.y + 30, '#5aa9ff', 12);
    return true;
  }
  if (tool === 'harvest') {
    if (!plot.crop) {
      say(state, 'Nothing to harvest here.');
      return false;
    }
    if (!isRipe(plot)) {
      say(state, `${CROPS[plot.crop].name} is not ripe yet (stage ${stageOf(plot)}/4).`);
      sfx.error();
      return false;
    }
    const value = harvestValue(plot);
    const key = plot.crop;
    const overripe = stageOf(plot) === 5;
    state.harvest[key]++;
    state.totalHarvested++;
    const rect = { x: 90 + (idx % GRID_COLS) * 106, y: 112 + Math.floor(idx / GRID_COLS) * 106 };
    burst(state, rect.x + 48, rect.y + 40, '#ffd23e', 14);
    clearPlot(plot);
    sfx.harvest();
    say(state, overripe ? `Picked an overripe ${CROPS[key].name} (half value, ${value}🪙 when sold).` : `Harvested a ${CROPS[key].name}! Sell it for ${value}🪙.`);
    return true;
  }
  if (tool === 'shovel') {
    if (!plot.weed) {
      say(state, 'No weed here.');
      return false;
    }
    plot.weed = false;
    state.totalWeeds++;
    sfx.weed();
    say(state, 'Weed pulled! The bed is clear again.');
    return true;
  }
  return false;
}

/** Refill the watering can at the pond. */
export function refillWater(state) {
  if (state.water >= state.waterMax) {
    say(state, 'The can is already full.');
    return false;
  }
  state.water = state.waterMax;
  state.sfx.water();
  say(state, 'Watering can refilled at the pond. 💧');
  return true;
}

/** Sell the whole harvest at market prices. */
export function sellHarvest(state) {
  let earned = 0;
  let count = 0;
  for (const key of CROP_ORDER) {
    earned += state.harvest[key] * CROPS[key].sellPrice;
    count += state.harvest[key];
    state.harvest[key] = 0;
  }
  if (count === 0) {
    say(state, 'Nothing to sell — harvest some ripe crops first!');
    state.sfx.error();
    return 0;
  }
  state.coins += earned;
  state.sfx.coin();
  say(state, `Sold ${count} crops at market for ${earned}🪙!`);
  return earned;
}

/** Buy one seed of a crop, when the player can afford it. */
export function buySeed(state, key) {
  const def = CROPS[key];
  if (state.coins < def.seedPrice) {
    say(state, `Not enough coins for ${def.name} seed (${def.seedPrice}🪙).`);
    state.sfx.error();
    return false;
  }
  state.coins -= def.seedPrice;
  state.seeds[key]++;
  state.sfx.coin();
  say(state, `Bought 1 ${def.name} seed for ${def.seedPrice}🪙.`);
  return true;
}

/** End the day: crops grow, weeds sprout, the season may turn. */
export function endDay(state) {
  if (state.phase !== 'play') return;
  const seasonName = seasonOfDay(state.day).name;
  for (const plot of state.plots) growPlot(plot, seasonName);
  // Weeds sprout on a few random plots.
  const weedCount = 1 + Math.floor(state.rng() * 2);
  for (let i = 0; i < weedCount; i++) {
    const idx = Math.floor(state.rng() * state.plots.length);
    const plot = state.plots[idx];
    if (!plot.crop && !plot.weed) plot.weed = true;
  }
  state.sfx.dayEnd();
  if (isLastDay(state.day)) {
    state.phase = 'summary';
    refreshDerived(state);
    say(state, 'The year is over — see your final score!', 6000);
    return;
  }
  state.day++;
  const next = seasonOfDay(state.day);
  if (seasonIndexOfDay(state.day) !== seasonIndexOfDay(state.day - 1)) {
    say(state, `🍂 ${next.name} has arrived! ${next.name} crops grow faster now.`, 5000);
  } else {
    say(state, `Day ${state.day} — ${next.name}, day ${dayInSeason(state.day)} of ${DAYS_PER_SEASON}.`, 3500);
  }
  refreshDerived(state);
}

/** Restart a fresh year after the summary screen. */
export function resetGame(state) {
  const fresh = newState(1);
  Object.assign(state, fresh);
  refreshDerived(state);
}

/** Which shop row a point falls on, or -1. */
function shopRowAt(x, y) {
  if (x < SHOP.x || x > SHOP.x + SHOP.w || y < SHOP.y + 44 || y > SHOP.y + 44 + 4 * 44) return -1;
  return Math.floor((y - (SHOP.y + 44)) / 44);
}

function pointIn(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

/** Handle a mouse click at canvas coordinates. */
export function handleClick(state, x, y) {
  state.sfx.ensure();
  if (state.showHelp) {
    state.showHelp = false;
    return;
  }
  if (state.phase === 'summary') return;
  if (pointIn(BUTTONS.endDay, x, y)) {
    endDay(state);
    return;
  }
  if (pointIn(BUTTONS.sell, x, y)) {
    sellHarvest(state);
    return;
  }
  if (pointIn(BUTTONS.help, x, y)) {
    state.showHelp = true;
    return;
  }
  if (pointIn(POND, x, y)) {
    refillWater(state);
    return;
  }
  const row = shopRowAt(x, y);
  if (row >= 0) {
    buySeed(state, CROP_ORDER[row]);
    return;
  }
  const idx = plotAt(x, y);
  if (idx >= 0) {
    state.player.col = idx % GRID_COLS;
    state.player.row = Math.floor(idx / GRID_COLS);
    useToolOnPlot(state, idx);
  }
}

/** Handle a key press. */
export function handleKey(state, key) {
  const k = key.toLowerCase();
  if (k === 'h') {
    state.showHelp = !state.showHelp;
    return;
  }
  if (state.showHelp) return;
  if (state.phase === 'summary') {
    if (k === 'r') resetGame(state);
    return;
  }
  if (k === 'arrowup' || k === 'w') movePlayer(state.player, 0, -1);
  else if (k === 'arrowdown' || k === 's') movePlayer(state.player, 0, 1);
  else if (k === 'arrowleft' || k === 'a') movePlayer(state.player, -1, 0);
  else if (k === 'arrowright' || k === 'd') movePlayer(state.player, 1, 0);
  else if (k === ' ' || k === 'enter') useToolOnPlot(state, playerPlotIndex(state.player));
  else if (k === 'e') endDay(state);
  else if (k === 'r') refillWater(state);
  else if (k === 'm') {
    state.sfx.muted = !state.sfx.muted;
    say(state, state.sfx.muted ? 'Sound muted.' : 'Sound on.');
  } else {
    const tool = toolForDigit(k);
    if (tool) {
      state.player.tool = tool.id;
      say(state, `${tool.label} selected.`, 1500);
    }
  }
  refreshDerived(state);
}

/** Advance particles one frame. */
function stepParticles(state) {
  for (const p of state.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.05;
    p.life -= 1;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

/** Boot the game: read ?shot= / ?seed=, wire input, start the loop. */
export function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = parseInt(params.get('seed') || '1', 10) || 1;
  const state = newState(seed);
  const shot = params.get('shot');
  if (shot) applyShot(state, shot);
  refreshDerived(state);

  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * W;
    const y = ((ev.clientY - rect.top) / rect.height) * H;
    handleClick(state, x, y);
    refreshDerived(state);
  });
  window.addEventListener('keydown', (ev) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(ev.key)) ev.preventDefault();
    handleKey(state, ev.key);
  });

  let frames = 0;
  function frame() {
    stepParticles(state);
    drawGame(ctx, state);
    frames++;
    if (shot && frames >= 3) window.__shotReady = true;
    else if (!shot && frames === 3) window.__shotReady = true;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return state;
}

boot();
