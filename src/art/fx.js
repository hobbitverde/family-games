// Little bits of life: particles, drop shadows, idle breathing.
import { motion } from '../core/motion.js';
import { SPRITES, drawSprite } from './sprites.js';

const STYLE = {
  dust: { colors: ['#e8e0d0', '#c8bca8', '#ffffff'], life: 600, speed: 0.04, grav: -0.00002 },
  sparkle: { colors: ['#fff6a0', '#ffffff', '#f8d84a'], life: 800, speed: 0.06, grav: 0.00004 },
  heart: { colors: ['#d8384a'], life: 1200, speed: 0.02, grav: -0.00003 },
  star: { colors: ['#f8d84a'], life: 900, speed: 0.05, grav: 0.00006 },
};

export function createFx(rng = Math.random) {
  let parts = [];
  return {
    get count() { return parts.length; },
    burst(x, y, kind, n = 6) {
      if (motion.calm) return;
      const st = STYLE[kind];
      for (let i = 0; i < n; i++) {
        const a = rng() * Math.PI * 2, sp = st.speed * (0.5 + rng());
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (kind === 'heart' ? 0.03 : 0), kind,
          life: st.life * (0.7 + rng() * 0.3), max: st.life, color: st.colors[i % st.colors.length] });
      }
    },
    update(dt) {
      for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += STYLE[p.kind].grav * dt; p.life -= dt; }
      parts = parts.filter((p) => p.life > 0);
    },
    draw(ctx) {
      for (const p of parts) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / (p.max * 0.5)));
        if (p.kind === 'heart') drawSprite(ctx, SPRITES.heart, p.x - 3.5, p.y - 3);
        else if (p.kind === 'star') drawSprite(ctx, SPRITES.star, p.x - 3.5, p.y - 3.5);
        else if (p.kind === 'sparkle') { ctx.fillStyle = p.color; ctx.fillRect(p.x - 0.5, p.y - 1.5, 1, 3); ctx.fillRect(p.x - 1.5, p.y - 0.5, 3, 1); }
        else { ctx.fillStyle = p.color; ctx.fillRect(p.x - 0.75, p.y - 0.75, 1.5, 1.5); }
      }
      ctx.globalAlpha = 1;
    },
  };
}

export function drawShadow(ctx, cx, y, w) {
  ctx.fillStyle = 'rgba(16,24,16,0.32)';
  ctx.beginPath(); ctx.ellipse(cx, y, w / 2 + 1, 1.6, 0, 0, Math.PI * 2); ctx.fill();
}

export const breath = (t, phase = 0) => (Math.floor((t + phase) / 800) % 2 ? -0.5 : 0);
