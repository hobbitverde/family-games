// After a game: the score, a cheer from L (or AJ's "no pasa nada" when you lost), play again or go home.
import { W, H } from '../engine/screen.js';
import { SPRITES } from '../art/sprites.js';
import { T } from '../data/text.js';
import { gameById } from '../games/index.js';
import { still } from '../core/motion.js';
import { hit, button, bubble, outfitSprite, drawBig, centerText, rect } from './ui.js';
import { STICKERS } from '../data/stickers.js';
import { drawText } from '../engine/font.js';
import { drawMenuBg } from '../art/backgrounds.js';

export const AGAIN = { x: 14, y: 194, w: 116, h: 24 };
export const MORE = { x: 14, y: 222, w: 68, h: 24 }, HOME = { x: 86, y: 222, w: 44, h: 24 };
export const stickerRect = (i, n) => ({ x: Math.round((W - (n * 28 - 4)) / 2) + i * 28, y: 93, w: 24, h: 24 });

// The buttons come a moment later: a kid still tapping answers must not press one and miss the score.
export const READY_MS = 1200;
const NAME_MS = 1500;
const known = (ids) => ids.map((id) => STICKERS.find((s) => s.id === id)).filter(Boolean);
const turn = (list, t) => Math.floor(t / NAME_MS) % list.length;
// What L says about the new stickers: one name at a time.
export function stickerLine(ids, t) {
  const list = known(ids);
  return list.length ? `${T.newSticker}\n${list[turn(list, t)].name}` : null;
}

export function createResults(app) {
  let r, t = 0;
  return {
    menu: true,
    // AJ comforts you after a lost game; with a record, a sticker or the challenge done, L cheers as always
    get host() { return r.lost && !r.result.isRecord && !r.dailyDone && !(r.newStickers || []).length ? 'AJ' : 'L'; },
    edges: ['#3c3c53', '#1a1a2f'],
    enter(p) {
      r = p; t = 0;
      r.result = app.scores.add(p.gameId, p.player, p.score);
      app.sound.play(r.result.isRecord || (p.newStickers || []).length ? 'record' : 'good');
    },
    update(dt) { t += dt; },
    draw(ctx) {
      drawMenuBg(ctx, t, '#20203a');
      centerText(ctx, T[gameById(r.gameId).titleKey], 14, '#9ad8f8');
      centerText(ctx, `${r.player} - ${T.yourScore}`, 34);
      // big score
      ctx.save(); ctx.translate(W / 2, 48); ctx.scale(3, 3);
      drawText(ctx, String(r.score), 0, 0, '#f8d84a', { align: 'center' }); ctx.restore();
      if (r.result.isRecord && Math.floor(still(t) / 300) % 2 === 0) centerText(ctx, T.newRecord, 74, '#f28cb8');
      const stickers = known(r.newStickers || []), aj = this.host === 'AJ';
      const who = aj ? outfitSprite(app, 'AJ', Math.floor(t / 400) % 2 ? 'happy' : 'idle') : SPRITES[Math.floor(t / 250) % 2 ? 'l_talk' : 'l_twirl'];
      drawBig(ctx, who, aj ? W / 2 - who.w : 52, 192 - who.h * 2, 2);
      if (r.dailyDone) centerText(ctx, '★ ' + T.retoDone + ' ★', 84, '#7be07b');
      // the one being named hops
      stickers.forEach((s, i) => {
        const b = stickerRect(i, stickers.length);
        rect(ctx, b, '#fff6e0', '#e2b33a');
        drawBig(ctx, SPRITES[s.icon], b.x + 3, b.y + 3 - (i === turn(stickers, t) ? Math.floor(t / 300) % 2 : 0), 2);
      });
      bubble(ctx, aj ? T.cheerLost : stickers.length ? stickerLine(r.newStickers, t) : r.result.isRecord ? T.cheerRecord : T.cheerNice, aj ? W / 2 : 76, aj ? 130 : 146);
      if (t < READY_MS) return;
      button(ctx, AGAIN, T.again);
      button(ctx, MORE, T.more, { fill: '#9ad8f8' });
      button(ctx, HOME, T.home, { fill: '#ffffff' });
    },
    onTap({ x, y }) {
      if (t < READY_MS) return;
      if (hit(AGAIN, x, y)) { app.sound.play('tap'); app.startGame(r.gameId, r.player); }
      else if (hit(MORE, x, y)) { app.sound.play('tap'); app.goTo('kidMenu', { kid: gameById(r.gameId).kid }); }
      else if (hit(HOME, x, y)) { app.sound.play('tap'); app.goTo('home'); }
    },
  };
}
