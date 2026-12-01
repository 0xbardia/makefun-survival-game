// Emberwood — the entry point: the canvas, the game loop, the screens, and
// the ?shot= scenes. One job: wire input, engine, renderer and HUD together
// and keep the frame moving. The game itself lives in the other modules.
import { STEP, createGame, stepGame } from './engine.js';
import { createInput } from './input.js';
import { createCamera, drawWorld, followCamera } from './render.js';
import { drawGameOver, drawHUD, drawTitle } from './hud.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = params.get('seed') || 'emberwood';

const game = createGame(seedParam);
const input = createInput();
input.attach(canvas);
const camera = createCamera({ width: window.innerWidth, height: window.innerHeight });

let screen = 'title';
let shotStaged = false;

function resize() {
  const dpr = Math.min(1, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  camera.width = window.innerWidth;
  camera.height = window.innerHeight;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function startGame() {
  game.audio.unlock();
  game.audio.startFireBed();
  if (game.screen === 'title') {
    game.screen = 'play';
    screen = 'play';
    setStatus('Emberwood: gather by day, survive the night.');
  }
}

canvas.addEventListener('mousedown', () => {
  if (game.screen === 'title') startGame();
});
window.addEventListener('keydown', (event) => {
  if (game.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) startGame();
  if (game.screen === 'over' && (event.key === 'r' || event.key === 'R')) {
    game.screen = 'title';
    screen = 'title';
    // A fresh wood for the next try.
    const fresh = createGame(`emberwood-${Date.now() % 100000}`);
    for (const key of Object.keys(fresh)) game[key] = fresh[key];
    game.screen = 'title';
  }
});

let accumulator = 0;
let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  if (shotName && !shotStaged) {
    // A screenshot scene: stage the deterministic state once, then hold it.
    const staged = stageShot(shotName, game, camera);
    screen = staged.screen;
    game.screen = staged.screen === 'title' ? 'title' : 'play';
    shotStaged = true;
    window.__emberwoodShot = { name: shotName, screen, day: game.day, time: game.time };
  }

  if (game.screen === 'play' && !shotName) {
    accumulator += dt;
    while (accumulator >= STEP) {
      stepGame(game, input, STEP);
      accumulator -= STEP;
      if (game.screen !== 'play') break;
    }
    input.endTick();
  }

  followCamera(camera, game);
  const view = { width: window.innerWidth, height: window.innerHeight };
  ctx.clearRect(0, 0, view.width, view.height);
  drawWorld(ctx, game, camera, view);
  if (game.screen === 'title') drawTitle(ctx, game, view);
  else if (game.screen === 'over') drawGameOver(ctx, game, view);
  else drawHUD(ctx, game, view);

  requestAnimationFrame(frame);
}

// Test and automation hook: the live state, read-only from outside.
window.__emberwood = {
  game,
  input,
  start: startGame,
  status: () => ({
    screen: game.screen,
    day: game.day,
    time: game.time,
    hp: game.player.hp,
    hunger: game.player.hunger,
    warmth: game.player.warmth,
    inv: { ...game.inv },
    structures: game.structures.map((s) => ({ kind: s.kind, lit: s.lit, fuel: Math.round(s.fuel) })),
    wolves: game.wolves.length,
    gathered: game.stats.gathered,
    crafted: game.stats.crafted,
    wolvesSlain: game.stats.wolvesSlain,
    player: { x: Math.round(game.player.x), y: Math.round(game.player.y) },
  }),
};

requestAnimationFrame(frame);
