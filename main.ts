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

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

/** The gate's screenshot rules: 3 to 4 images, each at most 256 KiB, long side <= 1280, short side >= 480. */
const SHOT_RULES = { min: 3, max: 4, maxBytes: 262144, maxLong: 1280, minShort: 480 };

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

/** Width and height of a PNG (its IHDR) or a JPEG (its first start-of-frame marker), or null. */
function imageSize(bytes: Buffer): { width: number; height: number } | null {
  if (bytes.length > 24 && bytes.readUInt32BE(0) === 0x89504e47) return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let at = 2;
  while (at + 9 < bytes.length) {
    if (bytes[at] !== 0xff) return null;
    const marker = bytes[at + 1];
    const length = bytes.readUInt16BE(at + 2);
    if (marker >= 0xc0 && marker <= 0xc3) return { width: bytes.readUInt16BE(at + 7), height: bytes.readUInt16BE(at + 5) };
    at += 2 + length;
  }
  return null;
}

/** Every way the screenshots break the gate's rules, one line each (empty when they pass). */
function screenshotProblems(dir: string): string[] {
  const problems: string[] = [];
  const names = existsSync(dir) ? readdirSync(dir).filter((name) => !name.startsWith('.')).sort() : [];
  if (names.length < SHOT_RULES.min || names.length > SHOT_RULES.max) problems.push(`screenshots/ holds ${names.length} images (3 to 4 needed)`);
  for (const name of names) {
    const bytes = readFileSync(join(dir, name));
    const size = imageSize(bytes);
    if (bytes.length > SHOT_RULES.maxBytes) problems.push(`${name}: ${bytes.length} bytes (max ${SHOT_RULES.maxBytes})`);
    if (size === null) problems.push(`${name}: not a PNG or JPEG`);
    else if (Math.max(size.width, size.height) > SHOT_RULES.maxLong || Math.min(size.width, size.height) < SHOT_RULES.minShort) {
      problems.push(`${name}: ${size.width} x ${size.height} (long side <= ${SHOT_RULES.maxLong}, short side >= ${SHOT_RULES.minShort})`);
    }
  }
  return problems;
}

function writeDossier(): void {
  try {
    const dossier = buildDossier(out, caps);
    writeFileSync(join(out, 'dossier.json'), dossier);
    const text = String(JSON.parse(Buffer.from(dossier).toString('utf8')).text ?? '');
    const shots = readdirSync(join(out, 'screenshots')).filter((name) => !name.startsWith('.')).sort();
    console.log(`dossier.json: ${Buffer.byteLength(dossier)} bytes; source text ${Buffer.byteLength(text)} of ${caps.text_max_bytes} bytes; screenshots ${shots.join(', ')}`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  }
}

copyEntry();
const problems = screenshotProblems(join(out, 'screenshots'));
for (const line of problems) console.error(`main.ts: ${line}`);
if (problems.length > 0) process.exitCode = 1;
writeDossier();
