// The screen: renders the engine's state into the DOM and wires up
// mouse and keyboard play. One screen is visible at a time.
import {
  ROUND_SECONDS, TARGET_SCORE,
  currentWord, pickTile, unpickLast, clearPicked, submitWord, startRound,
  endLine, newGame, shuffle, tickSecond,
} from './engine.js';
import { priceOf } from './market.js';
import { sounds } from './sound.js';

const $ = (id) => document.getElementById(id);

const SCREENS = {
  title: 'screen-title',
  howto: 'screen-howto',
  play: 'screen-game',
  end: 'screen-end',
};

export function createUi(game, onRestart) {
  let timerId = null;

  /** Show one screen, hide the rest. */
  function showScreen(phase) {
    for (const [key, id] of Object.entries(SCREENS)) {
      $(id).classList.toggle('hidden', key !== phase);
    }
  }

  /** Trend arrow for a letter's price move since the last word. */
  function trendOf(letter) {
    const from = game.market.previous[letter];
    const to = game.market.prices[letter];
    if (to > from) return { arrow: '▲', cls: 'up' };
    if (to < from) return { arrow: '▼', cls: 'down' };
    return { arrow: '—', cls: 'flat' };
  }

  /** Render the whole game screen from the engine state. */
  function render() {
    showScreen(game.phase);
    if (game.phase !== 'play' && game.phase !== 'end') return;
    $('hud-score').textContent = String(game.score);
    $('hud-words').textContent = String(game.wordsPlayed);
    $('hud-time').textContent = String(game.secondsLeft);
    $('hud-time').classList.toggle('low', game.secondsLeft <= 10);
    const fill = $('timebar-fill');
    fill.style.width = `${(game.secondsLeft / ROUND_SECONDS) * 100}%`;
    fill.classList.toggle('low', game.secondsLeft <= 10);
    $('ticker').textContent = game.ticker;

    // The word tray: picked letters, then empty slots.
    const tray = $('tray');
    tray.innerHTML = '';
    const word = currentWord(game);
    for (let i = 0; i < 7; i += 1) {
      const slot = document.createElement('div');
      slot.className = 'slot';
      if (i < word.length) {
        slot.classList.add('filled');
        const letter = game.rack[game.picked[i]].letter;
        slot.innerHTML = `<div><div class="tray-letter">${letter}</div>` +
          `<div class="tray-price">$${priceOf(game.market, letter)}</div></div>`;
      } else {
        slot.textContent = '·';
      }
      tray.appendChild(slot);
    }

    const feedback = $('feedback');
    feedback.textContent = game.feedback;
    feedback.className = `feedback ${game.feedbackKind}`;

    // The rack: one tile per letter, with price, trend and hot badge.
    const rackEl = $('rack');
    rackEl.innerHTML = '';
    game.rack.forEach((tile, index) => {
      const button = document.createElement('button');
      button.className = 'tile';
      button.type = 'button';
      const hot = game.market.hotLetter === tile.letter;
      if (hot) button.classList.add('hot');
      if (tile.used || game.picked.includes(index)) button.classList.add('used');
      const trend = trendOf(tile.letter);
      button.innerHTML =
        (hot ? '<span class="hot-badge">★ HOT ×2</span>' : '') +
        `<span class="letter">${tile.letter}</span>` +
        `<span class="price">$${priceOf(game.market, tile.letter)}</span>` +
        `<span class="trend ${trend.cls}">${trend.arrow}</span>`;
      button.setAttribute('aria-label', `Letter ${tile.letter}, price $${priceOf(game.market, tile.letter)}`);
      button.addEventListener('click', () => {
        if (pickTile(game, index)) {
          sounds.pick();
          render();
        }
      });
      rackEl.appendChild(button);
    });

    $('btn-submit').disabled = game.picked.length === 0;
    $('btn-clear').disabled = game.picked.length === 0;

    // Word history, newest first.
    const history = $('history');
    history.innerHTML = '';
    for (const entry of game.history.slice(0, 8)) {
      const row = document.createElement('div');
      row.className = 'history-row';
      row.innerHTML = `<span class="word">${entry.word}</span><span class="pts">+$${entry.points}</span>`;
      history.appendChild(row);
    }

    if (game.phase === 'end') renderEnd();
    $('status').textContent = game.phase === 'play'
      ? `Score ${game.score} of ${TARGET_SCORE}. ${game.secondsLeft} seconds left.`
      : '';
  }

  /** Fill the end screen from the finished round. */
  function renderEnd() {
    $('end-title').textContent = game.won ? 'You beat the market! 🎉' : 'The market beat you.';
    $('end-line').textContent = endLine(game);
    $('end-score').textContent = `${game.score} / ${TARGET_SCORE}`;
    $('end-words').textContent = String(game.wordsPlayed);
    $('end-best').textContent = game.bestWord ? game.bestWord.word : '—';
    $('end-bestprice').textContent = game.bestWord ? `$${game.bestWord.points}` : '—';
    const endHistory = $('end-history');
    endHistory.innerHTML = '';
    for (const entry of game.history) {
      const row = document.createElement('div');
      row.className = 'history-row';
      row.innerHTML = `<span class="word">${entry.word}</span><span class="pts">+$${entry.points}</span>`;
      endHistory.appendChild(row);
    }
  }

  /** One tick of the clock, from the one-second timer. */
  function tick() {
    const wasHot = game.market.hotLetter;
    tickSecond(game);
    if (game.market.hotLetter && game.market.hotLetter !== wasHot) sounds.hot();
    if (game.over) {
      clearInterval(timerId);
      timerId = null;
      if (game.won) sounds.win(); else sounds.lose();
    }
    render();
  }

  /** Start a fresh round from the title or end screen. */
  function playAgain() {
    const fresh = newGame();
    Object.assign(game, fresh);
    startRound(game);
    render();
    timerId = setInterval(tick, 1000);
  }

  // Buttons.
  $('btn-play').addEventListener('click', playAgain);
  $('btn-howto').addEventListener('click', () => { game.phase = 'howto'; render(); });
  $('btn-howto-play').addEventListener('click', playAgain);
  $('btn-howto-back').addEventListener('click', () => { game.phase = 'title'; render(); });
  $('btn-again').addEventListener('click', playAgain);
  $('btn-end-title').addEventListener('click', () => {
    const fresh = newGame();
    Object.assign(game, fresh);
    render();
  });
  $('btn-submit').addEventListener('click', () => {
    const result = submitWord(game);
    if (result === 'scored') sounds.score(); else sounds.bad();
    if (result !== 'scored') {
      const tray = $('tray');
      tray.classList.remove('shake');
      void tray.offsetWidth;
      tray.classList.add('shake');
    }
    render();
  });
  $('btn-clear').addEventListener('click', () => { clearPicked(game); sounds.unpick(); render(); });
  $('btn-shuffle').addEventListener('click', () => { shuffle(game); sounds.pick(); render(); });
  $('btn-quit').addEventListener('click', () => {
    if (timerId) { clearInterval(timerId); timerId = null; }
    const fresh = newGame();
    Object.assign(game, fresh);
    render();
  });

  // Keyboard: letters pick tiles, Enter submits, Backspace takes back, Esc clears.
  document.addEventListener('keydown', (event) => {
    if (game.phase !== 'play') {
      if (event.key === 'Enter' && game.phase === 'title') playAgain();
      return;
    }
    const key = event.key.toUpperCase();
    if (key === 'ENTER') {
      const result = submitWord(game);
      if (result === 'scored') sounds.score(); else sounds.bad();
      render();
    } else if (key === 'BACKSPACE') {
      unpickLast(game);
      sounds.unpick();
      render();
    } else if (key === 'ESCAPE') {
      clearPicked(game);
      render();
    } else if (/^[A-Z]$/.test(key)) {
      const index = game.rack.findIndex((tile, i) => tile.letter === key && !tile.used && !game.picked.includes(i));
      if (index !== -1 && pickTile(game, index)) {
        sounds.pick();
        render();
      }
    }
  });

  return { render, playAgain, showScreen };
}
