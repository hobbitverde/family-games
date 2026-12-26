import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDocument, fakeCtx, paintCtx } from './fakeCanvas.js';
import { GAMES as ALL } from '../src/games/index.js';
import { SONGS } from '../src/data/songs.js';
import { totalsDelta, STICKERS } from '../src/data/stickers.js';
import { createSound } from '../src/engine/sound.js';
import { PAUSE_BTN, RESUME_BTN, END_BTN, RESUME_MS } from '../src/scenes/pause.js';

const GAMES = ALL.filter((g) => !g.studio); // Mi Taller has no clock and no points, so nothing to pause
const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const clock = (g) => JSON.stringify([g.t, g.dist, g.h, g.timeLeft]);
const setScore = (g, v) => Object.defineProperty(g, 'score', { value: v, writable: true, configurable: true });
async function open(id, { level = 3, practice = false } = {}) {
  installFakeDocument();
  const log = { done: [], went: [], held: new Set() }, e = GAMES.find((x) => x.id === id);
  const app = { practice, speech: { say() {}, can: () => false }, scores: { best: () => null },
    sound: { play() {}, crowd() {}, playTune() {}, stopTune() {}, suspend: (w) => log.held.add(w), resume: (w) => log.held.delete(w) },
    finish: (...a) => log.done.push(a), goTo: (...a) => log.went.push(a),
    progress: { level: () => level, totals: () => ({}), outfit: () => null, unlockedOutfits: () => [] } };
  const s = (await e.load()).createScene(app, id); s.enter({ player: e.kid, song: SONGS[0] });
  const run = (ms) => { for (let t = 0; t < ms; t += 16) s.update(16); };
  const press = (r) => { const p = mid(r); if (s.onDown) s.onDown(p); if (s.onUp) s.onUp(p); if (s.onTap) s.onTap(p); };
  // something that keeps every clock moving
  if (id === 'penalty') s.onSwipe({ x: 72, y: 200, dx: -30, dy: -90, path: [] });
  if (id === 'dominadas') { s.onDown({ x: s.game.x, y: 214 }); }
  run(100);
  return { s, log, run, press, kid: e.kid };
}

test('every game: pause stops the clock and the sound, Seguir counts down, and it goes on', async () => {
  for (const { id } of GAMES) {
    const { s, log, run, press } = await open(id); press(PAUSE_BTN);
    const at = clock(s.game); assert.ok(log.held.has('pause'), id);
    run(5000); s.draw(fakeCtx()); assert.equal(clock(s.game), at, id);
    press(RESUME_BTN); run(RESUME_MS - 100); s.draw(fakeCtx()); assert.equal(clock(s.game), at, id); assert.ok(log.held.has('pause'));
    run(300); assert.notEqual(clock(s.game), at, id); assert.equal(log.held.size, 0, id); assert.deepEqual(log.done, []);
  }
});

test('every game: Terminar keeps the points once and never lowers the level', async () => {
  for (const { id } of GAMES) {
    const { s, log, press, run } = await open(id); setScore(s.game, 7);
    press(PAUSE_BTN); press(END_BTN); press(END_BTN); run(4000); s.exit && s.exit();
    assert.equal(log.done.length, 1, id); const [gid, , score, stats] = log.done[0];
    assert.equal(gid, id); assert.equal(score, 7); assert.equal(stats.stopped, true); assert.equal(log.held.size, 0, id);
    if (id === 'ballet') { assert.equal(stats.finished, false); assert.ok(stats.level === undefined); } else if (['merge', 'apachurra'].includes(id)) assert.ok(stats.level === undefined, 'no levels'); else assert.ok(stats.level >= 3, id);
  }
});

test('every game: Terminar with no points goes to the menu of that kid', async () => {
  for (const { id, kid } of GAMES) {
    const { s, log, press } = await open(id); setScore(s.game, 0); press(PAUSE_BTN); press(END_BTN);
    assert.deepEqual(log.done, [], id); assert.deepEqual(log.went, [['kidMenu', { kid }]]); assert.equal(log.held.size, 0);
  }
});

test('no pause while practising, or once the game is over', async () => {
  for (const { id } of GAMES) {
    const a = await open(id, { practice: true }); a.press(PAUSE_BTN); assert.equal(a.log.held.size, 0, id);
    const b = await open(id); b.s.game.over = true; b.s.game.state = 'over'; b.press(PAUSE_BTN); assert.equal(b.log.held.size, 0, id);
  }
});

test('leaving a paused game lets the sound go', async () => {
  for (const { id } of GAMES) { const { s, log, press } = await open(id); press(PAUSE_BTN); s.exit(); assert.equal(log.held.size, 0, id); }
});

test('homework hides the question while paused and while counting down', async () => {
  for (const id of ['mathSprint', 'ajHomework', 'counting']) {
    const { s, press } = await open(id); press(PAUSE_BTN);
    for (const next of [() => {}, () => press(RESUME_BTN)]) {
      next(); const c = fakeCtx(); s.draw(c);
      assert.ok(c.calls.some(([n, x, y, w, h]) => n === 'fillRect' && x === 0 && y === 13 && w === 144 && h === 243), id);
    }
  }
});

test('a press on the button is never a move: beam hold, dominadas, penaltis', async () => {
  const b = await open('beam'), g = b.s.game; g.routine[0] = { name: 'Arabesque', input: 'hold', target: 1100 };
  b.press(PAUSE_BTN); assert.equal(g.wobbles, 0); assert.equal(g.phase, 'sweep');
  const d = await open('dominadas'); Object.assign(d.s.game, { state: 'play', x: 13, h: 200, vy: 10 }); const n = d.s.game.touches;
  d.s.game.press = () => assert.fail('touch'); d.press(PAUSE_BTN); assert.equal(d.s.game.touches, n);
  const p = await open('penalty'); p.s.game.shoot = () => assert.fail('shot'); p.s.onDown({ x: 5, y: 5 }); p.s.onSwipe({ x: 5, y: 5, dx: 0, dy: 40, path: [] });
});

test('a game stopped early is not a play', () => {
  for (const { id } of GAMES) assert.deepEqual(Object.keys(totalsDelta(id, { stopped: true })).filter((k) => /Plays$/.test(k)), [], id);
  assert.equal(totalsDelta('beam', {}).beamPlays, 1);
});

test('sound waits for every reason to end: a locked phone never restarts a paused song', () => {
  let made; class Ctx { constructor() { made = this; this.state = 'running'; } resume() { this.state = 'running'; } suspend() { this.state = 'suspended'; } }
  const s = createSound({ AudioContextCtor: Ctx, storage: null }); s.unlock();
  s.suspend('pause'); s.suspend('hidden'); s.resume('hidden'); assert.equal(made.state, 'suspended'); s.unlock(); assert.equal(made.state, 'suspended');
  s.resume('pause'); assert.equal(made.state, 'running');
});

test('a finger that lands during 3, 2, 1 and lifts after it is not a move', async () => {
  for (const { id } of GAMES) {
    const { s, press, run } = await open(id), g = s.game; press(PAUSE_BTN); press(RESUME_BTN); run(RESUME_MS - 60);
    for (const f of ['answer', 'tap', 'input', 'act', 'press', 'trick', 'shoot', 'tapLetter', 'aim', 'drop', 'release']) if (g[f]) g[f] = () => assert.fail(`${id}: ${f}`);
    const p = { x: 30, y: 215 }; if (s.onDown) s.onDown(p); run(120);
    const m = { ...p, dx: -40, dy: 0, path: [] }; if (s.onMove) s.onMove(m); if (s.onUp) s.onUp(p); if (s.onTap) s.onTap(p); if (s.onSwipe) s.onSwipe(m);
  }
});

test('beam: a second finger on pause drops a hold without judging it, and the move starts again', async () => {
  for (const at of [700, 1000, 1500]) {
    const { s, run, press } = await open('beam'), g = s.game; g.move = 1; g.phase = 'sweep'; g.routine[1] = { name: 'Arabesque', input: 'hold', target: 1100 };
    g.t = at - 50; g.holding = true; g.holdAt = at - 50; const before = [g.wobbles, g.score];
    press(PAUSE_BTN); assert.deepEqual([g.wobbles, g.score], before, `at ${at}`); assert.equal(g.phase, 'sweep');
    press(RESUME_BTN); run(RESUME_MS + 40); assert.ok(g.t < 100, 'from the start'); assert.equal(g.holding, false); assert.deepEqual([g.wobbles, g.score], before);
  }
});

test('homework: a pause while the right answer is showing holds it there', async () => {
  for (const id of ['mathSprint', 'ajHomework', 'counting']) {
    const { s, run, press } = await open(id, { level: 1 }), g = s.game, now = () => g.question || g.round, q = now().q || now(), same = now();
    g.answer(q.choices.find((c) => c !== q.answer)); run(300); press(PAUSE_BTN); const left = g.reveal; assert.ok(left > 0 && left < 1500, id);
    run(5000); assert.equal(g.reveal, left, id); assert.equal(now(), same);
    press(RESUME_BTN); run(RESUME_MS + 1500); assert.notEqual(now(), same, id); assert.equal(g.reveal, 0);
  }
});

test('homework: the right answer is green, the tapped one red, and only a right answer is cheered', async () => {
  for (const id of ['mathSprint', 'ajHomework', 'counting']) {
    const { s } = await open(id, { level: 1 }), g = s.game, now = g.question || g.round, q = now.q || now, fills = () => { const seen = [], c = fakeCtx(); s.draw(new Proxy(c, { set(t, k, v) { if (k === 'fillStyle') seen.push(v); t[k] = v; return true; } })); return seen; };
    assert.ok(!fills().includes('#ff8a8a'), id); g.answer(q.choices.find((c) => c !== q.answer));
    const f = fills(); for (const c of ['#7be07b', '#ff8a8a', '#c8c0d0']) assert.ok(f.includes(c), `${id} ${c}`);
  }
});

// ---- taps meant for the question that just went away ----
const HOMEWORK = ['mathSprint', 'ajHomework', 'counting'];
const askedOf = (g) => { const r = g.question || g.round; return r.q || r; };
const boxOf = async (id, i) => (id === 'mathSprint' ? (await import('../src/games/mathSprint/scene.js')).BTN(i) : id === 'ajHomework' ? (await import('../src/games/ajHomework/scene.js')).CHOICE(i) : (await import('../src/games/counting/logic.js')).BUTTONS[i]);

test('a finger that lands while the answer is showing, or just after, never answers the next question', async () => {
  for (const id of HOMEWORK) for (const lateMs of [-100, 150]) {
    const { s, run } = await open(id, { level: 1 }), g = s.game, q = askedOf(g);
    const at = mid(await boxOf(id, q.choices.indexOf(q.answer)));
    g.answer(q.choices.find((c) => c !== q.answer)); run(1500 + lateMs); s.onDown(at); run(300); assert.notEqual(askedOf(g), q);
    const calls = []; for (const k of ['answer', 'tapLetter']) if (g[k]) g[k] = (...a) => { calls.push(a); };
    s.onUp && s.onUp(at); s.onTap(at); assert.deepEqual(calls, [], `${id} ${lateMs}`);
  }
});

test('the next real tap counts', async () => {
  for (const id of HOMEWORK) {
    const { s, run } = await open(id, { level: 1 }), g = s.game, q = askedOf(g); let calls = 0;
    g.answer(q.choices.find((c) => c !== q.answer)); run(1900);
    for (const k of ['answer', 'tapLetter']) if (g[k]) g[k] = () => { calls++; return false; };
    const at = g.round && g.round.kind === 'spell' ? mid((await import('../src/games/ajHomework/scene.js')).LETTER(0, g.round.pool.length)) : mid(await boxOf(id, 0));
    s.onDown(at); s.onTap(at); assert.equal(calls, 1, id);
  }
});

test('homework: while the pause covers the question, the edge below is covered too', async () => {
  for (const id of HOMEWORK) {
    const { s, press } = await open(id), before = s.edges[1]; assert.notEqual(before, '#20203a'); press(PAUSE_BTN); assert.equal(s.edges[1], '#20203a', id);
  }
});

test('letters go grey during the short wait after a wrong one', async () => {
  const { s, run } = await open('ajHomework'), g = s.game;
  g.round = { kind: 'spell', word: 'sol', lang: 'es', icon: 'i_sun', typed: '', pool: [...'lsox'].map((ch) => ({ ch, used: false })) };
  const greys = () => { const c = paintCtx(); s.draw(c); return c.rects.filter((r) => r.color === '#c8c0d0' && r.w === 23).length; };
  assert.equal(greys(), 0); g.tapLetter(0); assert.equal(greys(), 4); run(520); assert.equal(greys(), 0);
});
