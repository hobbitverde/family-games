// A kid's own menu: their sport games and their homework game.
import { W, H } from '../engine/screen.js';
import { drawText, wrap } from '../engine/font.js';
import { SPRITES } from '../art/sprites.js';
import { T } from '../data/text.js';
import { GAMES } from '../games/index.js';
import { BACK, backButton, bubble, hit, button, drawBig, centerText, outfitSprite } from './ui.js';
import { still } from '../core/motion.js';
import { openGame } from './start.js';
import { drawDots, tapDots, dotNote } from './outfitDots.js';
import { drawMenuBg } from '../art/backgrounds.js';

export const KID_STYLE = {
  D: { bg: '#20203a', sprite: 'd', big: 'd_siuuu', edges: ['#3c3c53', '#1a1a2f'] },
  AJ: { bg: '#5a2a7a', sprite: 'aj', big: 'aj_smile', edges: ['#6f458b', '#381f51'] },
  L: { bg: '#a8407a', sprite: 'l', big: 'l_twirl', edges: ['#b3588b', '#622b51'] },
};
export const menuTitle = (kid) => `${T.gamesOf} ${kid}`;
export const PICTURE = { x: 40, y: 20, w: 64, h: 128 };
export const KID_DOT = (i) => ({ x: 116, y: 24 + i * 22, w: 20, h: 20 }); // outfits, beside the picture
export const NAME_X = 96, NAME_Y = 6, NOTE_MS = 2500;
// L's picture tapped this many times this fast: L has had enough
const CROSS_TAPS = 4, CROSS_WINDOW = 2000, CROSS_MS = 2500;
const KIND_FILL = { sport: '#f8d84a', homework: '#9ad8f8', fun: '#d8b8f8', create: '#f8b8d0' };
// "3 diseños"; nothing before the first one
export const designCount = (app) => { const n = app.progress.designs().length; return n ? `${n} ${n === 1 ? 'diseño' : 'diseños'}` : ''; };
// four games make a 2x2 grid; fewer stack in one column
export const gameRect = (i, n) => (n > 3 ? { x: 6 + (i % 2) * 67, y: 149 + Math.floor(i / 2) * 52, w: 65, h: 50 } : n > 2 ? { x: 14, y: 149 + i * 35, w: W - 28, h: 32 } : { x: 14, y: 150 + i * 46, w: W - 28, h: 38 });

// a narrow button: the short name when the game has one
export const gridTitle = (g) => wrap(T['ts_' + g.id] || T[g.titleKey], 10);

// the outfit after the one shown (nothing saved = the first one is shown)
export function nextOutfit(list, current) {
  const cur = Math.max(0, list.findIndex((o) => o.id === current));
  return list[(cur + 1) % list.length];
}

export function createKidMenu(app) {
  let kid = 'D', t = 0, games = [], note = null, noteT = 0, taps = [], crossT = 0;
  // narrow button: the picture, the title (one or two lines), the best score once there is one
  function gridButton(ctx, g, r) {
    const cx = r.x + r.w / 2, lines = gridTitle(g), b = app.scores.best(g.id), pic = SPRITES[g.icon];
    const score = g.studio && app.progress && designCount(app) || (b ? `${b.score} (${b.player})` : '');
    const text = lines.length * 9 + (score ? 9 : 0), s = text > 18 ? 1.5 : 2; // three lines leave less room
    button(ctx, r, '', { fill: KIND_FILL[g.kind] });
    const h = pic.h * s, top = r.y + Math.round((r.h - h - 3 - text) / 2);
    drawBig(ctx, pic, cx - pic.w * s / 2, top, s);
    [...lines, score].filter(Boolean).forEach((l, i) => drawText(ctx, l, cx, top + h + 3 + i * 9, i < lines.length ? '#1a1420' : '#3c3450', { align: 'center' }));
  }
  return {
    menu: true,
    back: T.back,
    get note() { return note; },
    get cross() { return t < crossT; },
    get edges() { return KID_STYLE[kid].edges; },
    enter(p) { kid = p.kid; t = 0; note = null; taps = []; crossT = 0; games = GAMES.filter((g) => g.kid === kid); },
    update(dt) { t += dt; if (note && t > noteT) note = null; },
    draw(ctx) {
      const st = KID_STYLE[kid];
      drawMenuBg(ctx, t, st.bg);
      backButton(ctx, this.back);
      const spr = outfitSprite(app, kid, this.cross ? 'l_mad' : st.sprite);
      const s = 3, bob = Math.floor(t / 400) % 2;
      const shake = this.cross ? still(Math.floor(t / 60) % 2 * 2 - 1) : 0;
      drawBig(ctx, spr, W / 2 - (spr.w * s) / 2 + shake, 136 - spr.h * s - bob, s);
      if (this.cross) bubble(ctx, T.yaPara, W / 2, 136 - spr.h * s - 4);
      if (app.progress) drawDots(ctx, app, kid, KID_DOT);
      if (note) drawText(ctx, note, W / 2, 138, '#f8d84a', { align: 'center' });
      else if (app.progress && app.progress.unlockedOutfits(kid).length > 1) drawText(ctx, T.outfitHint, W / 2, 138, '#ffffff', { align: 'center' });
      drawText(ctx, menuTitle(kid), NAME_X, NAME_Y, '#ffffff', { align: 'center' }); // whose games these are; who plays comes next
      games.forEach((g, i) => {
        const r = gameRect(i, games.length);
        if (games.length > 3) { gridButton(ctx, g, r); return; }
        const pad = r.h < 38 ? 4 : 7;
        button(ctx, r, '', { fill: KIND_FILL[g.kind] });
        drawText(ctx, T[g.titleKey], r.x + r.w / 2, r.y + pad, '#1a1420', { align: 'center' });
        const b = app.scores.best(g.id);
        drawText(ctx, b ? `${T.best} ${b.score} (${b.player})` : T[g.kind], r.x + r.w / 2, r.y + pad + (r.h < 38 ? 13 : 15), '#3c3450', { align: 'center' });
      });
    },
    onTap({ x, y }) {
      if (hit(BACK, x, y)) { app.sound.play('tap'); app.goTo('home'); return; }
      const dot = app.progress && tapDots(app, kid, KID_DOT, { x, y });
      if (dot) { note = dotNote(dot); noteT = t + NOTE_MS; return; }
      if (hit(PICTURE, x, y) && app.progress) {
        if (kid === 'L') {
          taps = [...taps.filter((at) => t - at < CROSS_WINDOW), t];
          if (taps.length >= CROSS_TAPS) { taps = []; crossT = t + CROSS_MS; }
        }
        const list = app.progress.unlockedOutfits(kid);
        if (list.length > 1) {
          app.progress.setOutfit(kid, nextOutfit(list, app.progress.outfit(kid)).id); app.sound.play('good'); note = null;
        }
        return;
      }
      games.forEach((g, i) => { if (hit(gameRect(i, games.length), x, y)) { app.sound.play('tap'); openGame(app, g.id); } });
    },
  };
}
