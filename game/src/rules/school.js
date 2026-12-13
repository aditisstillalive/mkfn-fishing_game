// The fish swimming at the current spot: who is there (by spot and hour), where they cruise
// (inside their depth band, above the lake bed) and how they leave and arrive as the day turns.
import { WATERLINE } from '../config.js';
import { SPECIES_BY_ID, speciesActivity } from '../data/species.js';
import { depthAt } from '../data/spots.js';

const MIN_X = 330;
const MAX_X = 1250;
const EXIT_X = 1360;

/** The y range a fish of this size may swim in at x: its species band, clear of the bed. */
export function swimBand(spot, fish, x) {
  const half = fish.len * fish.species.art.h + 6;
  const top = WATERLINE + Math.max(fish.species.depth[0], half + 8);
  const bed = WATERLINE + depthAt(spot, x) - half - 4;
  const bottom = Math.min(WATERLINE + fish.species.depth[1], bed);
  return bottom < top ? [Math.min(top, bed), Math.min(top, bed)] : [top, bottom];
}

function pickSpecies(spot, minute, rng) {
  const entries = Object.entries(spot.fish).map(([id, weight]) => [SPECIES_BY_ID[id], weight * (0.15 + speciesActivity(SPECIES_BY_ID[id], minute))]);
  return rng.weighted(entries);
}

function pickTarget(spot, fish, rng) {
  for (let tries = 0; tries < 8; tries += 1) {
    const x = rng.range(MIN_X + fish.len * 0.5, MAX_X);
    const [top, bottom] = swimBand(spot, fish, x);
    if (bottom >= top) {
      fish.tx = x;
      fish.ty = rng.range(top, bottom);
      return;
    }
  }
  fish.tx = MAX_X - 40;
  fish.ty = WATERLINE + depthAt(spot, MAX_X) * 0.5;
}

/** A new fish of a species, sized by a roll that favours small ones; from the open-water edge when entering. */
export function makeFish(spot, species, rng, school, entering) {
  const size = Math.pow(rng.next(), 1.45);
  const fish = {
    id: school.nextId++, species, size,
    kg: Math.round((species.kg[0] + (species.kg[1] - species.kg[0]) * size) * 100) / 100,
    len: species.lenPx[0] + (species.lenPx[1] - species.lenPx[0]) * size,
    x: 0, y: 0, vx: 0, vy: 0, face: -1, tx: 0, ty: 0,
    mode: 'wander', timer: 0, phase: rng.range(0, Math.PI * 2), nibbles: 0, pause: 0,
  };
  // Only where the water is deep enough for its band.
  let x = entering ? EXIT_X - 20 : rng.range(MIN_X + 60, MAX_X);
  for (let tries = 0; tries < 10 && !entering; tries += 1) {
    if (depthAt(spot, x) > species.depth[0] + fish.len * species.art.h + 20) break;
    x = rng.range(MIN_X + 60, MAX_X);
  }
  const [top, bottom] = swimBand(spot, fish, Math.min(x, MAX_X));
  fish.x = x;
  fish.y = rng.range(top, bottom);
  fish.face = entering ? -1 : rng.chance(0.5) ? 1 : -1;
  pickTarget(spot, fish, rng);
  return fish;
}

export function createSchool(spot, minute, rng) {
  const school = { fish: [], nextId: 1, arrival: 0, turnover: 0 };
  for (let i = 0; i < spot.population; i += 1) school.fish.push(makeFish(spot, pickSpecies(spot, minute, rng), rng, school, false));
  return school;
}

/** Move one fish toward where it is going at its cruise speed, turning smoothly. */
function swim(spot, fish, dt, minute, rng) {
  const act = speciesActivity(fish.species, minute);
  const pace = fish.mode === 'flee' ? 2.6 : fish.mode === 'approach' ? 1.3 : 1;
  const speed = fish.species.cruise * (0.5 + 0.5 * act) * pace;
  if (fish.pause > 0) {
    fish.pause -= dt;
    fish.vx *= 1 - Math.min(1, dt * 3);
    fish.vy *= 1 - Math.min(1, dt * 3);
  } else {
    const dx = fish.tx - fish.x;
    const dy = fish.ty - fish.y;
    const dist = Math.hypot(dx, dy) || 1;
    const want = Math.min(speed, dist * 3);
    const steer = Math.min(1, dt * (fish.mode === 'approach' ? 3 : 1.6));
    fish.vx += (dx / dist * want - fish.vx) * steer;
    fish.vy += (dy / dist * want - fish.vy) * steer;
    if (dist < 10 && fish.mode === 'wander') {
      pickTarget(spot, fish, rng);
      if (rng.chance(0.4)) fish.pause = rng.range(0.6, 2);
    }
  }
  fish.x += fish.vx * dt;
  fish.y += fish.vy * dt;
  if (fish.mode === 'wander') {
    const [top, bottom] = swimBand(spot, fish, Math.min(Math.max(fish.x, MIN_X), MAX_X));
    fish.y = Math.min(Math.max(fish.y, top), bottom);
  } else if (fish.mode === 'approach') {
    // Leaving its band to rise to a floating fly or drop to a deep spoon, never out of the water.
    fish.y = Math.max(fish.y, WATERLINE + fish.len * fish.species.art.h * 0.6);
  }
  if (fish.vx > 6) fish.face = 1;
  else if (fish.vx < -6) fish.face = -1;
  fish.phase += dt * (3 + Math.hypot(fish.vx, fish.vy) / 9);
}

/** Fish that swim into each other's space ease apart up and down, as real ones keep their distance. */
function keepApart(school, dt) {
  const list = school.fish;
  for (let i = 0; i < list.length; i += 1) {
    const a = list[i];
    if (a.mode !== 'wander') continue;
    for (let j = i + 1; j < list.length; j += 1) {
      const b = list[j];
      if (b.mode !== 'wander') continue;
      const reachX = (a.len + b.len) * 0.5;
      const reachY = (a.len * a.species.art.h + b.len * b.species.art.h) * 1.3 + 12;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (Math.abs(dx) > reachX || Math.abs(dy) > reachY) continue;
      const push = (1 - Math.abs(dy) / reachY) * 70 * dt;
      const side = dy >= 0 ? 1 : -1;
      a.vy -= side * push;
      b.vy += side * push;
      a.ty -= side * push;
      b.ty += side * push;
    }
  }
}

/** Send a fish away to open water (spooked, missed, or its hours are over). */
export function sendAway(fish) {
  fish.mode = 'flee';
  fish.tx = EXIT_X + 60;
  fish.ty = fish.y;
  fish.pause = 0;
}

/**
 * Advance every free fish (the ones at the lure are moved by the bite rules), let gone ones leave,
 * let fish of this hour arrive, and now and then send off one whose hours are over.
 */
export function stepSchool(school, spot, minute, dt, rng) {
  for (const fish of school.fish) {
    if (fish.mode === 'nibble' || fish.mode === 'bite') {
      fish.phase += dt * 4;
      continue;
    }
    swim(spot, fish, dt, minute, rng);
  }
  keepApart(school, dt);
  school.fish = school.fish.filter((fish) => !(fish.mode === 'flee' && fish.x > EXIT_X));
  school.arrival -= dt;
  if (school.fish.length < spot.population && school.arrival <= 0) {
    school.fish.push(makeFish(spot, pickSpecies(spot, minute, rng), rng, school, true));
    school.arrival = rng.range(3, 7);
  }
  school.turnover -= dt;
  if (school.turnover <= 0) {
    school.turnover = 15;
    let sleepiest = null;
    for (const fish of school.fish) {
      if (fish.mode !== 'wander') continue;
      const act = speciesActivity(fish.species, minute);
      if (act < 0.35 && (sleepiest === null || act < speciesActivity(sleepiest.species, minute))) sleepiest = fish;
    }
    if (sleepiest) sendAway(sleepiest);
  }
}
