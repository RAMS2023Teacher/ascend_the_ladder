// Ancient China: grey brick and lacquer red, a pagoda and a palace hall, and the Great Wall on the far hills.
import { Vox, noise } from '../voxel.js';
import { tint } from '../models.js';

const RED = '#b8322a', DARKRED = '#7e2420', GOLD = '#e2b33c', TILE = '#d9a735', JADE = '#3f9f86', SLATE = '#5f6b73';
const CREAM = '#efe3c2', WOOD = '#7a4a22', DARK = '#3b2a20', BRONZE = '#8c7a3c', PATINA = '#5f9480';
const STONE = '#b4b6b2', INK = '#2b2622', FIRE = ['#f08a24', '#ffd23f'];

/** Only a block's top and front are ever painted (the view is straight on), so blocks with both covered can go. */
function skin(v) {
  const hidden = [];
  for (const [x, y, z] of v.m.values()) if (v.has(x, y + 1, z) && v.has(x, y, z + 1)) hidden.push([x, y, z]);
  for (const [x, y, z] of hidden) v.set(x, y, z, null);
  return v;
}

// ---- the trees near the front: a clump of bamboo ----
function buildBamboo(lean = 1) {
  const v = new Vox(), CANE = '#9bb84e', NODE = '#6f9238', L = ['#3f8f45', '#58ab55'];
  const stalk = (x0, z, h, bend) => {
    const at = (y) => x0 + Math.round(Math.max(0, y - h * 0.5) ** 2 / (h * h * 0.25) * bend * lean);
    for (let y = 0; y < h; y++) v.set(at(y), y, z, y % 3 === 2 ? NODE : CANE);
    // leaves only up the top of the cane, in small sprays to either side
    for (let i = 0, y = h - 1; i < 3 && y > h * 0.45; i++, y -= 3) {
      const d = (i % 2 ? -1 : 1) * lean, x = at(y);
      v.set(x + d, y, z, L[0]).set(x + 2 * d, y, z, L[1]).set(x + 3 * d, y - 1, z, L[0]).set(x + d, y + 1, z, L[1]).set(x - d, y - 1, z, L[1]).set(x - 2 * d, y - 2, z, L[0]);
    }
    v.set(at(h - 1), h, z, L[1]).set(at(h - 1) + lean, h, z, L[0]).set(at(h - 1) + lean, h + 1, z, L[1]);
  };
  stalk(1, 1, 13, 2); stalk(-2, 0, 10, 1); stalk(4, 0, 8, 1); stalk(0, 0, 5, 0);
  return v;
}

function buildPine() {
  const v = new Vox(), g = ['#2f6b4a', '#3a7d55'];
  v.box(2, 0, 2, 1, 4, 1, '#6b4a2b');
  [[0, 5], [1, 3], [2, 1]].forEach(([inset, w], i) => { v.box(inset, 3 + i * 2, inset, w, 1, w, g[i % 2]); if (w > 1) v.box(inset + 1, 4 + i * 2, inset + 1, w - 2 || 1, 1, w - 2 || 1, g[(i + 1) % 2]); });
  v.set(2, 8, 2, g[1]);
  return v;
}

// ---- far landmarks ----
/** A pagoda of `n` storeys, each a little narrower, with upturned eaves. About 16 wide and n * 3 + 6 high. */
function buildPagoda(n = 6) {
  const v = new Vox(), cx = 8;
  v.box(0, 0, 0, 16, 1, 7, STONE); v.box(6, 0, 7, 4, 1, 1, '#c9cbc6');
  let y = 1;
  for (let i = 0; i < n; i++) {
    const w = 12 - 2 * Math.ceil(i / 2) + (i === n - 1 ? 0 : 0), xl = cx - w / 2, h = i === 0 ? 3 : 2;
    v.box(xl, y, 1, w, h, 4, (x, yy) => (yy === y + h - 1 ? DARKRED : (x - xl) % 3 === 0 || x === xl + w - 1 ? RED : CREAM));
    if (i === 0) v.box(cx - 1, y, 4, 2, 2, 1, DARK); else for (let x = xl + 1; x < xl + w - 1; x += 3) v.set(x + (w % 3 === 0 ? 0 : 0), y, 4, DARK);
    y += h;
    v.box(xl - 1, y, 0, w + 2, 1, 6, (x, yy, z) => (z === 5 ? GOLD : (x + z) % 2 ? SLATE : '#6c7880'));
    for (const ex of [xl - 2, xl + w + 1]) v.box(ex, y + 1, 4, 1, 1, 2, GOLD); // the corners turn up
    y += 1;
  }
  v.box(cx - 2, y, 2, 4, 1, 2, SLATE); v.box(cx - 1, y + 1, 2, 2, 1, 2, GOLD); v.box(cx - 1, y + 2, 2, 1, 3, 1, GOLD);
  return skin(v);
}

/** A palace hall on a stone platform: red columns, a painted beam, and a sweeping roof of golden tiles. 24 wide, 14 high. */
function buildHall() {
  const v = new Vox();
  v.box(1, 0, 0, 20, 2, 9, (x, y) => (y === 1 ? '#c9cbc6' : STONE));
  v.box(8, 0, 9, 6, 1, 2, '#d6d8d3'); v.box(8, 1, 9, 6, 1, 1, '#d6d8d3'); // steps
  v.box(3, 2, 1, 16, 6, 6, (x, y) => {
    if (y === 7) return x % 2 ? '#2f7f8a' : JADE;          // the painted beam under the eaves
    if (x % 3 === 0) return RED;                           // columns
    return y === 2 ? DARKRED : y >= 5 ? CREAM : (x > 9 && x < 12 ? DARK : '#a5402f'); // doors and lattice
  });
  for (let x = 4; x < 18; x += 3) v.set(x, 7, 6, GOLD);
  const roof = (x) => (x % 2 ? TILE : '#c8952a');
  v.box(0, 8, 0, 22, 1, 9, (x, y, z) => (z === 8 ? '#f0cf6a' : roof(x))); // the eave
  v.box(1, 9, 1, 20, 1, 7, roof); v.box(2, 10, 2, 18, 1, 5, roof); v.box(3, 11, 3, 16, 1, 3, roof);
  v.box(3, 12, 4, 16, 1, 1, '#8a6a22');                                   // the ridge
  for (const ex of [-1, 22]) { v.box(ex, 9, 7, 1, 1, 2, GOLD); v.set(ex < 0 ? 3 : 18, 13, 4, GOLD); } // corners and ridge ends turn up
  return skin(v);
}

/** A gateway (paifang): four red posts, three small tiled roofs. 15 wide, 11 high. */
function buildGate() {
  const v = new Vox();
  for (const x of [0, 4, 10, 14]) { v.box(x, 0, 0, 1, x === 0 || x === 14 ? 6 : 8, 1, RED); v.set(x, 0, 1, STONE); }
  v.box(0, 5, 0, 15, 1, 1, JADE); v.box(4, 7, 0, 7, 1, 1, '#2f7f8a'); v.box(5, 6, 0, 5, 1, 1, CREAM);
  const top = (x, y, w) => { v.box(x, y, -1, w, 1, 3, (i) => (i % 2 ? SLATE : '#6c7880')); v.box(x + 1, y + 1, 0, w - 2, 1, 1, SLATE); v.set(x - 1, y + 1, 1, GOLD).set(x + w, y + 1, 1, GOLD); };
  top(-1, 6, 5); top(11, 6, 5); top(3, 8, 9);
  return v;
}

/** The Great Wall along a ridge of hills, `w` blocks long: only the hillside facing us and the wall on top are made. */
export function buildWall(w) {
  const v = new Vox();
  const H = (x) => Math.max(1, Math.round(15 + 7 * Math.sin(x * 0.062 + 0.6) + 3 * Math.sin(x * 0.17 + 2)));
  const Z = (x) => Math.round(7 * Math.sin(x * 0.04 + 1.3));
  for (let x = 0; x < w; x++) {
    const h = H(x), z = Z(x);
    for (let d = 0; d <= h; d++) { // the hillside, one block lower for each block nearer
      const n = noise(x >> 1, d, 12);
      v.set(x, h - d - 1, z + d + 1, n > 0.86 ? '#3f7a45' : n < 0.12 ? '#79a258' : (d + (x >> 2)) % 5 === 0 ? '#5a914e' : '#669a52');
    }
    for (let y = h; y < h + 4; y++) v.set(x, y, z, y === h + 3 ? '#c4b99c' : (x + (y % 2) * 2) % 4 === 0 ? '#766e5c' : '#978d76');
    v.set(x, h + 3, z - 1, '#a99f86');
    if (x % 2) v.set(x, h + 4, z, '#c4b99c'); // battlements
  }
  for (let x = 14; x < w - 8; x += 34) { // watchtowers, each on the highest ground nearby
    let best = x; for (let i = x - 8; i <= x + 8; i++) if (i >= 0 && i < w - 7 && H(i + 3) > H(best + 3)) best = i;
    const h = Math.min(H(best), H(best + 6)), z = Z(best + 3);
    v.box(best, h, z - 2, 7, 9, 4, (i, y) => (y === h + 8 ? '#cbbf9f' : y === h + 5 && (i === best + 2 || i === best + 4) ? DARK : (i + (y % 2) * 2) % 4 === 0 ? '#766e5c' : '#9c927a'));
    for (const i of [0, 2, 4, 6]) v.set(best + i, h + 9, z + 1, '#cbbf9f');
    v.box(best + 3, h + 9, z - 1, 1, 4, 1, WOOD); v.box(best + 4, h + 11, z - 1, 2, 2, 1, RED); // a signal flag
  }
  return skin(v);
}

// ---- things on the terraces: each stands on y = 0, at most 6 wide and 5 deep ----
const fence = () => { const v = new Vox(); for (let x = 0; x < 6; x++) v.box(x, 0, 2, 1, x % 2 ? 3 : 4, 1, x % 2 ? '#b9a25a' : '#c9b46a'); v.box(0, 2, 3, 6, 1, 1, '#8a7438'); v.box(0, 0, 3, 2, 2, 2, STONE); v.box(0, 2, 3, 2, 1, 2, '#c9cbc6'); return v; };
const baskets = () => { const v = new Vox(), b = (x, z, h) => { v.box(x, 0, z, 2, h, 2, (i, y) => ((i + y) % 2 ? '#c9a35a' : '#b08a45')); v.box(x, h, z, 2, 1, 2, '#f6f1e2'); }; b(0, 2, 2); b(3, 0, 3); b(4, 3, 1); v.box(0, 3, 0, 6, 1, 1, WOOD); return v; };
const house = () => { const v = new Vox(); v.box(0, 0, 0, 6, 3, 4, '#cdb48c'); v.box(2, 0, 3, 2, 2, 1, DARK); v.set(5, 1, 3, DARK); v.set(0, 1, 3, RED); v.box(0, 3, 0, 6, 1, 5, (x) => (x % 2 ? SLATE : '#6c7880')); v.box(0, 4, 1, 6, 1, 3, (x) => (x % 2 ? SLATE : '#6c7880')); v.box(0, 5, 2, 6, 1, 1, '#4a545b'); return v; };
const paddy = () => { const v = new Vox(); v.box(0, 0, 0, 6, 1, 5, (x, y, z) => (x === 0 || x === 5 || z === 0 || z === 4 ? '#8a7448' : '#7fc3c0')); for (let x = 1; x < 5; x++) for (let z = 1; z < 4; z++) if ((x + z) % 2 === 0) v.set(x, 1, z, '#6fbf4a'); v.box(4, 1, 0, 2, 1, 2, '#d9bd6a'); v.set(4, 2, 0, '#c9aa58'); return v; };
const kiln = () => { const v = new Vox(), c = (x, y, z) => ((x + y) % 2 ? '#b5653a' : '#a35631'); v.box(0, 0, 0, 4, 3, 4, c); v.box(1, 3, 1, 2, 1, 2, c); v.box(0, 3, 0, 1, 3, 1, '#7d5a48'); v.box(1, 0, 3, 2, 2, 1, FIRE[0]); v.set(1, 0, 3, FIRE[1]).set(2, 1, 3, FIRE[1]); v.box(5, 0, 2, 1, 2, 1, '#f3f1ea'); v.set(5, 1, 2, '#3f6fb8'); v.box(4, 0, 4, 1, 1, 1, '#c8643c'); return v; };
const loom = () => { const v = new Vox(); for (const [x, z] of [[0, 0], [5, 0], [0, 3], [5, 3]]) v.box(x, 0, z, 1, z ? 3 : 6, 1, WOOD); v.box(0, 6, 0, 6, 1, 1, WOOD); v.box(0, 3, 3, 6, 1, 1, WOOD); for (let i = 0; i < 3; i++) v.box(1, 5 - i, i, 4, 1, 1, (x) => (x % 2 ? '#f3d7dc' : '#e7a8b4')); v.box(1, 3, 3, 4, 1, 1, '#d9728a'); v.box(1, 1, 4, 4, 1, 1, '#c9455f'); v.box(1, 0, 4, 4, 1, 1, '#8a6238'); return v; };
const teaStall = () => { const v = new Vox(); for (const [x, z] of [[0, 0], [5, 0], [0, 3], [5, 3]]) v.box(x, 0, z, 1, 5, 1, RED); v.box(0, 5, 0, 6, 1, 5, (x, y, z) => (z === 4 ? GOLD : x % 2 ? SLATE : '#6c7880')); v.box(1, 6, 1, 4, 1, 2, SLATE); v.box(0, 2, 1, 6, 1, 3, '#9c6a3a'); v.box(1, 0, 3, 4, 2, 1, '#8a5a34'); v.set(1, 3, 3, '#f3f1ea').set(1, 4, 3, '#3f6fb8').set(2, 3, 3, '#3f6fb8').set(3, 3, 3, JADE).set(4, 3, 3, '#f3f1ea').set(4, 4, 3, '#f3f1ea'); return v; };
const silkCart = () => { const v = new Vox(); v.box(0, 1, 1, 6, 1, 3, '#9c6a3a'); for (const x of [0, 4]) { v.box(x, 0, 4, 2, 2, 1, DARK); v.set(x, 1, 4, '#6b4a2b'); } const silks = [RED, JADE, GOLD, '#7a479f', '#3f6fb8', '#e58aa0'], bolt = (x, y, c) => v.box(x, y, 1, 2, 1, 3, (i) => (i === x ? c : tint(c, 0.85))); bolt(0, 2, silks[0]); bolt(2, 2, silks[1]); bolt(4, 2, silks[2]); bolt(1, 3, silks[3]); bolt(3, 3, silks[4]); bolt(2, 4, silks[5]); return v; };
const horse = () => { const v = new Vox(), c = '#9a643a', d = '#7d4f2c'; v.box(0, 3, 0, 4, 2, 2, c); for (const x of [0, 3]) v.box(x, 0, 0, 1, 3, 2, d); v.box(4, 4, 0, 1, 3, 2, c); v.box(4, 6, 0, 2, 2, 2, c); v.set(5, 7, 1, INK); v.box(4, 7, 0, 1, 1, 1, c); v.box(3, 5, 0, 1, 2, 2, DARK); v.set(4, 8, 0, DARK).set(4, 8, 1, DARK); v.box(1, 5, 0, 2, 1, 2, RED); v.box(1, 3, 2, 2, 2, 1, '#c9a35a'); return v; };
const packs = () => { const v = new Vox(); v.box(0, 0, 0, 3, 3, 3, (x, y) => (x === 1 && y === 1 ? '#b9853a' : '#9c6a3a')); v.box(3, 0, 1, 2, 2, 2, '#8a5a34'); v.box(0, 3, 0, 2, 1, 2, CREAM); v.set(3, 2, 2, '#f3f1ea').set(4, 2, 2, '#3f6fb8'); v.box(5, 0, 0, 1, 9, 1, '#b9a25a'); v.box(3, 6, 0, 2, 3, 1, JADE); v.set(2, 7, 0, '#2f8f8a'); v.set(5, 9, 0, GOLD); return v; };
const desk = () => { const v = new Vox(); v.box(0, 0, 0, 1, 8, 1, DARK); v.box(4, 0, 0, 1, 8, 1, DARK); v.box(0, 8, 0, 5, 1, 1, DARK); v.box(1, 2, 0, 3, 6, 1, (x, y) => (y === 2 || y === 7 ? '#c9b98a' : CREAM)); v.set(2, 5, 0, '#8f959b').set(1, 4, 0, '#8f959b').set(2, 4, 0, '#6f7680').set(3, 4, 0, '#8f959b').set(3, 6, 0, RED); for (const [x, z] of [[0, 2], [5, 2], [0, 4], [5, 4]]) v.box(x, 0, z, 1, 2, 1, DARK); v.box(0, 2, 2, 6, 1, 3, '#5a3a20'); v.box(1, 3, 3, 3, 1, 2, CREAM); v.set(1, 3, 2, '#c9b98a').set(2, 3, 2, '#c9b98a').set(3, 3, 2, '#c9b98a'); v.set(2, 3, 4, INK); v.set(5, 3, 3, INK); v.set(5, 3, 2, JADE).set(5, 4, 2, WOOD).set(5, 5, 2, INK); return v; };
const lantern = () => { const v = new Vox(); v.box(0, 0, 1, 2, 1, 2, STONE); v.box(0, 1, 1, 1, 9, 1, DARK); v.box(0, 9, 1, 4, 1, 1, DARK); v.set(3, 8, 1, GOLD); v.box(2, 5, 0, 3, 3, 3, (x, y) => (x === 3 ? '#e8503a' : '#d23a2c')); v.box(2, 7, 0, 3, 1, 3, GOLD); v.box(2, 4, 0, 3, 1, 3, GOLD); v.set(3, 3, 1, GOLD).set(3, 2, 1, RED); v.box(4, 0, 3, 2, 1, 2, '#c9b98a'); v.box(4, 1, 3, 2, 1, 2, '#b9a878'); v.set(4, 2, 4, '#c9b98a'); return v; };
const ding = () => { const v = new Vox(); for (const [x, z] of [[0, 0], [4, 0], [0, 3], [4, 3]]) v.box(x, 0, z, 1, 2, 1, BRONZE); v.box(0, 2, 0, 5, 3, 4, (x, y, z) => (y === 3 && (x + z) % 2 ? PATINA : y === 4 ? '#a8944a' : BRONZE)); v.box(1, 4, 1, 3, 1, 2, '#4a4038'); for (const x of [0, 4]) { v.box(x, 5, 1, 1, 2, 1, BRONZE); v.set(x, 6, 2, BRONZE); v.set(x, 5, 2, null); } v.set(2, 5, 2, FIRE[0]); return v; };
const bells = () => { const v = new Vox(); v.box(0, 0, 1, 1, 8, 1, RED); v.box(5, 0, 1, 1, 8, 1, RED); v.box(0, 8, 1, 6, 1, 1, DARKRED); v.set(0, 9, 1, GOLD).set(5, 9, 1, GOLD); v.box(0, 0, 0, 1, 1, 3, STONE); v.box(5, 0, 0, 1, 1, 3, STONE); v.box(1, 4, 1, 4, 1, 1, DARKRED); const bell = (x, y, h, c) => { v.set(x, y + h, 1, DARK); v.box(x, y, 1, 1, h, 1, c); v.set(x, y, 2, tint(c, 1.15)); }; bell(1, 5, 2, '#b89a44'); bell(2, 6, 1, '#a8944a'); bell(3, 5, 2, BRONZE); bell(4, 6, 1, '#b89a44'); bell(1, 1, 2, BRONZE); bell(2, 2, 1, PATINA); bell(3, 1, 2, '#a8944a'); bell(4, 2, 1, BRONZE); return v; };
const lion = () => { const v = new Vox(), s = '#dcae48', m = '#a9762c'; v.box(0, 0, 0, 5, 2, 5, (x, y) => (y === 1 ? '#b4b6b2' : '#8f959b')); v.box(1, 2, 0, 3, 3, 3, s); v.set(1, 2, 3, s).set(3, 2, 3, s); v.set(2, 2, 3, RED); v.box(0, 5, 0, 5, 4, 3, (x, y, z) => ((x + y + z) % 2 ? m : '#96661f')); v.box(1, 5, 3, 3, 3, 1, s); v.set(1, 7, 3, INK).set(3, 7, 3, INK); v.set(2, 6, 3, '#6b4320'); v.box(1, 5, 3, 3, 1, 1, '#f0d28a'); v.set(0, 9, 1, m).set(4, 9, 1, m); return v; };
const banner = () => { const v = new Vox(); v.box(0, 0, 1, 1, 11, 1, WOOD); v.set(0, 11, 1, GOLD); v.box(1, 9, 1, 3, 1, 1, GOLD); const art = ['.GG', 'G..', 'GG.', '.GG', '..G', '..G', 'GG.']; v.box(1, 2, 1, 3, 7, 1, (x, y) => (art[8 - y][x - 1] === 'G' ? GOLD : RED)); v.set(1, 1, 1, RED).set(3, 1, 1, RED); v.box(3, 0, 2, 3, 1, 3, BRONZE); v.box(4, 1, 3, 1, 1, 1, BRONZE); v.box(3, 2, 2, 3, 1, 3, '#a8944a'); v.set(4, 3, 3, FIRE[0]).set(4, 4, 3, FIRE[1]); return v; };

// ---- the ladder itself: a tiered pagoda-palace on a Great Wall base ----
const BANDS = ['#5f6b73', '#a8763a', '#c8643c', '#3f9f86', '#4f9a3f', '#2f6fb8', '#7a479f', '#b8322a', '#e2b33c'];
const BASE = 2;                                  // the lowest tiers are grey brick with battlements; above them, timber storeys
const PLASTER = '#c7b189', PLINTH = '#99948a', PAPER = '#ead9a4', LIP = '#e6bd4a';
const roofTile = (k, levels) => (k >= levels - 1 ? [TILE, '#c8952a'] : [SLATE, '#6c7880']); // imperial gold for the top two storeys
/** Columns stand every 8 blocks, mirrored about the stairs; `bay` is how far x is past the column to its inner side. */
const bay = (x, cx) => { const d = x >= cx ? x - (cx + 5) : (cx - 6) - x; return d < 0 ? -1 : d % 8; };

function paintWall(c, { x, row, k, cx, levels }) {
  if (k < BASE) return row === 6 ? tint(c, 0.6) : undefined; // brick; the top row is the shadow between the battlements
  const tile = roofTile(k, levels), band = BANDS[k % BANDS.length];
  if (row === 6) return tile[x & 1];
  if (row === 5) return x & 1 ? DARK : tint(band, 0.7);        // brackets in the shade of the eave
  if (row === 4) return bay(x, cx) % 4 === 2 ? GOLD : band;    // the painted beam, studded with gold
  if (row === 0) return tint(PLINTH, 0.94 + noise(x >> 1, k, 4) * 0.1);
  const b = bay(x, cx), plaster = tint(PLASTER, 0.95 + noise(x >> 1, row, k * 5) * 0.09);
  if (b < 2 || b > 6 || Math.abs(x - cx) < 14) return plaster; // no windows behind the rank's sign
  if (row === 1) return DARKRED;                               // the sill
  return b & 1 ? '#a8793f' : PAPER;                            // a paper window behind its bars
}

/** The palace hall that crowns the top terrace: two roofs of golden tiles, red columns, a spire. Stands on y = 0, centred on x = 0, front at z = 0. */
function buildCrownHall() {
  const v = new Vox(), roof = (x) => (x & 1 ? TILE : '#c8952a');
  v.box(-20, 0, -12, 40, 1, 11, (x, y, z) => (z === -2 ? '#d6d8d3' : '#c2c4bf'));
  v.box(-4, 0, -1, 8, 1, 1, '#d6d8d3');
  v.box(-17, 1, -10, 34, 3, 7, (x, y) => {
    const i = x + 17;
    if (i % 3 === 0 || x === 16) return RED;
    if (x >= -2 && x <= 1) return DARK;                        // the great door
    return y === 1 ? DARKRED : PAPER;
  });
  v.box(-17, 4, -10, 34, 1, 7, (x) => ((x + 17) % 3 === 0 ? GOLD : x & 1 ? '#2f7f8a' : JADE));
  v.box(-20, 5, -12, 40, 1, 12, (x, y, z) => (z === -1 ? LIP : roof(x)));           // the lower eave
  v.box(-18, 6, -11, 36, 1, 9, roof);
  for (const s of [-1, 1]) { const ex = s < 0 ? -21 : 20; v.box(ex, 6, -2, 1, 1, 2, LIP); v.box(ex - (s < 0 ? 1 : -1), 7, -2, 1, 1, 2, GOLD); v.set(ex - s, 6, -1, LIP); }
  v.box(-12, 7, -9, 24, 2, 5, (x, y) => (y === 8 ? (x & 1 ? '#2f7f8a' : JADE) : (x + 12) % 3 === 0 || x === 11 ? RED : PAPER));
  v.box(-15, 9, -11, 30, 1, 9, (x, y, z) => (z === -3 ? LIP : roof(x)));            // the upper roof
  v.box(-13, 10, -10, 26, 1, 6, roof); v.box(-11, 11, -9, 22, 1, 4, roof);
  v.box(-9, 12, -8, 18, 1, 2, '#8a6a22');                                           // the ridge
  for (const s of [-1, 1]) { const ex = s < 0 ? -16 : 15; v.box(ex, 10, -4, 1, 1, 2, LIP); v.box(ex + s, 11, -4, 1, 1, 2, GOLD); v.set(s < 0 ? -10 : 9, 12, -7, GOLD).set(s < 0 ? -9 : 8, 12, -7, GOLD); }
  v.box(-1, 12, -8, 2, 1, 2, GOLD);
  return skin(v);
}

/** A small corner tower for the top terrace: 7 wide, 12 high, centred on x = 0, front at z = 0. */
function buildTower() {
  const v = new Vox(), roof = (x) => (x & 1 ? SLATE : '#6c7880');
  v.box(-3, 0, -6, 6, 4, 5, (x, y) => (y === 3 ? JADE : x === -3 || x === 2 ? RED : y === 0 ? DARKRED : PAPER));
  v.box(-4, 4, -7, 8, 1, 7, (x, y, z) => (z === -1 ? LIP : roof(x)));
  v.box(-5, 5, -2, 1, 1, 2, GOLD); v.box(4, 5, -2, 1, 1, 2, GOLD);
  v.box(-2, 5, -5, 4, 2, 3, (x, y) => (y === 6 ? DARKRED : x === -2 || x === 1 ? RED : PAPER));
  v.box(-3, 7, -6, 6, 1, 5, (x, y, z) => (z === -2 ? LIP : roof(x)));
  v.box(-4, 8, -3, 1, 1, 2, GOLD); v.box(3, 8, -3, 1, 1, 2, GOLD);
  v.box(-2, 8, -5, 4, 1, 3, roof); v.box(-1, 9, -4, 2, 1, 1, SLATE); v.box(-1, 10, -4, 1, 2, 1, GOLD);
  return skin(v);
}

function buildLadder(m) {
  const { v, levels, cx, x0, x1, zf, yb, yt } = m;
  for (let k = 0; k <= levels; k++) {
    const z = zf(k), b = yb(k), t = yt(k), L = x0(k), R = x1(k) - 1, tile = roofTile(k, levels), gold = k >= levels - 1;
    const mid = (x) => x >= cx - 6 && x <= cx + 5;             // the stairs and their posts
    // marble stairs up the middle, with a carved ramp down the centre and red balustrade posts
    v.box(cx - 5, b, z, 10, 7, 1, (x, y) => (x === cx - 1 || x === cx ? ((y - b) & 1 ? '#c9c2ae' : '#b3ab96') : (y - b) & 1 ? '#e2e3de' : '#a6a8a3'));
    for (const px of [cx - 6, cx + 5]) { v.box(px, b, z, 1, 8, 1, (x, y) => (y === b ? STONE : RED)); v.set(px, t + 2, z, GOLD); }
    if (k < BASE) {
      // the Great Wall: battlements along the top edge, and a buttress now and then
      for (let x = L; x <= R; x++) if (!mid(x) && ((x - L) & 3) < 2) v.set(x, t, z, m.tint(m.cap(k), 1.04));
      for (let x = L; x <= R; x++) if (!mid(x) && (bay(x, cx) === 0 || x === L || x === R)) v.box(x, b, z, 1, 6, 1, (i, y) => m.tint(m.stone(k), (y - b) % 2 ? 1.12 : 1.02));
      continue;
    }
    // scene.js cuts its carvings into every wall after painting it: keep them for the brick base only
    for (let x = L; x <= R; x++) for (let row = 0; row < 6; row++) v.set(x, b + row, z - 1, paintWall(null, { x, row, k, cx, levels }));
    // red lacquer columns on stone feet, one block proud of the wall
    for (let x = L; x <= R; x++) if (!mid(x) && (bay(x, cx) === 0 || x === L || x === R) && (x === L || x === R || (x > L + 2 && x < R - 2))) {
      v.box(x, b, z, 1, 5, 1, (i, y) => (y === b ? STONE : y === b + 4 ? GOLD : RED));
    }
    // the tiled eave along the top edge, with a gold lip; the two ends turn up
    for (let x = L - 1; x <= R + 1; x++) if (!mid(x)) { v.set(x, t, z, tile[x & 1]); v.set(x, t, z + 1, gold ? LIP : x & 1 ? LIP : tile[0]); }
    for (const s of [1, -1]) {
      const e = s > 0 ? L : R;                                // s points inward
      for (const [d, h] of [[2, 1], [1, 1], [0, 2], [-1, 3]]) for (let j = 1; j <= h; j++) {
        const x = e + d * s, top = j === h;
        v.set(x, t + j, z + 1, top ? (d < 0 ? GOLD : LIP) : tile[0]);
        if (d >= 0 || j < 3) v.set(x, t + j, z, tile[x & 1]);
      }
    }
  }
  // on the top terrace, behind the crown: the palace hall between two small towers
  const y = yt(levels) + 1, z = zf(levels) - 5;
  v.add(buildCrownHall(), cx, y, z);
  if (x1(levels) - x0(levels) >= 58) { v.add(buildTower(), x0(levels) + 5, y, z); v.add(buildTower(), x1(levels) - 5, y, z); }
}

export default {
  id: 'china',
  name: 'Ancient China',
  ground: ['#a3b874', '#b4c684', '#8ea562'], // grass and earth
  haze: '#e3ecd8',
  water: ['#3a8e94', '#4aa0a2', '#9ad6cf'],
  reeds: ['#4f9a54', '#d8c27a'],
  stone: ['#8e8a82', '#b1aca1'],             // grey brick
  cap: ['#cbc5b6', '#e6dfcb'],
  bands: BANDS,
  hills: ['#86aeb2', '#a6c7ae'],
  about: 'China is one of the world’s oldest civilizations. It was ruled by families of emperors called dynasties, and it gave the world paper, silk, the compass and printing.',
  sign: { face: ['#c22d22', '#98190f'], edge: '#e8b93a', ink: '#ffe9a8', glow: '#5a0d08' }, // red lacquer with gold letters
  sky: 'linear-gradient(#7fc1d8 0%, #bfe0de 45%, #eef2dc 70%)',
  // carvings: thunder-pattern scroll, coin with a square hole, window lattice, mountain, lantern
  glyphs: ['11111 00001 11101 10001 11111', '01110 11111 11011 11111 01110', '11111 10101 11111 10101 11111', '00100 01010 01010 10101 10001', '00100 01110 11111 01110 01010'],
  props: [
    [fence, baskets],
    [house, paddy],
    [kiln, loom],
    [teaStall, silkCart],
    [horse, packs],
    [desk, lantern],
    [ding, bells],
    [lion, lion],
    [banner, banner],
  ],
  fires: { 2: [[[2, 1.5, 4]], []], 5: [[], [[3.5, 6, 2]]], 6: [[[2.5, 6, 2.5]], []], 8: [[[4.5, 4, 3.5]], [[4.5, 4, 3.5]]] },
  tree: buildBamboo,
  paint: paintWall,
  ladder: false,
  build: buildLadder,
  far(g) {
    g.put(buildWall(g.W), 0, -142, 1, ['The Great Wall', 'It is not one wall but many, built over about 2,000 years to guard China’s northern border. Together they stretch for thousands of miles.']);
    g.put(buildPagoda(6), 2, -96, 2, ['Pagoda', 'A pagoda is a tower with many roofs, one above another. Pagodas were built at Buddhist temples.']);
    g.put(buildHall(), g.W - 45, -122, 2, ['Palace hall', 'Chinese palaces were built of wood on stone platforms, with sweeping tile roofs. Yellow tiles were for the emperor.']);
    g.put(buildGate(), g.W - 29, g.behind - 6, 2, ['Gateway', 'A decorated gateway like this is called a paifang. It marks the way into a street, a temple or a tomb.']);
    for (const [x, z] of [[g.W - 40, -84], [36, -104], [g.W - 4, -96]]) g.put(buildBamboo(x % 2 ? 1 : -1), x, z, 2);
    for (const [x, z] of [[42, -112], [g.W - 60, -100], [30, -126], [2, -124], [g.W - 70, -118]]) g.put(buildPine(), x, z, 2);
  },
};
