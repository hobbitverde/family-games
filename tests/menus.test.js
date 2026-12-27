import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDocument, paintCtx } from './fakeCanvas.js';
import { GAMES, gameById } from '../src/games/index.js';
import { CHALLENGES } from '../src/data/challenges.js';
import { STICKERS } from '../src/data/stickers.js';
import { OUTFITS } from '../src/data/outfits.js';
import { T } from '../src/data/text.js';
import { textWidth } from '../src/engine/font.js';
import { W, H } from '../src/engine/screen.js';
import { BACK } from '../src/scenes/ui.js';
import { createHome, RETO_BOX, retoTitle, L_LINES } from '../src/scenes/home.js';
import { createKidMenu, gameRect, KID_DOT, menuTitle, NAME_Y, PICTURE } from '../src/scenes/kidMenu.js';
import { createPlayerPick } from '../src/scenes/playerPick.js';
import { createBalletPick, DOT } from '../src/scenes/balletPick.js';
import { createScoreboard } from '../src/scenes/scoreboard.js';
import { createStickerBook } from '../src/scenes/stickers.js';
import { createResults, AGAIN, MORE, HOME, READY_MS, stickerRect } from '../src/scenes/results.js';
import { createProgress, PLAYERS } from '../src/core/progress.js';
import { createScores } from '../src/core/scores.js';

installFakeDocument();
const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
const inside = (r) => r.x >= 0 && r.y >= 0 && r.x + r.w <= W && r.y + r.h <= H;
function makeApp() {
  const log = { went: [], mutes: 0 };
  return { log, sound: { play() {}, toggleMute() { log.mutes++; } }, progress: createProgress(null), scores: createScores(null), goTo: (...a) => log.went.push(a), startGame: (...a) => log.went.push(a) };
}
const paint = (s) => { const c = paintCtx(); s.draw(c); return c.rects; };

test('the challenge names its game, fits its box, and opens that game', () => {
  for (const c of CHALLENGES) {
    assert.ok(textWidth(retoTitle(c)) <= RETO_BOX.w - 12, retoTitle(c)); assert.ok(textWidth(T[c.textKey]) + textWidth('★999>') <= RETO_BOX.w - 12, c.id);
    for (const done of [false, true]) {
      const app = makeApp(); app.progress.markTutorial('beam', 'AJ'); app.progress.daily = () => ({ challenge: c, done, streak: 0, stars: 0 });
      const s = createHome(app); s.enter(); s.draw(paintCtx()); s.onTap(mid(RETO_BOX)); assert.deepEqual(app.log.went, [c.gameId === 'taller' ? ['taller', 'AJ', { from: 'home' }] : ['playerPick', { gameId: c.gameId, from: 'home' }]]);
    }
  }
  const app = makeApp(), s = createHome(app); s.enter(); s.onTap({ x: 134, y: 8 }); assert.equal(app.log.mutes, 1); assert.deepEqual(app.log.went, []);
  for (const l of [T.retoAsk, ...L_LINES]) { assert.ok(!l.includes('!!'), l); for (const part of l.split(/[.!?]\s/)) assert.ok(part.split('¡').length <= 2, l); }
});

test('back says where it goes', () => {
  const label = (s, p) => { s.enter(p); return s.back; };
  const app = makeApp();
  assert.equal(label(createPlayerPick(app), { gameId: 'penalty' }), T.atras); assert.equal(label(createBalletPick(app), { gameId: 'ballet', player: 'L' }), T.atras);
  for (const [make, p] of [[createKidMenu, { kid: 'D' }], [createScoreboard, {}], [createStickerBook, {}]]) assert.equal(label(make(app), p), T.back);
  for (const t of [T.atras, T.back]) assert.ok(textWidth(t) <= BACK.w - 3);
});

test('results: again, more games, home; stickers all in view', () => {
  const all = [AGAIN, MORE, HOME];
  all.forEach((a, i) => { assert.ok(inside(a) && a.h >= 22); all.slice(i + 1).forEach((b) => assert.ok(apart(a, b))); });
  assert.ok(textWidth(T.again) <= AGAIN.w - 4 && textWidth(T.more) <= MORE.w - 4 && textWidth(T.home) <= HOME.w - 4);
  const bubble = { x: 0, y: 128, w: W, h: 18 };
  for (let n = 1; n <= 4; n++) { const r = Array.from({ length: n }, (_, i) => stickerRect(i, n)); r.forEach((a, i) => { assert.ok(inside(a)); assert.equal(a.y, 93); assert.ok(apart(a, bubble)); r.slice(i + 1).forEach((b) => assert.ok(apart(a, b))); }); }
  for (const g of GAMES) {
    const app = makeApp(), s = createResults(app), mine = STICKERS.filter((x) => x.gameId === g.id).map((x) => x.id);
    s.enter({ gameId: g.id, player: 'AJ', score: 5, newStickers: mine, dailyDone: true }); s.draw(paintCtx()); s.update(READY_MS); s.draw(paintCtx());
    s.onTap(mid(MORE)); s.onTap(mid(HOME)); s.onTap(mid(AGAIN));
    assert.deepEqual(app.log.went, [['kidMenu', { kid: g.kid }], ['home'], [g.id, 'AJ']]);
  }
});

test('outfits on every kid menu: locks say what is missing, open ones are worn', () => {
  for (const kid of PLAYERS) {
    const games = GAMES.filter((g) => g.kid === kid).length;
    OUTFITS[kid].forEach((_, i) => { const r = KID_DOT(i); assert.ok(inside(r) && apart(r, PICTURE)); for (let k = 0; k < games; k++) assert.ok(apart(r, gameRect(k, games))); });
    const app = makeApp(), s = createKidMenu(app); s.enter({ kid }); s.draw(paintCtx());
    const last = OUTFITS[kid].length - 1, need = OUTFITS[kid][last].need;
    s.onTap(mid(KID_DOT(last))); assert.equal(app.progress.outfit(kid), null); assert.equal(s.note, `Faltan ${need} stickers`); s.draw(paintCtx()); assert.ok(textWidth(s.note) <= 140);
    STICKERS.slice(0, need - 1).forEach((x) => app.progress.award(kid, x.id)); s.onTap(mid(KID_DOT(last))); assert.equal(s.note, 'Falta 1 sticker');
    app.progress.award(kid, STICKERS[need - 1].id); s.onTap(mid(KID_DOT(last))); assert.equal(app.progress.outfit(kid), OUTFITS[kid][last].id); assert.equal(s.note, null);
    s.onTap(mid(KID_DOT(0))); assert.equal(app.progress.outfit(kid), OUTFITS[kid][0].id); assert.deepEqual(app.log.went, []);
  }
  const app = makeApp(), b = createBalletPick(app); b.enter({ gameId: 'ballet', player: 'L' }); b.onTap(mid(DOT(4))); assert.equal(b.note, 'Faltan 6 stickers'); b.draw(paintCtx());
  b.onTap(mid(DOT(1))); assert.equal(app.progress.outfit('L'), 'lilac');
});

test("whose games these are: beside the back button, above every kid's head", () => { assert.ok(NAME_Y >= 0 && NAME_Y + 7 <= 136 - 38 * 3 - 1); for (const k of PLAYERS) assert.ok(textWidth(menuTitle(k)) <= W - BACK.x - BACK.w - 4, k); assert.ok(gameById('ballet')); });

test('after a lost game AJ says no pasa nada; with something to celebrate, or a game you cannot lose, L cheers', async () => {
  const { isLost } = await import('../src/data/lost.js');
  for (const [id, s, want] of [['penalty', { cupWon: false }, true], ['penalty', { cupWon: true }, false], ['dribble', {}, true], ['dominadas', {}, true], ['dance', {}, true], ['beam', { fell: true }, true], ['beam', { fell: false }, false], ['merge', { full: true }, true], ['merge', { full: false }, false],
    ['ballet', { finished: true }, false], ['counting', {}, false], ['mathSprint', {}, false], ['ajHomework', {}, false], ['apachurra', {}, false], ['dribble', { stopped: true }, false]]) assert.equal(isLost(id, s), want, id);
  const { createMerge } = await import('../src/games/merge/logic.js'), full = createMerge({ player: 'D', noClock: true }); full.put(5, 40, 60); for (let i = 0; i < 400 && !full.over; i++) { full.bodies.forEach((b) => { b.y = 60; b.vy = 0; }); full.update(16); }
  assert.ok(full.over); assert.equal(isLost('merge', full.stats()), true);
  const host = (p, best = 50) => { const app = makeApp(); app.scores.add('dribble', 'D', best); const s = createResults(app); s.enter({ gameId: 'dribble', player: 'L', score: 5, newStickers: [], dailyDone: false, lost: true, ...p }); s.draw(paintCtx()); return s.host; };
  assert.equal(host({}), 'AJ'); assert.equal(host({ lost: false }), 'L'); assert.equal(host({ score: 99 }), 'L'); assert.equal(host({ dailyDone: true }), 'L'); assert.equal(host({ newStickers: ['reg_ole'] }), 'L');
  assert.equal(T.cheerLost, '¡No pasa nada!'); assert.ok(L_LINES.includes('¡Yo qué sé!'));
});
