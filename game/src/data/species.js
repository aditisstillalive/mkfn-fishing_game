// The eight fish of Lanternfall Lake. Each one has its hours, its depth band, its size and price,
// how it fights and how it looks. Depths are pixels below the waterline (40 px = 1 m); hours are
// minutes after midnight. Everything a fish does in play comes from this table.

export const SPECIES = [
  {
    id: 'dace', name: 'Silverfin Dace', blurb: 'Quick shallow schooler, bites all day.',
    hours: [[300, 1260]], depth: [10, 130], kg: [0.08, 0.35], perKg: 40, bonus: 3,
    strength: 0.32, stamina: 0.7, runChance: 0.55, jumpChance: 0.1, window: 0.8, nibbles: [1, 3], cruise: 70,
    lenPx: [42, 66],
    art: { shape: 'fusiform', h: 0.13, hump: 0.36, snout: 'round', tail: { fork: 0.85, size: 0.24 },
      dorsal: [0.36, 0.5, 0.16, false], colors: { back: '#5e7d8f', flank: '#c9dce4', belly: '#f2f6f4', fin: '#9fb9c4', accent: '#e8f4ff' },
      pattern: { kind: 'band', color: 'rgba(255,255,255,0.55)' } },
  },
  {
    id: 'perch', name: 'Moss Perch', blurb: 'Barred hunter of the reeds at dawn and dusk.',
    hours: [[300, 560], [1020, 1260]], depth: [30, 210], kg: [0.15, 0.9], perKg: 30, bonus: 6,
    strength: 0.48, stamina: 0.9, runChance: 0.6, jumpChance: 0.05, window: 0.65, nibbles: [1, 3], cruise: 55,
    lenPx: [54, 92],
    art: { shape: 'fusiform', h: 0.17, hump: 0.4, snout: 'point', tail: { fork: 0.35, size: 0.22 },
      dorsal: [0.22, 0.46, 0.24, true], dorsal2: [0.5, 0.66, 0.16],
      colors: { back: '#3e5a22', flank: '#a7b84a', belly: '#efe7b8', fin: '#e0742c', accent: '#f39a3d' },
      pattern: { kind: 'bars', color: 'rgba(30,44,14,0.72)', n: 6 } },
  },
  {
    id: 'bream', name: 'Pebble Bream', blurb: 'Tall pewter grazer of the midday pier.',
    hours: [[600, 1050]], depth: [60, 270], kg: [0.4, 2.2], perKg: 14, bonus: 8,
    strength: 0.6, stamina: 1.1, runChance: 0.45, jumpChance: 0, window: 0.75, nibbles: [2, 4], cruise: 42,
    lenPx: [68, 118],
    art: { shape: 'deep', h: 0.31, hump: 0.45, snout: 'round', tail: { fork: 0.8, size: 0.25 },
      dorsal: [0.4, 0.55, 0.24, false], colors: { back: '#4f5a52', flank: '#c4bc9a', belly: '#f3efdf', fin: '#5d5a62', accent: '#e6d8a8' },
      pattern: { kind: 'band', color: 'rgba(120,100,60,0.25)' } },
  },
  {
    id: 'trout', name: 'Glasswing Trout', blurb: 'Speckled leaper of cool mornings; fins like glass.',
    hours: [[300, 660], [960, 1140]], depth: [40, 290], kg: [0.5, 3], perKg: 18, bonus: 12,
    strength: 0.72, stamina: 1.0, runChance: 0.7, jumpChance: 0.5, window: 0.55, nibbles: [0, 2], cruise: 64,
    lenPx: [80, 138],
    art: { shape: 'fusiform', h: 0.15, hump: 0.4, snout: 'round', tail: { fork: 0.3, size: 0.24 },
      dorsal: [0.36, 0.52, 0.2, false], adipose: 0.68,
      colors: { back: '#3d5649', flank: '#9fb8a0', belly: '#f1eee0', fin: 'rgba(210,235,240,0.55)', accent: '#e07a8c' },
      pattern: { kind: 'speckle', color: '#1f2b22', band: 'rgba(226,108,132,0.7)' } },
  },
  {
    id: 'pike', name: 'Ember Pike', blurb: 'Long ambusher of the weed edge. Makes hard runs.',
    hours: [[480, 1080]], depth: [40, 250], kg: [1.2, 7.5], perKg: 9, bonus: 16,
    strength: 0.95, stamina: 1.25, runChance: 0.85, jumpChance: 0.15, window: 0.5, nibbles: [0, 1], cruise: 50,
    lenPx: [118, 214],
    art: { shape: 'long', h: 0.085, hump: 0.55, snout: 'duck', tail: { fork: 0.45, size: 0.18 },
      dorsal: [0.62, 0.76, 0.16, false], colors: { back: '#33461f', flank: '#7d9a3e', belly: '#efe8c4', fin: '#c8452a', accent: '#f0d35a' },
      pattern: { kind: 'spots', color: 'rgba(240,215,110,0.85)', n: 26 } },
  },
  {
    id: 'carp', name: 'Thunder Carp', blurb: 'Golden bottom-rooter. Long, heavy, patient fights.',
    hours: [[720, 1200]], depth: [160, 440], kg: [2, 11], perKg: 6, bonus: 14,
    strength: 0.92, stamina: 1.6, runChance: 0.65, jumpChance: 0, window: 0.85, nibbles: [2, 4], cruise: 38,
    lenPx: [118, 196],
    art: { shape: 'deep', h: 0.2, hump: 0.4, snout: 'round', tail: { fork: 0.55, size: 0.24 },
      dorsal: [0.3, 0.66, 0.15, false], barbels: true,
      colors: { back: '#5a4016', flank: '#c9962c', belly: '#f2dc8e', fin: '#8e5a24', accent: '#f6c64e' },
      pattern: { kind: 'scales', color: 'rgba(92,58,10,0.45)' } },
  },
  {
    id: 'eel', name: 'Lantern Eel', blurb: 'Night-only. Its spots glow in the deep.',
    hours: [[1080, 1260], [300, 350]], depth: [150, 440], kg: [0.6, 2.6], perKg: 22, bonus: 18,
    strength: 0.78, stamina: 1.2, runChance: 0.7, jumpChance: 0, window: 0.6, nibbles: [1, 3], cruise: 46,
    lenPx: [110, 168],
    art: { shape: 'eel', h: 0.055, hump: 0.2, snout: 'point', tail: { fork: 0, size: 0.1 },
      colors: { back: '#2a1f3f', flank: '#55447a', belly: '#b9a9cf', fin: '#3d2f5c', accent: '#7ff3ff' },
      pattern: { kind: 'glow', color: '#8af6ff', n: 9 } },
  },
  {
    id: 'sturgeon', name: 'Moonscale Sturgeon', blurb: 'The lake legend. Armoured, huge, feeds only after dark.',
    hours: [[1110, 1260]], depth: [280, 440], kg: [9, 24], perKg: 5, bonus: 70,
    strength: 1.12, stamina: 2.1, runChance: 0.75, jumpChance: 0.05, window: 0.7, nibbles: [1, 2], cruise: 34,
    lenPx: [188, 246],
    art: { shape: 'armored', h: 0.1, hump: 0.3, snout: 'long', tail: { fork: 0.5, size: 0.24, hetero: true },
      dorsal: [0.62, 0.72, 0.13, false], barbels: true,
      colors: { back: '#4a5560', flank: '#97a4ad', belly: '#e3e7e6', fin: '#5b6670', accent: '#f4f1df' },
      pattern: { kind: 'scutes', color: '#e9ead9' } },
  },
];

export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

function windowLevel(minute, window) {
  const ramp = 45;
  const [a, b] = window;
  if (minute < a - ramp || minute > b + ramp) return 0;
  if (minute < a) return (minute - (a - ramp)) / ramp;
  if (minute > b) return 1 - (minute - b) / ramp;
  return 1;
}

/** How keen a species is to feed at this minute of the day: 0.1 out of its hours, 1 inside them. */
export function speciesActivity(species, minute) {
  let level = 0;
  for (const window of species.hours) level = Math.max(level, windowLevel(minute, window));
  return 0.1 + 0.9 * level;
}

/** The coins a fish of this weight fetches at the market. */
export function fishValue(species, kg) {
  return Math.round(species.perKg * kg + species.bonus);
}
