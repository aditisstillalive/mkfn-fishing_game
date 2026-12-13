// Lanternfall Lake: the fixed numbers of the world, shared by the rules and the painters.
// The game is laid out on a 1280 x 800 stage that the canvas scales to fit the window.

export const VIEW = { width: 1280, height: 800 };
/** The world advances in fixed steps of this many seconds. */
export const STEP = 1 / 60;

/** Screen y of the water's surface; the sky and its panels live above it. */
export const WATERLINE = 300;
/** Top of the earth strip at the bottom that holds the tackle bar (no water below it). */
export const FLOOR_Y = 748;
/** Pixels per metre, for every depth, length and distance the game shows. */
export const PX_PER_M = 40;

/** The wooden dock the angler stands on, on the left shore. */
export const DOCK = { x1: 238, y: 282 };
/** The rod's butt (in the angler's hands) and its tip when it is straight. */
export const ROD = { buttX: 150, buttY: 214, tipX: 262, tipY: 118 };
/** Where a fish that is reeled all the way in is lifted out. */
export const LAND = { x: 262, y: WATERLINE + 18 };

/** The cast: the power meter's period and how far a full-power cast reaches with a range 1 lure. */
export const CAST = { meterPeriod: 1.5, minX: 340, maxX: 1210, flightBase: 0.45, flightPower: 0.5 };

/** The fishing day, in minutes after midnight, and how fast the clock runs. */
export const DAY = { start: 5 * 60, end: 21 * 60, minutesPerSecond: 2, travelMinutes: 20 };

/** The season: five days, each with a market order in coins to fill before dusk. */
export const SEASON = { days: 5, orders: [160, 240, 320, 400, 480] };

/** The fight: the green band, the snap and slack limits, and how long each may last. */
export const TENSION = { slack: 0.15, bandLow: 0.35, bandHigh: 0.8, snap: 1, snapHold: 0.45, slackHold: 2.2 };

/** Base reel speed in px/s and base fish run speed in px/s. */
export const REEL = { speed: 92, retrieve: 150, run: 130 };

export const FONT = '"Trebuchet MS", "DejaVu Sans", Verdana, sans-serif';
export const SERIF = 'Georgia, "DejaVu Serif", "Times New Roman", serif';
