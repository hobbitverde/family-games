// L's counting game: pictures only, big number buttons.
import { W, H } from '../../engine/screen.js';
import { drawText } from '../../engine/font.js';
import { T } from '../../data/text.js';
import { SPRITES, drawSprite } from '../../art/sprites.js';
import { hit, button, choiceFill, choiceMark, starBar, bigText, drawBig, outfitSprite } from '../../scenes/ui.js';
import { drawPlayroom } from '../../art/backgrounds.js';
import { createPause } from '../../scenes/pause.js';
import { createFx, drawShadow } from '../../art/fx.js';
import { option } from '../../core/options.js';
import { still } from '../../core/motion.js';
import { createCounting, BUTTONS, CARDS } from './logic.js';

const ICON = { ball: 'ball', heart: 'heart', star: 'star' };

function group(ctx, n, icon, top) {
  const s = SPRITES[icon], per = 5, step = 28;
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / per), inRow = Math.min(per, n - row * per);
    const x0 = (W - inRow * step) / 2 + (step - s.w * 3) / 2;
    drawBig(ctx, s, x0 + (i % per) * step, top + row * 28, 3);
  }
}

// two digits need smaller numbers; all four are the same size
export const numberScale = (choices) => (choices.some((c) => c > 9) ? 2 : 3);

// the pictures on one card: 2 per row, 3x pictures
function side(ctx, n, icon, card) {
  const s = SPRITES[icon], per = 2, step = 30, w = card.w, left = card.x;
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / per), inRow = Math.min(per, n - row * per);
    const x0 = left + (w - inRow * step) / 2 + (step - s.w * 3) / 2;
    drawBig(ctx, s, x0 + (i % per) * step, 52 + row * 28, 3);
  }
}

export function createScene(app, gameId) {
  let g, player, endT = 0, late = false, wobble = 0, pop = 0, st = 0;
  const fx = createFx(), pause = createPause(app, { gameId, player: () => player, game: () => g, cover: true });
  return {
    enter(p) { player = p.player; g = createCounting({ level: app.progress.level(gameId, player), calm: option(app, 'calm'), ...p.practice }); endT = 0; st = 0; pause.reset(); },
    exit() { pause.reset(); },
    update(dt) {
      pause.update(dt); if (pause.held) return;
      g.update(dt); st += dt; fx.update(dt); wobble = Math.max(0, wobble - dt); pop = Math.max(0, pop - dt);
      if (g.over) { endT += dt; if (endT > 1500) app.finish(gameId, player, g.score, g.stats()); }
    },
    draw(ctx) {
      drawPlayroom(ctx, st);
      const r = g.round, icon = ICON[r.icon], dx = wobble ? still(Math.round(Math.sin(wobble / 25) * 2)) : 0;
      if (r.kind === 'more') {
        drawText(ctx, T.whereMore, W / 2, 19, '#6a2a9a', { align: 'center' });
        CARDS.forEach((card, i) => {
          button(ctx, { ...card, x: card.x + dx }, '', { fill: choiceFill(g, r.answer, r.choices[i], ['#fff6c8', '#dff2ff'][i]) });
          side(ctx, i ? r.b : r.a, icon, card);
          choiceMark(ctx, g, r.answer, r.choices[i], card);
        });
      } else if (r.b > 0) {
        group(ctx, r.a, icon, 24);
        ctx.fillStyle = '#9b4fd6'; ctx.fillRect(W / 2 - 8, 92, 16, 4); ctx.fillRect(W / 2 - 2, 86, 4, 16);
        group(ctx, r.b, icon, 110);
      } else group(ctx, r.a, icon, 60);
      if (r.kind !== 'more') r.choices.forEach((c, i) => {
        const b = { ...BUTTONS[i], x: BUTTONS[i].x + dx };
        button(ctx, b, '', { fill: choiceFill(g, r.answer, c, g.solved === null ? ['#f8d84a', '#9ad8f8', '#f28cb8', '#4cad4c'][i] : c === g.solved ? '#7be07b' : '#c8c0d0') });
        // centred on the part of the font that has ink (rows 2 to 6)
        const k = numberScale(r.choices);
        ctx.save(); ctx.translate(Math.floor(b.x + b.w / 2 - k / 2), Math.round(b.y + b.h / 2 - 4.5 * k)); ctx.scale(k, k); drawText(ctx, String(c), 0, 0, '#1a1420', { align: 'center' }); ctx.restore();
        choiceMark(ctx, g, r.answer, c, b);
      });
      // stars earned + time
      starBar(ctx, g.score, g.pace.left);
      const spr = outfitSprite(app, 'L', pop ? 'l_twirl' : 'l');
      drawShadow(ctx, W - spr.w / 2 - 4, H - 1, spr.w * 0.7);
      drawSprite(ctx, spr, W - spr.w - 4, H - spr.h - (pop ? 4 : 0));
      if (pop) drawSprite(ctx, SPRITES.heart, W - 22, 230 - pop / 40);
      fx.draw(ctx);
      if (g.over) bigText(ctx, '★ ♥ ★', 90, '#9b4fd6', 3);
      pause.draw(ctx);
    },
    get game() { return g; },
    get edges() { return ['#48404b', pause.covering ? '#20203a' : '#e8c49a']; },
    onDown(e) { pause.down(e); late = g.reveal > 0 || g.fresh > 0; },
    onTap({ x, y }) {
      if (pause.tap({ x, y })) return;
      if (g.over || late) return;
      const boxes = g.round.kind === 'more' ? CARDS : BUTTONS;
      g.round.choices.forEach((c, i) => {
        if (!hit(boxes[i], x, y) || !g.answer(c)) return;
        if (g.last === 'good') { pop = 500; app.sound.play('good'); const b = boxes[i]; fx.burst(b.x + b.w / 2, b.y + b.h / 2, 'star', 6); } else { wobble = 250; app.sound.play('tap'); }
      });
    },
  };
}
