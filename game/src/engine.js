// The game engine: one 90-second round of Letter Market.
// Pure state plus the rules — the UI renders it, shots.js drives it.
import { isPlayableWord } from './words.js';
import { dealRack, refillRack, shuffleRack, RACK_SIZE } from './rack.js';
import { newMarket, priceOf, settleWord, tickMarket } from './market.js';
import { mulberry32 } from './random.js';

export const ROUND_SECONDS = 90;
export const TARGET_SCORE = 120;
export const MIN_WORD_LENGTH = 3;

export const PHASE_TITLE = 'title';
export const PHASE_HOWTO = 'howto';
export const PHASE_PLAY = 'play';
export const PHASE_END = 'end';

/** A fresh round, seeded so the same seed always deals the same game. */
export function newGame(seed = Date.now()) {
  const rng = mulberry32(seed);
  return {
    seed,
    rng,
    phase: PHASE_TITLE,
    market: newMarket(),
    rack: dealRack(rng),
    picked: [], // indexes into rack, in the order the player picked them
    score: 0,
    wordsPlayed: 0,
    history: [], // { word, points, letters }
    bestWord: null, // { word, points }
    secondsLeft: ROUND_SECONDS,
    elapsed: 0,
    feedback: '',
    feedbackKind: 'info',
    ticker: 'The market is open. Spell something!',
    won: false,
    over: false,
  };
}

/** The word the player has picked so far, as a string. */
export function currentWord(game) {
  return game.picked.map((index) => game.rack[index].letter).join('');
}

/** Pick a rack tile into the word (no-op when the tile is used or already picked). */
export function pickTile(game, index) {
  const tile = game.rack[index];
  if (!tile || tile.used || game.picked.includes(index)) return false;
  game.picked.push(index);
  return true;
}

/** Take the last picked letter back. */
export function unpickLast(game) {
  game.picked.pop();
}

/** Clear the word in progress. */
export function clearPicked(game) {
  game.picked = [];
}

/** Shuffle the rack's order (a free move, no market effect). */
export function shuffle(game) {
  shuffleRack(game.rack, game.rng);
}

/** Start the clock: title -> play. */
export function startRound(game) {
  game.phase = PHASE_PLAY;
  game.secondsLeft = ROUND_SECONDS;
  game.elapsed = 0;
}

/**
 * Submit the picked word. Returns 'short' | 'not-a-word' | 'scored'.
 * On a score: the letters pay their current prices, the market settles
 * (used letters crash, the rest climb), and the rack refills.
 */
export function submitWord(game) {
  const word = currentWord(game);
  if (word.length < MIN_WORD_LENGTH) {
    game.feedback = `"${word || '…'}" is too short — words need ${MIN_WORD_LENGTH}+ letters.`;
    game.feedbackKind = 'bad';
    return 'short';
  }
  if (!isPlayableWord(word)) {
    game.feedback = `"${word}" is not in the dictionary. Try another word!`;
    game.feedbackKind = 'bad';
    return 'not-a-word';
  }
  const letters = game.picked.map((index) => game.rack[index].letter);
  let points = 0;
  for (const letter of letters) points += priceOf(game.market, letter);
  const hotUsed = letters.some((letter) => game.market.hotLetter === letter);
  game.score += points;
  game.wordsPlayed += 1;
  const entry = { word, points, letters: [...letters] };
  game.history.unshift(entry);
  if (!game.bestWord || points > game.bestWord.points) game.bestWord = entry;
  settleWord(game.market, letters);
  for (const index of game.picked) game.rack[index].used = true;
  game.rack = refillRack(game.rack, game.rng);
  game.picked = [];
  game.feedback = hotUsed
    ? `★ ${word} — $${points} with the HOT letter!`
    : `${word} — $${points}!`;
  game.feedbackKind = 'good';
  game.ticker = tickerLine(game);
  return 'scored';
}

/** One second of clock: hot-letter events, then the end of the round. */
export function tickSecond(game) {
  if (game.phase !== PHASE_PLAY || game.over) return;
  game.elapsed += 1;
  game.secondsLeft = Math.max(0, ROUND_SECONDS - game.elapsed);
  const hot = tickMarket(game.market, game.elapsed, game.rng, game.rack.map((tile) => tile.letter));
  if (hot) {
    game.ticker = `★ HOT LETTER: ${hot} pays DOUBLE for 10 seconds!`;
  } else if (game.market.hotLetter) {
    game.ticker = `★ ${game.market.hotLetter} is HOT — double price while it lasts!`;
  } else if (game.feedbackKind === 'good') {
    game.ticker = tickerLine(game);
  }
  if (game.secondsLeft <= 0) endRound(game);
}

/** Close the round: win when the target was reached. */
export function endRound(game) {
  game.over = true;
  game.won = game.score >= TARGET_SCORE;
  game.phase = PHASE_END;
  game.picked = [];
}

/** A short market summary line for the ticker. */
function tickerLine(game) {
  const moves = [];
  for (const letter of Object.keys(game.market.prices)) {
    const from = game.market.previous[letter];
    const to = game.market.prices[letter];
    if (to > from) moves.push(`${letter} ▲ $${to}`);
    else if (to < from) moves.push(`${letter} ▼ $${to}`);
  }
  return moves.length > 0 ? moves.slice(0, 5).join('   ') : 'The market is open. Spell something!';
}

/** The end-of-round summary line. */
export function endLine(game) {
  if (game.won) {
    return `You scored ${game.score} — past the ${TARGET_SCORE} target. ` +
      `The market bows to you. ${game.wordsPlayed} words played, best word ` +
      `${game.bestWord ? `"${game.bestWord.word}" ($${game.bestWord.points})` : '—'}.`;
  }
  return `You scored ${game.score} of the ${TARGET_SCORE} target. The market beat you ` +
    `this time — remember: letters you leave alone get richer, and a hot letter pays double.`;
}
