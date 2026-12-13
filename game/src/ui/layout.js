// Where every piece of the interface sits on the 1280 x 800 stage, shared by the painters and
// the mouse. Play-time panels live in the sky and on the bank strip, never over the water.

export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 46 },
  spotPrev: { x: 432, y: 6, w: 34, h: 34 },
  spotNext: { x: 814, y: 6, w: 34, h: 34 },
  bitingStrip: { x: 290, y: 54, w: 664, h: 52 },
  meter: { x: 330, y: 114, w: 624, h: 98 },
  logPanel: { x: 966, y: 54, w: 302, h: 236 },
  tackleBar: { x: 0, y: 748, w: 1280, h: 52 },
  depthBox: { x: 818, y: 753, w: 196, h: 42 },
  hintBox: { x: 1024, y: 753, w: 248, h: 42 },
  card: { x: 330, y: 54, w: 624, h: 236 },
  ledger: { x: 48, y: 28, w: 1184, h: 744 },
  nextDay: { x: 900, y: 690, w: 300, h: 54 },
};

export function lureSlot(index) {
  return { x: 10 + index * 201, y: 753, w: 195, h: 42 };
}

export function shopButton(index) {
  return { x: 1066, y: 476 + index * 66, w: 130, h: 40 };
}

export function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
