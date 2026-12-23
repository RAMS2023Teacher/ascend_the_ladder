// Treasures as block art: a small picture per quest, made of blocks two deep, the way items look
// in block games. Each row of a picture is a string; each letter is a colour from INK ('.' is empty).
import { Vox, render } from './voxel.js';

const INK = {
  k: '#3a2414', w: '#ffffff', c: '#efe3c2', y: '#e2b33c', o: '#e0803a', r: '#c23b2e', p: '#e58fb0', u: '#6b3fa0',
  b: '#2f7fb8', t: '#2a8f8a', g: '#3f9a4a', d: '#2f7d3a', n: '#7a4a22', m: '#c79a5a', s: '#a3a9af', a: '#5d6168',
  l: '#9fd6ea', e: '#dcc07e', f: '#ffd23f',
};

export const ITEM_ART = {
  drawing: ['..mmmmmm..', '.mmrmmbmm.', 'mmmmmmmmmm', 'mymmmmmgmm', 'mmmmmm..mm', '.mmumm..m.', '..mmmmmm..'],
  scholastic: ['wwwwwwwww', 'wkkkkkkkw', 'wwwwwwwww', 'waaawaaaw', 'wwwwwaaaw', 'waaawwwww', 'waaawaaaw', 'wwwwwwwww'],
  postcard: ['ccccccccc', 'cncccccnc', 'ccncccncc', 'cccnrnccc', 'ccccrcccc', 'ccccccccc'],
  flag: ['ynrrrrrr.', '.nrryyrr.', '.nrryyrrr', '.nrrrrrr.', '.n.......', '.n.......', '.n.......', '.n.......'],
  memorymap: ['ncccccccn', 'ncgccbccn', 'ncggcbccn', 'ncccbbccn', 'nccbbcrcn', 'nccbccccn', 'ncccccccn'],
  venn: ['....y....', 'nnnnynnnn', 'n...y...n', 'n...y...n', 'yyy.y.yyy', '.y..y..y.', '....y....', '..yyyyy..'],
  poem: ['......ww.', '.....www.', '....wwww.', '...wwcw..', '..wwcw...', '..wcw....', '.nw......', 'n........'],
  vocab: ['.mmmmmmm.', 'mmkmkmkmm', 'mmmmmmmmm', 'mmkkmkmmm', 'mmmmmmmmm', 'mmkmkkmmm', 'mmmmmmmmm', '.mmmmmmm.'],
  haiku: ['...p.p...', '.p.ppp.p.', '.pppyppp.', 'ppppypppp', '.ppppppp.', '..ddddd..', '.dd.g.dd.'],
  news: ['mnnnnnnnnm', '.cccccccc.', '.ckkckkkc.', '.cccccccc.', '.ckkkckkc.', '.cccccccc.', 'mnnnnnnnnm'],
  tech: ['......yyl', '.....nny.', '....nny..', '...yny...', '..nny....', '.nny.....', 'yny......', 'y........'],
  comic: ['yyyyyyyyy', 'ylllllfly', 'yllllllly', 'ylleellly', 'yleeeegly', 'yeeeeggey', 'yyyyyyyyy'],
  aroundworld: ['..yyyyy..', '.ywwwwwy.', 'ywwwrwwwy', 'ywwwrwwwy', 'ywwwawwwy', 'ywwwawwwy', '.ywwwwwy.', '..yyyyy..'],
  origins: ['..ooooo..', '...ooo...', '.o.ooo.o.', 'o.ooooo.o', '.ookokoo.', '.ooooooo.', '..okoko..', '...ooo...', '..ooooo..'],
  dayinlife: ['nnnnnnnn', 'nmmmmmmc', 'nmyyyymc', 'nmmmmmmc', 'nmmmmyyc', 'nmmmmmmc', 'nnnnnnnn'],
  vacation: ['.......mm.', '..mm...mmm', '.mmmm..m..', 'mmmmmmmm..', 'mmmmmmmm..', '.m.m.m.m..', '.m.m.m.m..'],
  perform: ['.yyyyyyy.', 'yyyyyyyyy', 'yykyyykyy', 'yyyyyyyyy', 'yykyyykyy', 'yyykkkyyy', '.yyyyyyy.', '..yyyyy..'],
  border: ['....w....', '...www...', '...sws...', '..sssss..', '.ssassss.', '.sssssas.', 'sssssssss'],
  novel: ['.rrrrrrr.', '.rcccccc.', 'bbbbbbbb.', 'bccccccc.', '.ggggggg.', '.gcccccc.'],
  marcopolo: ['.uuuuuuu.', 'upupupupu', 'uuuuuuuuu', 'upupupupu', 'uuuuuuuuu', '.uuuuuuuy', '.......yy'],
  khaldun: ['........f.', '.......fo.', '........o.', 'yy....yyy.', 'y.yyyyyy..', 'y.yyyyyyy.', '.yyyyyyy..', '...yyy....', '..yyyyy...'],
  mysteries: ['..yyy..', '.y...y.', '.y...y.', '..yyy..', '...y...', '...y...', '...yy..', '...y...', '...yy..'],
  analysis: ['..aaaa...', '.alllla..', 'allwllla.', 'alwlllla.', 'alllllla.', '.alllla..', '..aaaan..', '......nn.', '.......nn'],
  survival: ['....o....', '...of....', '...ofo...', '..offfo..', '..ofwfo..', '.oofffoo.', '.n.ooo.n.', 'nnnnnnnnn'],
  autopsy: ['.c...c.', '.cs.sc.', '.cscsc.', '.cscsc.', '.cscsc.', '.cscsc.', '.ccccc.', 'ccccccc'],
  mrnicky: ['y.....y', 'y.....y', 'yy...yy', '.ycwcy.', '.ycwcy.', '.ycwcy.', '.yyyyy.', '..yyy..'],
  horses: ['...nn....', '..nnnn...', '.nnknnn..', 'nnnnnnnn.', 'nnn.nnnn.', '....nnnn.', '...nnnnn.', '..nnnnnn.', '.yyyyyyy.'],
  // digital voyages
  earth: ['..bbbbb..', '.bbggbbb.', 'bbgggbbbb', 'bggggbgbb', 'bbggbbggb', 'bbbgbbgbb', '.bbbbbbb.', '..bbbbb..', '...nnn...'],
  museum3d: ['...lll...', '..lwlll..', '.lwllbll.', 'lllllbbll', '.llbbbll.', '..lbbbl..', '...lbl...', '....l....'],
  walk: ['..nnn....', '..nmn....', '..nmn....', '..nmnn...', '..nmmnnn.', '..nmmmmn.', '..kkkkkk.'],
  build3d: ['...rrr...', '...rrr...', '..bbbyyy.', '..bbbyyy.', 'gggooouuu', 'gggooouuu'],
  replica: ['.bybybyb.', 'byyyyyyyb', 'byyyyyyyb', 'bykyyykyb', 'byyyyyyyb', '.yyykyyy.', '..yyyyy..', '...bbb...', '...byb...'],
  tourguide: ['...nnn...', '....n....', '..rrrrr..', '.rryyyrr.', '.ryyfyyr.', '.rryyyrr.', '..rrrrr..', '...yyy...'],
  commander: ['yyyyyyyyy', 'ybbbybbby', 'ybbbybbby', 'ybbyfybby', 'yyyfffyyy', 'ybbyfybby', '.ybbybby.', '..ybyby..', '...yyy...'],
  // for XP given without a quest
  star: ['....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '.yyy.yyy.', '.y.....y.'],
};

export function buildItem(id) {
  const rows = ITEM_ART[id] || ITEM_ART.star;
  const v = new Vox();
  rows.forEach((row, r) => [...row].forEach((ch, x) => { if (INK[ch]) v.box(x, rows.length - 1 - r, 0, 1, 1, 2, INK[ch]); }));
  return v;
}

const pics = new Map();
/** A treasure as an <img>. `cls` is the CSS class that sizes it. */
export function itemPic(id, cls, title) {
  const key = ITEM_ART[id] ? id : 'star';
  if (!pics.has(key)) pics.set(key, render(buildItem(key), { scale: 10, yaw: -26, pitch: 16, grain: 0.05, pad: 3 }).canvas.toDataURL());
  const img = document.createElement('img');
  img.src = pics.get(key); img.alt = ''; img.className = 'art ' + (cls || '');
  if (title) img.title = title;
  return img;
}
