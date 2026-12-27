// Before ballet: pick a song (big pictures) and an outfit colour (dots). No reading needed.
import { W, H } from '../engine/screen.js';
import { SPRITES } from '../art/sprites.js';
import { goBack } from './start.js';
import { drawMenuBg } from '../art/backgrounds.js';
import { T } from '../data/text.js';
import { SONGS } from '../data/songs.js';
import { drawDots, tapDots, dotNote } from './outfitDots.js';
import { BACK, backButton, hit, button, drawBig, centerText, outfitSprite } from './ui.js';

const NOTE_MS = 2500;
export const SONG_BTN = (i) => ({ x: 8, y: 24 + i * 52, w: 88, h: 46 });
export const DOT = (i) => ({ x: 6 + i * 27, y: 186, w: 24, h: 24 });

export function createBalletPick(app) {
  let t = 0, gameId, player, tutorial, from, note = null, noteT = 0;
  return {
    menu: true,
    back: T.atras,
    get note() { return note; },
    edges: ['#b3588b', '#622b51'],
    enter(p) { t = 0; note = null; gameId = p.gameId; player = p.player; tutorial = !!p.tutorial; from = p.from; },
    update(dt) { t += dt; if (note && t > noteT) note = null; },
    draw(ctx) {
      drawMenuBg(ctx, t, '#a8407a');
      backButton(ctx, this.back);
      SONGS.forEach((s, i) => {
        const r = SONG_BTN(i);
        button(ctx, r, '', { fill: ['#fff6a0', '#ffd0e4', '#f8b0c8'][i] });
        const bob = Math.floor(t / (60000 / s.bpm)) % 2;
        drawBig(ctx, SPRITES[s.icon], r.x + r.w / 2 - 18, r.y + 5 - bob, 4);
      });
      const spr = outfitSprite(app, player, 'idle');
      drawBig(ctx, spr, 120 - spr.w, 170 - spr.h * 2, 2);
      drawDots(ctx, app, player, DOT);
      if (note) centerText(ctx, note, 216, '#f8d84a');
    },
    onTap({ x, y }) {
      if (hit(BACK, x, y)) { app.sound.play('tap'); goBack(app, gameId, from); return; }
      SONGS.forEach((s, i) => { if (hit(SONG_BTN(i), x, y)) { app.sound.play('tap'); app.startGame(gameId, player, tutorial ? { song: s, tutorial } : { song: s }); } });
      const dot = tapDots(app, player, DOT, { x, y });
      if (dot) { note = dotNote(dot); noteT = t + NOTE_MS; }
    },
  };
}
