// The letter market: every letter is a stock with a live price.
// Playing a letter sells it (its price crashes); leaving a letter alone makes it
// scarcer (its price climbs). A hot letter pays double for a short window.

export const MIN_PRICE = 1;
export const MAX_PRICE = 10;
export const HOT_MULTIPLIER = 2;
export const HOT_EVERY_SECONDS = 20;
export const HOT_LASTS_SECONDS = 10;

/** Scrabble-style starting values, so rare letters open rich and common ones cheap. */
export const START_PRICE = {
  A: 2, B: 4, C: 4, D: 3, E: 1, F: 5, G: 3, H: 4, I: 2, J: 8, K: 6, L: 2, M: 3,
  N: 2, O: 2, P: 4, Q: 9, R: 2, S: 2, T: 2, U: 3, V: 6, W: 5, X: 8, Y: 4, Z: 9,
};

/** Price of one letter right now, hot letter included. */
export function priceOf(market, letter) {
  const base = market.prices[letter] ?? 2;
  return market.hotLetter === letter ? base * HOT_MULTIPLIER : base;
}

/** A fresh market: every letter at its starting price, nothing hot yet. */
export function newMarket() {
  return {
    prices: { ...START_PRICE },
    previous: { ...START_PRICE },
    hotLetter: null,
    hotUntil: 0,
    nextHotAt: HOT_EVERY_SECONDS,
  };
}

/**
 * After a word is played: the letters used are sold, so their prices crash to
 * roughly half (never below the floor); every other letter gets scarcer and
 * climbs by one (never above the ceiling). Returns a list of price moves for
 * the ticker, e.g. { letter: 'E', from: 6, to: 3 }.
 */
export function settleWord(market, usedLetters) {
  const used = new Set(usedLetters);
  const moves = [];
  for (const letter of Object.keys(market.prices)) {
    market.previous[letter] = market.prices[letter];
    if (used.has(letter)) {
      market.prices[letter] = Math.max(MIN_PRICE, Math.floor(market.prices[letter] / 2));
    } else {
      market.prices[letter] = Math.min(MAX_PRICE, market.prices[letter] + 1);
    }
    if (market.prices[letter] !== market.previous[letter]) {
      moves.push({ letter, from: market.previous[letter], to: market.prices[letter] });
    }
  }
  return moves;
}

/**
 * Tick the market clock (elapsed seconds since the round started). When the hot
 * window opens, pick a random letter to go hot — from `candidates` when given,
 * so the hot letter is one the player can actually play; when it closes, clear it.
 * Returns the newly hot letter, or null.
 */
export function tickMarket(market, elapsedSeconds, rng = Math.random, candidates = null) {
  if (market.hotLetter && elapsedSeconds >= market.hotUntil) market.hotLetter = null;
  if (!market.hotLetter && elapsedSeconds >= market.nextHotAt) {
    const pool = candidates && candidates.length > 0 ? [...new Set(candidates)] : Object.keys(market.prices);
    market.hotLetter = pool[Math.floor(rng() * pool.length)];
    market.hotUntil = elapsedSeconds + HOT_LASTS_SECONDS;
    market.nextHotAt = market.hotUntil + HOT_EVERY_SECONDS;
    return market.hotLetter;
  }
  return null;
}
