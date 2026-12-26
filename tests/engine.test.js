import test from 'node:test';
import assert from 'node:assert/strict';
import { fitScale, isPortrait, toLogical, W, H } from '../src/engine/screen.js';
import { classify } from '../src/engine/input.js';
import { createSceneManager } from '../src/engine/scenes.js';
import { GLYPHS, textWidth } from '../src/engine/font.js';

test('fitScale fills the phone width (fractional) without overflowing', () => {
  assert.equal(W, 144); assert.equal(H, 256);
  assert.equal(fitScale(390, 844), 390 / 144);
  assert.equal(fitScale(430, 932), 430 / 144);
  assert.equal(fitScale(1080, 1920), 7.5);
  assert.equal(fitScale(390, 500), 500 / 256);
});

test('toLogical maps client coords into logical pixels', () => {
  assert.deepEqual(toLogical(110, 220, { left: 10, top: 20 }, 2), { x: 50, y: 100 });
});

test('classify tap vs swipe', () => {
  assert.equal(classify({ x: 10, y: 10, t: 0 }, { x: 13, y: 12, t: 80 }).type, 'tap');
  const s = classify({ x: 10, y: 100, t: 0 }, { x: 40, y: 60, t: 150 });
  assert.equal(s.type, 'swipe'); assert.equal(s.dx, 30); assert.equal(s.dy, -40); assert.equal(s.dt, 150);
});

function fakeScene() {
  const s = { updates: 0, taps: 0, update() { s.updates++; }, draw() {}, onTap() { s.taps++; } };
  return s;
}

test('orientation: no update while not portrait', () => {
  assert.equal(isPortrait(390, 844), true);
  assert.equal(isPortrait(844, 390), false);
  const m = createSceneManager({ now: () => 0 }); const a = fakeScene(); m.go(a);
  m.setPortrait(false); m.update(16); assert.equal(a.updates, 0);
  m.setPortrait(true); m.update(16); assert.equal(a.updates, 1);
});

test('pause on hidden', () => {
  const m = createSceneManager({ now: () => 0 }); const a = fakeScene(); m.go(a);
  m.setHidden(true); m.update(16); assert.equal(a.updates, 0); assert.equal(m.paused, true);
  m.setHidden(false); m.update(16); assert.equal(a.updates, 1);
});

test('input lock for 300ms after scene change', () => {
  let t = 0; const m = createSceneManager({ now: () => t }); const a = fakeScene();
  m.go(a); t = 100; m.input({ type: 'tap', x: 1, y: 1 }); assert.equal(a.taps, 0);
  t = 350; m.input({ type: 'tap', x: 1, y: 1 }); assert.equal(a.taps, 1);
});

test('scene enter receives params and exit is called', () => {
  const m = createSceneManager({ now: () => 0 }); let got, exited = false;
  m.go({ enter(p) { got = p; }, exit() { exited = true; }, update() {}, draw() {} }, { k: 1 });
  m.go(fakeScene()); assert.deepEqual(got, { k: 1 }); assert.equal(exited, true);
});

test('font has every needed glyph', () => {
  for (const c of '¡¿áéíóúñÑ…ABCZabcz0123456789!?.,:-+×÷=%') assert.ok(GLYPHS[c], `missing ${c}`);
  assert.equal(textWidth('AB'), 12);
});

import { renderScale } from '../src/engine/screen.js';
test('renderScale draws at the phone\'s real pixel density, whole-number multiple', () => {
  assert.equal(renderScale(390 / 144, 3), 9);   // iPhone: 2.7 css px per game pixel x 3 = 8.1 -> 9
  assert.equal(renderScale(390 / 144, 1), 3);
  assert.equal(renderScale(1, 1), 1);
  assert.equal(renderScale(0.5, 1), 1);
  assert.ok(renderScale(10, 4) <= 12, 'capped so the canvas stays a safe size');
});

import { createGesture } from '../src/engine/input.js';
test('down/up events reach the scene and respect the input lock', () => {
  let t = 0; const m = createSceneManager({ now: () => t }); const got = [];
  m.go({ update() {}, draw() {}, onDown: (e) => got.push(e.type), onUp: (e) => got.push(e.type), onCancel: (e) => got.push(e.type) });
  m.input({ type: 'down', x: 1, y: 1 }); assert.deepEqual(got, []);
  t = 400; m.input({ type: 'down', x: 1, y: 1 }); m.input({ type: 'up', x: 1, y: 1, held: 10 }); m.input({ type: 'cancel' });
  assert.deepEqual(got, ['down', 'up', 'cancel']);
});

test('up carries held ms and comes before the tap', () => {
  const ev = []; const g = createGesture((e) => ev.push(e));
  g.down({ x: 10, y: 10, t: 1000 }); g.up({ x: 10, y: 11, t: 1250 });
  assert.deepEqual(ev.map((e) => e.type), ['down', 'up', 'tap']);
  assert.equal(ev[1].held, 250);
  g.down({ x: 10, y: 10, t: 0 }); g.cancel();
  assert.equal(ev.at(-1).type, 'cancel');
  g.up({ x: 10, y: 10, t: 5 }); assert.equal(ev.at(-1).type, 'cancel');
});

test('move events carry the offset from the start', () => {
  const ev = []; const g = createGesture((e) => ev.push(e));
  g.move({ x: 1, y: 1, t: 0 }); assert.equal(ev.length, 0);
  g.down({ x: 10, y: 50, t: 0 }); g.move({ x: 14, y: 20, t: 10 });
  assert.deepEqual([ev[1].type, ev[1].dx, ev[1].dy], ['move', 4, -30]);
});
