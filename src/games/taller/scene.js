// AJ's Mi Taller: design clothes, save them in the closet, and AJ wears them everywhere.
// Three views: edit (the studio), show (AJ shows off the finished design) and closet.
import { W } from '../../engine/screen.js';
import { drawText } from '../../engine/font.js';
import { T } from '../../data/text.js';
import { SPRITES } from '../../art/sprites.js';
import { designedSprite } from '../../art/family.js';
import { drawTaller, drawMenuBg, TALLER_Y } from '../../art/backgrounds.js';
import { createFx, drawShadow, breath } from '../../art/fx.js';
import { BACK, backButton, button, centerText, drawBig, hit, rect } from '../../scenes/ui.js';
import { goBack } from '../../scenes/start.js';
import { COLORS, CUTS, EXTRAS, MAX_DESIGNS, PATTERNS, PIECES, START, cleanDesign, twoTone } from '../../data/clothes.js';
import { patternAt } from '../../art/clothes.js';
import { STICKERS } from '../../data/stickers.js';
import { createStudio, TABS } from './logic.js';

export const HELP = { x: 122, y: 2, w: 20, h: 16 };
export const CLOSET_BTN = { x: 102, y: 26, w: 40, h: 36 }, DICE_BTN = { x: 102, y: 68, w: 40, h: 32 };
export const TAB = (i) => ({ x: 2 + i * 28, y: 147, w: 28, h: 21 });
export const PIECE = (i) => ({ x: 3 + i * 35, y: 171, w: 33, h: 54 });
export const CUT = (i) => ({ x: 2 + i * 23 + (i > 2 ? 3 : 0), y: 171, w: 22, h: 54 }); // 0 to 2: cut, 3 to 5: sleeves
export const PART = (i) => ({ x: 3 + i * 70, y: 171, w: 68, h: 16 });
export const COLOR = (i) => ({ x: 3 + (i % 6) * 23, y: 189 + Math.floor(i / 6) * 18, w: 22, h: 17 });
export const PATTERN = (i) => ({ x: 3 + i * 23, y: 170, w: 22, h: 17 });
export const EXTRA = (i) => ({ x: 3 + (i % 3) * 46, y: 171 + Math.floor(i / 3) * 28, w: 45, h: 26 });
export const DONE = { x: 14, y: 229, w: 116, h: 24 };
export const SLOT = (i) => ({ x: 4 + (i % 4) * 34, y: 32 + Math.floor(i / 4) * 54, w: 33, h: 52 });
export const ACTION = (i) => ({ x: 4 + i * 46, y: 197, w: 44, h: 24 });
export const NEW_BTN = { x: 14, y: 227, w: 116, h: 24 };
export const SHOW_BTN = (i) => ({ x: 4 + i * 46, y: 222, w: 44, h: 26 });

const ICONS = ['i_dress', 'i_scissors', 'i_brush', 'i_dots', 'i_bow'];
const EXTRA_ART = { mono: ['i_bow', 'Moño'], cinto: ['i_belt', 'Cinto'], holanes: ['i_ruffle', 'Holanes'], brillos: ['i_sparkle', 'Brillos'], corazon: ['heart', 'Corazón'], collar: ['i_necklace', 'Collar'] };
const POSES = ['aj_smile', 'aj_turn', 'aj_jump', 'aj_arabesque', 'aj_dance_up', 'aj'], POSE_MS = 550, LOCK_MS = 400;
const ON = '#f8d84a', OFF = '#fff6ee', LINE = '#1a1420';

export function createScene(app, gameId) {
  let g = createStudio(), view = 'edit', st = 0, vt = 0, since = 0, picked = null, sure = false, note = null, prize = null, from;
  const fx = createFx(), saved = () => (app.practice ? null : app.progress);
  const keep = () => { if (saved()) saved().setDraft(g.d, g.id); };
  const go = (v) => { view = v; vt = 0; since = 0; picked = null; sure = false; note = null; };
  const tap = (s = 'tap') => app.sound.play(s);
  const fresh = (design = START, id = null) => { g = createStudio({ design, id }); };

  // Saves the design, puts it on AJ and gives any prize. A full closet keeps the design as it is.
  function finish() {
    if (app.practice) return;
    const p = saved(), known = p.designs().some((e) => e.id === g.id), id = p.saveDesign(g.d, g.id);
    if (!id) { go('closet'); note = T.talFull; tap('bad'); return; }
    p.setOutfit('AJ', id); p.setDraft(null);
    prize = p.record(gameId, 'AJ', g.stats(!known));
    g.id = id; go('show');
    tap(prize.newStickers.length || prize.dailyDone ? 'record' : 'cheer'); fx.burst(W / 2, 80, 'star', 14); fx.burst(W / 2, 110, 'sparkle', 16);
  }

  const scene = {
    get game() { return g; }, get view() { return view; }, get picked() { return picked; }, get sure() { return sure; }, get note() { return note; },
    get edges() { return view === 'closet' ? ['#6f458b', '#381f51'] : ['#ffe9d6', '#5a2a7a']; },
    enter(p) {
      from = p && p.from;
      const draft = saved() && saved().draft();
      fresh(draft ? draft.d : START, draft ? draft.id : null); go('edit'); st = 0; prize = null;
    },
    update(dt) {
      st += dt; vt += dt; since += dt; fx.update(dt);
      if (view === 'show' && vt < 3300 && Math.floor(vt / POSE_MS) !== Math.floor((vt - dt) / POSE_MS)) fx.burst(40 + (vt * 7) % 64, 60 + (vt * 3) % 60, 'sparkle', 6);
    },
    draw(ctx) { ({ edit: drawEdit, show: drawShow, closet: drawCloset })[view](ctx); fx.draw(ctx); },
    // the second half of a double tap must not press what has just appeared under the finger
    onTap(e) { if (since < LOCK_MS) return; ({ edit: tapEdit, show: tapShow, closet: tapCloset })[view](e.x, e.y); },
    // a tap that slid a little still counts, if it stayed on one button
    onSwipe(e) { if (Math.hypot(e.dx, e.dy) < 24) scene.onTap(e); },
  };
  return scene;

  // ---------------- the studio ----------------
  function drawEdit(ctx) {
    drawTaller(ctx);
    const s = designedSprite('aj', g.d), k = 3.5, pop = 1 + 0.03 * Math.max(0, 1 - vt / 180);
    drawShadow(ctx, W / 2, TALLER_Y, s.w * k * 0.7);
    ctx.save(); ctx.translate(W / 2, TALLER_Y + breath(st)); ctx.scale(pop, pop); drawBig(ctx, s, -s.w * k / 2, -s.h * k, k); ctx.restore();
    backButton(ctx, T.atras); drawText(ctx, T.t_taller, 85, 6, '#8a2a5a', { align: 'center' }); button(ctx, HELP, '?', { fill: '#9ad8f8' });
    rect(ctx, CLOSET_BTN, '#ffffff', LINE); drawBig(ctx, SPRITES.i_hanger, CLOSET_BTN.x + 11, CLOSET_BTN.y + 4, 2); drawText(ctx, T.talCloset, CLOSET_BTN.x + 20, CLOSET_BTN.y + 25, LINE, { align: 'center' });
    rect(ctx, DICE_BTN, '#d8b8f8', LINE); drawBig(ctx, SPRITES.i_dice, DICE_BTN.x + 7, DICE_BTN.y + 3, 3);
    ctx.fillStyle = '#5a2a7a'; ctx.fillRect(0, 145, W, 111);
    TABS.forEach((name, i) => { const r = TAB(i), on = g.tab === name; rect(ctx, r, on ? '#fff6ee' : '#8a5aa8', LINE); drawBig(ctx, SPRITES[ICONS[i]], r.x + 5, r.y + 2, 2); if (on) { ctx.fillStyle = '#fff6ee'; ctx.fillRect(r.x + 1, r.y + r.h - 1, r.w - 2, 2); } });
    ctx.fillStyle = '#fff6ee'; ctx.fillRect(0, 168, W, 59);
    ({ pieza: drawPieces, corte: drawCuts, color: drawColors, dibujo: drawPatterns, extras: drawExtras })[g.tab](ctx);
    button(ctx, DONE, T.talDone, { fill: '#7be07b' });
  }
  function tile(ctx, r, on, d) { rect(ctx, r, on ? ON : '#e8dcf4', on ? '#d8384a' : '#b8a4cc'); mini(ctx, r, d); }
  function mini(ctx, r, d) { const s = designedSprite('aj', d); drawBig(ctx, s, r.x + (r.w - s.w * 1.5) / 2, r.y + r.h - 3 - s.h * 1.5, 1.5); }
  function drawPieces(ctx) { PIECES.forEach((p, i) => tile(ctx, PIECE(i), g.d.piece === p, p === g.d.piece ? g.d : cleanDesign({ ...g.d, piece: p, cut: 0 }))); }
  function drawCuts(ctx) {
    CUTS[g.d.piece].forEach((_, i) => tile(ctx, CUT(i), g.d.cut === i, cleanDesign({ ...g.d, cut: i })));
    for (let i = 0; i < 3; i++) tile(ctx, CUT(i + 3), g.d.sleeve === i, cleanDesign({ ...g.d, sleeve: i }));
  }
  function swatches(ctx, current) {
    COLORS.forEach((c, i) => { const r = COLOR(i); rect(ctx, r, c, i === current ? LINE : '#c8b8d0'); if (i === current) { ctx.fillStyle = LINE; for (const [x, y, w, h] of [[0, 0, r.w, 2], [0, r.h - 2, r.w, 2], [0, 0, 2, r.h], [r.w - 2, 0, 2, r.h]]) ctx.fillRect(r.x + x, r.y + y, w, h); drawText(ctx, '★', r.x + r.w / 2, r.y + 5, i === 11 || i === 7 || i === 8 ? '#ffffff' : LINE, { align: 'center' }); } });
  }
  function drawColors(ctx) {
    if (twoTone(g.d)) ['c1', 'c2'].forEach((p, i) => button(ctx, PART(i), i ? T.talBottom : T.talTop, { fill: g.part === p ? ON : '#e8dcf4', border: g.part === p ? '#d8384a' : '#b8a4cc' }));
    else centerText(ctx, T.tu_cloth, 176, '#5a2a7a');
    swatches(ctx, g.d[g.part]);
  }
  function drawPatterns(ctx) {
    PATTERNS.forEach((name, i) => {
      const r = PATTERN(i), on = g.d.pattern === name; rect(ctx, r, COLORS[g.d.c1], on ? '#d8384a' : '#b8a4cc');
      ctx.fillStyle = COLORS[g.d.c3]; for (let y = 0; y < r.h - 4; y++) for (let x = 0; x < r.w - 4; x++) if (patternAt(name, x + 1, y + 1)) ctx.fillRect(r.x + 2 + x, r.y + 2 + y, 1, 1);
      if (on) { ctx.fillStyle = '#d8384a'; ctx.fillRect(r.x, r.y + r.h - 3, r.w, 3); ctx.fillRect(r.x, r.y, r.w, 2); }
    });
    swatches(ctx, g.d.c3);
  }
  function drawExtras(ctx) {
    EXTRAS.forEach((e, i) => { const r = EXTRA(i), on = g.d.extras.includes(e), [icon, name] = EXTRA_ART[e]; rect(ctx, r, on ? ON : '#e8dcf4', on ? '#d8384a' : '#b8a4cc'); const s = SPRITES[icon]; drawBig(ctx, s, r.x + (r.w - s.w * 1.5) / 2, r.y + 1 + (14 - s.h * 1.5) / 2, 1.5); drawText(ctx, name, r.x + r.w / 2, r.y + 16, LINE, { align: 'center' }); });
  }

  function tapEdit(x, y) {
    if (!app.practice) {
      if (hit(BACK, x, y)) { tap(); goBack(app, gameId, from); return; }
      if (hit(HELP, x, y)) { tap(); app.startGame(gameId, 'AJ', { tutorial: true, ...(from ? { from } : {}) }); return; }
      if (hit(CLOSET_BTN, x, y)) { tap(); go('closet'); return; }
      if (hit(DONE, x, y)) { finish(); return; }
    }
    if (hit(DICE_BTN, x, y)) { change(() => g.surprise(), 'cartwheel'); fx.burst(W / 2, 90, 'sparkle', 10); return; }
    const t = TABS.findIndex((_, i) => hit(TAB(i), x, y));
    if (t >= 0) { tap(); g.openTab(TABS[t]); return; }
    const on = (n, r, f) => { for (let i = 0; i < n; i++) if (hit(r(i), x, y)) { change(() => f(i)); return true; } return false; };
    if (g.tab === 'pieza') on(4, PIECE, g.piece);
    else if (g.tab === 'corte') on(6, CUT, (i) => (i < 3 ? g.cut(i) : g.sleeve(i - 3)));
    else if (g.tab === 'color') {
      if (twoTone(g.d)) for (const i of [0, 1]) if (hit(PART(i), x, y)) { tap(); g.part = i ? 'c2' : 'c1'; return; }
      on(COLORS.length, COLOR, g.color);
    } else if (g.tab === 'dibujo') { if (!on(PATTERNS.length, PATTERN, g.pattern)) on(COLORS.length, COLOR, g.patternColor); }
    else on(EXTRAS.length, EXTRA, g.extra);
  }
  function change(f, s = 'good') { f(); tap(s); vt = 0; keep(); }

  // ---------------- AJ shows it off ----------------
  function drawShow(ctx) {
    drawTaller(ctx);
    ctx.fillStyle = '#5a2a7a'; ctx.fillRect(0, 214, W, 42);
    const i = Math.floor(vt / POSE_MS), name = i < 12 ? POSES[i % POSES.length] : i % 4 < 2 ? 'aj' : 'aj_smile', s = designedSprite(name, g.d), k = 3;
    const lift = name === 'aj_jump' || name === 'aj_dance_up' ? Math.sin((vt % POSE_MS) / POSE_MS * Math.PI) * 12 : 0;
    drawShadow(ctx, W / 2, TALLER_Y, s.w * k * 0.6); drawBig(ctx, s, W / 2 - s.w * k / 2, TALLER_Y - s.h * k - lift, k, { frame: i });
    centerText(ctx, T.talWow, 14, '#8a2a5a');
    if (prize.dailyDone) banner(ctx, '★ ' + T.retoDone + ' ★', 156, '#7be07b');
    if (prize.newStickers.length) {
      const sticker = STICKERS.find((x) => x.id === prize.newStickers[Math.floor(vt / 1500) % prize.newStickers.length]);
      rect(ctx, { x: 59, y: 170, w: 26, h: 24 }, '#fff6e0', '#e2b33a'); drawBig(ctx, SPRITES[sticker.icon], 63, 173, 2);
      banner(ctx, T.newSticker + ' ' + sticker.name, 200, '#f8d84a');
    }
    [T.talAgain, T.talCloset, T.home].forEach((t, j) => button(ctx, SHOW_BTN(j), t, { fill: ['#f8d84a', '#ffffff', '#9ad8f8'][j] }));
  }
  function banner(ctx, text, y, color) {
    ctx.fillStyle = 'rgba(26,20,32,0.8)'; const two = text.length > 23, cut = two ? text.indexOf('! ') + 1 : text.length;
    ctx.fillRect(0, y - (two ? 4 : 2), W, two ? 18 : 11); drawText(ctx, text.slice(0, cut), W / 2, y - (two ? 3 : 0), color, { align: 'center' });
    if (two) drawText(ctx, text.slice(cut + 1), W / 2, y + 6, '#ffffff', { align: 'center' });
  }
  function tapShow(x, y) {
    const i = [0, 1, 2].findIndex((n) => hit(SHOW_BTN(n), x, y)); if (i < 0) return;
    tap();
    if (i === 0) { fresh(); go('edit'); } else if (i === 1) go('closet'); else app.goTo('home');
  }

  // ---------------- the closet ----------------
  function drawCloset(ctx) {
    const list = saved().designs(), worn = saved().outfit('AJ');
    drawMenuBg(ctx, st, '#5a2a7a'); backButton(ctx, T.atras);
    drawText(ctx, `${T.talCloset} ${list.length}/${MAX_DESIGNS}`, W - 4, 6, '#ffffff', { align: 'right' });
    const hint = (sure && T.talAsk) || note || (!list.length ? T.talEmpty : picked ? '' : T.talPick); if (hint) centerText(ctx, hint, 21, '#f8d84a');
    for (let i = 0; i < MAX_DESIGNS; i++) {
      const r = SLOT(i), e = list[i]; rect(ctx, r, !e ? '#4a2566' : e.id === picked ? ON : '#fff6ee', e && e.id === picked ? '#d8384a' : '#2e1546');
      if (e) { mini(ctx, r, e.d); if (e.id === worn) drawBig(ctx, SPRITES.star, r.x + 2, r.y + 2, 1); } else drawBig(ctx, SPRITES.i_hanger, r.x + 12, r.y + 20, 1);
    }
    if (picked) [T.talWear, T.talEdit, sure ? T.talSure : T.talDelete].forEach((t, i) => button(ctx, ACTION(i), t, { fill: ['#7be07b', '#9ad8f8', sure ? '#ff8a8a' : '#ffffff'][i] }));
    button(ctx, NEW_BTN, T.talNew);
  }
  function tapCloset(x, y) {
    const list = saved().designs(), e = list.find((d) => d.id === picked), action = e ? [0, 1, 2].find((i) => hit(ACTION(i), x, y)) : undefined;
    if (action === 2) {
      if (!sure) { sure = true; tap(); return; }
      saved().deleteDesign(e.id); if (g.id === e.id) g.id = null; tap('bad'); picked = null; sure = false; note = null; return;
    }
    sure = false;
    if (action === 0) { saved().setOutfit('AJ', e.id); tap('cheer'); fx.burst(SLOT(list.indexOf(e)).x + 16, SLOT(list.indexOf(e)).y + 26, 'sparkle', 12); return; }
    if (action === 1) { tap(); fresh(e.d, e.id); keep(); go('edit'); return; }
    if (hit(BACK, x, y)) { tap(); go('edit'); return; }
    if (hit(NEW_BTN, x, y)) { tap(); fresh(); keep(); go('edit'); return; }
    const i = list.findIndex((_, n) => hit(SLOT(n), x, y));
    if (i >= 0) { tap(); picked = list[i].id; note = null; } else picked = null;
  }
}
