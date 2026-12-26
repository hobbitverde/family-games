// Pixel art defined as string grids; each character is a PAL key.
import { PAL } from './palette.js';
import { upgradeSprite } from './upgrade.js';
import { FAMILY } from './family.js';

const mk = (rows) => ({ w: rows[0].length, h: rows.length, rows });
const frames = (list) => ({ w: list[0][0].length, h: list[0].length, rows: list[0], frames: list });
const setAt = (row, col, ch) => row.slice(0, col) + ch + row.slice(col + 1);
const pad = (rows, n) => rows.map((r) => '.'.repeat(n) + r + '.'.repeat(n));

const DAD = [
  '...h.hh.hh....',
  '..hhhhhhhhhh..',
  '..hhhhhhhhhh..',
  '..hhttttttthh.',
  '..htkkktkkkth.',
  '..htkvktkvkth.',
  '...tkkktkkkt..',
  '...ttttttttt..',
  '...hhttttthh..',
  '...hhhrrrhhh..',
  '....hhhhhhh...',
  '.....tttt.....',
  '...nnnnnnnn...',
  '..nnnnnnnnnn..',
  '.nnnnnnnnnnnn.',
  '.nnnnnnnnnnnn.',
  '.nnnnnnnnnnnn.',
  '.nnnnnkkknnnn.',
  '.nnnttkvkttnn.',
  '.nnnnnkkknnnn.',
  '.nnnnnnnnnnnn.',
  '.nnnnnnnnnnnn.',
  '..nnnnnnnnnn..',
  '..jjjjjjjjjj..',
  '..jjjjjjjjjj..',
  '..jjjjjjjjjj..',
  ...Array(7).fill('..jjjj..jjjj..'),
  '.kkkk....kkkk.',
];
// Dad looking up from his phone, waving.
const DAD_UP = DAD.map((r, i) => {
  if (i === 9) return '...hhrrrrrhh..';
  if (i >= 17 && i <= 19) return '.nnnnnnnnnnnn.';
  if (i >= 8 && i <= 13) return setAt(r, 13, 't');
  return r;
});

const MOM = [
  '....hhhhhh....',
  '...hhhhhhhh...',
  '..hhhhhhhhhh..',
  '..hhssssssshh.',
  '..hhskssskshh.',
  '..hhssssssshh.',
  '..hhssrrrsshh.',
  '..hhhsssssshh.',
  '..hhh.sss.hhh.',
  '..hhOOOOOOOhh.',
  '..OOOOOOOOOO..',
  ...Array(8).fill('.OOOOOOOOOOOO.'),
  '.sOOOOOOOOOOs.',
  '.sOOOOOOOOOOy.',
  '..OOOOOOOOOO..',
  '..jjjjjjjjjj..',
  '..jjjjjjjjjj..',
  '..jjjjjjjjjj..',
  ...Array(8).fill('..jjjj..jjjj..'),
  '.kkkk....kkkk.',
];

const D = [
  '..h..h.hh.h...',
  '.hhh.hhhhh.hh.',
  '.hhhhhhhhhhhh.',
  'hhhhhhhhhhhhhh',
  '.hhtttttttthh.',
  '..htkkktkkkth.',
  '..htkvktkvkth.',
  '...tkkktkkkt..',
  '...tttttttt...',
  '...ttttrrttt..',
  '....tttttt....',
  '.....tttt.....',
  '...wwwggwww...',
  '..wwwwwwwwww..',
  '.gwwwwwwwwwwg.',
  '.twwwwgggwwwt.',
  '.twwwwwwgwwwt.',
  '.twwwwwgwwwwt.',
  '.twwwwwgwwwwt.',
  '.twwwwwwwwwwt.',
  '.twwwwwwwwwwt.',
  '..wwwwwwwwww..',
  '..gggggggggg..',
  '..wwwwwwwwww..',
  '..wwwwwwwwww..',
  '..wwww..wwww..',
  ...Array(4).fill('...tt....tt...'),
  ...Array(7).fill('...ww....ww...'),
  '..kkk....kkk..',
];
// SIUUU: arms flung out, then the spin (back view).
const D_ARMS = pad(D, 2).map((r, i) => {
  if (i === 13) return 'tttt' + r.slice(4, 14) + 'tttt';
  if (i >= 14 && i <= 20) return r.slice(0, 3) + 'w' + r.slice(4, 14) + 'w' + r.slice(15);
  return r;
});
const D_BACK = D_ARMS.map((r, i) => (i >= 4 && i <= 10 ? r.replace(/[tkv]/g, 'h').replace(/r/g, 'h') : i >= 15 && i <= 18 ? r.replace(/g/g, 'g') : r));

const AJ = [
  '....bbbbbb....',
  '...bbbbbbbb...',
  '..bbbbbbbbbb..',
  '..bbttttttbb..',
  '..bbtkttktbb..',
  '..bbttttttbb..',
  '..bbtrrrrtbb..',
  '..bbbttttbbb..',
  '..bbb.tt.bbb..',
  '..bbLLLLLLbb..',
  '..bLLLLLLLLb..',
  '.tbLLLLLLLLbt.',
  '.tbLLLLLLLLbt.',
  '.t.LLLLLLLL.t.',
  '.t.LLLLLLLL.t.',
  '...LLLLLLLL...',
  '...LLLLLLLL...',
  '...LLL..LLL...',
  ...Array(11).fill('...tt....tt...'),
  '..PPP....PPP..',
];
// AJ arms up: ta-da!
const AJ_UP = AJ.map((r, i) => {
  let s = r;
  if (i >= 11 && i <= 14) s = setAt(setAt(s, 1, '.'), 12, '.');
  if (i >= 2 && i <= 9) s = setAt(setAt(s, 0, 't'), 13, 't');
  return s;
});

const L = [
  '...bbbbbb...',
  '..bbbbbbbb..',
  '.bbttttttbb.',
  'bbtkttttktbb',
  'b.tPttttPt.b',
  '..ttrrrrtt..',
  '...tttttt...',
  '....tttt....',
  '...PPPPPP...',
  '..PPPPPPPP..',
  '.tPPPPPPPPt.',
  '.tPPPPPPPPt.',
  '..PPPPPPPP..',
  '.PPPPPPPPPP.',
  'PPPPPPPPPPPP',
  ...Array(6).fill('...tt..tt...'),
  '..PPP..PPP..',
];
const L_TALK = L.map((r, i) => (i === 5 ? '..tttkkttt..' : r));
// L twirling: arms up over her head.
const L_TWIRL = L.map((r, i) => (i >= 10 && i <= 11 ? '..PPPPPPPP..' : i >= 0 && i <= 2 ? setAt(setAt(r, 0, 't'), 11, 't') : r));


// Small pictures for AJ's spelling words.
const ICONS = {
  // spelling pictures
  i_egg: ['.........', '...www...', '..wwwww..', '.wwwwwww.', '.wwwwwww.', '.wwwwwww.', '.wwwwwww.', '..wwwww..', '...www...'],
  i_cake: ['....r....', '....y....', '..PPPPP..', '.PPPPPPP.', '.wwwwwww.', '.PPPPPPP.', '.wwwwwww.', '.PPPPPPP.', '.........'],
  i_hat: ['.........', '...LLL...', '..LLLLL..', '..LLLLL..', '..PPPPP..', '..LLLLL..', 'LLLLLLLLL', '.........', '.........'],
  i_key: ['.........', '.yyy.....', 'y...y....', 'y...yyyyy', 'y...y.y.y', '.yyy..y..', '.........', '.........', '.........'],
  i_cup: ['.........', '.ccccc...', '.ccccccc.', '.ccccc.c.', '.ccccc.c.', '.cccccc..', '..ccc....', '.ccccc...', '.........'],
  i_boat: ['....r....', '....rr...', '....rrr..', '....w....', '....w....', 'bbbbbbbbb', '.bbbbbbb.', 'ccccccccc', '.........'],
  i_frog: ['.........', '.ww...ww.', '.wkn.nkw.', '.nnnnnnn.', 'nnnnnnnnn', 'nnmmmmmnn', '.nnnnnnn.', 'nn.....nn', '.........'],
  i_bee: ['...v.v...', '..vv.vv..', '.........', '.yykyky..', 'kyykykyyk', '.yykyky..', '.........', '.........', '.........'],
  i_cloud: ['.........', '.........', '...www...', '..wwwww..', '.wwwwwwww', 'wwwwwwwww', 'wwwwwwwww', '.vvvvvvv.', '.........'],
  i_clock: ['..kkkkk..', '.kwwwwwk.', 'kwwwkwwwk', 'kwwwkwwwk', 'kwwwkkkwk', 'kwwwwwwwk', 'kwwwwwwwk', '.kwwwwwk.', '..kkkkk..'],
  i_kite: ['....O....', '...OrO...', '..OrrrO..', '.OrrrrrO.', '..OrrrO..', '...OrO...', '....k....', '.....k...', '....r.k..'],
  i_duck: ['.........', '..yyy....', '.yykyOO..', '..yyy....', '.yyyyyyy.', 'yyyyyyyy.', '.yyyyyy..', '..OO.OO..', '.........'],
  i_lemon: ['.........', '......n..', '..yyyyn..', '.yyyyyyy.', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '.........', '.........'],
  i_grapes: ['....N....', '...N.....', '..LLLL...', '.LLLLLL..', '..LLLLL..', '..LLLL...', '...LL....', '....L....', '.........'],
  i_bell: ['....y....', '...yyy...', '..yyyyy..', '..yyyyy..', '..yyyyy..', '.yyyyyyy.', 'yyyyyyyyy', '....k....', '.........'],
  i_rainbow: ['.........', '..rrrrr..', '.rOOOOOr.', 'rOyyyyyOr', 'rOynnnyOr', 'rOyn.nyOr', 'rOyn.nyOr', '.........', '.........'],

  i_lock: ['..xxxxx..', '.x.....x.', '.x.....x.', 'yyyyyyyyy', 'yyyykyyyy', 'yyykkkyyy', 'yyyykyyyy', 'yyyyyyyyy', '.........'],
  i_butterfly: ['.........', 'PP.....PP', 'PPP.k.PPP', 'PyPPkPPyP', 'PPPPkPPPP', '.PPPkPPP.', '.PP.k.PP.', '.P.....P.', '.........'],
  // sticker pictures
  i_trophy: ['.yyyyyyy.', 'yyyyyyyyy', 'y.yyyyy.y', 'y.yyyyy.y', '.yyyyyyy.', '...yyy...', '....y....', '...ggg...', '..ggggg..'],
  i_medal: ['.r.....c.', '..r...c..', '...r.c...', '....r....', '...yyy...', '..yyyyy..', '..yygyy..', '..yyyyy..', '...yyy...'],
  i_note: ['....LLLL.', '....L..L.', '....L..L.', '....L..L.', '....L..L.', '..LLL.LLL', '.LLLLLLLL', '.LLL..LLL', '.........'],
  i_pencil: ['.......Pk', '......yyP', '.....yyy.', '....yyy..', '...yyy...', '..yyy....', '.nyy.....', '.nn......', 'k........'],
  i_bolt: ['.....yy..', '....yy...', '...yy....', '..yyyyy..', '....yy...', '...yy....', '..yy.....', '.yy......', '.y.......'],
  // beam inputs: tap, swipe up, swipe right (flipped for left), hold
  i_tap: ['.........', '...www...', '..wwwww..', '.wwwwwww.', '.wwwwwww.', '.wwwwwww.', '..wwwww..', '...www...', '.........'],
  i_up: ['....w....', '...www...', '..wwwww..', '.www.www.', '....w....', '....w....', '....w....', '....w....', '....w....'],
  i_down: ['....w....', '....w....', '....w....', '....w....', '....w....', '.www.www.', '..wwwww..', '...www...', '....w....'],
  i_side: ['.........', '.....w...', '.....ww..', 'wwwwwwww.', 'wwwwwwwww', 'wwwwwwww.', '.....ww..', '.....w...', '.........'],
  i_hold: ['.yyyyyyy.', 'y.......y', 'y.wwwww.y', 'y.wwwww.y', 'y.wwwww.y', 'y.wwwww.y', 'y.wwwww.y', 'y.......y', '.yyyyyyy.'],
  // the tutorial's pointing hand; the fingertip is the top-left corner of the art
  hand: ['.tt......', '.tt......', '.tt......', '.tt......', '.tttttt..', '.ttttttt.', 'tttttttt.', 'tttttttt.', '.ttttttt.', '..ttttt..', '..wwwww..', '..wwwww..'],
  i_sun: ['....y....', '.y..y..y.', '..yyyyy..', '.yyyyyyy.', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '.y..y..y.', '....y....'],
  i_cat: ['O.....O..', 'OO...OO..', 'OOOOOOO..', 'OkOOOkO..', 'OOOrOOO..', '.OOOOO...', '.OOOOOO.O', '.OOOOOOOO', '.O.O.O.O.'],
  i_dog: ['bb.....bb', 'bbbbbbbbb', '.bkbbbkb.', '.bbbbbbb.', '..bbkbb..', '..brrrb..', '...bbb...', '..bbbbb..', '.bb...bb.'],
  i_house: ['....r....', '...rrr...', '..rrrrr..', '.rrrrrrr.', 'rrrrrrrrr', '.wwwwwww.', '.wvwwwvw.', '.wwwbwww.', '.wwwbwww.'],
  i_moon: ['...yyy...', '..yyy....', '.yyy.....', '.yyy.....', '.yyy.....', '.yyy.....', '.yyyy....', '..yyyyy..', '...yyy...'],
  i_tree: ['...nnn...', '..nnnnn..', '.nnnNnnn.', 'nnnnnnnnn', '.nnNnnnn.', '..nnnnn..', '....b....', '....b....', '...bbb...'],
  i_fish: ['.........', '..ccc...c', '.ccccc.cc', 'ckccccccc', 'ccccccccc', '.ccccc.cc', '..ccc...c', '.........', '.........'],
  i_apple: ['....N....', '...N.....', '.rr.rr...', 'rrrrrrr..', 'rwrrrrr..', 'rrrrrrr..', 'rrrrrrr..', '.rrrrr...', '..r.r....'],
  i_book: ['.........', 'ccccccccc', 'cwwwcwwwc', 'ckkwckkwc', 'cwwwcwwwc', 'ckkwckkwc', 'cwwwcwwwc', 'ccccccccc', '.........'],
  i_milk: ['...www...', '..wwwww..', '.wwwwwww.', '.wcccccw.', '.wcwwwcw.', '.wcwwwcw.', '.wcccccw.', '.wwwwwww.', '.wwwwwww.'],
  i_shoe: ['.........', '.........', 'rr.......', 'rrr......', 'rrrrr....', 'rrrrrrr..', 'rrrrrrrrr', 'wwwwwwwww', '.........'],
  i_bird: ['.........', '..yyy....', '.yykyyO..', 'yyyyyy...', 'yyyyyyyy.', '.yyyyyyy.', '..yyyyy..', '...k.k...', '.........'],
  i_bread: ['.........', '.........', '..ggggg..', '.ggggggg.', 'ggOgOgOgg', 'ggggggggg', 'ggggggggg', '.........', '.........'],
  i_flower: ['....P....', '..P.P.P..', '...PyP...', '..PyyyP..', '...PyP...', '..P.N.P..', '....N....', '..NNN....', '....N....'],
  // Mi Taller
  i_dress: ['..P...P..', '..PP.PP..', '..PPPPP..', '...PPP...', '...ggg...', '..PPPPP..', '..PPPPP..', '.PPPPPPP.', 'PPPPPPPPP'],
  i_scissors: ['x.......x', 'xx.....xx', '.xx...xx.', '..xx.xx..', '...xxx...', '..rrxrr..', '.rr...rr.', 'r.r...r.r', '.rr...rr.'],
  i_brush: ['.......bb', '......bbb', '.....bbb.', '....bbb..', '...xxb...', '..rxx....', '.rrrx....', 'rrrr.....', 'rr.......'],
  i_dots: ['wwwwwwwww', 'wrrwwwrrw', 'wrrwwwrrw', 'wwwwwwwww', 'wwwwrrwww', 'wwwwrrwww', 'wrrwwwwww', 'wrrwwwrrw', 'wwwwwwrrw'],
  i_bow: ['.........', 'rr.....rr', 'rrr...rrr', 'rrrrwrrrr', '.rrwwwrr.', 'rrrrwrrrr', 'rrr...rrr', 'rr.....rr', '.........'],
  i_belt: ['.........', '.........', '.........', 'rrrggggrr', 'rrrgrrgrr', 'rrrggggrr', '.........', '.........', '.........'],
  i_ruffle: ['.........', '..PPPPP..', '..PPPPP..', '.PPPPPPP.', '.PPPPPPP.', 'PPPPPPPPP', 'wwwwwwwww', 'ww.www.ww', '.........'],
  i_sparkle: ['..y......', '..y...w..', 'yyyyy.w..', '..y.wwwww', '..y...w..', '......w..', '.w.......', 'www..y...', '.w..yyy..'],
  i_necklace: ['g.......g', 'g.......g', '.g.....g.', '.g.....g.', '..g...g..', '...ggg...', '...vvv...', '...vvv...', '....v....'],
  i_hanger: ['....xx...', '...x..x..', '......x..', '....xx...', '....x....', '...xxx...', '.xx...xx.', 'xxxxxxxxx', '.........'],
  i_dice: ['.........', '.wwwwwww.', '.wkwwwkw.', '.wwwwwww.', '.wwwkwww.', '.wwwwwww.', '.wkwwwkw.', '.wwwwwww.', '.........'],
  i_pineapple: ['...N.N...', '....N....', '...NNN...', '..yyyyy..', '.yOyyyOy.', '.yyyOyyy.', '.yOyyyOy.', '.yyyOyyy.', '..yyyyy..'],
};

// The skill-move symbols again in gold, for "now!".
for (const n of ['i_tap', 'i_up', 'i_down']) ICONS[n + '_gold'] = ICONS[n].map((r) => r.replace(/w/g, 'y'));

export const SPRITES = {
  phone_rotate: mk([
    '..kkkkkkkk..', '.kxxxxxxxxk.', '.kvvvvvvvvk.', '.kvvvvvvvvk.', '.kvvvyvvvvk.', '.kvvyyyvvvk.',
    '.kvyyyyyvvk.', '.kvvvyvvvvk.', '.kvvvyvvvvk.', '.kvvvyvvvvk.', '.kvvvvvvvvk.', '.kvvvvvvvvk.',
    '.kxxxxxxxxk.', '.kxxxkkxxxk.', '..kkkkkkkk..',
  ]),
  ...Object.fromEntries(Object.entries(ICONS).map(([k, v]) => [k, mk(v)])),
  dad: mk(DAD),
  dad_phone_up: mk(DAD_UP),
  mom: mk(MOM),
  d: mk(D),
  d_siuuu: frames([D_ARMS, D_BACK]),
  aj: mk(AJ),
  aj_smile: mk(AJ_UP),
  l: mk(L),
  l_talk: mk(L_TALK),
  l_twirl: mk(L_TWIRL),
  car: mk([
    '........cccccccccc..........',
    '.......cvvvvcvvvvvc.........',
    '......cvvvvvcvvvvvvc........',
    '.....cvvvvvvcvvvvvvvc.......',
    '..cccccccccccccccccccccccc..',
    '.cccccccccccccccccccccccccc.',
    'yccccccccccccccccccccccccccr',
    'cccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccc',
    '.ccckkkcccccccccccccckkkccc.',
    '...kkxkk............kkxkk...',
    '...kxxxk............kxxxk...',
    '...kkxkk............kkxkk...',
    '....kkk..............kkk....',
  ]),
  ball: mk(['..kkkk..', '.kwwwwk.', 'kwwkkwwk', 'kwkkkkwk', 'kwwkkwwk', 'kwwwwwwk', '.kwwwwk.', '..kkkk..']),
  ball_gold: mk(['..kkkk..', '.kyyyyk.', 'kyykkyyk', 'kykkkkyk', 'kyykkyyk', 'kyyyyyyk', '.kyyyyk.', '..kkkk..']),
  keeper: mk([
    '......hhhh......',
    '.....hhhhhh.....',
    '.....ssssss.....',
    '.....skssks.....',
    '.....ssssss.....',
    '......ssss......',
    'yy..nnnnnnnn..yy',
    'yynnnnnnnnnnnnyy',
    '..nnnnnnnnnnnn..',
    ...Array(5).fill('....nnnnnnnn....'),
    '....kkkkkkkk....',
    '....kkkkkkkk....',
    '....kkk..kkk....',
    ...Array(6).fill('....ss....ss....'),
    '...kkk....kkk...',
  ]),
  cone: mk(['.....OO.....', '....OOOO....', '....OOOO....', '...wwwwww...', '...wwwwww...', '..OOOOOOOO..', '..OOOOOOOO..', '..OOOOOOOO..', '.wwwwwwwwww.', '.OOOOOOOOOO.', 'OOOOOOOOOOOO', 'OOOOOOOOOOOO']),
  heart: mk(['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...']),
  star: mk(['...y...', '...y...', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', 'y.....y']),
  flag_es: mk(['.kkkkkkkkkkkkk.', ...Array(7).fill('kyyyyyyyyyyyyyk'), '.kkkkkkkkkkkkk.']),
  flag_en: mk(['.kkkkkkkkkkkkk.', ...Array(7).fill('kcccccccccccccck'.slice(0, 15)), '.kkkkkkkkkkkkk.']),
};

// The hand-drawn 16-bit family replaces the old 8-bit one (same names and sizes).
Object.assign(SPRITES, FAMILY);

// Small pictures get the automatic 16-bit treatment.
for (const n of Object.keys(SPRITES)) {
  if (['ball', 'ball_gold', 'car', 'keeper', 'cone', 'heart', 'star', 'flag_es', 'flag_en', 'phone_rotate'].includes(n) || n.startsWith('i_')) {
    SPRITES[n] = upgradeSprite(SPRITES[n]);
  }
}

const cache = new Map();
function bake(grid, w, h, isHex) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  grid.forEach((row, yy) => [...row].forEach((ch, xx) => {
    const col = isHex ? ch : PAL[ch];
    if (col) { x.fillStyle = col; x.fillRect(xx, yy, 1, 1); }
  }));
  return c;
}

export function drawSprite(ctx, sprite, x, y, { frame = 0, flipX = false } = {}) {
  const d = sprite.detail || 1;
  const grid = sprite.frames ? sprite.frames[frame % sprite.frames.length] : d > 1 ? sprite.pixels : sprite.rows;
  let img = cache.get(grid);
  if (img === undefined) { img = bake(grid, sprite.w * d, sprite.h * d, d > 1); cache.set(grid, img); }
  if (!img) return;
  if (d === 1) { x = Math.round(x); y = Math.round(y); }
  if (flipX) { ctx.save(); ctx.translate(x + sprite.w, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, sprite.w, sprite.h); ctx.restore(); }
  else ctx.drawImage(img, x, y, sprite.w, sprite.h);
}
