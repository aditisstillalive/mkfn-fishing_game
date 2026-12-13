// The play-time interface: the top bar (day, clock, spot, purse), the "biting now" strip for this
// spot and hour, the centre meter (cast power, float watch, line tension and the fish's stamina),
// the day log with the market order, the tackle bar of lures and depth, the bite cue and toasts.
import { DAY, FONT, PX_PER_M, ROD, SERIF, TENSION, WATERLINE } from '../config.js';
import { SPECIES_BY_ID, speciesActivity } from '../data/species.js';
import { SPOTS } from '../data/spots.js';
import { LURES } from '../data/gear.js';
import { castReach } from '../rules/cast.js';
import { fightProgress, fishPull } from '../rules/fight.js';
import { dayWeight, dayWorth, marketOrder } from '../rules/ledger.js';
import { bar, clockText, fitFont, font, metres, outlinedText, panel, roundRect, wrapLines } from '../paint/canvas-kit.js';
import { drawFish } from '../paint/fish-art.js';
import { drawLure } from '../paint/angler.js';
import { LAYOUT, lureSlot } from './layout.js';

const GOLD = '#ffd76a';
const CREAM = '#f4ead2';
const DIM = 'rgba(244,234,210,0.62)';
const GREEN = '#6fd38a';
const RED = '#ff6a55';

function lureOwned(state, index) {
  return LURES[index].owned || state.ledger.owned[LURES[index].id] === true;
}

function drawTopBar(ctx, state) {
  const r = LAYOUT.topBar;
  ctx.fillStyle = 'rgba(8,16,26,0.78)';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = 'rgba(255,236,196,0.25)';
  ctx.fillRect(r.x, r.h - 1, r.w, 1);
  // Day dial: how much of the fishing day has gone.
  const gone = (state.minute - DAY.start) / (DAY.end - DAY.start);
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(30, 23, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = state.minute > 1140 ? '#9db4ff' : GOLD;
  ctx.beginPath();
  ctx.arc(30, 23, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * gone);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = CREAM;
  ctx.font = font(25, 700);
  ctx.fillText(clockText(state.minute), 54, 24);
  ctx.font = font(15, 600);
  ctx.fillStyle = DIM;
  ctx.fillText(`DAY ${state.ledger.day} OF 5 · DUSK 21:00`, 148, 24);
  // Spot selector.
  const spot = SPOTS[state.spot];
  for (const [rect, glyph] of [[LAYOUT.spotPrev, '◀'], [LAYOUT.spotNext, '▶']]) {
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fillStyle = state.mode === 'idle' ? 'rgba(255,215,106,0.2)' : 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.fillStyle = state.mode === 'idle' ? GOLD : DIM;
    ctx.font = font(16, 700);
    ctx.textAlign = 'center';
    ctx.fillText(glyph, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = CREAM;
  ctx.font = font(22, 700, SERIF);
  ctx.fillText(spot.name, 640, 18);
  ctx.font = font(12, 600);
  ctx.fillStyle = DIM;
  ctx.fillText(`SPOT ${state.spot + 1}/4 · ${Math.round(spot.bed[spot.bed.length - 1][1] / PX_PER_M)} m DEEP AT MOST`, 640, 37);
  // Purse.
  ctx.textAlign = 'right';
  ctx.font = font(15, 600);
  ctx.fillStyle = DIM;
  ctx.fillText('PURSE', 1190, 24);
  ctx.fillStyle = GOLD;
  ctx.font = font(24, 700);
  ctx.fillText(`${state.ledger.coins}c`, 1266, 24);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

/** The species of this spot, keenest now first, with how keen they are and their hours. */
export function bitingNow(spotIndex, minute) {
  const spot = SPOTS[spotIndex];
  return Object.entries(spot.fish)
    .map(([id, weight]) => ({ species: SPECIES_BY_ID[id], act: speciesActivity(SPECIES_BY_ID[id], minute), weight }))
    .sort((a, b) => b.act * (0.4 + b.weight) - a.act * (0.4 + a.weight));
}

// Windows open at the hour they start in and close at the next whole hour (05:00–05:50 reads 05–06).
const hourText = (minute, round = Math.floor) => String(round(minute / 60)).padStart(2, '0');

/** The feeding window a species is in now, else the next one to open today, else the day's first. */
function windowText(species, minute) {
  const windows = [...species.hours].sort((a, b) => a[0] - b[0]);
  const pick = windows.find(([a, b]) => minute >= a && minute < b) ?? windows.find(([a]) => a > minute) ?? windows[0];
  return `${hourText(pick[0])}–${hourText(pick[1], Math.ceil)}`;
}

function drawBitingStrip(ctx, state) {
  const r = LAYOUT.bitingStrip;
  panel(ctx, r.x, r.y, r.w, r.h);
  ctx.fillStyle = GOLD;
  ctx.font = font(12, 700);
  ctx.fillText('BITING', r.x + 12, r.y + 22);
  ctx.fillText('NOW', r.x + 12, r.y + 38);
  const list = bitingNow(state.spot, state.minute).slice(0, 4);
  list.forEach((entry, i) => {
    const x = r.x + 70 + i * 148;
    drawFish(ctx, entry.species, x + 20, r.y + 27, 36, { face: 1, swim: 0 });
    ctx.fillStyle = entry.act > 0.5 ? CREAM : DIM;
    ctx.font = font(13, 700);
    ctx.fillText(entry.species.name.split(' ')[1] ?? entry.species.name, x + 44, r.y + 21);
    const pips = Math.max(1, Math.round(entry.act * 5));
    for (let p = 0; p < 5; p += 1) {
      ctx.fillStyle = p < pips ? (entry.act > 0.5 ? GREEN : '#c9a24a') : 'rgba(255,255,255,0.15)';
      ctx.fillRect(x + 44 + p * 9, r.y + 30, 7, 7);
    }
    ctx.fillStyle = DIM;
    ctx.font = font(11, 600);
    ctx.fillText(windowText(entry.species, state.minute), x + 92, r.y + 37);
  });
}

function drawCastMeter(ctx, state, r) {
  const lure = LURES[state.lure];
  ctx.fillStyle = CREAM;
  ctx.font = font(15, 700);
  ctx.fillText('CAST POWER', r.x + 18, r.y + 28);
  const bx = r.x + 18;
  const bw = r.w - 36;
  const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  g.addColorStop(0, '#3d7bd9');
  g.addColorStop(0.7, GREEN);
  g.addColorStop(1, GOLD);
  bar(ctx, bx, r.y + 40, bw, 20, state.power, g);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bx + bw * state.power - 2, r.y + 34, 4, 32);
  const reach = castReach(state.power, lure) - ROD.tipX;
  ctx.fillStyle = DIM;
  ctx.font = font(14, 600);
  ctx.fillText(`${lure.name}: reaches ${metres(reach)} · release to cast`, r.x + 18, r.y + 86);
}

function drawWaitPanel(ctx, state, r) {
  const rig = state.rig;
  const lure = LURES[state.lure];
  const taker = state.taker;
  ctx.font = font(15, 700);
  ctx.fillStyle = CREAM;
  const status = taker === null ? 'WATCHING THE FLOAT' : taker.mode === 'approach' ? 'SOMETHING IS COMING…' : taker.mode === 'nibble' ? 'NIBBLING: WAIT FOR IT…' : 'IT TOOK IT: STRIKE!';
  ctx.fillStyle = taker && taker.mode === 'bite' ? GOLD : CREAM;
  ctx.fillText(status, r.x + 18, r.y + 28);
  ctx.font = font(14, 600);
  ctx.fillStyle = DIM;
  const depth = rig.top ? 'on the surface' : `${metres(rig.y - WATERLINE)} deep`;
  ctx.fillText(`${lure.name} ${depth} · ${metres(rig.x - ROD.tipX)} out${taker && taker.mode !== 'approach' ? '' : ' · hold to reel in'}`, r.x + 18, r.y + 54);
  ctx.fillText(rig.top ? 'A nibble rocks the fly. A take swirls and drags it down.' : 'A nibble twitches the float. A take pulls it under.', r.x + 18, r.y + 80);
}

function drawTensionMeter(ctx, state, r) {
  const f = state.fight;
  const sp = f.fish.species;
  const bx = r.x + 18;
  const bw = r.w - 36;
  const by = r.y + 34;
  const max = 1.2;
  const zone = (a, b, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(bx + (bw * a) / max, by, (bw * (b - a)) / max, 20);
  };
  zone(0, TENSION.slack, 'rgba(160,170,190,0.35)');
  zone(TENSION.slack, TENSION.bandLow, 'rgba(90,140,220,0.45)');
  zone(TENSION.bandLow, TENSION.bandHigh, 'rgba(90,200,120,0.7)');
  zone(TENSION.bandHigh, TENSION.snap, 'rgba(240,150,60,0.75)');
  zone(TENSION.snap, max, 'rgba(230,60,50,0.85)');
  const nx = bx + (bw * Math.min(max, f.tension)) / max;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx, by - 2);
  ctx.lineTo(nx - 7, by - 12);
  ctx.lineTo(nx + 7, by - 12);
  ctx.fill();
  ctx.fillRect(nx - 2, by - 2, 4, 24);
  ctx.font = font(15, 700);
  ctx.fillStyle = f.tension > TENSION.bandHigh ? RED : f.tension < TENSION.bandLow ? '#9cc3ff' : GREEN;
  ctx.fillText(`LINE TENSION ${Math.round(f.tension * 100)}%`, r.x + 18, r.y + 24);
  ctx.textAlign = 'right';
  const cue = f.state === 'tell' ? 'IT SHAKES — EASE OFF!' : f.state === 'run' ? 'RUNNING — LET IT GO' : f.state === 'jump' ? 'LEAP! — DON’T REEL' : f.stamina < 0.25 ? 'TIRED — BRING IT IN' : 'RESTING — REEL NOW';
  ctx.fillStyle = f.state === 'rest' ? GREEN : RED;
  ctx.fillText(cue, r.x + r.w - 18, r.y + 24);
  ctx.textAlign = 'left';
  // The fish: name, stamina, how far it still is.
  ctx.font = font(14, 700);
  ctx.fillStyle = CREAM;
  ctx.fillText(sp.name, r.x + 18, r.y + 76);
  ctx.font = font(12, 600);
  ctx.fillStyle = DIM;
  ctx.fillText('STAMINA', r.x + 170, r.y + 70);
  bar(ctx, r.x + 170, r.y + 76, 150, 10, f.stamina, f.stamina < 0.25 ? GOLD : '#e07a5f');
  ctx.fillStyle = DIM;
  ctx.fillText('TO THE DOCK', r.x + 340, r.y + 70);
  bar(ctx, r.x + 340, r.y + 76, 150, 10, fightProgress(f), '#7fc8f8');
  ctx.fillStyle = DIM;
  ctx.fillText(`LINE OUT ${metres(Math.hypot(f.fish.x - ROD.tipX, f.fish.y - ROD.tipY))}`, r.x + 500, r.y + 70);
  ctx.fillText(`PULL ${Math.round(fishPull(f) * 100)}%`, r.x + 500, r.y + 88);
}

function drawIdlePanel(ctx, state, r) {
  const lure = LURES[state.lure];
  ctx.font = font(15, 700);
  ctx.fillStyle = CREAM;
  ctx.fillText(state.mode === 'flight' ? 'CASTING…' : 'READY TO CAST', r.x + 18, r.y + 28);
  ctx.font = font(14, 600);
  ctx.fillStyle = DIM;
  const lines = [
    `${lure.name}: ${lure.tip}`,
    `${SPOTS[state.spot].note}`,
  ];
  let y = r.y + 54;
  for (const text of lines) for (const line of wrapLines(ctx, text, r.w - 36)) {
    ctx.fillText(line, r.x + 18, y);
    y += 20;
  }
}

function drawMeter(ctx, state) {
  const r = LAYOUT.meter;
  panel(ctx, r.x, r.y, r.w, r.h);
  if (state.mode === 'charge') drawCastMeter(ctx, state, r);
  else if (state.mode === 'wait' && state.rig) drawWaitPanel(ctx, state, r);
  else if (state.mode === 'fight' && state.fight) drawTensionMeter(ctx, state, r);
  else drawIdlePanel(ctx, state, r);
}

function drawLogPanel(ctx, state) {
  const r = LAYOUT.logPanel;
  const ledger = state.ledger;
  const worth = dayWorth(ledger);
  const order = marketOrder(ledger);
  panel(ctx, r.x, r.y, r.w, r.h);
  ctx.font = font(14, 700);
  ctx.fillStyle = GOLD;
  ctx.fillText(`DAY ${ledger.day} LOG · MARKET ORDER`, r.x + 14, r.y + 24);
  bar(ctx, r.x + 14, r.y + 34, r.w - 28, 18, worth / order, worth >= order ? GREEN : GOLD);
  ctx.font = font(13, 800);
  outlinedText(ctx, `${worth} / ${order}c${worth >= order ? '  FILLED ✓' : ''}`, r.x + 22, r.y + 48, '#ffffff', 'rgba(6,12,20,0.9)', 3);
  const rows = ledger.catches.slice(-5).reverse();
  rows.forEach((c, i) => {
    const y = r.y + 76 + i * 28;
    const sp = SPECIES_BY_ID[c.speciesId];
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.07)';
    ctx.fillRect(r.x + 8, y - 17, r.w - 16, 26);
    drawFish(ctx, sp, r.x + 30, y - 4, 32, { face: 1, swim: 0 });
    fitFont(ctx, sp.name, 118, 13, 600);
    ctx.fillStyle = CREAM;
    ctx.fillText(sp.name, r.x + 52, y);
    ctx.font = font(13, 600);
    ctx.textAlign = 'right';
    ctx.fillStyle = DIM;
    ctx.fillText(`${c.kg.toFixed(2)} kg`, r.x + 240, y);
    ctx.fillStyle = GOLD;
    ctx.fillText(`+${c.coins}c`, r.x + r.w - 12, y);
    ctx.textAlign = 'left';
  });
  if (rows.length === 0) {
    ctx.font = font(13, 600);
    ctx.fillStyle = DIM;
    ctx.fillText('No fish yet. Each catch is weighed', r.x + 14, r.y + 80);
    ctx.fillText('and sold here toward the order.', r.x + 14, r.y + 100);
  }
  ctx.font = font(13, 700);
  ctx.fillStyle = CREAM;
  ctx.fillText(`${ledger.catches.length} fish · ${dayWeight(ledger).toFixed(1)} kg · journal ${Object.keys(ledger.records).length}/8`, r.x + 14, r.y + r.h - 14);
}

function drawTackleBar(ctx, state) {
  const r = LAYOUT.tackleBar;
  const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  g.addColorStop(0, '#3a2b1d');
  g.addColorStop(1, '#22180f');
  ctx.fillStyle = g;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = 'rgba(255,220,160,0.25)';
  ctx.fillRect(r.x, r.y, r.w, 1);
  LURES.forEach((lure, i) => {
    const s = lureSlot(i);
    const owned = lureOwned(state, i);
    const selected = state.lure === i;
    roundRect(ctx, s.x, s.y, s.w, s.h, 8);
    ctx.fillStyle = selected ? 'rgba(255,215,106,0.22)' : 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.lineWidth = selected ? 2 : 1;
    ctx.strokeStyle = selected ? GOLD : 'rgba(255,255,255,0.15)';
    ctx.stroke();
    ctx.globalAlpha = owned ? 1 : 0.45;
    ctx.font = font(12, 700);
    ctx.fillStyle = selected ? GOLD : DIM;
    ctx.fillText(String(i + 1), s.x + 8, s.y + 16);
    drawLure(ctx, lure, s.x + 30, s.y + 22, 1.6);
    ctx.font = font(14, 700);
    ctx.fillStyle = CREAM;
    ctx.fillText(lure.name, s.x + 50, s.y + 18);
    ctx.font = font(12, 600);
    ctx.fillStyle = DIM;
    const detail = owned
      ? `${lure.kind === 'top' ? 'surface' : `${lure.depth[0] / 40}–${lure.depth[1] / 40} m`} · reach ${Math.round(lure.range * 100)}%`
      : `in the shop · ${lure.price}c`;
    ctx.fillText(detail, s.x + 50, s.y + 35);
    ctx.globalAlpha = 1;
  });
  const d = LAYOUT.depthBox;
  const lure = LURES[state.lure];
  roundRect(ctx, d.x, d.y, d.w, d.h, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.font = font(12, 700);
  ctx.fillStyle = DIM;
  ctx.fillText('LURE DEPTH  W / S', d.x + 10, d.y + 16);
  ctx.font = font(16, 700);
  ctx.fillStyle = CREAM;
  ctx.fillText(lure.kind === 'top' ? 'surface' : metres(state.depths[state.lure]), d.x + 10, d.y + 36);
  if (lure.kind !== 'top') bar(ctx, d.x + 84, d.y + 26, 100, 8, (state.depths[state.lure] - lure.depth[0]) / (lure.depth[1] - lure.depth[0]), '#7fc8f8');
  const h = LAYOUT.hintBox;
  ctx.font = font(12, 600);
  ctx.fillStyle = DIM;
  const hint = {
    idle: ['Hold SPACE / mouse: cast', '1–4 lure · A D spot · L log'],
    charge: ['Release at the power you want', 'Heavier lures fly further'],
    flight: ['…', ''],
    wait: state.taker && state.taker.mode !== 'approach' ? ['Click / SPACE on the take: strike', 'Too soon on a nibble spooks it'] : ['Click / SPACE: strike a take', 'Hold: reel the lure back'],
    fight: ['Hold: reel · Let go: give line', 'Ease off when it shakes'],
    landed: ['Click or SPACE: fish on', 'L: the day log'],
  }[state.mode] ?? ['', ''];
  ctx.fillText(hint[0], h.x + 6, h.y + 16);
  ctx.fillText(hint[1], h.x + 6, h.y + 34);
}

/** The take, unmissable: a burst over the float the moment it goes under. */
function drawBiteCue(ctx, state) {
  const taker = state.taker;
  if (state.mode !== 'wait' || !taker || taker.mode !== 'bite' || !state.rig) return;
  // Kept in open sky between the panels; a pointer runs down to the float when it is off to the side.
  const fx = state.rig.x;
  const x = Math.max(400, Math.min(880, fx));
  // Under the log panel there is only a thin strip of sky, so the pointer and burst keep low and flat.
  const log = LAYOUT.logPanel;
  const underLog = fx > log.x - 50;
  ctx.save();
  if (Math.abs(fx - x) > 4) {
    ctx.strokeStyle = 'rgba(255,215,106,0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    if (underLog) {
      ctx.moveTo(x + 40, WATERLINE - 6);
      ctx.lineTo(fx - 22, WATERLINE - 6);
    } else {
      ctx.moveTo(x + Math.sign(fx - x) * 80, WATERLINE - 40);
      ctx.lineTo(fx, WATERLINE - 18);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // A burst out to both sides of the float where it went under.
  ctx.strokeStyle = 'rgba(255,215,106,0.95)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const rays = underLog ? [-178, -172, 172, 178, -8, -2, 2, 8] : [-165, -145, -125, -55, -35, -15];
  for (const deg of rays) {
    const a = (deg * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(fx + Math.cos(a) * 20, WATERLINE + Math.sin(a) * 20);
    ctx.lineTo(fx + Math.cos(a) * 50, WATERLINE + Math.sin(a) * 50);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  ctx.textAlign = 'center';
  ctx.font = font(48, 900);
  outlinedText(ctx, 'BITE!', x, WATERLINE - 44, GOLD, 'rgba(40,16,0,0.92)', 8);
  ctx.font = font(18, 800);
  outlinedText(ctx, 'STRIKE NOW', x, WATERLINE - 22, CREAM, 'rgba(6,12,20,0.9)', 5);
  ctx.restore();
}

function drawFloaters(ctx, fx) {
  ctx.textAlign = 'center';
  for (const f of fx.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    ctx.font = font(f.size, 800);
    outlinedText(ctx, f.text, f.x, f.y, f.color);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawToast(ctx, toast) {
  if (!toast) return;
  ctx.font = font(16, 700);
  const lines = wrapLines(ctx, toast.text, 560);
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 36;
  const h = 18 + lines.length * 22;
  const x = 642 - w / 2;
  const y = 222;
  ctx.globalAlpha = Math.min(1, (4.5 - toast.age) * 2);
  panel(ctx, x, y, w, h, { fill: toast.tone === 'bad' ? 'rgba(90,20,16,0.88)' : toast.tone === 'warn' ? 'rgba(80,56,10,0.88)' : 'rgba(10,28,40,0.88)', radius: 14 });
  ctx.fillStyle = CREAM;
  ctx.textAlign = 'center';
  lines.forEach((line, i) => ctx.fillText(line, 642, y + 30 + i * 22));
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
}

export function drawHud(ctx, state) {
  // The ledger card stands alone: no bar or lure slot pokes out from under it.
  if (state.mode === 'ledger') return;
  drawFloaters(ctx, state.effects);
  drawTopBar(ctx, state);
  drawTackleBar(ctx, state);
  if (state.mode === 'title') return;
  drawLogPanel(ctx, state);
  if (state.mode !== 'landed') {
    drawBitingStrip(ctx, state);
    drawMeter(ctx, state);
    drawToast(ctx, state.toast);
  }
  drawBiteCue(ctx, state);
}

export { GOLD, CREAM, DIM, GREEN, RED, FONT };
