// The four places to fish on Lanternfall Lake. Each has its own lake bed (depth in px below the
// waterline at points along the shore-to-open-water x axis), its own mix of fish and its scenery.

export const SPOTS = [
  {
    id: 'reeds', name: 'Reedbank Shallows', note: 'Shallow weed beds. Perch and pike at the edge.',
    bed: [[230, 22], [340, 96], [520, 190], [760, 250], [1000, 276], [1280, 288]],
    fish: { dace: 4, perch: 4, pike: 2.5, bream: 1.5, trout: 1, eel: 0.5 },
    population: 8, scenery: 'reeds', tint: '#2f6d63',
  },
  {
    id: 'mill', name: 'Old Mill Pier', note: 'Pilings and a sunk wheel. Bream and carp hold here.',
    bed: [[230, 28], [360, 118], [600, 256], [900, 300], [1280, 318]],
    fish: { bream: 4, perch: 2, carp: 2.5, trout: 2, pike: 1.5, dace: 2, eel: 1 },
    population: 8, scenery: 'mill', tint: '#2d5f6f',
  },
  {
    id: 'drop', name: 'Deepwater Drop', note: 'A cliff falls away to 11 m. Big fish, long fights.',
    bed: [[230, 40], [330, 110], [460, 300], [640, 420], [1280, 440]],
    fish: { trout: 3, pike: 3, carp: 3, sturgeon: 0.8, eel: 1.5, bream: 1 },
    population: 8, scenery: 'cliff', tint: '#1f4f72',
  },
  {
    id: 'cove', name: 'Lantern Cove', note: 'Lanterns over still water. Eels wake at dusk.',
    bed: [[230, 24], [380, 140], [700, 300], [1000, 360], [1280, 340]],
    fish: { eel: 3.5, carp: 2.5, dace: 2.5, sturgeon: 0.7, perch: 2, trout: 1 },
    population: 8, scenery: 'lanterns', tint: '#2a4a6a',
  },
];

/** The water's depth in px at screen x for a spot: a smooth curve through its bed points. */
export function depthAt(spot, x) {
  const bed = spot.bed;
  if (x <= bed[0][0]) return bed[0][1];
  for (let i = 1; i < bed.length; i += 1) {
    const [x1, d1] = bed[i];
    if (x <= x1) {
      const [x0, d0] = bed[i - 1];
      const t = (x - x0) / (x1 - x0);
      const s = t * t * (3 - 2 * t);
      return d0 + (d1 - d0) * s;
    }
  }
  return bed[bed.length - 1][1];
}
