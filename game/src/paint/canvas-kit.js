// Small drawing helpers every painter shares: rounded panels, wrapped text, meters, colours.
import { FONT } from '../config.js';

export function hexToRgb(hex) {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

export function mixColor(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `#${((1 << 24) | (c[0] << 16) | (c[1] << 8) | c[2]).toString(16).slice(1)}`;
}

export function rgba(hex, alpha) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** An ink panel with a thin light rim: where the interface lives, in the sky and on the bank. */
export function panel(ctx, x, y, w, h, opts = {}) {
  ctx.save();
  roundRect(ctx, x, y, w, h, opts.radius ?? 10);
  ctx.fillStyle = opts.fill ?? 'rgba(10, 20, 30, 0.82)';
  ctx.fill();
  ctx.lineWidth = opts.lineWidth ?? 1.5;
  ctx.strokeStyle = opts.stroke ?? 'rgba(255, 236, 196, 0.28)';
  ctx.stroke();
  ctx.restore();
}

export function font(size, weight = 600, family = FONT) {
  return `${weight} ${size}px ${family}`;
}

/** Set the largest font, from `size` down, at which `text` fits in maxWidth; returns that size. */
export function fitFont(ctx, text, maxWidth, size, weight = 600, family = FONT) {
  let s = size;
  ctx.font = font(s, weight, family);
  while (s > 9 && ctx.measureText(text).width > maxWidth) {
    s -= 1;
    ctx.font = font(s, weight, family);
  }
  return s;
}

/** Text with a dark outline so it reads over any sky or water. */
export function outlinedText(ctx, text, x, y, fill, outline = 'rgba(6,12,20,0.85)', width = 4) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = width;
  ctx.strokeStyle = outline;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

/** Break text into lines no wider than maxWidth with the current font. */
export function wrapLines(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** Draw wrapped text; returns the y below the last line. */
export function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const lines = wrapLines(ctx, text, maxWidth);
  for (const line of lines) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

/** A horizontal bar filled to `value` (0..1). */
export function bar(ctx, x, y, w, h, value, fill, back = 'rgba(255,255,255,0.12)') {
  const before = ctx.fillStyle;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = back;
  ctx.fill();
  const v = Math.max(0, Math.min(1, value));
  if (v > 0) {
    roundRect(ctx, x, y, Math.max(h, w * v), h, h / 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.fillStyle = before;
}

/** Minutes after midnight as 07:05. */
export function clockText(minute) {
  const m = Math.floor(minute);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function metres(px) {
  return `${(px / 40).toFixed(1)} m`;
}

/** A stable pseudo-random number in 0..1 from an integer, for placing scenery. */
export function hash01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
