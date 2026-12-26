// Adaptive difficulty: 3 right in a row moves up a level, 2 wrong in a row moves down.
export function adapt(s, correct, max, min = 1) {
  if (correct) {
    const up = s.up + 1;
    return up >= 3 ? { level: Math.min(max, s.level + 1), up: 0, down: 0 } : { level: s.level, up, down: 0 };
  }
  const down = s.down + 1;
  return down >= 2 ? { level: Math.max(min, s.level - 1), up: 0, down: 0 } : { level: s.level, up: 0, down };
}
// After a wrong answer the right one shows for this long, then a new question comes.
export const REVEAL_MS = 1500;
// A finger that lands this soon after the change was meant for the old question.
export const FRESH_MS = 300;
// Harder levels are worth more points.
export const levelMult = (level) => 1 + (level - 1) * 0.25;
