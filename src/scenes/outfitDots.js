// The row of outfit colours, with a lock on the ones still to earn. Used on the kid menus and before ballet.
import { SPRITES } from '../art/sprites.js';
import { OUTFITS, swatch } from '../data/outfits.js';
import { hit, rect, drawBig } from './ui.js';

const open = (app, kid) => app.progress.unlockedOutfits(kid).map((o) => o.id);

export function drawDots(ctx, app, kid, rectOf) {
  const have = open(app, kid), cur = app.progress.outfit(kid) || OUTFITS[kid][0].id;
  OUTFITS[kid].forEach((o, i) => {
    const r = rectOf(i), ok = have.includes(o.id);
    rect(ctx, r, ok ? swatch(kid, o) : '#4a4070', o.id === cur ? '#ffffff' : '#1a1420');
    if (!ok) drawBig(ctx, SPRITES.i_lock, r.x + (r.w - SPRITES.i_lock.w * 2) / 2, r.y + (r.h - SPRITES.i_lock.h * 2) / 2, 2);
  });
}

// Wears the outfit under the finger. Returns null (no dot there), { set: id } or { missing: stickers still needed }.
export function tapDots(app, kid, rectOf, { x, y }) {
  const i = OUTFITS[kid].findIndex((_, n) => hit(rectOf(n), x, y));
  if (i < 0) return null;
  const o = OUTFITS[kid][i];
  if (!open(app, kid).includes(o.id)) { app.sound.play('bad'); return { missing: o.need - app.progress.stickers(kid).length }; }
  app.progress.setOutfit(kid, o.id); app.sound.play('good');
  return { set: o.id };
}

// What to tell the kid after a tap: how many stickers are missing, or nothing.
export const dotNote = (r) => (!r || !r.missing ? null : r.missing === 1 ? 'Falta 1 sticker' : `Faltan ${r.missing} stickers`);
