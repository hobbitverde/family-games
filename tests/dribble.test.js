import test from 'node:test';
import assert from 'node:assert/strict';
import { createDribble, buildStretch, nextLevel, MOVES, MAX_SPEED, MIN_GAP, GOAL_EVERY, STUMBLE_MS, GOAL_MS, startSpeed } from '../src/games/dribble/logic.js';

const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const step = (g, ms, dt = 16) => { for (let t = 0; t < ms && g.state !== 'over'; t += dt) g.update(dt); };
// A game with hand-placed obstacles.
const withObs = (obstacles, opts = {}) => { const g = createDribble({ rng: seeded(1), seenMoves: MOVES, ...opts }); g.obstacles = obstacles; return g; };
const until = (g, fn) => { for (let i = 0; i < 20000 && !fn(); i++) g.update(8); assert.ok(fn(), 'never happened'); };
const msTo = (g, o) => ((o.at - g.dist) / g.speed) * 1000;
const def = (at, move = 'tap') => ({ at, kind: 'defender', move });

test('every cone row leaves a lane free, and gaps never drop below the minimum', () => {
  for (let s = 1; s <= 300; s++) {
    const list = buildStretch({ rng: seeded(s), from: 1000, to: 1250, speed: MAX_SPEED, gapMs: MIN_GAP });
    assert.ok(list.length > 5);
    let prev = 1000;
    for (const o of list) {
      if (o.kind === 'cones') { assert.ok(o.blocked.length >= 1 && o.blocked.length <= 2); assert.equal(new Set(o.blocked).size, o.blocked.length); }
      else assert.ok(MOVES.includes(o.move));
      assert.ok(((o.at - prev) / MAX_SPEED) * 1000 >= MIN_GAP - 1e-6);
      assert.ok(o.at < 1250); prev = o.at;
    }
  }
});

test('standing still never gets far: most cone rows block the lane you are in', () => {
  let rows = 0, forced = 0;
  for (let s = 1; s <= 200; s++) {
    let lane = 1;
    for (const o of buildStretch({ rng: seeded(s), from: 0, to: 250, speed: 9, gapMs: 1500, first: true })) {
      if (o.kind !== 'cones') continue;
      rows++; if (o.blocked.includes(lane)) { forced++; lane = [0, 1, 2].filter((l) => !o.blocked.includes(l)).sort((a, b) => Math.abs(a - lane) - Math.abs(b - lane))[0]; }
    }
  }
  assert.ok(forced / rows > 0.7, String(forced / rows));
});

// Bot with human limits: sees only what is on screen, one action every 250 ms.
function bot(g, target) {
  let wait = 0;
  while (g.dist < target && g.state !== 'over') {
    g.update(16); wait -= 16;
    if (g.state !== 'run' || wait > 0) continue;
    const o = g.obstacles.find((x) => !x.done);
    if (!o || o.at - g.dist > 22) continue;
    if (o.kind === 'cones') {
      if (!o.blocked.includes(g.lane)) continue;
      const free = [0, 1, 2].filter((l) => !o.blocked.includes(l)).sort((a, b) => Math.abs(a - g.lane) - Math.abs(b - g.lane))[0];
      g.act(free < g.lane ? 'left' : 'right'); wait = 250;
    } else if (g.inWindow(o)) { g.act(o.move); wait = 250; }
  }
}
test('every run can be survived at top speed', () => {
  for (let s = 1; s <= 200; s++) {
    const g = createDribble({ rng: seeded(s), level: 5, seenMoves: MOVES });
    bot(g, 3000);
    assert.equal(g.balls, 3, `seed ${s} lost a ball at ${g.dist | 0} m`);
    assert.equal(g.speed, MAX_SPEED);
  }
});

test('first 100 m are cones only, then the three moves arrive one at a time', () => {
  for (let s = 1; s <= 50; s++) {
    const g = createDribble({ rng: seeded(s) });
    assert.ok(g.obstacles.filter((o) => o.at < 100).every((o) => o.kind === 'cones'));
    const d = g.obstacles.filter((o) => o.kind === 'defender').map((o) => o.move);
    assert.deepEqual(d.slice(0, 3), ['tap', 'up', 'down'].slice(0, d.length));
    assert.ok(d.length >= 3, `seed ${s}: ${d.length}`);
  }
});

test('lanes: swipes move one lane and stop at the edge', () => {
  const g = withObs([]);
  assert.equal(g.lane, 1); g.act('left'); g.act('left'); assert.equal(g.lane, 0); g.act('right'); assert.equal(g.lane, 1);
});

test('hitting a cone costs a ball and the combo; a free lane counts as beaten', () => {
  const g = withObs([{ at: 5, kind: 'cones', blocked: [0] }, { at: 20, kind: 'cones', blocked: [1, 2] }]);
  until(g, () => g.dist > 6); assert.equal(g.balls, 3); assert.equal(g.combo, 1);
  until(g, () => g.dist > 21); assert.equal(g.balls, 2); assert.equal(g.combo, 0);
});

test('the right move in the gold beats the defender; the middle is an olé', () => {
  let o = def(30), g = withObs([o]);
  until(g, () => g.inWindow(o)); assert.equal(g.act('tap'), 'move'); step(g, 1000); assert.equal(g.balls, 3); assert.equal(g.oles, 0);
  o = def(30); g = withObs([o]);
  until(g, () => msTo(g, o) <= 300); assert.equal(g.act('tap'), 'ole'); assert.equal(g.oles, 1); assert.equal(g.stats().defenders, 1);
});

test('wrong move, or no move, costs exactly one ball', () => {
  let o = def(30, 'up'), g = withObs([o]);
  until(g, () => g.inWindow(o)); assert.equal(g.act('down'), 'bad'); step(g, 1500); assert.equal(g.balls, 2);
  o = def(30, 'up'); g = withObs([o]); until(g, () => g.dist > 32); assert.equal(g.balls, 2);
});

test('a right move just before the gold still counts, a much earlier one is ignored', () => {
  let o = def(40), g = withObs([o]);
  until(g, () => msTo(g, o) <= 700); assert.ok(!g.inWindow(o)); assert.equal(g.act('tap'), 'move');
  o = def(40); g = withObs([o]); until(g, () => msTo(g, o) <= 1200); assert.equal(g.act('up'), null); assert.equal(g.balls, 3);
});

test('swiping sideways at a defender is harmless', () => {
  const o = def(30), g = withObs([o]); until(g, () => g.inWindow(o)); assert.equal(g.act('left'), 'lane'); assert.equal(g.balls, 3); assert.equal(g.act('tap'), 'move');
});

test('nothing can take a second ball during the stumble', () => {
  const g = withObs([{ at: 5, kind: 'cones', blocked: [1] }, { at: 6, kind: 'cones', blocked: [0, 1] }, def(7)]);
  until(g, () => g.balls === 2); step(g, STUMBLE_MS - 50); assert.equal(g.balls, 2);
});

test('three mistakes end the run', () => {
  const g = withObs([5, 40, 80].map((at) => ({ at, kind: 'cones', blocked: [1] })));
  step(g, 30000); assert.equal(g.state, 'over'); assert.equal(g.balls, 0);
  const d = g.dist; g.update(100); assert.equal(g.dist, d); assert.equal(g.act('left'), null);
});

test('combo multiplies points up to x4', () => {
  const g = withObs(Array.from({ length: 16 }, (_, i) => ({ at: 5 + i * 5, kind: 'cones', blocked: [0] })));
  assert.equal(g.mult, 1); until(g, () => g.combo === 5); assert.equal(g.mult, 2);
  until(g, () => g.combo === 10); assert.equal(g.mult, 3); until(g, () => g.combo === 16); assert.equal(g.mult, 4);
});

test('a goal every 250 m, a breather, then faster up to a cap', () => {
  const g = withObs([]), v0 = g.speed;
  until(g, () => g.state === 'goal'); assert.equal(Math.floor(g.dist), GOAL_EVERY); assert.equal(g.stats().goals, 1);
  const d = g.dist; step(g, GOAL_MS - 100); assert.equal(g.dist, d);
  step(g, 200); assert.equal(g.state, 'run'); assert.ok(g.speed > v0);
  assert.ok(msTo(g, g.obstacles.find((o) => !o.done)) >= 1200, 'first obstacle after a goal gives time');
  for (let i = 0; i < 20; i++) { g.obstacles = []; until(g, () => g.state === 'goal'); step(g, GOAL_MS + 50); }
  assert.equal(g.speed, MAX_SPEED);
});

test('a move never beaten before slows the run and teaches it', () => {
  const o = def(60, 'up'), g = withObs([o], { seenMoves: [] });
  until(g, () => g.teach === 'up'); const a = g.dist; g.update(100); assert.ok(g.dist - a < g.speed * 0.1 * 0.6);
  until(g, () => g.inWindow(o)); g.act('up'); assert.equal(g.teach, null); assert.deepEqual(g.stats().moves, ['up']);
  const g2 = withObs([def(60, 'up')]); step(g2, 5000); assert.equal(g2.teach, null);
});

test('AJ and L start slower and get longer moves; levels start faster', () => {
  assert.ok(startSpeed('L', 1) < startSpeed('AJ', 1) && startSpeed('AJ', 1) < startSpeed('D', 1));
  assert.ok(startSpeed('D', 5) > startSpeed('D', 1));
  const w = (player) => createDribble({ player, rng: seeded(1) }).windowMs;
  assert.ok(w('L') > w('AJ') && w('AJ') > w('D'));
});

test('levels move between runs and stay in 1-5', () => {
  assert.equal(nextLevel(2, { goals: 3 }), 3); assert.equal(nextLevel(2, { goals: 1 }), 2); assert.equal(nextLevel(2, { goals: 0 }), 1);
  assert.equal(nextLevel(5, { goals: 9 }), 5); assert.equal(nextLevel(1, { goals: 0 }), 1);
});

// ---- controls, art and scene ----
import { createFlick } from '../src/games/dribble/gesture.js';
import { attachInput } from '../src/engine/input.js';
import { SPRITES } from '../src/art/sprites.js';
import { installFakeDocument, fakeCtx } from './fakeCanvas.js';
import { createScene } from '../src/games/dribble/scene.js';

test('a swipe acts while the finger still moves, once per touch', () => {
  const got = [], f = createFlick((a) => got.push(a));
  f.down(); f.move({ dx: -5, dy: 0 }); assert.deepEqual(got, []);
  f.move({ dx: -13, dy: 2 }); assert.deepEqual(got, ['left']);
  f.move({ dx: 30, dy: 0 }); f.swipe({ dx: 30, dy: 0 }); assert.deepEqual(got, ['left']);
  f.down(); f.move({ dx: 0, dy: 14 }); f.tap(); assert.deepEqual(got, ['left', 'down']);
  f.down(); f.swipe({ dx: 2, dy: -40 }); f.down(); f.tap(); assert.deepEqual(got, ['left', 'down', 'up', 'tap']);
});

test('a second thumb never turns into a phantom swipe', () => {
  const on = {}, got = [];
  const canvas = { addEventListener: (n, f) => { on[n] = f; }, getBoundingClientRect: () => ({ left: 0, top: 0 }) };
  attachInput(canvas, () => 1, (e) => got.push(e.other ? 'other ' + e.type : e.type));
  const ev = (pointerId, clientX) => ({ pointerId, clientX, clientY: 100, preventDefault() {} });
  on.pointerdown(ev(1, 20)); on.pointerdown(ev(2, 120)); on.pointermove(ev(1, 22)); on.pointerup(ev(1, 22)); on.pointerup(ev(2, 121));
  assert.deepEqual(got, ['down', 'down', 'other tap', 'up', 'tap']); // the other tap is for menus only (selection.test.js)
});

test('players have a view from behind, in their own size, with no face', () => {
  for (const [n, b] of [['d_back', 'd'], ['aj_back', 'aj'], ['l_back', 'l']]) {
    assert.equal(SPRITES[n].w, SPRITES[b].w); assert.equal(SPRITES[n].h, SPRITES[b].h); assert.equal(SPRITES[n].frames.length, 3);
    for (const f of SPRITES[n].keyFrames) assert.ok(!f.slice(0, 24).join('').match(/[vme]/), n);
  }
  for (const n of ['defender', 'cone', 'i_down', 'i_tap_gold', 'i_up_gold', 'i_down_gold']) assert.ok(SPRITES[n], n);
});

test('the scene draws in every state and finishes once', () => {
  installFakeDocument();
  const done = [];
  const app = { sound: { play() {}, crowd() {} }, finish: (...a) => done.push(a), progress: null };
  for (const player of ['D', 'AJ', 'L']) {
    done.length = 0;
    const s = createScene(app, 'dribble'), states = new Set(); s.enter({ player });
    for (let i = 0; i < 12000 && !done.length; i++) {
      const o = s._g.obstacles.find((x) => !x.done);
      // play well past the first goal, then stop playing
      if (o && s._g.stats().goals < 1) { if (o.kind === 'defender') { if (s._g.inWindow(o)) { s.onDown(); if (o.move === 'tap') s.onTap(); else s.onSwipe({ dx: 0, dy: o.move === 'up' ? -30 : 30 }); } } else if (o.blocked.includes(s._g.lane)) { const free = [0, 1, 2].find((l) => !o.blocked.includes(l)); s.onDown(); s.onSwipe({ dx: free < s._g.lane ? -30 : 30, dy: 0 }); } }
      s.update(16); s.draw(fakeCtx()); states.add(s._g.state);
    }
    s.update(5000); s.exit();
    assert.deepEqual([...states].sort(), ['goal', 'over', 'run']); assert.equal(done.length, 1);
    assert.equal(done[0][1], player); assert.ok(done[0][3].metres >= 250);
  }
});

// ---- pause ----
import { PAUSE_BTN, RESUME_BTN, END_BTN, RESUME_MS } from '../src/scenes/pause.js';
const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
function paused({ level = 1 } = {}) {
  installFakeDocument();
  const log = { done: [], went: [] };
  const app = { sound: { play() {}, crowd() {} }, finish: (...a) => log.done.push(a), goTo: (...a) => log.went.push(a), progress: { level: () => level, totals: () => ({}), outfit: () => null, unlockedOutfits: () => [] } };
  const s = createScene(app, 'dribble'); s.enter({ player: 'D' });
  const tap = (r) => { s.onDown(mid(r)); s.onTap(mid(r)); };
  return { s, log, tap, run: (ms) => { for (let t = 0; t < ms; t += 16) s.update(16); } };
}

test('pause freezes the run; swipes and taps do nothing until it goes on', () => {
  const { s, tap, run } = paused(); run(800); tap(PAUSE_BTN);
  const d = s._g.dist, lane = s._g.lane; run(3000); s.onDown({ x: 70, y: 40 }); s.onMove({ dx: -40, dy: 0 }); s.onSwipe({ dx: -40, dy: 0 }); s.draw(fakeCtx());
  assert.equal(s._g.dist, d); assert.equal(s._g.lane, lane);
  tap(RESUME_BTN); run(RESUME_MS - 100); s.draw(fakeCtx()); assert.equal(s._g.dist, d, 'countdown first'); run(300); assert.ok(s._g.dist > d);
});

test('ending the run saves the score once and never lowers the level', () => {
  const { s, log, tap, run } = paused({ level: 3 }); s._g.obstacles = []; run(3000); tap(PAUSE_BTN); tap(END_BTN); tap(END_BTN); run(3000);
  assert.equal(log.done.length, 1); assert.equal(log.done[0][2], s._g.score); assert.ok(s._g.score > 0); assert.equal(log.done[0][3].level, 3);
});

test('ending before scoring goes back to the kid menu with nothing saved', () => {
  const { s, log, tap, run } = paused(); run(100); tap(PAUSE_BTN); tap(END_BTN);
  assert.equal(s._g.score, 0); assert.deepEqual(log.done, []); assert.deepEqual(log.went, [['kidMenu', { kid: 'D' }]]);
});

test('no pause once the run is over', () => {
  const { s, log, tap, run } = paused(); s._g.state = 'over'; tap(PAUSE_BTN); run(2000); assert.equal(log.done.length, 1);
});
