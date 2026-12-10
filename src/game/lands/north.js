// The ancient North: green hills with Stonehenge on one side and a Viking village on the other.
// Every model here is seen from the front and a little above, so fronts and tops are what is built.
import { Vox, noise } from '../voxel.js';
import { tint } from '../models.js';

const WOOD = '#7a4a22', DARK = '#5a3a20', PLANK = '#9c6a3a', THATCH = '#c79a44', GOLD = '#e2b33c', CREAM = '#efe3c2';
const RED = '#c23b2e', BLUE = '#2f7fb8', GREY = '#9aa1a6', SLATE = '#6f777d', FIRE = ['#f08a24', '#ffd23f'];
const PINE = ['#2f7d46', '#3c9152', '#256b3b'];

/** Weathered grey stone: a little lighter or darker from block to block, with a patch of moss here and there. */
const rock = (base = GREY) => (x, y, z) => { const n = noise(x * 3 + 1, y * 5 + 2, z * 7 + 3); return n > 0.93 && y < 3 ? '#8a9a78' : tint(base, 0.92 + n * 0.16); };

// ---- far landmarks ----

/** Stonehenge: a ring of uprights carrying lintels, with taller trilithons standing inside. */
function buildHenge() {
  const HG = '#626b73', TOP = tint(HG, 1.14), v = new Vox(), RX = 8, RZ = 6, c = RX + 1, cz = -RZ - 1, N = 12, st = rock(HG);
  const gap = (a) => a > 3.7 && a < 4.2; // one lintel has fallen
  for (let t = 0; t < 240; t++) {
    const a = (t / 240) * Math.PI * 2;
    if (!gap(a)) v.set(Math.floor(c + RX * Math.cos(a)), 5, Math.floor(cz + RZ * Math.sin(a)), TOP);
  }
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * Math.PI * 2, x = c + RX * Math.cos(a), z = cz + RZ * Math.sin(a);
    if (Math.abs(Math.cos(a)) > 0.8) v.box(Math.floor(x), 0, Math.round(z - 1), 1, 5, 2, st); else v.box(Math.round(x - 1), 0, Math.floor(z), 2, 5, 1, st);
  }
  // the great trilithons inside: the tallest in the middle
  for (const [dx, dz, h] of [[0, -3, 9], [-4, -1, 8], [4, -1, 8]]) {
    const x = c + dx, z = cz + dz;
    v.box(x - 2, 0, z, 1, h, 1, st).box(x + 1, 0, z, 1, h, 1, st).box(x - 2, h, z, 4, 1, 1, TOP);
  }
  v.box(c - 1, 0, cz + 1, 3, 1, 1, tint(HG, 0.9)); // the altar stone
  v.box(c + 4, 0, 3, 1, 3, 1, st);                 // the heel stone, out in front
  return v;
}

/** A Viking longhouse, long side to the front: plank wall, thatch roof, a porch, crossed beams at the gables. */
function buildLonghouse() {
  const v = new Vox(), L = 24;
  v.box(0, 0, 5, L, 3, 1, (x, y) => (x % 3 === 0 ? DARK : y === 2 ? tint(WOOD, 0.92) : WOOD));
  for (let s = 0; s < 5; s++) v.box(-1, 3 + s, 6 - s, L + 2, 1, 1, (x) => tint(THATCH, (s % 2 ? 0.9 : 1) * (0.95 + noise(x, s, 4) * 0.1)));
  v.box(-1, 8, 2, L + 2, 1, 1, DARK);          // the ridge pole
  v.box(6, 8, 2, 2, 1, 1, '#3a2a1c').box(17, 8, 2, 2, 1, 1, '#3a2a1c'); // smoke holes
  for (const [ex, d] of [[-1, -1], [L, 1]]) {  // the crossed gable beams, with gilded tips
    v.set(ex, 9, 2, DARK).set(ex + d, 10, 2, DARK).set(ex + 2 * d, 11, 2, GOLD);
    v.set(ex - d, 10, 2, DARK).set(ex - 2 * d, 11, 2, GOLD);
  }
  // the porch, gable to the front
  const px = L / 2 - 2;
  v.box(px, 0, 6, 4, 4, 2, PLANK); v.box(px + 1, 0, 7, 2, 3, 1, '#3a2416');
  v.box(px - 1, 4, 6, 6, 1, 2, tint(THATCH, 0.86)).box(px, 5, 6, 4, 1, 2, THATCH).box(px + 1, 6, 6, 2, 1, 2, tint(THATCH, 0.86));
  v.set(px + 1, 7, 7, DARK).set(px, 8, 7, GOLD).set(px + 2, 7, 7, DARK).set(px + 3, 8, 7, GOLD);
  // painted shields hung on the wall
  [3, 6, 17, 20].forEach((x, i) => v.set(x, 1, 6, [RED, GOLD, BLUE, RED][i]));
  return v;
}

/** A small hut, gable to the front. */
function buildHut(door = RED) {
  const v = new Vox();
  v.box(0, 0, 0, 7, 3, 4, (x) => (x % 2 ? WOOD : tint(WOOD, 0.9)));
  for (let s = 0; s < 4; s++) v.box(s - 1, 3 + s, 0, 9 - 2 * s, 1, 5, (x, y, z) => (z === 4 && x > s - 1 && x < 7 - s ? PLANK : tint(THATCH, s % 2 ? 0.9 : 1)));
  v.box(3, 7, 0, 1, 1, 5, DARK);
  v.set(2, 8, 4, DARK).set(4, 8, 4, DARK).set(1, 9, 4, GOLD).set(5, 9, 4, GOLD);
  v.box(3, 0, 4, 1, 2, 1, '#3a2416'); v.set(3, 4, 4, door);
  return v;
}

/** A longship drawn up on the grass: striped sail, round shields along the side, a curled prow. `dir` 1 points the prow right. */
function buildLongship(dir = 1) {
  const v = new Vox(), X = (x) => (dir > 0 ? x : 12 - x);
  const put = (x, y, z, c) => v.set(X(x), y, z, c);
  for (let x = 2; x <= 10; x++) for (let z = 0; z < 3; z++) put(x, 0, z, DARK);
  for (let x = 1; x <= 11; x++) for (let z = 0; z < 3; z++) put(x, 1, z, WOOD);
  for (let x = 0; x <= 12; x++) for (let z = 0; z < 3; z++) put(x, 2, z, x % 4 === 0 ? WOOD : PLANK);
  [[12, 3], [13, 4], [13, 5], [13, 6], [14, 7]].forEach(([x, y]) => put(x, y, 1, WOOD)); put(15, 7, 1, GOLD); put(14, 8, 1, GOLD); // the prow and its carved head
  [[0, 3], [-1, 4], [-1, 5]].forEach(([x, y]) => put(x, y, 1, WOOD)); put(-2, 6, 1, GOLD);                                       // the stern curl
  for (let x = 1; x <= 11; x += 2) put(x, 2, 3, [RED, GOLD, BLUE][((x - 1) / 2) % 3]);                                            // shields
  for (let y = 3; y < 13; y++) put(6, y, 1, DARK);
  put(7, 12, 1, RED); put(8, 12, 1, RED); // a pennant
  for (let x = 2; x <= 10; x++) { put(x, 11, 1, DARK); for (let y = 6; y < 11; y++) put(x, y, 1, Math.floor((x - 1) / 2) % 2 ? CREAM : RED); }
  return v;
}

/** A small fir for the far woods, 9 or 7 blocks tall. */
function buildPine(h = 9) {
  const v = new Vox(); v.box(2, 0, 2, 1, 2, 1, DARK);
  const rs = h > 8 ? [2, 1, 2, 1, 1, 0, 0] : [2, 1, 1, 0, 0];
  rs.forEach((r, i) => v.box(2 - r, 2 + i, 2 - r, 2 * r + 1, 1, 2 * r + 1, PINE[i % 3]));
  return v;
}

/** The three trees near the front: a tall fir whose top leans with the wind. */
function buildFir(lean = 1) {
  const v = new Vox();
  v.box(0, 0, 0, 2, 4, 2, (x, y) => (y % 2 ? DARK : '#6b4526'));
  [4, 3, 3, 2, 3, 2, 2, 1, 1, 0, 0].forEach((r, i) => {
    const y = 3 + i, dx = i > 7 ? lean : 0;
    v.box(dx - r, y, -r, 2 + 2 * r, 1, 2 + 2 * r, (x, yy, z) => (noise(x, yy, z) > 0.85 ? PINE[1] : PINE[i % 2 ? 2 : 0]));
  });
  return v;
}

/** A carved rune stone for the scholar's terrace: a red serpent band over rows of runes. */
function buildRuneStone() {
  const v = new Vox(), st = rock('#a8aeb2'), cut = '#5f676d';
  v.box(0, 0, 1, 5, 1, 2, rock(SLATE));
  v.box(1, 1, 1, 4, 6, 2, (x, y, z) => (z === 2 && (y === 6 || ((x === 1 || x === 4) && y === 5)) ? RED : st(x, y, z)));
  v.box(2, 7, 1, 2, 1, 2, st);
  v.set(2, 4, 2, cut).set(3, 3, 2, cut).set(2, 2, 2, cut).set(4, 2, 2, cut).set(1, 3, 2, cut);
  return v;
}

/** The big rune stone by the path: a tall grey slab, a red serpent looping round its edge, runes cut inside. */
function buildBigRuneStone() {
  const v = new Vox(), st = rock('#9aa1a6'), cut = '#4f575d';
  v.box(-1, 0, 0, 10, 1, 3, rock('#6da34c'));
  for (let y = 1; y <= 13; y++) {
    const a = y > 11 ? 2 : y > 9 ? 1 : 0, b = 7 - a; // the slab narrows to a rounded top
    for (let x = a; x <= b; x++) {
      const band = (x === a + 1 || x === b - 1) && y >= 2 && y <= 11 || (y === 2 && x > 0 && x < 7) || (y === 11 && x > 1 && x < 6);
      v.set(x, y, 1, st(x, y, 1)); v.set(x, y, 2, band ? RED : st(x, y, 2));
    }
  }
  [[3, 4], [4, 5], [3, 6], [4, 8], [3, 9], [4, 9], [3, 7]].forEach(([x, y]) => v.set(x, y, 2, cut));
  return v;
}

// ---- small things for the terraces: up to 6 wide, 5 deep, about 11 high ----

const rack = () => { const v = new Vox(); for (const x of [0, 5]) v.box(x, 0, 2, 1, 7, 1, WOOD); for (const y of [6, 4]) v.box(0, y, 2, 6, 1, 1, PLANK); for (let x = 1; x < 5; x++) { v.set(x, 5, 2, x % 2 ? '#cfd8dc' : '#e8a36a'); v.set(x, 3, 2, x % 2 ? '#e8a36a' : '#cfd8dc'); } v.box(1, 0, 3, 2, 1, 2, '#b98a55'); return v; };
const stones = () => { const v = new Vox(); v.box(0, 0, 1, 2, 5, 2, rock()); v.box(3, 0, 2, 2, 3, 2, rock('#8d9499')); v.set(5, 0, 4, SLATE).set(2, 0, 4, '#8a9a78'); return v; };
const turfHut = () => { const v = new Vox(); v.box(0, 0, 0, 6, 3, 4, (x) => (x % 2 ? WOOD : tint(WOOD, 0.88))); v.box(2, 0, 3, 2, 2, 1, '#3a2416'); v.box(0, 3, 0, 6, 1, 5, '#5f9c48'); v.box(1, 4, 1, 4, 1, 3, '#6fae55'); v.box(2, 5, 2, 2, 1, 1, '#5f9c48'); v.set(4, 5, 2, GOLD).set(1, 4, 4, '#f4f0e0'); return v; };
const logs = () => { const v = new Vox(); v.box(0, 0, 0, 4, 3, 3, (x, y, z) => (z === 2 ? ((x + y) % 2 ? '#d9b98a' : '#c9a674') : '#6b4526')); v.box(1, 3, 0, 2, 1, 3, (x, y, z) => (z === 2 ? '#d9b98a' : '#6b4526')); v.box(4, 0, 3, 2, 3, 2, (x, y) => (y === 1 ? SLATE : PLANK)); return v; };
const forge = () => { const v = new Vox(); v.box(0, 0, 0, 4, 2, 3, rock(SLATE)); v.box(0, 2, 0, 4, 2, 1, rock(SLATE)); v.set(1, 2, 1, FIRE[0]).set(2, 2, 1, FIRE[1]).set(2, 3, 1, FIRE[0]).set(1, 2, 2, FIRE[1]); v.set(5, 0, 3, '#4a4d52').set(4, 0, 3, '#4a4d52'); v.box(4, 1, 3, 2, 1, 1, '#3c3f44'); v.set(3, 1, 3, '#3c3f44'); return v; };
const loom = () => { const v = new Vox(); for (const x of [0, 5]) v.box(x, 0, 1, 1, 9, 1, WOOD); v.box(0, 8, 1, 6, 1, 1, PLANK); v.box(1, 4, 1, 4, 4, 1, (x, y) => (y % 2 ? BLUE : CREAM)); for (let x = 1; x < 5; x++) { v.box(x, 1, 1, 1, 3, 1, x % 2 ? CREAM : '#d8cba6'); v.set(x, 0, 1, SLATE); } return v; };
const stall = () => { const v = new Vox(); for (const [x, z] of [[0, 0], [5, 0], [0, 3], [5, 3]]) v.box(x, 0, z, 1, 5, 1, WOOD); v.box(0, 5, 0, 6, 1, 4, (x) => (x % 2 ? BLUE : CREAM)); v.box(0, 2, 1, 6, 1, 2, PLANK); v.set(1, 3, 2, '#e89a2a').set(2, 3, 2, '#f0b440').set(3, 3, 2, '#6b4a2b').set(4, 3, 2, '#b9b2a2'); v.box(1, 0, 4, 2, 1, 1, '#6b4a2b'); return v; };
const cart = () => { const v = new Vox(); v.box(0, 2, 1, 5, 1, 3, PLANK); v.box(1, 0, 4, 2, 2, 1, DARK); v.set(5, 2, 2, WOOD).set(5, 1, 2, WOOD); v.box(0, 3, 1, 2, 3, 2, (x, y) => (y === 4 ? SLATE : '#8a5a34')); v.box(3, 3, 1, 2, 2, 2, '#b98a55'); v.set(3, 5, 1, '#e89a2a').set(4, 5, 2, '#e89a2a'); return v; };
const prow = () => { const v = new Vox(); v.box(0, 0, 1, 5, 1, 3, PLANK); v.box(0, 1, 2, 4, 1, 1, WOOD); v.box(1, 2, 2, 1, 4, 1, WOOD); v.box(2, 5, 2, 1, 4, 1, WOOD); v.set(3, 8, 2, WOOD).set(4, 8, 2, WOOD).set(4, 7, 2, GOLD).set(3, 9, 2, GOLD).set(1, 3, 3, RED).set(2, 6, 3, RED); return v; };
const shields = () => {
  const v = new Vox(); v.box(0, 0, 1, 6, 1, 1, WOOD); v.box(0, 0, 1, 1, 6, 1, WOOD).box(5, 0, 1, 1, 6, 1, WOOD);
  const disc = (x, y, c) => { v.box(x, y, 2, 3, 3, 1, (i, j) => ((i === x || i === x + 2) && (j === y || j === y + 2) ? null : c)); v.set(x + 1, y + 1, 2, GOLD); };
  disc(0, 0, RED); disc(3, 0, BLUE); disc(1, 3, '#3f8f3a'); v.box(4, 3, 2, 1, 5, 1, PLANK); v.box(4, 8, 2, 1, 2, 1, CREAM); return v;
};
const trilithon = () => { const v = new Vox(); v.box(0, 0, 1, 2, 6, 2, rock()).box(4, 0, 1, 2, 6, 2, rock()); v.box(0, 6, 1, 6, 1, 2, tint(GREY, 1.08)); v.set(3, 0, 0, GOLD); return v; };
const highSeat = () => { const v = new Vox(); for (const x of [0, 5]) { v.box(x, 0, 1, 1, 8, 1, DARK); v.set(x, 8, 1, GOLD); } v.box(1, 0, 1, 4, 7, 1, (x, y) => (y === 6 ? GOLD : (x + y) % 2 ? WOOD : PLANK)); v.box(1, 0, 2, 4, 2, 2, WOOD); v.box(1, 2, 2, 4, 1, 2, RED); v.box(0, 3, 2, 1, 1, 2, DARK).box(5, 3, 2, 1, 1, 2, DARK); return v; };
const banner = () => { const v = new Vox(); v.box(0, 0, 1, 3, 1, 3, rock(SLATE)); v.box(1, 1, 2, 1, 10, 1, WOOD); v.set(1, 11, 2, GOLD); v.box(2, 6, 2, 4, 4, 1, (x, y) => (y === 6 ? (x % 2 ? GOLD : null) : x === 5 && y === 8 ? null : RED)); v.set(3, 8, 2, GOLD).set(4, 8, 2, GOLD).set(3, 9, 2, GOLD); return v; };
const pillar = () => { const v = new Vox(); v.box(0, 0, 0, 4, 1, 4, rock(SLATE)); v.box(1, 1, 1, 2, 8, 2, (x, y) => (y === 3 ? RED : y === 5 ? BLUE : y === 7 ? RED : y % 2 ? PLANK : WOOD)); v.box(1, 9, 1, 2, 1, 2, GOLD); v.set(0, 9, 2, GOLD).set(3, 9, 2, GOLD).set(1, 10, 2, GOLD).set(2, 10, 2, GOLD); return v; };
const goldStone = () => { const v = new Vox(); v.box(0, 0, 0, 4, 1, 4, rock(SLATE)); v.box(1, 1, 1, 2, 8, 2, (x, y, z) => (z === 2 && (y === 3 || y === 6) ? GOLD : rock('#b4babd')(x, y, z))); v.set(1, 9, 1, '#b4babd').set(1, 9, 2, '#b4babd'); return v; };
const beacon = () => {
  const v = new Vox(); v.box(0, 0, 0, 3, 1, 3, rock(SLATE)); v.box(0, 1, 0, 2, 8, 2, (x, y, z) => (z === 1 && (y === 4 || y === 6) ? GOLD : rock('#b4babd')(x, y, z))); v.box(0, 9, 0, 2, 1, 2, GOLD);
  v.box(3, 0, 2, 3, 1, 3, (x, y, z) => ((x + z) % 2 ? SLATE : '#6b4526')); v.set(4, 1, 3, FIRE[0]).set(4, 2, 3, FIRE[1]).set(3, 1, 3, FIRE[1]).set(5, 1, 3, FIRE[0]).set(4, 1, 4, FIRE[0]).set(4, 3, 3, FIRE[0]);
  return v;
};

export default {
  id: 'north',
  name: 'Stonehenge and the Vikings',
  ground: ['#7fb65c', '#92c66a', '#6aa34c'],
  haze: '#d6e8d2',
  water: ['#2f7ea6', '#3c8eb6', '#8fcbdc'],
  reeds: ['#3f8a4a', '#7a5a34'],
  stone: ['#7f888e', '#a3abae'],
  cap: ['#a8b0af', '#ccd3cd'],
  bands: ['#4f565c', '#8a5a34', '#c8643c', '#2a8f8a', '#2f7d3a', '#2f7fb8', '#6b3fa0', '#c23b2e', '#e2b33c'],
  hills: ['#7d9fb4', '#86b59a'],
  sky: 'linear-gradient(#7fb9dc 0%, #b4dbea 55%, #e4f1e6 100%)',
  // carvings: spiral, knot, longship, tree, sun wheel
  glyphs: ['11111 00001 11101 10001 11111', '01010 11111 01010 11111 01010', '00100 01100 00100 11111 01110', '00100 01110 11111 00100 00100', '01110 10101 11111 10101 01110'],
  props: [
    [rack, stones],
    [turfHut, logs],
    [forge, loom],
    [stall, cart],
    [prow, shields],
    [buildRuneStone, trilithon],
    [highSeat, banner],
    [pillar, goldStone],
    [beacon, beacon],
  ],
  fires: { 2: [[[2, 3.5, 1.5]], []], 8: [[[4.5, 3, 3.5]], [[4.5, 3, 3.5]]] },
  tree: buildFir,
  far(g) {
    const W = g.W;
    // left: Stonehenge on its hill, a rune stone by the path, firs behind
    g.put(buildHenge(), Math.round(W * 0.03), -116, 2);
    g.put(buildBigRuneStone(), 2, g.behind + 6);
    // right: the longship on the grass, the longhouse and a hut up the hill
    g.put(buildLongship(1), W - 33, -80, 2);
    g.put(buildLonghouse(), W - 54, -150, 2);
    g.put(buildHut(BLUE), W - 50, -122, 2);
    // fir woods along the horizon and at the edges
    const firs = [[0.25, -150, 2], [0.3, -160, 2], [0.34, -156, 1], [0.38, -166, 2], [0.62, -166, 2], [0.68, -162, 1], [0.97, -100, 2], [0.93, -60, 1], [0.005, -76, 2], [0.07, -84, 1], [0.0, -160, 1]];
    for (const [fx, z, t] of firs) g.put(buildPine(t > 1 ? 9 : 7), Math.round(W * fx), z, t);
  },
};
