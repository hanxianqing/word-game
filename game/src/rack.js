// The letter rack: seven tiles, always holding at least one real word.
// A rack is seeded from a real dictionary word (its letters, shuffled) plus
// filler letters drawn by English frequency, so a bad rack is never the excuse.
import { wordsOfLength, WORDS } from './words.js';
import { pickOne } from './random.js';

export const RACK_SIZE = 7;

/** Rough English letter frequency, as a bag to draw filler letters from. */
const FREQUENCY_BAG =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

const SEED_WORDS = wordsOfLength(4).concat(wordsOfLength(5)).concat(wordsOfLength(6));

/** Draw one filler letter from the frequency bag. */
export function drawFiller(rng) {
  return FREQUENCY_BAG[Math.floor(rng() * FREQUENCY_BAG.length)];
}

/** Deal a fresh rack: a seed word's letters plus fillers, shuffled. */
export function dealRack(rng) {
  const seedWord = pickOne(SEED_WORDS, rng).toUpperCase();
  const letters = seedWord.split('');
  while (letters.length < RACK_SIZE) letters.push(drawFiller(rng));
  for (let i = letters.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  return letters.map((letter) => ({ letter, used: false }));
}

/**
 * Refill a rack after a word was played: used tiles are replaced, and the
 * refill is checked so the rack still holds at least one playable word —
 * if not, the whole rack is re-dealt from a fresh seed word.
 */
export function refillRack(rack, rng) {
  const kept = rack.filter((tile) => !tile.used).map((tile) => ({ letter: tile.letter, used: false }));
  const next = [...kept];
  while (next.length < RACK_SIZE) next.push({ letter: drawFiller(rng), used: false });
  if (!rackHoldsWord(next)) return dealRack(rng);
  return next;
}

/** True when the rack's letters can spell at least one dictionary word. */
export function rackHoldsWord(rack) {
  const counts = {};
  for (const tile of rack) counts[tile.letter] = (counts[tile.letter] || 0) + 1;
  return WORDS.some((word) => {
    if (word.length < 3 || word.length > RACK_SIZE) return false;
    const need = {};
    for (const ch of word.toUpperCase()) {
      need[ch] = (need[ch] || 0) + 1;
      if (need[ch] > (counts[ch] || 0)) return false;
    }
    return true;
  });
}

/** Shuffle the rack's order in place (tiles keep their letters). */
export function shuffleRack(rack, rng) {
  for (let i = rack.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [rack[i], rack[j]] = [rack[j], rack[i]];
  }
  return rack;
}
