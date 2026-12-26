import test from 'node:test';
import assert from 'node:assert/strict';
import { createBeam, windowMs, judge, nextLevel, MOVE_POOL, PAUSE_MS } from '../src/games/beam/logic.js';

const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const kindFor = (m) => (m.input === 'side' ? m.dir : m.input);
// Do the current move right on the star (plus an offset).
function perform(g, off = 0) {
  const m = g.current(), at = g.target() + off;
  if (m.input === 'hold') { g.update(g.target() - 200); g.input('holdStart'); g.update(200 + off); g.input('holdEnd'); }
  else { g.update(at); g.input(kindFor(m)); }
  g.update(PAUSE_MS);
}

test('timing window starts ±150ms and shrinks 10ms per move to ±60ms', () => {
  assert.equal(windowMs(0), 150); assert.equal(windowMs(5), 100); assert.equal(windowMs(9), 60); assert.equal(windowMs(20), 60);
});

test('judge: perfect inside half the window, good inside it, miss outside', () => {
  assert.equal(judge(75, 150), 'perfect'); assert.equal(judge(-75, 150), 'perfect');
  assert.equal(judge(76, 150), 'good'); assert.equal(judge(150, 150), 'good');
  assert.equal(judge(151, 150), 'miss'); assert.equal(judge(-151, 150), 'miss');
});

test('routines differ between seeds and always end with ¡Aterriza!', () => {
  const a = createBeam({ rng: seeded(1) }).routine, b = createBeam({ rng: seeded(99) }).routine;
  assert.equal(a.length, 8); assert.equal(a.at(-1).name, '¡Aterriza!'); assert.equal(b.at(-1).name, '¡Aterriza!');
  assert.notDeepEqual(a.map((m) => m.name + m.dir), b.map((m) => m.name + m.dir));
  assert.equal(createBeam({ rng: seeded(1), level: 5 }).routine.length, 10);
  assert.ok(MOVE_POOL.some((m) => m.input === 'hold') && MOVE_POOL.some((m) => m.input === 'side') && MOVE_POOL.some((m) => m.input === 'up'));
});

test('move speed varies and gets quicker with level, never under 800ms', () => {
  const g = createBeam({ rng: seeded(3) }), ts = new Set();
  for (let i = 0; i < 8; i++) { ts.add(Math.round(g.targetAt(i))); assert.ok(g.targetAt(i) >= 1000 && g.targetAt(i) <= 1600); }
  assert.ok(ts.size > 3);
  const fast = createBeam({ rng: seeded(3), level: 5 });
  for (let i = 0; i < 10; i++) assert.ok(fast.targetAt(i) >= 800);
});

test('all perfect gives a perfect 10', () => {
  const g = createBeam({ rng: seeded(5) });
  while (!g.over) perform(g);
  assert.equal(g.wobbles, 0); assert.equal(g.finalMark, 10);
});

test('wrong input kind is a wobble', () => {
  const g = createBeam({ rng: seeded(5) });
  const m = g.current(); g.update(g.target());
  g.input(m.input === 'up' ? 'tap' : 'up');
  assert.equal(g.last, 'miss'); assert.equal(g.wobbles, 1);
});

test('swipe in the wrong direction is a wobble', () => {
  for (let s = 1; s < 200; s++) {
    const g = createBeam({ rng: seeded(s * 104729 + 7) });
    if (g.current().input !== 'side') continue;
    g.update(g.target()); g.input(g.current().dir === 'left' ? 'right' : 'left');
    assert.equal(g.last, 'miss'); return;
  }
  assert.fail('no side move found');
});

test('hold judged on release; a quick tap is not a hold', () => {
  for (let s = 1; s < 300; s++) {
    const g = createBeam({ rng: seeded(s * 104729 + 7) });
    if (g.current().input !== 'hold') continue;
    const t = g.target();
    g.update(t - 200); g.input('holdStart'); g.update(200); g.input('holdEnd');
    assert.equal(g.last, 'perfect');
    const h = createBeam({ rng: seeded(s * 104729 + 7) });
    h.update(t - 20); h.input('holdStart'); h.update(30); h.input('holdEnd');
    assert.equal(h.last, 'miss');
    const e = createBeam({ rng: seeded(s * 104729 + 7) });
    e.update(t - 120); e.input('tap'); assert.equal(e.last, 'miss');
    return;
  }
  assert.fail('no hold move found');
});

test('cancelled hold counts as a wobble', () => {
  for (let s = 1; s < 300; s++) {
    const g = createBeam({ rng: seeded(s * 104729 + 7) });
    if (g.current().input !== 'hold') continue;
    g.update(g.target() - 100); g.input('holdStart'); g.input('cancel');
    assert.equal(g.last, 'miss'); assert.equal(g.wobbles, 1); return;
  }
  assert.fail('no hold move found');
});

test('L gets wider windows than D', () => {
  const l = createBeam({ rng: seeded(2), player: 'L' }), d = createBeam({ rng: seeded(2), player: 'D' });
  assert.ok(l.window() > d.window());
  assert.equal(createBeam({ rng: seeded(2), player: 'AJ' }).window(), 150 * 1.2);
});

test('three misses and she falls: routine ends', () => {
  const g = createBeam({ rng: seeded(4) });
  g.input('down', 0); g.update(PAUSE_MS); // the first move waits until it is tried
  for (let i = 0; i < 2; i++) { g.update(g.target() + 1000); g.update(PAUSE_MS); }
  assert.equal(g.wobbles, 3); assert.equal(g.over, true); assert.equal(g.fell, true);
  assert.deepEqual(Object.keys(g.stats()).sort(), ['fell', 'finalMark', 'level', 'wobbles']);
});

test('nextLevel: up on 9+, down on a fall, within 1..5', () => {
  assert.equal(nextLevel(1, { finalMark: 9.5 }), 2); assert.equal(nextLevel(5, { finalMark: 10 }), 5);
  assert.equal(nextLevel(1, { fell: true }), 1); assert.equal(nextLevel(3, { fell: true }), 2);
  assert.equal(nextLevel(3, { finalMark: 7 }), 3);
});

test('the first move waits for the kid; later moves do not', () => {
  const g = createBeam({ rng: seeded(4) });
  for (let t = 0; t < 60000; t += 16) g.update(16);
  assert.equal(g.wobbles, 0); assert.equal(g.move, 0); assert.equal(g.over, false); assert.equal(g.phase, 'sweep');
  g.t = 0; g.input('down', 0); assert.equal(g.wobbles, 1, 'a wrong touch counts'); g.update(PAUSE_MS); assert.equal(g.move, 1);
  g.update(g.target() + 1000); assert.equal(g.wobbles, 2, 'the second move is not waited for');
});

test('a first hold kept too long is a wobble', () => {
  const g = createBeam({ rng: seeded(4) }); g.routine[0] = { name: 'Arabesque', input: 'hold', target: 1000 };
  g.t = 900; assert.equal(g.input('holdStart'), 'holding'); g.update(2000); assert.equal(g.wobbles, 1);
});
