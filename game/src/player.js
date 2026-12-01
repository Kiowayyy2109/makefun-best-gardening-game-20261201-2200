// player.js — the gardener: where they stand, which tool is in hand,
// and the tool palette (four seeds, watering can, harvest basket, shovel).
// The player moves tile by tile over the beds; the mouse can also click
// any plot directly. The tool in hand is drawn in the player's hands.

import { CROP_ORDER, CROPS } from './crops.js';

export const GRID_COLS = 6;
export const GRID_ROWS = 4;

/** Tool ids in palette order. Seeds come first, then can, basket, shovel. */
export const TOOLS = [
  ...CROP_ORDER.map((key) => ({ id: key, kind: 'seed', label: CROPS[key].name, key: String(CROP_ORDER.indexOf(key) + 1) })),
  { id: 'water', kind: 'water', label: 'Watering Can', key: '5' },
  { id: 'harvest', kind: 'harvest', label: 'Harvest Basket', key: '6' },
  { id: 'shovel', kind: 'shovel', label: 'Shovel', key: '7' },
];

/** Look a tool up by id. */
export function toolById(id) {
  return TOOLS.find((t) => t.id === id) || TOOLS[0];
}

/** The tool a keyboard digit selects, or null for other keys. */
export function toolForDigit(digit) {
  return TOOLS.find((t) => t.key === digit) || null;
}

/** A fresh player: standing on the top-left bed, holding carrot seed. */
export function newPlayer() {
  return { col: 0, row: 0, tool: 'carrot', facing: 1 };
}

/** Step the player one tile, clamped to the beds. */
export function movePlayer(player, dx, dy) {
  player.col = Math.max(0, Math.min(GRID_COLS - 1, player.col + dx));
  player.row = Math.max(0, Math.min(GRID_ROWS - 1, player.row + dy));
  if (dx !== 0) player.facing = dx > 0 ? 1 : -1;
}

/** The plot index under the player. */
export function playerPlotIndex(player) {
  return player.row * GRID_COLS + player.col;
}
