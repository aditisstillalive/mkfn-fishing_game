// The full cards: the title, the weigh-in card for a landed fish, the ledger (at dusk, or the day
// so far with L) with the catch by species, the species journal, the season and the tackle shop.
import { SEASON, SERIF } from '../config.js';
import { SPECIES } from '../data/species.js';
import { SHOP } from '../data/gear.js';
import { canBuy } from '../rules/ledger.js';
import { bar, clockText, fitFont, font, outlinedText, panel, roundRect, wrapText } from '../paint/canvas-kit.js';
import { drawFish } from '../paint/fish-art.js';
import { LAYOUT, shopButton } from './layout.js';
import { CREAM, DIM, GOLD, GREEN, RED } from './hud.js';

export function drawTitle(ctx) {
  const r = LAYOUT.card;
  panel(ctx, r.x - 20, r.y + 6, r.w + 40, r.h - 10, { fill: 'rgba(8,16,26,0.8)', radius: 16 });
  ctx.textAlign = 'center';
  ctx.font = font(52, 700, SERIF);
  outlinedText(ctx, 'Lanternfall Lake', 642, r.y + 70, CREAM, 'rgba(0,0,0,0.6)', 6);
  ctx.font = font(17, 600);
  ctx.fillStyle = GOLD;
  ctx.fillText('Five days. Four spots. Eight fish. Fill the market order before dusk.', 642, r.y + 104);
  ctx.font = font(15, 600);
  ctx.fillStyle = DIM;
  ctx.fillText('Hold SPACE or the mouse to swing the power meter; release to cast.', 642, r.y + 138);
  ctx.fillText('Strike when the float plunges. Hold to reel; let go when it runs.', 642, r.y + 160);
  ctx.fillText('1–4 lures · A/D spots · W/S depth · L log · P pause · M sound', 642, r.y + 182);
  ctx.font = font(20, 800);
  ctx.fillStyle = CREAM;
  ctx.fillText('Click or press SPACE to start', 642, r.y + 214);
  ctx.textAlign = 'left';
}

/** The weigh-in: the fish large, its weight and price, and what is new about it. */
export function drawLandedCard(ctx, state) {
  const { fish, entry } = state.landed;
  const r = LAYOUT.card;
  panel(ctx, r.x, r.y, r.w, r.h, { fill: 'rgba(10,22,30,0.88)', stroke: 'rgba(255,215,106,0.6)', lineWidth: 2, radius: 16 });
  // Plaque behind the fish.
  roundRect(ctx, r.x + 14, r.y + 14, 290, r.h - 28, 12);
  const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  g.addColorStop(0, '#2c5a66');
  g.addColorStop(1, '#173540');
  ctx.fillStyle = g;
  ctx.fill();
  const len = Math.min(fish.species.art.tail.hetero ? 220 : 250, Math.max(150, fish.len * 1.35));
  drawFish(ctx, fish.species, r.x + 165, r.y + 108, len, { face: 1, swim: 0.3, phase: 1.2, glow: 1 });
  // Scale ruler under the fish.
  ctx.strokeStyle = 'rgba(244,234,210,0.55)';
  ctx.lineWidth = 1.5;
  const rx0 = r.x + 165 - len / 2;
  ctx.beginPath();
  ctx.moveTo(rx0, r.y + 190);
  ctx.lineTo(rx0 + len, r.y + 190);
  ctx.stroke();
  for (let k = 0; k <= 4; k += 1) {
    ctx.beginPath();
    ctx.moveTo(rx0 + (len * k) / 4, r.y + 184);
    ctx.lineTo(rx0 + (len * k) / 4, r.y + 196);
    ctx.stroke();
  }
  ctx.font = font(13, 700);
  ctx.fillStyle = DIM;
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(fish.len * 0.42)} cm`, r.x + 159, r.y + 214);
  ctx.textAlign = 'left';
  const x = r.x + 326;
  ctx.font = font(14, 700);
  ctx.fillStyle = GOLD;
  ctx.fillText(`LANDED · CATCH #${entry.n} TODAY · ${clockText(entry.minute)}`, x, r.y + 34);
  const textWidth = r.x + r.w - 18 - x;
  fitFont(ctx, fish.species.name, textWidth, 32, 700, SERIF);
  ctx.fillStyle = CREAM;
  ctx.fillText(fish.species.name, x, r.y + 72);
  const weight = `${entry.kg.toFixed(2)} kg`;
  const coins = `+${entry.coins}c`;
  fitFont(ctx, `${weight}    ${coins}`, textWidth, 36, 800);
  ctx.fillStyle = CREAM;
  ctx.fillText(weight, x, r.y + 120);
  ctx.fillStyle = GOLD;
  ctx.fillText(coins, x + ctx.measureText(`${weight}  `).width + 8, r.y + 120);
  let tx = x;
  const tag = (text, color) => {
    ctx.font = font(13, 800);
    const w = ctx.measureText(text).width + 18;
    roundRect(ctx, tx, r.y + 136, w, 24, 12);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = '#10202c';
    ctx.fillText(text, tx + 9, r.y + 153);
    tx += w + 8;
  };
  if (entry.newSpecies) tag('NEW SPECIES', GOLD);
  if (entry.record) tag('NEW RECORD', GREEN);
  tag(entry.spot.toUpperCase(), 'rgba(244,234,210,0.85)');
  ctx.font = font(14, 600);
  ctx.fillStyle = DIM;
  wrapText(ctx, fish.species.blurb, x, r.y + 184, r.w - 346, 19);
  ctx.font = font(13, 700);
  ctx.fillStyle = CREAM;
  ctx.fillText('Click or SPACE to fish on', x, r.y + r.h - 14);
}

function statBox(ctx, x, y, w, label, value, color) {
  panel(ctx, x, y, w, 72, { fill: 'rgba(255,255,255,0.05)', radius: 10 });
  ctx.font = font(13, 700);
  ctx.fillStyle = DIM;
  ctx.fillText(label, x + 14, y + 22);
  ctx.font = font(30, 800);
  ctx.fillStyle = color;
  ctx.fillText(value, x + 14, y + 58);
}

/**
 * The ledger. At dusk (summary.closed) it closes the day, sells tackle and starts the next one;
 * mid-day (L) it shows the day so far.
 */
export function drawLedger(ctx, state, summary) {
  const L = LAYOUT.ledger;
  const ledger = state.ledger;
  ctx.fillStyle = 'rgba(4,10,18,0.7)';
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, L.x, L.y, L.w, L.h, { fill: 'rgba(14,26,36,0.96)', stroke: 'rgba(255,215,106,0.5)', lineWidth: 2, radius: 18 });
  ctx.font = font(34, 700, SERIF);
  ctx.fillStyle = CREAM;
  ctx.fillText(summary.closed ? `Dusk · Day ${summary.day} Ledger` : `Day ${summary.day} so far · ${clockText(state.minute)}`, L.x + 40, L.y + 56);
  ctx.font = font(15, 600);
  ctx.fillStyle = DIM;
  ctx.fillText(summary.closed ? 'The market weighs the catch and settles the order.' : 'Press L to close the log and fish on.', L.x + 42, L.y + 82);
  // Stamp.
  if (summary.closed) {
    ctx.save();
    ctx.translate(L.x + L.w - 190, L.y + 54);
    ctx.rotate(-0.08);
    ctx.strokeStyle = summary.met ? GREEN : RED;
    ctx.lineWidth = 4;
    roundRect(ctx, -130, -28, 260, 56, 8);
    ctx.stroke();
    ctx.font = font(26, 900);
    ctx.fillStyle = summary.met ? GREEN : RED;
    ctx.textAlign = 'center';
    ctx.fillText(summary.met ? 'ORDER FILLED' : 'ORDER MISSED', 0, 10);
    ctx.restore();
    ctx.textAlign = 'left';
  }
  const sx = L.x + 40;
  statBox(ctx, sx, L.y + 100, 250, summary.closed ? 'THE DAY WAS WORTH' : 'WORTH SO FAR', `${summary.worth}c`, GOLD);
  statBox(ctx, sx + 266, L.y + 100, 250, 'MARKET ORDER', `${summary.order}c`, summary.met ? GREEN : CREAM);
  statBox(ctx, sx + 532, L.y + 100, 250, 'FISH LANDED', `${summary.fish} · ${summary.kg.toFixed(1)} kg`, CREAM);
  statBox(ctx, sx + 798, L.y + 100, 306, summary.closed ? 'PURSE · TO SPEND' : 'PURSE', `${ledger.coins}c`, GOLD);
  // Catch by species.
  const tx = sx;
  let ty = L.y + 210;
  // Columns, right-aligned at these x so numbers line up.
  const col = { caught: tx + 330, total: tx + 432, best: tx + 530, coins: tx + 608 };
  ctx.font = font(13, 700);
  ctx.fillStyle = DIM;
  ctx.fillText('SPECIES', tx + 70, ty);
  ctx.textAlign = 'right';
  ctx.fillText('CAUGHT', col.caught, ty);
  ctx.fillText('TOTAL', col.total, ty);
  ctx.fillText('BEST', col.best, ty);
  ctx.fillText('COINS', col.coins, ty);
  ctx.textAlign = 'left';
  ty += 12;
  summary.groups.slice(0, 8).forEach((g, i) => {
    const y = ty + i * 40;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.07)';
    ctx.fillRect(tx, y, 620, 37);
    const sp = SPECIES.find((s) => s.id === g.speciesId);
    drawFish(ctx, sp, tx + 34, y + 18, 48, { face: 1, swim: 0 });
    fitFont(ctx, g.name, col.caught - 60 - tx - 70, 17, 700);
    ctx.fillStyle = CREAM;
    ctx.fillText(g.name, tx + 70, y + 24);
    ctx.font = font(16, 600);
    ctx.textAlign = 'right';
    ctx.fillText(`× ${g.count}`, col.caught, y + 24);
    ctx.fillStyle = DIM;
    ctx.fillText(`${g.kg.toFixed(2)} kg`, col.total, y + 24);
    ctx.fillText(`${g.best.toFixed(2)} kg`, col.best, y + 24);
    ctx.fillStyle = GOLD;
    ctx.font = font(16, 800);
    ctx.fillText(`${g.coins}c`, col.coins, y + 24);
    ctx.textAlign = 'left';
  });
  if (summary.groups.length === 0) {
    ctx.font = font(17, 600);
    ctx.fillStyle = DIM;
    ctx.fillText('Nothing landed yet today.', tx + 20, ty + 30);
  }
  // The day's tally and the order bar under the table.
  const oy = L.y + 600;
  const t = summary.tally;
  ctx.font = font(15, 700);
  ctx.fillStyle = DIM;
  // A cast can draw several takes (one spits it, another comes), so the missed ones are spelled out.
  ctx.fillText(`TALLY  ${t.casts} casts · ${t.takes} takes, ${t.takes - t.hooked} missed · ${t.hooked} hooked · ${t.lost} lost`, tx, oy - 40);
  ctx.font = font(14, 700);
  ctx.fillStyle = CREAM;
  ctx.fillText(`ORDER ${Math.min(summary.worth, summary.order)} / ${summary.order}c`, tx, oy);
  bar(ctx, tx + 170, oy - 13, 450, 16, summary.worth / summary.order, summary.met ? GREEN : GOLD);
  // Season so far.
  ctx.font = font(14, 700);
  ctx.fillStyle = CREAM;
  ctx.fillText('SEASON', tx, oy + 46);
  for (let d = 0; d < SEASON.days; d += 1) {
    const h = ledger.history[d];
    const bx = tx + 80 + d * 108;
    roundRect(ctx, bx, oy + 24, 100, 50, 8);
    ctx.fillStyle = h ? (h.met ? 'rgba(111,211,138,0.22)' : 'rgba(255,106,85,0.22)') : 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.font = font(12, 700);
    ctx.fillStyle = DIM;
    ctx.fillText(`DAY ${d + 1}`, bx + 10, oy + 42);
    ctx.font = font(14, 800);
    ctx.fillStyle = h ? (h.met ? GREEN : RED) : DIM;
    ctx.fillText(h ? `${h.worth}/${h.order}c` : `${SEASON.orders[d]}c`, bx + 10, oy + 63);
  }
  // Species journal.
  const jx = L.x + 700;
  const jy = L.y + 198;
  ctx.font = font(15, 700);
  ctx.fillStyle = GOLD;
  ctx.fillText(`SPECIES JOURNAL ${summary.discovered}/${summary.of}`, jx, jy);
  SPECIES.forEach((sp, i) => {
    const cx = jx + (i % 4) * 120;
    const cy = jy + 14 + Math.floor(i / 4) * 92;
    roundRect(ctx, cx, cy, 112, 84, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fill();
    const best = ledger.records[sp.id];
    if (best === undefined) {
      ctx.save();
      ctx.filter = 'brightness(0)';
      ctx.globalAlpha = 0.5;
      drawFish(ctx, sp, cx + 56, cy + 40, 70, { face: 1, swim: 0 });
      ctx.restore();
      ctx.font = font(12, 700);
      ctx.fillStyle = DIM;
      ctx.fillText('not yet caught', cx + 10, cy + 76);
    } else {
      // Record weight top right, the name under the fish.
      drawFish(ctx, sp, cx + 56, cy + 40, 70, { face: 1, swim: 0, glow: 1 });
      ctx.font = font(12, 800);
      ctx.fillStyle = GOLD;
      ctx.textAlign = 'right';
      ctx.fillText(`${best.toFixed(2)} kg`, cx + 106, cy + 15);
      ctx.textAlign = 'left';
      ctx.font = font(12, 700);
      ctx.fillStyle = CREAM;
      ctx.fillText(sp.name.split(' ')[1], cx + 8, cy + 77);
    }
  });
  if (!summary.closed) return;
  // Tackle shop.
  ctx.font = font(15, 700);
  ctx.fillStyle = GOLD;
  ctx.fillText('TACKLE SHOP · BOUGHT WITH THE PURSE', jx, L.y + 418);
  SHOP.forEach((item, i) => {
    const b = shopButton(i);
    const owned = ledger.owned[item.id];
    ctx.font = font(16, 700);
    ctx.fillStyle = CREAM;
    ctx.fillText(item.name, jx, b.y + 17);
    ctx.font = font(13, 600);
    ctx.fillStyle = DIM;
    ctx.fillText(item.text, jx, b.y + 36);
    const can = canBuy(ledger, item.id);
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fillStyle = owned ? 'rgba(111,211,138,0.25)' : can ? GOLD : 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.font = font(15, 800);
    ctx.fillStyle = owned ? GREEN : can ? '#10202c' : DIM;
    ctx.textAlign = 'center';
    ctx.fillText(owned ? 'OWNED' : `BUY ${item.price}c`, b.x + b.w / 2, b.y + 26);
    ctx.textAlign = 'left';
  });
  const n = LAYOUT.nextDay;
  roundRect(ctx, n.x, n.y, n.w, n.h, 12);
  ctx.fillStyle = summary.met ? GREEN : RED;
  ctx.fill();
  ctx.font = font(20, 800);
  ctx.fillStyle = '#0d1a22';
  ctx.textAlign = 'center';
  const label = summary.seasonWon ? 'Season won! Play again ▸' : summary.seasonLost ? 'Season over · try again ▸' : `Start day ${summary.day + 1} ▸`;
  ctx.fillText(label, n.x + n.w / 2, n.y + 34);
  ctx.font = font(13, 600);
  ctx.fillStyle = DIM;
  ctx.fillText(summary.seasonWon || summary.seasonLost ? 'or press ENTER' : `or ENTER · day ${summary.day + 1} order ${SEASON.orders[summary.day]}c`, n.x + n.w / 2, n.y - 10);
  ctx.textAlign = 'left';
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4,10,18,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.font = font(44, 700, SERIF);
  outlinedText(ctx, 'Paused', 640, 380, CREAM);
  ctx.font = font(18, 600);
  ctx.fillStyle = DIM;
  ctx.fillText('Press P to fish on', 640, 416);
  ctx.textAlign = 'left';
}
