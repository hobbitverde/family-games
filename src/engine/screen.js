// Logical screen and scaling.
export const W = 144, H = 256;

export function fitScale(viewW, viewH) {
  return Math.min(viewW / W, viewH / H);
}

export function toLogical(clientX, clientY, rect, scale) {
  return { x: Math.floor((clientX - rect.left) / scale), y: Math.floor((clientY - rect.top) / scale) };
}

export function isPortrait(viewW, viewH) {
  return viewH >= viewW;
}

// What fills the window around the game. Tall phones: the scene's own top and bottom colours carry on.
// edges: [top, bottom], given by every scene.
export function edgeCss(edges, viewW, viewH) {
  if (!isPortrait(viewW, viewH)) return '#000';
  if (!edges || viewW / viewH > W / H) return '#1a1420';
  return `linear-gradient(${edges[0]} 50%, ${edges[1]} 50%)`;
}

// How many real device pixels to draw per game pixel: a whole number, so every game pixel is a crisp block.
export function renderScale(cssScale, dpr = 1) {
  return Math.min(12, Math.max(1, Math.ceil(cssScale * dpr)));
}
