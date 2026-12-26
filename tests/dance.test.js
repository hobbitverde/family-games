import test from 'node:test';
import assert from 'node:assert/strict';
import { createDance, beatMs, nextLevel, MOVES } from '../src/games/dance/logic.js';
import { createSteps } from '../src/games/dance/gesture.js';

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const until = (g, state, max = 60000) => { for (let t = 0; t < max && g.state !== state; t += 16) g.update(16); assert.equal(g.state, state); };
const wrongFor = (g) => MOVES.find((m) => m !== g.dance[g.step] && m !== 'tap');
const doDance = (g) => { until(g, 'turn'); for (const m of [...g.dance]) assert.equal(g.act(m), 'right'); };

test('dances start with 2 moves (D 3) and grow by one, keeping the start', () => {
  for (const [player, n] of [['AJ', 2], ['L', 2], ['D', 3]]) {
    const g = createDance({ player, rng: seeded(5) }); assert.equal(g.dance.length, n);
    for (let i = 1; i < 6; i++) { const was = [...g.dance]; doDance(g); assert.equal(g.state, 'good'); until(g, 'show'); assert.deepEqual(g.dance.slice(0, -1), was); assert.equal(g.step, 0); }
  }
});

test('new dance every game; no move three times in a row; L never gets a tap', () => {
  const seen = new Set();
  for (let s = 1; s < 40; s++) for (const player of ['AJ', 'L']) {
    const g = createDance({ player, rng: seeded(s * 97) }); for (let i = 0; i < 12; i++) { doDance(g); until(g, 'show'); }
    g.dance.forEach((m, i) => assert.ok(!(i > 1 && m === g.dance[i - 1] && m === g.dance[i - 2])));
    if (player === 'L') assert.ok(!g.dance.includes('tap')); seen.add(player + g.dance.join());
  }
  assert.ok(seen.size > 70);
});

test('the dance is shown move by move, with a gap between two the same', () => {
  const g = createDance({ player: 'AJ' }); g.start(['up', 'up']); const log = [];
  while (g.state === 'show') { g.update(16); if (log.at(-1) !== g.shown) log.push(g.shown); }
  assert.deepEqual(log, [-1, 0, -1, 1, -1]); assert.deepEqual(g.events.map((e) => e.type + e.move), ['moveup', 'moveup']);
});

test('touches during the show do nothing; the turn waits for ever; fast moves all count', () => {
  const g = createDance({ player: 'AJ' }); g.start(['up', 'left', 'tap', 'down', 'right']);
  assert.equal(g.act('up'), null); assert.equal(g.act('down'), null); assert.equal(g.wobbles, 0);
  until(g, 'turn'); assert.equal(g.step, 0); for (let i = 0; i < 6000; i++) g.update(50); assert.equal(g.state, 'turn'); assert.equal(g.wobbles, 0);
  for (const m of g.dance.slice()) g.act(m); assert.equal(g.longest, 5); assert.equal(g.act('up'), null);
});

test('a tap by L is no mistake', () => { const g = createDance({ player: 'L' }); until(g, 'turn'); assert.equal(g.act('tap'), null); assert.equal(g.wobbles, 0); assert.equal(g.step, 0); });

test('a wrong move shows the same dance again; the third ends it', () => {
  const g = createDance({ player: 'AJ', rng: seeded(3) }), was = [...g.dance];
  for (let i = 1; i <= 3; i++) {
    until(g, 'turn'); g.act(g.dance[0]); assert.equal(g.act(wrongFor(g)), 'wrong'); assert.equal(g.wobbles, i); assert.deepEqual(g.dance, was);
    if (i < 3) until(g, 'show');
  }
  assert.equal(g.over, true); assert.equal(g.state, 'over'); assert.equal(g.act('up'), null); assert.equal(g.score, 5, 'the first move paid once');
});

test('5 a move and 10 a dance; seeing it again is free and never pays twice', () => {
  const g = createDance({ player: 'AJ', rng: seeded(8) }); until(g, 'turn'); g.act(g.dance[0]); assert.equal(g.score, 5);
  g.reshow(); assert.equal(g.state, 'show'); assert.equal(g.wobbles, 0); assert.equal(g.step, 0);
  doDance(g); assert.equal(g.score, 20); assert.deepEqual([g.stats().longest, g.stats().moves], [2, 2]);
  g.reshow(); assert.equal(g.state, 'good', 'only a dance on screen is shown again');
  until(g, 'show'); doDance(g); assert.equal(g.score, 45);
});

test('the show gets faster to a limit; L slowest, D quickest; higher level, faster', () => {
  for (const p of ['D', 'AJ', 'L']) { for (let r = 1; r < 40; r++) { assert.ok(beatMs(p, 1, r + 1) <= beatMs(p, 1, r)); assert.ok(beatMs(p, 5, r) >= 380); } assert.ok(beatMs(p, 1, 3) < beatMs(p, 1, 1)); assert.ok(beatMs(p, 4, 1) < beatMs(p, 1, 1)); }
  for (const r of [1, 5, 30]) { assert.ok(beatMs('L', 1, r) > beatMs('AJ', 1, r)); assert.ok(beatMs('AJ', 1, r) > beatMs('D', 1, r)); }
});

test('levels go up after a long dance, down after a short one, 1 to 5', () => {
  assert.equal(nextLevel(2, { longest: 8 }), 3); assert.equal(nextLevel(2, { longest: 5 }), 2); assert.equal(nextLevel(2, { longest: 2 }), 1);
  assert.equal(nextLevel(5, { longest: 20 }), 5); assert.equal(nextLevel(1, { longest: 0 }), 1);
});

test('finger: read as soon as it is clear, once per touch', () => {
  const got = [], s = createSteps((m) => got.push(m));
  for (const [dx, dy, want] of [[14, 2, 'right'], [-14, 3, 'left'], [1, -14, 'up'], [-2, 14, 'down']]) {
    got.length = 0; s.down(); s.move({ dx: dx / 2, dy: dy / 2 }); assert.deepEqual(got, []); s.move({ dx, dy }); assert.deepEqual(got, [want]);
    s.move({ dx: -60, dy: 70 }); s.swipe({ dx: -60, dy: 70 }); s.tap(); assert.deepEqual(got, [want]);
  }
  got.length = 0; s.down(); s.swipe({ dx: 0, dy: -50 }); assert.deepEqual(got, ['up'], 'too fast to see it move');
  got.length = 0; s.down(); s.move({ dx: 2, dy: 3 }); s.tap(); assert.deepEqual(got, ['tap'], 'a thumb wobbles a little');
});

test('finger: a tiny swipe or a diagonal is nothing, but may still become clear', () => {
  const got = [], s = createSteps((m) => got.push(m));
  s.down(); s.move({ dx: 9, dy: 1 }); s.tap(); assert.deepEqual(got, []);
  s.down(); s.move({ dx: 20, dy: -19 }); s.swipe({ dx: 30, dy: -29 }); assert.deepEqual(got, []);
  s.down(); s.move({ dx: 11, dy: -11 }); s.move({ dx: 14, dy: -40 }); assert.deepEqual(got, ['up']);
});

// --- the scene ---
import { installFakeDocument, fakeCtx, paintCtx } from './fakeCanvas.js';
import { createScene, dotX } from '../src/games/dance/scene.js';
import { PAUSE_BTN, RESUME_BTN, RESUME_MS } from '../src/scenes/pause.js';
import { T } from '../src/data/text.js';
import { textWidth } from '../src/engine/font.js';

const D = { up: [0, -30], down: [0, 30], left: [-30, 0], right: [30, 0] };
function open(player = 'AJ') {
  installFakeDocument(); const log = { played: [], done: [] };
  const app = { sound: { play: (n) => log.played.push(n), suspend() {}, resume() {} }, finish: (...a) => log.done.push(a), goTo() {}, progress: { level: () => 1, outfit: () => null, unlockedOutfits: () => [] } };
  const s = createScene(app, 'dance'); s.enter({ player });
  const run = (ms, end = () => false) => { for (let t = 0; t < ms && !end(); t += 16) { s.update(16); s.draw(fakeCtx()); } };
  const finger = (m) => { s.onDown({ x: 70, y: 150 }); if (D[m]) { const [dx, dy] = D[m]; s.onMove({ dx, dy }); s.onSwipe({ dx, dy }); } else s.onTap({ x: 70, y: 150 }); };
  return { s, log, run, finger };
}

test('scene: a dance swiped with no time between moves counts in full, for every kid', () => {
  for (const player of ['D', 'AJ', 'L']) {
    const { s, log, run, finger } = open(player), g = s.game; g.start(['up', 'left', 'right', 'down', player === 'L' ? 'up' : 'tap']);
    run(20000, () => g.state === 'turn'); assert.equal(log.played.filter((n) => n.startsWith('paso_')).length, 5);
    for (const m of [...g.dance]) finger(m); assert.equal(g.longest, 5); assert.equal(g.score, 35); run(4000, () => g.state === 'turn');
  }
});

test('scene: pausing in the middle of a turn shows the whole dance again, free', () => {
  const { s, run, finger } = open(), g = s.game; g.start(['up', 'left']); run(9000, () => g.state === 'turn'); finger('up'); assert.equal(g.step, 1);
  const press = (r) => { const p = { x: r.x + 5, y: r.y + 5 }; s.onDown(p); s.onTap(p); };
  press(PAUSE_BTN); run(3000); press(RESUME_BTN); run(RESUME_MS + 64); assert.equal(g.state, 'show'); assert.equal(g.step, 0); assert.equal(g.wobbles, 0);
  run(9000, () => g.state === 'turn'); finger('up'); finger('left'); assert.equal(g.score, 20);
});

test('scene: three wobbles finish once, with the score', () => {
  const { s, log, run, finger } = open(), g = s.game; g.start(['up', 'up']);
  for (let i = 0; i < 3; i++) { run(9000, () => g.state === 'turn'); finger('down'); } run(6000);
  assert.equal(log.done.length, 1); assert.deepEqual(log.done[0].slice(0, 3), ['dance', 'AJ', 0]);
});

test('dots fit on the screen for any dance, without overlapping', () => {
  for (let n = 1; n <= 40; n++) { assert.ok(dotX(0, n) - 4 >= 0 && dotX(n - 1, n) + 4 <= 144, String(n)); if (n > 1) assert.ok(dotX(1, n) - dotX(0, n) >= (n > 22 ? 3 : n > 14 ? 5 : 7), String(n)); }
});

test('dance text fits', () => { for (const k of ['danHint', 'danTap', 'regHit', 't_dance', 'gameOver']) assert.ok(textWidth(T[k]) <= 140, k); assert.ok(textWidth(T.t_dance) <= 112); });

test('a locked or sideways phone in the middle of a turn: the dance is shown again, free, also in the tutorial', async () => {
  const { createSceneManager } = await import('../src/engine/scenes.js'), { createTutorial } = await import('../src/scenes/tutorial.js');
  for (const [off, on] of [['setHidden', [true, false]], ['setPortrait', [false, true]]]) {
    const { s, run, finger } = open(), g = s.game, m = createSceneManager({ now: () => 0 }); s.enter = () => {}; m.go(s);
    g.start(['up', 'left']); run(9000, () => g.state === 'turn'); finger('up'); m[off](on[0]); m[off](on[1]); run(32);
    assert.equal(g.state, 'show', off); assert.equal(g.step, 0); assert.equal(g.wobbles, 0);
  }
  let told = 0; const t = createTutorial({ sound: { play() {} }, progress: { markTutorial() {} } });
  t.enter({ gameId: 'dance', player: 'AJ', steps: [{ setup() {} }], mod: { createScene: () => ({ enter() {}, onResume() { told++; }, game: {} }) } }); t.onResume(); assert.equal(told, 1);
});

test('pausing while the dance is shown starts the dots again', () => {
  const { s, run } = open(), g = s.game, lit = () => { const c = paintCtx(); s.draw(c); return c.rects.filter((r) => r.y > 228 && r.y < 240 && r.w === r.h && r.color === '#6ab8f8').length; };
  g.start(['up', 'left', 'up', 'left']); run(9000, () => g.shown === 2); assert.equal(lit(), 3); s.onResume(); run(16); assert.equal(lit(), 0); run(9000, () => g.shown === 0); assert.equal(lit(), 1);
});

test('tutorial help never freezes a move the kid just made', async () => {
  const { createTutorial } = await import('../src/scenes/tutorial.js'), mod = await import('../src/games/dance/scene.js'), { STEPS } = await import('../src/games/dance/lesson.js');
  installFakeDocument(); const s = createTutorial({ sound: { play() {} }, progress: { markTutorial() {}, outfit: () => null, unlockedOutfits: () => [] }, startGame() {} });
  s.enter({ gameId: 'dance', player: 'AJ', steps: [STEPS[1]], mod }); const run = (ms, end = () => false) => { for (let t = 0; t < ms && !end(); t += 16) s.update(16); };
  run(20000, () => s.phase === 'try'); run(20000, () => s.game.state === 'turn'); run(9000); assert.ok(s.helping);
  s.onDown({ x: 72, y: 150 }); s.onMove({ x: 0, y: 0, dx: 30, dy: 0 }); s.onSwipe({ dx: 30, dy: 0 }); run(8500, () => s.helping); run(100); const at = s.game.t; run(500); assert.ok(s.game.t > at);
});
