import test from 'node:test';
import assert from 'node:assert/strict';
import { createMerge, BOX, RADIUS, POINTS, PARTY, GAME_MS, COOL_MS, SPILL_MS } from '../src/games/merge/logic.js';

const run = (g, ms, each = () => {}) => { for (let t = 0; t < ms; t += 16) { each(t); g.update(16); } };
const seeded = (n) => { let s = n * 7919 * 1013; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
const inside = (g, tag) => { for (const b of g.bodies) { assert.ok(Number.isFinite(b.x + b.y), tag); assert.ok(b.x >= BOX.left + b.r - 0.01 && b.x <= BOX.right - b.r + 0.01 && b.y <= BOX.floor - b.r + 0.01, tag); } };

test('two of the same become the next one, in between, and pay', () => {
  for (let k = 0; k < 6; k++) {
    const g = createMerge({ noClock: true }); g.put(k, 60, BOX.floor - RADIUS[k]); g.put(k, 60 + RADIUS[k] * 1.9, BOX.floor - RADIUS[k]); run(g, 600);
    assert.deepEqual(g.bodies.map((b) => b.kind), [k + 1]); assert.equal(g.score, POINTS[k + 1]); assert.equal(g.merges, 1); assert.equal(g.best, k + 1);
    assert.ok(Math.abs(g.bodies[0].x - (60 + RADIUS[k] * 0.95)) < 8); assert.ok(g.found.has(k + 1));
  }
});
test('different ones never merge; two unicorns are a party', () => {
  const g = createMerge({ noClock: true }); g.put(1, 60, 200); g.put(2, 62, 170); run(g, 3000); assert.equal(g.merges, 0); assert.equal(g.bodies.length, 2);
  const u = createMerge({ noClock: true }); u.put(6, 45, 196); u.put(6, 92, 196); run(u, 600); assert.equal(u.bodies.length, 0); assert.equal(u.score, PARTY); assert.ok(u.events.some((e) => e.type === 'party'));
});
test('quick chains pay more, up to x4, and a break starts again', () => {
  const g = createMerge({ noClock: true }); const pair = (n = 0) => { g.put(0, 30 + n, 213); g.put(0, 43 + n, 213); const s = g.score; run(g, 200); const e = g.events.at(-1); for (const b of [...g.bodies]) g.bodies.splice(0, 1); return [e.chain, g.score - s]; };
  assert.deepEqual([pair(), pair(), pair(), pair(), pair()], [[1, 2], [2, 4], [3, 6], [4, 8], [4, 8]]); run(g, 1500); assert.deepEqual(pair(), [1, 2]);
});
test('aim stays in the box; one drop at a time; only the three small ones come', () => {
  const g = createMerge({ noClock: true, rng: seeded(5) }); const seen = new Set();
  for (const x of [-50, 0, 144, 500]) { g.aim(x); const r = RADIUS[g.held]; assert.ok(g.aimX >= BOX.left + r && g.aimX <= BOX.right - r); }
  assert.ok(g.drop()); assert.equal(g.drop(), false); run(g, COOL_MS + 16); assert.ok(g.drop());
  for (let i = 0; i < 300; i++) { seen.add(createMerge({ rng: seeded(i + 1) }).held); } assert.deepEqual([...seen].sort(), [0, 1, 2]);
});
test('equal ones resting side by side always find each other', () => {
  for (let s = 1; s < 40; s++) { const g = createMerge({ noClock: true, rng: seeded(s) }), r = seeded(s); for (let i = 0; i < 12; i++) { g.aim(14 + r() * 116); g.drop(); run(g, 450); } run(g, 3000);
    const b = g.bodies; for (const p of b) for (const q of b) if (p !== q && p.kind === q.kind) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > p.r + q.r, `seed ${s}`); }
});
test('a full pile comes to rest, without sinking into each other', () => {
  const g = createMerge({ noClock: true }), order = [5, 4, 5, 3, 4, 2, 3, 1, 5, 2, 4, 0, 3, 1, 2, 0]; // neighbours may merge; what is left must be calm
  order.forEach((k, i) => { g.put(k, 30 + (i * 37) % 90, 70); run(g, 350); }); if (g.state === 'play') run(g, 1200);
  const calm = createMerge({ noClock: true }); for (let i = 0; i < 9; i++) { calm.put([5, 3, 4, 2, 1, 3, 0, 2, 1][i], [34, 70, 110, 90, 60, 40, 100, 118, 30][i], 90 + i); run(calm, 400); } run(calm, 4000);
  const at = calm.bodies.map((b) => [b.x, b.y]); let most = 0; run(calm, 2000, () => calm.bodies.forEach((b, i) => { most = Math.max(most, Math.hypot(b.x - at[i][0], b.y - at[i][1])); })); assert.ok(most < 0.6, `moved ${most}`);
  for (const a of calm.bodies) for (const b of calm.bodies) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > (a.r + b.r) * 0.85);
  inside(calm);
});
const MIX = [5, 3, 4, 2, 6, 1, 3, 5, 0, 4, 2];
const fill = (g, i) => g.put(MIX[i % MIX.length], [40, 104, 72, 118, 26][i % 5], 40);
test('a full box: L goes on with an empty one and all the points, D and AJ are done', () => {
  for (const player of ['L', 'AJ', 'D']) {
    const g = createMerge({ player, noClock: true }); g.score = 50; for (let i = 0; i < 300 && g.state === 'play'; i++) { fill(g, i); run(g, 300); }
    if (player !== 'L') { assert.ok(g.over, player); assert.equal(g.events.at(-1).why, 'full'); continue; }
    assert.equal(g.over, false); assert.ok(g.spills > 0); assert.ok(g.score >= 50); const s = g.score; if (g.state === 'spill') { run(g, SPILL_MS); assert.equal(g.score, s); } assert.equal(g.state, 'play'); assert.equal(g.bodies.length, 0); assert.ok(g.canDrop());
  }
});
test('falling past the rim is not a full box', () => { const g = createMerge({ player: 'D', noClock: true }); for (let i = 0; i < 4; i++) { g.aim(20 + i * 30); g.drop(); run(g, 1500); assert.equal(g.filling, false); } assert.equal(g.over, false); });
test('dropping as fast as possible for the whole game, every kid', () => {
  for (const player of ['L', 'AJ', 'D']) for (let s = 1; s < 8; s++) {
    const g = createMerge({ player, rng: seeded(s) }), r = seeded(s + 50); let ends = 0, most = 0;
    run(g, GAME_MS + 20000, () => { if (g.canDrop()) { g.aim(r() * 144); g.drop(); } if (g.state === 'play') inside(g, `${player} ${s}`); most = Math.max(most, g.bodies.length); ends += g.events.splice(0).filter((e) => e.type === 'over').length; });
    assert.ok(g.over); assert.equal(ends, 1); assert.ok(most < 60); assert.ok(g.score > 50); if (player === 'L') assert.equal(g.timeLeft, 0);
  }
});
test('no tap is lost: letting go too soon drops it as soon as it can, where the finger was', () => {
  for (const gap of [250, 350]) {
    const g = createMerge({ noClock: true, rng: seeded(3) }), want = [], got = [];
    for (let i = 0; i < 10; i++) { const x = 30 + (i * 41) % 84; g.aim(x); want.push(x); g.release(); run(g, gap); for (const e of g.events.splice(0)) if (e.type === 'drop') got.push(e.x); }
    run(g, COOL_MS * 3); for (const e of g.events.splice(0)) if (e.type === 'drop') got.push(e.x);
    assert.equal(g.drops, 10, `every ${gap} ms`); assert.deepEqual(got, want);
  }
});
test('a waiting drop does not move the squishy under the finger, and a tipped box forgets it', () => {
  const g = createMerge({ noClock: true }); g.aim(40); g.release(); g.aim(60); assert.equal(g.release(), false); g.aim(100); run(g, COOL_MS + 32);
  assert.equal(g.drops, 2); assert.equal(g.aimX, 100);
  const s = createMerge({ noClock: true }); for (let i = 0; i < 300 && s.state === 'play'; i++) { fill(s, i); run(s, 300); } assert.equal(s.state, 'spill');
  const n = s.drops; s.release(); run(s, SPILL_MS + 500); assert.equal(s.drops, n);
});
