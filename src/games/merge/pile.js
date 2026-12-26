// A small world of round, soft things: they fall, push each other apart and come to rest.
const G = 0.0007, STEP = 8, TURNS = 6, MAX_V = 0.45; // gravity px/ms², ms per step, times each push is repeated, px/ms
const SOFT = 0.97, REST = 0.012, GROW_MS = 160;      // how deep they may sink into each other; slower than this is still

export function createPile({ left, right, floor }) {
  let spare = 0, id = 0;
  const w = {
    bodies: [],
    add(kind, x, y, r, small = false) {
      const b = { id: ++id, kind, x, y, px: x, py: y, vx: 0, vy: 0, full: r, r: small ? r * 0.65 : r, age: 0, hit: 0 };
      w.bodies.push(b); return b;
    },
    remove(b) { w.bodies.splice(w.bodies.indexOf(b), 1); },
    // calls touch(a, b) for each pair that looks as if it touches (they are drawn a little wider than they are)
    step(dt, touch = () => {}) { for (spare += dt; spare >= STEP; spare -= STEP) { one(); touching(touch); } },
  };
  function keepIn(b) { b.x = Math.max(left + b.r, Math.min(right - b.r, b.x)); b.y = Math.min(floor - b.r, b.y); }
  function one() {
    const bs = w.bodies;
    for (const b of bs) {
      b.age += STEP; if (b.r < b.full) b.r = Math.min(b.full, b.r + b.full * 0.35 * STEP / GROW_MS);
      b.vy = Math.min(MAX_V, b.vy + G * STEP); b.px = b.x; b.py = b.y; b.fall = b.vy; b.x += b.vx * STEP; b.y += b.vy * STEP;
    }
    for (let n = 0; n < TURNS; n++) {
      for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
        const a = bs[i], b = bs[j], min = (a.r + b.r) * SOFT; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d >= min) continue;
        if (d < 0.01) { dx = a.id < b.id ? 0.5 : -0.5; dy = 0.5; d = Math.hypot(dx, dy); } // exactly on top of each other
        const ma = a.r * a.r, mb = b.r * b.r, push = (min - d) / d / (ma + mb); // the big one moves less
        a.x -= dx * push * mb; a.y -= dy * push * mb; b.x += dx * push * ma; b.y += dy * push * ma;
      }
      for (const b of bs) keepIn(b);
    }
    for (const b of bs) {
      let vx = (b.x - b.px) / STEP * 0.985, vy = (b.y - b.py) / STEP;
      const v = Math.hypot(vx, vy), k = v > MAX_V ? MAX_V / v : 1; vx *= k; vy *= k;
      b.hit = Math.max(b.hit * 0.8, b.fall - vy); // how hard it just landed
      if (Math.abs(b.fall - vy) > 0.001) { vx *= 0.88; if (vy < 0) vy *= 0.5; } // leaning on something
      if (Math.hypot(vx, vy) < REST && b.fall - vy > 0.001) { vx = 0; vy = 0; b.x = b.px + (b.x - b.px) * 0.3; keepIn(b); }
      b.vx = vx; b.vy = vy;
    }
  }
  function touching(touch) {
    const bs = [...w.bodies];
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      const a = bs[i], b = bs[j];
      if (Math.hypot(b.x - a.x, b.y - a.y) <= (a.r + b.r) * 1.03 + 0.5) touch(a, b);
    }
  }
  return w;
}
