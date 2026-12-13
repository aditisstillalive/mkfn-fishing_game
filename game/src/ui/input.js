// Keyboard and mouse, turned into the one held button the rules read and a queue of commands.
// Space or the left mouse button is the button; a click on a lure slot, a spot arrow, a shop
// button or the next-day button is a command instead and never casts.
import { VIEW } from '../config.js';
import { SHOP } from '../data/gear.js';
import { inside, LAYOUT, lureSlot, shopButton } from './layout.js';

const KEY_COMMANDS = {
  Digit1: { type: 'lure', index: 0 }, Digit2: { type: 'lure', index: 1 }, Digit3: { type: 'lure', index: 2 }, Digit4: { type: 'lure', index: 3 },
  KeyA: { type: 'spot', delta: -1 }, ArrowLeft: { type: 'spot', delta: -1 }, KeyD: { type: 'spot', delta: 1 }, ArrowRight: { type: 'spot', delta: 1 },
  KeyW: { type: 'depth', delta: -1 }, ArrowUp: { type: 'depth', delta: -1 }, KeyS: { type: 'depth', delta: 1 }, ArrowDown: { type: 'depth', delta: 1 },
  KeyL: { type: 'log' }, KeyP: { type: 'pause' }, Escape: { type: 'pause' }, Enter: { type: 'next' }, KeyM: { type: 'mute' },
};

/** Map a page point to the 1280 x 800 stage the canvas is letterboxed into. */
export function toStage(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
  const ox = rect.left + (rect.width - VIEW.width * scale) / 2;
  const oy = rect.top + (rect.height - VIEW.height * scale) / 2;
  return { x: (clientX - ox) / scale, y: (clientY - oy) / scale };
}

/** The command a click at (x, y) means in this mode, or null when it is a press of the button. */
function clickCommand(mode, x, y) {
  if (mode === 'ledger') {
    for (let i = 0; i < SHOP.length; i += 1) if (inside(shopButton(i), x, y)) return { type: 'buy', id: SHOP[i].id };
    if (inside(LAYOUT.nextDay, x, y)) return { type: 'next' };
    return { type: 'none' };
  }
  for (let i = 0; i < 4; i += 1) if (inside(lureSlot(i), x, y)) return { type: 'lure', index: i };
  if (inside(LAYOUT.spotPrev, x, y)) return { type: 'spot', delta: -1 };
  if (inside(LAYOUT.spotNext, x, y)) return { type: 'spot', delta: 1 };
  if (inside(LAYOUT.tackleBar, x, y)) return { type: 'none' };
  return null;
}

export function createInput(canvas, getMode) {
  let keyHeld = false;
  let mouseHeld = false;
  const queue = [];
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      keyHeld = true;
      e.preventDefault();
      return;
    }
    if (e.repeat) return;
    const command = KEY_COMMANDS[e.code];
    if (command) {
      queue.push(command);
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') keyHeld = false;
  });
  // Pointer events cover the mouse, a pen and a finger alike; the canvas sets touch-action: none.
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    const p = toStage(canvas, e.clientX, e.clientY);
    const command = clickCommand(getMode(), p.x, p.y);
    if (command) queue.push(command);
    else mouseHeld = true;
    e.preventDefault();
  });
  const release = (e) => {
    if (e.isPrimary) mouseHeld = false;
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', (e) => {
    queue.push({ type: 'depth', delta: e.deltaY > 0 ? 1 : -1 });
    e.preventDefault();
  }, { passive: false });
  window.addEventListener('blur', () => {
    keyHeld = false;
    mouseHeld = false;
  });
  return {
    holding: () => keyHeld || mouseHeld,
    takeCommands: () => queue.splice(0, queue.length),
  };
}
