// Pick who is playing, so the score goes to the right kid.
import { W, H } from '../engine/screen.js';
import { drawText } from '../engine/font.js';
import { SPRITES, drawSprite } from '../art/sprites.js';
import { T } from '../data/text.js';
import { PLAYERS } from '../core/scores.js';
import { gameById } from '../games/index.js';
import { BACK, backButton, hit, button, rect, centerText, outfitSprite } from './ui.js';
import { drawMenuBg } from '../art/backgrounds.js';

const pr = (i) => ({ x: 6 + i * 46, y: 70, w: 40, h: 120 });
export const HELP_BTN = (i) => ({ x: 6 + i * 46, y: 194, w: 40, h: 28 }); // see the tutorial again, then play
const SPR = { D: 'd', AJ: 'aj', L: 'l' };

export function createPlayerPick(app) {
  let gameId, owner, t = 0;
  return {
    back: T.atras,
    edges: ['#3c3c53', '#1a1a2f'],
    enter(p) { t = 0; gameId = p.gameId; owner = gameById(gameId).kid; },
    update(dt) { t += dt; },
    draw(ctx) {
      drawMenuBg(ctx, t, '#20203a');
      backButton(ctx, this.back);
      centerText(ctx, T[gameById(gameId).titleKey], 26, '#f8d84a');
      centerText(ctx, T.whoPlays, 44); centerText(ctx, T.whoPlays2, 54, '#9ad8f8');
      PLAYERS.forEach((p, i) => {
        const r = pr(i);
        rect(ctx, r, p === owner ? '#4a4070' : '#34304e', p === owner ? '#e2b33a' : '#1a1420');
        const s = outfitSprite(app, p, SPR[p]);
        drawSprite(ctx, s, r.x + (r.w - s.w) / 2, r.y + 96 - s.h);
        drawText(ctx, p, r.x + r.w / 2, r.y + 104, '#ffffff', { align: 'center' });
        const q = HELP_BTN(i);
        button(ctx, q, '', { fill: '#9ad8f8' });
        ctx.save(); ctx.translate(q.x + q.w / 2, q.y + 7); ctx.scale(2, 2); drawText(ctx, '?', 0, 0, '#1a1420', { align: 'center' }); ctx.restore();
      });
    },
    onTap({ x, y }) {
      if (hit(BACK, x, y)) { app.sound.play('tap'); app.goTo('kidMenu', { kid: owner }); return; }
      PLAYERS.forEach((p, i) => { if (hit(pr(i), x, y)) { app.sound.play('tap'); app.startGame(gameId, p); } });
      PLAYERS.forEach((p, i) => { if (hit(HELP_BTN(i), x, y)) { app.sound.play('tap'); app.startGame(gameId, p, { tutorial: true }); } });
    },
  };
}
