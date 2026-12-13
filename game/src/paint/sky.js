// Above the water: the sky's gradient, sun or moon, stars and clouds, the far shore's hills and
// pines, and each spot's own landmark (reeds, the old mill, the cliff, the lantern string).
import { VIEW, WATERLINE } from '../config.js';
import { hash01, mixColor, rgba } from './canvas-kit.js';
import { moonPosition, sunPosition } from './daylight.js';

function drawStars(ctx, light, time) {
  const alpha = Math.max(0, 1 - light * 2.2);
  if (alpha <= 0) return;
  for (let i = 0; i < 90; i += 1) {
    const x = hash01(i) * VIEW.width;
    const y = hash01(i + 400) * (WATERLINE - 90);
    const tw = 0.6 + 0.4 * Math.sin(time * 2 + i);
    ctx.fillStyle = `rgba(255,248,225,${alpha * tw * (0.4 + hash01(i + 900) * 0.6)})`;
    ctx.fillRect(x, y, 1.6, 1.6);
  }
}

function drawSunMoon(ctx, minute, pal) {
  const sun = sunPosition(minute);
  if (sun) {
    const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 150);
    glow.addColorStop(0, 'rgba(255,240,200,0.85)');
    glow.addColorStop(0.2, rgba(pal.haze, 0.45));
    glow.addColorStop(1, rgba(pal.haze, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(sun.x - 150, sun.y - 150, 300, 300);
    ctx.fillStyle = mixColor('#fff6d8', '#ffb067', 1 - Math.sin(Math.PI * Math.max(0, Math.min(1, sun.u))));
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  const moon = moonPosition(minute);
  if (moon) {
    const glow = ctx.createRadialGradient(moon.x, moon.y, 2, moon.x, moon.y, 90);
    glow.addColorStop(0, 'rgba(220,230,255,0.45)');
    glow.addColorStop(1, 'rgba(220,230,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(moon.x - 90, moon.y - 90, 180, 180);
    ctx.fillStyle = '#eef0f8';
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(160,170,200,0.35)';
    ctx.beginPath();
    ctx.arc(moon.x - 5, moon.y - 3, 4, 0, Math.PI * 2);
    ctx.arc(moon.x + 6, moon.y + 5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawClouds(ctx, pal, time) {
  for (let i = 0; i < 6; i += 1) {
    const w = 120 + hash01(i + 50) * 180;
    const x = ((hash01(i + 20) * (VIEW.width + 400) + time * (4 + i)) % (VIEW.width + 400)) - 200;
    const y = 70 + hash01(i + 30) * 130;
    ctx.fillStyle = rgba(mixColor(pal.haze, '#ffffff', 0.35), 0.22 + 0.25 * pal.light);
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(x - w * 0.18, y - 9, w * 0.22, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.12, y - 12, w * 0.26, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function pine(ctx, x, base, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, base - h);
  for (let k = 0; k < 3; k += 1) {
    const y = base - h + (h * (k + 1)) / 3.2;
    const w = (h * (0.16 + k * 0.08));
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w * 0.4, y - h * 0.04);
  }
  ctx.lineTo(x + 2, base);
  ctx.lineTo(x - 2, base);
  for (let k = 2; k >= 0; k -= 1) {
    const y = base - h + (h * (k + 1)) / 3.2;
    const w = (h * (0.16 + k * 0.08));
    ctx.lineTo(x - w * 0.4, y - h * 0.04);
    ctx.lineTo(x - w, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawFarShore(ctx, spotIndex, pal) {
  const far = mixColor(pal.low, '#2c4a52', 0.55);
  const near = mixColor(pal.low, '#16302e', 0.78);
  ctx.fillStyle = far;
  ctx.beginPath();
  ctx.moveTo(0, WATERLINE);
  for (let x = 0; x <= VIEW.width; x += 40) ctx.lineTo(x, WATERLINE - 52 - Math.sin(x * 0.006 + spotIndex) * 22 - hash01(x + spotIndex * 7) * 8);
  ctx.lineTo(VIEW.width, WATERLINE);
  ctx.fill();
  for (let i = 0; i < 34; i += 1) {
    const x = hash01(i * 3 + spotIndex * 101) * VIEW.width;
    pine(ctx, x, WATERLINE - 6, 30 + hash01(i + spotIndex * 13) * 34, near);
  }
  ctx.fillStyle = near;
  ctx.fillRect(0, WATERLINE - 8, VIEW.width, 8);
}

function drawMill(ctx, pal, time) {
  const wall = mixColor(pal.low, '#3b2c22', 0.7);
  const roof = mixColor(pal.low, '#241a16', 0.8);
  ctx.fillStyle = wall;
  ctx.fillRect(880, WATERLINE - 120, 130, 112);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(864, WATERLINE - 118);
  ctx.lineTo(945, WATERLINE - 170);
  ctx.lineTo(1026, WATERLINE - 118);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,214,140,0.65)';
  ctx.fillRect(905, WATERLINE - 92, 18, 22);
  ctx.fillRect(962, WATERLINE - 92, 18, 22);
  // The wheel, turning slowly.
  ctx.save();
  ctx.translate(856, WATERLINE - 40);
  ctx.rotate(time * 0.3);
  ctx.strokeStyle = roof;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.stroke();
  for (let k = 0; k < 8; k += 1) {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = roof;
    ctx.fillRect(-3, -52, 6, 52);
  }
  ctx.restore();
}

function drawCliff(ctx, pal) {
  const rock = mixColor(pal.low, '#3a3f45', 0.72);
  const dark = mixColor(pal.low, '#1f2328', 0.82);
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(1010, WATERLINE);
  ctx.lineTo(1040, WATERLINE - 120);
  ctx.lineTo(1090, WATERLINE - 168);
  ctx.lineTo(1150, WATERLINE - 196);
  ctx.lineTo(1215, WATERLINE - 186);
  ctx.lineTo(1280, WATERLINE - 210);
  ctx.lineTo(1280, WATERLINE);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(1060, WATERLINE);
  ctx.lineTo(1090, WATERLINE - 110);
  ctx.lineTo(1130, WATERLINE - 140);
  ctx.lineTo(1120, WATERLINE);
  ctx.fill();
  for (let i = 0; i < 6; i += 1) pine(ctx, 1110 + i * 30, WATERLINE - 186 - hash01(i + 77) * 12, 34 + hash01(i + 3) * 18, dark);
}

/** Where the lantern string sags across the cove: the same curve the reflections use. */
export function lanternPoints() {
  const pts = [];
  for (let i = 0; i < 9; i += 1) {
    const x = 330 + i * 115;
    const y = 132 + Math.sin(((i % 3) / 3) * Math.PI) * 26 + (i % 3 === 0 ? 0 : 6);
    pts.push({ x, y });
  }
  return pts;
}

function drawLanterns(ctx, pal, time) {
  const pts = lanternPoints();
  ctx.strokeStyle = 'rgba(30,24,20,0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(300, 110);
  for (const p of pts) ctx.lineTo(p.x, p.y - 12);
  ctx.lineTo(1280, 112);
  ctx.stroke();
  const glowAlpha = 0.35 + (1 - pal.light) * 0.6;
  pts.forEach((p, i) => {
    const flicker = 0.9 + 0.1 * Math.sin(time * 5 + i * 1.7);
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 46);
    g.addColorStop(0, `rgba(255,196,110,${glowAlpha * flicker})`);
    g.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(p.x - 46, p.y - 46, 92, 92);
    ctx.fillStyle = i % 2 ? '#e8743c' : '#f2b14c';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 7, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(40,20,10,0.9)';
    ctx.fillRect(p.x - 4, p.y - 13, 8, 3);
  });
}

function drawReedsBehind(ctx, pal, time) {
  const reed = mixColor(pal.low, '#2c4a22', 0.75);
  ctx.strokeStyle = reed;
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 60; i += 1) {
    const x = 980 + hash01(i + 5) * 300;
    const h = 40 + hash01(i + 9) * 70;
    const sway = Math.sin(time * 1.2 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(x, WATERLINE + 2);
    ctx.quadraticCurveTo(x + sway * 0.4, WATERLINE - h * 0.6, x + sway, WATERLINE - h);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = mixColor(pal.low, '#5a3a20', 0.75);
      ctx.beginPath();
      ctx.ellipse(x + sway, WATERLINE - h + 8, 3, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBirds(ctx, pal, time) {
  if (pal.light < 0.5) return;
  ctx.strokeStyle = 'rgba(30,36,46,0.7)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 4; i += 1) {
    const x = ((hash01(i + 800) * 1400 + time * (16 + i * 3)) % 1500) - 100;
    const y = 90 + hash01(i + 810) * 80 + Math.sin(time * 0.7 + i) * 6;
    const flap = Math.sin(time * 7 + i * 2) * 4;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - flap);
    ctx.quadraticCurveTo(x - 3, y - 3, x, y);
    ctx.quadraticCurveTo(x + 3, y - 3, x + 8, y - flap);
    ctx.stroke();
  }
}

/** The far shore and the sun or moon, mirrored and dimmed in the still surface layer. */
export function drawShoreReflection(ctx, state, pal) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, WATERLINE, VIEW.width, 70);
  ctx.clip();
  ctx.translate(0, WATERLINE * 2);
  ctx.scale(1, -1);
  ctx.globalAlpha = 0.28;
  drawFarShore(ctx, state.spot, pal);
  ctx.restore();
  // A glitter path under the sun or the moon.
  const sun = sunPosition(state.minute);
  const moon = moonPosition(state.minute);
  const src = sun ?? moon;
  if (!src) return;
  const warm = sun ? 'rgba(255,226,160,' : 'rgba(220,230,255,';
  for (let k = 0; k < 16; k += 1) {
    const y = WATERLINE + 4 + k * 6;
    const w = 26 - k * 1.2 + Math.sin(state.time * 3 + k) * 6;
    const jitter = Math.sin(state.time * 2.2 + k * 1.7) * 8;
    ctx.fillStyle = `${warm}${0.5 - k * 0.028})`;
    ctx.fillRect(src.x - w / 2 + jitter, y, w, 2);
  }
}

export function drawSky(ctx, state, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, WATERLINE);
  g.addColorStop(0, pal.top);
  g.addColorStop(0.75, pal.low);
  g.addColorStop(1, pal.haze);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, WATERLINE);
  drawStars(ctx, pal.light, state.time);
  drawSunMoon(ctx, state.minute, pal);
  drawClouds(ctx, pal, state.time);
  drawBirds(ctx, pal, state.time);
  drawFarShore(ctx, state.spot, pal);
  const scenery = ['reeds', 'mill', 'cliff', 'lanterns'][state.spot];
  if (scenery === 'reeds') drawReedsBehind(ctx, pal, state.time);
  if (scenery === 'mill') drawMill(ctx, pal, state.time);
  if (scenery === 'cliff') drawCliff(ctx, pal);
  if (scenery === 'lanterns') drawLanterns(ctx, pal, state.time);
}
