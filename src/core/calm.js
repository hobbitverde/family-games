// "Sin prisa": a homework game with a set number of questions instead of a clock.
// Enough of them that every sticker of that game can still be won.
export const CALM_QUESTIONS = { mathSprint: 15, ajHomework: 20, counting: 12 };

// The end of a homework round, by clock or by questions. total: 0 plays against the clock.
export function createPace(ms, total = 0) {
  const p = {
    total, asked: 0, timeLeft: ms,
    get left() { return total ? 1 - p.asked / total : p.timeLeft / ms; },      // 1 to 0
    get hurry() { return !total && p.timeLeft < 10000; },
    get label() { return total ? `${Math.min(p.asked + 1, total)}/${total}` : `${Math.ceil(p.timeLeft / 1000)}s`; },
    // time passes; true when it has run out
    tick(dt) { if (total) return false; p.timeLeft = Math.max(0, p.timeLeft - dt); return p.timeLeft === 0; },
    // one question is finished; true when it was the last
    answered() { if (!total) return false; p.asked++; return p.asked >= total; },
  };
  return p;
}
