// Picking a kid must always work: with a finger that slides, a second finger, a quick tap, a change of mind or a slow network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSceneManager } from '../src/engine/scenes.js';
import { attachInput } from '../src/engine/input.js';
import { createHome, PEOPLE, personRect } from '../src/scenes/home.js';
import { createStart } from '../src/scenes/start.js';
import { createPlayerPick } from '../src/scenes/playerPick.js';
import { createScoreboard } from '../src/scenes/scoreboard.js';
import { PAGE_BTN, PAGES } from '../src/scenes/pages.js';
import { GAMES, gameById } from '../src/games/index.js';
import { fakeCtx } from './fakeCanvas.js';

const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const kid = (id) => mid(personRect(PEOPLE.find((p) => p.id === id)));
function makeApp() {
  const went = [], started = [];
  return { went, started, sound: { muted: false, play() {}, toggleMute() {} }, goTo: (...a) => went.push(a), startGame: (...a) => started.push(a),
    scores: { best: () => null, top: () => [] } };
}
const scene = (extra = {}) => ({ taps: [], swipes: 0, update() {}, draw() {}, onTap(e) { this.taps.push([e.x, e.y]); }, ...extra });

test('a tap that slides a little is still a tap where there is nothing to swipe', () => {
  let t = 0; const m = createSceneManager({ now: () => t }); const a = scene(); m.go(a); t = 1000;
  m.input({ type: 'swipe', x: 30, y: 90, dx: 6, dy: 15 }); assert.deepEqual(a.taps, [[30, 90]]);
  m.input({ type: 'swipe', x: 30, y: 90, dx: 0, dy: 60 }); assert.equal(a.taps.length, 1, 'a real swipe is not a tap');
  const b = scene({ onSwipe() { this.swipes++; } }); m.go(b); t = 2000;
  m.input({ type: 'swipe', x: 30, y: 90, dx: 6, dy: 15 }); assert.equal(b.swipes, 1); assert.equal(b.taps.length, 0);
  b.tapOnly = true; m.input({ type: 'swipe', x: 30, y: 90, dx: 6, dy: 15 }); assert.equal(b.taps.length, 1, 'on the pause menu of a swipe game');
});

test('a quick tap on a new menu counts, the second half of a double tap does not', () => {
  let t = 1000; const m = createSceneManager({ now: () => t }); const b = scene();
  const open = () => { m.go(scene({ onTap() { m.go(b); } })); t += 1000; m.input({ type: 'tap', x: 40, y: 170 }); t += 120; };
  open(); m.input({ type: 'tap', x: 44, y: 172 }); assert.equal(b.taps.length, 0);
  m.input({ type: 'tap', x: 110, y: 120 }); assert.equal(b.taps.length, 1);
});

function fingers() {
  const on = {}, got = []; const area = { addEventListener: (n, f) => { on[n] = f; } };
  attachInput({ getBoundingClientRect: () => ({ left: 0, top: 0 }) }, () => 1, (e) => got.push(e), () => {}, area);
  return { got, fire: (n, id, x, y) => on[n]({ pointerId: id, clientX: x, clientY: y, preventDefault() {} }) };
}
test('a second finger resting on the phone does not lose the tap; only menus hear it', () => {
  const { got, fire } = fingers();
  fire('pointerdown', 1, 20, 120); fire('pointerdown', 2, 140, 250); fire('pointerup', 1, 21, 121);
  const e = got.find((x) => x.type === 'tap'); assert.ok(e && e.other); assert.deepEqual([e.x, e.y], [20, 120]);
  let t = 0; const m = createSceneManager({ now: () => t }); const menu = scene({ menu: true }), game = scene();
  m.go(menu); t = 1000; m.input(e); assert.equal(menu.taps.length, 1);
  m.go(game); t = 2000; m.input(e); assert.equal(game.taps.length, 0);
  m.go(menu); t = 2400; m.input({ ...e, held: 450 }); assert.equal(menu.taps.length, 1, 'it began on the screen before');
});
test('an older finger that slid away is not a tap', () => {
  const { got, fire } = fingers();
  fire('pointerdown', 1, 20, 120); fire('pointerdown', 2, 140, 250); fire('pointermove', 1, 80, 120); fire('pointerup', 1, 20, 120);
  assert.ok(!got.some((x) => x.type === 'tap'));
});

test('home: a picked kid opens in under 0.8 s, wherever the car is', () => {
  for (const id of ['D', 'AJ', 'L']) for (const wait of [0, 4100, 5000, 6000, 6700]) {
    const app = makeApp(), s = createHome(app); s.enter();
    for (let t = 0; t < wait; t += 16) s.update(16);
    s.onTap(kid(id)); assert.equal(s.chosen, id); s.draw(fakeCtx());
    let ms = 0; while (!app.went.length && ms < 3000) { s.update(16); ms += 16; }
    assert.deepEqual(app.went, [['kidMenu', { kid: id }]]); assert.ok(ms <= 800, `${id} after ${wait}: ${ms} ms`);
  }
});
test('home: you can change your mind, or tap again to go at once', () => {
  const app = makeApp(), s = createHome(app); s.enter();
  s.onTap(kid('D')); s.update(100); s.onTap(kid('L')); assert.equal(s.chosen, 'L');
  s.onTap(kid('L')); assert.deepEqual(app.went, [['kidMenu', { kid: 'L' }]]);
});
test('home: between two kids the nearest one is picked', () => {
  const app = makeApp(), s = createHome(app); s.enter();
  const c = (id) => { const r = personRect(PEOPLE.find((p) => p.id === id)); return r.x + r.w / 2; };
  const border = (c('D') + c('AJ')) / 2; s.onTap({ x: Math.ceil(border + 0.5), y: 180 }); assert.equal(s.chosen, 'AJ');
});

function starter(load) {
  const went = [], from = {}, app = { scenes: { scene: from }, progress: { tutorialSeen: () => true } };
  return { app, went, from, start: createStart(app, (n, s, p) => went.push([n, p.player]), () => ({ load, lesson: async () => null })) };
}
const mod = { createScene: () => ({}) };
test('slow game: the last kid tapped plays, once; leaving the screen cancels it', async () => {
  let open; const gate = new Promise((r) => { open = r; });
  const s = starter(async () => { await gate; return mod; });
  const a = s.start('penalty', 'D'), b = s.start('penalty', 'L'); assert.ok(s.app.loading); open(); await a; await b;
  assert.deepEqual(s.went, [['penalty', 'L']]); assert.equal(s.app.loading, null);
  let open2; const gate2 = new Promise((r) => { open2 = r; }); const z = starter(async () => { await gate2; return mod; });
  const c = z.start('penalty', 'D'); z.app.scenes.scene = {}; open2(); await c; assert.deepEqual(z.went, []);
});
test('no network: it says so, and the next tap works', async () => {
  let bad = true; const s = starter(async () => { if (bad) throw new Error('offline'); return mod; });
  await s.start('penalty', 'D'); assert.deepEqual(s.went, []); assert.ok(s.app.loading.failed);
  bad = false; await s.start('penalty', 'D'); assert.deepEqual(s.went, [['penalty', 'D']]); assert.equal(s.app.loading, null);
});

test('every kid can be picked for every game', () => {
  for (const g of GAMES.filter((x) => !x.studio)) ['D', 'AJ', 'L'].forEach((p, i) => {
    const app = makeApp(), s = createPlayerPick(app); s.enter({ gameId: g.id }); s.draw(fakeCtx());
    for (const y of [72, 130, 188]) s.onTap({ x: 26 + i * 46, y });
    assert.deepEqual(app.started, [[g.id, p], [g.id, p], [g.id, p]]);
    assert.equal(s.chosen, p); s.enter({ gameId: g.id }); assert.equal(s.chosen, null);
  });
});

test('the page button goes back on its left half', () => {
  const app = makeApp(), s = createScoreboard(app); s.enter(); const left = { x: PAGE_BTN.x + 5, y: PAGE_BTN.y + 5 }, right = { x: PAGE_BTN.x + PAGE_BTN.w - 5, y: PAGE_BTN.y + 5 };
  s.onTap(right); assert.equal(s.page, 1); s.onTap(left); assert.equal(s.page, 0); s.onTap(left); assert.equal(s.page, PAGES - 1);
});
