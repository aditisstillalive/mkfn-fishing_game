// Paints one frame in layers: sky and shore, the water and its bed, the free fish, the depth haze,
// the hooked fish kept crisp in front, the surface and splashes, the dock and line, then the
// interface and any card on top. A shake after a strike, a leap or a snap jolts the world layers.
import { WATERLINE } from '../config.js';
import { isNight } from '../rules/bite.js';
import { daylight } from './daylight.js';
import { drawSky } from './sky.js';
import { drawBed, drawDepthHaze, drawEffects, drawSurface, drawWaterBody } from './water.js';
import { drawFish } from './fish-art.js';
import { drawAnglerSide } from './angler.js';
import { drawHud } from '../ui/hud.js';
import { drawLandedCard, drawLedger, drawPaused, drawTitle } from '../ui/cards.js';
import { summarizeDay } from '../rules/ledger.js';

function fishTilt(fish) {
  const speed = Math.abs(fish.vx) + 1;
  return Math.max(-0.35, Math.min(0.35, (fish.vy / speed) * 0.6)) * fish.face;
}

function drawSchool(ctx, state, glow) {
  for (const fish of state.school.fish) {
    const shake = fish.mode === 'nibble' || fish.mode === 'bite' ? Math.sin(state.time * 30) * 0.06 : 0;
    drawFish(ctx, fish.species, fish.x, fish.y, fish.len, { face: fish.face, phase: fish.phase, swim: 1, tilt: fishTilt(fish) + shake, glow });
  }
}

function drawHooked(ctx, state, glow) {
  const f = state.fight;
  if (!f) return;
  const fish = f.fish;
  const tell = f.state === 'tell' ? Math.sin(state.time * 50) * 0.12 : 0;
  const tilt = f.state === 'jump' ? -0.5 * fish.face : (f.reeling ? -0.12 : 0.08) * fish.face + tell;
  // A warm glow marks the fish on the line apart from the free ones around it, red when it runs.
  ctx.save();
  ctx.shadowColor = f.state === 'rest' ? 'rgba(255,226,140,0.9)' : 'rgba(255,110,80,0.95)';
  ctx.shadowBlur = 16;
  drawFish(ctx, fish.species, fish.x, fish.y, fish.len, { face: fish.face, phase: fish.phase, swim: f.state === 'rest' ? 0.6 : 1.4, tilt, glow });
  ctx.restore();
}

/** Draw the frame. ui: { paused, showLog } from the page, never part of the rules. */
export function drawScene(ctx, state, ui) {
  const pal = daylight(state.minute);
  const glow = isNight(state.minute) ? 1 : 0.25;
  ctx.save();
  if (state.shake > 0.2) ctx.translate(Math.sin(state.time * 71) * state.shake * 0.6, Math.cos(state.time * 53) * state.shake * 0.4);
  drawSky(ctx, state, pal);
  drawWaterBody(ctx, state, pal);
  drawBed(ctx, state, pal);
  drawSchool(ctx, state, glow);
  drawDepthHaze(ctx, pal);
  const airborne = state.fight && state.fight.fish.y < WATERLINE;
  if (!airborne) drawHooked(ctx, state, glow);
  drawSurface(ctx, state, pal);
  drawEffects(ctx, state.effects);
  drawAnglerSide(ctx, state, pal);
  if (airborne) drawHooked(ctx, state, glow);
  ctx.restore();
  drawHud(ctx, state);
  if (state.mode === 'title') drawTitle(ctx);
  else if (state.mode === 'landed') drawLandedCard(ctx, state);
  if (state.mode === 'ledger') drawLedger(ctx, state, state.summary);
  else if (ui.showLog && state.mode !== 'title') drawLedger(ctx, state, summarizeDay(state.ledger));
  if (ui.paused) drawPaused(ctx);
}
