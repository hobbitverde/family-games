// Per-player progress on this phone: skill levels, stickers, outfits, daily family challenge.
// Kept apart from the scoreboard so a broken save here can never touch the scores.
import { STICKERS, totalsDelta } from '../data/stickers.js';
import { challengeFor } from '../data/challenges.js';
import { OUTFITS } from '../data/outfits.js';
import { cleanDesign, MAX_DESIGNS } from '../data/clothes.js';

const KEY = 'familyGames.progress.v1';
export const PLAYERS = ['D', 'AJ', 'L'];
export const LEVELS = { penalty: { max: 5 }, dribble: { max: 5 }, dominadas: { max: 5 }, beam: { max: 5 }, dance: { max: 5 }, mathSprint: { max: 8 }, ajHomework: { max: 5 }, counting: { max: 4 }, ballet: { max: 1 } };
export const START_LEVEL = { mathSprint: { D: 3, AJ: 2, L: 1 } };

const pad = (n) => String(n).padStart(2, '0');
export const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayBefore = (key) => { const [y, m, d] = key.split('-').map(Number); return dateKey(new Date(y, m - 1, d - 1)); };
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Mi Taller: AJ's closet and the design she is working on (id: the saved one it changes, or null)
function cleanStudio(raw) {
  const s = isObj(raw) ? raw : {}, seen = new Set();
  const list = (Array.isArray(s.list) ? s.list : []).filter((e) => isObj(e) && /^t\d+$/.test(e.id) && isObj(e.d) && !seen.has(e.id) && seen.add(e.id)).slice(0, MAX_DESIGNS).map((e) => ({ id: e.id, d: cleanDesign(e.d) }));
  return { list, draft: isObj(s.draft) && isObj(s.draft.d) ? { id: list.some((e) => e.id === s.draft.id) ? s.draft.id : null, d: cleanDesign(s.draft.d) } : null };
}

function clean(raw) {
  const d = isObj(raw) ? raw : {};
  const per = (v) => (isObj(v) ? v : {});
  const out = { levels: per(d.levels), stickers: per(d.stickers), totals: per(d.totals), outfits: per(d.outfits), daily: per(d.daily), tutorials: per(d.tutorials), studio: cleanStudio(d.studio) };
  for (const p of PLAYERS) {
    out.stickers[p] = Array.isArray(out.stickers[p]) ? out.stickers[p].filter((s) => typeof s === 'string') : [];
    out.totals[p] = per(out.totals[p]);
    out.tutorials[p] = Array.isArray(out.tutorials[p]) ? out.tutorials[p].filter((s) => typeof s === 'string') : [];
  }
  for (const g of Object.keys(out.levels)) out.levels[g] = per(out.levels[g]);
  return out;
}

export function createProgress(storage, today = () => dateKey(new Date())) {
  let data;
  try { data = clean(JSON.parse(storage && storage.getItem(KEY))); } catch { data = clean(null); }
  const save = () => { try { storage && storage.setItem(KEY, JSON.stringify(data)); } catch { /* memory only */ } };
  const clamp = (gameId, n) => Math.max(1, Math.min((LEVELS[gameId] || { max: 1 }).max, Math.round(Number(n) || 1)));

  const api = {
    today,
    level(gameId, player) {
      const v = data.levels[gameId] && data.levels[gameId][player];
      return clamp(gameId, v != null ? v : (START_LEVEL[gameId] && START_LEVEL[gameId][player]) || 1);
    },
    setLevel(gameId, player, n) { (data.levels[gameId] ||= {})[player] = clamp(gameId, n); save(); },
    stickers: (player) => [...(data.stickers[player] || [])],
    award(player, id) {
      const list = (data.stickers[player] ||= []);
      if (list.includes(id)) return false;
      list.push(id); save(); return true;
    },
    totals: (player) => ({ ...(data.totals[player] || {}) }),
    addTotals(player, partial) {
      const t = (data.totals[player] ||= {});
      for (const [k, v] of Object.entries(partial)) {
        if (typeof v === 'number') t[k] = (Number(t[k]) || 0) + v;
        else if (Array.isArray(v)) t[k] = [...new Set([...(Array.isArray(t[k]) ? t[k] : []), ...v])];
      }
      save();
    },
    outfit: (player) => data.outfits[player] || null,
    setOutfit(player, id) { data.outfits[player] = id; save(); },
    tutorialSeen: (gameId, player) => (data.tutorials[player] || []).includes(gameId),
    markTutorial(gameId, player) { if (!api.tutorialSeen(gameId, player)) { (data.tutorials[player] ||= []).push(gameId); save(); } },
    // has anyone played on this phone yet?
    started: () => data.studio.list.length > 0 || PLAYERS.some((p) => data.tutorials[p].length || data.stickers[p].length || Object.keys(data.totals[p]).length),
    _data: () => data, _save: save,
    unlockedOutfits: (player) => [
      ...(OUTFITS[player] || []).filter((o) => api.stickers(player).length >= o.need),
      ...(player === 'AJ' ? data.studio.list.map(({ id, d }) => ({ id, need: 0, swaps: {}, design: d })) : []),
    ],
    designs: () => data.studio.list.map((e) => ({ ...e })),
    draft: () => data.studio.draft,
    setDraft(d, id = null) { data.studio.draft = d ? { id, d: cleanDesign(d) } : null; save(); },
    // Saves a design, over the old one when id is given. Returns its id, or null when the closet is full.
    saveDesign(d, id = null) {
      const list = data.studio.list, old = list.find((e) => e.id === id);
      if (old) { old.d = cleanDesign(d); save(); return id; }
      if (list.length >= MAX_DESIGNS) return null;
      const next = 't' + (1 + Math.max(0, ...list.map((e) => Number(e.id.slice(1)))));
      list.push({ id: next, d: cleanDesign(d) }); save(); return next;
    },
    deleteDesign(id) {
      const s = data.studio; s.list = s.list.filter((e) => e.id !== id);
      if (s.draft && s.draft.id === id) s.draft.id = null;
      if (data.outfits.AJ === id) delete data.outfits.AJ;
      save();
    },
    daily() {
      const today = api.today(), d = data.daily, last = typeof d.lastDone === 'string' ? d.lastDone : null;
      // a phone clock moved backwards: a later day already done counts as done today
      const alive = !!last && last >= dayBefore(today);
      return { challenge: challengeFor(today), done: !!last && last >= today, streak: alive ? Math.max(0, Number(d.streak) || 0) : 0, stars: Math.max(0, Number(d.stars) || 0) };
    },
    completeDaily() {
      const today = api.today(), d = data.daily;
      if (typeof d.lastDone === 'string' && d.lastDone >= today) return false;
      d.streak = d.lastDone === dayBefore(today) ? (Number(d.streak) || 0) + 1 : 1;
      d.stars = (Number(d.stars) || 0) + 1; d.lastDone = today; save();
      return true;
    },
    record(gameId, player, stats = {}) {
      if (stats.level != null) api.setLevel(gameId, player, stats.level);
      api.addTotals(player, totalsDelta(gameId, stats));
      const totals = api.totals(player), have = api.stickers(player), newStickers = [];
      for (const st of STICKERS) {
        if (st.gameId !== gameId || have.includes(st.id)) continue;
        let ok = false; try { ok = !!st.test(stats, totals); } catch { ok = false; }
        if (ok && api.award(player, st.id)) newStickers.push(st.id);
      }
      const day = api.daily();
      let dailyDone = false;
      if (!day.done && day.challenge.gameId === gameId) { let ok = false; try { ok = !!day.challenge.test(stats); } catch { ok = false; } if (ok) dailyDone = api.completeDaily(); }
      return { newStickers, dailyDone };
    },
  };
  return api;
}
