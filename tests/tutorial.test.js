import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDocument, fakeCtx } from './fakeCanvas.js';
import { GAMES, gameById } from '../src/games/index.js';
import { createProgress } from '../src/core/progress.js';
import { createStart } from '../src/scenes/start.js';
import { createTutorial, SKIP_BTN } from '../src/scenes/tutorial.js';
import { createPlayerPick, HELP_BTN } from '../src/scenes/playerPick.js';
import { createBalletPick, SONG_BTN } from '../src/scenes/balletPick.js';
import { SONGS } from '../src/data/songs.js';
import { T } from '../src/data/text.js';
import { textWidth } from '../src/engine/font.js';
import { W, H } from '../src/engine/screen.js';

installFakeDocument();
const KIDS = ['D', 'AJ', 'L'];
const mem = (init = {}) => { const m = { ...init }; return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; };
const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const KEY = 'familyGames.progress.v1';

function makeApp(storage = mem()) {
  const log = { finish: 0, went: [], started: [] };
  const app = {
    log, storage, sound: { play() {}, crowd() {}, playTune() {}, stopTune() {} }, speech: { say() {}, can: () => false, available: false },
    scores: { best: () => null }, progress: createProgress(storage), finish: () => { log.finish++; }, goTo: (...a) => log.went.push(a), startGame: (...a) => log.started.push(a),
  };
  return app;
}
async function open(id, player = 'D') {
  const app = makeApp(), e = gameById(id), mod = await e.load(), { STEPS } = await e.lesson();
  const s = createTutorial(app); s.enter({ gameId: id, player, extra: id === 'ballet' ? { song: SONGS[0] } : {}, mod, steps: STEPS });
  const run = (ms, until = () => false) => { let t = 0; for (; t < ms && !until(); t += 16) { s.update(16); if (t % 160 === 0) s.draw(fakeCtx()); } return t; };
  return { app, s, run, STEPS };
}
// a kid's finger doing one gesture, over a few frames
function perform(s, g) {
  const { x, y, dx = 0, dy = 0 } = g;
  if (g.type !== 'release') s.onDown({ x, y });
  if (g.type === 'press') return;
  if (g.type === 'swipe') for (const k of [0.5, 1]) { s.onMove({ x: x + dx * k, y: y + dy * k, dx: dx * k, dy: dy * k }); s.update(16); }
  s.onUp({ x: x + dx, y: y + dy });
  if (g.type === 'swipe') s.onSwipe({ x, y, dx, dy, path: [{ x, y }, { x: x + dx, y: y + dy }] }); else s.onTap({ x, y });
}
const tryIt = ({ s, run }) => { for (let n = 0; n < 6 && s.phase === 'try'; n++) { run(9000, () => s.phase !== 'try' || s.step.ready(s.game)); if (s.phase === 'try') perform(s, s.step.gesture(s.game)); run(300, () => s.phase !== 'try'); } };

test('every lesson: each demo works by itself, copying the hand passes, then the real game starts', async () => {
  for (const { id } of GAMES) for (const player of KIDS) {
    const o = await open(id, player), { s, run, app, STEPS } = o; let watched = 0;
    for (let i = 0; i < STEPS.length; i++) {
      const tag = `${id} ${player} step ${i}`;
      assert.equal(s.index, i, tag);
      watched += run(14000, () => s.phase !== 'demo'); assert.equal(s.phase, 'shown', tag); assert.ok(STEPS[i].done(s.game), `${tag}: demo succeeds`);
      watched += run(4000, () => s.phase === 'try'); assert.equal(s.phase, 'try', tag);
      tryIt(o); run(3000, () => s.phase !== 'try'); assert.equal(s.phase, 'good', `${tag}: copying passes`);
      watched += run(4000, () => s.phase !== 'good');
    }
    assert.equal(s.phase, 'end'); watched += run(3000, () => app.log.started.length);
    assert.equal(app.log.started.length, 1); assert.equal(app.log.started[0][0], id); assert.equal(app.log.started[0][1], player);
    assert.ok(app.progress.tutorialSeen(id, player)); assert.ok(watched < 30000, `${id} takes ${watched} ms`);
  }
});

test('a kid who does nothing gets help, never ends, and the hand\'s move then passes', async () => {
  for (const { id } of GAMES) for (const player of KIDS) {
    const o = await open(id, player), { s, run, app, STEPS } = o;
    for (let i = 0; i < STEPS.length; i++) {
      run(20000, () => s.phase === 'try'); run(40000);
      run(5000, () => s.phase === 'try');
      assert.ok(s.helping, `${id} ${player} ${i} helps`); assert.equal(app.log.started.length, 0);
      tryIt(o); run(3000, () => s.phase !== 'try'); assert.equal(s.phase, 'good', `${id} ${player} ${i} passes with help`); run(4000, () => s.phase !== 'good');
    }
    assert.equal(app.log.finish, 0); assert.deepEqual(app.log.went, []);
  }
});

test('mashing the screen while watching changes nothing, and a held finger does not leak into the try', async () => {
  for (const { id } of GAMES) {
    const { s, run } = await open(id);
    for (let n = 0; n < 900 && s.phase !== 'try'; n++) { const p = { x: 10 + (n * 37) % 120, y: 40 + (n * 53) % 200 }; s.onDown(p); s.onMove({ ...p, dx: 0, dy: -30 }); s.onUp(p); s.onTap(p); s.update(16); }
    assert.equal(s.phase, 'try', id); assert.equal(s.index, 0); assert.equal(s.helping, false);
    s.onUp({ x: 72, y: 200 }); s.onSwipe({ x: 72, y: 200, dx: 0, dy: -80, path: [] }); s.onTap(mid({ x: 40, y: 100, w: 2, h: 2 }));
    assert.equal(s.phase, 'try'); assert.equal(s.step.done(s.game), false, id); run(100);
  }
});

test('Saltar works in every phase, is never a move, counts as seen, and starts once', async () => {
  for (const { id } of GAMES) for (const phase of ['demo', 'try']) {
    const { s, run, app } = await open(id); run(20000, () => s.phase === phase);
    const p = mid(SKIP_BTN); s.onDown(p); s.onUp(p); assert.equal(s.step.done(s.game), false); s.onTap(p); s.onTap(p); run(3000);
    assert.equal(app.log.started.length, 1, `${id} ${phase}`); assert.ok(app.progress.tutorialSeen(id, 'D'));
  }
});

test('wrong answers cost nothing, and after two the hand helps', async () => {
  const { s, run } = await open('mathSprint'); run(20000, () => s.phase === 'try');
  const { BTN } = await import('../src/games/mathSprint/scene.js');
  for (let n = 0; n < 2; n++) { assert.equal(s.helping, false); perform(s, { type: 'tap', ...mid(BTN(0)) }); run(400); }
  assert.equal(s.phase, 'try'); assert.equal(s.helping, true); assert.equal(s.game.timeLeft, 60000);
});

test('practice saves nothing but that the tutorial was seen', async () => {
  for (const { id } of GAMES) {
    const o = await open(id), { s, run, app, STEPS } = o, before = JSON.stringify(app.progress._data());
    for (let i = 0; i < STEPS.length; i++) { run(20000, () => s.phase === 'try'); tryIt(o); run(5000, () => s.phase === 'demo' || s.phase === 'end'); }
    assert.equal(JSON.stringify(app.progress._data()), before, id);
    run(3000); const d = JSON.parse(JSON.stringify(app.progress._data())); assert.deepEqual(d.tutorials.D, [id]); d.tutorials.D = []; assert.equal(JSON.stringify(d), before);
  }
});

test('the first time opens the tutorial, then the game; per kid and game; ? asks for it again', async () => {
  const app = makeApp(), went = []; const start = createStart(app, (name, scene, params) => went.push([name, params]));
  await start('beam', 'AJ'); assert.equal(went.at(-1)[0], 'tutorial');
  await start('beam', 'AJ'); assert.equal(went.at(-1)[0], 'tutorial', 'closed halfway: again next time');
  app.progress.markTutorial('beam', 'AJ'); await start('beam', 'AJ'); assert.equal(went.at(-1)[0], 'beam');
  await start('beam', 'L'); assert.equal(went.at(-1)[0], 'tutorial'); await start('penalty', 'AJ'); assert.equal(went.at(-1)[0], 'tutorial');
  await start('beam', 'AJ', { tutorial: true }); assert.equal(went.at(-1)[0], 'tutorial'); assert.deepEqual(went.at(-1)[1].extra, {});
  assert.ok(createProgress(app.storage).tutorialSeen('beam', 'AJ'), 'remembered on the phone');
});

test('? under each kid, also through the ballet song screen', async () => {
  const app = makeApp(), pick = createPlayerPick(app); pick.enter({ gameId: 'ballet' }); pick.draw(fakeCtx());
  KIDS.forEach((p, i) => { const r = HELP_BTN(i); assert.ok(r.x >= 0 && r.x + r.w <= W && r.y + r.h <= H); pick.onTap(mid(r)); assert.deepEqual(app.log.started.at(-1), ['ballet', p, { tutorial: true }]); });
  assert.equal(app.log.started.length, 3);
  app.progress.markTutorial('ballet', 'L'); const went = [], start = createStart(app, (n, s, p) => went.push([n, p]));
  await start('ballet', 'L', { tutorial: true }); const song = createBalletPick(app); song.enter(app.log.went.at(-1)[1]); song.onTap(mid(SONG_BTN(1)));
  await start(...app.log.started.at(-1)); assert.equal(went[0][0], 'tutorial'); assert.equal(went[0][1].extra.song, SONGS[1]);
  await start('ballet', 'L'); song.enter(app.log.went.at(-1)[1]); song.onTap(mid(SONG_BTN(0))); await start(...app.log.started.at(-1)); assert.equal(went[1][0], 'ballet');
});

test('old and broken saves load', () => {
  for (const t of [undefined, null, 7, 'x', [], { D: 'beam' }, { D: [3, 'beam'] }]) {
    const p = createProgress(mem({ [KEY]: JSON.stringify({ levels: { beam: { AJ: 3 } }, tutorials: t }) }));
    assert.equal(p.level('beam', 'AJ'), 3); assert.equal(p.tutorialSeen('beam', 'AJ'), false); p.markTutorial('beam', 'AJ'); assert.ok(p.tutorialSeen('beam', 'AJ'));
  }
});

test('tutorial text fits', () => { for (const k of Object.keys(T).filter((k) => /^tu/.test(k))) assert.ok(textWidth(T[k]) <= 140, k); assert.ok(textWidth(T.tuSkip) <= 41); for (const k of ['tuWatch', 'tuTurn', 'tuGood', 'tuOops', 'tuPlay']) assert.ok(textWidth(T[k]) <= 82, k); });

test('homework: the solved question stays, in green, until the step ends', async () => {
  const words = [];
  for (const id of ['mathSprint', 'ajHomework', 'counting']) {
    const o = await open(id), { s, run, app, STEPS } = o; app.speech.say = (w) => words.push(w);
    const q = (g) => (g.question || (g.round.q || g.round)), right = (g) => g.correct ?? g.facts + g.words;
    for (let i = 0; i < STEPS.length; i++) {
      run(14000, () => s.phase === 'shown'); const g = s.game, was = q(g), n = right(g);
      assert.equal(n, 1); assert.equal(g.solved, was.answer ?? was.word, id);
      run(5000, () => { const c = s.phase !== 'shown'; if (!c) assert.equal(q(g), was, id); return c; });
      if (g.answer) assert.equal(g.answer(g.solved), false); if (g.tapLetter) assert.equal(g.tapLetter(0), null);
      assert.equal(right(g), n);
      run(3000, () => s.phase === 'try'); tryIt(o); run(3000, () => s.phase !== 'try'); assert.equal(s.phase, 'good');
      assert.ok(s.game.solved); run(4000, () => s.phase !== 'good');
    }
  }
  assert.ok(words.every((w) => w === 'sol'), String(words));
});

test('real homework still brings a new question after a right answer', async () => {
  const { createMathSprint } = await import('../src/games/mathSprint/logic.js'), { createCounting } = await import('../src/games/counting/logic.js'), { createAjHomework } = await import('../src/games/ajHomework/logic.js');
  const m = createMathSprint(), q = m.question; m.answer(q.answer); assert.notEqual(m.question, q); assert.equal(m.solved, null);
  const c = createCounting(), r = c.round; c.answer(r.answer); assert.notEqual(c.round, r); assert.equal(c.solved, null);
  const a = createAjHomework(), t = a.round; a.answer(t.q.answer); assert.notEqual(a.round, t); assert.equal(a.solved, null);
});
