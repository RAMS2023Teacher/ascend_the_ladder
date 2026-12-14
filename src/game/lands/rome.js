// Ancient Rome: a marble temple on its rock, an arena, an aqueduct in the distance, olives and cypresses.
import { Vox, noise } from '../voxel.js';
import { tint, mix } from '../models.js';

const MARBLE = '#efe9d9', SHADE = '#d3ccb8', STONE = '#b3ab97', TRAV = '#d2bb8c', DARK = '#4a3a2e';
const TERRA = '#c8643c', TILE = '#a9502e', WOOD = '#7a4a22', GOLD = '#e2b33c', RED = '#b8322a', BLUE = '#3f77a8', PURPLE = '#6b3fa0';
const LEAF = '#8c9a58', LEAF2 = '#6f7f45', CYPRESS = '#2f6b45', CYPRESS2 = '#24583a', FIRE = ['#f08a24', '#ffd23f'];

/**
 * A model from a map of heights: `high(x, z)` is how tall the column of blocks at (x, z) is, z counted
 * from the front going back. Only what the camera can see is made: tops, and faces that look forward.
 * `paint(x, y, z, top)` gives each block its colour.
 */
function relief(w, d, high, paint) {
  const v = new Vox();
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) {
    const h = high(x, z);
    if (h <= 0) continue;
    const front = z ? Math.max(0, high(x, z - 1)) : 0;
    v.set(x, h - 1, -z, paint(x, h - 1, z, true));
    for (let y = front; y < h - 1; y++) v.set(x, y, -z, paint(x, y, z, false));
  }
  return v;
}

/* ---------- trees ---------- */

function cypress(tall = 10, lean = 0) {
  const v = new Vox(), at = (y) => Math.round((y / 12) * lean);
  v.box(0, 0, 0, 2, 2, 2, '#6b4a2b');
  for (let y = 2; y < tall; y++) {
    const wide = y < tall - 4 && y > 2, c = (y + (y >> 2)) % 3 ? CYPRESS : CYPRESS2;
    if (wide) v.box(at(y) - 1, y, -1, 4, 1, 4, (x, yy, z) => ((x === at(y) - 1 || x === at(y) + 2) && (z === -1 || z === 2) ? null : c));
    else v.box(at(y), y, 0, 2, 1, 2, c);
  }
  v.set(at(tall), tall, 0, CYPRESS);
  return v;
}

/** An umbrella pine: a bare trunk and a flat crown, so it hides little of what stands behind it. */
function pine(lean = 1) {
  const v = new Vox(), at = (y) => Math.round((y / 6) * lean);
  for (let y = 0; y < 10; y++) v.box(at(y), y, 0, 2, 1, 2, y % 3 ? '#7a5a3c' : '#63472e');
  const tx = at(10), G = '#3f7d48', G2 = '#2f6238';
  v.box(tx - 3, 10, -1, 8, 1, 4, (x, y, z) => ((x === tx - 3 || x === tx + 4) && (z === -1 || z === 2) ? null : (x + z) % 3 ? G2 : G));
  v.box(tx - 4, 11, -1, 10, 1, 4, (x, y, z) => ((x === tx - 4 || x === tx + 5) && (z === -1 || z === 2) ? null : noise(x, 2, z) > 0.6 ? G2 : G));
  v.box(tx - 2, 12, 0, 6, 1, 2, G);
  return v;
}

function olive(seed = 0) {
  const v = new Vox();
  v.box(2, 0, 1, 1, 2, 1, '#6f5a3e'); v.set(3, 2, 1, '#6f5a3e').set(2, 2, 1, '#6f5a3e');
  v.box(0, 3, 0, 6, 2, 3, (x, y, z) => (noise(x + seed, y, z) > 0.7 ? LEAF2 : LEAF));
  v.box(1, 5, 0, 4, 1, 3, (x, y, z) => (noise(x + seed, y, z) > 0.6 ? LEAF2 : LEAF));
  return v;
}

/* ---------- far landmarks ---------- */

/** A Roman temple: eight columns, a painted frieze, a pediment and a tiled roof. 41 wide, 28 high. */
function temple() {
  const v = new Vox();
  v.box(0, 0, 1, 41, 1, 2, SHADE); v.box(1, 1, 0, 39, 1, 2, MARBLE); v.box(2, 2, -4, 37, 1, 5, MARBLE);
  // the wall of the room inside, in shadow, with its tall door
  v.box(4, 3, -4, 33, 12, 1, (x, y) => (x >= 19 && x <= 21 && y < 12 ? DARK : y % 3 === 0 ? '#9d947f' : '#aaa18b'));
  for (let i = 0; i < 8; i++) {
    const x = 3 + 5 * i;
    v.box(x, 3, -1, 2, 11, 2, (cx) => (cx === x ? MARBLE : SHADE));
    v.box(x - 1, 14, -2, 4, 1, 3, MARBLE);
  }
  v.box(2, 15, -3, 37, 2, 4, (x, y) => (y === 15 ? SHADE : MARBLE));
  v.box(2, 17, -3, 37, 2, 4, (x) => (x % 5 >= 3 ? BLUE : x % 5 === 1 ? TERRA : MARBLE)); // the painted frieze
  v.box(1, 19, -3, 39, 1, 5, MARBLE);
  for (let j = 0; j < 7; j++) {
    const a = 1 + 3 * j, b = 39 - 3 * j;
    for (let x = a; x <= b; x++) {
      const rim = x < a + 3 || x > b - 3 || j === 6;
      v.set(x, 20 + j, 0, rim ? MARBLE : (x + j * 2) % 7 === 0 ? GOLD : '#7fa3b8'); // the pediment, with its figures
      if (rim) for (let z = 1; z < 13; z++) v.set(x, 20 + j, -z, z % 3 ? TERRA : TILE);
    }
  }
  v.box(19, 27, 0, 3, 1, 1, GOLD); v.set(20, 28, 0, GOLD); v.set(1, 20, 1, GOLD).set(39, 20, 1, GOLD);
  return v;
}

/** The rock with the temple on it. 56 wide, the rock 12 high. */
function acropolis() {
  const w = 56, d = 22, H = 12;
  const high = (x, z) => {
    const nx = (x + 0.5 - w / 2) / (w / 2), nz = (z + 0.5 - d / 2) / (d / 2);
    const r = Math.pow(nx ** 4 + nz ** 4, 0.25);
    return r >= 1 ? 0 : Math.min(H, Math.ceil((1 - r) * 60 + noise(x >> 1, 3, z >> 1) * 3));
  };
  const v = relief(w, d, high, (x, y, z, top) => {
    const n = noise(x >> 1, y, z >> 1);
    if (top) return y < H - 1 && n > 0.45 ? (n > 0.8 ? LEAF2 : LEAF) : n > 0.7 ? '#c2b89c' : '#b5ab8e';
    return tint(y % 4 === 0 ? '#7f7460' : '#978b72', 0.94 + n * 0.12);
  });
  v.add(temple(), 7, H, -5);
  for (const [x, z, t] of [[2, 4, 8], [51, 5, 7]]) v.add(cypress(t), x, high(x, z), -z);
  return v;
}

/** The arena: an oval of arches four storeys high, the outer wall broken away on one side. 44 wide, 20 high. */
export function arena() {
  const w = 44, d = 26, S = 5, breakAt = 27;
  const ring = (x, z) => Math.hypot((x + 0.5 - w / 2) / (w / 2), (z + 0.5 - d / 2) / (d / 2));
  const high = (x, z) => {
    const r = ring(x, z);
    if (r >= 1) return 0;
    if (r > 0.9) return x < breakAt ? 4 * S : Math.max(0, 4 * S - 3 * (x - breakAt + 1)); // the outer wall and where it ends
    if (r > 0.78) return 3 * S;
    if (r > 0.42) return 3 + Math.round(((r - 0.42) / 0.36) * 11); // the seats
    return 1; // the sand
  };
  return relief(w, d, high, (x, y, z, top) => {
    const r = ring(x, z);
    if (r <= 0.42) return '#dcc68c';
    if (r <= 0.78) return top ? (y % 2 ? '#cbbd9e' : '#b9ab8c') : '#9d8f74';
    if (top) return '#e6d7b4';
    if (z > d / 2) return tint(TRAV, 0.8); // the inside of the far wall
    const m = (x + 3) % 5, ry = y % S, attic = y >= 3 * S && r > 0.9;
    if (ry === S - 1) return '#e6d7b4';
    if (attic) return m === 2 && (ry === 1 || ry === 2) ? DARK : tint(TRAV, 0.97);
    if ((m >= 1 && m <= 3 && ry <= 2) || (m === 2 && ry === 3)) return r > 0.9 ? DARK : '#5d4b3b';
    return r > 0.9 ? TRAV : tint(TRAV, 0.9);
  });
}

/** An aqueduct: tall arches below, small ones above, water along the top. `len` long, 17 high. */
function aqueduct(len) {
  const v = new Vox(), c = '#cdb98f';
  for (let x = 0; x < len; x++) {
    const m = x % 8, n = x % 4;
    for (let y = 0; y < 17; y++) {
      let solid;
      if (y < 8) solid = m < 2;
      else if (y === 8) solid = m < 3 || m > 6;
      else if (y === 9) solid = m < 4 || m > 5;
      else if (y === 10 || y >= 15) solid = true;
      else if (y < 14) solid = n === 0;
      else solid = n !== 2;
      if (solid) v.set(x, y, 0, y === 10 || y === 16 ? tint(c, 1.08) : tint(c, 0.95 + noise(x >> 1, y >> 1, 4) * 0.1));
    }
    v.set(x, 16, -1, '#6fb7cf');
  }
  return v;
}

/** A triumphal arch: one tall opening, two small ones, gold horses on top. 15 wide, 16 high. */
function arch() {
  const v = new Vox();
  v.box(0, 0, -2, 15, 14, 3, (x, y, z) => {
    if (x >= 5 && x <= 9 && (y < 8 || (y === 8 && x > 5 && x < 9))) return z === -2 ? null : null;
    if ((x >= 1 && x <= 3 || x >= 11 && x <= 13) && (y < 4 || (y === 4 && (x === 2 || x === 12)))) return null;
    if (y === 10) return MARBLE;
    if (y >= 11 && y < 13 && x >= 3 && x <= 11) return y === 11 && x % 2 ? '#8a5a3c' : '#e9e2d0'; // the writing
    if (x === 0 || x === 4 || x === 10 || x === 14) return MARBLE;
    return y % 3 === 0 ? '#b99a68' : '#c9aa76';
  });
  v.box(-1, 10, 1, 17, 1, 1, MARBLE); v.box(-1, 14, -2, 17, 1, 4, MARBLE);
  v.box(5, 15, -1, 5, 1, 2, GOLD); v.box(6, 16, -1, 1, 1, 1, GOLD).box(8, 16, -1, 1, 1, 1, GOLD); v.set(7, 17, -1, GOLD);
  return v;
}

/* ---------- scenery for the ranks: each at most 6 wide, 5 deep ---------- */

const jar = (v, x, z, c = TERRA, tall = 3) => { v.box(x, 0, z, 2, tall, 2, (jx, y) => (y === tall - 2 ? '#3a2a22' : c)); v.box(x, tall, z, 2, 1, 1, tint(c, 0.8)); v.set(x, tall, z + 1, '#3a2a22'); return v; };
const amphorae = () => { const v = new Vox(); jar(v, 0, 1, TERRA, 4); jar(v, 3, 0, '#d98a4a', 3); jar(v, 4, 3, '#b5553a', 2); return v; };
const house = () => {
  const v = new Vox();
  v.box(0, 0, 0, 6, 4, 4, (x, y) => (y === 0 ? '#d9d2bf' : '#f1ecdf'));
  v.box(1, 0, 3, 2, 3, 1, BLUE); v.set(4, 2, 3, BLUE);
  v.box(0, 4, -1, 6, 1, 6, (x, y, z) => (z % 2 ? TERRA : TILE)); v.box(1, 5, -1, 4, 1, 6, (x, y, z) => (z % 2 ? TERRA : TILE)); v.box(2, 6, -1, 2, 1, 6, TERRA);
  return v;
};
const oliveTree = () => { const v = olive(3); v.box(0, 3, 3, 6, 1, 1, (x) => (x % 3 === 1 ? '#3b3a2a' : LEAF)); v.box(4, 0, 3, 2, 1, 2, '#b9853a'); v.set(4, 1, 3, '#3b3a2a').set(5, 1, 4, LEAF2); return v; };
const kiln = () => {
  const v = new Vox();
  v.box(0, 0, 0, 4, 3, 4, '#b5734a'); v.box(1, 3, 1, 2, 1, 2, '#a3623c'); v.box(1, 4, 1, 2, 2, 1, '#8a4f30');
  v.box(1, 0, 3, 2, 2, 1, FIRE[0]); v.set(1, 0, 3, FIRE[1]).set(2, 1, 3, FIRE[1]);
  v.box(5, 0, 2, 1, 2, 2, TERRA); v.set(5, 2, 2, '#3a2a22');
  return v;
};
const press = () => {
  const v = new Vox();
  v.box(0, 0, 0, 5, 2, 4, (x, y, z) => (y === 1 && x > 0 && x < 4 && z > 0 && z < 3 ? '#4d5a2c' : STONE));
  v.box(2, 2, 1, 1, 3, 3, (x, y, z) => (y === 3 && z === 2 ? WOOD : '#dcd6c6'));
  v.box(0, 3, 2, 6, 1, 1, WOOD); v.set(5, 0, 4, '#4d5a2c').set(5, 0, 3, '#b9853a');
  return v;
};
const stall = () => {
  const v = new Vox();
  for (const [x, z] of [[0, 0], [5, 0], [0, 3], [5, 3]]) v.box(x, 0, z, 1, 5, 1, WOOD);
  v.box(0, 5, 0, 6, 1, 4, (x) => (x % 2 ? BLUE : '#ffffff')); v.box(0, 4, 4, 6, 1, 1, (x) => (x % 2 ? BLUE : '#ffffff'));
  v.box(0, 2, 1, 6, 1, 3, '#9c6a3a');
  v.set(1, 3, 2, '#6b3fa0').set(2, 3, 2, GOLD).set(3, 3, 3, '#7da043').set(4, 3, 2, TERRA).set(4, 4, 2, '#3a2a22').set(1, 3, 3, '#e0803a');
  return v;
};
const cart = () => {
  const v = new Vox();
  v.box(0, 2, 0, 5, 1, 3, WOOD); v.box(0, 3, 0, 5, 1, 1, '#9c6a3a'); v.box(0, 3, 0, 1, 1, 3, '#9c6a3a'); v.box(4, 3, 0, 1, 1, 3, '#9c6a3a');
  v.box(1, 0, 3, 2, 2, 1, (x, y) => ((x + y) % 2 ? '#5a3a20' : '#8a5a34')); v.box(5, 2, 1, 1, 1, 1, WOOD); v.set(5, 1, 1, WOOD).set(5, 0, 1, WOOD);
  v.box(1, 3, 1, 1, 3, 1, TERRA); v.box(2, 3, 1, 1, 2, 2, '#d98a4a'); v.set(3, 3, 1, GOLD).set(3, 3, 2, '#7da043').set(1, 6, 1, '#3a2a22');
  return v;
};
const ship = () => {
  const v = new Vox();
  v.box(1, 1, 1, 4, 1, 3, '#8a5a34'); v.box(0, 2, 1, 6, 1, 3, (x, y, z) => (z === 3 && x % 2 ? RED : '#9c6a3a')); v.set(5, 3, 2, '#9c6a3a').set(5, 4, 2, GOLD).set(0, 3, 2, '#9c6a3a');
  v.box(1, 0, 2, 1, 1, 1, WOOD).box(4, 0, 2, 1, 1, 1, WOOD); // the blocks it rests on
  v.box(3, 3, 2, 1, 7, 1, WOOD);
  v.box(1, 5, 2, 5, 4, 1, (x, y) => (x === 3 ? WOOD : y % 2 ? '#efe3c2' : RED));
  v.set(5, 2, 3, '#ffffff').set(4, 2, 3, '#2b2018'); // the eye painted on the bow
  return v;
};
const milestone = () => {
  const v = new Vox();
  v.box(0, 0, 0, 3, 1, 3, STONE); v.box(0, 1, 0, 2, 5, 2, (x, y) => (y === 3 || y === 4 ? (x ? '#8a826f' : '#dcd6c6') : '#dcd6c6')); v.box(0, 6, 0, 2, 1, 2, SHADE);
  v.box(4, 0, 1, 1, 6, 1, WOOD); v.box(3, 5, 1, 3, 1, 1, '#efe3c2'); v.box(2, 3, 1, 3, 1, 1, '#efe3c2'); v.set(5, 5, 1, RED).set(2, 3, 1, RED); // a signpost
  v.box(3, 0, 3, 2, 2, 2, '#8a5a34'); v.box(3, 2, 3, 2, 1, 1, '#cdbb86'); // a pack
  return v;
};
const scrolls = () => {
  const v = new Vox();
  v.box(0, 0, 0, 5, 8, 2, (x, y, z) => (z === 1 && x > 0 && x < 4 && y % 2 === 1 && y < 7 ? ((x + (y >> 1)) % 3 === 0 ? RED : '#efe3c2') : '#6b4a2b'));
  v.box(0, 8, 0, 5, 1, 2, '#5a3a20'); v.box(4, 0, 3, 2, 1, 1, '#efe3c2'); v.set(4, 0, 4, RED);
  return v;
};
const owl = () => {
  const v = new Vox(), c = '#8a6a44';
  v.box(0, 0, 0, 4, 1, 4, MARBLE); v.box(1, 1, 1, 2, 4, 2, (x) => (x === 1 ? MARBLE : SHADE)); v.box(0, 5, 0, 4, 1, 4, MARBLE);
  v.box(1, 6, 1, 2, 2, 2, c); v.box(0, 8, 1, 4, 2, 2, c); v.set(0, 10, 1, c).set(3, 10, 1, c);
  v.set(0, 9, 2, GOLD).set(3, 9, 2, GOLD).set(1, 9, 2, '#efe3c2').set(2, 9, 2, '#efe3c2').set(1, 7, 2, '#c9a877').set(2, 7, 2, '#c9a877');
  return v;
};
const pillar = (v, x, z, h) => { v.box(x, 0, z, 3, 1, 3, MARBLE); v.box(x, 1, z, 2, h, 2, (cx) => (cx === x ? MARBLE : SHADE)); v.box(x, h + 1, z, 3, 1, 3, MARBLE); return v; };
const banner = () => { const v = pillar(new Vox(), 0, 0, 6); v.box(5, 0, 1, 1, 10, 1, WOOD); v.box(3, 5, 1, 2, 4, 1, (x, y) => (y === 5 ? GOLD : PURPLE)); v.set(5, 10, 1, GOLD); return v; };
const standard = () => {
  const v = new Vox();
  v.box(0, 0, 0, 5, 1, 3, STONE); v.box(1, 1, 0, 3, 1, 3, SHADE);
  v.box(2, 2, 1, 1, 7, 1, WOOD); v.box(1, 5, 1, 3, 3, 1, (x, y) => (y === 5 ? GOLD : x === 2 && y === 6 ? GOLD : RED));
  v.box(1, 8, 1, 3, 1, 1, GOLD); v.box(0, 9, 1, 5, 1, 1, GOLD); v.set(2, 10, 1, GOLD).set(0, 10, 1, GOLD).set(4, 10, 1, GOLD); // the eagle
  for (const x of [0, 4]) v.set(x, 1, 2, '#5f8f45'); // laurel
  return v;
};
const statue = () => {
  const v = new Vox(), m = '#f3efe4';
  v.box(0, 0, 0, 5, 2, 4, (x, y) => (y === 1 ? SHADE : STONE));
  v.box(1, 2, 1, 3, 4, 2, (x, y) => (y < 4 && x === 2 ? SHADE : m)); v.box(0, 5, 1, 1, 1, 2, m); v.box(4, 5, 1, 1, 3, 1, m); v.set(4, 8, 1, '#efe3c2'); // one arm holds up a scroll
  v.box(1, 6, 1, 3, 2, 2, m); v.box(1, 8, 1, 3, 1, 2, '#5f8f45'); v.set(1, 7, 2, '#8a826f').set(3, 7, 2, '#8a826f');
  return v;
};
const stele = () => {
  const v = new Vox();
  v.box(0, 0, 0, 5, 1, 3, STONE);
  v.box(1, 1, 1, 3, 7, 1, (x, y) => (y % 2 === 0 && y < 7 ? '#a89f8a' : '#e2dbc8')); v.box(0, 8, 1, 5, 1, 1, MARBLE); v.box(1, 9, 1, 3, 1, 1, MARBLE); v.set(2, 10, 1, GOLD);
  v.box(4, 0, 3, 2, 3, 2, (x, y) => (y === 1 ? '#3a2a22' : TERRA)); v.set(4, 3, 3, '#5f8f45').set(5, 3, 4, '#5f8f45').set(5, 4, 3, '#5f8f45'); // a pot of laurel
  return v;
};
const flame = () => {
  const v = pillar(new Vox(), 0, 0, 8); v.box(0, 9, 0, 3, 1, 3, GOLD); v.box(0, 10, 0, 2, 1, 2, '#5f8f45');
  for (const [x, z] of [[3, 2], [5, 2], [4, 4]]) v.box(x, 0, z, 1, 3, 1, '#8a6a2a'); // a tripod
  v.box(3, 3, 2, 3, 1, 3, GOLD); v.set(4, 4, 3, FIRE[0]).set(4, 5, 3, FIRE[1]).set(3, 4, 3, FIRE[1]).set(5, 4, 3, FIRE[0]);
  return v;
};

const BANDS = ['#8b8f8a', '#c8643c', '#d9a03a', '#7f9a3f', '#2a9a94', '#2f6fb0', '#6b3fa0', '#b8322a', '#e2b33c'];

/* ---------- the ladder itself: a marble temple hill ---------- */

const TRAVLIGHT = '#e6d9b8', ARCH = '#5b4a3d', SKYBLUE = '#7fa3b8';
/** The lowest third of the walls is arcades, like the arena's; the rest is colonnades, like a temple's. */
const roman = (k, levels) => k < Math.floor((levels + 1) / 3);
/** How far a wall block is from the middle of the ladder, so that both halves mirror each other. */
const fromMid = (x, cx) => (x >= cx ? x - cx : cx - 1 - x);
const CLEAR = 12; // nothing is carved this close to the middle: the stairs and the rank's sign are there

/** The wall plane. Arcade walls: travertine piers and dark arches. Colonnade walls: the shaded wall behind the columns. */
function paint(c, { x, row, k, cx, levels, stone, cap }) {
  const u = fromMid(x, cx), band = BANDS[k % BANDS.length];
  if (row === 6) return '#f1ead6';
  if (!roman(k, levels)) {
    // blue-grey, as if in the shade of the porch; the entablature in front hides rows 5 and 6
    const wall = mix(stone, '#4f7190', 0.42);
    return tint(wall, (row === 4 ? 0.7 : row % 2 ? 0.8 : 0.86) * ((x + (row >> 1) * 2) % 5 === 0 ? 0.93 : 1));
  }
  if (row === 5) return u % 4 < 2 ? tint(band, u % 2 ? 0.86 : 1) : tint(cap, 0.97); // the rank's colour
  if (u < CLEAR) return c;
  const p = u % 8; // a pier two wide, then an arch six wide
  if (p === 4 || p === 5) return tint(TRAVLIGHT, row === 4 ? 1 : 0.95);
  if (row < 4 || (p !== 6 && p !== 3)) return tint(ARCH, row < 2 ? 1.25 : row === 2 ? 1.1 : 1); // a round arch
  return tint(TRAVLIGHT, 0.9);
}

/** Columns, stairs and the temple on top, standing one block proud of the walls. */
function build(m) {
  const { v, levels, cx, x0, x1, zf, yb, yt } = m;
  for (let k = 0; k <= levels; k++) {
    const z = zf(k), y = yb(k), a = x0(k), b = x1(k) - 1, band = m.band(k), cap = m.cap(k), rom = roman(k, levels);
    for (let x = a; x <= b; x++) {
      const u = fromMid(x, cx), end = Math.min(x - a, b - x), light = (x >= cx) === (u % 2 === 0); // lit on its left half
      if (rom) {
        // half-columns on the piers, as on the arena
        if (end < 2 || (u >= CLEAR && end > 3 && (u % 8 === 4 || u % 8 === 5))) v.box(x, y, z, 1, 5, 1, (bx, by) => (by === y || by === y + 4 ? MARBLE : light ? TRAVLIGHT : tint(TRAVLIGHT, 0.86)));
        continue;
      }
      v.set(x, y, z, tint(MARBLE, 0.95)); // the step the columns stand on
      if (end < 2 || (u >= CLEAR && end > 3 && u % 6 < 2)) v.box(x, y + 1, z, 1, 4, 1, (bx, by) => (by === y + 4 ? '#fbf8ee' : light ? MARBLE : SHADE));
      // what the columns carry: a frieze with triglyphs in the rank's colour, and the edge of the terrace
      v.set(x, y + 5, z, u % 6 < 2 || u % 6 === 3 || u % 6 === 4 ? tint(band, light ? 1 : 0.84) : '#f6f1e2');
      v.set(x, y + 6, z, '#f6f1e2');
    }
    // marble stairs up the middle, between two low walls
    for (let row = 0; row < m.WALL; row++) for (let x = cx - 5; x <= cx + 4; x++) {
      const rail = x === cx - 5 || x === cx + 4;
      v.set(x, y + row, z, rail ? (row % 2 ? '#c9c1ab' : '#bdb49d') : row === m.WALL - 1 ? '#fbf8ee' : row % 2 ? '#f3eee0' : '#cfc7b1');
    }
    if (k < levels) for (const x of [cx - 5, cx + 4]) v.set(x, yt(k) + 1, z, MARBLE).set(x, yt(k) + 2, z, GOLD);
    // a paved way from the top of one flight to the foot of the next
    const py = k ? yt(k - 1) : -1;
    for (let x = cx - 4; x <= cx + 3; x++) for (let pz = z + 1; pz <= z + (k ? m.DEPTH - 1 : 5); pz++) {
      v.set(x, py, pz, tint((x + pz) % 2 ? '#e9dfc6' : '#d6c8a6', pz === z + 1 ? 0.85 : 1));
    }
  }

  // The temple on the top terrace: six columns, a painted frieze, a pediment and a tiled roof.
  const y = yt(levels) + 1, z = zf(levels) - 5, tw = 44, tx = cx - tw / 2, back = 11;
  v.box(tx + 2, y, z - 4, tw - 4, 6, 1, (x, by) => (fromMid(x, cx) < 2 && by < y + 5 ? DARK : tint('#6d7c88', by % 2 ? 0.92 : 1))); // the room inside and its door
  for (let x = tx; x < tx + tw; x++) {
    const i = (x - tx) % 6;
    if (i < 2) v.box(x, y, z, 1, 6, 1, (bx, by) => (by === y + 5 ? '#fbf8ee' : i === 0 ? MARBLE : SHADE));
  }
  for (let x = tx - 1; x <= tx + tw; x++) {
    const i = (x - tx + 6) % 6;
    v.box(x, y + 6, z - 1, 1, 1, 2, MARBLE);
    v.box(x, y + 7, z - 1, 1, 1, 2, i < 2 ? BLUE : i === 3 || i === 4 ? GOLD : MARBLE);
  }
  for (let j = 0; j < 5; j++) {
    const a = tx - 1 + 5 * j, b = tx + tw - 5 * j;
    for (let x = a; x <= b; x++) {
      const rim = x < a + 5 || x > b - 5 || j === 4;
      v.set(x, y + 8 + j, z, rim ? '#fbf8ee' : (x + j) % 5 === 0 ? GOLD : SKYBLUE); // the pediment, with its figures
      if (rim) for (let d = 1; d <= back; d++) v.set(x, y + 8 + j, z - d, d % 3 ? TERRA : TILE);
    }
  }
  v.box(cx - 1, y + 13, z, 2, 1, 1, GOLD); // gold ornaments on the roof
  for (const x of [tx - 1, tx + tw]) v.set(x, y + 9, z, GOLD);
}

export default {
  id: 'rome',
  name: 'Ancient Rome',
  ground: ['#b3b56c', '#c3c37d', '#9aa45a'],  // dry summer grass
  haze: '#e3e8cf',
  water: ['#1f86a6', '#2a9cb4', '#8fdcdc'],  // the sea, blue-green
  reeds: ['#6c9a4e', '#d7c873'],
  stone: ['#a89c84', '#c9bda2'],             // weathered limestone, mid in tone so planks and name tags stand out
  cap: ['#cdbf9d', '#e2d6b6'],               // paved terraces, a shade darker than the marble columns
  bands: BANDS,
  hills: ['#7ea6c9', '#93b89a'],
  about: 'Rome began as a small city in Italy and grew into an empire around the whole Mediterranean Sea. Romans were great builders of roads, arches and aqueducts.',
  sign: { face: ['#ffffff', '#dfe3ea'], edge: '#7c8494', ink: '#1d2f5c', glow: 'rgba(255, 255, 255, .7)' }, // carved marble, deep blue letters
  sky: 'linear-gradient(#3f95cf 0%, #86c6e2 38%, #d3e9de 70%, #f2e8c2 100%)',
  glyphs: [],                                // no carvings: the walls are arcades and colonnades instead
  paint, ladder: false, build,               // the ladder is a temple hill: arcades below, colonnades above
  props: [
    [null, amphorae],
    [house, oliveTree],
    [kiln, press],
    [stall, cart],
    [ship, milestone],
    [scrolls, owl],
    [banner, standard],
    [statue, stele],
    [flame, flame],
  ],
  fires: { 2: [[[2, 1.5, 4]], []], 8: [[[4.5, 5, 3.5]], [[4.5, 5, 3.5]]] },
  tree: pine,
  far(g) {
    const W = g.W;
    g.put(aqueduct(W + 8), -4, -152, 1, ['Aqueduct', 'Aqueducts carried fresh water into Roman cities from many miles away. The water flowed down a gentle slope the whole way, with no pumps.']);
    g.put(acropolis(), 12, -115, 1, ['Temple', 'Romans built temples with rows of columns, a style they learned from the Greeks. Inside stood a statue of the god.']);
    g.put(arena(), W - 45, -80, 1, ['The Colosseum', 'This arena in Rome held about 50,000 people. They came to watch gladiators, and it had 80 entrances so the crowd could get in quickly.']);
    g.put(arch(), 4, g.behind - 6, 1, ['Triumphal arch', 'Romans built great arches to celebrate a victory. The army marched through in a parade called a triumph.']);
    // cypresses and pines in the corners, an olive grove below the rock
    for (const [x, z, t] of [[W - 4, g.behind - 2, 11], [W - 9, g.behind - 7, 9], [24, g.behind - 12, 10], [1, g.behind - 14, 9]]) g.put(cypress(t), x, z);
    g.put(pine(-1), W - 18, g.behind - 2); g.put(pine(1), 30, g.behind - 30);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.put(olive(i * 3 + j), 2 + i * 10 + (j % 2) * 4, -92 - j * 9);
    for (let i = 0; i < 6; i++) g.put(i % 3 ? olive(i) : cypress(9), W - 8 - i * 9 - Math.round(noise(i, 1, 3) * 3), -118 - (i % 2) * 8);
  },
};
