// A tiny recording stand-in for canvas in Node tests.
export function fakeCtx() {
  const calls = [];
  const rec = (name) => (...a) => { calls.push([name, ...a]); };
  const ctx = new Proxy({ calls }, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
      if (k === 'measureText') return () => ({ width: 0 });
      return rec(k);
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  return ctx;
}
export function installFakeDocument() {
  let made = 0;
  globalThis.document = {
    createElement() { made++; return { width: 0, height: 0, getContext: () => fakeCtx() }; },
  };
  return { get made() { return made; } };
}
// Records every filled rectangle with its colour, in drawing order.
export function paintCtx() {
  const rects = [], ctx = fakeCtx();
  let color = null;
  return new Proxy(ctx, {
    get(t, k) { return k === 'rects' ? rects : k === 'fillRect' ? (x, y, w, h) => rects.push({ x, y, w, h, color }) : t[k]; },
    set(t, k, v) { if (k === 'fillStyle') color = v; else t[k] = v; return true; },
  });
}
