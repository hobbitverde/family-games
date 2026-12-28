// L's ¡Apachurra!: hold anywhere to squeeze the big squishy, let go while it glows.
import { W } from '../../engine/screen.js';
import { drawText } from '../../engine/font.js';
import { T } from '../../data/text.js';
import { edgedText, rect, starBar, strip, outfitSprite, drawBig } from '../../scenes/ui.js';
import { still } from '../../core/motion.js';
import { createPause } from '../../scenes/pause.js';
import { drawPlayroom } from '../../art/backgrounds.js';
import { createFx, drawShadow } from '../../art/fx.js';
import { drawSquishy, flatSize, warmSquishy } from '../../art/squishies.js';
import { createApachurra, FEEL, GAME_MS, timing } from './logic.js';

const R = 40, BASE = 192, X = W / 2, END_MS = 1700;
export const CARD = (i) => ({ x: 5 + i * 33, y: 209, w: 29, h: 34 });
const CARD_FILL = ['#fff6c8', '#ffe0ea', '#e4f4ff'];

// How a squishy comes back up. k: 0 to 1. Foam rises slowly, jelly shakes, mochi stretches tall.
export function puffShape(feel, k, from) {
  if (feel === 'foam') { const e = 1 - (1 - k) ** 2; return { p: from * (1 - e), sx: 1, sy: 1 }; }
  const p = from * Math.max(0, 1 - k * 5), fade = (1 - k) ** 2;
  if (feel === 'jelly') { const s = Math.sin(k * 26) * 0.2 * fade; return { p, sx: 1 - s, sy: 1 + s }; }
  const s = Math.sin(k * Math.PI * 1.5) * 0.4 * (1 - k); return { p, sx: 1 - s * 0.6, sy: 1 + s };
}

export function createScene(app, gameId) {
  let g, player, st = 0, endT = 0, from = 0, pops = [], down = false;
  const fx = createFx(), pause = createPause(app, { gameId, player: () => player, game: () => g });

  function react(e) {
    if (e.type === 'press') app.sound.play('aprieta');
    else if (e.type === 'glow') app.sound.play('brilla');
    else if (e.type === 'puff') {
      from = g.flat; const heart = e.how === 'heart';
      app.sound.play(heart ? 'cheer' : 'boing');
      if (heart) { fx.burst(X - 20, BASE - 50, 'heart', 7); fx.burst(X + 20, BASE - 50, 'heart', 7); fx.burst(X, BASE - 40, 'sparkle', 12); }
      pops.push({ text: `+${e.points}`, t: 0, color: heart ? '#d8384a' : '#6a2a9a' });
    } else if (e.type === 'next') { if (down) { g.press(); drain(); } } // a finger that came down too soon still squeezes the next one
    else if (e.type === 'over') app.sound.play('cheer');
  }
  const drain = () => { for (const e of g.events.splice(0)) react(e); };

  return {
    enter(p) { player = p.player; g = createApachurra({ player, ...p.practice }); st = 0; endT = 0; from = 0; pops = []; down = false; pause.reset(); },
    exit() { pause.reset(); },
    onResume() { down = false; g.cancel(); },
    update(dt) {
      pause.update(dt); if (pause.held) return;
      g.update(dt); st += dt; fx.update(dt); drain();
      for (const p of pops) p.t += dt; pops = pops.filter((p) => p.t < 900);
      if (g.state !== 'hold' && !warmSquishy(g.kind, R)) warmSquishy(g.queue[0], R); // one picture a frame, while nobody is squeezing
      if (g.over) { endT += dt; if (endT > END_MS) { endT = -1e9; app.finish(gameId, player, g.score, g.stats()); } }
    },
    draw(ctx) {
      drawPlayroom(ctx, st);
      if (g.glowing) glow(ctx);
      drawBody(ctx);
      g.queue.slice(0, 3).forEach((k, i) => { const c = CARD(i); rect(ctx, c, CARD_FILL[i], '#1a1420'); drawSquishy(ctx, k, c.x + c.w / 2, c.y + (k === 'bunny' || k === 'uni' ? 22 : 19), k === 'bunny' || k === 'uni' ? 8 : 10); });
      const happy = g.state === 'puff' && g.last === 'heart', l = outfitSprite(app, 'L', happy ? 'happy' : 'idle'), k = 1.5;
      drawShadow(ctx, 124, 250, l.w * k * 0.7); drawBig(ctx, l, 124 - l.w * k / 2, 250 - l.h * k - (happy ? Math.abs(Math.sin(st / 90)) * 5 : 0), k);
      starBar(ctx, g.score, g.timeLeft / GAME_MS);
      if (g.combo > 1) edgedText(ctx, `♥x${g.combo}`, W / 2, 18, '#e0407a', 2);
      fx.draw(ctx);
      for (const p of pops) { ctx.globalAlpha = Math.min(1, (900 - p.t) / 300); edgedText(ctx, p.text, W / 2, 62 - p.t / 50, p.color, 2); ctx.globalAlpha = 1; }
      if (g.over) edgedText(ctx, '★ ♥ ★', W / 2, 70, '#9b4fd6', 3);
      else if (!app.practice && g.puffs === 0) strip(ctx, g.glowing ? T.tu_glow : T.sqHold, 44, g.glowing ? '#f8d84a' : '#ffffff');
      pause.draw(ctx);
    },
    get game() { return g; },
    edges: ['#48404b', '#e8c49a'],
    onDown(e) { down = !pause.down(e); if (!down) g.cancel(); else { g.press(); drain(); } },
    onUp() { down = false; if (!pause.busy) { g.release(); drain(); } },
    onCancel() { down = false; g.cancel(); },
    onTap(e) { pause.tap(e); },
  };

  function drawBody(ctx) {
    let s = { p: g.flat, sx: 1, sy: 1 }, mood = 'smile', x = X;
    if (g.state === 'hold') { mood = g.flat > 0.3 ? 'closed' : 'smile'; if (g.glowing) x += still(Math.sin(st / 28) * 0.7); }
    else if (g.state === 'puff') { const k = Math.min(1, g.since / timing(player, g.kind).puff); s = puffShape(FEEL[g.kind], k, from); mood = s.p > 0.3 ? 'closed' : g.last === 'heart' ? 'wow' : 'smile'; }
    else { const k = Math.min(1, g.since / 220); s = { p: 0, sx: k * (1 + Math.sin(st / 420) * 0.012), sy: k * (1 - Math.sin(st / 420) * 0.012) }; } // the next one pops in, then breathes
    const f = flatSize(s.p), h = R * f.sy * s.sy;
    ctx.fillStyle = 'rgba(90,40,90,0.22)'; ctx.beginPath(); ctx.ellipse(X, BASE, R * f.sx * s.sx * 1.05, 4, 0, 0, Math.PI * 2); ctx.fill();
    drawSquishy(ctx, g.kind, x, BASE - h, R, { ...s, mood });
  }
  function glow(ctx) {
    const y = BASE - R * 0.6, b = 1 + still(Math.sin(st / 70) * 0.03);
    for (const [k, a] of [[1, 0.3], [0.86, 0.4], [0.72, 0.6]]) { ctx.globalAlpha = a; ctx.fillStyle = '#ffe14a'; ctx.beginPath(); ctx.ellipse(X, y, 70 * k * b, 56 * k * b, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + still(st / 900), sx = X + Math.cos(a) * 62, sy = y + Math.sin(a) * 48, n = 2 + (i % 2); ctx.fillRect(sx - n, sy - 0.5, 2 * n + 1, 1); ctx.fillRect(sx, sy - n - 0.5, 1, 2 * n + 1); }
  }
}
