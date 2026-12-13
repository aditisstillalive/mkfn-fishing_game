// The angler's side of the line: the dock and its catch bucket, the angler, a rod that swings
// back to cast and bends with the fight, the line (sagging when slack, straight and red when it is
// about to go), the float and the lure, and a landed fish held up dripping at the rod tip.
import { DOCK, ROD, WATERLINE } from '../config.js';
import { LURES } from '../data/gear.js';
import { flightPoint } from '../rules/cast.js';
import { mixColor } from './canvas-kit.js';
import { drawFish } from './fish-art.js';

const ROD_LENGTH = Math.hypot(ROD.tipX - ROD.buttX, ROD.tipY - ROD.buttY);
const REST_ANGLE = Math.atan2(ROD.tipY - ROD.buttY, ROD.tipX - ROD.buttX);
const BACK_ANGLE = -1.95;

/** Where the line leaves the hooked fish: its mouth. */
export function fishMouth(fish, tilt = 0) {
  // The same turn drawFish gives the body (rotate, then mirror by face), so the line meets the jaw.
  const dx = fish.face * fish.len * 0.48;
  const dy = fish.len * fish.species.art.h * 0.15;
  return { x: fish.x + Math.cos(tilt) * dx - Math.sin(tilt) * dy, y: fish.y + Math.sin(tilt) * dx + Math.cos(tilt) * dy };
}

/** How the fish on the line is tipped: nose up on a leap, shaking on a tell, leaning into the reel. */
export function hookedTilt(fight, time) {
  const face = fight.fish.face;
  if (fight.state === 'jump') return -0.5 * face;
  const tell = fight.state === 'tell' ? Math.sin(time * 50) * 0.12 : 0;
  return (fight.reeling ? -0.12 : 0.08) * face + tell;
}

/** The rod's angle and bend for the current moment, and so where its tip is. */
export function rodPose(state) {
  let angle = REST_ANGLE;
  let bend = 4;
  let pull = null;
  if (state.mode === 'charge') angle = REST_ANGLE + (BACK_ANGLE - REST_ANGLE) * Math.min(1, state.held / 0.25);
  else if (state.mode === 'flight' && state.flight) {
    const u = Math.min(1, state.flight.t / 0.16);
    angle = BACK_ANGLE + (REST_ANGLE + 0.25 - BACK_ANGLE) * u;
  } else if (state.mode === 'fight' && state.fight) {
    const m = fishMouth(state.fight.fish, hookedTilt(state.fight, state.time));
    const toward = Math.atan2(m.y - ROD.buttY, m.x - ROD.buttX);
    const t = Math.min(1.1, state.fight.tension);
    angle = REST_ANGLE + (toward - REST_ANGLE) * 0.3 * t;
    bend = 8 + t * 46;
    pull = m;
  } else if (state.mode === 'landed') angle = -0.82;
  const length = ROD_LENGTH * (1 - bend / 400);
  let tipX = ROD.buttX + Math.cos(angle) * length;
  let tipY = ROD.buttY + Math.sin(angle) * length;
  if (pull) {
    const d = Math.hypot(pull.x - tipX, pull.y - tipY) || 1;
    tipX += ((pull.x - tipX) / d) * bend * 0.35;
    tipY += ((pull.y - tipY) / d) * bend * 0.35;
  }
  return { angle, bend, tipX, tipY };
}

export function drawLure(ctx, lure, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (lure.id === 'cricket') {
    ctx.fillStyle = lure.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = lure.accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-2, -2);
    ctx.lineTo(-9, -8);
    ctx.moveTo(2, -2);
    ctx.lineTo(8, -9);
    ctx.stroke();
  } else if (lure.id === 'spinner') {
    ctx.fillStyle = lure.color;
    ctx.beginPath();
    ctx.ellipse(-3, 0, 6, 3.4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lure.accent;
    ctx.beginPath();
    ctx.moveTo(3, 0);
    ctx.lineTo(10, -4);
    ctx.lineTo(10, 4);
    ctx.fill();
  } else if (lure.id === 'spoon') {
    ctx.fillStyle = lure.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 4.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lure.accent;
    ctx.beginPath();
    ctx.ellipse(-2, -1, 3.5, 1.6, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.shadowColor = lure.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = lure.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lure.accent;
    ctx.beginPath();
    ctx.arc(5, -0.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDock(ctx, state, pal) {
  const wood = mixColor('#7a5634', pal.deep, 0.25);
  const dark = mixColor('#4a321e', pal.deep, 0.3);
  for (const px of [18, 96, 176, 228]) {
    ctx.fillStyle = dark;
    ctx.fillRect(px, DOCK.y, 12, WATERLINE + 48 - DOCK.y);
  }
  ctx.fillStyle = wood;
  ctx.fillRect(0, DOCK.y, DOCK.x1, 14);
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1;
  for (let x = 0; x < DOCK.x1; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, DOCK.y);
    ctx.lineTo(x, DOCK.y + 14);
    ctx.stroke();
  }
  // Lantern post at the dock's end, lit as the light goes.
  ctx.fillStyle = dark;
  ctx.fillRect(226, DOCK.y - 64, 6, 64);
  const lit = Math.max(0, 1 - pal.light * 1.3);
  if (lit > 0) {
    const g = ctx.createRadialGradient(229, DOCK.y - 70, 2, 229, DOCK.y - 70, 60);
    g.addColorStop(0, `rgba(255,200,120,${0.8 * lit})`);
    g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(169, DOCK.y - 130, 120, 120);
  }
  ctx.fillStyle = lit > 0 ? '#ffcf7a' : '#c9b58a';
  ctx.fillRect(223, DOCK.y - 78, 12, 14);
  // The catch bucket: one tail sticks out for each fish in it, up to six.
  const n = Math.min(6, state.ledger.catches.length);
  for (let i = 0; i < n; i += 1) {
    ctx.fillStyle = ['#c9dce4', '#a7b84a', '#b88d3e', '#9fb8a0', '#7d9a3e', '#c9962c'][i];
    ctx.save();
    ctx.translate(30 + i * 5, DOCK.y - 34);
    ctx.rotate(-0.5 + i * 0.2);
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(-6, -6);
    ctx.lineTo(6, -6);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#5a6670';
  ctx.beginPath();
  ctx.moveTo(22, DOCK.y - 30);
  ctx.lineTo(62, DOCK.y - 30);
  ctx.lineTo(57, DOCK.y);
  ctx.lineTo(27, DOCK.y);
  ctx.fill();
  ctx.fillStyle = '#7b8a94';
  ctx.fillRect(20, DOCK.y - 32, 44, 4);
}

function drawAngler(ctx, pal, pose) {
  const coat = mixColor('#3c6e71', pal.deep, 0.2);
  const shade = mixColor('#22343a', pal.deep, 0.2);
  const skin = mixColor('#d8a47a', pal.deep, 0.15);
  // Legs and boots.
  ctx.fillStyle = shade;
  ctx.fillRect(104, 240, 11, 42);
  ctx.fillRect(122, 240, 11, 42);
  ctx.fillStyle = '#1b1b1f';
  ctx.fillRect(101, 276, 16, 7);
  ctx.fillRect(120, 276, 16, 7);
  // Coat.
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(100, 248);
  ctx.lineTo(104, 196);
  ctx.quadraticCurveTo(118, 186, 134, 196);
  ctx.lineTo(140, 248);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e3b04b';
  ctx.fillRect(101, 226, 38, 4);
  // Head and wide hat.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(119, 180, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3d22';
  ctx.beginPath();
  ctx.ellipse(119, 171, 22, 5, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(109, 158, 20, 13);
  ctx.fillStyle = '#c4452e';
  ctx.fillRect(109, 166, 20, 3);
  // Arms to the rod: one on the butt, one further up.
  const handX = ROD.buttX + Math.cos(pose.angle) * 34;
  const handY = ROD.buttY + Math.sin(pose.angle) * 34;
  ctx.strokeStyle = coat;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 202);
  ctx.lineTo(ROD.buttX, ROD.buttY);
  ctx.moveTo(110, 204);
  ctx.quadraticCurveTo(126, 222, handX, handY);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function drawRod(ctx, pose) {
  const mx = (ROD.buttX + pose.tipX) / 2;
  const my = (ROD.buttY + pose.tipY) / 2;
  const nx = -(pose.tipY - ROD.buttY);
  const ny = pose.tipX - ROD.buttX;
  const nl = Math.hypot(nx, ny) || 1;
  const side = ny / nl > 0 ? 1 : -1;
  const cx = mx + (nx / nl) * pose.bend * 0.5 * side;
  const cy = my + (ny / nl) * pose.bend * 0.5 * side;
  ctx.strokeStyle = '#2a1d12';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ROD.buttX, ROD.buttY);
  ctx.lineTo(ROD.buttX + (cx - ROD.buttX) * 0.3, ROD.buttY + (cy - ROD.buttY) * 0.3);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ROD.buttX, ROD.buttY);
  ctx.quadraticCurveTo(cx, cy, pose.tipX, pose.tipY);
  ctx.stroke();
  ctx.fillStyle = '#c9c4b8';
  ctx.beginPath();
  ctx.arc(ROD.buttX + 6, ROD.buttY - 3, 5, 0, Math.PI * 2);
  ctx.fill();
}

function lineColor(tension) {
  if (tension > 0.8) return mixColor('#ffb347', '#ff3b2f', Math.min(1, (tension - 0.8) / 0.25));
  return 'rgba(240,244,236,0.9)';
}

/** The line from the rod tip to (x, y), sagging by `sag` px, shaking when it is near breaking. */
function drawLineTo(ctx, pose, x, y, sag, color, width, shake) {
  const cx = (pose.tipX + x) / 2 + shake;
  const cy = (pose.tipY + y) / 2 + sag;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(pose.tipX, pose.tipY);
  ctx.quadraticCurveTo(cx, cy, x, y);
  ctx.stroke();
}

function drawFloat(ctx, x, dip) {
  const y = WATERLINE - 7 + dip * 20;
  ctx.save();
  ctx.fillStyle = '#d63a2a';
  ctx.beginPath();
  ctx.arc(x, y + 2, 7, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.arc(x, y + 2, 7, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b1b1b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 5);
  ctx.lineTo(x, y - 16);
  ctx.stroke();
  ctx.fillStyle = '#ffde3b';
  ctx.fillRect(x - 2, y - 19, 4, 5);
  ctx.restore();
}

/** The brass spring scale the landed fish hangs from, its needle on the weight, read out beside it. */
function drawSpringScale(ctx, x, y, kg) {
  ctx.strokeStyle = 'rgba(240,244,236,0.9)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + 8);
  ctx.moveTo(x, y + 46);
  ctx.lineTo(x, y + 56);
  ctx.stroke();
  const g = ctx.createLinearGradient(x - 10, 0, x + 10, 0);
  g.addColorStop(0, '#8a6a2a');
  g.addColorStop(0.5, '#f0cf7a');
  g.addColorStop(1, '#8a6a2a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 8);
  ctx.lineTo(x + 9, y + 8);
  ctx.lineTo(x + 9, y + 46);
  ctx.lineTo(x - 9, y + 46);
  ctx.fill();
  ctx.fillStyle = '#f7f1df';
  ctx.beginPath();
  ctx.arc(x, y + 25, 7.5, 0, Math.PI * 2);
  ctx.fill();
  const a = -Math.PI * 0.75 + Math.min(1, kg / 25) * Math.PI * 1.5;
  ctx.strokeStyle = '#c4452e';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, y + 25);
  ctx.lineTo(x + Math.sin(a) * 6, y + 25 - Math.cos(a) * 6);
  ctx.stroke();
  ctx.font = '800 15px "Trebuchet MS", "DejaVu Sans", sans-serif';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(6,12,20,0.85)';
  ctx.textAlign = 'right';
  ctx.strokeText(`${kg.toFixed(2)} kg`, x - 14, y + 30);
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(`${kg.toFixed(2)} kg`, x - 14, y + 30);
  ctx.textAlign = 'left';
}

/** Everything on the angler's side, drawn over the water. */
export function drawAnglerSide(ctx, state, pal) {
  const pose = rodPose(state);
  drawDock(ctx, state, pal);
  const lure = LURES[state.lure];
  const tension = state.fight ? state.fight.tension : 0.3;
  if (state.mode === 'wait' && state.rig) {
    const rig = state.rig;
    if (!rig.top) {
      ctx.strokeStyle = 'rgba(230,240,235,0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rig.x, WATERLINE + rig.dip * 20);
      ctx.lineTo(rig.x, rig.y);
      ctx.stroke();
      drawLure(ctx, lure, rig.x, rig.y, 1.2);
    }
    drawLineTo(ctx, pose, rig.x, WATERLINE - 4 + rig.dip * 20, 46, 'rgba(240,244,236,0.85)', 1.3, 0);
    if (rig.top) drawLure(ctx, lure, rig.x, WATERLINE - 1 + rig.dip * 14, 1.3);
    else drawFloat(ctx, rig.x, rig.dip);
  } else if (state.mode === 'flight' && state.flight) {
    const p = flightPoint(state.flight);
    drawLineTo(ctx, pose, p.x, p.y, 10, 'rgba(240,244,236,0.85)', 1.3, 0);
    drawLure(ctx, lure, p.x, p.y, 1.2);
  } else if (state.mode === 'fight' && state.fight) {
    const m = fishMouth(state.fight.fish, hookedTilt(state.fight, state.time));
    const sag = Math.max(0, 1 - tension) * 70;
    const shake = tension > 0.85 ? Math.sin(state.time * 90) * 3 : 0;
    drawLineTo(ctx, pose, m.x, m.y, sag, lineColor(tension), tension > 0.8 ? 2.2 : 1.5, shake);
  } else if (state.mode === 'landed' && state.landed) {
    const fish = state.landed.fish;
    const len = Math.min(fish.len, 140);
    drawSpringScale(ctx, pose.tipX, pose.tipY, state.landed.entry.kg);
    drawFish(ctx, fish.species, pose.tipX, pose.tipY + 54 + len * 0.5, len, { face: 1, tilt: -Math.PI / 2, phase: state.landed.age * 10, swim: 0.5 });
  } else if (state.mode !== 'ledger') {
    const sway = Math.sin(state.time * 2) * 3;
    ctx.strokeStyle = 'rgba(240,244,236,0.85)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pose.tipX, pose.tipY);
    ctx.lineTo(pose.tipX + sway, pose.tipY + 26);
    ctx.stroke();
    drawLure(ctx, lure, pose.tipX + sway, pose.tipY + 30, 1.2);
  }
  drawAngler(ctx, pal, pose);
  drawRod(ctx, pose);
}
