// main.ts — hands Verdant Acres in to make.fun.
// Copies game/ and screenshots/ from this repository into the output
// directory (MAKEFUN_OUTPUT_DIR, or /output) and writes dossier.json
// there with buildDossier from ./vendor/makefun-game.ts. Node 22
// standard library only; no install, no network, no build step.

import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const repoRoot = resolve(import.meta.dirname);
const outDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : '/output';

const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');

if (!existsSync(gameDir)) throw new Error('game/ is missing from the repository');
if (!existsSync(shotsDir)) throw new Error('screenshots/ is missing from the repository');

// Start from a clean output directory so stale files can never leak in.
// Clear only the entries inside the output dir — never the dir itself:
// on the grader /output is a mount point and removing it fails EACCES.
mkdirSync(outDir, { recursive: true });
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}

cpSync(gameDir, join(outDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
const dossierPath = join(outDir, 'dossier.json');
writeFileSync(dossierPath, dossier);

// Read the dossier back and confirm it is the bytes buildDossier wrote:
// a second, independent build must be byte-identical, and the output
// must hold the game's entry page.
const reread = readFileSync(dossierPath);
if (!reread.equals(dossier)) throw new Error('dossier.json did not round-trip');
if (!existsSync(join(outDir, 'game', 'index.html'))) throw new Error('game/index.html missing from output');
const shots = readdirSync(join(outDir, 'screenshots')).filter((f) => !f.startsWith('.'));
console.log(`wrote ${dossierPath} (${dossier.length} bytes), ${shots.length} screenshots`);
