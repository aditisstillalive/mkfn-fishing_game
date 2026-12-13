// The game's one state machine. A day on the lake runs title -> idle -> charge (power meter) ->
// flight -> wait (float in the water, fish come and nibble) -> fight -> landed (weighed and logged)
// -> idle ... until dusk closes the books (ledger, with the shop) and the next day begins.
// One input drives play: the button (mouse or Space) held or not; commands pick lures, spots, depth.
import { DAY, LAND, REEL, STEP, WATERLINE } from '../config.js';
import { SPOTS } from '../data/spots.js';
import { LURES } from '../data/gear.js';
import { createRandom } from '../random.js';
import { createSchool, sendAway, stepSchool } from './school.js';
import { lookForTaker, stepTaker, strike } from './bite.js';
import { flightPoint, launch, makeRig, meterPower, stepRig } from './cast.js';
import { startFight, stepFight } from './fight.js';
import { buy, closeDay, createLedger, gearOf, marketOrder, recordCatch, startNextDay } from './ledger.js';
import { addBubbles, addFloater, addRipple, addSplash, createEffects, stepEffects } from './effects.js';

const LANDED_MIN_SHOW = 0.7;

export function createWorld(seed) {
  const world = { seed, rng: createRandom(seed), state: null };
  world.state = freshState(world.rng, createRandom(seed ^ 0x5bd1e995));
  return world;
}

function freshState(rng, fxRng) {
  const minute = DAY.start;
  return {
    mode: 'title', minute, time: 0, spot: 0, lure: 1, depths: LURES.map((l) => l.start),
    school: createSchool(SPOTS[0], minute, rng), rig: null, flight: null, held: 0, power: 0,
    taker: null, fight: null, landed: null, summary: null, toast: null,
    holding: false, holdLock: false, shake: 0, effects: createEffects(fxRng), ledger: createLedger(),
    sounds: [],
  };
}

function toast(state, text, tone) {
  state.toast = { text, tone, age: 0 };
}

function lureOwned(state, index) {
  const lure = LURES[index];
  return lure.owned || state.ledger.owned[lure.id] === true;
}

// ---- commands (keys, clicks, the autopilot) ----

export function selectLure(world, index) {
  const s = world.state;
  if (index < 0 || index >= LURES.length || !lureOwned(s, index)) return false;
  if (s.mode !== 'idle' && s.mode !== 'title') return false;
  s.lure = index;
  return true;
}

export function changeSpot(world, delta) {
  const s = world.state;
  if (s.mode !== 'idle') return false;
  s.spot = (s.spot + delta + SPOTS.length) % SPOTS.length;
  s.minute = Math.min(DAY.end, s.minute + DAY.travelMinutes);
  s.school = createSchool(SPOTS[s.spot], s.minute, world.rng);
  toast(s, `Rowed to ${SPOTS[s.spot].name} (+${DAY.travelMinutes} min)`, 'info');
  return true;
}

export function changeDepth(world, delta) {
  const s = world.state;
  const lure = LURES[s.lure];
  // Set before the cast or while the lure sits in the water; not mid-air, mid-fight or off the water.
  if (!['idle', 'charge', 'wait'].includes(s.mode) || lure.kind === 'top') return false;
  const next = Math.max(lure.depth[0], Math.min(lure.depth[1], s.depths[s.lure] + delta * 20));
  s.depths[s.lure] = next;
  if (s.rig) {
    s.rig.depth = next;
    s.rig.settled = false;
  }
  return true;
}

export function buyItem(world, id) {
  const s = world.state;
  return s.mode === 'ledger' && buy(s.ledger, id);
}

/** From the ledger: the next day, or a new season when this one is over. */
export function nextDay(world) {
  const s = world.state;
  if (s.mode !== 'ledger') return false;
  if (s.summary.seasonWon || s.summary.seasonLost) {
    // Every new season gets its own lake: a fresh seed per retry, not one tied to the day it ended.
    world.season = (world.season ?? 0) + 1;
    world.rng = createRandom(world.seed + 7919 * world.season);
    world.state = freshState(world.rng, s.effects.rng);
    world.state.mode = 'idle';
    world.state.holdLock = true;
    return true;
  }
  startNextDay(s.ledger);
  s.minute = DAY.start;
  s.spot = 0;
  s.school = createSchool(SPOTS[0], s.minute, world.rng);
  s.summary = null;
  s.mode = 'idle';
  s.holdLock = true;
  toast(s, `Day ${s.ledger.day}: the market wants ${marketText(s)}`, 'info');
  return true;
}

function marketText(s) {
  return `${marketOrder(s.ledger)}c of fish by dusk`;
}

// ---- the step ----

function endDay(s) {
  s.summary = closeDay(s.ledger);
  s.mode = 'ledger';
  s.rig = null;
  s.taker = null;
  s.flight = null;
}

function loseTaker(s) {
  if (s.taker) sendAway(s.taker);
  s.taker = null;
}

function onPress(world) {
  const s = world.state;
  const rng = world.rng;
  if (s.mode === 'title') {
    s.mode = 'idle';
    s.holdLock = true;
    toast(s, `Day 1: the market wants ${marketText(s)}`, 'info');
  } else if (s.mode === 'idle') {
    s.mode = 'charge';
    s.held = 0;
  } else if (s.mode === 'wait') {
    const result = strike(s.taker);
    if (result === 'hooked') {
      s.fight = startFight(s.taker, gearOf(s.ledger), rng);
      s.ledger.tally.hooked += 1;
      s.school.fish = s.school.fish.filter((f) => f !== s.taker);
      s.taker = null;
      s.mode = 'fight';
      s.shake = 6;
      s.sounds.push('hook');
      addSplash(s.effects, s.rig.x, 1.4);
      addFloater(s.effects, s.rig.x, WATERLINE - 40, 'HOOKED!', '#ffe08a', 26);
      s.rig = null;
    } else if (result === 'spooked') {
      s.taker = null;
      toast(s, 'Too early: it felt the hook and bolted. Wait for the plunge.', 'warn');
      s.sounds.push('warn');
    }
  } else if (s.mode === 'landed' && s.landed.age > LANDED_MIN_SHOW) {
    s.mode = 'idle';
    s.landed = null;
    s.holdLock = true;
  }
}

function onRelease(world) {
  const s = world.state;
  if (s.mode === 'charge') {
    s.power = meterPower(s.held);
    s.flight = launch(s.power, LURES[s.lure]);
    s.mode = 'flight';
    s.ledger.tally.casts += 1;
  }
}

function stepFlight(world, dt) {
  const s = world.state;
  s.flight.t += dt;
  const p = flightPoint(s.flight);
  if (!p.done) return;
  s.rig = makeRig(s.flight.x1, LURES[s.lure], s.depths[s.lure]);
  s.flight = null;
  s.mode = 'wait';
  addSplash(s.effects, s.rig.x, 0.6);
  addBubbles(s.effects, s.rig.x, WATERLINE + 10, 5);
  s.sounds.push('plop');
}

function stepWait(world, dt, holding) {
  const s = world.state;
  const spot = SPOTS[s.spot];
  const rig = s.rig;
  stepRig(rig, spot, dt);
  // Reeling the lure back works until a fish has its mouth on it; one still coming follows it in.
  if (holding && (s.taker === null || s.taker.mode === 'approach')) {
    rig.x -= REEL.retrieve * dt;
    rig.settled = rig.top;
    if (rig.x <= LAND.x + 40) {
      if (s.taker) sendAway(s.taker);
      s.taker = null;
      s.rig = null;
      s.mode = 'idle';
      s.holdLock = true;
      return;
    }
  }
  if (s.taker === null) {
    s.taker = lookForTaker(s.school, rig, LURES[s.lure], s.minute, dt, world.rng);
    return;
  }
  const event = stepTaker(s.taker, rig, dt, world.rng);
  if (event === 'nibble') {
    rig.dipVel += 7;
    s.sounds.push('nibble');
    addRipple(s.effects, rig.x, 0.6);
  } else if (event === 'bite') {
    s.ledger.tally.takes += 1;
    s.sounds.push('bite');
    addRipple(s.effects, rig.x, 1.8);
    addBubbles(s.effects, rig.x, WATERLINE + 8, 6);
  } else if (event === 'spat') {
    s.taker = null;
    toast(s, 'Too slow: it spat the lure. Strike the moment the float plunges.', 'warn');
    s.sounds.push('warn');
  }
  if (s.taker && s.taker.mode === 'bite') {
    rig.dip += (1 - rig.dip) * Math.min(1, dt * 16);
    rig.dipVel = 0;
  }
}

function stepFightMode(world, dt, holding) {
  const s = world.state;
  const fight = s.fight;
  const result = stepFight(fight, SPOTS[s.spot], dt, holding, world.rng);
  for (const event of fight.events) {
    if (event === 'leap' || event === 'splashdown') {
      addSplash(s.effects, fight.fish.x, 1.6);
      s.shake = Math.max(s.shake, 5);
      s.sounds.push('splash');
    }
  }
  fight.events.length = 0;
  if (fight.fish.y < WATERLINE + 30 && fight.state !== 'jump' && world.rng.chance(dt * 3 * (fight.state === 'run' ? 3 : 1))) {
    addRipple(s.effects, fight.fish.x, 0.5);
  }
  // Air shaken from the gills as it fights: more when it runs.
  if (fight.state !== 'jump' && s.effects.rng.chance(dt * (fight.state === 'run' ? 9 : 3))) {
    addBubbles(s.effects, fight.fish.x + fight.fish.face * fight.fish.len * 0.45, fight.fish.y, 2);
  }
  if (result === 'landed') {
    const entry = recordCatch(s.ledger, fight.fish, s.minute, SPOTS[s.spot]);
    s.landed = { fish: fight.fish, entry, age: 0 };
    s.mode = 'landed';
    s.fight = null;
    s.shake = 8;
    s.sounds.push('land');
    addSplash(s.effects, LAND.x + 20, 2.4);
    addFloater(s.effects, LAND.x + 40, WATERLINE - 70, `+${entry.coins}c`, '#ffd76a', 30);
  } else if (result === 'snap' || result === 'thrown') {
    s.ledger.tally.lost += 1;
    sendAway(fight.fish);
    s.school.fish.push(fight.fish);
    s.fight = null;
    s.mode = 'idle';
    s.holdLock = true;
    s.shake = result === 'snap' ? 12 : 4;
    s.sounds.push(result === 'snap' ? 'snap' : 'warn');
    toast(s, result === 'snap' ? 'SNAP! Too much tension: ease off when it runs.' : 'Slack line: it threw the hook. Keep some tension on.', 'bad');
  }
}

/**
 * Advance the world by dt seconds with the button held or not. Returns nothing; read world.state.
 */
export function stepWorld(world, dt, holdingInput) {
  const s = world.state;
  if (s.holdLock && !holdingInput) s.holdLock = false;
  const holding = holdingInput && !s.holdLock;
  if (holding && !s.holding) onPress(world);
  if (!holding && s.holding) onRelease(world);
  s.holding = holding && !s.holdLock;

  s.time += dt;
  stepEffects(s.effects, dt);
  s.shake = Math.max(0, s.shake - dt * 30);
  if (s.toast) {
    s.toast.age += dt;
    if (s.toast.age > 4.5) s.toast = null;
  }
  if (s.mode === 'ledger') return;

  const spot = SPOTS[s.spot];
  if (s.mode !== 'title' && s.mode !== 'landed') s.minute = Math.min(DAY.end, s.minute + dt * DAY.minutesPerSecond);
  stepSchool(s.school, spot, s.minute, dt, world.rng);

  if (s.mode === 'charge') {
    s.held += dt;
    s.power = meterPower(s.held);
  } else if (s.mode === 'flight') stepFlight(world, dt);
  else if (s.mode === 'wait') stepWait(world, dt, s.holding);
  else if (s.mode === 'fight') stepFightMode(world, dt, s.holding);
  else if (s.mode === 'landed') s.landed.age += dt;

  if (s.minute >= DAY.end && (s.mode === 'idle' || s.mode === 'charge' || s.mode === 'wait')) {
    loseTaker(s);
    endDay(s);
  }
}

export { STEP };
