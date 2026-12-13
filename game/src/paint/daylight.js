// The light of the day: sky, water and sun colours keyed to the clock, blended between keyframes,
// so dawn is rose and blue, noon is clear, dusk burns orange and night goes ink-blue.
import { mixColor } from './canvas-kit.js';

const KEYS = [
  { m: 300, top: '#18234a', low: '#e39a78', haze: '#f2b48e', surf: '#3b5a73', deep: '#0a1828', light: 0.42 },
  { m: 390, top: '#35619c', low: '#f5cf9f', haze: '#fbe3c0', surf: '#3f7d90', deep: '#0c2638', light: 0.75 },
  { m: 600, top: '#2f80cf', low: '#b9def0', haze: '#e3f3fa', surf: '#3c93a6', deep: '#0b3045', light: 1 },
  { m: 930, top: '#2f7cc6', low: '#c4e2ee', haze: '#eaf4f2', surf: '#3b8ea0', deep: '#0b2e42', light: 1 },
  { m: 1050, top: '#3f63a6', low: '#f2c588', haze: '#f8dcaa', surf: '#3a7686', deep: '#0b2737', light: 0.82 },
  { m: 1140, top: '#28306a', low: '#ef8a58', haze: '#f6a873', surf: '#325670', deep: '#0a1c2c', light: 0.56 },
  { m: 1200, top: '#121838', low: '#6f416a', haze: '#8c5677', surf: '#1f3a54', deep: '#061424', light: 0.32 },
  { m: 1260, top: '#090d24', low: '#262849', haze: '#33345a', surf: '#15283e', deep: '#040c18', light: 0.2 },
];

/** The palette at a minute of the day. */
export function daylight(minute) {
  let a = KEYS[0];
  let b = KEYS[KEYS.length - 1];
  for (let i = 0; i < KEYS.length - 1; i += 1) {
    if (minute >= KEYS[i].m && minute <= KEYS[i + 1].m) {
      a = KEYS[i];
      b = KEYS[i + 1];
      break;
    }
  }
  if (minute <= KEYS[0].m) b = a;
  if (minute >= KEYS[KEYS.length - 1].m) a = b;
  const t = a === b ? 0 : (minute - a.m) / (b.m - a.m);
  const out = { light: a.light + (b.light - a.light) * t };
  for (const key of ['top', 'low', 'haze', 'surf', 'deep']) out[key] = mixColor(a[key], b[key], t);
  return out;
}

/** The sun's place over the far shore (or null at night), sunrise 05:30, sunset 19:30. */
export function sunPosition(minute) {
  const u = (minute - 330) / (1170 - 330);
  if (u < -0.05 || u > 1.05) return null;
  return { x: 120 + u * 1040, y: 250 - Math.sin(Math.PI * Math.max(0, Math.min(1, u))) * 200, u };
}

/** The moon's place, rising as the sun goes down. */
export function moonPosition(minute) {
  if (minute < 1110) return null;
  const u = (minute - 1110) / 240;
  return { x: 1080 - u * 420, y: 230 - Math.min(1, u * 1.4) * 150 };
}
