// Below the waterline: the lake's body shading from the sky's colour to the deep, sun shafts,
// the spot's lake bed with stones and swaying weed, pilings and lily pads, the shimmering surface
// with the sky's reflection, a depth haze over everything deep, and the splash and ripple effects.
import { FLOOR_Y, VIEW, WATERLINE } from '../config.js';
import { depthAt, SPOTS } from '../data/spots.js';
import { hash01, mixColor, rgba } from './canvas-kit.js';
import { drawShoreReflection, lanternPoints } from './sky.js';

/** What lies on each spot's bed: a sunk log, the mill's lost millstone, a wrecked skiff, an anchor. */
function drawSunkenProps(ctx, spot, pal) {
  const wood = mixColor('#4a3522', pal.deep, 0.35);
  const iron = mixColor('#4b5157', pal.deep, 0.35);
  const at = (x) => WATERLINE + depthAt(spot, x);
  if (spot.scenery === 'reeds') {
    const y = at(880);
    ctx.save();
    ctx.translate(880, y - 8);
    ctx.rotate(-0.08);
    ctx.fillStyle = wood;
    ctx.fillRect(-90, -9, 180, 18);
    ctx.fillStyle = mixColor('#6a4c30', pal.deep, 0.35);
    ctx.beginPath();
    ctx.ellipse(90, 0, 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,20,10,0.5)';
    ctx.lineWidth = 1.5;
    for (let k = -70; k < 80; k += 28) {
      ctx.beginPath();
      ctx.moveTo(k, -8);
      ctx.lineTo(k + 18, 6);
      ctx.stroke();
    }
    ctx.restore();
  } else if (spot.scenery === 'mill') {
    const y = at(980);
    ctx.fillStyle = mixColor('#77746b', pal.deep, 0.4);
    ctx.beginPath();
    ctx.ellipse(980, y - 16, 44, 18, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = mixColor('#3c3a35', pal.deep, 0.4);
    ctx.beginPath();
    ctx.ellipse(980, y - 18, 10, 5, -0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (spot.scenery === 'cliff') {
    // The wrecked skiff on its side at the foot of the drop.
    const y = at(760);
    ctx.save();
    ctx.translate(760, y - 18);
    ctx.rotate(0.12);
    ctx.fillStyle = wood;
    ctx.beginPath();
    ctx.moveTo(-90, -24);
    ctx.quadraticCurveTo(-60, 26, 0, 26);
    ctx.quadraticCurveTo(70, 26, 96, -24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(25,16,8,0.6)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 3; k += 1) {
      ctx.beginPath();
      ctx.moveTo(-84 + k * 6, -12 + k * 12);
      ctx.quadraticCurveTo(0, 10 + k * 12, 88 - k * 6, -12 + k * 12);
      ctx.stroke();
    }
    ctx.fillStyle = mixColor('#0b1420', pal.deep, 0.2);
    ctx.fillRect(-14, 4, 26, 12);
    ctx.restore();
  } else {
    const x = 1030;
    const y = at(x);
    ctx.strokeStyle = iron;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, y - 64);
    ctx.lineTo(x, y - 8);
    ctx.moveTo(x - 30, y - 22);
    ctx.quadraticCurveTo(x, y + 4, x + 30, y - 22);
    ctx.moveTo(x - 14, y - 56);
    ctx.lineTo(x + 14, y - 56);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y - 70, 7, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawWaterBody(ctx, state, pal) {
  const spot = SPOTS[state.spot];
  const surf = mixColor(pal.surf, spot.tint, 0.25);
  const g = ctx.createLinearGradient(0, WATERLINE, 0, FLOOR_Y);
  g.addColorStop(0, surf);
  g.addColorStop(0.55, mixColor(surf, pal.deep, 0.6));
  g.addColorStop(1, pal.deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATERLINE, VIEW.width, FLOOR_Y - WATERLINE);
  // Shafts of light from the surface, swaying.
  if (pal.light > 0.35) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i += 1) {
      const x = 300 + i * 150 + Math.sin(state.time * 0.4 + i) * 30;
      const w = 30 + hash01(i + 11) * 50;
      const shaft = ctx.createLinearGradient(0, WATERLINE, 0, WATERLINE + 360);
      shaft.addColorStop(0, `rgba(200,240,255,${0.1 * pal.light})`);
      shaft.addColorStop(1, 'rgba(200,240,255,0)');
      ctx.fillStyle = shaft;
      ctx.beginPath();
      ctx.moveTo(x, WATERLINE);
      ctx.lineTo(x + w, WATERLINE);
      ctx.lineTo(x + w + 120, WATERLINE + 380);
      ctx.lineTo(x + 70, WATERLINE + 380);
      ctx.fill();
    }
    ctx.restore();
  }
  // Drifting motes.
  ctx.fillStyle = 'rgba(220,240,230,0.25)';
  for (let i = 0; i < 40; i += 1) {
    const x = (hash01(i + 70) * VIEW.width + state.time * 6) % VIEW.width;
    const y = WATERLINE + 20 + ((hash01(i + 90) * 420 + state.time * 3) % 420);
    ctx.fillRect(x, y, 1.6, 1.6);
  }
}

/** The lake bed, the shore bank under the dock, stones, weed and the spot's underwater props. */
export function drawBed(ctx, state, pal) {
  const spot = SPOTS[state.spot];
  const mud = mixColor('#3a2e22', pal.deep, 0.55);
  const sand = mixColor('#8a7650', pal.deep, 0.45);
  const bedY = (x) => WATERLINE + depthAt(spot, x) + Math.sin(x * 0.05) * 3;
  ctx.beginPath();
  ctx.moveTo(0, WATERLINE + 8);
  for (let x = 0; x <= VIEW.width; x += 16) ctx.lineTo(x, bedY(x));
  ctx.lineTo(VIEW.width, FLOOR_Y);
  ctx.lineTo(0, FLOOR_Y);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, WATERLINE, 0, FLOOR_Y);
  g.addColorStop(0, sand);
  g.addColorStop(1, mud);
  ctx.fillStyle = g;
  ctx.fill();
  // Layers of silt under the bed's skin, following its slope, and grit.
  ctx.save();
  ctx.clip();
  for (let layer = 1; layer <= 6; layer += 1) {
    ctx.strokeStyle = `rgba(20,14,8,${0.1 + layer * 0.03})`;
    ctx.lineWidth = 6 + layer * 2;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 20) {
      const y = bedY(x) + layer * 34 + Math.sin(x * 0.02 + layer) * 6;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(230,210,170,0.12)';
  for (let i = 0; i < 160; i += 1) {
    const x = hash01(i + 1200) * VIEW.width;
    const y = bedY(x) + 6 + hash01(i + 1300) * 200;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();
  ctx.strokeStyle = rgba('#d9c08a', 0.25);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 16) {
    if (x === 0) ctx.moveTo(x, bedY(x));
    else ctx.lineTo(x, bedY(x));
  }
  ctx.stroke();
  // Stones on the bed.
  for (let i = 0; i < 26; i += 1) {
    const x = 240 + hash01(i + state.spot * 31) * 1040;
    const y = WATERLINE + depthAt(spot, x) + 4;
    const r = 5 + hash01(i + 3) * 12;
    ctx.fillStyle = mixColor('#6d6a62', pal.deep, 0.35 + hash01(i) * 0.2);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.4, r * 0.8, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // Weed, thick in the reeds, sparse elsewhere.
  const weeds = spot.scenery === 'reeds' ? 46 : spot.scenery === 'cliff' ? 12 : 22;
  for (let i = 0; i < weeds; i += 1) {
    const x = 250 + hash01(i * 7 + state.spot) * 1030;
    const base = WATERLINE + depthAt(spot, x) + 2;
    const h = Math.min(base - WATERLINE - 20, 40 + hash01(i + 40) * 110);
    if (h < 20) continue;
    const sway = Math.sin(state.time * 1.3 + i * 0.7) * 10;
    ctx.strokeStyle = mixColor(i % 3 ? '#3f7a3a' : '#6c8a2e', pal.deep, 0.3);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.bezierCurveTo(x + sway * 0.3, base - h * 0.4, x - sway * 0.5, base - h * 0.7, x + sway, base - h);
    ctx.stroke();
  }
  drawSunkenProps(ctx, spot, pal);
  if (spot.scenery === 'mill') {
    for (const px of [640, 700, 760]) {
      ctx.fillStyle = mixColor('#3a2a1c', pal.deep, 0.3);
      ctx.fillRect(px, WATERLINE - 40, 14, depthAt(spot, px) + 44);
      ctx.fillStyle = 'rgba(80,120,60,0.5)';
      ctx.fillRect(px, WATERLINE + 30, 14, 10);
    }
  }
}

/** Haze over the deep water so far-down fish and the bed fade into the lake's colour. */
export function drawDepthHaze(ctx, pal) {
  const g = ctx.createLinearGradient(0, WATERLINE, 0, FLOOR_Y);
  g.addColorStop(0, rgba(pal.deep, 0));
  g.addColorStop(0.3, rgba(pal.deep, 0.12));
  g.addColorStop(1, rgba(pal.deep, 0.5));
  ctx.fillStyle = g;
  ctx.fillRect(0, WATERLINE, VIEW.width, FLOOR_Y - WATERLINE);
}

/** The surface: sky reflection band, glints, lily pads and lantern reflections. */
export function drawSurface(ctx, state, pal) {
  drawShoreReflection(ctx, state, pal);
  const g = ctx.createLinearGradient(0, WATERLINE, 0, WATERLINE + 26);
  g.addColorStop(0, rgba(pal.haze, 0.55));
  g.addColorStop(1, rgba(pal.haze, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, WATERLINE, VIEW.width, 26);
  ctx.strokeStyle = rgba('#ffffff', 0.18 + 0.3 * pal.light);
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 30; i += 1) {
    const x = (hash01(i + 500) * VIEW.width + Math.sin(state.time * 0.8 + i) * 14);
    const y = WATERLINE + 3 + hash01(i + 600) * 18;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 12 + hash01(i) * 26, y);
    ctx.stroke();
  }
  ctx.strokeStyle = rgba('#ffffff', 0.55);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 10) {
    const y = WATERLINE + Math.sin(x * 0.03 + state.time * 1.6) * 1.4;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  const spot = SPOTS[state.spot];
  if (spot.scenery === 'reeds') {
    for (let i = 0; i < 7; i += 1) {
      const x = 560 + hash01(i + 300) * 640;
      ctx.fillStyle = mixColor('#4d8a3a', pal.deep, 0.15);
      ctx.beginPath();
      ctx.ellipse(x, WATERLINE + 1, 20 + hash01(i) * 10, 5, 0, 0.25, Math.PI * 2);
      ctx.lineTo(x, WATERLINE + 1);
      ctx.fill();
      if (i % 3 === 0) {
        ctx.fillStyle = '#f3d9e6';
        ctx.beginPath();
        ctx.arc(x + 6, WATERLINE - 3, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (spot.scenery === 'lanterns') {
    for (const p of lanternPoints()) {
      ctx.fillStyle = `rgba(255,190,100,${0.18 + (1 - pal.light) * 0.35})`;
      for (let k = 0; k < 4; k += 1) ctx.fillRect(p.x - 10 + Math.sin(state.time * 2 + k + p.x) * 4, WATERLINE + 6 + k * 7, 20 - k * 3, 2.5);
    }
  }
}

export function drawEffects(ctx, fx) {
  ctx.lineWidth = 2;
  for (const r of fx.ripples) {
    const a = 1 - r.age / r.life;
    ctx.strokeStyle = `rgba(255,255,255,${0.75 * a})`;
    ctx.beginPath();
    ctx.ellipse(r.x, WATERLINE + 1, r.r, r.r * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const b of fx.bubbles) {
    ctx.strokeStyle = `rgba(230,250,255,${0.7 * (1 - b.age / b.life)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const d of fx.drops) {
    ctx.fillStyle = `rgba(225,245,255,${0.9 * (1 - d.age / d.life)})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
}
