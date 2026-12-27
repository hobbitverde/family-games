import { W, H, fitScale, isPortrait, edgeCss, renderScale } from './engine/screen.js';
import { attachInput } from './engine/input.js';
import { createSceneManager } from './engine/scenes.js';
import { drawText, wrap } from './engine/font.js';
import { SPRITES, drawSprite } from './art/sprites.js';
import { T } from './data/text.js';
import { createSound } from './engine/sound.js';
import { createSpeech } from './engine/speech.js';
import { createScores } from './core/scores.js';
import { createProgress } from './core/progress.js';
import { isLost } from './data/lost.js';
import { createHome } from './scenes/home.js';
import { createKidMenu } from './scenes/kidMenu.js';
import { createPlayerPick } from './scenes/playerPick.js';
import { createScoreboard } from './scenes/scoreboard.js';
import { createResults } from './scenes/results.js';
import { createStickerBook } from './scenes/stickers.js';
import { createBalletPick } from './scenes/balletPick.js';
import { createStart } from './scenes/start.js';
import { strip } from './scenes/ui.js';
import { GAMES } from './games/index.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let scale = 1, k = 1;

function resize() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const portrait = isPortrait(vw, vh);
  scenes.setPortrait(portrait);
  syncPause();
  scale = fitScale(vw, vh);
  k = renderScale(scale, window.devicePixelRatio || 1);
  if (canvas.width !== W * k) { canvas.width = W * k; canvas.height = H * k; }
  canvas.style.width = Math.round(W * scale) + 'px';
  canvas.style.height = Math.round(H * scale) + 'px';
  canvas.style.left = Math.round((vw - W * scale) / 2) + 'px';
  canvas.style.top = Math.round((vh - H * scale) / 2) + 'px';
}

export const scenes = createSceneManager();
function safeStorage() { try { return window.localStorage; } catch { return null; } }
export const sound = createSound({ AudioContextCtor: window.AudioContext || window.webkitAudioContext, storage: safeStorage() });
export const scores = createScores(safeStorage());
export const progress = createProgress(safeStorage());
export const speech = createSpeech(window, () => sound.muted);
export const app = { scenes, sound, scores, progress, speech, onFirstTouch: [() => sound.unlock(), () => speech.unlock()] };

function drawRotate() {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const p = SPRITES.phone_rotate;
  ctx.save(); ctx.translate(W / 2 - p.w * 2, 50); ctx.scale(4, 4); drawSprite(ctx, p, 0, 0); ctx.restore();
  wrap(T.rotate, 20).forEach((l, i) => drawText(ctx, l, W / 2, 130 + i * 10, '#fff', { align: 'center' }));
}
let wasPaused = false;
function syncPause() {
  if (scenes.paused === wasPaused) return;
  wasPaused = scenes.paused;
  if (wasPaused) sound.suspend('hidden'); else sound.resume('hidden');
}

// Slow or no network: never leave a tap without an answer.
function drawLoading(t) {
  const l = app.loading; if (!l) return;
  const ms = t - l.since;
  if (l.failed) { if (ms < 3000) strip(ctx, T.noNet, 124, '#ff8a8a'); else app.loading = null; }
  else if (ms > 250) strip(ctx, T.loading, 124, '#f8d84a');
}
// Fetches every game in the background, one by one, so picking a kid opens it at once.
async function preload() {
  for (const g of GAMES) { try { await g.load(); await g.lesson(); } catch { return; } }
}

let edge = '';
function paintEdges() {
  const css = edgeCss(scenes.scene && scenes.scene.edges, window.innerWidth, window.innerHeight);
  if (css !== edge) document.body.style.background = edge = css;
}

let last = performance.now();
function frame(t) {
  const dt = Math.min(50, t - last); last = t;
  scenes.update(dt);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.imageSmoothingEnabled = false;
  if (!isPortrait(window.innerWidth, window.innerHeight)) drawRotate();
  else { scenes.draw(ctx); drawLoading(t); }
  paintEdges();
  requestAnimationFrame(frame);
}

export async function boot(firstScene) {
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);
  document.addEventListener('visibilitychange', () => { scenes.setHidden(document.hidden); syncPause(); });
  // iPhone only starts audio from a real gesture end; listen everywhere, not just the canvas.
  for (const ev of ['pointerdown', 'pointerup', 'touchend']) document.addEventListener(ev, () => sound.unlock(), { capture: true, passive: true });
  document.addEventListener('touchend', () => speech.unlock('up'), { capture: true, passive: true }); // a word may later be said without a tap
  attachInput(canvas, () => scale, (e) => scenes.input(e), () => app.onFirstTouch.forEach((f) => f()), document);
  document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false }); // no pull-to-refresh
  resize();
  scenes.go(firstScene);
  requestAnimationFrame(frame);
}

const named = {};
app.goTo = (name, params) => { document.body.dataset.scene = name; scenes.go(named[name], params); };
app.startGame = createStart(app, (name, scene, params) => { document.body.dataset.scene = name; scenes.go(scene, params); });
app.finish = (gameId, player, score, stats = {}) => {
  const { newStickers, dailyDone } = progress.record(gameId, player, stats);
  app.goTo('results', { gameId, player, score, newStickers, dailyDone, lost: isLost(gameId, stats) });
};
Object.assign(named, {
  home: createHome(app), kidMenu: createKidMenu(app), playerPick: createPlayerPick(app),
  scoreboard: createScoreboard(app), results: createResults(app), stickers: createStickerBook(app), balletPick: createBalletPick(app),
});
boot(named.home);
setTimeout(preload, 500);
