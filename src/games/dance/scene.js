// AJ's Sigue el Baile: the kid on stage shows a dance (blue light), then you repeat it (gold light).
import { W } from '../../engine/screen.js';
import { T } from '../../data/text.js';
import { hud, bigText, strip, outfitSprite, drawBig } from '../../scenes/ui.js';
import { createPause } from '../../scenes/pause.js';
import { drawStudio, STUDIO_Y } from '../../art/backgrounds.js';
import { createFx, drawShadow } from '../../art/fx.js';
import { SPRITES, drawSprite } from '../../art/sprites.js';
import { createDance, PLAYER } from './logic.js';
import { createSteps } from './gesture.js';
import { createPad } from '../../scenes/pad.js';
import { motion, still } from '../../core/motion.js';

const SIZE = { D: 2.5, AJ: 3, L: 3.5 };
const POSE = { up: 'dUp', down: 'dDown', left: 'dLeft', tap: 'dTap' }; // right is a spin: front and back views
const ICON = { up: 'i_up', down: 'i_down', left: 'i_side', right: 'i_side', tap: 'i_tap' };
const TURN_POSE_MS = 480, CHEER_AFTER = 260, END_MS = 1900;
const BLUE = '#6ab8f8', GOLD = '#f8d84a';
const DOTS_Y = 235, DOTS_PAD_Y = 221, ARROW = { x: W / 2, y: 62, r: 15 };

// n dots side by side, closer together for a long dance
export function dotX(i, n) { const gap = Math.min(10, (W - 12) / n); return W / 2 + (i - (n - 1) / 2) * gap; }

export function createScene(app, gameId) {
  let g, player, st = 0, endT = 0, pose = null, danced = 0, cheerIn = 0, back = false, first = true, tapped = false;
  const fx = createFx(), pause = createPause(app, { gameId, player: () => player, game: () => g });
  const act = (m) => { if (!pause.busy) { g.act(m); drain(); } };
  const steps = createSteps(act), order = ['left', 'down', 'tap', 'up', 'right'];
  let pad = createPad(app, order), padded = false;
  const dance = (move, ms) => { pose = { move, t: 0, ms }; app.sound.play('paso_' + move); };

  function react(e) {
    if (e.type === 'move') { danced++; dance(e.move, g.holdMs); }
    else if (e.type === 'right') { if (e.move === 'tap') tapped = true; dance(e.move, TURN_POSE_MS); fx.burst(W / 2, STUDIO_Y - 50, 'sparkle', 8); }
    else if (e.type === 'finish') { cheerIn = CHEER_AFTER; first = false; }
    else if (e.type === 'wrong') { pose = null; app.sound.play('bad'); }
  }
  function drain() { for (const e of g.events.splice(0)) react(e); }

  return {
    enter(p) {
      player = p.player; pad = createPad(app, order.filter((m) => (PLAYER[player] || PLAYER.AJ).moves.includes(m)));
      g = createDance({ player, level: app.progress ? app.progress.level(gameId, player) : 1 });
      st = 0; endT = 0; pose = null; danced = 0; cheerIn = 0; back = false; first = true; tapped = false; pause.reset();
    },
    exit() { pause.reset(); },
    onResume() { back = true; }, // the phone was locked or sideways
    update(dt) {
      pause.update(dt); if (pause.held) { back = true; return; }
      if (back) { back = false; if (g.state === 'show' || g.state === 'turn') { pose = null; danced = 0; g.reshow(); } } // a pause must not make you forget the dance
      g.update(dt); st += dt; fx.update(dt);
      if (g.state !== 'show') danced = 0;
      drain();
      if (pose && (pose.t += dt) > pose.ms) pose = null;
      if (cheerIn > 0 && (cheerIn -= dt) <= 0) { app.sound.play('cheer'); fx.burst(W / 2, STUDIO_Y - 70, 'star', 10); }
      if (g.over) { endT += dt; if (endT > END_MS) { endT = -1e9; app.finish(gameId, player, g.score, g.stats()); } }
    },
    draw(ctx) {
      const mine = g.state === 'turn' || g.state === 'good';
      drawStudio(ctx, st, mine);
      drawDancer(ctx); fx.draw(ctx);
      if (pose) drawArrow(ctx, pose.move, mine ? GOLD : BLUE);
      drawDots(ctx, mine);
      hud(ctx, `${T.points}: ${g.score}`, '♥'.repeat(Math.max(0, 3 - g.wobbles)) || ' ');
      const [text, color] = { show: [T.tuWatch, '#9ad8f8'], turn: [T.tuTurn, GOLD], good: [T.tuGood, '#7be07b'], wobble: [T.regHit, '#ff8a8a'], over: [T.gameOver, '#ff8a8a'] }[g.state];
      if (!app.practice) { // the tutorial has its own words
        bigText(ctx, text, 23, color);
        if (pad.on) { /* the buttons say it all */ }
        else if (g.state === 'show' && !tapped && pose && pose.move === 'tap') strip(ctx, T.danTap, 246, BLUE); // the tutorial only teaches swipes
        else if (first && g.state === 'turn') strip(ctx, T.danHint, 246, GOLD);
      }
      pad.draw(ctx); pause.draw(ctx);
    },
    get game() { return g; },
    edges: ['#1a1829', '#24304e'],
    get tapOnly() { return pause.busy; }, // on the pause button and its menu a little slide is a tap
    onDown(e) { padded = false; if (pause.down(e)) return; const key = pad.press(e); if (key) { padded = true; act(key); } else steps.down(); },
    onMove(e) { if (!pause.busy && !padded) steps.move(e); },
    onSwipe(e) { if (!pause.busy && !padded) steps.swipe(e); },
    onTap(e) { if (!pause.tap(e) && !pad.on) steps.tap(); }, // with buttons, a touch beside them is nothing
    asButton: (m) => pad.gesture(m),
  };

  function drawDancer(ctx) {
    const k = SIZE[player], p = pose ? Math.min(1, pose.t / pose.ms) : 0;
    let name = 'idle', frame = 0, lift = 0, wide = 1, lean = 0;
    if (g.state === 'good' && !pose) { name = 'dTap'; lift = Math.abs(Math.sin(st / 110)) * 5; }
    else if (g.state === 'wobble') lean = still(Math.sin(st / 45) * 0.12);
    else if (g.over) lean = still(Math.sin(st / 45) * 0.12 * Math.max(0, 1 - endT / 700));
    else if (pose && pose.move === 'right' && motion.calm) { name = 'back'; frame = 1; }
    else if (pose && pose.move === 'right') { // two full turns, seen from the front and from behind
      const c = Math.cos(p * Math.PI * 4); wide = Math.max(0.16, Math.abs(c)); if (c < 0) { name = 'back'; frame = 1; }
    } else if (pose) { name = POSE[pose.move]; if (pose.move === 'up') lift = Math.sin(p * Math.PI) * 24; }
    const s = outfitSprite(app, player, name);
    drawShadow(ctx, W / 2, STUDIO_Y, s.w * k * (lift > 8 ? 0.4 : 0.7));
    ctx.save(); ctx.translate(W / 2, STUDIO_Y - lift); ctx.rotate(lean); ctx.scale(k * wide, k);
    drawSprite(ctx, s, -s.w / 2, -s.h, { frame }); ctx.restore();
  }
  function drawArrow(ctx, move, color) {
    const { x, y, r } = ARROW;
    ctx.fillStyle = '#1a1420'; ctx.beginPath(); ctx.arc(x, y, r + 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#20203a'; ctx.beginPath(); ctx.arc(x, y, r - 2, 0, Math.PI * 2); ctx.fill();
    drawBig(ctx, SPRITES[ICON[move]], x - 9, y - 9, 2, { flipX: move === 'left' });
  }
  function drawDots(ctx, mine) {
    const n = g.dance.length, on = g.state === 'show' ? danced : mine ? g.step : 0, size = n > 22 ? 2 : n > 14 ? 4 : 6;
    for (let i = 0; i < n; i++) {
      const x = Math.round(dotX(i, n) - size / 2), y = (pad.on ? DOTS_PAD_Y : DOTS_Y) - size / 2;
      ctx.fillStyle = '#1a1420'; ctx.fillRect(x - 1, y - 1, size + 2, size + 2);
      ctx.fillStyle = i < on ? (mine ? GOLD : BLUE) : '#5a6684'; ctx.fillRect(x, y, size, size);
    }
  }
}
