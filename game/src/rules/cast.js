// The cast: a power meter that swings while the button is held, a lure that flies in an arc to
// where that power and the lure's weight send it, then sinks under its float to the set depth.
import { CAST, ROD, WATERLINE } from '../config.js';
import { depthAt } from '../data/spots.js';

/** The meter's power after `held` seconds of holding: up to full and back down, again and again. */
export function meterPower(held) {
  const phase = (held / CAST.meterPeriod) * 2;
  return 1 - Math.abs((phase % 2) - 1);
}

/** Where a cast of this power with this lure lands, in screen x. */
export function castReach(power, lure) {
  return CAST.minX + power * (CAST.maxX - CAST.minX) * lure.range;
}

export function launch(power, lure) {
  const x1 = castReach(power, lure);
  return { x0: ROD.tipX, y0: ROD.tipY, x1, t: 0, dur: CAST.flightBase + CAST.flightPower * power, power };
}

/** The lure's place along its flight at time t: a parabola from the rod tip to the water. */
export function flightPoint(flight) {
  const u = Math.min(1, flight.t / flight.dur);
  const x = flight.x0 + (flight.x1 - flight.x0) * u;
  const lift = 120 + 140 * flight.power;
  const y = flight.y0 + (WATERLINE - flight.y0) * u - Math.sin(Math.PI * u) * lift;
  return { x, y, done: u >= 1 };
}

/** The rig in the water: float at the surface, lure hanging `depth` px under it (never in the mud). */
export function makeRig(x, lure, depth) {
  return { x, y: WATERLINE + 2, depth: lure.kind === 'top' ? 0 : depth, settled: lure.kind === 'top', dip: 0, dipVel: 0, sinkRate: lure.sink, top: lure.kind === 'top' };
}

export function rigFloor(rig, spot) {
  return WATERLINE + Math.max(2, depthAt(spot, rig.x) - 10);
}

/** Sink (or lift) the lure toward its depth and let the float settle after a twitch. */
export function stepRig(rig, spot, dt) {
  const want = Math.min(WATERLINE + 2 + rig.depth, rigFloor(rig, spot));
  if (rig.top) rig.y = WATERLINE + 2;
  else if (Math.abs(want - rig.y) <= rig.sinkRate * dt) {
    rig.y = want;
    rig.settled = true;
  } else rig.y += Math.sign(want - rig.y) * rig.sinkRate * dt;
  // The float: a damped spring pulled back to the surface.
  rig.dipVel += (-rig.dip * 60 - rig.dipVel * 7) * dt;
  rig.dip += rig.dipVel * dt;
}
