import test from 'node:test';
import assert from 'node:assert/strict';
import { createFx, breath, drawShadow } from '../src/art/fx.js';
import * as BG from '../src/art/backgrounds.js';
import { fakeCtx, installFakeDocument } from './fakeCanvas.js';

test('a burst adds particles and they fade away within 1.5s', () => {
  const fx = createFx(() => 0.5);
  fx.burst(50, 50, 'dust', 6); fx.burst(60, 60, 'sparkle', 4);
  assert.equal(fx.count, 10);
  for (let i = 0; i < 30; i++) fx.update(50);
  assert.equal(fx.count, 0);
});

test('breathing alternates between 0 and -0.5 over 1.6s', () => {
  const seen = new Set(); for (let t = 0; t < 1600; t += 100) seen.add(breath(t, 0));
  assert.deepEqual([...seen].sort(), [-0.5, 0]);
  assert.notEqual(breath(0, 0), breath(800, 0));
});

test('home background and shadows draw without errors', () => {
  const ctx = fakeCtx();
  BG.drawHomeBg(ctx, 1234); drawShadow(ctx, 50, 100, 14);
  const fx = createFx(); fx.burst(10, 10, 'heart', 2); fx.draw(ctx);
  assert.ok(ctx.calls.length > 50);
});

test('every scene background exists and draws on the fake ctx', () => {
  for (const name of ['drawStadium', 'drawTrack', 'drawGym', 'drawChalkboard', 'drawStage', 'drawPlayroom', 'drawMenuBg']) {
    assert.equal(typeof BG[name], 'function', name);
    const ctx = fakeCtx(); BG[name](ctx, 500, '#20203a');
    assert.ok(ctx.calls.length > 20, `${name} draws`);
  }
});

test('backgrounds depend only on the scene time t', () => {
  const a = fakeCtx(), b = fakeCtx();
  BG.drawStadium(a, 900); BG.drawStadium(b, 900);
  assert.deepEqual(a.calls, b.calls);
});

test('star bursts exist for right answers', () => {
  installFakeDocument();
  const fx = createFx(() => 0.3); fx.burst(10, 10, 'star', 5);
  assert.equal(fx.count, 5);
  const ctx = fakeCtx(); fx.draw(ctx); assert.ok(ctx.calls.length > 0);
});

test('background static layers are baked once and frames stay cheap', () => {
  const doc = installFakeDocument();
  const names = ['drawHomeBg', 'drawStadium', 'drawTrack', 'drawGym', 'drawChalkboard', 'drawStage', 'drawPlayroom', 'drawMenuBg'];
  for (const n of names) BG[n](fakeCtx(), 100, '#5a2a7a');
  const made = doc.made;
  for (const n of names) {
    const ctx = fakeCtx(); BG[n](ctx, 5000, '#5a2a7a');
    const fills = ctx.calls.filter((c) => c[0] === 'fillRect').length;
    assert.ok(fills < 800, `${n} uses ${fills} fillRects per frame`);
  }
  assert.equal(doc.made, made, 'no new canvases after the first frame');
});

test('penalty box arc stays clear of the first-shot hint text (y 160)', () => {
  const { cy, ry } = BG.PEN_ARC;
  assert.ok(cy + ry + 2 <= 318, `arc bottom at fine y ${cy + ry + 2}`);
});
