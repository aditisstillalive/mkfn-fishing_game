// The screenshot scenes behind ?shot=fight|bite|landed|ledger. Each one lets the autopilot fish one
// real seeded day by the game's own rules and stops on the first calm frame that shows its moment,
// so all four shots come from the same day and every number in them agrees. Nothing is faked:
// a scene that finds no frame for its strict test settles for its looser one.
import { STEP, WATERLINE } from '../config.js';
import { createWorld, stepWorld } from '../rules/world.js';
import { effectsSettled } from '../rules/effects.js';
import { autopilotStep, createAutopilot } from './autopilot.js';

const MAX_STEPS = 60 * 60 * 11;

const calm = (s) => effectsSettled(s.effects) && (s.toast === null || s.toast.age > 4.2);

/** For each scene, tests from strict to loose; the frame is the first that passes the strictest test met. */
const SCENES = {
  fight: [
    (s) => s.mode === 'fight' && s.spot === 2 && s.fight.fish.kg >= 2.5 && s.fight.fish.len >= 125 && s.fight.time > 4 && s.fight.state === 'rest'
      && s.fight.reeling && s.fight.tension > 0.42 && s.fight.tension < 0.75
      && s.fight.fish.x > 600 && s.fight.fish.x < 900 && s.fight.fish.y > WATERLINE + 80 && s.ledger.catches.length >= 8 && calm(s),
    (s) => s.mode === 'fight' && s.fight.fish.kg >= 1.5 && s.fight.time > 3 && s.fight.state === 'rest' && s.fight.tension > 0.45 && s.fight.tension < 0.78
      && s.fight.fish.x > 500 && s.fight.fish.x < 950 && s.fight.fish.y > WATERLINE + 50 && calm(s),
    (s) => s.mode === 'fight' && s.fight.tension > 0.35 && s.fight.tension < 0.8,
  ],
  bite: [
    (s) => s.mode === 'wait' && s.spot === 0 && s.taker && s.taker.mode === 'bite' && s.taker.species.window - s.taker.timer >= 0.1 && s.rig.x < 900
      && ['perch', 'trout'].includes(s.taker.species.id) && s.ledger.catches.length >= 1 && calm(s),
    (s) => s.mode === 'wait' && s.taker && s.taker.mode === 'bite' && s.taker.species.window - s.taker.timer >= 0.1 && calm(s),
    (s) => s.mode === 'wait' && s.taker && s.taker.mode === 'bite',
  ],
  landed: [
    (s) => s.mode === 'landed' && s.spot === 3 && s.minute > 1110 && s.landed.fish.kg >= 3 && s.landed.age >= 1.6 && calm(s),
    (s) => s.mode === 'landed' && s.spot === 3 && s.minute > 1110 && s.landed.age >= 1.6 && calm(s),
    (s) => s.mode === 'landed' && s.minute > 1000 && s.landed.age >= 1.6 && calm(s),
    (s) => s.mode === 'landed' && s.landed.age >= 1.6,
  ],
  ledger: [(s) => s.mode === 'ledger'],
};

function play(seed, stopAt, tests) {
  const world = createWorld(seed);
  const pilot = createAutopilot(seed);
  const found = tests ? tests.map(() => -1) : null;
  for (let i = 0; i < MAX_STEPS; i += 1) {
    if (i === stopAt) return world;
    stepWorld(world, STEP, autopilotStep(pilot, world, STEP));
    if (tests) {
      tests.forEach((test, k) => {
        if (found[k] < 0 && test(world.state)) found[k] = i + 1;
      });
      if (found[0] >= 0) break;
    }
    if (world.state.mode === 'ledger' && (!tests || tests.length === 1)) {
      if (tests) found[0] = i + 1;
      break;
    }
  }
  return found ?? world;
}

/** The world as it stands at the named scene's moment, for a seed. */
export function stageShot(name, seed) {
  const tests = SCENES[name] ?? SCENES.fight;
  const found = play(seed, -1, tests);
  const at = found.find((step) => step >= 0) ?? MAX_STEPS;
  const world = play(seed, at, null);
  world.state.sounds.length = 0;
  return world;
}
