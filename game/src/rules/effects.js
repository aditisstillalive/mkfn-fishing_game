// Short-lived feedback the painters draw: surface ripples, splash droplets, bubbles and floating
// numbers. They have their own seeded randomness so they never change how the fish behave.
import { WATERLINE } from '../config.js';

export function createEffects(rng) {
  return { rng, ripples: [], drops: [], bubbles: [], floaters: [] };
}

/** Rings that spread on the surface at x; size 1 is a bobber's twitch, 4 a landed fish. */
export function addRipple(fx, x, size) {
  fx.ripples.push({ x, r: 4, grow: 26 + size * 14, life: 0.9 + size * 0.25, age: 0, size });
}

/** Droplets thrown up from the surface at x, and a ripple under them. */
export function addSplash(fx, x, size, y = WATERLINE) {
  const count = Math.round(8 + size * 9);
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + fx.rng.range(-0.9, 0.9);
    const speed = fx.rng.range(80, 150 + size * 70);
    fx.drops.push({ x: x + fx.rng.range(-8, 8) * size, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: fx.rng.range(0.5, 0.9), r: fx.rng.range(1.4, 2.6 + size * 0.5) });
  }
  addRipple(fx, x, size);
}

export function addBubbles(fx, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    fx.bubbles.push({ x: x + fx.rng.range(-6, 6), y: y + fx.rng.range(-4, 4), r: fx.rng.range(1.2, 3.2), age: 0, life: fx.rng.range(0.8, 1.6), wob: fx.rng.range(0, 6) });
  }
}

/** A number or word that rises and fades (+24c, BITE!, SNAP). */
export function addFloater(fx, x, y, text, color, size = 22) {
  fx.floaters.push({ x, y, text, color, size, age: 0, life: 1.4 });
}

export function stepEffects(fx, dt) {
  for (const r of fx.ripples) { r.age += dt; r.r += r.grow * dt * (1 - r.age / r.life); }
  for (const d of fx.drops) { d.age += dt; d.vy += 420 * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
  for (const b of fx.bubbles) { b.age += dt; b.y -= (24 + b.r * 8) * dt; b.x += Math.sin(b.age * 6 + b.wob) * 10 * dt; }
  for (const f of fx.floaters) { f.age += dt; f.y -= 26 * dt; }
  fx.ripples = fx.ripples.filter((r) => r.age < r.life);
  fx.drops = fx.drops.filter((d) => d.age < d.life && d.y < WATERLINE + 4);
  fx.bubbles = fx.bubbles.filter((b) => b.age < b.life && b.y > WATERLINE + 2);
  fx.floaters = fx.floaters.filter((f) => f.age < f.life);
}

/** True when nothing is in the air or still spreading: a calm frame for a screenshot. */
export function effectsSettled(fx) {
  return fx.drops.length === 0 && fx.floaters.length === 0;
}
