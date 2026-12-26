// Question makers for the homework games.
const ri = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = (rng, list) => list[Math.floor(rng() * list.length)];

function choicesFor(answer, rng, { min = -Infinity, spread = 10 } = {}) {
  const set = new Set([answer]);
  let guard = 0;
  while (set.size < 4 && guard++ < 200) {
    const off = ri(rng, 1, spread) * (rng() < 0.5 ? -1 : 1);
    const c = answer + off;
    if (c >= min) set.add(c);
  }
  for (let c = answer + 1; set.size < 4; c++) set.add(c);
  const arr = [...set];
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}

function dQuestion(level, rng) {
  const big = 10 + level * 6;
  const ops = level >= 5 ? ['+', '-', '×', '÷', '%'] : level >= 4 ? ['+', '-', '×', '÷'] : level >= 2 ? ['+', '-', '×'] : ['+'];
  const op = pick(rng, ops);
  let text, answer;
  if (op === '+') {
    let a = ri(rng, 2, big), b = ri(rng, 2, big);
    if (level >= 4 && rng() < 0.3) a = -ri(rng, 1, big);
    text = `${a} + ${b}`; answer = a + b;
  } else if (op === '-') {
    let a = ri(rng, 2, big), b = ri(rng, 2, big);
    if (level < 3 && b > a) [a, b] = [b, a];
    text = `${a} - ${b}`; answer = a - b;
  } else if (op === '×') {
    const top = Math.min(15, 6 + level);
    const a = ri(rng, 2, top), b = ri(rng, 2, top);
    text = `${a} × ${b}`; answer = a * b;
  } else if (op === '÷') {
    const b = ri(rng, 2, 12), q = ri(rng, 2, 12);
    text = `${b * q} ÷ ${b}`; answer = q;
  } else {
    const p = pick(rng, [10, 20, 25, 50, 75]);
    const unit = { 10: 10, 20: 5, 25: 4, 50: 2, 75: 4 }[p];
    const n = unit * ri(rng, 2, 20);
    text = `${p}% of ${n}`; answer = (p * n) / 100;
  }
  return { text, answer, choices: choicesFor(answer, rng, { spread: Math.max(5, Math.ceil(Math.abs(answer) / 4)) }) };
}

// AJ's times tables by level: 2/5/10, then 2-5 and 10, 2-10, 2-12, and 2-12 leaning on 7, 8, 12.
export function timesSet(level) {
  if (level <= 1) return [2, 5, 10];
  if (level === 2) return [2, 3, 4, 5, 10];
  if (level === 3) return [2, 3, 4, 5, 6, 7, 8, 9, 10];
  if (level === 4) return [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  return [2, 3, 4, 5, 6, 7, 7, 8, 8, 9, 10, 11, 12, 12];
}
export function timesFact(a, b, rng) { return { text: `${a} × ${b}`, answer: a * b, a, b, choices: choicesFor(a * b, rng, { min: 1, spread: Math.max(4, a) }) }; }
function ajQuestion(level, rng) {
  const a = pick(rng, timesSet(level)), b = ri(rng, 2, level >= 4 ? 12 : 10);
  return rng() < 0.5 ? timesFact(b, a, rng) : timesFact(a, b, rng);
}

function lQuestion(level, rng) {
  let a, b;
  const r = level >= 4 ? rng() : 1; // level 4 mixes: 40% which has more, 30% counting, 30% adding
  if (r < 0.4) {
    a = ri(rng, 1, 9); do { b = ri(rng, 1, 9); } while (b === a);
    return { kind: 'more', text: '', a, b, answer: a > b ? 'left' : 'right', icon: pick(rng, ['ball', 'heart', 'star']), choices: ['left', 'right'] };
  }
  if (level >= 4) level = r < 0.7 ? 2 : 3;
  if (level <= 1) { a = ri(rng, 1, 5); b = 0; }
  else if (level === 2) { a = ri(rng, 3, 10); b = 0; }
  else { a = ri(rng, 1, 7); b = ri(rng, 1, 10 - a); }
  const answer = a + b;
  const set = new Set([answer]);
  while (set.size < 4) { const c = ri(rng, Math.max(1, answer - 3), Math.min(12, answer + 3)); set.add(c); }
  const choices = [...set].sort((x, y) => x - y);
  return { text: '', answer, a, b, icon: pick(rng, ['ball', 'heart', 'star']), choices };
}

export function makeQuestion(kind, level, rng = Math.random) {
  if (kind === 'd') return dQuestion(level, rng);
  if (kind === 'aj') return ajQuestion(level, rng);
  return lQuestion(level, rng);
}
