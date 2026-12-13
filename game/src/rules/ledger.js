// The angler's books: every catch weighed and priced, the day's market order, the coins in the
// purse, the species journal with each one's record weight, the gear bought, and the season.
import { SEASON } from '../config.js';
import { SPECIES, fishValue } from '../data/species.js';
import { LINE_STRENGTH, REEL_SPEED, SHOP } from '../data/gear.js';

export function createLedger() {
  return { day: 1, coins: 0, catches: [], seasonCoins: 0, records: {}, owned: { jig: false, line: false, reel: false }, history: [], tally: freshTally() };
}

/** The day's casts, takes (float plunged), fish hooked and fish lost (snapped or thrown). */
function freshTally() {
  return { casts: 0, takes: 0, hooked: 0, lost: 0 };
}

/** The gear numbers the fight and the cast read from what has been bought. */
export function gearOf(ledger) {
  return {
    line: ledger.owned.line ? LINE_STRENGTH.braided : LINE_STRENGTH.base,
    reel: ledger.owned.reel ? REEL_SPEED.brass : REEL_SPEED.base,
  };
}

export function marketOrder(ledger) {
  return SEASON.orders[Math.min(ledger.day, SEASON.orders.length) - 1];
}

/** Weigh, price and write down a landed fish; returns the log entry with its news flags. */
export function recordCatch(ledger, fish, minute, spot) {
  const coins = fishValue(fish.species, fish.kg);
  const best = ledger.records[fish.species.id];
  const entry = {
    n: ledger.catches.length + 1, speciesId: fish.species.id, name: fish.species.name, kg: fish.kg, coins, minute, spot: spot.name,
    newSpecies: best === undefined, record: best !== undefined && fish.kg > best,
  };
  if (best === undefined || fish.kg > best) ledger.records[fish.species.id] = fish.kg;
  ledger.catches.push(entry);
  ledger.coins += coins;
  ledger.seasonCoins += coins;
  return entry;
}

export function dayWorth(ledger) {
  let total = 0;
  for (const c of ledger.catches) total += c.coins;
  return total;
}

export function dayWeight(ledger) {
  let total = 0;
  for (const c of ledger.catches) total += c.kg;
  return Math.round(total * 100) / 100;
}

/** The day's catch grouped by species, heaviest earners first: what the ledger table shows. */
export function catchBySpecies(ledger) {
  const groups = new Map();
  for (const c of ledger.catches) {
    const g = groups.get(c.speciesId) ?? { speciesId: c.speciesId, name: c.name, count: 0, kg: 0, best: 0, coins: 0 };
    g.count += 1;
    g.kg = Math.round((g.kg + c.kg) * 100) / 100;
    g.best = Math.max(g.best, c.kg);
    g.coins += c.coins;
    groups.set(c.speciesId, g);
  }
  return [...groups.values()].sort((a, b) => b.coins - a.coins);
}

/** The day so far: what it is worth against the order, by species. Changes nothing. */
export function summarizeDay(ledger) {
  const worth = dayWorth(ledger);
  const order = marketOrder(ledger);
  return {
    day: ledger.day, worth, order, met: worth >= order, fish: ledger.catches.length, kg: dayWeight(ledger),
    groups: catchBySpecies(ledger), discovered: Object.keys(ledger.records).length, of: SPECIES.length,
    tally: { ...ledger.tally }, seasonWon: false, seasonLost: false, closed: false,
  };
}

/** Close the books at dusk: did the day fill its market order, and is the season over? */
export function closeDay(ledger) {
  const summary = summarizeDay(ledger);
  summary.closed = true;
  summary.seasonWon = summary.met && ledger.day >= SEASON.days;
  summary.seasonLost = !summary.met;
  ledger.history.push({ day: ledger.day, worth: summary.worth, order: summary.order, met: summary.met });
  return summary;
}

export function canBuy(ledger, itemId) {
  const item = SHOP.find((s) => s.id === itemId);
  return item !== undefined && !ledger.owned[itemId] && ledger.coins >= item.price;
}

export function buy(ledger, itemId) {
  if (!canBuy(ledger, itemId)) return false;
  ledger.coins -= SHOP.find((s) => s.id === itemId).price;
  ledger.owned[itemId] = true;
  return true;
}

export function startNextDay(ledger) {
  ledger.day += 1;
  ledger.catches = [];
  ledger.tally = freshTally();
}
