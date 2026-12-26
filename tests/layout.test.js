import test from 'node:test';
import assert from 'node:assert/strict';
import { gameRect, gridTitle } from '../src/scenes/kidMenu.js';
import { pageGames, pageRow, PAGE_BTN, PAGES } from '../src/scenes/pages.js';
import { createScoreboard } from '../src/scenes/scoreboard.js';
import { createStickerBook } from '../src/scenes/stickers.js';
import { createScores } from '../src/core/scores.js';
import { createProgress } from '../src/core/progress.js';
import { T } from '../src/data/text.js';
import { textWidth } from '../src/engine/font.js';
import { installFakeDocument, fakeCtx } from './fakeCanvas.js';
import { GAMES } from '../src/games/index.js';
import { W, H } from '../src/engine/screen.js';

test('kid menu: buttons fit without touching; two-game menus are unchanged', () => {
  assert.deepEqual([0, 1].map((i) => gameRect(i, 2)), [{ x: 14, y: 150, w: 116, h: 38 }, { x: 14, y: 196, w: 116, h: 38 }]);
  const r = [0, 1, 2].map((i) => gameRect(i, 3));
  r.forEach((b, i) => { assert.ok(b.h >= 30); assert.ok(b.y + b.h <= H - 2); if (i) assert.ok(b.y >= r[i - 1].y + r[i - 1].h + 2); });
});

test('four games make a 2x2 grid that fits, titles included', () => {
  const r = [0, 1, 2, 3].map((i) => gameRect(i, 4));
  r.forEach((a, i) => {
    assert.ok(a.x >= 2 && a.x + a.w <= W - 2 && a.y + a.h <= H - 2 && a.h >= 44);
    r.slice(i + 1).forEach((b) => assert.ok(a.x + a.w < b.x || a.y + a.h < b.y));
  });
  for (const kid of ['D', 'AJ', 'L']) {
    const games = GAMES.filter((x) => x.kid === kid); assert.equal(games.length, 4);
    for (const g of games) { const lines = gridTitle(g); assert.ok(lines.length <= 2); for (const l of lines) assert.ok(textWidth(l) <= r[0].w - 2, l); }
  }
});

test('the pages hold every game once and end above the page button', () => {
  const all = Array.from({ length: PAGES }, (_, p) => pageGames(p)).flat();
  assert.deepEqual(all, GAMES); assert.equal(GAMES.length, 12); assert.equal(PAGES, 3);
  assert.ok(pageRow(3).y + pageRow(3).h <= PAGE_BTN.y); assert.ok(PAGE_BTN.y + PAGE_BTN.h <= H);
});

test('scoreboard and sticker book turn the page and come back', () => {
  installFakeDocument();
  const app = { sound: { play() {} }, goTo() {}, scores: createScores(null), progress: createProgress(null) };
  app.scores.add('counting', 'L', 77);
  for (const make of [createScoreboard, createStickerBook]) {
    const s = make(app), shot = () => { const c = fakeCtx(); s.draw(c); return JSON.stringify(c.calls); }; s.enter({});
    const one = shot(); s.onTap({ x: PAGE_BTN.x + 5, y: PAGE_BTN.y + 5 }); const two = shot(); assert.notEqual(one, two);
    for (let p = 2; p <= PAGES; p++) s.onTap({ x: PAGE_BTN.x + 5, y: PAGE_BTN.y + 5 });
    assert.equal(shot(), one);
  }
});
