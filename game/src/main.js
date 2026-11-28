// Boot: make the game on the page's canvas, stage a screenshot scene when the
// URL asks for one, and start the render loop.

import { Game } from './game.js';
import { readShotParams, stageShot } from './shot-staging.js';

const params = readShotParams(window.location.search);
const canvas = document.getElementById('view');
const game = new Game(canvas, params.seed);

// A small hook for the maker's own play-testing scripts.
window.__flipisles = game;

if (params.shot) stageShot(game, params);

game.start();
