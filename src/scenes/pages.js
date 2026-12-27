// The scoreboard and sticker book show the games four to a page.
import { GAMES } from '../games/index.js';
import { W } from '../engine/screen.js';
import { button } from './ui.js';

export const PER_PAGE = 4, PAGES = Math.ceil(GAMES.length / PER_PAGE);
export const PAGE_BTN = { x: 32, y: 229, w: 80, h: 24 };
export const pageGames = (page) => GAMES.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
export const pageRow = (i) => ({ y: 34 + i * 48, h: 46 });
export function drawPageButton(ctx, page) { button(ctx, PAGE_BTN, `< ${page + 1}/${PAGES} >`); }
// left half: the page before; right half: the next one
export const turnPage = (page, x) => (page + (x < PAGE_BTN.x + PAGE_BTN.w / 2 ? PAGES - 1 : 1)) % PAGES;
export function divider(ctx, y) { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(6, y, W - 12, 1); }
