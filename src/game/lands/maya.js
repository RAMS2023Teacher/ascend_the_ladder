// The Maya and the Inca: jungle and a limestone step pyramid on the left, the Andes with
// farming terraces and thatched stone houses on the right. Every land is one file; see index.js.
import { Vox, noise } from '../voxel.js';
import { tint } from '../models.js';

const WOOD = '#7a4a22', GOLD = '#e8b93c', STONE = '#a7a596', LIME = '#d2ccb6', CREAM = '#efe3c2', RED = '#c2332e',
  JADE = '#1f9c8f', BLUE = '#2f6fb8', CLAY = '#c8643c', MAIZE = '#f0c93c', LEAF = '#3f8f3a', DARK = '#3a2a1c', THATCH = '#c9a04e',
  FIRE = ['#f08a24', '#ffd23f'];

// ---- what stands on each rank's terrace: at most 6 wide (x 0..5), 5 deep (z 0..4), about 11 high ----

const maize = () => {
  const v = new Vox();
  for (const [x, z, h] of [[0, 1, 6], [2, 3, 5], [4, 0, 7], [5, 3, 4]]) {
    v.box(x, 0, z, 1, h, 1, '#4f9a3a'); v.set(x, h, z, '#d9c36a');
    v.set(x + (x < 5 ? 1 : -1), h - 2, z, LEAF); v.set(x, h - 3, z + 1, MAIZE);
  }
  return v;
};
const baskets = () => {
  const v = new Vox();
  const one = (x, z, fill) => { v.box(x, 0, z, 2, 2, 2, (i, j) => (j % 2 ? '#c9a05a' : '#a87c3c')); v.box(x, 2, z, 2, 1, 2, fill); };
  one(0, 2, MAIZE); one(3, 0, '#d9662b'); one(3, 3, RED); v.set(1, 0, 0, MAIZE).set(0, 0, 0, '#4f9a3a');
  return v;
};
const hut = () => { // a Maya house: white walls, a tall thatched roof
  const v = new Vox();
  v.box(0, 0, 0, 6, 3, 4, '#e9dfc4'); v.box(2, 0, 3, 2, 2, 1, DARK);
  v.box(0, 3, 0, 6, 1, 4, THATCH); v.box(0, 4, 0, 6, 1, 4, '#b58c3e'); v.box(0, 5, 1, 6, 1, 2, THATCH); v.box(1, 6, 1, 4, 1, 2, '#b58c3e');
  return v;
};
const cacao = () => { // pods grow straight out of the trunk
  const v = new Vox();
  v.box(2, 0, 2, 1, 5, 1, WOOD);
  v.box(0, 5, 0, 5, 3, 4, (x, y, z) => (noise(x, y, z) > 0.6 ? '#2f7d3a' : LEAF)); v.box(1, 8, 1, 3, 1, 2, '#4fa64a');
  v.set(3, 2, 2, '#e0803a').set(1, 3, 2, MAIZE).set(2, 1, 3, '#b5452a').set(2, 3, 3, '#e0803a').set(3, 4, 3, MAIZE);
  return v;
};
const loom = () => { // an upright loom with bright cloth half woven
  const v = new Vox(), stripes = [RED, GOLD, JADE, '#8a3fa0', RED, '#d9662b'];
  v.box(0, 0, 1, 1, 8, 1, WOOD); v.box(5, 0, 1, 1, 8, 1, WOOD); v.box(0, 8, 1, 6, 1, 1, WOOD); v.box(0, 1, 1, 6, 1, 1, WOOD);
  v.box(1, 3, 1, 4, 5, 1, (x, y) => stripes[y % stripes.length]);
  v.set(1, 2, 1, CREAM).set(3, 2, 1, CREAM); v.set(2, 5, 1, GOLD).set(3, 5, 1, RED);
  v.set(1, 0, 3, RED).set(4, 0, 3, JADE).set(3, 0, 4, GOLD);
  return v;
};
const hearth = () => { // three hearth stones and a cooking pot
  const v = new Vox();
  v.box(0, 0, 1, 1, 1, 2, STONE); v.box(3, 0, 1, 1, 1, 2, STONE); v.box(1, 0, 0, 2, 1, 1, STONE);
  v.box(1, 0, 1, 2, 1, 2, FIRE[0]); v.set(1, 1, 1, FIRE[1]).set(2, 1, 2, FIRE[0]).set(2, 0, 2, FIRE[1]);
  v.box(4, 0, 3, 2, 2, 2, CLAY); v.box(4, 2, 3, 2, 1, 2, '#8a3f22');
  v.box(5, 0, 0, 1, 1, 2, '#8f8d80'); v.set(5, 1, 0, '#8f8d80'); // a grinding stone
  return v;
};
const mat = () => { // a market mat: pots, cacao beans, jade
  const v = new Vox();
  v.box(0, 0, 0, 6, 1, 5, (x, y, z) => (z % 2 ? '#d6bb7a' : '#c4a45e'));
  v.box(0, 1, 0, 2, 2, 2, CLAY); v.box(0, 3, 0, 2, 1, 2, '#8a3f22');
  v.box(4, 1, 0, 1, 3, 1, (x, y) => (y === 2 ? CREAM : '#d98a4a')); v.set(4, 4, 0, '#8a3f22');
  v.box(3, 1, 2, 2, 1, 2, '#b9853a'); v.box(3, 2, 2, 2, 1, 2, '#5a2f1a');
  v.set(1, 1, 3, JADE).set(0, 1, 4, JADE).set(2, 1, 4, GOLD).set(5, 1, 4, RED).set(1, 1, 4, CREAM);
  return v;
};
const llama = (c = '#c99a62', cloth = RED) => {
  const v = new Vox(), d = tint(c, 0.8);
  v.box(0, 3, 0, 4, 2, 2, c); for (const x of [0, 3]) v.box(x, 0, 0, 1, 3, 2, d);
  v.box(4, 4, 0, 1, 4, 2, c); v.box(4, 8, 0, 2, 1, 2, c); v.set(4, 9, 0, d).set(4, 9, 1, d); v.set(5, 8, 1, '#2b2018');
  v.box(1, 4, 0, 2, 1, 2, (x) => (x % 2 ? cloth : GOLD)); v.box(1, 5, 0, 2, 1, 2, '#b9853a'); v.set(1, 3, 1, cloth).set(2, 3, 1, JADE);
  return v;
};
const canoe = () => { // a dugout canoe with a paddle and a load
  const v = new Vox();
  v.box(0, 0, 1, 6, 1, 3, '#6b3f1d'); v.box(0, 1, 1, 6, 1, 1, WOOD); v.box(0, 1, 3, 6, 1, 1, WOOD); v.set(0, 1, 2, WOOD).set(5, 1, 2, WOOD);
  v.set(0, 2, 2, WOOD).set(5, 2, 2, WOOD);
  v.set(2, 1, 2, CLAY).set(3, 1, 2, CREAM).set(2, 2, 2, '#8a3f22');
  v.box(4, 1, 0, 1, 5, 1, '#9c6a3a'); v.box(4, 5, 0, 1, 2, 1, '#b9853a');
  return v;
};
const macaws = () => { // a scarlet macaw and a green parrot on a perch
  const v = new Vox();
  v.box(2, 0, 2, 1, 5, 1, WOOD); v.box(0, 5, 2, 6, 1, 1, WOOD);
  v.box(1, 6, 2, 1, 2, 1, '#d42a2a'); v.set(1, 8, 2, '#d42a2a').set(2, 8, 2, CREAM); v.set(1, 6, 3, BLUE).set(1, 7, 3, MAIZE); v.box(1, 3, 3, 1, 2, 1, BLUE);
  v.box(4, 6, 2, 1, 2, 1, '#3aa83a'); v.set(4, 8, 2, '#3aa83a').set(3, 8, 2, MAIZE); v.set(4, 6, 3, '#2f8f5a'); v.set(4, 4, 3, '#2f8f5a');
  return v;
};
const quipu = () => { // knotted cords: how the Inca kept records
  const v = new Vox(), cords = [[RED, 5], [GOLD, 3], [JADE, 6], [CREAM, 4]];
  v.box(0, 0, 1, 1, 8, 1, WOOD); v.box(5, 0, 1, 1, 8, 1, WOOD); v.box(0, 8, 1, 6, 1, 1, '#d9c9a0');
  cords.forEach(([c, len], i) => { for (let j = 0; j < len; j++) v.set(1 + i, 7 - j, 1, j % 2 ? tint(c, 0.68) : c); });
  return v;
};
const codex = () => { // a folding bark-paper book on a stone table
  const v = new Vox();
  v.box(0, 0, 0, 5, 2, 3, STONE); v.box(0, 2, 0, 5, 1, 3, (x) => (x % 2 ? CREAM : '#e0d2a8'));
  v.set(1, 2, 1, RED).set(3, 2, 2, BLUE).set(2, 2, 0, '#2b2018').set(4, 2, 1, RED).set(0, 2, 2, '#2b2018');
  v.box(5, 0, 1, 1, 2, 1, '#8a3f22'); v.set(5, 2, 1, '#2b2018');
  return v;
};
const banner = (a = '#2fae6a', b = JADE) => { // a feather standard on a pole
  const v = new Vox();
  v.box(1, 0, 0, 3, 1, 3, STONE); v.box(2, 1, 1, 1, 6, 1, WOOD);
  v.box(1, 7, 1, 3, 1, 1, b); v.box(0, 8, 1, 5, 1, 1, a); v.box(0, 9, 1, 5, 1, 1, (x) => (x % 2 ? BLUE : a)); v.box(1, 10, 1, 3, 1, 1, (x) => (x % 2 ? a : MAIZE));
  v.set(2, 8, 1, GOLD).set(2, 6, 1, GOLD);
  return v;
};
const bench = () => { // a stone bench with a woven cushion, and a little standard beside it
  const v = new Vox();
  v.box(0, 0, 0, 5, 2, 3, STONE); v.box(0, 2, 0, 5, 3, 1, (x, y) => (y === 4 ? '#b5654a' : '#b5b3a4'));
  v.box(1, 2, 1, 3, 1, 2, (x, y, z) => ((x + z) % 2 ? GOLD : RED));
  v.box(5, 0, 1, 1, 8, 1, WOOD); v.box(5, 8, 1, 1, 2, 1, '#2fae6a'); v.set(5, 10, 1, MAIZE);
  return v;
};
const stela = (c = '#bdb8a4', paint = '#b5654a') => { // a carved standing stone
  const v = new Vox();
  v.box(0, 0, 0, 4, 1, 4, '#8f8d80');
  v.box(0, 1, 1, 4, 9, 2, (x, y, z) => {
    if (z < 2 || x === 0 || x === 3 || y === 1 || y === 9) return c;
    return y === 8 ? GOLD : y === 7 || y === 4 ? tint(c, 0.72) : (x + y) % 2 ? paint : tint(c, 0.8);
  });
  for (const z of [1, 2]) v.set(0, 9, z, null).set(3, 9, z, null);
  return v;
};
const sunStone = () => { // a carved Inca stone that follows the sun through the year
  const v = new Vox(), g = '#9aa09c';
  v.box(0, 0, 0, 6, 2, 4, g); v.box(1, 2, 1, 4, 1, 3, tint(g, 1.08)); v.box(2, 3, 1, 2, 3, 2, tint(g, 1.14)); v.set(0, 2, 0, tint(g, 0.9));
  return v;
};
const sunDisc = () => { // a gold sun with a fire bowl before it
  const v = new Vox(), hi = '#ffd94a', lo = '#b5852a';
  v.box(0, 0, 1, 5, 1, 2, '#8f8d80'); v.box(1, 1, 1, 3, 2, 2, STONE);
  v.box(1, 3, 1, 3, 1, 1, GOLD); v.box(0, 4, 1, 5, 3, 1, GOLD); v.box(1, 7, 1, 3, 1, 1, GOLD);
  v.set(1, 6, 1, lo).set(3, 6, 1, lo).set(2, 5, 1, hi).set(1, 4, 1, lo).set(2, 4, 1, lo).set(3, 4, 1, lo);
  v.set(0, 8, 1, hi).set(2, 8, 1, hi).set(4, 8, 1, hi).set(5, 5, 1, hi).set(5, 7, 1, hi);
  v.box(3, 0, 3, 3, 1, 2, '#8a5a34'); v.box(3, 1, 3, 3, 1, 2, '#b9853a');
  v.set(4, 2, 3, FIRE[0]).set(4, 3, 3, FIRE[1]).set(3, 2, 4, FIRE[1]).set(5, 2, 4, FIRE[0]).set(4, 2, 4, FIRE[0]);
  return v;
};

// ---- trees ----

/** A ceiba, the great tree of the Maya forest: a tall pale trunk and a wide flat crown. */
function buildCeiba(lean = 1) {
  const v = new Vox(), bark = '#9a927c';
  const g = (x, y, z) => (noise(x, y, z) > 0.62 ? '#2f7d3a' : noise(x, z, y) > 0.8 ? '#5fb85a' : '#3f9a4a');
  v.box(-1, 0, 0, 4, 1, 2, tint(bark, 0.85)); v.box(0, 0, -1, 2, 1, 4, tint(bark, 0.85)); // roots like fins
  for (let y = 0; y < 10; y++) v.box(Math.round((y / 7) * lean), y, 0, 2, 1, 2, y % 4 === 3 ? tint(bark, 0.88) : bark);
  const tx = Math.round((9 / 7) * lean);
  v.box(tx - 2, 9, 0, 6, 1, 2, tint(bark, 0.9)); // the branches spread out flat
  v.box(tx - 4, 10, -2, 10, 1, 6, g); v.box(tx - 3, 11, -1, 8, 1, 4, g); v.box(tx - 5, 10, 0, 12, 1, 2, g); v.box(tx - 1, 12, 0, 4, 1, 2, g);
  v.set(tx - 3, 9, 3, '#2f7d3a').set(tx - 3, 8, 3, '#2f7d3a').set(tx + 4, 9, 3, '#2f7d3a').set(tx + 5, 9, 1, '#2f7d3a').set(tx + 5, 8, 1, '#2f7d3a'); // vines
  return v;
}

/** A round jungle tree, s blocks to the top of its trunk. Only the front and top of the crown are made. */
function buildJungleTree(s, seed = 0) {
  const v = new Vox(), rx = s * 0.95, ry = s * 0.7, rz = s * 0.7, cy = s + ry * 0.7, tw = s > 7 ? 2 : 1;
  v.box(-(tw >> 1), 0, 0, tw, Math.round(s), tw, '#6b4a2b');
  for (let x = -Math.ceil(rx); x <= rx; x++) for (let y = -Math.ceil(ry); y <= ry; y++) for (let z = -1; z <= rz; z++) {
    const d = (x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2;
    if (d > 1) continue;
    const inner = (x / (rx - 1.3)) ** 2 + (y / (ry - 1.3)) ** 2 + (z / (rz - 1.3)) ** 2;
    if (inner < 1 && z < rz - 1.3) continue;
    const n = noise(x + seed * 7, Math.round(y + cy), z);
    v.set(x, Math.round(y + cy), z, n > 0.72 ? '#2a7338' : n < 0.14 ? '#5fb85a' : y > ry * 0.3 ? '#4aa552' : '#3a9046');
  }
  return v;
}

// ---- the far landmarks ----

/** A step pyramid like El Castillo at Chichen Itza: nine steps, a stairway up the front, a temple on top. 56 wide, 25 high. */
function buildCastillo() {
  const v = new Vox(), STEPS = 9, BASE = 56, LIME = '#aaa184';
  for (let i = 0; i < STEPS; i++) {
    const w = BASE - 4 * i, x0 = 2 * i, y = 2 * i, zf = -2 * i;
    for (let x = x0; x < x0 + w; x++) {
      const n = 0.95 + noise(x >> 1, i, 3) * 0.08, edge = x === x0 || x === x0 + w - 1;
      v.set(x, y, zf, tint(LIME, (edge ? 0.62 : (x - x0) % 4 === 1 ? 0.62 : 0.72) * n)); // each step's wall has sunk panels
      v.set(x, y + 1, zf, tint(LIME, 1.12 * n)); v.set(x, y + 1, zf - 1, tint(LIME, 1.16 * n));
    }
    for (let z = zf - 2; z > zf - w; z--) for (const x of [x0, x0 + 1, x0 + w - 2, x0 + w - 1]) v.set(x, y + 1, z, tint(LIME, 0.97));
  }
  // the stairway, with a low wall on each side
  const sx = BASE / 2 - 5;
  for (let y = 0; y < STEPS * 2; y++) {
    for (let x = sx; x < sx + 10; x++) v.set(x, y, 1 - y, tint('#e9e3cc', y % 2 ? 1.04 : 0.86));
    for (const x of [sx - 1, sx + 10]) { v.set(x, y, 2 - y, '#8f8973'); v.set(x, y + 1, 2 - y, '#a39c84'); }
  }
  for (const x of [sx - 1, sx + 10]) v.box(x, 0, 3, 1, 2, 2, '#9fb09a'); // the carved serpents' heads at the foot
  // the temple
  const ty = STEPS * 2, tz = -2 * (STEPS - 1) - 4, tx = BASE / 2 - 7;
  for (let x = tx; x < tx + 14; x++) for (let y = ty; y < ty + 5; y++) {
    const door = Math.abs(x - (BASE / 2 - 0.5)) < 2.6 && y < ty + 3, post = door && (x === BASE / 2 - 1 || x === BASE / 2);
    v.set(x, y, tz, door && !post ? '#3d362c' : y === ty + 3 ? '#b5553a' : tint(LIME, y === ty + 4 ? 1.1 : 0.95));
  }
  v.box(tx - 1, ty + 5, tz - 8, 16, 1, 10, (x, y, z) => tint(LIME, z === tz + 1 ? 1.0 : 1.15));
  return v;
}

/** A green Andean peak with a hillside of farming terraces and stone houses before it, like Machu Picchu. 64 wide, about 42 high. */
function buildAndes() {
  const v = new Vox(), W = 64, D = 46, WALL = '#b9b29c';
  const at = (x, z) => {
    if (x < 0 || x >= W || z < 0 || z >= D) return { h: 0 };
    const s = 1 - ((x - 43) / 25) ** 2;
    const base = s > 0 ? 18 * Math.sqrt(s) * Math.min(1, (z + 1) / 25) : 0;
    const peak = Math.min(33, 40 * Math.exp(-(((x - 17) ** 2) / 95 + ((z - 30) ** 2) / 150))) + 13 * Math.exp(-(((x - 50) ** 2) / 60 + ((z - 40) ** 2) / 50));
    const level = Math.floor(base / 3), wild = peak > 1.3;
    return { h: Math.round(level * 3 + peak), level, wild };
  };
  for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
    const c = at(x, z), f = at(x, z - 1).h;
    if (c.h <= 0) continue;
    for (let y = Math.min(f, c.h - 1); y < c.h; y++) {
      const n = noise(x, y, z), top = y === c.h - 1;
      let col;
      if (c.wild) { const rock = noise((x + (y >> 2)) >> 2, y >> 3, 4) > 0.6 && c.h > 14 && c.h - f > 1; col = top ? (rock ? '#a6a898' : n > 0.7 ? '#3a8046' : n < 0.15 ? '#62ad5c' : '#4a9652') : rock ? (n > 0.5 ? '#8f9486' : '#a6a898') : n > 0.4 ? '#357a42' : '#3f8548'; }
      else col = top ? (c.level % 3 === 2 ? (n > 0.5 ? '#dcc45c' : '#cdb44e') : n > 0.75 ? '#7ab858' : '#8cc564') : tint(WALL, 0.92 + noise(x >> 1, y, z) * 0.12);
      v.set(x, y, -z, col);
    }
  }
  // stone houses with thatched roofs
  const house = (x, level, w) => {
    let z = 0; const xc = x + (w >> 1);
    while (z < D && !(at(xc, z).level === level && !at(xc, z).wild)) z++;
    if (z >= D) return;
    const y = level * 3, zf = -(z + 1);
    v.box(x, y, zf - 1, w, 3, 2, (i, j) => tint('#d6cfb6', j % 2 ? 1 : 0.92)); v.box(xc, y, zf, 1, 2, 1, '#3d362c');
    v.box(x - 1, y + 3, zf - 1, w + 2, 1, 3, THATCH); v.box(x - 1, y + 4, zf - 1, w + 2, 1, 2, '#b58c3e'); v.box(x, y + 5, zf - 1, w, 1, 1, THATCH);
  };
  house(36, 2, 5); house(46, 2, 4); house(54, 2, 4); house(40, 4, 4); house(49, 4, 5); house(44, 6, 5);
  return v;
}

/** A llama for the far grass, 9 wide and 13 high, with a striped blanket. */
function buildFarLlama(c, cloth) {
  const v = new Vox(), d = tint(c, 0.8);
  v.box(0, 4, 0, 7, 3, 3, c); for (const x of [0, 5]) v.box(x, 0, 0, 2, 4, 3, (i, j, k) => (k === 1 ? null : d));
  v.box(5, 7, 0, 2, 4, 3, c); v.box(5, 11, 0, 4, 2, 3, c); v.set(5, 13, 0, d).set(5, 13, 2, d); v.set(7, 12, 2, '#2b2018'); v.set(8, 11, 2, d);
  v.box(2, 5, 0, 3, 2, 3, (x) => [cloth, GOLD, JADE][x % 3]); v.box(2, 7, 0, 3, 1, 3, (x) => [cloth, GOLD, JADE][x % 3]); v.box(2, 4, 3, 3, 2, 1, (x) => [cloth, GOLD, JADE][x % 3]);
  v.set(-1, 6, 1, d);
  return v;
}

/** A tall carved stone for the plaza, 5 wide and 13 high. */
function buildFarStela() {
  const v = new Vox(), c = '#c4bfaa';
  v.box(-1, 0, -1, 7, 1, 4, '#9a9786');
  v.box(0, 1, 0, 5, 12, 2, (x, y, z) => {
    if (z < 1 || x === 0 || x === 4 || y < 2 || y > 11) return c;
    return y === 10 ? '#b5654a' : y === 8 || y === 5 ? tint(c, 0.7) : (x + y) % 2 ? tint(c, 0.78) : '#7fa3a0';
  });
  v.set(0, 12, 0, null).set(0, 12, 1, null).set(4, 12, 0, null).set(4, 12, 1, null);
  return v;
}

export default {
  id: 'maya',
  name: 'The Maya and the Inca',
  ground: ['#5c9a4c', '#6dac58', '#4d8841'],
  haze: '#d3e6c8',
  water: ['#2c8c88', '#39a096', '#93d8c6'],
  reeds: ['#2f7d3a', '#e8c23c'],
  stone: ['#96958a', '#c2bda8'],
  cap: ['#cbc8b6', '#f3edd6'],
  // clay, maize orange, jade, forest, Maya blue, cochineal purple, Andean red, gold
  bands: ['#6f7a72', '#a8703a', '#d9662b', '#1f9c8f', '#2f7d3a', '#2f6fb8', '#8a3fa0', '#c2332e', '#e8b93c'],
  hills: ['#6f9fa8', '#6fa97a'],
  sky: '',
  // carvings, 5 by 5: stepped fret, sun face, maize, jaguar paw, stepped cross (chakana)
  glyphs: ['11111 10000 10111 10101 10001', '10101 01110 11011 01110 10101', '00100 01110 01110 10101 11011', '01010 10101 01110 11111 01110', '00100 01110 11011 01110 00100'],
  props: [
    [maize, baskets],
    [hut, cacao],
    [loom, hearth],
    [mat, () => llama()],
    [canoe, macaws],
    [quipu, codex],
    [() => banner(), bench],
    [() => stela(), sunStone],
    [sunDisc, sunDisc],
  ],
  fires: { 2: [[], [[2, 1.5, 2.5]]], 8: [[[4.5, 3.5, 4]], [[4.5, 3.5, 4]]] },
  tree: buildCeiba,
  far(g) {
    const W = g.W, px = Math.round(W * 0.235) - 28;
    // the jungle side: the pyramid rises out of the trees far back, where the ladder does not hide it; stelae nearer
    g.put(buildCastillo(), px, -150);
    [[-3, 6, -142], [7, 5, -138], [16, 6, -141], [24, 4, -137], [-1, 8, -160], [px + 60, 6, -146]].forEach(([x, s, z], i) => g.put(buildJungleTree(s, i), x < 0 ? x + 2 : x, z));
    g.put(buildFarStela(), 2, g.behind - 6); g.put(buildFarStela(), 13, g.behind - 24);
    g.put(buildJungleTree(6, 7), 4, g.behind - 34); g.put(buildJungleTree(5, 8), 22, g.behind - 44);
    // the mountain side: the peak and its terraces, llamas on the grass before them
    g.put(buildAndes(), W - 62, -100);
    g.put(buildFarLlama('#f1e9d6', RED), W - 15, g.behind - 8); g.put(buildFarLlama('#9a6a3e', '#8a3fa0'), W - 21, -96);
  },
};
