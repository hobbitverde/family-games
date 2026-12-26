import test from 'node:test';
import assert from 'node:assert/strict';
import { epx, shadeGrid, outlineGrid, toPixels, upgradeSprite } from '../src/art/upgrade.js';
import { fakeCtx, installFakeDocument } from './fakeCanvas.js';

const lum = (h) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11; };

test('toPixels turns palette keys into colours', () => {
  const g = toPixels(['.w', 'k.']);
  assert.equal(g[0][0], null); assert.equal(g[0][1], '#f4f4f0'); assert.equal(g[1][0], '#1a1420');
});

test('epx doubles the size and keeps corner colours', () => {
  const g = epx([['#ff0000', '#00ff00'], ['#0000ff', null]]);
  assert.equal(g.length, 4); assert.equal(g[0].length, 4);
  assert.equal(g[0][0], '#ff0000'); assert.equal(g[0][3], '#00ff00'); assert.equal(g[3][0], '#0000ff'); assert.equal(g[3][3], null);
});

test('shading: top-left edges lighter, bottom-right edges darker', () => {
  const c = '#808080'; const g = Array.from({ length: 6 }, () => Array(6).fill(c));
  const s = shadeGrid(g);
  assert.ok(lum(s[0][2]) > lum(c)); assert.ok(lum(s[5][3]) < lum(c)); assert.ok(lum(s[3][5]) < lum(c));
  assert.equal(s[2][2], c);
});

test('outline is a darker neighbour colour, never pure black', () => {
  const g = [[null, null, null], [null, '#c08040', null], [null, null, null]];
  const o = outlineGrid(g);
  assert.ok(o[0][1] && lum(o[0][1]) < lum('#c08040')); assert.notEqual(o[0][1], '#000000');
  assert.equal(o[0][0], null, 'corners stay empty');
});

test('upgradeSprite keeps logical size with double detail', () => {
  const u = upgradeSprite({ w: 8, h: 8, rows: Array(8).fill('.wwwwww.') });
  assert.equal(u.w, 8); assert.equal(u.h, 8); assert.equal(u.detail, 2);
  assert.equal(u.pixels.length, 16); assert.equal(u.pixels[0].length, 16);
});

test('bake once, and flip keeps the same box', async () => {
  const doc = installFakeDocument();
  const { drawSprite } = await import('../src/art/sprites.js');
  const s = upgradeSprite({ w: 4, h: 4, rows: Array(4).fill('wwww') });
  const ctx = fakeCtx();
  drawSprite(ctx, s, 10, 20); drawSprite(ctx, s, 10, 20, { flipX: true });
  assert.equal(doc.made, 1);
  const di = ctx.calls.filter((c) => c[0] === 'drawImage');
  assert.deepEqual(di[0].slice(2), [10, 20, 4, 4]);
  assert.deepEqual(di[1].slice(2), [0, 0, 4, 4]);
  delete globalThis.document;
});
