import test from 'node:test';
import assert from 'node:assert/strict';
import { createApachurra, timing, FEEL, TYPES, GAME_MS, LATE_OK } from '../src/games/apachurra/logic.js';
import { KINDS } from '../src/art/squishies.js';

const run = (g, ms) => { for (let t = 0; t < ms; t += 10) g.update(10); };
const make = (player = 'L', o = {}) => createApachurra({ player, noClock: true, ...o });
const heart = (g, p = 'L') => { g.press(); run(g, timing(p, g.kind).flat + 50); const r = g.release(); run(g, 1100); return r; };

test('the glow lasts longest for L and shortest for D; three feels, all used', () => {
  for (const k of KINDS) { const [l, a, d] = ['L', 'AJ', 'D'].map((p) => timing(p, k).glow); assert.ok(l > a && a > d && d >= 380, k); }
  assert.deepEqual(new Set(KINDS.map((k) => FEEL[k])), new Set(Object.keys(TYPES)));
});
test('letting go in the glow is a heart, also a moment after it; early and late still pay', () => {
  for (const player of ['L', 'AJ', 'D']) for (const k of KINDS) {
    const t = timing(player, k), at = (ms) => { const g = make(player, { queue: [k] }); g.press(); run(g, ms); const how = g.release() || g.last; return [how, g.score]; };
    assert.deepEqual(at(t.flat - 20), ['early', 2]); assert.deepEqual(at(0), ['early', 2]);
    assert.deepEqual(at(t.flat + 10), ['heart', 10]); assert.deepEqual(at(t.flat + t.glow + LATE_OK - 20), ['heart', 10]); assert.deepEqual(at(t.flat + t.glow + LATE_OK + 20), ['late', 2]);
  }
});
test('the combo grows every three hearts, up to x4, and starts again after a miss', () => {
  const g = make(), got = []; for (let i = 0; i < 12; i++) { assert.equal(heart(g), 'heart'); got.push(g.combo); }
  assert.deepEqual(got, [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4]); assert.equal(g.score, 30 + 60 + 90 + 120); assert.equal(g.stats().bestStreak, 12);
  const s = g.score; g.press(); g.release(); assert.equal(g.combo, 1); assert.equal(g.score, s + 2); assert.equal(g.hearts, 12); assert.equal(g.stats().bestStreak, 12);
});
test('an interrupted squeeze costs nothing', () => {
  const g = make(); for (let i = 0; i < 3; i++) heart(g); const k = g.kind; g.press(); run(g, 300); g.cancel();
  assert.deepEqual([g.state, g.kind, g.combo, g.flat, g.glowing], ['wait', k, 2, 0, false]); assert.equal(g.release(), null); assert.ok(g.press());
});
test('every squishy comes once in seven, never twice in a row', () => {
  let s = 7; const g = make('L', { rng: () => (s = (s * 16807) % 2147483647) / 2147483647 }), all = []; for (let i = 0; i < 70; i++) { all.push(g.kind); assert.equal(g.queue.length >= 3, true); g.press(); g.release(); run(g, 1100); }
  for (let i = 0; i < 70; i += 7) assert.equal(new Set(all.slice(i, i + 7)).size, 7); for (let i = 1; i < 70; i++) assert.notEqual(all[i], all[i - 1]);
});
test('60 seconds, over once, also with a finger still down; pressing while it puffs does nothing', () => {
  const g = createApachurra({ player: 'L' }); g.press(); g.release(); assert.equal(g.press(), false); let ends = 0;
  for (let t = 0; t < GAME_MS + 5000; t += 16) { g.press(); g.update(16); ends += g.events.splice(0).filter((e) => e.type === 'over').length; } assert.equal(ends, 1); assert.ok(g.over); assert.equal(g.press(), false); assert.equal(g.release(), null);
});

// --- the scenes of both squishy games ---
import { installFakeDocument, fakeCtx } from './fakeCanvas.js';
import { PAUSE_BTN } from '../src/scenes/pause.js';
import * as squeeze from '../src/games/apachurra/scene.js';
import * as merge from '../src/games/merge/scene.js';
import { W, H } from '../src/engine/screen.js';
import { T } from '../src/data/text.js';
import { textWidth } from '../src/engine/font.js';
function open(mod, id, player = 'L') {
  installFakeDocument(); const done = [];
  const app = { sound: { play() {}, suspend() {}, resume() {} }, finish: (...a) => done.push(a), goTo() {}, progress: { level: () => 1, outfit: () => null, unlockedOutfits: () => [] } };
  const s = mod.createScene(app, id); s.enter({ player }); return { s, done, run: (ms) => { for (let t = 0; t < ms; t += 16) { s.update(16); s.draw(fakeCtx()); } } };
}
const P = { x: 72, y: 150 }, onPause = { x: PAUSE_BTN.x + 5, y: PAUSE_BTN.y + 5 };
test('squeezing: a locked phone or a second finger on pause drops the squeeze, not the combo', () => {
  for (const stop of [(s) => s.onResume(), (s) => s.onCancel(), (s) => s.onDown(onPause)]) { const { s, run } = open(squeeze, 'apachurra'), g = s.game; g.combo = 3; s.onDown(P); run(300); assert.equal(g.state, 'hold'); stop(s); s.onUp(P); assert.equal(g.state, 'wait'); assert.equal(g.combo, 3); assert.equal(g.score, 0); }
});
test('merge: the finger aims, lifting drops there; a lost touch drops nothing', () => {
  const { s, run } = open(merge, 'merge'), g = s.game; s.onDown({ x: 30, y: 150 }); s.onMove({ x: 100, y: 150 }); s.onUp({ x: 100, y: 150 }); assert.equal(g.drops, 1); assert.equal(g.bodies[0].x, 100); run(600);
  s.onDown(P); s.onCancel(); s.onUp(P); s.onDown(P); s.onResume(); s.onUp(P); s.onUp(P); s.onDown(P); s.onDown(onPause); s.onUp(onPause); assert.equal(g.drops, 1);
});
test('both finish once, for every kid, while a kid mashes the screen', () => {
  for (const [mod, id] of [[merge, 'merge'], [squeeze, 'apachurra']]) for (const player of ['L', 'AJ', 'D']) {
    const { s, done } = open(mod, id, player); for (let t = 0; t < 130000; t += 16) { const p = { x: 30 + t % 100, y: 120 }; if (t % 160 === 0) s.onDown(p); if (t % 160 === 80) { s.onUp(p); s.onTap(p); } s.update(16); if (t % 1600 === 0) s.draw(fakeCtx()); }
    assert.equal(done.length, 1, id + player); assert.equal(done[0][0], id); assert.ok(done[0][2] > 0);
  }
});
test('squishy cards and words fit', () => {
  for (const [mod, n] of [[merge, 7], [squeeze, 3]]) for (let i = 0; i < n; i++) { const c = mod.CARD(i); assert.ok(c.x >= 2 && c.x + c.w <= W && c.y + c.h <= H); if (i) assert.ok(c.x >= mod.CARD(i - 1).x + mod.CARD(i - 1).w); }
  for (const k of ['sqDrop', 'sqHold', 'sqFull', 'sqParty', 't_merge', 't_apachurra']) assert.ok(textWidth(T[k]) <= 140, k);
});
test('a finger that comes down while one puffs up squeezes the next one, unless it was lifted', () => {
  for (const lift of [false, true]) { const { s, run } = open(squeeze, 'apachurra'), g = s.game; s.onDown(P); s.onUp(P); run(100); assert.equal(g.state, 'puff'); s.onDown(P); if (lift) s.onUp(P); for (let i = 0; i < 100 && g.state === 'puff'; i++) s.update(16); assert.equal(g.state, lift ? 'wait' : 'hold'); if (!lift) { run(200); assert.ok(g.flat > 0); } }
});
async function tutorial(id, n, player = 'L') {
  installFakeDocument(); const { createTutorial } = await import('../src/scenes/tutorial.js'), { STEPS } = await import(`../src/games/${id}/lesson.js`);
  const s = createTutorial({ sound: { play() {} }, progress: { markTutorial() {}, outfit: () => null, unlockedOutfits: () => [] }, startGame() {} }); s.enter({ gameId: id, player, steps: [STEPS[n]], mod: id === 'merge' ? merge : squeeze });
  const run = (ms, end = () => false) => { for (let t = 0; t < ms && !end(); t += 16) s.update(16); }; run(20000, () => s.phase === 'try'); return { s, run };
}
test('tutorial help shows the squishy, not an empty room', async () => {
  const { s, run } = await tutorial('apachurra', 0); for (let i = 0; i < 2; i++) { run(500); s.onDown(P); run(100); s.onUp(P); s.onTap(P); run(100); run(2000, () => s.phase === 'try'); } run(3000); assert.ok(s.helping); assert.equal(s.game.state, 'wait'); assert.ok(s.game.since > 220);
});
test('merge tutorial: a kid who never stops dropping still gets on', async () => {
  for (const player of ['L', 'D']) for (const n of [0, 1]) { const { s, run } = await tutorial('merge', n, player); let ok = false; const p = { x: 110, y: 150 }; for (let i = 0; i < 400 && !ok; i++) { s.onDown(p); s.onUp(p); s.onTap(p); run(450); ok = s.phase === 'good' || s.phase === 'end'; if (n === 1 && s.phase === 'oops') ok = true; } assert.ok(ok, `${player} ${n}`); }
});
