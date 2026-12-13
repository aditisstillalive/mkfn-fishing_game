// Fish drawn from their species' art: a body outline from a profile curve (slim dace, deep bream,
// long pike, ribbon eel, armoured sturgeon), fins, a tail that beats, the species' pattern (bars,
// spots, speckles, scales, glow dots, scutes), an eye with a glint. Facing right at face = 1.
import { rgba } from './canvas-kit.js';

const BODY_END = 0.8;
const SAMPLES = 30;
const NOSE_EXP = { round: 0.5, point: 0.75, duck: 0.95, long: 1.25 };

function profile(art, p) {
  if (art.shape === 'eel') return p < 0.05 ? 0.55 + 0.45 * Math.sqrt(p / 0.05) : 1 - 0.75 * Math.pow(p, 1.6);
  if (p < art.hump) return Math.pow(Math.sin((p / art.hump) * Math.PI / 2), NOSE_EXP[art.snout] ?? 0.6);
  const q = (p - art.hump) / (1 - art.hump);
  return 1 - 0.72 * Math.pow(q, 1.35);
}

/** The outline as top and bottom point lists, nose to tail root, with the swimming wave. */
function outline(art, L, phase, swim) {
  const H = art.h * L;
  const eel = art.shape === 'eel';
  const end = eel ? 1 : BODY_END;
  const amp = L * (eel ? 0.05 : 0.03) * swim;
  const k = eel ? 9 : 4.5;
  const top = [];
  const bottom = [];
  for (let i = 0; i <= SAMPLES; i += 1) {
    const u = (i / SAMPLES) * end;
    const p = u / end;
    const x = L / 2 - u * L;
    const w = Math.sin(phase - u * k) * amp * u * u;
    const h = H * profile(art, p);
    const belly = art.shape === 'armored' ? 0.75 : art.shape === 'deep' ? 1.05 : 0.95;
    top.push([x, -h * 1.02 + w]);
    bottom.push([x, h * belly + w]);
  }
  return { top, bottom, H, end, amp, k };
}

function bodyPath(ctx, o) {
  ctx.beginPath();
  ctx.moveTo(o.top[0][0], o.top[0][1]);
  for (const [x, y] of o.top) ctx.lineTo(x, y);
  for (let i = o.bottom.length - 1; i >= 0; i -= 1) ctx.lineTo(o.bottom[i][0], o.bottom[i][1]);
  ctx.closePath();
}

/** The contour point at body fraction u (0 nose .. end) on the top or bottom edge. */
function edgeAt(o, u, which) {
  const list = which === 'top' ? o.top : o.bottom;
  const i = Math.max(0, Math.min(SAMPLES, Math.round((u / o.end) * SAMPLES)));
  return list[i];
}

function drawTail(ctx, art, o, L, phase, colors) {
  if (art.shape === 'eel') return;
  const root = o.top[SAMPLES];
  const rootB = o.bottom[SAMPLES];
  const cy = (root[1] + rootB[1]) / 2;
  const x0 = root[0] + 2;
  const len = art.tail.size * L;
  const flap = 0.78 + 0.22 * Math.cos(phase * 1.1);
  const spread = Math.max(o.H * 1.05, len * 0.75) * flap;
  const dy = Math.sin(phase - o.k) * o.amp * 1.3;
  const fork = art.tail.fork;
  const upper = art.tail.hetero ? 1.35 : 1;
  ctx.fillStyle = colors.fin;
  ctx.beginPath();
  ctx.moveTo(x0, root[1] + 1);
  ctx.quadraticCurveTo(x0 - len * 0.5, cy - spread * 0.45 + dy, x0 - len * upper, cy - spread * upper + dy);
  ctx.quadraticCurveTo(x0 - len * (1 - 0.55 * fork) - 2, cy - spread * 0.25 + dy, x0 - len * (1 - 0.6 * fork), cy + dy);
  ctx.quadraticCurveTo(x0 - len * (1 - 0.55 * fork) - 2, cy + spread * 0.25 + dy, x0 - len, cy + spread * (art.tail.hetero ? 0.7 : 1) + dy);
  ctx.quadraticCurveTo(x0 - len * 0.5, cy + spread * 0.45 + dy, x0, rootB[1] - 1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  for (let r = -2; r <= 2; r += 1) {
    ctx.beginPath();
    ctx.moveTo(x0 - 2, cy + r * 1.5);
    ctx.lineTo(x0 - len * 0.85, cy + dy + r * spread * 0.38);
    ctx.stroke();
  }
}

function drawDorsal(ctx, o, L, fin, color, spiny) {
  const [u0, u1, height] = fin;
  const fh = height * L * 0.5;
  const a = edgeAt(o, u0, 'top');
  const b = edgeAt(o, u1, 'top');
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1] + 2);
  if (spiny) {
    const n = 7;
    for (let i = 0; i <= n; i += 1) {
      const u = u0 + ((u1 - u0) * i) / n;
      const e = edgeAt(o, u, 'top');
      const peak = fh * (1 - 0.55 * (i / n)) * (0.85 + 0.15 * Math.sin(i * 2.1));
      ctx.lineTo(e[0], e[1] - peak);
      if (i < n) {
        const m = edgeAt(o, u + (u1 - u0) / (2 * n), 'top');
        ctx.lineTo(m[0], m[1] - peak * 0.62);
      }
    }
  } else {
    const p = edgeAt(o, u0 + (u1 - u0) * 0.25, 'top');
    ctx.quadraticCurveTo(p[0] + L * 0.02, p[1] - fh * 1.25, p[0] - L * 0.01, p[1] - fh);
    ctx.quadraticCurveTo(b[0] + L * 0.02, b[1] - fh * 0.5, b[0], b[1] - fh * 0.25);
  }
  ctx.lineTo(b[0], b[1] + 2);
  ctx.closePath();
  ctx.fill();
}

function drawLowerFins(ctx, art, o, L, phase, colors) {
  if (art.shape === 'eel') {
    // A fringe fin all down the back half, top and bottom, ending in a point.
    ctx.fillStyle = rgba(colors.belly.startsWith('#') ? colors.belly : '#999999', 0.45);
    ctx.beginPath();
    const n = o.top.length - 1;
    const start = Math.floor(n * 0.35);
    ctx.moveTo(o.top[start][0], o.top[start][1]);
    for (let i = start; i <= n; i += 1) ctx.lineTo(o.top[i][0], o.top[i][1] - o.H * 0.55 * (i - start) / (n - start));
    ctx.lineTo(o.top[n][0] - L * 0.05, (o.top[n][1] + o.bottom[n][1]) / 2);
    for (let i = n; i >= Math.floor(n * 0.5); i -= 1) ctx.lineTo(o.bottom[i][0], o.bottom[i][1] + o.H * 0.5 * (i - n * 0.5) / (n * 0.5));
    ctx.closePath();
    ctx.fill();
    return;
  }
  ctx.fillStyle = colors.fin;
  // Anal fin.
  const a = edgeAt(o, 0.6, 'bottom');
  const b = edgeAt(o, 0.72, 'bottom');
  ctx.beginPath();
  ctx.moveTo(a[0], a[1] - 2);
  ctx.lineTo(a[0] - L * 0.03, a[1] + o.H * 0.5);
  ctx.lineTo(b[0], b[1] + o.H * 0.2);
  ctx.lineTo(b[0], b[1] - 2);
  ctx.fill();
  // Pelvic fin.
  const c = edgeAt(o, 0.4, 'bottom');
  ctx.beginPath();
  ctx.moveTo(c[0] + L * 0.02, c[1] - 2);
  ctx.lineTo(c[0] - L * 0.05, c[1] + o.H * 0.45 + Math.sin(phase) * 2);
  ctx.lineTo(c[0] - L * 0.05, c[1] - 1);
  ctx.fill();
}

function drawPattern(ctx, art, o, L, glowBoost) {
  const H = o.H;
  const pat = art.pattern;
  const xAt = (u) => L / 2 - u * L;
  ctx.fillStyle = pat.color;
  ctx.strokeStyle = pat.color;
  if (pat.kind === 'band') {
    ctx.fillRect(xAt(0.78), -H * 0.18, L * 0.7, H * 0.2);
  } else if (pat.kind === 'bars') {
    for (let i = 0; i < pat.n; i += 1) {
      const x = xAt(0.22 + (i * 0.52) / pat.n);
      ctx.beginPath();
      ctx.moveTo(x - L * 0.022, -H * 1.2);
      ctx.lineTo(x + L * 0.022, -H * 1.2);
      ctx.lineTo(x + L * 0.008, H * 0.45);
      ctx.lineTo(x - L * 0.012, H * 0.45);
      ctx.fill();
    }
  } else if (pat.kind === 'spots') {
    for (let i = 0; i < pat.n; i += 1) {
      const u = 0.12 + ((i * 0.618) % 1) * 0.64;
      const v = ((i * 0.381 + 0.2) % 1) * 1.5 - 0.85;
      ctx.beginPath();
      ctx.ellipse(xAt(u), v * H * 0.85, L * 0.016, L * 0.009, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pat.kind === 'speckle') {
    ctx.fillStyle = pat.band;
    ctx.fillRect(xAt(0.8), -H * 0.16, L * 0.72, H * 0.32);
    ctx.fillStyle = pat.color;
    for (let i = 0; i < 34; i += 1) {
      const u = 0.1 + ((i * 0.618) % 1) * 0.7;
      const v = -((i * 0.414) % 1) * 1.0 + 0.1;
      ctx.beginPath();
      ctx.arc(xAt(u), v * H, Math.max(0.8, L * 0.007), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pat.kind === 'scales') {
    ctx.lineWidth = Math.max(0.7, L * 0.006);
    const r = Math.max(2.5, H * 0.2);
    for (let row = -4; row <= 4; row += 1) {
      for (let col = 0; col * r * 1.4 < L * 0.6; col += 1) {
        const x = xAt(0.2) - col * r * 1.4 - (row % 2 ? r * 0.7 : 0);
        ctx.beginPath();
        ctx.arc(x, row * r * 0.95, r, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
    }
  } else if (pat.kind === 'glow') {
    ctx.save();
    ctx.shadowColor = pat.color;
    ctx.shadowBlur = 6 + 10 * glowBoost;
    for (let i = 0; i < pat.n; i += 1) {
      const x = xAt(0.1 + i * 0.09);
      ctx.beginPath();
      ctx.arc(x, H * 0.15, Math.max(1.5, L * 0.012), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (pat.kind === 'scutes') {
    for (let i = 0; i < 12; i += 1) {
      const x = xAt(0.16 + i * 0.054);
      for (const y of [-H * 0.78, -H * 0.05]) {
        ctx.beginPath();
        ctx.moveTo(x, y - H * 0.14);
        ctx.lineTo(x + L * 0.014, y);
        ctx.lineTo(x, y + H * 0.14);
        ctx.lineTo(x - L * 0.014, y);
        ctx.fill();
      }
    }
  }
}

function drawHead(ctx, art, o, L, colors) {
  const H = o.H;
  const xAt = (u) => L / 2 - u * L;
  const eyeU = art.snout === 'long' ? 0.12 : art.snout === 'duck' ? 0.09 : 0.075;
  const e = edgeAt(o, eyeU, 'top');
  const ey = e[1] * 0.42;
  const r = Math.max(1.8, Math.min(7.5, H * (art.shape === 'eel' ? 0.42 : 0.2)));
  ctx.fillStyle = colors.accent;
  ctx.beginPath();
  ctx.arc(xAt(eyeU), ey, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b0d10';
  ctx.beginPath();
  ctx.arc(xAt(eyeU) + r * 0.15, ey, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(xAt(eyeU) + r * 0.35, ey - r * 0.3, Math.max(0.7, r * 0.25), 0, Math.PI * 2);
  ctx.fill();
  if (art.shape !== 'eel') {
    // Gill cover.
    const g = edgeAt(o, 0.2, 'top');
    const gb = edgeAt(o, 0.2, 'bottom');
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = Math.max(1, L * 0.008);
    ctx.beginPath();
    ctx.moveTo(g[0] + L * 0.01, g[1] * 0.6);
    ctx.quadraticCurveTo(g[0] - L * 0.03, 0, gb[0] + L * 0.01, gb[1] * 0.6);
    ctx.stroke();
    // Pectoral fin, half see-through.
    ctx.fillStyle = rgba('#ffffff', 0.18);
    ctx.beginPath();
    ctx.ellipse(g[0] - L * 0.05, H * 0.3, L * 0.06, H * 0.2, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Mouth.
  const nose = o.top[0];
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = Math.max(1, L * 0.007);
  ctx.beginPath();
  ctx.moveTo(nose[0] - 1, H * 0.12);
  ctx.lineTo(xAt(art.snout === 'duck' ? 0.1 : 0.05), H * 0.16);
  ctx.stroke();
  if (art.barbels) {
    ctx.strokeStyle = rgba('#3a2a14', 0.8);
    ctx.lineWidth = Math.max(1, L * 0.006);
    for (const s of [0, 1]) {
      ctx.beginPath();
      ctx.moveTo(nose[0] - L * (0.03 + s * 0.03), H * 0.3);
      ctx.quadraticCurveTo(nose[0] - L * (0.02 + s * 0.03), H * 0.8, nose[0] - L * (0.06 + s * 0.04), H * (0.9 + s * 0.2));
      ctx.stroke();
    }
  }
}

/**
 * Draw a fish centred at (x, y), `len` px nose to tail tip.
 * opts: face (1 right, -1 left), phase (swim cycle), swim (0 still .. 1 swimming), tilt (radians),
 * glow (0..1, lantern eel brightness), alpha.
 */
export function drawFish(ctx, species, x, y, len, opts = {}) {
  const art = species.art;
  const colors = art.colors;
  const L = len;
  const phase = opts.phase ?? 0;
  const o = outline(art, L, phase, opts.swim ?? 1);
  ctx.save();
  ctx.translate(x, y);
  if (opts.tilt) ctx.rotate(opts.tilt);
  ctx.scale(opts.face ?? 1, 1);
  ctx.globalAlpha = opts.alpha ?? 1;
  // Fins behind the body.
  drawTail(ctx, art, o, L, phase, colors);
  if (art.dorsal) drawDorsal(ctx, o, L, art.dorsal, colors.fin, art.dorsal[3]);
  if (art.dorsal2) drawDorsal(ctx, o, L, art.dorsal2, colors.fin, false);
  if (art.adipose) drawDorsal(ctx, o, L, [art.adipose, art.adipose + 0.04, 0.06], colors.back, false);
  drawLowerFins(ctx, art, o, L, phase, colors);
  // Body with its back-to-belly shading.
  bodyPath(ctx, o);
  const g = ctx.createLinearGradient(0, -o.H, 0, o.H);
  g.addColorStop(0, colors.back);
  g.addColorStop(0.45, colors.flank);
  g.addColorStop(0.9, colors.belly);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  bodyPath(ctx, o);
  ctx.clip();
  drawPattern(ctx, art, o, L, opts.glow ?? 0.3);
  // Light from above along the back, lateral line.
  const shine = ctx.createLinearGradient(0, -o.H, 0, 0);
  shine.addColorStop(0, 'rgba(255,255,255,0)');
  shine.addColorStop(0.6, 'rgba(255,255,255,0.16)');
  shine.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = shine;
  ctx.fillRect(-L / 2, -o.H, L, o.H);
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(L / 2 - 0.2 * L, -o.H * 0.12);
  ctx.lineTo(L / 2 - o.end * L, -o.H * 0.02);
  ctx.stroke();
  ctx.restore();
  bodyPath(ctx, o);
  ctx.strokeStyle = 'rgba(8,16,20,0.5)';
  ctx.lineWidth = Math.max(1, L / 110);
  ctx.stroke();
  drawHead(ctx, art, o, L, colors);
  ctx.restore();
}
