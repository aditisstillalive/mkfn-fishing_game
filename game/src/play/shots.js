// The screenshot scenes behind ?shot=fight|bite|landed|ledger. Each one lets the autopilot fish one
// real seeded day by the game's own rules, rates every calm frame that shows its moment, then
// replays the day to the best one, so all four shots come from the same day and every number in
// them agrees. Nothing is drawn that the rules did not produce.
import { STEP, WATERLINE } from '../config.js';
import { createWorld, stepWorld } from '../rules/world.js';
import { effectsSettled } from '../rules/effects.js';
import { JUMP_TIME } from '../rules/fight.js';
import { LAYOUT } from '../ui/layout.js';
import { autopilotStep, createAutopilot } from './autopilot.js';

const MAX_STEPS = 60 * 60 * 11;

const calm = (s) => effectsSettled(s.effects) && (s.toast === null || s.toast.age > 4.2);

/** How clear of the other fish a fish is, in its own lengths (0 overlapping .. 1.5 well apart). */
function clearance(s, fish) {
  let nearest = Infinity;
  for (const other of s.school.fish) {
    if (other === fish) continue;
    nearest = Math.min(nearest, Math.hypot(other.x - fish.x, (other.y - fish.y) * 1.6) - (other.len + fish.len) * 0.5);
  }
  return Math.max(0, Math.min(1.5, nearest / fish.len + 0.5));
}

/** Each scene rates a frame: -Infinity when it does not show the moment, higher when it shows it better. */
export const SCENES = {
  fight(s) {
    const f = s.fight;
    if (s.mode !== 'fight' || f.time < 3 || f.fish.len < 110 || f.tension > 0.95) return -Infinity;
    if (s.toast !== null && s.toast.age <= 4.2) return -Infinity;
    const fish = f.fish;
    const shared = Math.min(fish.len, 210) / 30 + (s.ledger.catches.length >= 8 ? 1 : 0)
      + (s.minute >= 1050 && s.minute <= 1200 ? 2 : 0) - Math.abs(fish.x - 640) / 120;
    if (f.state === 'jump') {
      // Breaking the surface on the leap, its splash still in the air, and clear of the panels.
      const u = 1 - f.timer / JUMP_TIME;
      if (u < 0.12 || u > 0.88 || fish.x < 440 || fish.x > 880) return -Infinity;
      if (fish.y - fish.len * 0.4 < LAYOUT.meter.y + LAYOUT.meter.h + 12) return -Infinity;
      return 4 + shared;
    }
    if (f.state !== 'rest' || !f.reeling || !calm(s)) return -Infinity;
    if (fish.x < 440 || fish.x > 900 || fish.y < WATERLINE + 60) return -Infinity;
    return -Math.abs(f.tension - 0.52) * 8 + shared + (s.spot === 2 ? 1 : 0) + clearance(s, fish) * 2;
  },
  bite(s) {
    const t = s.taker;
    if (s.mode !== 'wait' || !t || t.mode !== 'bite' || t.species.window - t.timer < 0.1 || s.rig.x > 900 || !calm(s)) return -Infinity;
    return (s.spot === 0 ? 2 : 0) + (s.rig.top ? 0 : 2) + (s.ledger.catches.length >= 1 ? 1 : 0) + (['perch', 'trout'].includes(t.species.id) ? 1.5 : 0)
      + clearance(s, t) * 2 + t.len / 60 - (s.minute > 480 ? 1 : 0);
  },
  landed(s) {
    if (s.mode !== 'landed' || s.landed.age < 1.6 || !calm(s)) return -Infinity;
    const e = s.landed.entry;
    return (s.spot === 3 ? 2 : 0) + (s.minute > 1110 ? 1 : 0) + (e.newSpecies || e.record ? 2 : 0) + Math.min(e.kg, 10) / 3;
  },
  ledger: (s) => (s.mode === 'ledger' ? 0 : -Infinity),
};

/** Fish the day; with `rate`, return the step of the best-rated frame, else stop at step `stopAt`. */
function play(seed, stopAt, rate) {
  const world = createWorld(seed);
  const pilot = createAutopilot(seed);
  let best = -Infinity;
  let bestStep = -1;
  for (let i = 0; i < MAX_STEPS; i += 1) {
    if (i === stopAt) return world;
    stepWorld(world, STEP, autopilotStep(pilot, world, STEP));
    if (rate) {
      const score = rate(world.state);
      if (score > best) {
        best = score;
        bestStep = i + 1;
      }
    }
    if (world.state.mode === 'ledger') break;
  }
  return rate ? bestStep : world;
}

/** The world as it stands at the named scene's best moment, for a seed. */
export function stageShot(name, seed) {
  const at = play(seed, -1, SCENES[name] ?? SCENES.fight);
  const world = play(seed, at, null);
  world.state.sounds.length = 0;
  return world;
}
