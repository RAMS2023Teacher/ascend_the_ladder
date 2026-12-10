// India: red sandstone steps on a green plain, a white marble tomb with an onion dome (the Taj Mahal,
// which is not ancient but is what the teacher asked for), a great stupa and a fort wall far behind.
import { Vox, noise } from '../voxel.js';

const MARBLE = '#f6f1e7', MARBLE2 = '#ddd5c6', NICHE = '#8fa3b5', DOOR = '#566b80';
const SAND = '#b9583b', SAND2 = '#96442c', BUFF = '#d6c09a', BUFF2 = '#b89f7c';
const GOLD = '#e2b33c', BRASS = '#c9962e', WOOD = '#7a4a22', WOOD2 = '#9c6a3a', BURLAP = '#c9a56a';
const SAFFRON = '#ee8a2a', TURMERIC = '#f2c531', CHILLI = '#c23b2e', GREEN = '#2e8b4a', LEAF = '#3f9a4a';
const PEACOCK = '#1f5fae', TEAL = '#1f9c8f', PINK = '#e0559a', CREAM = '#efe3c2', CLAY = '#c8643c', GREY = '#8d8a90';
const FSAND = '#a64426', FSAND2 = '#82331d', FTRIM = '#d48e5c'; // far sandstone: stronger, because distance fades it
const WATER = '#3f97c2', FIRE = ['#f08a24', '#ffd23f'];

/** A flat disc of blocks at height y, centred on (cx, cz), which may be halves. */
function disc(v, cx, y, cz, r, c) {
  for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
    if ((x + 0.5 - cx) ** 2 + (z + 0.5 - cz) ** 2 <= r * r) v.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c);
  }
}
/** A dome from stacked discs: radii[i] is the radius at height y + i. */
function dome(v, cx, y, cz, radii, c) { radii.forEach((r, i) => disc(v, cx, y + i, cz, r, c)); return v; }
/** The view is from the front and above, so blocks with one on top and one in front are never seen: drop them. */
function seen(v) {
  const out = new Vox();
  for (const [x, y, z, c] of v.m.values()) if (!v.has(x, y + 1, z) || !v.has(x, y, z + 1)) out.set(x, y, z, c);
  return out;
}

// ---- far landmarks (z = 0 is the back of each model; the biggest z is its front) ----

function minaret(v, x, z) {
  v.box(x, 2, z, 2, 11, 2, (i, y) => (y === 5 || y === 9 ? '#c9bfab' : MARBLE));
  v.box(x, 13, z, 2, 1, 2, NICHE); v.box(x, 14, z, 2, 1, 2, MARBLE); v.set(x, 15, z + 1, GOLD);
}
function chhatri(v, x, y, z) { // a little domed kiosk, 3 by 3
  v.box(x, y, z, 3, 1, 3, (i, j, k) => (i === x + 1 || k === z + 1 ? NICHE : MARBLE2));
  v.box(x, y + 1, z, 3, 1, 3, MARBLE);
  v.box(x, y + 2, z + 1, 3, 1, 1, MARBLE).box(x + 1, y + 2, z, 1, 1, 3, MARBLE);
  v.set(x + 1, y + 3, z + 1, GOLD);
}
function buildTaj() {
  const v = new Vox(), cx = 12.5, cz = 6.5;
  // the plinth, with a row of shallow arches along its front
  v.box(0, 0, 0, 25, 2, 14, (x, y, z) => (y === 0 && z === 13 && x % 3 === 0 ? '#b9c2c8' : y === 1 ? MARBLE : MARBLE2));
  // the tomb: a block with two rows of arched bays, and the tall portal in the middle
  v.box(5, 2, 2, 15, 7, 9, (x, y) => (y === 8 ? '#cfc4ad' : '#e7dfd0'));
  for (const x of [6, 17]) for (const y of [2, 5]) { v.box(x, y, 10, 2, 2, 1, NICHE); v.box(x, y + 2, 10, 2, 1, 1, '#b4c2cd'); }
  v.box(9, 2, 10, 7, 9, 2, (x, y) => (x === 9 || x === 15 || y === 10 ? '#cfc4ad' : '#efe8da'));
  v.box(11, 2, 11, 3, 6, 1, (x, y) => (y < 5 && x === 12 ? DOOR : NICHE)); v.set(12, 8, 11, NICHE);
  for (const [x, z] of [[5, 8], [17, 8], [5, 2], [17, 2]]) chhatri(v, x, 9, z);
  // drum, onion dome, finial
  const round = (x) => (x - cx > 4 ? '#b5b3b0' : x - cx > 2 ? '#d0cbc2' : x - cx < -2.5 ? '#ffffff' : MARBLE); // lit from the left
  dome(v, cx, 9, cz, [3.9, 3.9, 3.9, 3.9], (x, y) => (y === 12 ? '#a9a59c' : x - cx > 1 ? '#b5b0a6' : '#cdc7bb'));
  // the layers under the bulge face down, so they are in shade; then the sides stay steep and close quickly
  dome(v, cx, 13, cz, [4.8, 5.8, 6.1, 6.2, 6.2, 6.1, 5.8, 5.2, 4.2, 2.7, 1.2], (x, y) => (y === 13 ? '#a9a8a6' : y === 14 ? '#c4c1bc' : round(x)));
  v.box(12, 24, 6, 1, 2, 1, GOLD);
  for (const [x, z] of [[0, 12], [23, 12], [0, 0], [23, 0]]) minaret(v, x, z);
  return seen(v);
}

/** A tall fluted tower of red sandstone with balconies, like the Qutub Minar. Full size: about 9 wide and 31 tall. */
function buildMinar() {
  const v = new Vox(), c = 4.5;
  let y = 0;
  [[9, 3.7], [7, 3.2], [5, 2.7], [4, 2.2], [3, 1.7]].forEach(([h, r], i) => {
    for (let j = 0; j < h; j++, y++) disc(v, c, y, c, r, (x) => (i > 2 && j % 2 ? MARBLE2 : j === h - 2 ? FTRIM : x % 2 ? FSAND : FSAND2));
    disc(v, c, y++, c, r + 0.8, i > 2 ? MARBLE : BUFF);
  });
  v.box(4, y, 4, 1, 1, 1, GOLD);
  v.box(4, 0, 8, 1, 3, 1, '#4a2a22');
  return seen(v);
}

/** The garden in front of the tomb: lawns, a long pool and two rows of cypress trees. Lies in the ground (y = -1). */
function buildGarden(w, d) {
  const v = new Vox(), mid = Math.floor(w / 2);
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) {
    const off = Math.abs(x - mid);
    v.set(x, -1, z, off < 3 ? (noise(x, 2, z) > 0.8 ? '#8ccbe0' : '#4fa3c8') : off === 3 ? MARBLE : off === 9 || z === 0 || z === d - 1 ? '#e8d9b4' : noise(x >> 1, 4, z >> 1) > 0.5 ? '#6fae5a' : '#63a350');
  }
  for (let z = 2; z < d - 2; z += 6) for (const x of [mid - 6, mid + 5]) { v.box(x, 0, z, 2, 6, 2, (i, y) => (y % 2 ? '#2f7d3a' : '#276b33')); v.set(x, 6, z, '#2f7d3a'); }
  return v;
}

function buildStupa() {
  const v = new Vox(), c = 12, shade = (x, lo, mid, hi) => (x - c > 4 ? lo : x - c < -5 ? hi : mid);
  // the railing, the round terrace, the dome
  for (let x = 0; x < 24; x++) for (let z = 0; z < 24; z++) {
    const dd = Math.hypot(x + 0.5 - c, z + 0.5 - c);
    if (dd > 10.6 && dd <= 11.7) v.box(x, 0, z, 1, 3, 1, (i, y) => (y === 2 ? '#c9ad80' : (x + z) % 2 ? '#a88a5e' : '#8f7450'));
  }
  dome(v, c, 0, c, [10, 10], (x, y) => (y ? '#c4a06a' : '#a88350'));
  dome(v, c, 2, c, [8.6, 8.5, 8.3, 8, 7.5, 6.9, 6, 4.8, 3.1], (x, y) => (y === 2 ? '#a88a5e' : shade(x, '#a88350', '#c9a56c', '#e2c891')));
  // the square railing on top and the mast with its stone parasols
  v.box(10, 11, 10, 4, 1, 4, '#a88a5e'); v.box(11, 11, 11, 2, 5, 2, '#8f7450');
  disc(v, c, 13, c, 2.3, '#cdb388'); disc(v, c, 15, c, 1.6, '#cdb388'); v.box(11, 16, 11, 2, 1, 2, GOLD);
  // the gateway in front: two posts and three beams
  for (const x of [9, 14]) v.box(x, 0, 23, 1, 10, 1, '#a9713f');
  for (const y of [5, 7, 9]) { v.box(7, y, 23, 10, 1, 1, '#b98455'); v.set(7, y, 23, '#8f6238').set(16, y, 23, '#8f6238'); }
  return seen(v);
}

function buildFort(len) {
  const v = new Vox();
  v.box(0, 0, 0, len, 6, 2, (x, y) => (y === 4 ? FTRIM : (x + (y >> 1) * 2) % 5 === 0 ? FSAND2 : FSAND));
  for (let x = 0; x < len; x += 2) v.box(x, 6, 0, 1, 1, 2, FSAND);
  const tower = (x, h) => {
    v.box(x, 0, 0, 4, h, 3, (i, y) => (y === h - 2 ? FTRIM : y % 3 === 2 ? FSAND2 : FSAND));
    v.box(x, h, 0, 4, 1, 3, (i) => ((i - x) % 3 === 0 ? MARBLE2 : NICHE));
    v.box(x, h + 1, 0, 4, 1, 3, MARBLE); v.box(x + 1, h + 2, 1, 2, 1, 1, MARBLE);
  };
  for (let x = 0; x <= len - 4; x += Math.max(8, Math.round((len - 4) / 3))) tower(x, 9);
  // the gate: a taller block with a pointed archway
  const g = Math.floor(len / 2) - 4;
  v.box(g, 0, 0, 8, 10, 3, (x, y) => (y === 9 ? FTRIM : FSAND));
  v.box(g + 2, 0, 2, 4, 5, 1, '#4a2a22'); v.box(g + 3, 5, 2, 2, 1, 1, '#4a2a22');
  for (const x of [g, g + 6]) { v.box(x, 10, 0, 2, 1, 2, NICHE); v.box(x, 11, 0, 2, 1, 2, MARBLE); }
  return seen(v);
}

/** An elephant seen from the side, facing left, with a festival blanket. About 11 long and 9 tall. */
function buildElephant(blanket = CHILLI) {
  const v = new Vox(), dark = '#77747b';
  v.box(3, 3, 0, 7, 4, 4, GREY); v.box(4, 7, 0, 5, 1, 4, GREY);
  for (const x of [3, 8]) v.box(x, 0, 0, 2, 3, 4, (i, y) => (y === 0 ? '#e9e2d2' : dark));
  v.box(0, 4, 0, 3, 4, 4, GREY); v.box(1, 8, 0, 2, 1, 4, GREY);
  v.box(0, 0, 1, 1, 4, 2, GREY); v.set(1, 0, 1, GREY).set(1, 0, 2, GREY);
  v.box(1, 3, 3, 2, 1, 1, '#fffaf0'); v.set(1, 6, 3, '#2b2018');
  v.box(2, 4, 4, 2, 3, 1, dark); // ear
  v.box(5, 4, 0, 3, 3, 5, (x, y) => (y === 4 ? GOLD : blanket)); v.box(5, 7, 0, 3, 1, 4, blanket); v.box(5, 8, 1, 3, 1, 2, GOLD);
  v.set(10, 5, 1, dark).set(10, 4, 1, dark);
  return v;
}

/** A mango tree: a short trunk and a round crown with fruit. The three near the front sway. */
function buildMango(lean = 1) {
  const v = new Vox();
  for (let y = 0; y < 7; y++) v.box(Math.round((y / 6) * lean), y, 0, 2, 1, 2, y % 3 ? '#7a5230' : '#684424');
  const cx = lean + 1, cy = 9.5, cz = 1;
  for (let x = cx - 6; x <= cx + 6; x++) for (let y = 6; y <= 13; y++) for (let z = -3; z <= 4; z++) {
    const dd = ((x + 0.5 - cx) / 5.4) ** 2 + ((y + 0.5 - cy) / 3.7) ** 2 + ((z + 0.5 - cz) / 3.4) ** 2;
    if (dd > 1) continue;
    const n = noise(x, y, z);
    v.set(x, y, z, n > 0.93 && y < 10 ? '#f5a623' : n > 0.6 ? '#2f7d3a' : n < 0.2 ? '#4fae55' : LEAF);
  }
  return seen(v);
}

// ---- the small things on each rank's terrace: at most 6 wide, 5 deep, 11 tall ----

const sacks = () => { const v = new Vox(); v.box(0, 0, 0, 2, 2, 2, BURLAP).box(0, 2, 0, 2, 1, 2, CHILLI); v.box(2, 0, 1, 2, 3, 2, '#bb9558').box(2, 3, 1, 2, 1, 2, TURMERIC); v.box(4, 0, 0, 2, 2, 2, BURLAP).box(4, 2, 0, 2, 1, 2, '#7a9a3a'); v.box(1, 0, 3, 2, 1, 2, '#bb9558').box(1, 1, 3, 2, 1, 2, '#8a5a34'); return v; };
const baskets = () => { const v = new Vox(), weave = (x, y) => (y % 2 ? '#b9853a' : '#a3722f'); v.box(0, 0, 0, 3, 2, 3, weave).box(0, 2, 0, 3, 1, 3, (x, y, z) => ((x + z) % 2 ? SAFFRON : TURMERIC)); v.box(3, 0, 2, 3, 2, 3, weave).box(3, 2, 2, 3, 1, 3, (x, y, z) => ((x + z) % 3 ? '#f5a623' : '#7fb542')); v.box(4, 0, 0, 2, 3, 1, CLAY).box(4, 3, 0, 2, 1, 1, '#8a3f22'); return v; };
const hut = () => { const v = new Vox(), mud = '#cfa070', thatch = (x, y) => (y % 2 ? '#d9bd6a' : '#c4a552'); v.box(0, 0, 0, 6, 3, 4, mud); v.box(2, 0, 3, 2, 2, 1, '#4a2f1a'); v.set(0, 1, 3, '#f6ecd4').set(5, 1, 3, '#f6ecd4').set(0, 2, 3, CHILLI).set(5, 2, 3, CHILLI); v.box(0, 3, 0, 6, 1, 5, thatch).box(1, 4, 0, 4, 1, 4, thatch).box(2, 5, 1, 2, 1, 2, thatch); return v; };
const well = () => { const v = new Vox(); v.box(0, 0, 0, 4, 2, 4, (x, y) => ((x + y) % 2 ? '#a3a9af' : '#8f959b')); v.box(1, 1, 1, 2, 1, 2, WATER); for (const x of [0, 3]) v.box(x, 2, 1, 1, 4, 1, WOOD); v.box(0, 6, 1, 4, 1, 1, WOOD); v.box(2, 4, 1, 1, 2, 1, CREAM); v.set(2, 3, 1, WOOD2); v.box(4, 0, 3, 2, 2, 2, CLAY).box(4, 2, 3, 2, 1, 1, '#8a3f22'); return v; };
const wheel = () => { const v = new Vox(); v.box(1, 0, 1, 2, 1, 2, WOOD); v.box(0, 1, 0, 4, 1, 4, (x, y, z) => ((x + z) % 2 ? '#a3a9af' : '#959ba1')); v.box(1, 2, 1, 2, 2, 2, CLAY).box(1, 4, 1, 2, 1, 2, '#a04a28'); v.box(4, 0, 2, 2, 3, 2, '#d98a4a').box(4, 3, 2, 2, 1, 2, '#8a3f22'); v.box(5, 0, 0, 1, 2, 1, CLAY); v.set(4, 0, 4, '#d98a4a'); return v; };
const cloth = () => { const v = new Vox(); for (const x of [0, 5]) v.box(x, 0, 1, 1, 8, 1, WOOD); v.box(1, 7, 1, 4, 1, 1, CREAM); v.box(1, 3, 1, 2, 4, 1, (x, y) => (y === 3 ? GOLD : SAFFRON)); v.box(3, 2, 1, 1, 5, 1, (x, y) => (y === 2 ? GOLD : PEACOCK)); v.box(4, 4, 1, 1, 3, 1, (x, y) => (y === 4 ? GOLD : PINK)); v.box(1, 0, 3, 1, 1, 1, '#6b4a2b').set(1, 1, 3, PEACOCK); v.box(3, 0, 3, 2, 1, 2, '#6b4a2b').box(3, 1, 3, 2, 1, 2, SAFFRON); return v; };
const stall = () => { const v = new Vox(); for (const [x, z] of [[0, 0], [5, 0], [0, 3], [5, 3]]) v.box(x, 0, z, 1, 5, 1, WOOD); v.box(0, 5, 0, 6, 1, 4, (x) => (x % 2 ? SAFFRON : '#f6ecd4')); v.box(0, 5, 4, 6, 1, 1, (x) => (x % 2 ? PINK : SAFFRON)); v.box(0, 2, 1, 6, 1, 3, WOOD2); [CHILLI, TURMERIC, '#7a9a3a', '#8a5a34'].forEach((c, i) => { v.set(1 + i, 3, 2, c).set(1 + i, 3, 3, c); if (i % 2 === 0) v.set(1 + i, 4, 2, c); }); return v; };
const cart = () => { const v = new Vox(); for (const z of [0, 4]) { v.box(1, 0, z, 3, 3, 1, (x, y) => (x === 2 && y === 1 ? GOLD : (x + y) % 2 ? '#5a3a20' : WOOD)); } v.box(0, 2, 1, 6, 1, 3, WOOD2); v.box(0, 3, 1, 4, 2, 3, (x, y) => (x < 2 ? BURLAP : y === 3 ? PEACOCK : SAFFRON)); v.set(0, 5, 2, TURMERIC).set(1, 5, 2, TURMERIC); v.box(5, 0, 2, 1, 2, 1, WOOD); return v; };
const smallElephant = () => { const v = new Vox(), dark = '#77747b'; v.box(2, 2, 0, 4, 3, 3, GREY); for (const x of [2, 5]) v.box(x, 0, 0, 1, 2, 3, dark); v.box(0, 3, 0, 2, 3, 3, GREY); v.box(0, 0, 1, 1, 3, 1, GREY); v.set(1, 2, 2, '#fffaf0').set(1, 4, 2, '#2b2018'); v.box(2, 3, 3, 1, 2, 1, dark); v.box(3, 3, 0, 2, 2, 4, (x, y) => (y === 3 ? GOLD : CHILLI)); v.box(3, 5, 0, 2, 1, 3, CHILLI); v.box(3, 6, 0, 2, 2, 3, (x, y) => (y === 7 ? GOLD : SAFFRON)); return v; };
const tent = () => { const v = new Vox(); for (let y = 0; y < 3; y++) v.box(y, y, 0, 6 - 2 * y, y === 2 ? 2 : 1, 4, (x) => (x % 2 ? SAFFRON : '#f6ecd4')); v.box(2, 0, 3, 2, 2, 1, '#4a2f1a'); v.box(2, 4, 1, 1, 3, 1, WOOD); v.box(3, 5, 1, 2, 2, 1, (x, y) => (y === 5 ? GREEN : PEACOCK)); return v; };
const desk = () => { const v = new Vox(); for (const x of [0, 3]) v.box(x, 0, 1, 1, 2, 3, WOOD); v.box(0, 2, 1, 4, 1, 3, WOOD2); v.box(0, 3, 2, 3, 1, 1, (x) => (x === 1 ? CHILLI : CREAM)); v.box(1, 3, 3, 2, 1, 1, '#e3d6b0'); v.set(3, 3, 1, '#2b2018').set(3, 4, 1, '#f6ecd4'); v.box(0, 0, 4, 3, 1, 1, CHILLI); v.box(5, 0, 2, 1, 4, 1, BRASS); v.box(4, 0, 2, 2, 1, 1, BRASS).set(5, 0, 3, BRASS); v.set(5, 4, 2, GOLD).set(5, 5, 2, FIRE[0]).set(5, 6, 2, FIRE[1]); return v; };
const sundial = () => { const v = new Vox(); for (let x = 0; x < 6; x++) { const top = 1 + Math.round(x * 1.5); v.box(x, 0, 1, 1, top, 2, '#d98a5a'); v.box(x, top, 1, 1, 1, 2, '#f6ecd4'); } [3, 2, 1, 1, 2, 3].forEach((top, x) => { for (const z of [0, 3]) { v.box(x, 0, z, 1, top - 1, 1, '#e8dcc0'); v.set(x, top - 1, z, x % 2 ? '#f6ecd4' : '#b9583b'); } }); return v; };
const peacock = () => { const v = new Vox(); for (let x = 0; x < 6; x++) for (let y = 1; y <= 8; y++) { const dd = Math.hypot(x + 0.5 - 3, y - 2); if (dd > 6.4 || dd < 1.2) continue; v.set(x, y, 0, dd > 4.4 && (x + y) % 2 === 0 ? (x % 2 ? GOLD : PEACOCK) : (x + y) % 2 ? GREEN : '#3fa35c'); } v.box(2, 2, 1, 2, 2, 2, PEACOCK); v.box(3, 4, 2, 1, 2, 1, '#2a72c8'); v.set(3, 6, 2, '#2a72c8').set(3, 7, 2, TEAL).set(4, 6, 2, GOLD); v.set(2, 0, 1, BRASS).set(2, 1, 1, BRASS).set(3, 0, 2, BRASS).set(3, 1, 2, BRASS); return v; };
const pool = () => { const v = new Vox(); v.box(0, 0, 0, 6, 2, 5, (x, y) => (y ? MARBLE : MARBLE2)); v.box(1, 1, 1, 4, 1, 3, (x, y, z) => ((x + z) % 4 === 0 ? '#7cc4dc' : WATER)); v.set(1, 1, 1, LEAF).set(4, 1, 3, LEAF).set(3, 1, 1, LEAF); v.set(2, 2, 2, '#f29ac0').set(1, 2, 1, '#f7c5dc').set(4, 2, 3, '#f29ac0'); return v; };
const pillar = () => { const v = new Vox(), stone = '#c9a877'; v.box(0, 0, 0, 4, 1, 4, '#8f7450'); v.box(1, 1, 1, 2, 6, 2, (x, y) => (y % 3 === 0 ? '#b08f5e' : stone)); v.box(0, 7, 0, 4, 1, 4, (x, y, z) => ((x + z) % 2 ? '#b08f5e' : '#8f7450')); v.box(0, 8, 1, 4, 2, 2, stone); v.box(1, 8, 0, 2, 2, 4, stone); v.box(1, 10, 1, 2, 1, 2, '#dcc08c'); v.set(1, 9, 3, '#6f5838').set(2, 9, 3, '#6f5838'); v.box(4, 0, 2, 2, 1, 2, (x, y, z) => ((x + z) % 2 ? SAFFRON : TURMERIC)); return v; };
const pavilion = () => { const v = new Vox(); v.box(0, 0, 0, 6, 1, 5, MARBLE); for (const [x, z] of [[0, 0], [5, 0], [0, 4], [5, 4]]) v.box(x, 1, z, 1, 5, 1, MARBLE2); v.box(0, 6, 0, 6, 1, 5, (x, y, z) => (z === 4 ? SAFFRON : MARBLE)); v.box(1, 7, 1, 4, 2, 3, (x, y) => (y === 7 ? '#f0c64e' : GOLD)); v.box(2, 9, 2, 2, 1, 1, GOLD); v.box(2, 10, 2, 2, 1, 1, '#f6e08a'); v.box(2, 1, 2, 2, 2, 1, BRASS); v.set(2, 3, 2, FIRE[0]).set(3, 3, 2, FIRE[1]).set(3, 4, 2, FIRE[0]); return v; };

export default {
  id: 'india',
  name: 'India',
  ground: ['#bcc57c', '#cbd18c', '#a7b46b'], // a green plain after the rains
  haze: '#eef0da',
  water: ['#2f86a8', '#3d98b6', '#86cbd6'],
  reeds: ['#3f8f4a', '#e0559a'],             // lotus stalks with pink buds
  stone: ['#b9583b', '#d07f58'],             // red sandstone, paler towards the top
  cap: ['#e8cfa6', '#fbf3e2'],               // buff stone below, white marble above
  bands: ['#6f6a70', '#ee8a2a', '#3a3f8f', '#1f9c8f', '#2e8b4a', '#1f5fae', '#6b3fa0', '#e0559a', '#f2c531'],
  hills: ['#6fa3b8', '#8dbb8f'],
  sky: 'linear-gradient(#2f8fc8 0%, #63b5da 55%, #bfe3df 100%)',
  // carvings for the walls, 5 by 5: lotus, wheel, elephant, peacock feather, arch
  glyphs: ['00100 10101 11111 01110 00100', '01110 10101 11111 10101 01110', '01111 11111 10111 10101 00101', '01110 11011 01110 00100 00100', '00100 01110 11011 10001 10001'],
  props: [
    [sacks, baskets],                  // At the Gates
    [hut, well],                       // Villager
    [wheel, cloth],                    // Apprentice: a potter's wheel, dyed cloth on a line
    [stall, cart],                     // Merchant: a spice stall, a loaded cart
    [smallElephant, tent],             // Explorer
    [desk, sundial],                   // Scholar: palm-leaf books by lamplight, a stone sundial
    [peacock, pool],                   // Royal Advisor: a peacock, a lotus pool
    [pillar, pillar],                  // Master Historian: a pillar with a lion capital
    [pavilion, pavilion],              // Legend: a marble pavilion with a gold dome and a lamp
  ],
  fires: { 5: [[[5.5, 5.5, 2.5]], []], 8: [[[3, 3.5, 2.5]], [[3, 3.5, 2.5]]] },
  tree: buildMango,
  far(g) {
    // the tomb stands to the right, where its dome rises between the ladder and the edge; the tower to the left
    const tx = Math.round(g.W * 0.735) - 25;
    g.put(buildGarden(58, 34), tx - 4, -98);
    g.put(buildTaj(), tx, -124, 2);
    g.put(buildFort(34), g.W - 44, -168, 2);
    g.put(buildMinar(), Math.round(g.W * 0.235) - 4, -140);
    g.put(buildStupa(), Math.round(g.W * 0.1) - 24, -133, 2);
    g.put(buildElephant(), g.W - 24, g.behind - 6, 2);
    g.put(buildElephant(SAFFRON), 3, g.behind - 2);
    g.put(buildMango(1), -3, g.behind - 22); g.put(buildMango(-1), g.W - 7, g.behind - 30);
  },
};
