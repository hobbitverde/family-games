import test from 'node:test';
import assert from 'node:assert/strict';
import { createPenalty, reactionMs, resolveShot, shotX, shotFromSwipe, zoneOf, chooseDive, nextLevel, FLIGHT_MS, RESULT_MS, ROUND_MS } from '../src/games/penalty/logic.js';

const play = (g, swipe) => { const ok = g.shoot(swipe); g.update(FLIGHT_MS); g.update(RESULT_MS); return ok; };
const rngConst = (v) => () => v;
const playAll = (g, swipe) => { g.shoot(swipe); g.update(FLIGHT_MS); g.update(RESULT_MS); g.update(ROUND_MS); };

test('keeper reaction: 700ms, 40ms quicker per goal, floor 250', () => {
  assert.equal(reactionMs(0), 700); assert.equal(reactionMs(10), 300);
  assert.equal(reactionMs(11), 260); assert.equal(reactionMs(30), 250);
});

test('shot into an empty corner with the keeper diving the other way scores', () => {
  assert.equal(resolveShot(0.1, 0.9, 0), 'goal');
  assert.equal(resolveShot(0.9, 0.1, 15), 'goal');
});

test('shot straight at the keeper is saved; outside the posts is wide', () => {
  assert.equal(resolveShot(0.5, 0.5, 0), 'save');
  assert.equal(resolveShot(1.1, 0.5, 0), 'wide');
  assert.equal(resolveShot(-0.05, 0.5, 0), 'wide');
});

test('swipe aim: sideways moves the shot, curve bends it', () => {
  assert.equal(shotX({ dx: 0, curve: 0 }), 0.5);
  assert.ok(shotX({ dx: -30, curve: 0 }) < 0.5);
  assert.ok(shotX({ dx: 0, curve: 1 }) > 0.5);
});

test('a downward swipe is ignored', () => {
  const g = createPenalty(rngConst(0.99));
  assert.equal(g.shoot({ dx: 0, dy: 30, curve: 0 }), false);
  assert.equal(g.state, 'aim');
});

test('losing the quarter-final ends the cup', () => {
  // rng 0 => keeper always guesses the shot exactly and the rival always scores
  const g = createPenalty(rngConst(0));
  for (let i = 0; i < 5; i++) playAll(g, { dx: 0, dy: -40 });
  assert.equal(g.over, true); assert.equal(g.stats().roundsWon, 0);
  assert.equal(g.shoot({ dx: 0, dy: -40, curve: 0 }), false);
});

test('goals score 1, plus a +1 streak bonus from the 3rd goal in a row', () => {
  // rng 0.99 => keeper guesses wrong, dives to the far right; shoot left
  const g = createPenalty(rngConst(0.99));
  for (let i = 0; i < 3; i++) play(g, { dx: -25, dy: -40, curve: 0 });
  assert.equal(g.goals, 3); assert.equal(g.score, 4);
});

import { curveFromPath } from '../src/games/penalty/logic.js';
test('curveFromPath: straight is 0, bowing right is positive, capped at 1', () => {
  const s = { x: 70, y: 200 }, e = { x: 70, y: 150 };
  assert.equal(curveFromPath([s, { x: 70, y: 175 }, e]), 0);
  assert.ok(curveFromPath([s, { x: 76, y: 175 }, e]) > 0);
  assert.ok(curveFromPath([s, { x: 64, y: 175 }, e]) < 0);
  assert.equal(curveFromPath([s, { x: 120, y: 175 }, e]), 1);
  assert.equal(curveFromPath([]), 0);
});

test('top-row full-power shot goes over the bar', () => {
  const s = shotFromSwipe({ dx: 0, dy: -140, path: [] });
  assert.ok(s.h >= 0.5); assert.ok(s.power >= 0.95);
  assert.equal(resolveShot(0.2, 0.8, 0, { h: s.h, power: s.power }), 'over');
  assert.equal(resolveShot(0.2, 0.8, 0, { h: 0.6, power: 0.7 }), 'goal');
});

test('swipe reads height and power', () => {
  const low = shotFromSwipe({ dx: 0, dy: -30, path: [] }), high = shotFromSwipe({ dx: 0, dy: -90, path: [] });
  assert.ok(low.h < 0.5 && high.h >= 0.5);
  assert.equal(low.power, 0.3);
  assert.equal(zoneOf(0.1, 0.2), 0); assert.equal(zoneOf(0.9, 0.8), 5);
});

test('keeper reaches less in the top corners and more on soft shots', () => {
  assert.equal(resolveShot(0.62, 0.5, 0, { h: 0, power: 0.8 }), 'save');
  assert.equal(resolveShot(0.62, 0.5, 0, { h: 0.7, power: 0.8 }), 'goal');
  assert.equal(resolveShot(0.66, 0.5, 0, { h: 0, power: 0.8 }), 'goal');
  assert.equal(resolveShot(0.66, 0.5, 0, { h: 0, power: 0.4 }), 'save');
});

test('escuadra goal scores a bonus', () => {
  const g = createPenalty(rngConst(0.99)); // keeper dives far right, rival misses
  playAll(g, { dx: -30, dy: -80 }); // top left, medium power
  assert.equal(g.outcome, 'goal'); assert.equal(g.stats().escuadras, 1); assert.equal(g.score, 2);
});

test('keeper learns a favourite zone', () => {
  let seed = 7; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rate = (history) => {
    let n = 0;
    for (let i = 0; i < 600; i++) { const d = chooseDive({ x: 0.15, history, round: 1, level: 2, goals: 0, rng }).dive; if (d > 2 / 3) n++; }
    return n / 600;
  };
  const fresh = rate([]), learned = rate([2, 2, 2, 2, 2, 2]);
  assert.ok(learned > fresh + 0.1, `learned ${learned} vs fresh ${fresh}`);
});

test('cup: winning 3 rounds sets cupWon', () => {
  const g = createPenalty(rngConst(0.99));
  for (let i = 0; i < 15 && !g.over; i++) playAll(g, { dx: -25, dy: -40 });
  const st = g.stats();
  assert.equal(st.roundsWon, 3); assert.equal(st.cupWon, true); assert.equal(g.over, true);
  assert.ok(g.score >= 15 + 15);
});

test('sudden death resolves a tie', () => {
  // keeper: always wrong when rng high; rival: scripted to tie 5-5 then miss
  const seq = []; let i = 0;
  const g = createPenalty({ rng: () => (seq.length ? seq.shift() : 0.99), rivalKick: () => (i++ < 5) });
  for (let k = 0; k < 6; k++) playAll(g, { dx: -25, dy: -40 });
  assert.equal(g.stats().roundsWon, 1); assert.equal(g.round, 1);
});

test('L gets a smaller keeper reach than D', () => {
  assert.equal(resolveShot(0.62, 0.5, 0, { reachMul: 1 }), 'save');
  const gL = createPenalty({ rng: rngConst(0.5), player: 'L' }), gD = createPenalty({ rng: rngConst(0.5), player: 'D' });
  assert.ok(gL.reachMul < gD.reachMul);
  assert.equal(resolveShot(0.62, 0.5, 0, { reachMul: gL.reachMul }), 'goal');
});

test('nextLevel moves within 1..5', () => {
  assert.equal(nextLevel(1, { roundsWon: 0 }), 1);
  assert.equal(nextLevel(2, { roundsWon: 0 }), 1);
  assert.equal(nextLevel(5, { cupWon: true, roundsWon: 3 }), 5);
  assert.equal(nextLevel(2, { roundsWon: 2 }), 3);
  assert.equal(nextLevel(2, { roundsWon: 1 }), 2);
});

// ---- scene: readable text and kick marks ----
import { createScene as penScene } from '../src/games/penalty/scene.js';
import { installFakeDocument as fakeDoc, paintCtx } from './fakeCanvas.js';
import { T } from '../src/data/text.js';
import { textWidth } from '../src/engine/font.js';
const penOpen = () => { fakeDoc(); const app = { sound: { play() {} }, progress: { level: () => 1, outfit: () => null, unlockedOutfits: () => [] } }; const s = penScene(app, 'penalty'); s.enter({ player: 'D' }); return s; };
const paint = (s) => { const c = paintCtx(); s.draw(c); return c.rects; };
const onStrip = (rects, y, color) => { const i = rects.findIndex((r) => r.x === 0 && r.w === 144 && r.h === 13 && r.y === y - 3 && r.color === 'rgba(26,20,32,0.78)'); return i >= 0 && rects.slice(i).some((r) => r.color === color && r.y >= y && r.y < y + 7); };

test('every hint and the keeper warning sit on a dark strip, above the ball', () => {
  const s = penOpen(), r = paint(s);
  for (const [y, c] of [[160, '#ffffff'], [173, '#f8d84a'], [186, '#9ad8f8']]) { assert.ok(onStrip(r, y, c), `hint ${y}`); assert.ok(y - 3 + 13 <= 196); }
  s.game.readsYou = true; assert.ok(onStrip(paint(s), 96, '#ff8a8a'), 'warning');
});

test('goals and misses differ in shape, not only in colour; round names stay clear of them', () => {
  const s = penOpen(); s.game.mine = [true, false];
  const white = (x) => paint(s).filter((r) => r.color === '#ffffff' && r.w === 1 && r.h === 1 && r.x >= x && r.x < x + 7 && r.y >= 14 && r.y < 21).map((r) => `${r.x - x},${r.y}`).sort().join(' ');
  assert.ok(white(46).length && white(54).length); assert.notEqual(white(46), white(54));
  for (const k of ['cuartos', 'semis', 'finalBar']) assert.ok(141 - textWidth(T[k]) >= 46 + 6 * 8, k);
  assert.ok(T.points === 'Puntos' && !('goals' in T));
});
