// D's dribbling run: swipe around cones, answer the symbol to beat a defender.
import { W, H } from '../../engine/screen.js';
import { drawText } from '../../engine/font.js';
import { SPRITES, drawSprite } from '../../art/sprites.js';
import { T } from '../../data/text.js';
import { hud, bigText, rect, strip, outfitSprite } from '../../scenes/ui.js';
import { createPause } from '../../scenes/pause.js';
import { drawPitch } from '../../art/backgrounds.js';
import { createFx, drawShadow } from '../../art/fx.js';
import { createDribble, BALLS, GOAL_MS } from './logic.js';
import { createFlick } from './gesture.js';
import { createPad, words } from '../../scenes/pad.js';
import { still } from '../../core/motion.js';

const PX = 7, FEET = 222;                // pixels per metre; where the player's feet are
const LANE_X = [32, 72, 112];
const GOAL = { x: 37, y: 34, w: 70, h: 34 };
const MOVE_MS = 450;

export function createScene(app, gameId) {
  let g, player, st = 0, endT = 0, x = LANE_X[1], move = null, hitT = 0, msg = null, siuuu = false, scroll = 0;
  const fx = createFx(), pause = createPause(app, { gameId, player: () => player, game: () => g });
  const act = (what) => {
    if (pause.held) return;
    const r = g.act(what);
    if (r === 'lane' || r === 'move') app.sound.play('tap');
  };
  const flick = createFlick(act), pad = createPad(app, ['left', 'down', 'tap', 'up', 'right']);
  const lines = () => (pad.on ? [22, 34, 22] : [231, 243, 236]); // the help makes room for the buttons
  let padded = false;
  const say = (text, color, ms = 700) => { msg = { text, color, ms }; };
  const yOf = (o) => FEET - (o.at - g.dist) * PX;

  function react(e) {
    if (e.type === 'move' || e.type === 'ole') {
      move = { what: e.move, t: 0, o: e.o };
      if (e.type === 'ole') { app.sound.play('good'); fx.burst(x, FEET - 30, 'star', 8); say(T.ole, '#f8d84a'); }
      else say(T['mv_' + e.move], '#ffffff');
    } else if (e.type === 'hit') {
      hitT = 600; move = null; app.sound.play('bad'); app.sound.play('ooh'); fx.burst(x, FEET - 4, 'dust', 12);
      say(g.state === 'over' ? T.gameOver : T.regHit, '#ff8a8a', g.state === 'over' ? 9999 : 700);
    } else if (e.type === 'goal') {
      app.sound.play('goal'); app.sound.play('cheer2'); siuuu = false; msg = null; move = null;
    } else if (e.type === 'cones') fx.burst(x, FEET - 2, 'dust', 3);
  }

  return {
    enter(p) {
      player = p.player;
      const seen = app.progress ? app.progress.totals(player).moves : null;
      g = createDribble({ player, level: app.progress ? app.progress.level(gameId, player) : 1, seenMoves: Array.isArray(seen) ? seen : [], ...p.practice });
      st = 0; endT = 0; x = LANE_X[1]; move = null; hitT = 0; msg = null; scroll = 0; pause.reset();
      if (app.sound.crowd) app.sound.crowd(true);
    },
    exit() { pause.reset(); if (app.sound.crowd) app.sound.crowd(false); },
    update(dt) {
      pause.update(dt);
      if (pause.held) return;
      const before = g.dist;
      g.update(dt); st += dt; fx.update(dt); scroll += (g.dist - before) * PX;
      for (const e of g.events.splice(0)) react(e);
      if (g.state === 'goal' && g.t > 550 && !siuuu) { siuuu = true; app.sound.play('siuuu'); fx.burst(W / 2, GOAL.y + 16, 'sparkle', 16); }
      const target = g.state === 'goal' ? LANE_X[1] : LANE_X[g.lane];
      x += (target - x) * Math.min(1, dt / 45);
      hitT = Math.max(0, hitT - dt);
      if (move && (move.t += dt) > MOVE_MS) move = null;
      if (msg && (msg.ms -= dt) <= 0) msg = null;
      if (g.state === 'over') { endT += dt; if (endT > 1500) { endT = -1e9; app.finish(gameId, player, g.score, g.stats()); } }
    },
    draw(ctx) {
      drawPitch(ctx, scroll, st);
      if (g.state === 'goal') drawGoal(ctx);
      const ahead = g.obstacles.filter((o) => yOf(o) > 4 && yOf(o) < 300).sort((a, b) => b.at - a.at);
      const next = g.obstacles.find((o) => !o.done);
      ahead.filter((o) => o.at >= g.dist).forEach((o) => drawObstacle(ctx, o));
      drawPlayer(ctx);
      ahead.filter((o) => o.at < g.dist).forEach((o) => drawObstacle(ctx, o));
      if (next && next.kind === 'defender' && yOf(next) > 4 && g.state === 'run') drawSymbol(ctx, next);
      fx.draw(ctx);
      hud(ctx, `${Math.floor(g.dist)} m`, `x${g.mult}  ${g.score}`);
      for (let i = 0; i < BALLS; i++) { ctx.globalAlpha = i < g.balls ? 1 : 0.25; drawSprite(ctx, SPRITES.ball, 58 + i * 10, 2); }
      ctx.globalAlpha = 1;
      if (g.state === 'run' && g.dist < 28) { strip(ctx, words(app, 'regHint'), lines()[0], '#f8d84a'); strip(ctx, T.regHint2, lines()[1], '#ffffff'); }
      if (g.teach) strip(ctx, words(app, 'teach_' + g.teach), lines()[2], '#f8d84a');
      if (g.state === 'goal') bigText(ctx, g.t < 550 ? T.gol : g.t < GOAL_MS - 700 ? T.siuuu : T.faster, 96, g.t < 550 ? '#f8d84a' : '#ffffff');
      else if (msg) bigText(ctx, msg.text, 96, msg.color);
      pad.draw(ctx); pause.draw(ctx);
    },
    get tapOnly() { return pause.busy; }, // on the pause button and its menu a little slide is a tap
    onDown: (e) => { padded = false; if (pause.down(e)) return; const key = pad.press(e); if (key) { padded = true; act(key); } else flick.down(); },
    onMove: (e) => { if (!pause.busy && !padded) flick.move(e); },
    onSwipe: (e) => { if (!pause.busy && !padded) flick.swipe(e); },
    onTap: (e) => { if (!pause.tap(e) && !pause.busy && !pad.on) flick.tap(); }, // with buttons, a touch beside them is nothing
    asButton: (m) => pad.gesture(m),
    get _g() { return g; },
    get game() { return g; },
    edges: ['#233027', '#4fb04a'],
  };

  function drawObstacle(ctx, o) {
    const y = yOf(o);
    if (o.kind === 'cones') {
      for (const l of o.blocked) for (const dx of [-13, 1]) { drawShadow(ctx, LANE_X[l] + dx + 6, y, 11); drawSprite(ctx, SPRITES.cone, LANE_X[l] + dx, y - 12); }
      return;
    }
    // he shuts the lane the player is in; once beaten he is left behind to one side
    const s = SPRITES.defender, beaten = o.done === 'beaten', away = beaten ? (LANE_X[g.lane] > W / 2 ? -26 : 26) : 0;
    o.x = o.x == null ? LANE_X[g.lane] : o.x + ((beaten && o.x0 != null ? o.x0 + away : LANE_X[g.lane]) - o.x) * (beaten ? 0.2 : 0.12);
    if (!beaten) o.x0 = o.x;
    drawShadow(ctx, o.x, y, 18);
    drawSprite(ctx, s, o.x - s.w / 2, y - s.h, { frame: beaten ? 0 : Math.floor(st / 140) });
  }
  function drawSymbol(ctx, o) {
    const now = g.inWindow(o), size = now ? 24 : 20, cx = o.x == null ? LANE_X[g.lane] : o.x, y = Math.max(16, yOf(o) - 36 - size - 2);
    rect(ctx, { x: Math.round(cx - size / 2), y, w: size, h: size }, now ? '#5a3c10' : '#20203a', now ? '#f8d84a' : '#8a8a96');
    const s = SPRITES[`i_${o.move}${now ? '_gold' : ''}`], k = now ? 2 : 1.5;
    ctx.save(); ctx.translate(Math.round(cx - (s.w * k) / 2), y + (size - s.h * k) / 2); ctx.scale(k, k); drawSprite(ctx, s, 0, 0); ctx.restore();
  }
  function drawPlayer(ctx) {
    const goal = g.state === 'goal', p = move ? move.t / MOVE_MS : 0;
    const name = goal ? (g.t < 250 ? 'kick' : g.t < 550 ? 'back' : 'happy') : move && move.what === 'down' && p > 0.25 && p < 0.75 ? 'idle' : 'back';
    const s = outfitSprite(app, player, name);
    // túnel: round the outside; ruleta: a turn on the spot; bicicleta: a shimmy
    const sway = !move ? 0 : move.what === 'up' ? Math.sin(p * Math.PI) * (x > W / 2 ? -14 : 14) : move.what === 'tap' ? Math.sin(p * Math.PI * 4) * 4 : 0;
    const wobble = hitT > 0 ? still(Math.sin(hitT / 40) * 2) : 0, px = x + sway + wobble;
    const step = g.state === 'over' || (goal && name === 'back') ? 1 : Math.floor(st / 85);
    drawShadow(ctx, px, FEET, s.w * 0.9);
    // the ball stays just ahead of the feet
    if (!goal && g.state !== 'over') {
      let bx = x + s.w / 2 + Math.sin(st / 85) * 1.5, by = FEET - 6 - Math.abs(Math.sin(st / 170)) * 5;
      if (move && move.what === 'up') { bx = x; by = FEET - 6 - Math.sin(p * Math.PI) * 26; }
      if (move && move.what === 'tap') bx = x + Math.sin(p * Math.PI * 4 + 1) * 7;
      if (move && move.what === 'down') { bx = x + Math.sin(p * Math.PI * 2) * 11; by = FEET - 4 - Math.cos(p * Math.PI * 2) * 4; }
      drawSprite(ctx, s, px - s.w / 2, FEET - s.h, { frame: step });
      drawSprite(ctx, SPRITES.ball, bx - 4, by - 2);
    } else {
      if (g.state === 'over') drawSprite(ctx, SPRITES.ball, x + 14 + Math.min(30, endT / 25), FEET - 20 - Math.min(30, Math.max(0, endT) / 25));
      drawSprite(ctx, s, px - s.w / 2, FEET - s.h, { frame: name === 'happy' ? Math.floor(g.t / 180) : step });
    }
  }
  function drawGoal(ctx) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i <= GOAL.w; i += 5) ctx.fillRect(GOAL.x + i, GOAL.y, 1, GOAL.h);
    for (let i = 0; i <= GOAL.h; i += 5) ctx.fillRect(GOAL.x, GOAL.y + i, GOAL.w, 1);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(GOAL.x - 2, GOAL.y - 2, GOAL.w + 4, 2); ctx.fillRect(GOAL.x - 2, GOAL.y, 2, GOAL.h); ctx.fillRect(GOAL.x + GOAL.w, GOAL.y, 2, GOAL.h);
    const p = Math.min(1, g.t / 500);
    drawSprite(ctx, SPRITES.ball, x + (GOAL.x + 14 - x) * p - 4, FEET - 10 + (GOAL.y + 10 - FEET + 10) * p);
  }
}
