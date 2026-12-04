// Letter Market boot: a normal game, or a staged screenshot scene.
// ?seed=N fixes the deal. ?shot=title|howto|play|end stages that scene instead
// of running the loop, paints it twice and sets window.__shotReady.
import { newGame } from './engine.js';
import { createUi } from './ui.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) ? seedParam : Date.now();
const shot = params.get('shot');

const game = shot ? stageShot(shot, seed) : newGame(seed);
const ui = createUi(game);

if (shot) {
  ui.render();
  requestAnimationFrame(() => {
    ui.render();
    window.__shotReady = true;
  });
} else {
  ui.render();
}
