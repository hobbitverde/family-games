// "Con botones": arrow buttons along the bottom, for hands that find swiping hard. They act as the finger lands.
import { W, H } from '../engine/screen.js';
import { SPRITES } from '../art/sprites.js';
import { option } from '../core/options.js';
import { T } from '../data/text.js';
import { hit, button, drawBig } from './ui.js';

export const PAD_Y = 228;
const TOP = 226, HEIGHT = 27, LIT_MS = 160;
const ICON = { left: 'i_side', right: 'i_side', up: 'i_up', down: 'i_down', tap: 'i_tap' };

// the words that fit how the game is being played: with buttons or with swipes
export const words = (app, key) => (option(app, 'buttons') && T[key + '_b']) || T[key];
const direction = ({ dx, dy }) => (Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');

// keys: from left to right, any of left, down, tap, up, right
export function createPad(app, keys) {
  const w = Math.floor((W - 4) / keys.length), x0 = Math.floor((W - w * keys.length) / 2);
  const drawn = (i) => ({ x: x0 + i * w + 1, y: PAD_Y, w: w - 2, h: HEIGHT });
  const touch = (i) => ({ x: x0 + i * w, y: TOP, w, h: H - TOP });
  let lit = null, litAt = 0;
  const pad = {
    get on() { return option(app, 'buttons'); },
    // the key under a finger that just landed, or null
    press(e) {
      const i = pad.on ? keys.findIndex((_, n) => hit(touch(n), e.x, e.y)) : -1;
      if (i < 0) return null;
      lit = keys[i]; litAt = performance.now(); return lit;
    },
    draw(ctx) {
      if (!pad.on) return;
      keys.forEach((key, i) => {
        const r = drawn(i), s = SPRITES[ICON[key]], on = key === lit && performance.now() - litAt < LIT_MS;
        button(ctx, r, '', { fill: on ? '#ffffff' : '#6a5ab0' });
        ctx.fillStyle = '#1a1420'; ctx.fillRect(r.x + r.w / 2 - 11, r.y + 3, 22, 21);
        drawBig(ctx, s, r.x + r.w / 2 - s.w, r.y + 13.5 - s.h, 2, { flipX: key === 'left' });
      });
    },
    // the tutorial's swipe, as a tap on the button that does the same
    gesture(m) {
      if (!pad.on || m.type !== 'swipe') return m;
      const r = drawn(keys.indexOf(direction(m)));
      return { type: 'tap', x: r.x + r.w / 2, y: r.y + r.h / 2 };
    },
  };
  return pad;
}
