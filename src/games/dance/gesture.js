// Reads a finger as a dance move. A swipe counts as soon as its direction is clear, once per touch.
// Anything unclear (a tiny swipe, a diagonal) is nothing: it must never cost a heart.
import { SWIPE_MIN } from '../../engine/input.js';

export const TAP_MAX = 6, CLEAR = 1.25; // px a tapping thumb may slide; how much longer one direction must be

function direction(dx, dy) {
  const x = Math.abs(dx), y = Math.abs(dy);
  if (Math.hypot(x, y) < SWIPE_MIN || Math.max(x, y) < Math.min(x, y) * CLEAR) return null;
  return x > y ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
}

export function createSteps(onAct) {
  let used = false, far = 0;
  const flick = ({ dx, dy }) => {
    far = Math.max(far, Math.hypot(dx, dy));
    const m = used ? null : direction(dx, dy);
    if (m) { used = true; onAct(m); }
  };
  return {
    down() { used = false; far = 0; },
    move: flick,
    swipe: flick, // a flick so fast that no move was seen
    tap() { if (!used && far <= TAP_MAX) { used = true; onAct('tap'); } },
  };
}
