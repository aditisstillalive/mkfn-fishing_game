// Tackle: the four lures (each changes how far the cast flies, how deep it fishes and which fish
// want it) and the upgrades the end-of-day shop sells.

export const LURES = [
  {
    id: 'cricket', name: 'Cricket Fly', kind: 'top', range: 0.62, depth: [0, 0], start: 0, sink: 0,
    color: '#6f8f2e', accent: '#e2c75a', owned: true,
    likes: { dace: 1.5, trout: 1.3, perch: 1.0, bream: 0.4, pike: 0.6 },
    tip: 'Floats. Short cast. Dace and trout rise to it.',
  },
  {
    id: 'spinner', name: 'Feather Spinner', kind: 'sub', range: 0.85, depth: [30, 160], start: 80, sink: 120,
    color: '#d8dde2', accent: '#d2483a', owned: true,
    likes: { perch: 1.4, pike: 1.3, trout: 1.1, dace: 0.8, bream: 0.6, carp: 0.3, eel: 0.4 },
    tip: 'Mid-water flash. Perch and pike strike it.',
  },
  {
    id: 'spoon', name: 'Copper Spoon', kind: 'sub', range: 1, depth: [100, 440], start: 240, sink: 180,
    color: '#c7743a', accent: '#f2c08a', owned: true,
    likes: { pike: 1.2, carp: 1.3, bream: 1.1, sturgeon: 1.0, trout: 0.8, eel: 0.6, perch: 0.4 },
    tip: 'Heavy. Longest cast, sinks deep for big fish.',
  },
  {
    id: 'jig', name: 'Glowworm Jig', kind: 'sub', range: 0.72, depth: [60, 440], start: 220, sink: 140,
    color: '#7ff3a8', accent: '#e9fff1', owned: false, price: 90, nightBoost: 1.9,
    likes: { eel: 1.6, sturgeon: 1.4, carp: 1.0, perch: 0.6, bream: 0.6, trout: 0.5 },
    tip: 'Glows: twice as tempting after sunset.',
  },
];

/** How much a species wants a lure; species a lure does not list barely look at it. */
export function lureAppeal(lure, speciesId) {
  return lure.likes[speciesId] ?? 0.15;
}

/** What the end-of-day shop sells. Lures unlock a slot; line and reel change the fight. */
export const SHOP = [
  { id: 'jig', name: 'Glowworm Jig', price: 90, text: 'Night lure, fishes 1.5 to 11 m.' },
  { id: 'line', name: 'Braided Line', price: 120, text: 'Line 35% stronger before it snaps.' },
  { id: 'reel', name: 'Brass Reel', price: 100, text: 'Reels 35% faster in a fight.' },
];

export const LINE_STRENGTH = { base: 1, braided: 1.35 };
export const REEL_SPEED = { base: 1, brass: 1.35 };
