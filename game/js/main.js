// main.js — entry point: wire input, the game loop and the debug scene hook.
// One job: boot the game and run it at 60 fps.

import { makeGame, stepGame, pressStart } from './game.js';
import { renderGame, isTitleReady, isSplashReady } from './render.js';
import { makeInput, attachInput, readControls, endFrame, sceneFromUrl, P1_KEYS, P2_KEYS } from './input.js';
import { FIGHT } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = 1280 * dpr;
  canvas.height = 720 * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const game = makeGame();
const input = makeInput();

// Deterministic scenes for screenshots and testing: ?scene=title (default),
// ?scene=fight (a match already in progress), ?scene=ko (the winner screen).
const scene = sceneFromUrl();
if (scene === 'fight') {
  pressStart(game);
  game.phase = 'fight';
  game.phaseT = 0;
  game.fightBannerT = 0;
  // stage the fighters close together, mid-fight, with health already traded
  game.p1.x = 560;
  game.p2.x = 700;
  game.p1.hp = 78;
  game.p2.hp = 64;
  game.p1.ember = 55;
  game.p2.ember = 82;
  game.timer = 42;
  // a hit is landing right now: Bara's Anvil Hook connects, spark frozen mid-burst
  game.p1.state = 'attack';
  game.p1.stateT = 0;
  game.p1.move = game.p1.def.moves.heavy;
  game.p1.moveT = game.p1.move.startup + 1;
  game.p1.moveHitLanded = false;
  game.p2.state = 'hitstun';
  game.p2.stateT = 0;
  game.p2.flashT = 0; // keep Kirana's colours visible; the spark sells the hit
  game.p2._hitstun = 40;
  game.sparks.push({ x: 680, y: 452, t: 4, max: 16, kind: 'hit', angle: 0.7 });
  game.hitStop = 999999; // freeze the frame so the screenshot catches the hit
} else if (scene === 'ko') {
  pressStart(game);
  game.p1.roundsWon = 2;
  game.p2.roundsWon = 1;
  game.p2.hp = 0;
  game.p2.state = 'ko';
  game.p1.state = 'win';
  game.winner = game.p1;
  game.round = 3;
  game.phase = 'matchEnd';
} else if (scene === 'splash') {
  // A signature move mid-cinematic: Bara's Forge Slam has just landed and
  // the splash holds the frame, so the screenshot catches the art.
  pressStart(game);
  game.phase = 'fight';
  game.phaseT = 0;
  game.fightBannerT = 0;
  game.p1.x = 560;
  game.p2.x = 700;
  game.p1.hp = 78;
  game.p2.hp = 64 - 24; // the slam already landed
  game.p1.ember = 0;    // spent on the special
  game.p2.ember = 82;
  game.p1.roundsWon = 1;
  game.p2.roundsWon = 0;
  game.round = 2;
  game.timer = 42;
  game.p1.state = 'attack';
  game.p1.stateT = 0;
  game.p1.move = game.p1.def.moves.special;
  game.p1.moveT = game.p1.move.startup + 2;
  game.p1.moveHitLanded = true;
  game.p2.state = 'hitstun';
  game.p2.stateT = 0;
  game.p2.flashT = 0;
  game.p2._hitstun = 40;
  game.splash = { key: 'bara-forge-slam', name: 'Forge Slam', fighter: 'BARA', overdrive: false, t: 0, max: 999999 };
  game.sparks.push({ x: 680, y: 452, t: 4, max: 16, kind: 'special', angle: 0.7 });
  game.hitStop = 999999; // freeze the frame so the screenshot catches the splash
}

attachInput(input, () => {
  pressStart(game);
});

let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  acc += dt;
  // fixed 60 fps steps so the fight plays the same on every machine
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60;
    const controls = {
      p1: readControls(input, P1_KEYS),
      p2: readControls(input, P2_KEYS),
    };
    // R restarts from the winner screen; P pauses
    if (input.pressed.has('KeyR') && game.phase === 'matchEnd') pressStart(game);
    if (input.pressed.has('KeyP') && (game.phase === 'fight' || game.phase === 'paused')) {
      game.phase = game.phase === 'paused' ? 'fight' : 'paused';
    }
    if (scene !== 'fight' && scene !== 'ko') stepGame(game, controls);
    endFrame(input);
  }
  renderGame(ctx, game);
  requestAnimationFrame(frame);
}

// A tiny read-only handle for the play-test harness (Playwright): the game
// state it can read, and a way to press keys, without touching the game code.
window.__emberfist = {
  game,
  pressStart: () => pressStart(game),
  titleReady: () => isTitleReady(),
  splashReady: (key) => isSplashReady(key),
  state: () => ({
    phase: game.phase,
    round: game.round,
    timer: game.timer,
    p1hp: game.p1.hp,
    p2hp: game.p2.hp,
    p1ember: game.p1.ember,
    p2ember: game.p2.ember,
    p1rounds: game.p1.roundsWon,
    p2rounds: game.p2.roundsWon,
    events: game.events.slice(-8),
  }),
};

requestAnimationFrame(frame);
