// From a lure in the water to a fish on the hook. A fish near the lure that wants it (its hour,
// the lure's appeal, the depth) swims over, gives a few nibbles that only twitch the float, then
// takes it: the float plunges and the strike window opens. Strike on a nibble and it spooks;
// wait too long after the take and it spits the lure. Reading the float is the skill.
import { WATERLINE } from '../config.js';
import { speciesActivity } from '../data/species.js';
import { lureAppeal } from '../data/gear.js';
import { sendAway } from './school.js';

const NOTICE_RANGE = 320;

/** True between sunset and sunrise, when glowing lures shine. */
export function isNight(minute) {
  return minute >= 1110 || minute < 345;
}

/** Per-second chance that this fish comes for this lure. */
export function interestRate(fish, lure, lureDepth, minute, dist) {
  const sp = fish.species;
  if (lureDepth < sp.depth[0] - 60 || lureDepth > sp.depth[1] + 60) return 0;
  const glow = lure.nightBoost && isNight(minute) ? lure.nightBoost : 1;
  const near = 1 - 0.6 * Math.min(1, dist / NOTICE_RANGE);
  return 0.3 * speciesActivity(sp, minute) * lureAppeal(lure, sp.id) * glow * near;
}

/** While the lure sits still, maybe start a fish toward it. Returns the fish that came, or null. */
export function lookForTaker(school, rig, lure, minute, dt, rng) {
  if (!rig.settled) return null;
  const lureDepth = rig.y - WATERLINE;
  for (const fish of school.fish) {
    if (fish.mode !== 'wander') continue;
    const dist = Math.hypot(rig.x - fish.x, rig.y - fish.y);
    if (dist > NOTICE_RANGE) continue;
    if (rng.next() < interestRate(fish, lure, lureDepth, minute, dist) * dt) {
      fish.mode = 'approach';
      fish.face = rig.x >= fish.x ? 1 : -1;
      fish.pause = 0;
      return fish;
    }
  }
  return null;
}

/** Where a fish's mouth must be to take the lure: it faces the lure, nose on it. */
function mouthTarget(fish, rig) {
  const y = Math.max(rig.y + fish.len * fish.species.art.h * 0.15, WATERLINE + fish.len * fish.species.art.h * 0.6);
  return { x: rig.x - fish.face * fish.len * 0.5, y };
}

/**
 * Advance the fish working the lure. Returns 'nibble', 'bite', 'spat' (the window closed) or null.
 */
export function stepTaker(fish, rig, dt, rng) {
  const target = mouthTarget(fish, rig);
  if (fish.mode === 'approach') {
    fish.tx = target.x;
    fish.ty = target.y;
    fish.face = rig.x >= fish.x ? 1 : -1;
    if (Math.hypot(target.x - fish.x, target.y - fish.y) < 7) {
      fish.mode = 'nibble';
      fish.nibbles = rng.int(fish.species.nibbles[0], fish.species.nibbles[1]);
      fish.timer = rng.range(0.4, 0.9);
      fish.vx = 0;
      fish.vy = 0;
    }
    return null;
  }
  // At the lure: hold on it, easing back between nibbles.
  fish.x += (target.x - fish.face * 5 - fish.x) * Math.min(1, dt * 6);
  fish.y += (target.y - fish.y) * Math.min(1, dt * 6);
  fish.timer -= dt;
  if (fish.mode === 'nibble' && fish.timer <= 0) {
    fish.x += fish.face * 6;
    if (fish.nibbles > 0) {
      fish.nibbles -= 1;
      fish.timer = rng.range(0.6, 1.25);
      return 'nibble';
    }
    fish.mode = 'bite';
    fish.timer = fish.species.window;
    return 'bite';
  }
  if (fish.mode === 'bite' && fish.timer <= 0) {
    sendAway(fish);
    return 'spat';
  }
  return null;
}

/** The player strikes. 'hooked' when the fish has taken it, 'spooked' on a nibble, else 'nothing'. */
export function strike(fish) {
  if (fish === null) return 'nothing';
  if (fish.mode === 'bite') return 'hooked';
  if (fish.mode === 'nibble') {
    sendAway(fish);
    return 'spooked';
  }
  return 'nothing';
}
