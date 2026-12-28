// The phone fixes from the accessibility review: marks, no clock, buttons, zoom, sideways, calm movement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDocument, fakeCtx, paintCtx } from './fakeCanvas.js';
import { GAMES, gameById } from '../src/games/index.js';
import { createOptions } from '../src/core/options.js';
import { CALM_QUESTIONS, createPace } from '../src/core/calm.js';
import { motion } from '../src/core/motion.js';
import { STICKERS } from '../src/data/stickers.js';
import { T } from '../src/data/text.js';
import { textWidth } from '../src/engine/font.js';
import { W } from '../src/engine/screen.js';
import { createZoom, ZOOM_MAX } from '../src/engine/zoom.js';
import { createMathSprint } from '../src/games/mathSprint/logic.js';
import { createCounting } from '../src/games/counting/logic.js';
import { createAjHomework } from '../src/games/ajHomework/logic.js';
import { resolveShot } from '../src/games/penalty/logic.js';
import { shotAt } from '../src/games/penalty/scene.js';
import { createFx } from '../src/art/fx.js';
import { createPlayerPick, SWITCH, switchFor } from '../src/scenes/playerPick.js';
import { createTutorial } from '../src/scenes/tutorial.js';
import { PAUSE_BTN, SWIPE_BTN, RESUME_BTN } from '../src/scenes/pause.js';
import { PAD_Y } from '../src/scenes/pad.js';

const store = (init = {}) => ({ data: { ...init }, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = v; } });
const optionsWith = (...on) => { const o = createOptions(null); on.forEach((n) => o.toggle(n)); return o; };
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const makeApp = (options) => ({ options, turns: 0, went: [], speech: { say() {}, can: () => false }, scores: { best: () => null }, sound: { play() {}, crowd() {}, toggleMute() {} }, finish() {}, goTo(...a) { this.went.push(a); }, startGame() {},
  progress: { level: () => 1, totals: () => ({ moves: ['tap', 'up', 'down'] }), outfit: () => null, unlockedOutfits: () => [], markTutorial() {} } });
async function open(id, options, player = gameById(id).kid) {
  installFakeDocument();
  const app = makeApp(options), s = (await gameById(id).load()).createScene(app, id); s.enter({ player });
  const tap = (p) => { s.onDown && s.onDown(p); s.onUp && s.onUp(p); s.onTap && s.onTap(p); };
  const run = (ms) => { for (let t = 0; t < ms; t += 16) s.update(16); };
  return { s, app, tap, run };
}
const key = (i, n) => ({ x: 2 + (i + 0.5) * (140 / n), y: PAD_Y + 12 });

test('switches are remembered, and a broken save is no problem', () => {
  const s = store(), o = createOptions(s); assert.equal(o.get('calm'), false); o.toggle('calm');
  assert.equal(createOptions(s).get('calm'), true); assert.equal(createOptions(s).get('buttons'), false); o.toggle('calm'); assert.equal(createOptions(s).get('calm'), false);
  for (const bad of ['{', 'null', '7', '[]', '{"calm":"yes"}']) assert.equal(createOptions(store({ 'familyGames.options.v1': bad })).get('calm'), false, bad);
});

const HOMEWORK = {
  mathSprint: { make: createMathSprint, step(g, right) { g.answer(right ? g.question.answer : g.question.choices.find((c) => c !== g.question.answer)); } },
  counting: { make: createCounting, step(g, right) { g.answer(right ? g.round.answer : g.round.choices.find((c) => c !== g.round.answer)); } },
  ajHomework: { make: createAjHomework, step(g, right) { const r = g.round;
    if (r.kind === 'times') g.answer(right ? r.q.answer : r.q.choices.find((c) => c !== r.q.answer));
    else for (const ch of r.word) g.tapLetter(r.pool.findIndex((p) => p.ch === ch && !p.used)); } },
};
test('sin prisa: time never ends the game, the last question does', () => {
  for (const [id, { make, step }] of Object.entries(HOMEWORK)) {
    const g = make({ rng: seeded(5), calm: true }), n = CALM_QUESTIONS[id];
    g.update(600000); assert.equal(g.over, false, id); assert.equal(g.pace.label, `1/${n}`); assert.equal(g.pace.hurry, false);
    for (let i = 0; i < n; i++) { assert.equal(g.over, false, `${id} ${i}`); step(g, true); }
    assert.equal(g.over, true, id); assert.equal(g.pace.left, 0); const { score } = g; step(g, true); assert.equal(g.score, score);
  }
});
test('sin prisa: a wrong answer uses up its question, so tapping at random does not pay', () => {
  for (const [id, { make, step }] of Object.entries(HOMEWORK)) {
    const g = make({ rng: seeded(9), calm: true }); step(g, false); assert.equal(g.pace.asked, 0); g.update(1500); assert.equal(g.pace.asked, 1, id);
    for (let i = 0; i < 100 && !g.over; i++) { step(g, false); g.update(1500); } assert.equal(g.pace.asked, CALM_QUESTIONS[id], id); assert.equal(g.over, true);
  }
});
test('sin prisa: every one-game sticker can still be won', () => {
  const best = { mathSprint: { correct: 15, bestStreak: 15 }, counting: { correct: 12, bestStreak: 12 }, ajHomework: { facts: 10, words: 10 } };
  for (const s of STICKERS.filter((x) => best[x.gameId] && /en un juego/.test(x.how))) assert.ok(s.test({ ...best[s.gameId], level: 9 }, {}), s.id);
});
test('with the clock nothing changed', () => {
  const p = createPace(60000); assert.equal(p.label, '60s'); assert.equal(p.answered(), false); assert.equal(p.tick(59000), false); assert.equal(p.hurry, true); assert.equal(p.tick(1000), true);
});

test('right and wrong carry a tick and a cross', async () => {
  for (const id of Object.keys(HOMEWORK)) {
    const { s } = await open(id), marks = (color) => { const c = paintCtx(); s.draw(c); return c.rects.filter((r) => r.color === color).length; };
    assert.equal(marks('#1f7a3a') + marks('#a02838'), 0, id); HOMEWORK[id].step(s.game, false);
    assert.equal(marks('#1f7a3a'), 1, id); assert.equal(marks('#a02838'), 1, id);
  }
});

test('the switch on the player screen: homework gets sin prisa, swipe games get buttons, the rest nothing', () => {
  installFakeDocument();
  const want = { penalty: 'buttons', dribble: 'buttons', dominadas: 'buttons', beam: 'buttons', dance: 'buttons', mathSprint: 'calm', ajHomework: 'calm', counting: 'calm' };
  for (const g of GAMES) {
    assert.equal(switchFor(g), want[g.id] || null, g.id);
    const app = makeApp(optionsWith()), s = createPlayerPick(app); let started = 0; app.startGame = () => started++;
    s.enter({ gameId: g.id }); s.draw(fakeCtx()); s.onTap(mid(SWITCH)); s.draw(fakeCtx());
    assert.equal(app.options.get('calm'), want[g.id] === 'calm', g.id); assert.equal(app.options.get('buttons'), want[g.id] === 'buttons', g.id); assert.equal(started, 0);
  }
});
test('the pause menu of a swipe game has the switch too', async () => {
  const { s, app, tap } = await open('dance', optionsWith()); tap(mid(PAUSE_BTN)); tap(mid(SWIPE_BTN)); assert.equal(app.options.get('buttons'), true); s.draw(fakeCtx());
  const m = await open('mathSprint', optionsWith()); m.tap(mid(PAUSE_BTN)); m.tap(mid(SWIPE_BTN)); assert.equal(m.app.options.get('buttons'), false);
});

test('dribles with buttons: each key does its move once, and a touch beside them is nothing', async () => {
  const { s, tap } = await open('dribble', optionsWith('buttons')), done = [], g = s.game; g.act = (m) => { done.push(m); };
  for (let i = 0; i < 5; i++) tap(key(i, 5)); assert.deepEqual(done, ['left', 'down', 'tap', 'up', 'right']);
  tap({ x: 72, y: 120 }); assert.equal(done.length, 5);
  s.onDown(key(0, 5)); s.onMove({ ...key(0, 5), dx: 40, dy: 0 }); s.onSwipe({ ...key(0, 5), dx: 40, dy: 0 }); assert.equal(done.length, 6);
  s.onDown({ x: 72, y: 120 }); s.onMove({ x: 72, y: 90, dx: 0, dy: -30 }); assert.equal(done[6], 'up'); // swipes still work
  const off = await open('dribble', optionsWith()), n = []; off.s.game.act = (m) => { n.push(m); }; off.tap(key(0, 5)); assert.deepEqual(n, ['tap']);
});
test('sigue el baile with buttons: a whole dance by taps; L has no tap key', async () => {
  const { s, tap, run } = await open('dance', optionsWith('buttons')), g = s.game, order = ['left', 'down', 'tap', 'up', 'right'];
  g.start([...order]); for (let i = 0; i < 900 && g.state !== 'turn'; i++) run(16); s.draw(fakeCtx());
  for (const m of order) tap(key(order.indexOf(m), 5)); assert.equal(g.state, 'good'); assert.equal(g.wobbles, 0);
  const l = await open('dance', optionsWith('buttons'), 'L'), done = []; l.s.game.act = (m) => { done.push(m); }; for (let i = 0; i < 4; i++) l.tap(key(i, 4)); assert.deepEqual(done, ['left', 'down', 'up', 'right']);
});
test('beam with buttons: arrows by key, taps and holds anywhere, and a touch beside the keys costs nothing', async () => {
  const { s, tap } = await open('beam', optionsWith('buttons')), g = s.game;
  const at = (m) => { g.move = 0; g.routine[0] = { name: 'x', target: 1000, ...m }; g.phase = 'sweep'; g.t = 1000; g.wobbles = 0; };
  at({ input: 'up' }); tap({ x: 72, y: 150 }); assert.equal(g.phase, 'sweep'); tap(key(1, 3)); assert.equal(g.last, 'perfect');
  at({ input: 'side', dir: 'left' }); tap(key(0, 3)); assert.equal(g.last, 'perfect'); assert.equal(g.wobbles, 0);
  at({ input: 'side', dir: 'left' }); tap(key(2, 3)); assert.equal(g.last, 'miss');
  at({ input: 'tap' }); tap(key(2, 3)); assert.equal(g.last, 'perfect');
  at({ input: 'hold' }); g.t = 800; s.onDown(key(1, 3)); g.t = 1000; s.onUp(key(1, 3)); assert.equal(g.last, 'perfect');
});
test('dominadas with buttons: a tap on a gold ball does the trick', async () => {
  for (const [opts, n] of [[optionsWith('buttons'), 1], [optionsWith(), 0]]) {
    const { s, tap } = await open('dominadas', opts), g = s.game; Object.assign(g, { state: 'play', x: 72, h: 40, vy: -10, vx: 0, gold: true });
    tap({ x: 72, y: 232 - 8 + 1 - 40 }); assert.equal(g.touches, 1); assert.equal(g.stats().trickCount, n);
  }
});
test('penales with buttons: a tap on the goal shoots there, on target; elsewhere nothing', async () => {
  const { s, tap } = await open('penalty', optionsWith('buttons')), g = s.game;
  tap({ x: 72, y: 150 }); assert.equal(g.state, 'aim'); tap({ x: 100, y: 56 }); assert.equal(g.state, 'flying'); assert.ok(g.shot.x > 0.7 && g.shot.h > 0.5);
  for (const x of [16, 72, 128]) for (const y of [36, 60, 96]) { const p = shotAt({ x, y }); assert.ok(!['wide', 'over'].includes(resolveShot(p.x, 0.5, 0, p)), `${x},${y}`); }
  const slip = await open('penalty', optionsWith('buttons')); slip.s.onSwipe({ x: 100, y: 60, dx: 3, dy: 14, path: [] }); assert.equal(slip.s.game.state, 'flying');
  const off = await open('penalty', optionsWith()); off.tap({ x: 100, y: 56 }); assert.equal(off.s.game.state, 'aim');
});

test('tutorials with buttons: the hand taps, and every step can be done by copying it', async () => {
  installFakeDocument();
  for (const e of GAMES.filter((g) => g.swipes)) {
    const app = makeApp(optionsWith('buttons')), t = createTutorial(app), mod = await e.load(), { STEPS } = await e.lesson(); let started = false; app.startGame = () => { started = true; };
    t.enter({ gameId: e.id, player: e.kid, mod, steps: STEPS }); const seen = [];
    for (const name of ['onDown', 'onSwipe']) { const real = t[name]; t[name] = (x) => { seen.push(name); real(x); }; }
    const ctx = fakeCtx(); let held = false;
    for (let ms = 0; ms < 120000 && !started; ms += 16) {
      t.update(16); if (ms % 480 === 0) t.draw(ctx);
      if (t.phase !== 'try' || !t.step.ready(t.game)) continue;
      const m = t.step.gesture(t.game), pads = { left: 0, up: 1, right: 2 };
      const dir = Math.abs(m.dx || 0) >= Math.abs(m.dy || 0) ? (m.dx < 0 ? 'left' : 'right') : m.dy < 0 ? 'up' : 'down';
      const order = ['left', 'down', 'tap', 'up', 'right'];
      const p = m.type !== 'swipe' ? { x: m.x, y: m.y } : e.id === 'penalty' ? { x: 72 + m.dx, y: 60 } : e.id === 'dominadas' ? { x: m.x, y: m.y } : e.id === 'beam' ? key(pads[dir], 3) : key(order.indexOf(dir), 5);
      if (m.type === 'press') { t.onDown(p); held = true; } else if (m.type === 'release') { if (held) { t.onUp(p); t.onTap(p); held = false; } } else { t.onDown(p); t.onUp(p); t.onTap(p); }
    }
    assert.ok(started, e.id); assert.ok(!seen.includes('onSwipe'));
  }
});

test('new words fit', () => {
  for (const k of Object.keys(T).filter((x) => /_b$|^calm|^buttons/.test(x))) assert.ok(textWidth(T[k]) <= 140, k);
  for (const k of ['calmOn', 'calmOff', 'buttonsOn', 'buttonsOff']) assert.ok(textWidth(T[k]) <= 98, k);
  for (const n of Object.values(CALM_QUESTIONS)) assert.ok(textWidth(`${n} ${T.calmNote}`) <= W, String(n));
});

test('zoom: two fingers spread a menu, the point between them stays, one finger moves it, closing ends it', () => {
  let took = 0; const z = createZoom({ onTake: () => took++ });
  z.down(1, { x: 60, y: 100 }); z.down(2, { x: 84, y: 100 });
  assert.equal(z.move(2, { x: 90, y: 100 }), false, 'a small slide is no pinch'); assert.equal(z.z, 1);
  z.move(2, { x: 110, y: 100 }); assert.equal(took, 1); const at = z.world({ x: 85, y: 100 }); z.move(1, { x: 10, y: 100 }); z.move(2, { x: 134, y: 100 });
  assert.ok(z.z > 2 && z.z <= ZOOM_MAX); const now = z.world({ x: 72, y: 100 }); assert.ok(Math.abs(now.x - at.x) < 1 && Math.abs(now.y - at.y) < 1);
  assert.equal(z.up(1), true); assert.equal(z.up(2), true);
  const { x } = z; z.down(3, { x: 100, y: 100 }); assert.equal(z.move(3, { x: 95, y: 100 }), false); assert.equal(z.up(3), false, 'a tap is still a tap');
  z.down(4, { x: 100, y: 100 }); z.move(4, { x: 80, y: 100 }); z.move(4, { x: 60, y: 100 }); assert.ok(z.x > x); assert.equal(z.up(4), true);
  z.down(5, { x: 20, y: 100 }); z.down(6, { x: 120, y: 100 }); z.move(5, { x: 40, y: 100 }); z.move(5, { x: 100, y: 100 }); z.up(5); z.up(6); assert.equal(z.z, 1);
  assert.deepEqual(z.world({ x: 7, y: 9 }), { x: 7, y: 9 });
});
test('zoom never leaves the screen, and does nothing in a game', () => {
  const z = createZoom(); z.down(1, { x: 0, y: 0 }); z.down(2, { x: 20, y: 0 }); z.move(2, { x: 40, y: 0 }); z.move(2, { x: 143, y: 0 }); z.move(1, { x: 300, y: 400 });
  for (const p of [{ x: 0, y: 0 }, { x: 144, y: 256 }]) { const w = z.world(p); assert.ok(w.x >= -0.01 && w.x <= 144.01 && w.y >= -0.01 && w.y <= 256.01); }
  const off = createZoom({ enabled: () => false }); off.down(1, { x: 0, y: 0 }); off.down(2, { x: 20, y: 0 }); assert.equal(off.move(2, { x: 140, y: 0 }), false); assert.equal(off.z, 1);
});

test('turning the phone pauses a running game once, and leaves the tutorial alone', async () => {
  for (const { id } of GAMES.filter((g) => !g.studio && g.id !== 'ballet')) {
    const { s, app, tap, run } = await open(id, optionsWith()); run(50); const at = JSON.stringify([s.game.t, s.game.dist, s.game.timeLeft]);
    app.turns++; run(500); assert.equal(JSON.stringify([s.game.t, s.game.dist, s.game.timeLeft]), at, id);
    tap(mid(RESUME_BTN)); run(1400); app.turns++; run(3000); s.draw(fakeCtx()); tap(mid(RESUME_BTN)); run(1700);
    const c = fakeCtx(); s.draw(c); assert.ok(!c.calls.some(([n, , , w, h]) => n === 'fillRect' && w === 144 && h === 243), id);
  }
});

test('less motion: no bursts, no shake, and the scenery stands still', async () => {
  const { drawMenuBg, drawStadium, drawHomeBg } = await import('../src/art/backgrounds.js');
  const pic = (f, t) => { const c = paintCtx(); f(c, t); return JSON.stringify([c.rects, c.calls]); };
  assert.notEqual(pic(drawMenuBg, 0), pic(drawMenuBg, 900));
  try {
    motion.calm = true; const fx = createFx(); fx.burst(1, 1, 'star', 9); assert.equal(fx.count, 0);
    for (const f of [drawMenuBg, drawStadium, drawHomeBg]) assert.equal(pic(f, 0), pic(f, 4321), f.name);
    for (const { id } of GAMES.filter((g) => !['ballet', 'taller'].includes(g.id))) { const { s, run } = await open(id); run(400); s.draw(fakeCtx()); }
  } finally { motion.calm = false; }
});
