import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, paintSquishy, flatSize, drawSquishy, warmSquishy } from '../src/art/squishies.js';
import { installFakeDocument, fakeCtx } from './fakeCanvas.js';

const bounds = ({ rows }) => { const xs = [], ys = []; rows.forEach((r, y) => r.forEach((c, x) => { if (c) { xs.push(x); ys.push(y); } })); return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }; };

test('seven squishies, all different, never cut off, wider and lower when flat', () => {
  assert.equal(KINDS.length, 7); const seen = new Set();
  for (const k of KINDS) for (const r of [8, 26, 80]) for (const p of [0, 1]) {
    const g = paintSquishy(k, r, flatSize(p)), b = bounds(g); assert.ok(b.x0 > 0 && b.y0 > 0 && b.x1 < g.w - 1 && b.y1 < g.h - 1, `${k} ${r} ${p}`);
    for (const c of g.rows.flat()) assert.ok(c === null || /^#[0-9a-f]{6}$/.test(c)); if (p) { const n = bounds(paintSquishy(k, r)); assert.ok(b.w > n.w && b.h < n.h, k); }
    seen.add(JSON.stringify(g.rows));
  }
  assert.equal(seen.size, 42);
});
test('each picture is painted once', () => {
  const doc = installFakeDocument(); let n = 0; while (warmSquishy('cat', 33)) n++; assert.equal(n, 13); assert.equal(doc.made, 13);
  for (let p = 0.4; p <= 1; p += 0.05) drawSquishy(fakeCtx(), 'cat', 10, 10, 33, { p, mood: 'closed' }); assert.equal(doc.made, 13);
});
