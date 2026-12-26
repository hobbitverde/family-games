// Quick swipes: a swipe counts as soon as the finger has clearly moved, not when it lifts.
// Each touch counts once.
import { SWIPE_MIN } from '../../engine/input.js';

const direction = (dx, dy) => (Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');

export function createFlick(onAct) {
  let used = false;
  const flick = ({ dx, dy }) => { if (used || Math.hypot(dx, dy) < SWIPE_MIN) return; used = true; onAct(direction(dx, dy)); };
  return {
    down() { used = false; },
    move: flick,
    swipe: flick, // a flick so fast that no move was seen
    tap() { if (!used) { used = true; onAct('tap'); } },
  };
}
