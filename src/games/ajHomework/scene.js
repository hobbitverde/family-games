// AJ's homework: times tables and spelling; every right answer is a cartwheel.
import { W, H } from '../../engine/screen.js';
import { drawText } from '../../engine/font.js';
import { SPRITES, drawSprite } from '../../art/sprites.js';
import { T } from '../../data/text.js';
import { hit, button, choiceFill, choiceMark, hud, bigText, drawBig, PLAYER_SPRITES, outfitSprite } from '../../scenes/ui.js';
import { drawChalkboard } from '../../art/backgrounds.js';
import { createPause } from '../../scenes/pause.js';
import { createFx, drawShadow } from '../../art/fx.js';
import { option } from '../../core/options.js';
import { still } from '../../core/motion.js';
import { createAjHomework } from './logic.js';

export const CHOICE = (i) => ({ x: 8 + (i % 2) * 66, y: 120 + Math.floor(i / 2) * 46, w: 62, h: 40 });
export const LETTER = (i, n) => { const per = 5, row = Math.floor(i / per), inRow = Math.min(per, n - row * per);
  const top = n > 2 * per ? 138 : 150;
  return { x: Math.round((W - inRow * 27) / 2) + (i % per) * 27, y: top + row * 28, w: 25, h: 26 }; };

// tap to hear the word again; words with no picture get a big speaker instead
const SPEAKER = { x: 8, y: 46, w: 18, h: 14 }, BIG_SPEAKER = { x: W / 2 - 24, y: 52, w: 48, h: 40 };
function speaker(ctx, b) {
  button(ctx, b, '', { fill: '#9ad8f8' });
  const u = Math.max(1, Math.floor(b.h / 10)), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  ctx.fillStyle = '#1a1420';
  ctx.fillRect(cx - 4 * u, cy - u, 2 * u, 2 * u);
  ctx.fillRect(cx - 2 * u, cy - 2 * u, u, 4 * u);
  ctx.fillRect(cx - u, cy - 3 * u, u, 6 * u);
  ctx.fillRect(cx + u, cy - u, u, 2 * u);
  ctx.fillRect(cx + 3 * u, cy - 2 * u, u, 4 * u);
}

export function createScene(app, gameId) {
  let said = null;
  let g, player, endT = 0, late = false, wheel = 0, shake = 0, st = 0;
  const fx = createFx(), pause = createPause(app, { gameId, player: () => player, game: () => g, cover: true });
  return {
    enter(p) { player = p.player; g = createAjHomework({ level: app.progress.level(gameId, player), speech: app.speech, calm: option(app, 'calm'), ...p.practice }); said = null; endT = 0; wheel = 0; st = 0; pause.reset(); },
    exit() { pause.reset(); },
    update(dt) {
      pause.update(dt); if (pause.held) return;
      g.update(dt); st += dt; fx.update(dt); wheel = Math.max(0, wheel - dt); shake = Math.max(0, shake - dt);
      if (g.over) { endT += dt; if (endT > 1500) app.finish(gameId, player, g.score, g.stats()); }
    },
    draw(ctx) {
      drawChalkboard(ctx, st);
      ctx.fillStyle = '#3c3450'; ctx.fillRect(4, 20, W - 8, 4);
      ctx.fillStyle = g.pace.hurry ? '#d8384a' : '#f8d84a'; ctx.fillRect(4, 20, Math.round((W - 8) * g.pace.left), 4);
      const r = g.round, sx = shake ? still(Math.round(Math.sin(shake / 20) * 2)) : 0;
      if (r.kind === 'times') {
        bigText(ctx, r.q.text, 60 + 0, '#ffffff', 3);
        r.q.choices.forEach((c, i) => {
          const b = CHOICE(i); button(ctx, b, '', { fill: choiceFill(g, r.q.answer, c, c === g.solved ? '#7be07b' : '#f28cb8') });
          ctx.save(); ctx.translate(b.x + b.w / 2, b.y + 13); ctx.scale(2, 2); drawText(ctx, String(c), 0, 0, '#1a1420', { align: 'center' }); ctx.restore();
          choiceMark(ctx, g, r.q.answer, c, b);
        });
      } else {
        drawText(ctx, T.spellIt, 8, 32, '#ffffff');
        const badge = SPRITES[r.lang === 'es' ? 'flag_es' : 'flag_en'];
        drawSprite(ctx, badge, W - badge.w - 8, 30);
        drawText(ctx, r.lang === 'es' ? 'ES' : 'EN', W - badge.w / 2 - 8, 31, '#1a1420', { align: 'center' });
        if (said !== r) { said = r; app.speech && app.speech.say(r.word, r.lang); }
        if (app.speech && app.speech.can && app.speech.can(r.lang)) speaker(ctx, r.icon ? SPEAKER : BIG_SPEAKER);
        if (r.icon) { const icon = SPRITES[r.icon]; drawBig(ctx, icon, W / 2 - icon.w * 3 / 2 + sx, 46, 3); }
        const letters = [...r.word], slotW = 12, x0 = Math.round((W - letters.length * slotW) / 2);
        letters.forEach((ch, i) => {
          ctx.fillStyle = '#f4f4f0'; ctx.fillRect(x0 + i * slotW, 128, 9, 1);
          if (i < [...r.typed].length) drawText(ctx, ch, x0 + i * slotW + 2, 118, g.solved ? '#7be07b' : '#f8d84a');
        });
        r.pool.forEach((p, i) => { if (!p.used) {
          const b = LETTER(i, r.pool.length); button(ctx, b, '', { fill: g.letterWait ? '#c8c0d0' : '#ffffff' });
          ctx.save(); ctx.translate(b.x + b.w / 2, b.y + 4); ctx.scale(2, 2); drawText(ctx, p.ch, 0, 0, '#1a1420', { align: 'center' }); ctx.restore();
        } });
      }
      // AJ cartwheels across the floor after each right answer
      const spr = outfitSprite(app, player, 'idle');
      const p = wheel ? 1 - wheel / 700 : 0;
      if (!wheel) drawShadow(ctx, 14, 238 + spr.h / 2, spr.w * 0.6);
      ctx.save(); ctx.translate(Math.round(14 + p * (W - 28)), 238);
      ctx.rotate(still(p * Math.PI * 2)); drawSprite(ctx, spr, -spr.w / 2, -spr.h / 2); ctx.restore();
      fx.draw(ctx);
      hud(ctx, `${T.points}: ${g.score}`, g.pace.label);
      if (g.over) bigText(ctx, T.gameOver, 110);
      pause.draw(ctx);
    },
    get game() { return g; },
    get edges() { return ['#1e232a', pause.covering ? '#20203a' : '#b98a5a']; },
    onDown(e) { pause.down(e); late = g.reveal > 0 || g.fresh > 0; },
    onTap({ x, y }) {
      if (pause.tap({ x, y })) return;
      if (g.over || late) return;
      const r = g.round, before = g.done;
      if (r.kind === 'times') r.q.choices.forEach((c, i) => { if (hit(CHOICE(i), x, y)) g.answer(c); });
      else if (app.speech && app.speech.can && app.speech.can(r.lang) && (hit(SPEAKER, x, y) || (!r.icon && hit(BIG_SPEAKER, x, y)))) app.speech.say(r.word, r.lang);
      else r.pool.forEach((p, i) => { if (!p.used && hit(LETTER(i, r.pool.length), x, y)) { const res = g.tapLetter(i); if (res === 'letter') app.sound.play('tap'); } });
      // say a new word inside the tap, so iPhones allow the voice
      if (g.round.kind === 'spell' && said !== g.round) { said = g.round; app.speech && app.speech.say(g.round.word, g.round.lang); }
      if (g.done > before) { wheel = 700; app.sound.play('cartwheel'); fx.burst(x, y, 'star', 6); }
      else if (g.last === 'bad') { shake = 200; app.sound.play('bad'); g.last = null; }
    },
  };
}
