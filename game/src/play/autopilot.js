// A steady angler that plays the real rules through the same button and commands a player uses:
// it follows a day plan of spots and lures, casts with a chosen power, waits out the nibbles,
// strikes on the plunge after a human-ish reaction time, and in a fight reels in the rests and
// gives line when the fish shakes to run. The screenshot scenes are staged by letting it fish.
import { createRandom } from '../random.js';
import { changeSpot, selectLure } from '../rules/world.js';

/** Where and with what it fishes through the day: [from minute, spot index, lure index]. */
const DAY_PLAN = [
  [0, 0, 1],
  [430, 0, 0],
  [560, 1, 2],
  [760, 2, 2],
  [1080, 3, 2],
];

const PATIENCE = 26;

/** A fresh human-ish reaction for the next take: usually quick, now and then far too slow. */
function rollReaction(rng) {
  return rng.chance(0.12) ? rng.range(0.6, 1.0) : rng.range(0.14, 0.38);
}

export function createAutopilot(seed) {
  const rng = createRandom(seed ^ 0x2f6b1d);
  return { rng, want: 0.8, waited: 0, last: false, reaction: rollReaction(rng), jumpy: false, lag: 0, greedy: false };
}

function planFor(minute) {
  let plan = DAY_PLAN[0];
  for (const row of DAY_PLAN) if (minute >= row[0]) plan = row;
  return plan;
}

/** The button for this step (true = held). May also change spot or lure through the commands. */
export function autopilotStep(pilot, world, dt) {
  const s = world.state;
  let hold = false;
  if (s.mode === 'title') hold = !pilot.last;
  else if (s.mode === 'idle') {
    const [, spot, lure] = planFor(s.minute);
    if (s.spot !== spot) changeSpot(world, 1);
    else {
      selectLure(world, lure);
      pilot.want = pilot.rng.range(0.45, 0.95);
      pilot.waited = 0;
      pilot.reaction = rollReaction(pilot.rng);
      pilot.jumpy = pilot.rng.chance(0.06);
      hold = !pilot.last;
    }
  } else if (s.mode === 'charge') hold = Math.abs(s.power - pilot.want) > 0.03 || s.held < 0.2;
  else if (s.mode === 'wait') {
    pilot.waited += dt;
    const taker = s.taker;
    if (taker && taker.mode === 'bite') {
      hold = taker.species.window - taker.timer >= pilot.reaction && !pilot.last;
      pilot.greedy = pilot.rng.chance(0.18);
    }
    else if (taker && taker.mode === 'nibble' && pilot.jumpy) hold = !pilot.last;
    else if (taker === null && pilot.waited > PATIENCE) hold = true;
  } else if (s.mode === 'fight') {
    // It notices a warning shake a little late, and sometimes keeps cranking into a run.
    const f = s.fight;
    const easing = f.state === 'tell' || f.state === 'run' || f.state === 'jump';
    pilot.lag = easing ? pilot.lag + dt : 0;
    const noticed = pilot.lag > 0.3;
    hold = (!easing || !noticed) && f.tension < 0.66;
    if (pilot.greedy && easing) hold = true;
    if (f.tension < 0.22) hold = true;
  } else if (s.mode === 'landed') hold = s.landed.age > 2.4 && !pilot.last;
  pilot.last = hold;
  return hold;
}
