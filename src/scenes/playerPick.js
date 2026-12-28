// Pick who is playing, so the score goes to the right kid.
import { W, H } from '../engine/screen.js';
import { drawText } from '../engine/font.js';
import { T } from '../data/text.js';
import { PLAYERS } from '../core/scores.js';
import { gameById } from '../games/index.js';
import { BACK, backButton, hit, button, rect, centerText, drawBig, outfitSprite } from './ui.js';
import { option } from '../core/options.js';
import { CALM_QUESTIONS } from '../core/calm.js';
import { goBack } from './start.js';
import { drawMenuBg } from '../art/backgrounds.js';

const pr = (i) => ({ x: 6 + i * 46, y: 70, w: 40, h: 120 });
export const HELP_BTN = (i) => ({ x: 6 + i * 46, y: 194, w: 40, h: 28 }); // see the tutorial again, then play
// how this game is played on this phone: homework without a clock, or swipes as buttons
export const SWITCH = { x: 14, y: 235, w: 116, h: 20 };
export const switchFor = (g) => (g.kind === 'homework' ? 'calm' : g.swipes ? 'buttons' : null);
const SPR = { D: 'd', AJ: 'aj', L: 'l' };

export function createPlayerPick(app) {
  let gameId, owner, from, chosen = null, t = 0;
  return {
    menu: true,
    back: T.atras,
    get chosen() { return chosen; },
    edges: ['#3c3c53', '#1a1a2f'],
    enter(p) { t = 0; chosen = null; gameId = p.gameId; from = p.from; owner = gameById(gameId).kid; },
    update(dt) { t += dt; },
    draw(ctx) {
      drawMenuBg(ctx, t, '#20203a');
      backButton(ctx, this.back);
      centerText(ctx, T[gameById(gameId).titleKey], 26, '#f8d84a');
      centerText(ctx, T.whoPlays, 44); centerText(ctx, T.whoPlays2, 54, '#9ad8f8');
      PLAYERS.forEach((p, i) => {
        const r = pr(i);
        const on = p === chosen;
        rect(ctx, r, on ? '#f8d84a' : p === owner ? '#4a4070' : '#34304e', on ? '#ffffff' : p === owner ? '#e2b33a' : '#1a1420');
        const s = outfitSprite(app, p, SPR[p]);
        drawBig(ctx, s, r.x + r.w / 2 - s.w, r.y + 98 - s.h * 2, 2);
        drawText(ctx, p, r.x + r.w / 2, r.y + 105, on ? '#1a1420' : '#ffffff', { align: 'center' });
        const q = HELP_BTN(i);
        button(ctx, q, '', { fill: '#9ad8f8' });
        ctx.save(); ctx.translate(q.x + q.w / 2, q.y + 7); ctx.scale(2, 2); drawText(ctx, '?', 0, 0, '#1a1420', { align: 'center' }); ctx.restore();
      });
      const name = app.options && switchFor(gameById(gameId)), on = option(app, name);
      if (name) button(ctx, SWITCH, T[name + (on ? 'On' : 'Off')], { fill: on ? '#7be07b' : '#ffffff' });
      centerText(ctx, !on ? T.helpHint : name === 'calm' ? `${CALM_QUESTIONS[gameId]} ${T.calmNote}` : T.buttonsNote, name ? 225 : 230, '#9ad8f8');
    },
    onTap({ x, y }) {
      if (hit(BACK, x, y)) { app.sound.play('tap'); goBack(app, gameId, from); return; }
      const name = app.options && switchFor(gameById(gameId));
      if (name && hit(SWITCH, x, y)) { app.options.toggle(name); app.sound.play('good'); return; }
      PLAYERS.forEach((p, i) => { if (hit(pr(i), x, y)) { chosen = p; app.sound.play('tap'); app.startGame(gameId, p, ...(from ? [{ from }] : [])); } });
      PLAYERS.forEach((p, i) => { if (hit(HELP_BTN(i), x, y)) { chosen = p; app.sound.play('tap'); app.startGame(gameId, p, { tutorial: true, ...(from ? { from } : {}) }); } });
    },
  };
}
