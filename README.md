# word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/hanxianqing/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/hanxianqing/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Letter Market — the word game where letters are stocks. Build words from a 7-letter rack in 90 seconds and score 120 to beat the market. Every letter you play gets sold, so its price crashes; every letter you leave alone gets scarcer, so its price climbs; and every 20 seconds one letter goes HOT and pays double. Buy low, spell high.

## Run it

```sh
Serve game/ with any static server and open game/index.html in desktop Chrome. No build step, no network requests.
```

## How to play

- **Build a word**: click letter tiles (or type A–Z) to spell a word of 3+ letters, then Enter or Submit.
- **Letters are stocks**: each tile shows its price; a word scores the sum of its letters' prices.
- **Playing a letter sells it**: its price crashes after you use it — the same word pays less the second time.
- **Waiting pays**: letters you don't use climb $1 after every word you play.
- **Hot letter**: every 20 seconds one letter goes ★ HOT and pays double for 10 seconds.
- **Beat the market**: score 120 points in 90 seconds. The rack always holds at least one real word.
- **Controls**: click / A–Z pick letters, Enter submits, Backspace takes a letter back, Esc clears the word.

## Layout

- `game/index.html` — page shell: title, how-to-play, game and end screens
- `game/styles.css` — the trading-floor look
- `game/src/main.js` — bootstrap and screenshot staging (`?shot=title|howto|play|end`)
- `game/src/engine.js` — the round: timer, scoring, win/lose
- `game/src/market.js` — letter prices, crashes, climbs and the hot letter
- `game/src/rack.js` — dealing and refilling a rack that always holds a word
- `game/src/words.js` — the dictionary
- `game/src/ui.js` — rendering and mouse/keyboard play
- `game/src/sound.js` — synthesized sound effects (WebAudio, no files)
- `game/src/shots.js` — screenshot scenes played through the real rules
- `game/src/random.js` — seeded random generator
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
