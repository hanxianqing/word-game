// Screenshot scenes behind ?shot=title|howto|play|end (with &seed=N).
// Each one plays the real rules forward from a fresh game, so the frame is
// what a short game really looks like — and the same seed always gives the
// same frame.
import { WORDS } from './words.js';
import { newGame, startRound, pickTile, submitWord, endRound, tickSecond } from './engine.js';
import { mulberry32 } from './random.js';

/** First dictionary word the rack can spell, or null. */
function findWordInRack(rack) {
  const counts = {};
  for (const tile of rack) counts[tile.letter] = (counts[tile.letter] || 0) + 1;
  for (const word of WORDS) {
    if (word.length < 3 || word.length > rack.length) continue;
    const need = {};
    let ok = true;
    for (const ch of word.toUpperCase()) {
      need[ch] = (need[ch] || 0) + 1;
      if (need[ch] > (counts[ch] || 0)) { ok = false; break; }
    }
    if (ok) return word.toUpperCase();
  }
  return null;
}

/** Play one real word from the current rack, through the engine. */
function playOneWord(game) {
  const word = findWordInRack(game.rack);
  if (!word) return false;
  for (const letter of word) {
    const index = game.rack.findIndex((tile, i) => tile.letter === letter && !tile.used && !game.picked.includes(i));
    if (index === -1) return false;
    pickTile(game, index);
  }
  return submitWord(game) === 'scored';
}

/** Advance the clock without waiting, so the market has moved. */
function advanceClock(game, seconds) {
  for (let i = 0; i < seconds; i += 1) tickSecond(game);
}

/**
 * Stage one scene on the game object and return it. The UI renders it.
 * `shot` is title | howto | play | end; `seed` fixes the deal.
 */
export function stageShot(shot, seed = 7) {
  const game = newGame(seed);
  if (shot === 'title') {
    game.phase = 'title';
    return game;
  }
  if (shot === 'howto') {
    game.phase = 'howto';
    return game;
  }
  startRound(game);
  if (shot === 'play') {
    // A round in full swing: three words banked, a hot letter live, half the
    // clock gone, prices already moved by the words that were sold.
    playOneWord(game);
    playOneWord(game);
    playOneWord(game);
    advanceClock(game, 43);
    const rng = mulberry32(seed + 99);
    const rackLetters = [...new Set(game.rack.map((tile) => tile.letter))];
    game.market.hotLetter = rackLetters[Math.floor(rng() * rackLetters.length)];
    game.market.hotUntil = game.elapsed + 8;
    game.ticker = `★ HOT LETTER: ${game.market.hotLetter} pays DOUBLE for 10 seconds!`;
    game.feedback = `${game.history[0].word} — $${game.history[0].points}!`;
    game.feedbackKind = 'good';
    return game;
  }
  // end: a winning round, played out to the closing bell.
  let guard = 0;
  while (game.score < 125 && guard < 12) {
    if (!playOneWord(game)) break;
    guard += 1;
  }
  advanceClock(game, 90 - game.elapsed);
  if (!game.over) endRound(game);
  return game;
}
