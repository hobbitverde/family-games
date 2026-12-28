// D's penalty shootout: swipe up to shoot, bend the swipe to curve it.
import { W, H } from '../../engine/screen.js';
import { drawText } from '../../engine/font.js';
import { SPRITES, drawSprite } from '../../art/sprites.js';
import { T } from '../../data/text.js';
import { hit, hud, bigText, strip, drawMark, PLAYER_SPRITES, outfitSprite } from '../../scenes/ui.js';
import { drawStadium } from '../../art/backgrounds.js';
import { createPause } from '../../scenes/pause.js';
import { createFx, drawShadow } from '../../art/fx.js';
import { option } from '../../core/options.js';
import { words } from '../../scenes/pad.js';
import { createPenalty, shotFromSwipe, shotX, FLIGHT_MS, ROUNDS } from './logic.js';

const GOAL = { x: 22, y: 44, w: 100, h: 46 };
const SPOT = { x: 68, y: 196 };
// "Con botones": a tap on the goal shoots there, never wide or over. The curve stays a swipe's secret.
const TARGET = { x: GOAL.x - 6, y: GOAL.y - 8, w: GOAL.w + 12, h: GOAL.h + 14 }, TAP_POWER = 0.75;
const within = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const shotAt = (e) => ({ dy: -1, x: within((e.x - GOAL.x) / GOAL.w, 0.06, 0.94), h: within((GOAL.y + GOAL.h - 8 - e.y) / (GOAL.h - 16), 0, 1), power: TAP_POWER, curve: 0 });
const gx = (u) => GOAL.x + u * GOAL.w;
const ballY = (h) => GOAL.y + GOAL.h - 8 - h * (GOAL.h - 16);

export function createScene(app, gameId) {
  let g, player, endT = 0, celebrated = false, st = 0, drag = null, roundCheered = false;
  const fx = createFx(), pause = createPause(app, { gameId, player: () => player, game: () => g });
  const kick = (shot) => { if (g.shoot(shot)) { app.sound.play('tap'); fx.burst(SPOT.x + 4, SPOT.y + 8, 'dust', 8); } };
  const aimed = (e) => option(app, 'buttons') && hit(TARGET, e.x, e.y);
  return {
    enter(p) { player = p.player; g = createPenalty({ player, level: app.progress ? app.progress.level('penalty', player) : 1, ...p.practice }); endT = 0; st = 0; drag = null; roundCheered = false; app.sound.crowd && app.sound.crowd(true); pause.reset(); },
    exit() { pause.reset(); app.sound.crowd && app.sound.crowd(false); },
    update(dt) {
      pause.update(dt); if (pause.held) return;
      const before = g.state;
      g.update(dt); st += dt; fx.update(dt);
      if (before === 'flying' && g.state === 'result') {
        if (g.outcome === 'goal') { app.sound.play('goal'); app.sound.play('cheer2'); celebrated = false; fx.burst(gx(g.shot.x), ballY(g.shot.h), 'sparkle', 14); } else { app.sound.play('bad'); app.sound.play('ooh'); }
      }
      if (g.state === 'result' && g.outcome === 'goal' && g.t > 500 && !celebrated) { celebrated = true; app.sound.play('siuuu'); }
      if (g.state === 'roundEnd' && !roundCheered) {
        roundCheered = true;
        app.sound.play(g.roundResult === 'win' ? (g.cupWon ? 'record' : 'cheer') : 'bad');
        if (g.cupWon) for (let i = 0; i < 6; i++) { fx.burst(20 + i * 20, 60, 'sparkle', 10); fx.burst(30 + i * 18, 90, 'star', 3); }
      }
      if (g.state !== 'roundEnd') roundCheered = false;
      if (g.over) { endT += dt; if (endT > 1500) app.finish(gameId, player, g.score, g.stats()); }
    },
    draw(ctx) {
      drawStadium(ctx, st);
      // goal + net
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (let x = GOAL.x; x <= GOAL.x + GOAL.w; x += 5) ctx.fillRect(x, GOAL.y, 1, GOAL.h);
      for (let y = GOAL.y; y <= GOAL.y + GOAL.h; y += 5) ctx.fillRect(GOAL.x, y, GOAL.w, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(GOAL.x - 2, GOAL.y - 2, GOAL.w + 4, 2); ctx.fillRect(GOAL.x - 2, GOAL.y, 2, GOAL.h); ctx.fillRect(GOAL.x + GOAL.w, GOAL.y, 2, GOAL.h);
      // keeper
      let kx = 0.5, ky = 0;
      if (g.state === 'flying' || g.state === 'result') {
        const t = g.state === 'flying' ? g.t : FLIGHT_MS;
        const p = Math.max(0, Math.min(1, (t - (FLIGHT_MS - g.reaction * 0.6)) / 250));
        kx = 0.5 + (g.dive - 0.5) * p; ky = -Math.round(10 * g.diveH * p);
      } else kx = 0.5 + Math.sin(performance.now() / 300) * 0.08;
      drawShadow(ctx, gx(kx), GOAL.y + GOAL.h, 14);
      const tilt = g.shot && (g.state === 'flying' || g.state === 'result') ? (g.dive - 0.5) * 2.2 * Math.min(1, Math.abs(kx - 0.5) / Math.max(0.01, Math.abs(g.dive - 0.5))) : 0;
      ctx.save(); ctx.translate(gx(kx), GOAL.y + GOAL.h - 12 + ky); ctx.rotate(tilt);
      drawSprite(ctx, SPRITES.keeper, -8, -12); ctx.restore();
      // shooter
      const ps = PLAYER_SPRITES[player];
      const happy = g.state === 'result' && g.outcome === 'goal' && g.t > 500;
      const kicking = g.state === 'flying' && g.t < 250, running = !!drag && g.state === 'aim';
      const shooter = outfitSprite(app, player, happy ? 'happy' : kicking ? 'kick' : running ? 'run' : 'idle');
      drawShadow(ctx, (happy ? W / 2 - shooter.w / 2 : 40) + shooter.w / 2, 240, shooter.w * 0.7);
      drawSprite(ctx, shooter, happy ? W / 2 - shooter.w / 2 : 40, 240 - shooter.h, { frame: Math.floor((running ? st : g.t) / (running ? 120 : 180)) });
      // ball
      let bx = SPOT.x, by = SPOT.y;
      if (g.shot && (g.state === 'flying' || g.state === 'result')) {
        const p = g.state === 'flying' ? g.t / FLIGHT_MS : 1;
        const tx = gx(g.shot.x), ty = g.outcome === 'over' ? GOAL.y - 24 : g.outcome === 'save' ? GOAL.y + GOAL.h - 14 + ky : ballY(g.shot.h);
        bx = SPOT.x + (tx - 4 - SPOT.x) * p + g.shot.curve * 30 * Math.sin(Math.PI * p);
        by = SPOT.y + (ty - SPOT.y) * p;
      }
      if (!happy) drawSprite(ctx, SPRITES.ball, bx, by);
      fx.draw(ctx);
      // texts
      hud(ctx, `${T.points}: ${g.score}`, `${T.level} ${g.level}`);
      // cup bar: round, my kicks and the rival's kicks
      ctx.fillStyle = 'rgba(26,20,32,0.78)'; ctx.fillRect(0, 13, W, 18);
      drawText(ctx, T[ROUNDS[g.round]], W - 3, 15, '#f8d84a', { align: 'right' });
      drawText(ctx, player, 3, 15, '#ffffff'); drawText(ctx, g.rival.name.split(' ').pop(), 3, 23, '#9ad8f8');
      const dots = (list, y) => { const from = Math.max(0, list.length - 6); for (let i = 0; i < 6; i++) {
        const v = list[from + i]; ctx.fillStyle = v === undefined ? '#4a4070' : v ? '#2a7038' : '#d8384a'; ctx.fillRect(46 + i * 8, y, 7, 7);
        if (v !== undefined) drawMark(ctx, v, 47 + i * 8, y + 1); } };
      dots(g.mine, 14); dots(g.rival.kicks, 23);
      // power bar while the finger is down
      if (drag && g.state === 'aim' && Math.hypot(drag.dx, drag.dy) > 4) {
        const pw = shotFromSwipe({ dx: drag.dx, dy: drag.dy, path: [] }).power;
        ctx.fillStyle = '#1a1420'; ctx.fillRect(W - 12, 186, 7, 44);
        ctx.fillStyle = pw >= 0.95 ? '#d8384a' : pw >= 0.6 ? '#f8d84a' : '#4cad4c'; ctx.fillRect(W - 11, 229 - Math.round(42 * pw), 5, Math.round(42 * pw));
      }
      if (g.readsYou && g.state !== 'roundEnd') strip(ctx, T.keeperKnows, 96, '#ff8a8a');
      if (g.state === 'aim' && g.goals === 0 && g.misses === 0 && !app.practice) {
        strip(ctx, words(app, 'penHint'), 160, '#ffffff');
        if (!option(app, 'buttons')) { strip(ctx, T.penHint2, 173, '#f8d84a'); strip(ctx, T.penHint3, 186, '#9ad8f8'); }
      }
      if (g.state === 'result') {
        if (g.outcome === 'goal') bigText(ctx, g.t < 600 ? (g.escuadra ? T.escuadra : T.gol) : T.siuuu, 110, g.t < 600 ? '#f8d84a' : '#ffffff');
        else bigText(ctx, g.outcome === 'save' ? T.saved : g.outcome === 'over' ? T.over : T.wide, 110, '#ff8a8a');
      }
      if (g.state === 'roundEnd' || g.over) {
        const txt = g.cupWon ? T.cupWin : g.roundResult === 'lose' || g.over ? T.roundLose : T.roundWin;
        bigText(ctx, txt, 110, g.roundResult === 'lose' ? '#ff8a8a' : '#f8d84a');
      }
      pause.draw(ctx);
    },
    get game() { return g; },
    edges: ['#1e2642', '#4fb04a'],
    get tapOnly() { return pause.busy; }, // on the pause button and its menu a little slide is a tap
    onDown(e) { if (!pause.down(e)) drag = { dx: 0, dy: 0 }; },
    onMove(e) { if (drag) drag = { dx: e.dx, dy: e.dy }; },
    onUp() { drag = null; },
    onCancel() { drag = null; },
    onTap(e) { if (!pause.tap(e) && !pause.busy && aimed(e)) kick(shotAt(e)); },
    asButton(m) { return option(app, 'buttons') && m.type === 'swipe' ? { type: 'tap', x: gx(shotX(m)), y: ballY(within(-m.dy / 120, 0, 1)) } : m; },
    onSwipe(e) {
      if (pause.busy) return;
      kick(aimed(e) ? shotAt(e) : { dx: e.dx, dy: e.dy, path: e.path });
    },
  };
}
