// The sticker book: a tab per kid, which opens on that kid's own games; 4 stickers for each game, four games to a page.
// Tap a sticker, won or not, and a card says its name and how to win it.
import { W, H } from '../engine/screen.js';
import { drawText, wrap } from '../engine/font.js';
import { SPRITES } from '../art/sprites.js';
import { drawMenuBg } from '../art/backgrounds.js';
import { T } from '../data/text.js';
import { PAGE_BTN, kidPage, pageGames, pageRow, turnPage, drawPageButton, divider } from './pages.js';
import { STICKERS } from '../data/stickers.js';
import { OUTFITS } from '../data/outfits.js';
import { PLAYERS } from '../core/progress.js';
import { BACK, backButton, hit, button, rect, drawBig } from './ui.js';

const TAB = (i) => ({ x: 50 + i * 31, y: 2, w: 29, h: 14 });
const COL = { D: '#f4f4f0', AJ: '#f28cb8', L: '#f8d84a' };

export const CARD = { x: 4, y: 88, w: 136, h: 66 }, HOW_CHARS = 21;
export const slotRect = (row, j) => ({ x: 8 + j * 34, y: pageRow(row).y + 11, w: 26, h: 24 });
const touchRect = (r) => ({ x: r.x - 4, y: r.y - 4, w: r.w + 8, h: r.h + 8 });

// The two lines at the top: how many and what to do here, then how far the next outfit is.
export function headerLines(count, kid) {
  const next = OUTFITS[kid].map((o) => o.need).filter((n) => n > count).sort((a, b) => a - b)[0];
  const lines = [`★ ${count}/${STICKERS.length}  ${T.stickerHint}`];
  if (next) lines.push(`Otro outfit: ${next - count === 1 ? 'falta' : 'faltan'} ${next - count}`);
  return lines;
}

function drawSlot(ctx, s, r, got) {
  rect(ctx, r, got ? '#fff6e0' : '#34304e', got ? '#e2b33a' : '#1a1420');
  if (got) drawBig(ctx, SPRITES[s.icon], r.x + 4, r.y + 3, 2);
  else drawText(ctx, '?', r.x + r.w / 2, r.y + 8, '#b8b8c8', { align: 'center' });
}

function drawCard(ctx, s, got) {
  ctx.fillStyle = 'rgba(16,12,28,0.7)'; ctx.fillRect(0, 0, W, H);
  rect(ctx, CARD, '#ffffff', got ? '#e2b33a' : '#1a1420');
  drawSlot(ctx, s, { x: CARD.x + 5, y: CARD.y + 5, w: 26, h: 24 }, got);
  drawText(ctx, s.name, CARD.x + 37, CARD.y + 13, '#1a1420');
  wrap(s.how, HOW_CHARS).forEach((l, i) => drawText(ctx, l, CARD.x + 6, CARD.y + 34 + i * 9, '#3c3450'));
  drawText(ctx, got ? T.stickerWon : T.stickerMissing, CARD.x + 6, CARD.y + 55, got ? '#1f7a3a' : '#a02848');
}

export function createStickerBook(app) {
  let t = 0, who = 'D', page = 0, open = null;
  return {
    menu: true,
    back: T.back,
    get open() { return open && open.id; },
    edges: ['#453c5f', '#1f1a36'],
    enter(p = {}) { t = 0; open = null; if (p.kid) who = p.kid; page = kidPage(who); },
    update(dt) { t += dt; },
    draw(ctx) {
      drawMenuBg(ctx, t, '#2a2048');
      backButton(ctx, this.back);
      PLAYERS.forEach((p, i) => button(ctx, TAB(i), p, { fill: p === who ? COL[p] : '#4a4070', color: p === who ? '#1a1420' : '#ffffff' }));
      const have = app.progress.stickers(who);
      const lines = headerLines(have.length, who);
      lines.forEach((l, i) => drawText(ctx, l, W / 2, lines.length > 1 ? 16 + i * 8 : 21, i ? '#ffffff' : '#f8d84a', { align: 'center' }));
      drawPageButton(ctx, page);
      pageGames(page).forEach((g, i) => {
        const { y } = pageRow(i);
        if (i) divider(ctx, y - 5);
        drawText(ctx, T[g.titleKey], 6, y, '#9ad8f8');
        STICKERS.filter((s) => s.gameId === g.id).forEach((s, j) => {
          drawSlot(ctx, s, slotRect(i, j), have.includes(s.id));
        });
      });
      if (open) drawCard(ctx, open, have.includes(open.id));
    },
    onTap({ x, y }) {
      if (open) { open = null; app.sound.play('tap'); return; }
      if (hit(BACK, x, y)) { app.sound.play('tap'); app.goTo('home'); return; }
      if (hit(PAGE_BTN, x, y)) { app.sound.play('tap'); page = turnPage(page, x); return; }
      PLAYERS.forEach((p, i) => { if (hit(TAB(i), x, y)) { who = p; page = kidPage(p); app.sound.play('tap'); } });
      pageGames(page).forEach((g, i) => STICKERS.filter((s) => s.gameId === g.id).forEach((s, j) => {
        if (hit(touchRect(slotRect(i, j)), x, y)) { open = s; app.sound.play('tap'); }
      }));
    },
  };
}
