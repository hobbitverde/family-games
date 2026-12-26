import test from 'node:test';
import assert from 'node:assert/strict';
import { STICKERS } from '../src/data/stickers.js';
import { OUTFITS } from '../src/data/outfits.js';
import { createProgress, PLAYERS } from '../src/core/progress.js';
import { GLYPHS, wrap, textWidth } from '../src/engine/font.js';
import { createStickerBook, slotRect, headerLine, CARD, HOW_CHARS } from '../src/scenes/stickers.js';
import { PAGES, PAGE_BTN, pageGames } from '../src/scenes/pages.js';
import { BACK } from '../src/scenes/ui.js';
import { createResults, stickerLine, stickerRect } from '../src/scenes/results.js';
import { installFakeDocument, fakeCtx, paintCtx } from './fakeCanvas.js';
installFakeDocument();

const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
function openBook() {
  const went = [], app = { sound: { play() {} }, progress: createProgress(null), goTo: (...a) => went.push(a) };
  const s = createStickerBook(app); s.enter(); return { s, app, went };
}

test('every sticker has its own name and a how-to that fit the card', () => {
  assert.equal(new Set(STICKERS.map((s) => s.name)).size, 48);
  for (const s of STICKERS) {
    for (const ch of s.name + s.how) assert.ok(GLYPHS[ch], `"${ch}" in ${s.id}`);
    assert.ok([...s.name].length <= 16 && 37 + textWidth(s.name) <= CARD.w - 2, s.name);
    const lines = wrap(s.how, HOW_CHARS);
    assert.ok(lines.length <= 2 && lines.every((l) => 6 + textWidth(l) <= CARD.w - 2), s.how);
    assert.ok(!/penalti|regate|caño|chuta|lo máximo/i.test(s.name + s.how), s.id);
  }
});

test('a tap on any sticker, won or not, opens its card', () => {
  const { s, app, went } = openBook(); app.progress.award('D', 'pen_goal');
  for (let page = 0; page < PAGES; page++) {
    pageGames(page).forEach((g, row) => STICKERS.filter((x) => x.gameId === g.id).forEach((st, j) => {
      s.onTap(mid(slotRect(row, j))); assert.equal(s.open, st.id); s.draw(fakeCtx());
      s.onTap({ x: 72, y: 200 }); assert.equal(s.open, null);
    }));
    s.onTap(mid(PAGE_BTN));
  }
  assert.deepEqual(went, []);
});

test('with a card open, a tap on back or the page button only closes it', () => {
  const { s, went } = openBook();
  for (const b of [BACK, PAGE_BTN]) { s.onTap(mid(slotRect(0, 0))); s.onTap(mid(b)); assert.equal(s.open, null); }
  assert.deepEqual(went, []);
  s.onTap(mid(slotRect(0, 0))); assert.equal(s.open, 'pen_goal'); // still on the first page
  s.enter(); assert.equal(s.open, null);
});

test('the top line: count, hint, next outfit; no outfit line once all are earned', () => {
  assert.deepEqual([0, 2500, 5000].map((t) => headerLine(3, 'D', t)), ['★ Stickers 3/48', 'Toca un sticker', 'Otro outfit: falta 1']);
  for (const k of PLAYERS) for (let n = 0; n <= 48; n++) for (let t = 0; t < 10000; t += 2500) {
    const l = headerLine(n, k, t); assert.ok(textWidth(l) <= 140, l);
    if (n >= Math.max(...OUTFITS[k].map((o) => o.need))) assert.ok(!/outfit/.test(l), `${k} ${n}`);
  }
});

test('results name the new stickers in turn, and skip an unknown one', () => {
  const ids = ['pen_goal', 'nope', 'pen_cup'];
  assert.deepEqual([0, 1500, 3000].map((t) => stickerLine(ids, t)), ['¡Sticker nuevo!\nPrimer Gol', '¡Sticker nuevo!\n¡La Copa!', '¡Sticker nuevo!\nPrimer Gol']);
  assert.equal(stickerLine(['nope'], 0), null); assert.equal(stickerLine([], 0), null);
});

test('on results the bubble with the name starts below the sticker row', () => {
  const row = stickerRect(0, 4);
  for (const s of STICKERS) {
    assert.ok(wrap(s.name, 22).length === 1 && 146 - (2 * 9 + 5) - 4 > row.y + row.h, s.name);
  }
  const app = { sound: { play() {} }, scores: { add: () => ({ isRecord: true }) }, progress: createProgress(null), goTo() {} };
  for (const newStickers of [['pen_goal', 'pen_escuadra', 'pen_semis', 'pen_cup'], ['nope'], undefined]) {
    const s = createResults(app); s.enter({ gameId: 'penalty', player: 'D', score: 9, newStickers, dailyDone: true }); s.draw(paintCtx());
  }
});

test('the homework and ballet cards describe their own game', () => {
  const names = (g) => STICKERS.filter((s) => s.gameId === g).map((s) => `${s.name}: ${s.how}`);
  assert.deepEqual(names('mathSprint'), ['Mente Rápida: 10 bien en un juego', '¡Qué Racha!: 8 bien seguidas', 'Nivel 5: Llega al nivel 5', 'Genio de Mate: 100 bien en total']);
  assert.deepEqual(names('ajHomework'), ['Spelling Star: 5 palabras en un juego', 'As de Tablas: 10 tablas bien en un juego', 'Come Libros: 20 palabras en total', 'Puro Diez: 100 bien en total']);
  assert.deepEqual(names('ballet'), ['Primer Baile: Termina una canción', 'Las 3 Songs: Baila las 3 canciones', 'Súper Ballet: 30 pasos bien en un baile', 'Fan del Ballet: Juega 5 veces']);
});
