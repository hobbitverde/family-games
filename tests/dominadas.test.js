import test from 'node:test';
import assert from 'node:assert/strict';
import { createDominadas, partAt, paceFor, nextLevel, REACH, MAX_PACE, PLAYER, WALL, TRICKS } from '../src/games/dominadas/logic.js';
import { W } from '../src/engine/screen.js';

const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const start = (o = {}) => { const g = createDominadas({ rng: seeded(7), ...o }); assert.equal(g.press({ x: g.x, h: g.h }), 'start'); return g; };
// put the ball at a height, falling
const fall = (g, h, x = 72) => { g.h = h; g.x = x; g.vy = -150; g.vx = 0; return g; };
const touch = (g, h, dx = 0) => { fall(g, h); return g.press({ x: g.x + dx, h }); };
const LOW = 20, MID = 50, HIGH = 90;

test('nothing falls until the first tap', () => {
  const g = createDominadas({ rng: seeded(1) });
  g.update(5000); assert.equal(g.state, 'ready'); assert.equal(g.press({ x: 5, h: 180 }), null);
  assert.equal(g.press({ x: g.x, h: g.h }), 'start'); assert.equal(g.touches, 0); g.update(100); assert.ok(g.h > 6);
});

test('height decides foot, knee or head', () => {
  assert.deepEqual([5, LOW, MID, HIGH].map(partAt), ['pie', 'pie', 'rodilla', 'cabeza']);
  const g = start(); assert.equal(touch(g, LOW), 'pie'); assert.ok(g.vy > 0); assert.equal(g.touches, 1); assert.equal(g.score, 1);
});

test('tapping one side sends the ball to the other', () => {
  const g = start({ rng: () => 0.5 });
  touch(g, MID, -12); assert.ok(g.vx > 10); touch(g, MID, 12); assert.ok(g.vx < -10); touch(g, MID, 0); assert.ok(Math.abs(g.vx) < 1);
});

test('the ball never leaves the screen', () => {
  const g = start(); g.h = 180; g.vy = 0; g.vx = -300;
  for (let i = 0; i < 60; i++) { g.update(16); assert.ok(g.x >= WALL - 1 && g.x <= W - WALL + 1); }
});

test('too early, too far or twice does nothing, and the next tap still works', () => {
  const g = start(); fall(g, REACH + 20); assert.equal(g.press({ x: g.x, h: g.h }), null);
  fall(g, MID); assert.equal(g.press({ x: g.x + 40, h: g.h }), null);
  assert.equal(g.press({ x: g.x, h: g.h }), 'rodilla'); assert.equal(g.press({ x: g.x, h: g.h }), null); assert.equal(g.touches, 1);
});

test('switching raises the combo to x4, repeating drops it to x1', () => {
  const g = start(), seen = [];
  for (let i = 0; i < 9; i++) { touch(g, i % 2 ? HIGH : LOW); seen.push(g.mult); }
  assert.deepEqual(seen, [1, 1, 2, 2, 3, 3, 4, 4, 4]); assert.equal(g.score, 24);
  touch(g, LOW); assert.equal(g.mult, 1); assert.equal(g.score, 25);
});

test('gold ball: swiping up does a trick once, a plain tap is safe', () => {
  const g = start(); g.gold = true; assert.equal(g.trick(), null, 'not before touching it');
  touch(g, LOW); assert.equal(g.gold, false); g.update(100);
  const name = g.trick(); assert.ok(TRICKS.includes(name)); assert.equal(g.score, 1 + 5 * 2); assert.ok(g.vy > 0); assert.equal(g.trick(), null);
  g.gold = true; touch(g, HIGH); g.update(400); assert.equal(g.trick(), null, 'too late'); assert.equal(g.state, 'play');
  touch(g, LOW); assert.equal(g.trick(), null, 'not gold'); assert.equal(g.stats().trickCount, 1);
});

test('three tricks in one game are three different ones', () => {
  const g = start(); for (let i = 0; i < 3; i++) { g.gold = true; touch(g, LOW); g.trick(); }
  assert.deepEqual(g.stats().tricks.sort(), [...TRICKS].sort());
});

test('one drop ends it', () => {
  const g = start(); for (let i = 0; i < 400; i++) g.update(16);
  assert.equal(g.state, 'over'); assert.equal(g.press({ x: g.x, h: 0 }), null); assert.equal(g.events.filter((e) => e.type === 'drop').length, 1);
});

test('faster every 10 touches up to a limit; AJ and L slower, L with a bigger target', () => {
  assert.equal(paceFor('D', 1, 9), paceFor('D', 1, 0)); assert.ok(paceFor('D', 1, 10) > paceFor('D', 1, 9));
  assert.equal(paceFor('D', 5, 9999), MAX_PACE);
  for (const n of [0, 50, 9999]) assert.ok(paceFor('D', 1, n) > paceFor('AJ', 1, n) && paceFor('AJ', 1, n) > paceFor('L', 1, n));
  assert.ok(PLAYER.L.r > PLAYER.AJ.r && PLAYER.AJ.r > PLAYER.D.r);
});

// A bot that aims with a person's error (a few pixels, up to 90 ms late) at top speed.
test('top speed can be survived, and gold keeps coming', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const rng = seeded(seed), g = createDominadas({ rng, player: 'D', level: 5 }); g.press({ x: g.x, h: g.h });
    let aim = null, golds = 0;
    for (let i = 0; i < 60000 && g.touches < 300 && g.state === 'play'; i++) {
      g.update(16); golds += g.events.splice(0).filter((e) => e.type === 'gold').length;
      if (g.vy > 0) aim = null;
      else if (g.h < 95 && !aim) aim = { wait: rng() * 90, x: g.x + (rng() * 2 - 1) * 9, h: g.h - 12 + (rng() * 2 - 1) * 9 };
      else if (aim && (aim.wait -= 16) <= 0) { if (!g.press(aim)) aim = null; }
    }
    assert.equal(g.touches, 300, `seed ${seed}`); assert.ok(golds >= 20, `golds ${golds}`);
  }
});

test('level moves one step at a time, between 1 and 5', () => {
  assert.equal(nextLevel(2, { touches: 40 }), 3); assert.equal(nextLevel(2, { touches: 20 }), 2); assert.equal(nextLevel(2, { touches: 3 }), 1);
  assert.equal(nextLevel(5, { touches: 99 }), 5); assert.equal(nextLevel(1, { touches: 0 }), 1);
});

// ---- scene ----
import { createScene, toBall } from '../src/games/dominadas/scene.js';
import { PAUSE_BTN, RESUME_BTN, END_BTN, RESUME_MS } from '../src/scenes/pause.js';
import { SPRITES } from '../src/art/sprites.js';
import { T } from '../src/data/text.js';
import { textWidth } from '../src/engine/font.js';
import { installFakeDocument, fakeCtx } from './fakeCanvas.js';

const GROUND = toBall({ x: 0, y: 0 }).h;
const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
function open({ player = 'D', best = null, level = 1 } = {}) {
  installFakeDocument();
  const log = { done: [], went: [], sounds: [] };
  const app = { sound: { play: (n) => log.sounds.push(n), crowd() {} }, scores: { best: () => best }, finish: (...a) => log.done.push(a), goTo: (...a) => log.went.push(a), progress: { level: () => level, outfit: () => null, unlockedOutfits: () => [] } };
  const s = createScene(app, 'dominadas'); s.enter({ player });
  const land = () => s.onDown({ x: s._g.x, y: GROUND - s._g.h });
  const btn = (r) => { s.onDown(mid(r)); s.onTap(mid(r)); };
  const run = (ms, draw) => { for (let t = 0; t < ms; t += 16) { s.update(16); if (draw) s.draw(fakeCtx()); } };
  return { s, log, land, btn, run };
}

test('every player can play it through; it draws all the way and finishes once', () => {
  for (const player of ['D', 'AJ', 'L']) {
    const { s, log, land } = open({ player }); s.draw(fakeCtx()); land(); assert.equal(s._g.state, 'play');
    for (let i = 0; i < 20000 && !log.done.length; i++) {
      const aim = [20, 50, 90][s._g.touches % 3];
      if (s._g.touches < 40 && s._g.inReach() && s._g.h <= aim) { const gold = s._g.gold; land(); if (gold) s.onMove({ dx: 2, dy: -20 }); }
      s.update(16); if (i % 3 === 0) s.draw(fakeCtx());
    }
    s.update(5000); s.exit();
    assert.equal(log.done.length, 1); assert.equal(log.done[0][1], player); assert.equal(log.done[0][3].touches, 40); assert.equal(log.done[0][3].tricks.length, 3);
    assert.ok(log.sounds.includes('siuuu'), 'first score is a record');
  }
});

test('a touch counts when the finger lands; a sideways or downward drag is no trick', () => {
  const { s, land } = open(); land(); fall(s._g, 50); s._g.gold = true; land(); assert.equal(s._g.touches, 1);
  s.onMove({ dx: 30, dy: -14 }); s.onMove({ dx: 0, dy: 30 }); s.onMove({ dx: 0, dy: -6 }); assert.equal(s._g.stats().trickCount, 0);
  s.onMove({ dx: 3, dy: -14 }); s.onMove({ dx: 3, dy: -40 }); s.onSwipe({ dx: 3, dy: -40 }); assert.equal(s._g.stats().trickCount, 1);
});

test('no SIUUU when the record stands', () => {
  const { log, land, run } = open({ best: { player: 'D', score: 500 } }); land(); run(6000); assert.equal(log.done.length, 1); assert.ok(!log.sounds.includes('siuuu'));
});

test('pause freezes the ball, counts down, and ending keeps score and level', () => {
  const { s, log, land, btn, run } = open({ level: 3 }); land(); run(300); btn(PAUSE_BTN);
  const h = s._g.h; run(3000, true); land(); assert.equal(s._g.h, h); btn(RESUME_BTN); run(RESUME_MS - 100, true); assert.equal(s._g.h, h); run(300); assert.notEqual(s._g.h, h);
  fall(s._g, 50); land(); btn(PAUSE_BTN); btn(END_BTN); btn(END_BTN); run(3000);
  assert.equal(log.done.length, 1); assert.equal(log.done[0][2], 1); assert.equal(log.done[0][3].level, 3);
});

test('ending before the first touch saves nothing', () => {
  const { log, btn } = open(); btn(PAUSE_BTN); btn(END_BTN); assert.deepEqual(log.done, []); assert.deepEqual(log.went, [['kidMenu', { kid: 'D' }]]);
});

test('poses keep their size, and all text fits the screen', () => {
  for (const [n, b] of [['d_kick_l', 'd'], ['d_knee', 'd'], ['d_knee_l', 'd'], ['l_knee', 'l'], ['ball_gold', 'ball']]) { assert.equal(SPRITES[n].w, SPRITES[b].w, n); assert.equal(SPRITES[n].h, SPRITES[b].h, n); }
  for (const k of Object.keys(T).filter((k) => /^(dom|tr_|pt_)/.test(k))) assert.ok(textWidth(T[k]) <= 140, k);
  for (const p of ['pie', 'rodilla', 'cabeza']) assert.ok(textWidth(T['pt_' + p]) <= 44);
});
