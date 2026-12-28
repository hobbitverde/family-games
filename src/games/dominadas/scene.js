// D's keep-up game: tap the ball as it falls, swipe up on a gold ball for a trick.
import { W } from '../../engine/screen.js';
import { SWIPE_MIN } from '../../engine/input.js';
import { drawText } from '../../engine/font.js';
import { SPRITES } from '../../art/sprites.js';
import { T } from '../../data/text.js';
import { hud, bigText, strip, rect, outfitSprite, drawBig } from '../../scenes/ui.js';
import { createPause } from '../../scenes/pause.js';
import { drawCancha, CANCHA_Y } from '../../art/backgrounds.js';
import { createFx, drawShadow } from '../../art/fx.js';
import { option } from '../../core/options.js';
import { words } from '../../scenes/pad.js';
import { createDominadas, PARTS } from './logic.js';

const BALL_R = 8, BASE = CANCHA_Y - BALL_R + 1;       // screen y of the ball's centre when it is on the ground
const SIZE = { D: 2, AJ: 2, L: 2.5 };
const POSE = { pie: 'kick', rodilla: 'knee', cabeza: 'idle' };
// where each part meets the ball: sideways from the body, and ball height with both feet on the ground
const CONTACT = { D: { pie: [11, 14], rodilla: [10, 30], cabeza: [0, 75] }, AJ: { pie: [10, 20], rodilla: [6, 22], cabeza: [0, 60] }, L: { pie: [10, 18], rodilla: [9, 18], cabeza: [0, 54] } };
const POSE_MS = 320, TRICK_MS = 650;
const RAINBOW = ['#d8384a', '#f8a03a', '#f8d84a', '#7be07b', '#6ab8f8', '#b88af0'];
export const toBall = (e) => ({ x: e.x, h: BASE - e.y });

export function createScene(app, gameId) {
  let g, player, st = 0, endT = 0, px = W / 2, hop = 0, face = 1, pose = null, trick = null, msg = null, trail = [], record = false, best = 0;
  const fx = createFx(), pause = createPause(app, { gameId, player: () => player, game: () => g });
  const say = (text, color, ms = 800) => { msg = { text, color, ms }; };
  const ballY = () => BASE - g.h;

  function react(e) {
    if (e.type === 'start') { app.sound.play('tap'); pose = { part: 'pie', t: 0 }; }
    else if (e.type === 'touch') {
      const [dx, dh] = CONTACT[player][e.part];
      app.sound.play('tap'); trick = null; pose = { part: e.part, t: 0 };
      face = g.x < px || g.x < 34 ? -1 : 1; if (g.x > W - 34) face = 1;
      px = g.x - face * dx; hop = Math.max(0, g.h - dh);
      fx.burst(g.x, ballY(), 'dust', 4);
      if (e.faster) { say(`¡${g.touches}!`, '#f8d84a'); app.sound.play('good'); }
    } else if (e.type === 'gold') fx.burst(g.x, ballY(), 'sparkle', 8);
    else if (e.type === 'trick') {
      trick = { name: e.name, t: 0 }; app.sound.play('cheer'); fx.burst(g.x, ballY(), 'star', 8); say(T['tr_' + e.name], '#f8d84a', 1000);
    } else if (e.type === 'drop') {
      record = g.score > best; trick = null; pose = null; hop = 0; fx.burst(g.x, CANCHA_Y - 2, 'dust', 12);
      if (app.practice) { app.sound.play('bad'); say(T.regHit, '#ff8a8a'); }
      else if (record) { app.sound.play('cheer2'); app.sound.play('siuuu'); say(T.siuuu, '#f8d84a', 9999); }
      else { app.sound.play('bad'); app.sound.play('ooh'); say(T.gameOver, '#ff8a8a', 9999); }
    }
  }
  const flick = (e) => { if (!pause.busy && e.dy <= -SWIPE_MIN && -e.dy >= Math.abs(e.dx)) { g.trick(); drain(); } };
  function drain() { for (const e of g.events.splice(0)) react(e); }

  return {
    enter(p) {
      player = p.player;
      g = createDominadas({ player, level: app.progress ? app.progress.level(gameId, player) : 1 });
      const top = app.scores && app.scores.best(gameId); best = top ? top.score : 0;
      st = 0; endT = 0; px = W / 2; hop = 0; face = 1; pose = null; trick = null; msg = null; trail = []; record = false; pause.reset();
      if (app.sound.crowd) app.sound.crowd(true);
    },
    exit() { pause.reset(); if (app.sound.crowd) app.sound.crowd(false); },
    update(dt) {
      pause.update(dt);
      if (pause.held) return;
      g.update(dt); st += dt; fx.update(dt); drain();
      trail.push([g.x, g.h]); if (trail.length > 9) trail.shift();
      hop *= Math.max(0, 1 - dt / 90);
      if (pose && (pose.t += dt) > POSE_MS) pose = null;
      if (trick && (trick.t += dt) > TRICK_MS) trick = null;
      if (msg && (msg.ms -= dt) <= 0) msg = null;
      // he gets under the ball by himself
      if (!pose && g.state === 'play') px += (g.x - px) * Math.min(1, dt / 160);
      px = Math.max(15, Math.min(W - 15, px));
      if (g.state === 'over') { endT += dt; if (endT > (record ? 2200 : 1500)) { endT = -1e9; app.finish(gameId, player, g.score, g.stats()); } }
    },
    draw(ctx) {
      drawCancha(ctx, st);
      drawPlayer(ctx); drawBall(ctx); fx.draw(ctx);
      hud(ctx, `${g.touches} ${T.domCount}`, `x${g.mult}  ${g.score}`);
      if (app.practice) { /* the tutorial explains */ }
      else if (g.state === 'ready') strip(ctx, T.domHint, 246, '#f8d84a');
      else if (g.gold && !g.stats().trickCount) strip(ctx, words(app, 'domGold'), 246, '#f8d84a');
      else drawParts(ctx);
      if (msg) bigText(ctx, msg.text, 60, msg.color);
      pause.draw(ctx);
    },
    // The touch counts when the finger lands, so a good tap never feels late.
    get tapOnly() { return pause.busy; }, // on the pause button and its menu a little slide is a tap
    onDown(e) { if (!pause.down(e)) { g.press(toBall(e)); if (option(app, 'buttons')) g.trick(); drain(); } }, // with buttons a tap on a gold ball is the trick
    asButton: (m) => (option(app, 'buttons') && m.type === 'swipe' ? { type: 'tap', x: m.x, y: m.y } : m),
    onMove: flick,
    onSwipe: flick,
    onTap: (e) => { pause.tap(e); },
    get _g() { return g; },
    get game() { return g; },
    edges: ['#1a172a', '#242732'],
  };

  // The part used last is dimmed: either of the other two raises the combo.
  function drawParts(ctx) {
    PARTS.forEach((p, i) => {
      const used = g.last === p, r = { x: 2 + i * 47, y: 243, w: 46, h: 12 };
      rect(ctx, r, used ? '#34304e' : '#f8d84a', '#1a1420');
      drawText(ctx, T['pt_' + p], r.x + r.w / 2, r.y + 3, used ? '#b8b8c8' : '#1a1420', { align: 'center' });
    });
  }
  function drawPlayer(ctx) {
    const k = SIZE[player];
    let name = 'idle', frame = 0, lift = hop;
    if (g.state === 'over' && record) { name = 'happy'; frame = Math.floor(endT / 180); lift = Math.max(0, Math.sin(Math.min(1, Math.max(0, endT) / 450) * Math.PI)) * 24; }
    else if (trick && trick.name === 'tacon') { name = 'back'; frame = 0; }
    else if (trick && trick.name === 'vuelta') name = 'kick';
    else if (pose) name = POSE[pose.part];
    else if (g.state === 'play' && Math.abs(g.x - px) > 5) { name = 'run'; frame = Math.floor(st / 90); }
    // D has his own left-footed drawings; the girls are simply mirrored
    const left = face < 0 && (name === 'kick' || name === 'knee');
    const s = outfitSprite(app, player, left && player === 'D' ? name + '_l' : name);
    drawShadow(ctx, px, CANCHA_Y, s.w * k * 0.8);
    drawBig(ctx, s, px - (s.w * k) / 2, CANCHA_Y - s.h * k - lift, k, { frame, flipX: left && player !== 'D' });
  }
  function drawBall(ctx) {
    let x = g.x, y = ballY();
    if (g.state === 'over') y -= Math.abs(Math.sin(endT / 170)) * 22 * Math.max(0, 1 - Math.max(0, endT) / 900);
    drawShadow(ctx, x, CANCHA_Y, Math.max(5, 16 - g.h / 16));
    if (trick) {
      // the ball draws the trick on its way up, and always comes back to its real path
      const p = trick.t / TRICK_MS, env = Math.sin(p * Math.PI);
      if (trick.name === 'vuelta') { x += Math.sin(p * Math.PI * 4) * 16 * env; y += Math.cos(p * Math.PI * 4) * 12 * env; }
      if (trick.name === 'arco') x += Math.sin(p * Math.PI * 2) * 20 * env;
      trail.forEach(([tx, th], i) => {
        const c = trick.name === 'arco' ? RAINBOW : ['#f8d84a'];
        c.forEach((color, j) => { ctx.globalAlpha = (i / trail.length) * 0.8; ctx.fillStyle = color; ctx.fillRect(tx - c.length + j * 2, BASE - th - 2, 2, 5); });
      });
      ctx.globalAlpha = 1;
    }
    if (g.gold) { ctx.fillStyle = `rgba(248,216,74,${0.35 + Math.sin(st / 90) * 0.15})`; ctx.beginPath(); ctx.arc(x, y, BALL_R + 6, 0, Math.PI * 2); ctx.fill(); }
    if (g.inReach()) { ctx.strokeStyle = g.gold ? '#f8d84a' : '#ffffff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, BALL_R + 4, 0, Math.PI * 2); ctx.stroke(); }
    drawBig(ctx, g.gold ? SPRITES.ball_gold : SPRITES.ball, x - BALL_R, y - BALL_R, 2);
  }
}
