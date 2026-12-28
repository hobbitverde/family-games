// L's Squishy Merge: slide to aim, let go to drop. Pictures only.
import { W } from '../../engine/screen.js';
import { drawText } from '../../engine/font.js';
import { T } from '../../data/text.js';
import { edgedText, outfitSprite, rect, starBar, strip } from '../../scenes/ui.js';
import { motion } from '../../core/motion.js';
import { createPause } from '../../scenes/pause.js';
import { drawPlayroom } from '../../art/backgrounds.js';
import { createFx, drawShadow } from '../../art/fx.js';
import { KINDS, drawSquishy } from '../../art/squishies.js';
import { SPRITES, drawSprite } from '../../art/sprites.js';
import { createMerge, BOX, HELD_Y, RADIUS, GAME_MS } from './logic.js';

const WALL = 5, END_MS = 1900;
export const CARD = (i) => ({ x: 4 + i * 16, y: 233, w: 15, h: 18 });
const NEXT = { x: 116, y: 17, w: 24, h: 24 };

export function createScene(app, gameId) {
  let g, player, st = 0, endT = 0, touching = false, wob = new Map(), pops = [], cheer = 0, word = null, full = false;
  const fx = createFx(), pause = createPause(app, { gameId, player: () => player, game: () => g });

  function react(e) {
    if (e.type === 'drop') app.sound.play('plop');
    else if (e.type === 'merge' || e.type === 'party') {
      const party = e.type === 'party';
      app.sound.play(party ? 'record' : 'junta_' + e.kind); fx.burst(e.x, e.y, 'sparkle', 8 + e.kind * 2); fx.burst(e.x, e.y, 'heart', party ? 16 : e.first ? 5 : 2);
      pops.push({ x: Math.max(16, Math.min(W - 16, e.x)), y: e.y - 12, text: `+${e.points}`, t: 0, color: e.chain > 1 ? '#d8384a' : '#6a2a9a' });
      if (e.first || party) cheer = 900;
      if (party) word = { text: T.sqParty, t: 1400 };
    } else if (e.type === 'spill') { app.sound.play('boing'); app.sound.play('cheer'); word = { text: T.sqFull, t: 1300 }; touching = false; }
    else if (e.type === 'over') { app.sound.play(e.why === 'full' ? 'bad' : 'cheer'); touching = false; full = e.why === 'full'; }
  }
  // each squishy wobbles on its own spring; a landing or a birth sets it going
  function wobble(dt) {
    const alive = new Map();
    for (const b of g.bodies) {
      const s = wob.get(b.id) || { q: b.made ? 0.3 : -0.1, v: 0, seen: 0 }; alive.set(b.id, s);
      if (b.hit > 0.1 && b.hit > s.seen * 1.3) s.v += b.hit * 0.012;
      s.seen = b.hit;
      for (let left = Math.min(dt, 50); left > 0; left -= 10) { s.v += (-s.q * 0.0004 - s.v * 0.009) * 10; s.q += s.v * 10; }
      s.q = Math.max(-0.22, Math.min(0.3, s.q));
    }
    wob = alive;
  }

  return {
    enter(p) { player = p.player; g = createMerge({ player, ...p.practice }); st = 0; endT = 0; touching = false; wob = new Map(); pops = []; cheer = 0; word = null; full = false; pause.reset(); },
    exit() { pause.reset(); },
    onResume() { touching = false; }, // the finger was lifted while the phone was locked
    update(dt) {
      pause.update(dt); if (pause.held) return;
      g.update(dt); st += dt; fx.update(dt); wobble(dt); cheer = Math.max(0, cheer - dt);
      for (const e of g.events.splice(0)) react(e);
      for (const p of pops) p.t += dt; pops = pops.filter((p) => p.t < 900);
      if (word && (word.t -= dt) <= 0) word = null;
      if (g.over) { endT += dt; if (endT > END_MS) { endT = -1e9; app.finish(gameId, player, g.score, g.stats()); } }
    },
    draw(ctx) {
      drawPlayroom(ctx, st);
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(BOX.left, BOX.rim, BOX.right - BOX.left, BOX.floor - BOX.rim);
      if (g.state === 'play') drawHeld(ctx);
      for (const b of g.bodies) {
        const s = wob.get(b.id), q = s ? s.q : 0, wow = b.made && b.age < 500;
        drawSquishy(ctx, KINDS[b.kind], b.x, b.y + b.r * (0.03 + Math.max(0, q) * 0.6), b.full, { sx: (1.03 + q) * b.r / b.full, sy: (0.97 - q) * b.r / b.full, mood: wow || g.state === 'spill' ? 'wow' : q > 0.1 ? 'closed' : 'smile' });
      }
      drawBox(ctx);
      if (!app.practice) drawNext(ctx);
      starBar(ctx, g.score, g.timeLeft / GAME_MS);
      KINDS.forEach((k, i) => {
        const c = CARD(i), got = g.found.has(i); rect(ctx, c, got ? '#fff6e8' : '#4a3a70', '#6a4a9a');
        if (got) drawSquishy(ctx, k, c.x + c.w / 2, c.y + 10.5, k === 'bunny' || k === 'uni' ? 4 : 5); else drawText(ctx, '?', c.x + 5, c.y + 4, '#f8d84a');
      });
      const l = outfitSprite(app, 'L', cheer ? 'happy' : 'idle'); drawShadow(ctx, 132, 254, l.w * 0.7);
      drawSprite(ctx, l, 132 - l.w / 2, 254 - l.h - (cheer ? Math.abs(Math.sin(st / 90)) * 3 : 0));
      fx.draw(ctx);
      for (const p of pops) { ctx.globalAlpha = Math.min(1, (900 - p.t) / 300); edgedText(ctx, p.text, p.x, p.y - p.t / 60, p.color, 1); ctx.globalAlpha = 1; }
      if (g.over) edgedText(ctx, full ? T.gameOver : '★ ♥ ★', W / 2, 96, '#9b4fd6', full ? 2 : 3);
      else if (word) edgedText(ctx, word.text, W / 2, 96, '#e0407a', 2);
      else if (!app.practice && g.drops === 0 && st > 600) strip(ctx, T.sqDrop, 100, '#ffffff');
      pause.draw(ctx);
    },
    get game() { return g; },
    edges: ['#48404b', '#e8c49a'],
    onDown(e) { touching = !pause.down(e) && !g.over; if (touching) g.aim(e.x); },
    onMove(e) { if (touching && !pause.busy) g.aim(e.x); },
    onUp(e) { if (touching && !pause.busy) { g.aim(e.x); if (g.release()) for (const ev of g.events.splice(0)) react(ev); } touching = false; },
    onCancel() { touching = false; },
    onTap(e) { pause.tap(e); },
  };

  function drawHeld(ctx) {
    const r = RADIUS[g.held], ready = g.canDrop(), x = g.aimX; let end = BOX.floor;
    for (const b of g.bodies) if (b.y > HELD_Y + 20 && Math.abs(b.x - x) < b.r) end = Math.min(end, b.y - Math.sqrt(b.r * b.r - (b.x - x) ** 2));
    if (ready) { ctx.fillStyle = '#b04a9a'; for (let y = HELD_Y + r + 4; y < end - 5; y += 6) ctx.fillRect(x - 0.5, y, 1.5, 3); }
    ctx.globalAlpha = ready ? 1 : 0.35; drawSquishy(ctx, KINDS[g.held], x, HELD_Y + (ready && !touching ? Math.sin(st / 250) : 0), r, { mood: touching ? 'wow' : 'smile' }); ctx.globalAlpha = 1;
  }
  function drawNext(ctx) { rect(ctx, NEXT, '#ffffff', '#1a1420'); drawSquishy(ctx, KINDS[g.next], NEXT.x + 12, NEXT.y + 13, 7); }
  function drawBox(ctx) {
    const warn = g.filling && (motion.calm || Math.floor(st / 150) % 2), main = warn ? '#ff8a8a' : '#b98af0', light = warn ? '#ffd0d0' : '#dcc0ff';
    const h = BOX.floor - BOX.rim + WALL, w = BOX.right - BOX.left;
    for (const [x, y, a, b] of [[BOX.left - WALL, BOX.rim, WALL, h], [BOX.right, BOX.rim, WALL, h], [BOX.left - WALL, BOX.floor, w + 2 * WALL, WALL]]) {
      ctx.fillStyle = '#5a3a8a'; ctx.fillRect(x - 0.5, y - 0.5, a + 1, b + 1); ctx.fillStyle = main; ctx.fillRect(x, y, a, b); ctx.fillStyle = light; ctx.fillRect(x, y, a, 1);
    }
  }
}
