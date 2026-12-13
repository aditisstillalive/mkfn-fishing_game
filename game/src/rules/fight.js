// The fight: line tension between a reeling angler and a fish that rests, warns, runs and leaps.
// Hold to reel: the fish comes in, tension rises. A run pulls hard, so ease off when the fish
// shakes before it goes; too much tension for too long snaps the line, too little throws the hook.
// The fish tires with every second of pressure, comes up in the water and rests longer.
import { LAND, REEL, TENSION, WATERLINE } from '../config.js';
import { depthAt } from '../data/spots.js';

const FORCE = { rest: 0.3, tell: 0.42, run: 1.25, jump: 1 };
const TELL_TIME = 0.55;
export const JUMP_TIME = 0.95;
const JUMP_HEIGHT = 70;

export function startFight(fish, gear, rng) {
  fish.mode = 'hooked';
  return {
    fish, gear, tension: 0.45, stamina: 1, state: 'rest', timer: rng.range(0.5, 1),
    snapTime: 0, slackTime: 0, time: 0, peak: 0.45, reeling: false, jumpFrom: 0, events: [],
    startX: fish.x,
  };
}

/** How hard this fish pulls right now, as a share of what the line holds. */
export function fishPull(fight) {
  const sp = fight.fish.species;
  const base = sp.strength * (0.5 + 0.5 * fight.fish.size) / fight.gear.line;
  return base * (0.35 + 0.65 * fight.stamina) * FORCE[fight.state];
}

function nextState(fight, rng) {
  const sp = fight.fish.species;
  if (fight.state === 'rest') {
    if (rng.next() < sp.runChance * (0.25 + 0.75 * fight.stamina)) {
      fight.state = 'tell';
      fight.timer = TELL_TIME;
    } else fight.timer = rng.range(0.8, 2) * (1.5 - 0.6 * fight.stamina);
  } else if (fight.state === 'tell') {
    if (rng.next() < sp.jumpChance && fight.fish.y < WATERLINE + 160) {
      fight.state = 'jump';
      fight.timer = JUMP_TIME;
      fight.jumpFrom = fight.fish.x;
      fight.events.push('leap');
    } else {
      fight.state = 'run';
      fight.timer = rng.range(0.8, 1.9) * (0.5 + 0.5 * fight.stamina);
      fight.events.push('run');
    }
  } else {
    if (fight.state === 'jump') fight.events.push('splashdown');
    fight.state = 'rest';
    fight.timer = rng.range(0.9, 2.1) * (1.5 - 0.6 * fight.stamina);
  }
}

/** One step of the fight. Returns 'landed', 'snap', 'thrown' or null; fight.events gets splashes. */
export function stepFight(fight, spot, dt, reeling, rng) {
  const fish = fight.fish;
  const sp = fish.species;
  fight.time += dt;
  fight.reeling = reeling;
  fight.timer -= dt;
  if (fight.timer <= 0) nextState(fight, rng);

  const pull = fishPull(fight);
  let target = reeling ? 0.3 + 1.0 * pull : 0.05 + 0.5 * pull;
  if (fight.state === 'jump' && reeling) target += 0.3;
  const wobble = Math.sin(fight.time * 23) * 0.012 + Math.sin(fight.time * 7.3) * 0.02 * pull;
  fight.tension += (target - fight.tension) * Math.min(1, dt * 5);
  fight.tension = Math.max(0, Math.min(1.25, fight.tension + wobble * dt * 8));
  fight.peak = Math.max(fight.peak, fight.tension);

  // Where the fish goes: reeled toward the dock, or running for open water.
  if (reeling) fish.x -= REEL.speed * fight.gear.reel * Math.max(0.06, 1 - pull * 1.05) * dt;
  if (fight.state === 'run' || fight.state === 'jump') fish.x += REEL.run * pull * (reeling ? 0.45 : 1) * dt;
  else if (!reeling) fish.x += 10 * dt;
  fish.x = Math.min(fish.x, 1240);
  // A leap never carries it onto the dock: it stays over water until it splashes down.
  if (fight.state === 'jump') fish.x = Math.max(fish.x, LAND.x + 24);

  if (fight.state === 'jump') {
    const u = 1 - fight.timer / JUMP_TIME;
    fish.y = WATERLINE - Math.sin(Math.PI * u) * JUMP_HEIGHT * (0.6 + 0.4 * fight.stamina) + 8;
  } else {
    const half = fish.len * sp.art.h + 6;
    const deep = WATERLINE + Math.min(sp.depth[0] + (sp.depth[1] - sp.depth[0]) * 0.6, depthAt(spot, fish.x) - half - 4);
    const tired = WATERLINE + 26 + half;
    let ty = tired + (Math.max(tired, deep) - tired) * fight.stamina;
    const nearDock = Math.max(0, Math.min(1, 1 - (fish.x - LAND.x) / 200));
    ty += (LAND.y - ty) * nearDock;
    fish.y += (ty - fish.y) * Math.min(1, dt * 1.6);
  }
  fish.face = fight.state === 'run' || fight.state === 'jump' ? 1 : -1;
  fish.phase += dt * (fight.state === 'run' ? 16 : fight.state === 'tell' ? 22 : 7);

  fight.stamina = Math.max(0, fight.stamina - dt * (0.03 + 0.1 * fight.tension + (fight.state === 'run' ? 0.05 : 0)) / sp.stamina);

  if (fight.tension >= TENSION.snap) fight.snapTime += dt;
  else fight.snapTime = Math.max(0, fight.snapTime - dt * 2);
  if (fight.tension < TENSION.slack) fight.slackTime += dt;
  else fight.slackTime = Math.max(0, fight.slackTime - dt * 2);

  if (fight.snapTime > TENSION.snapHold) return 'snap';
  if (fight.slackTime > TENSION.slackHold) return 'thrown';
  if (fish.x <= LAND.x + 24 && fight.state !== 'jump') return 'landed';
  return null;
}

/** How far the fish still is from the dock, 0 at the dock and 1 where it was hooked. */
export function fightProgress(fight) {
  const span = Math.max(1, fight.startX - LAND.x - 24);
  return Math.max(0, Math.min(1, 1 - (fight.fish.x - LAND.x - 24) / span));
}
