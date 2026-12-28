// D's math sprint: every right answer moves the runner along the track.
import { W, H } from '../../engine/screen.js';
import { drawText } from '../../engine/font.js';
import { SPRITES, drawSprite } from '../../art/sprites.js';
import { T } from '../../data/text.js';
import { hit, button, choiceFill, choiceMark, hud, bigText, PLAYER_SPRITES, outfitSprite } from '../../scenes/ui.js';
import { drawTrack } from '../../art/backgrounds.js';
import { createPause } from '../../scenes/pause.js';
import { createFx, drawShadow } from '../../art/fx.js';
import { option } from '../../core/options.js';
import { createMathSprint } from './logic.js';

export const BTN = (i) => ({ x: 8 + (i % 2) * 66, y: 140 + Math.floor(i / 2) * 50, w: 62, h: 44 });

// left edge of the runner after this many right answers; a lap keeps all of D on the track
export const runnerX = (progress) => 4 + (progress * 18) % 124;

export function createScene(app, gameId) {
  let g, player, flash = 0, endT = 0, late = false, runX = 0, st = 0;
  const fx = createFx(), pause = createPause(app, { gameId, player: () => player, game: () => g, cover: true });
  return {
    enter(p) { player = p.player; g = createMathSprint({ level: app.progress.level(gameId, player), calm: option(app, 'calm'), ...p.practice }); endT = 0; runX = runnerX(0); flash = 0; st = 0; pause.reset(); },
    exit() { pause.reset(); },
    update(dt) {
      pause.update(dt); if (pause.held) return;
      g.update(dt); flash = Math.max(0, flash - dt); st += dt; fx.update(dt);
      const target = runnerX(g.progress);
      runX += (target - runX) * Math.min(1, dt / 120);
      if (target < runX - 40) runX = target;
      if (g.over) { endT += dt; if (endT > 1500) app.finish(gameId, player, g.score, g.stats()); }
    },
    draw(ctx) {
      drawTrack(ctx, st);
      const spr = outfitSprite(app, player, 'run');
      drawShadow(ctx, Math.round(runX) + spr.w * 0.3, 62, spr.w * 0.45);
      ctx.save(); ctx.translate(Math.round(runX), 62 - spr.h * 0.6); ctx.scale(0.6, 0.6);
      drawSprite(ctx, spr, 0, spr.frames ? 0 : (Math.floor(st / 120) % 2) * 2, { frame: Math.floor(st / 120) }); ctx.restore();
      // timer bar
      ctx.fillStyle = '#3c3450'; ctx.fillRect(4, 68, W - 8, 5);
      ctx.fillStyle = g.pace.hurry ? '#d8384a' : '#4cad4c'; ctx.fillRect(4, 68, Math.round((W - 8) * g.pace.left), 5);
      // question
      const col = flash && g.lastResult === 'bad' ? '#ff8a8a' : '#ffffff';
      bigText(ctx, g.question.text, 92, col, g.question.text.length > 11 ? 2 : 3);
      if (g.streak >= 3) drawText(ctx, T.streak, W / 2, 124, '#f8d84a', { align: 'center' });
      g.question.choices.forEach((c, i) => {
        button(ctx, BTN(i), '', { fill: choiceFill(g, g.question.answer, c, c === g.solved ? '#7be07b' : '#9ad8f8') });
        const b = BTN(i); ctx.save(); ctx.translate(b.x + b.w / 2, b.y + 15); ctx.scale(2, 2);
        drawText(ctx, String(c), 0, 0, '#1a1420', { align: 'center' }); ctx.restore();
        choiceMark(ctx, g, g.question.answer, c, b);
      });
      hud(ctx, `${T.points}: ${g.score}`, g.pace.label);
      fx.draw(ctx);
      if (g.over) bigText(ctx, T.gameOver, 110);
      pause.draw(ctx);
    },
    get game() { return g; },
    get edges() { return ['#1a1524', pause.covering ? '#20203a' : '#2f294c']; },
    onDown(e) { pause.down(e); late = g.reveal > 0 || g.fresh > 0; },
    onTap({ x, y }) {
      if (pause.tap({ x, y })) return;
      if (g.over || late) return;
      g.question.choices.forEach((c, i) => {
        if (!hit(BTN(i), x, y) || !g.answer(c)) return;
        flash = 300;
        if (g.lastResult === 'good') { const b = BTN(i); fx.burst(b.x + b.w / 2, b.y + b.h / 2, 'star', 6); }
        app.sound.play(g.lastResult === 'good' ? 'good' : 'bad');
      });
    },
  };
}
