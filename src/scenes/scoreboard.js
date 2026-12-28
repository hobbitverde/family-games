// Family scoreboard: top 3 of every game, four games to a page.
import { W } from '../engine/screen.js';
import { drawText } from '../engine/font.js';
import { T } from '../data/text.js';
import { PAGE_BTN, pageGames, pageRow, turnPage, drawPageButton, divider } from './pages.js';
import { BACK, backButton, hit, button, centerText } from './ui.js';
import { designCount } from './kidMenu.js';
import { drawMenuBg } from '../art/backgrounds.js';

const COL = { D: '#f4f4f0', AJ: '#f28cb8', L: '#f8d84a' };

export function createScoreboard(app) {
  let t = 0, page = 0;
  return {
    menu: true,
    get page() { return page; },
    back: T.back,
    edges: ['#3c3c53', '#1a1a2f'],
    enter() { t = 0; page = 0; },
    update(dt) { t += dt; },
    draw(ctx) {
      drawMenuBg(ctx, t, '#20203a');
      backButton(ctx, this.back);
      centerText(ctx, T.scoreboard, 20, '#f8d84a');
      drawPageButton(ctx, page);
      pageGames(page).forEach((g, i) => {
        const { y } = pageRow(i);
        if (i) divider(ctx, y - 5);
        drawText(ctx, T[g.titleKey], 6, y, '#9ad8f8');
        if (g.studio) { const n = designCount(app); drawText(ctx, n || T.noDesigns, 12, y + 12, n ? '#ffffff' : '#b8b8c8'); return; } // clothes are not ranked
        const top = app.scores.top(g.id).slice(0, 3);
        if (!top.length) drawText(ctx, T.noScores, 12, y + 12, '#b8b8c8');
        top.forEach((e, j) => {
          const yy = y + 11 + j * 10;
          drawText(ctx, `${j + 1}.`, 10, yy, '#b8b8c8');
          drawText(ctx, e.player, 26, yy, COL[e.player]);
          drawText(ctx, String(e.score), W - 8, yy, '#ffffff', { align: 'right' });
        });
      });
    },
    onTap({ x, y }) { if (hit(BACK, x, y)) { app.sound.play('tap'); app.goTo('home'); } else if (hit(PAGE_BTN, x, y)) { app.sound.play('tap'); page = turnPage(page, x); } },
  };
}
