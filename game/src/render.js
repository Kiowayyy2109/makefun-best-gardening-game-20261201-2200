// render.js — every pixel of Verdant Acres: the garden beds, crops at each
// growth stage, the gardener holding the active tool, the pond, the shop,
// the HUD (coins, day, season calendar, seed and harvest inventories,
// water gauge) and the summary screen. Canvas only, no images.

import { CROPS, CROP_ORDER, stageOf } from './crops.js';
import { SEASONS, DAYS_PER_SEASON, seasonIndexOfDay, dayInSeason } from './seasons.js';
import { GRID_COLS, GRID_ROWS, TOOLS } from './player.js';

export const W = 1280;
export const H = 720;
export const PLOT = 96;
export const GAP = 10;
export const ORIGIN_X = 90;
export const ORIGIN_Y = 112;

/** Plot tile rect for a grid position. */
export function plotRect(col, row) {
  return {
    x: ORIGIN_X + col * (PLOT + GAP),
    y: ORIGIN_Y + row * (PLOT + GAP),
    w: PLOT,
    h: PLOT,
  };
}

/** Which plot (index) a point falls on, or -1. */
export function plotAt(x, y) {
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const p = plotRect(c, r);
      if (x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h) return r * GRID_COLS + c;
    }
  }
  return -1;
}

/** HUD buttons, in canvas coordinates (shared with main.js hit-testing). */
export const BUTTONS = {
  endDay: { x: 1100, y: 596, w: 170, h: 48, label: 'End Day  (E)' },
  sell: { x: 1100, y: 652, w: 170, h: 48, label: 'Sell Harvest' },
  help: { x: 1180, y: 14, w: 86, h: 34, label: '? Help' },
};

/** Pond rect (click to refill the watering can). */
export const POND = { x: 800, y: 122, w: 390, h: 150 };
/** Seed shop rect: four rows, one per crop. */
export const SHOP = { x: 800, y: 300, w: 390, h: 226 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align, bold) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px Verdana, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

/** Draw one crop at its growth stage inside a plot tile. */
export function drawCrop(ctx, plot, rect) {
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 14;
  const stage = stageOf(plot);
  if (stage === 0) return;
  const def = CROPS[plot.crop];
  ctx.strokeStyle = def.leaf;
  ctx.fillStyle = def.leaf;
  ctx.lineWidth = 3;
  if (stage === 1) {
    // Seed: three dots in the soil.
    ctx.fillStyle = '#e8d9a0';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(cx + dx, base - 4, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 2) {
    // Sprout: two small leaves.
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx - 12, base - 16, cx - 18, base - 22);
    ctx.quadraticCurveTo(cx - 4, base - 18, cx, base - 8);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx + 12, base - 16, cx + 18, base - 22);
    ctx.quadraticCurveTo(cx + 4, base - 18, cx, base - 8);
    ctx.fill();
    return;
  }
  const height = stage === 3 ? 34 : 52;
  const spread = stage === 3 ? 16 : 26;
  // Stem.
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx + 4, base - height / 2, cx, base - height);
  ctx.stroke();
  // Leaves.
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx, base - height * 0.55);
    ctx.quadraticCurveTo(cx + dir * spread, base - height * 0.7, cx + dir * (spread + 6), base - height * 0.45);
    ctx.quadraticCurveTo(cx + dir * spread * 0.6, base - height * 0.35, cx, base - height * 0.5);
    ctx.fill();
  }
  if (stage === 4 || stage === 5) {
    // Fruit / flower head.
    ctx.fillStyle = def.fruit;
    if (plot.crop === 'sunflower') {
      ctx.beginPath();
      ctx.arc(cx, base - height - 10, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a5a1e';
      ctx.beginPath();
      ctx.arc(cx, base - height - 10, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (plot.crop === 'pumpkin') {
      ctx.beginPath();
      ctx.ellipse(cx, base - 12, 24, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d96a00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, base - 28);
      ctx.lineTo(cx, base + 4);
      ctx.stroke();
    } else if (plot.crop === 'carrot') {
      // Carrot tops poke out; the orange root shows at the soil line.
      ctx.fillStyle = def.fruit;
      ctx.beginPath();
      ctx.moveTo(cx - 9, base - 6);
      ctx.lineTo(cx + 9, base - 6);
      ctx.lineTo(cx, base + 6);
      ctx.closePath();
      ctx.fill();
    } else {
      for (const [dx, dy] of [[-12, -8], [12, -14], [0, -4]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, base + dy, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (stage === 5) {
      // Overripe: drooping, greyed.
      ctx.fillStyle = 'rgba(120,120,120,0.55)';
      ctx.beginPath();
      ctx.arc(cx, base - height - 6, 20, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, '!', cx, base - height - 22, 20, '#5a3a00', 'center', true);
    }
  }
}

/** Draw a weed tuft on a plot. */
function drawWeed(ctx, rect) {
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 12;
  ctx.strokeStyle = '#2a6b1e';
  ctx.lineWidth = 3;
  for (const [dx, h] of [[-16, 26], [-5, 34], [7, 28], [16, 22]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, base);
    ctx.quadraticCurveTo(cx + dx + 4, base - h, cx + dx + 10, base - h - 4);
    ctx.stroke();
  }
}

/** Draw the gardener standing on a tile, holding the active tool. */
export function drawPlayer(ctx, state, rect) {
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 8;
  const dir = state.player.facing || 1;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, base + 2, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.fillStyle = '#4a5a8a';
  ctx.fillRect(cx - 11, base - 26, 9, 26);
  ctx.fillRect(cx + 2, base - 26, 9, 26);
  // Body (overalls).
  ctx.fillStyle = '#3f7a3f';
  rr(ctx, cx - 14, base - 52, 28, 28, 6);
  ctx.fill();
  // Arm + tool in hand.
  const hx = cx + dir * 16;
  const hy = base - 40;
  ctx.strokeStyle = '#e8b98a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx + dir * 8, base - 46);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  const tool = state.player.tool;
  if (tool === 'water') {
    // Watering can: body, spout, handle.
    ctx.fillStyle = '#3a7bd5';
    rr(ctx, hx - 2, hy - 8, 26, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#2f66b0';
    ctx.beginPath();
    ctx.moveTo(hx + 22, hy - 2);
    ctx.lineTo(hx + 36, hy + 6);
    ctx.lineTo(hx + 34, hy + 12);
    ctx.lineTo(hx + 20, hy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2f66b0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hx + 4, hy - 10, 7, Math.PI, 0);
    ctx.stroke();
  } else if (tool === 'harvest') {
    ctx.fillStyle = '#b07a2a';
    ctx.beginPath();
    ctx.moveTo(hx - 4, hy - 4);
    ctx.lineTo(hx + 22, hy - 4);
    ctx.lineTo(hx + 18, hy + 12);
    ctx.lineTo(hx, hy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a5a1e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx + 9, hy - 4, 8, Math.PI, 0);
    ctx.stroke();
  } else if (tool === 'shovel') {
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx, hy - 14);
    ctx.lineTo(hx + dir * 8, hy + 12);
    ctx.stroke();
    ctx.fillStyle = '#9aa0a8';
    ctx.beginPath();
    ctx.moveTo(hx + dir * 8, hy + 12);
    ctx.lineTo(hx + dir * 16, hy + 22);
    ctx.lineTo(hx + dir * 4, hy + 24);
    ctx.closePath();
    ctx.fill();
  } else {
    // Seed packet.
    ctx.fillStyle = CROPS[tool].fruit;
    rr(ctx, hx - 2, hy - 12, 18, 22, 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(hx + 2, hy - 7, 10, 8);
  }
  // Head + straw hat.
  ctx.fillStyle = '#f0c08a';
  ctx.beginPath();
  ctx.arc(cx, base - 62, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c84a';
  ctx.beginPath();
  ctx.ellipse(cx, base - 68, 19, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 10, base - 80, 20, 12);
}

/** Draw the season calendar strip: 4 seasons x 8 days, today highlighted. */
function drawCalendar(ctx, state) {
  const x0 = 640;
  const y0 = 12;
  text(ctx, 'SEASON CALENDAR', x0, y0 + 11, 11, '#ffffff', 'left', true);
  const cell = 13;
  SEASONS.forEach((s, si) => {
    const sx = x0 + si * (DAYS_PER_SEASON * cell + 26);
    text(ctx, s.name.slice(0, 3).toUpperCase(), sx, y0 + 28, 10, '#ffffff', 'left', true);
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const day = si * DAYS_PER_SEASON + d + 1;
      const cx = sx + d * cell;
      const cy = y0 + 32;
      ctx.fillStyle = day === state.day ? '#ffd23e' : day < state.day ? s.accent : 'rgba(255,255,255,0.35)';
      rr(ctx, cx, cy, cell - 2, 12, 2);
      ctx.fill();
      if (day === state.day) {
        ctx.strokeStyle = '#5a3a00';
        ctx.lineWidth = 1.5;
        rr(ctx, cx, cy, cell - 2, 12, 2);
        ctx.stroke();
      }
    }
  });
}

/** Draw the top HUD bar. */
function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(30,60,30,0.92)';
  ctx.fillRect(0, 0, W, 64);
  text(ctx, '🌻 Verdant Acres', 16, 40, 26, '#ffffff', 'left', true);
  text(ctx, `🪙 ${state.coins} coins`, 300, 40, 22, '#ffd23e', 'left', true);
  text(ctx, `Score ${state.score}`, 470, 40, 20, '#ffffff', 'left', true);
  drawCalendar(ctx, state);
  // Help button.
  const b = BUTTONS.help;
  ctx.fillStyle = '#ffffff';
  rr(ctx, b.x, b.y, b.w, b.h, 8);
  ctx.fill();
  text(ctx, b.label, b.x + b.w / 2, b.y + 23, 15, '#1e3c1e', 'center', true);
}

/** Draw the pond (click to refill the can). */
function drawPond(ctx, state) {
  const p = POND;
  ctx.fillStyle = '#2f7fc4';
  rr(ctx, p.x, p.y, p.w, p.h, 18);
  ctx.fill();
  ctx.fillStyle = '#6fb7e8';
  ctx.beginPath();
  ctx.ellipse(p.x + 90, p.y + 45, 70, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(p.x + 260, p.y + 95, 90, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '💧 The Pond — click to refill can', p.x + 18, p.y + 34, 18, '#ffffff', 'left', true);
  text(ctx, `Water: ${state.water}/${state.waterMax}`, p.x + 18, p.y + 132, 18, '#ffffff', 'left', true);
  // Water gauge.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  rr(ctx, p.x + 210, p.y + 112, 160, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#9fd8ff';
  rr(ctx, p.x + 210, p.y + 112, 160 * (state.water / state.waterMax), 20, 6);
  ctx.fill();
}

/** Draw the seed shop panel. */
function drawShop(ctx, state) {
  const s = SHOP;
  ctx.fillStyle = 'rgba(255,250,235,0.96)';
  rr(ctx, s.x, s.y, s.w, s.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 2;
  rr(ctx, s.x, s.y, s.w, s.h, 12);
  ctx.stroke();
  text(ctx, '🌱 Seed Shop — click a row to buy 1', s.x + 14, s.y + 26, 16, '#3a2a12', 'left', true);
  CROP_ORDER.forEach((key, i) => {
    const def = CROPS[key];
    const y = s.y + 44 + i * 44;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.05)' : 'rgba(0,0,0,0)';
    ctx.fillRect(s.x + 8, y, s.w - 16, 40);
    ctx.fillStyle = def.fruit;
    ctx.beginPath();
    ctx.arc(s.x + 30, y + 20, 10, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${def.name}`, s.x + 50, y + 25, 16, '#3a2a12', 'left', true);
    text(ctx, `${def.growDays}d · ${def.season}`, s.x + 170, y + 25, 13, '#6a5a3a', 'left');
    text(ctx, `${def.seedPrice}🪙`, s.x + s.w - 60, y + 25, 16, '#8a6a00', 'left', true);
    text(ctx, `own ${state.seeds[key]}`, s.x + s.w - 118, y + 25, 13, '#6a5a3a', 'left');
  });
}

/** Draw the bottom bar: inventories, tool in hand, action buttons. */
function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(30,60,30,0.92)';
  ctx.fillRect(0, 560, W, 160);
  // Seed inventory.
  text(ctx, 'SEEDS  (keys 1-4)', 16, 586, 13, '#bfe8a8', 'left', true);
  CROP_ORDER.forEach((key, i) => {
    const def = CROPS[key];
    const x = 16 + i * 130;
    const active = state.player.tool === key;
    ctx.fillStyle = active ? '#ffd23e' : 'rgba(255,255,255,0.14)';
    rr(ctx, x, 596, 120, 52, 8);
    ctx.fill();
    ctx.fillStyle = def.fruit;
    ctx.beginPath();
    ctx.arc(x + 18, 622, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, def.name, x + 34, 618, 14, active ? '#5a3a00' : '#ffffff', 'left', true);
    text(ctx, `x${state.seeds[key]}`, x + 34, 640, 14, active ? '#5a3a00' : '#ffd23e', 'left', true);
  });
  // Harvest inventory.
  text(ctx, 'HARVEST', 560, 586, 13, '#bfe8a8', 'left', true);
  CROP_ORDER.forEach((key, i) => {
    const def = CROPS[key];
    const x = 560 + i * 92;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    rr(ctx, x, 596, 84, 52, 8);
    ctx.fill();
    ctx.fillStyle = def.fruit;
    ctx.beginPath();
    ctx.arc(x + 16, 622, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `x${state.harvest[key]}`, x + 32, 626, 15, '#ffffff', 'left', true);
    text(ctx, def.name, x + 32, 644, 11, '#cfe8c0', 'left');
  });
  // Tool in hand.
  const tool = TOOLS.find((t) => t.id === state.player.tool);
  text(ctx, 'TOOL IN HAND', 940, 586, 13, '#bfe8a8', 'left', true);
  ctx.fillStyle = '#ffd23e';
  rr(ctx, 940, 596, 150, 52, 8);
  ctx.fill();
  text(ctx, `${tool.label}  [${tool.key}]`, 950, 620, 14, '#5a3a00', 'left', true);
  text(ctx, tool.kind === 'seed' ? 'Click plot to plant' : tool.kind === 'water' ? 'Click plot to water' : tool.kind === 'harvest' ? 'Click ripe crop' : 'Click a weed', 950, 640, 11, '#5a3a00', 'left');
  // Action buttons.
  for (const key of ['endDay', 'sell']) {
    const b = BUTTONS[key];
    ctx.fillStyle = '#ffffff';
    rr(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    text(ctx, b.label, b.x + b.w / 2, b.y + 29, 16, '#1e3c1e', 'center', true);
  }
  // Controls hint.
  text(ctx, 'WASD / arrows move · 1-7 tools · Space use tool · E end day · R refill · M mute · click Sell Harvest to sell', 16, 700, 13, '#cfe8c0', 'left');
}

/** Draw the end-of-year summary overlay. */
function drawSummary(ctx, state) {
  ctx.fillStyle = 'rgba(10,30,15,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff8e8';
  rr(ctx, 340, 110, 600, 470, 16);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 3;
  rr(ctx, 340, 110, 600, 470, 16);
  ctx.stroke();
  text(ctx, '🌻 Season Summary — Year Complete!', 640, 170, 28, '#3a2a12', 'center', true);
  text(ctx, `Final score: ${state.score}`, 640, 225, 34, '#8a6a00', 'center', true);
  text(ctx, `Coins in purse: ${state.coins}`, 640, 275, 20, '#3a2a12', 'center');
  text(ctx, `Crops harvested: ${state.totalHarvested}`, 640, 310, 20, '#3a2a12', 'center');
  text(ctx, `Crops planted: ${state.totalPlanted}`, 640, 345, 20, '#3a2a12', 'center');
  text(ctx, `Weeds pulled: ${state.totalWeeds}`, 640, 380, 20, '#3a2a12', 'center');
  text(ctx, `Days watered: ${state.totalWatered}`, 640, 415, 20, '#3a2a12', 'center');
  text(ctx, 'Spring · Summer · Autumn · Winter — the garden rests.', 640, 470, 16, '#6a5a3a', 'center');
  text(ctx, 'Press R to plant a new year', 640, 530, 16, '#3a2a12', 'center', true);
}

/** Draw the help overlay. */
function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(10,30,15,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff8e8';
  rr(ctx, 340, 90, 600, 520, 16);
  ctx.fill();
  text(ctx, 'How to play Verdant Acres', 640, 140, 26, '#3a2a12', 'center', true);
  const lines = [
    'Plant seeds in the beds, water them, and harvest when ripe.',
    'Watered crops grow a full day; dry soil grows slowly.',
    'Each crop loves one season and grows faster in it.',
    'Sell your harvest for coins, then buy more seeds.',
    'Weeds choke a plot — pull them with the shovel.',
    'Overripe crops (grey) still sell, for half price.',
    'Refill the watering can at the pond (click it, or R).',
    'The year ends after Winter day 8 — best score wins!',
    '',
    'Move: WASD / arrows · Tools: 1-7 · Use tool: Space / click',
    'End day: E · Sell harvest: S · Refill: R · Mute: M',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 185 + i * 34, 16, '#3a2a12', 'center'));
  text(ctx, 'Click anywhere or press H to close', 640, 575, 15, '#6a5a3a', 'center', true);
}

/** Draw water / harvest particles. */
function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The full frame: garden, HUD, overlays. */
export function drawGame(ctx, state) {
  const season = state.season;
  // Sky + grass.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 64, W, H - 64);
  // Grass texture dots.
  ctx.fillStyle = season.grassDark;
  for (let i = 0; i < 90; i++) {
    const x = (i * 137) % W;
    const y = 80 + ((i * 89) % 460);
    ctx.fillRect(x, y, 4, 3);
  }
  drawTopBar(ctx, state);
  // Day + season badge above the beds.
  text(ctx, `Day ${state.day}/32 — ${season.name}, day ${dayInSeason(state.day)} of ${DAYS_PER_SEASON}`, ORIGIN_X, ORIGIN_Y - 14, 18, '#1e3c1e', 'left', true);
  // Garden beds.
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const idx = r * GRID_COLS + c;
      const plot = state.plots[idx];
      const rect = plotRect(c, r);
      ctx.fillStyle = plot.watered ? season.soilWet : season.soil;
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2;
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
      ctx.stroke();
      if (plot.weed) drawWeed(ctx, rect);
      else drawCrop(ctx, plot, rect);
      if (plot.watered && plot.crop) {
        ctx.fillStyle = 'rgba(90,160,255,0.35)';
        ctx.beginPath();
        ctx.arc(rect.x + rect.w - 16, rect.y + 16, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Player stands on their tile.
  const pr = plotRect(state.player.col, state.player.row);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  rr(ctx, pr.x - 3, pr.y - 3, pr.w + 6, pr.h + 6, 12);
  ctx.stroke();
  drawPlayer(ctx, state, pr);
  drawParticles(ctx, state);
  drawPond(ctx, state);
  drawShop(ctx, state);
  drawBottomBar(ctx, state);
  // Toast message.
  if (state.message && state.messageUntil > Date.now()) {
    ctx.fillStyle = 'rgba(20,40,20,0.9)';
    const wdt = ctx.measureText(state.message).width + 32;
    rr(ctx, (W - wdt) / 2, 76, wdt, 34, 10);
    ctx.fill();
    text(ctx, state.message, W / 2, 99, 16, '#ffffff', 'center');
  }
  if (state.phase === 'summary') drawSummary(ctx, state);
  if (state.showHelp) drawHelp(ctx);
}
