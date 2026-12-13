// Lanternfall Lake: the hand-in for make.fun's "Make the best fishing game" bounty.
//
// The entry is an original side-view fishing game for the desktop browser, plain static files in
// game/ (index.html and ES modules under game/src, no library, no build step, no network request).
// One loop, tuned to read at a glance: hold to swing the power meter and cast (each lure flies and
// sinks differently), watch the float through the nibbles, strike on the plunge, then play the
// fish on the line-tension meter (ease off when it shakes to run) until it is weighed, priced and
// written in the day's log. Four spots and the clock decide which of eight species bite; dusk
// closes the ledger against the market order, and the purse buys tackle for the next of five days.
//
// This program copies game/ and screenshots/ to /output (MAKEFUN_OUTPUT_DIR outside the grader)
// and writes /output/dossier.json with the kit's buildDossier, unchanged in vendor/.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repo = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's caps, as RULES.txt states them. */
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(repo, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(repo, 'screenshots'))) cpSync(join(repo, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

function writeDossier(): void {
  try {
    const dossier = buildDossier(out, caps);
    writeFileSync(join(out, 'dossier.json'), dossier);
    const shots = readdirSync(join(out, 'screenshots')).filter((name) => !name.startsWith('.')).sort();
    console.log(`dossier.json: ${Buffer.byteLength(dossier)} bytes; screenshots ${shots.join(', ')}`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  }
}

copyEntry();
writeDossier();
