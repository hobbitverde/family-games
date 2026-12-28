// AJ's balance beam routine.
import { W, H } from '../../engine/screen.js';
import { drawText } from '../../engine/font.js';
import { SPRITES, drawSprite } from '../../art/sprites.js';
import { T } from '../../data/text.js';
import { hud, bigText, PLAYER_SPRITES, outfitSprite } from '../../scenes/ui.js';
import { drawGym } from '../../art/backgrounds.js';
import { createPause } from '../../scenes/pause.js';
import { createFx, drawShadow } from '../../art/fx.js';
import { createPad, words } from '../../scenes/pad.js';
import { still } from '../../core/motion.js';
import { createBeam, PAUSE_MS, HOLD_MIN_MS } from './logic.js';

const BAR = { x: 12, y: 64, w: 120, h: 12 };
const BEAM_Y = 186;

export function createScene(app, gameId) {
  let g, player, endT = 0, st = 0, back = false, padded = false;
  const fx = createFx(), pause = createPause(app, { gameId, player: () => player, game: () => g });
  const pad = createPad(app, ['left', 'up', 'right']), arrows = () => ['up', 'side'].includes(g.current().input);
  const markerX = (t) => BAR.x + (t / (g.target() * 2)) * BAR.w;
  const send = (kind) => {
    const before = g.last, r = g.input(kind);
    if (r && r !== 'holding' && r !== 'miss') app.sound.play(r === 'perfect' ? 'cartwheel' : 'good');
    if (r === 'perfect') fx.burst(gymX() + 14, BEAM_Y - 30, 'sparkle', 12);
    return r;
  };
  const gymX = () => 14 + Math.min(g.move, g.routine.length - 1) * ((W - 40) / (g.routine.length - 1));
  return {
    enter(p) { player = p.player; g = createBeam({ player, level: app.progress ? app.progress.level('beam', player) : 1 }); endT = 0; st = 0; back = false; pause.reset(); },
    exit() { pause.reset(); },
    update(dt) {
      pause.update(dt); if (pause.held) { back = true; return; }
      if (back) { back = false; if (g.phase === 'sweep') { g.t = 0; g.holding = false; } } // the move starts again after a pause
      const before = g.wobbles;
      g.update(dt); st += dt; fx.update(dt);
      if (g.wobbles > before && !g.fell) app.sound.play('bad');
      if (g.over) {
        if (endT === 0) app.sound.play(g.fell ? 'bad' : g.finalMark === 10 ? 'record' : 'cheer');
        endT += dt; if (endT > 2500) app.finish(gameId, player, g.score, g.stats());
      }
    },
    draw(ctx) {
      drawGym(ctx, st); // gym hall + beam at BEAM_Y
      // timing bar
      const win = g.window(), TARGET_MS = g.target(), move = g.current();
      ctx.fillStyle = '#1a1420'; ctx.fillRect(BAR.x - 1, BAR.y - 1, BAR.w + 2, BAR.h + 2);
      ctx.fillStyle = '#34304e'; ctx.fillRect(BAR.x, BAR.y, BAR.w, BAR.h);
      const cx = markerX(TARGET_MS), good = (win / (TARGET_MS * 2)) * BAR.w;
      ctx.fillStyle = '#4cad4c'; ctx.fillRect(Math.round(cx - good), BAR.y, Math.round(good * 2), BAR.h);
      ctx.fillStyle = '#e2b33a'; ctx.fillRect(Math.round(cx - good / 2), BAR.y, Math.round(good), BAR.h);
      drawSprite(ctx, SPRITES.star, cx - 3, BAR.y - 9);
      if (g.phase === 'sweep' && !g.over) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(markerX(g.t)), BAR.y - 2, 2, BAR.h + 4); }
      // move name
      bigText(ctx, move.name, 36, '#f28cb8');
      drawText(ctx, `${Math.min(g.move + 1, g.routine.length)}/${g.routine.length}`, W / 2, 84, '#ffffff', { align: 'center' });
      // what to do: tap, swipe up, swipe sideways or hold
      const icon = SPRITES[{ tap: 'i_tap', up: 'i_up', side: 'i_side', hold: 'i_hold' }[move.input]];
      ctx.fillStyle = '#1a1420'; ctx.fillRect(W / 2 + 16, 81, 13, 13);
      drawSprite(ctx, icon, W / 2 + 18, 83, { flipX: move.dir === 'left' });
      if (move.input === 'hold' && g.holding) { ctx.fillStyle = '#f8d84a'; ctx.fillRect(BAR.x, BAR.y + BAR.h + 2, Math.round(markerX(g.t) - BAR.x), 2); }
      // gymnast
      const ps = PLAYER_SPRITES[player];
      const prog = Math.min(g.move + (g.phase === 'pause' ? g.t / PAUSE_MS : 0), g.routine.length - 1);
      const done = g.phase === 'pause' && g.last !== 'miss', mv = g.routine[Math.min(g.move, g.routine.length - 1)];
      const pose = !done ? 'idle' : mv.input === 'up' ? 'jump' : mv.input === 'hold' ? 'arabesque' : mv.input === 'side' ? 'happy' : mv.name === 'Split' ? 'split' : 'turn';
      const spr = outfitSprite(app, player, pose);
      const x = 14 + prog * ((W - 40) / (g.routine.length - 1));
      if (!g.fell) drawShadow(ctx, Math.round(x + spr.w / 2), BEAM_Y + 1, spr.w * 0.6);
      ctx.save();
      if (g.fell) ctx.translate(0, Math.min(30, endT / 20));
      ctx.translate(Math.round(x + spr.w / 2), BEAM_Y - spr.h / 2);
      if (done && !g.over && (mv.input === 'side' || /flip|Salto/i.test(mv.name))) ctx.rotate(still((g.t / PAUSE_MS) * Math.PI * 2 * (mv.dir === 'left' ? -1 : 1)));
      if (g.phase === 'pause' && g.last === 'miss') ctx.rotate(still(Math.sin(g.t / 40) * 0.3));
      if (g.fell) ctx.rotate(Math.PI / 2);
      drawSprite(ctx, spr, -spr.w / 2, -spr.h / 2, { frame: Math.floor(g.t / 150) });
      ctx.restore();
      fx.draw(ctx);
      // feedback
      if (g.phase === 'pause' && !g.over) bigText(ctx, g.last === 'perfect' ? T.perfect : g.last === 'good' ? T.goodMove : T.wobble, 108, g.last === 'miss' ? '#ff8a8a' : '#f8d84a');
      const firstOfKind = g.routine.findIndex((m) => m.input === move.input && m.dir === move.dir) === Math.min(g.move, g.routine.length - 1);
      if (firstOfKind && !app.practice && g.phase === 'sweep' && !g.over) {
        const hint = { tap: T.beamHint, up: words(app, 'beamUp'), side: words(app, move.dir === 'left' ? 'beamSideL' : 'beamSide'), hold: T.beamHold }[move.input];
        drawText(ctx, hint, W / 2, 96, '#ffffff', { align: 'center' });
      }
      if (g.over) {
        if (g.fell || g.finalMark === 10) bigText(ctx, g.fell ? T.fell : T.perfect10, 112, g.fell ? '#ff8a8a' : '#f8d84a', g.fell ? 2 : 1);
        else { bigText(ctx, T.mark, 95, '#f8d84a', 1); bigText(ctx, g.finalMark.toFixed(1), 106); } // the word is too long to be big
      }
      const hearts = 3 - g.wobbles;
      hud(ctx, `${T.points}: ${g.score}`, '♥'.repeat(Math.max(0, hearts)) || ' ');
      pad.draw(ctx); pause.draw(ctx);
    },
    get game() { return g; },
    edges: ['#24172f', '#3550a0'],
    onTap(e) { if (!pause.tap(e) && !pause.busy && !padded && g.current().input !== 'hold' && !(pad.on && arrows())) send('tap'); }, // with buttons, a touch beside them is no wrong arrow
    asButton: (m) => pad.gesture(m),
    onSwipe(e) {
      if (pause.busy || padded || g.current().input === 'hold') return;
      send(Math.abs(e.dy) > Math.abs(e.dx) ? (e.dy < 0 ? 'up' : 'down') : e.dx < 0 ? 'left' : 'right');
    },
    get tapOnly() { return pause.busy; }, // on the pause button and its menu a little slide is a tap
    onDown(e) {
      padded = false; if (pause.down(e)) { g.holding = false; return; }
      const key = arrows() && pad.press(e); if (key) { padded = true; send(key); return; } // for a tap or a hold the whole screen counts, buttons too
      if (g.current().input === 'hold') send('holdStart');
    },
    onUp() { if (!pause.busy && g.current().input === 'hold' && g.holding) send('holdEnd'); },
    onCancel() { if (!pause.busy) send('cancel'); },
  };
}
