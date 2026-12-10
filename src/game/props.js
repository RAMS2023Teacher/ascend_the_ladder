// Scenery for the ladder: each rank's terrace has things that suit it. Every model stands on
// y = 0 with its left-front corner at (0, 0, 0) and is at most 6 blocks wide.
import { Vox } from './voxel.js';

const WOOD = '#7a4a22', GOLD = '#e2b33c', STONE = '#a3a9af', CREAM = '#efe3c2', RED = '#c23b2e', FIRE = ['#f08a24', '#ffd23f'];

const hut = () => { const v = new Vox(); v.box(0, 0, 0, 6, 4, 4, '#b98a55'); v.box(2, 0, 3, 2, 3, 1, '#4a2f1a'); v.box(0, 4, 0, 6, 1, 4, '#d9bd6a'); v.box(1, 5, 1, 4, 1, 2, '#c9aa58'); v.set(5, 2, 3, '#4a2f1a'); return v; };
const pots = () => { const v = new Vox(); v.box(0, 0, 1, 2, 2, 2, '#c8643c'); v.box(0, 2, 1, 2, 1, 2, '#8a3f22'); v.box(3, 0, 0, 2, 3, 2, '#d98a4a'); v.box(3, 3, 0, 2, 1, 2, '#8a3f22'); v.box(4, 0, 3, 2, 2, 2, '#b9853a'); v.set(1, 0, 4, '#e0a526').set(2, 0, 4, '#e0a526'); return v; };
const forge = () => { const v = new Vox(); v.box(0, 0, 0, 4, 3, 3, '#7d8187'); v.box(1, 0, 2, 2, 2, 1, FIRE[0]); v.set(1, 0, 2, FIRE[1]).set(2, 1, 2, FIRE[1]); v.box(1, 3, 0, 2, 3, 2, '#5d6168'); v.box(4, 1, 2, 2, 1, 1, '#4a4d52'); v.set(5, 0, 2, '#4a4d52'); return v; };
const works = () => { const v = new Vox(); v.box(0, 0, 0, 5, 1, 3, '#cfa567'); v.box(1, 1, 0, 3, 1, 3, '#dcc07e'); v.box(5, 0, 1, 1, 7, 1, WOOD); v.box(2, 6, 1, 3, 1, 1, WOOD); v.box(2, 4, 1, 1, 2, 1, '#cdbb86'); v.box(1, 3, 0, 3, 1, 3, '#e6c88a'); return v; };
const stall = () => { const v = new Vox(); for (const [x, z] of [[0, 0], [5, 0], [0, 3], [5, 3]]) v.box(x, 0, z, 1, 5, 1, WOOD); v.box(0, 5, 0, 6, 1, 4, (x) => (x % 2 ? RED : '#ffffff')); v.box(0, 2, 1, 6, 1, 2, '#9c6a3a'); v.set(1, 3, 2, GOLD).set(2, 3, 2, '#2a8f8a').set(3, 3, 2, '#e0803a').set(4, 3, 2, '#6b3fa0'); return v; };
const camel = () => { const v = new Vox(), c = '#c79a5a'; v.box(0, 3, 0, 4, 2, 2, c); v.box(1, 5, 0, 2, 1, 2, c); for (const x of [0, 3]) v.box(x, 0, 0, 1, 3, 2, '#a97f44'); v.box(4, 4, 0, 1, 3, 2, c); v.box(4, 7, 0, 2, 1, 2, c); v.set(5, 7, 1, '#2b2018'); v.box(1, 4, 0, 2, 1, 2, RED); return v; };
const tent = () => { const v = new Vox(); for (let y = 0; y < 3; y++) v.box(y, y, 0, 6 - 2 * y, y === 2 ? 2 : 1, 4, y % 2 ? '#cdbb86' : '#b9a56e'); v.box(2, 0, 3, 2, 2, 1, '#4a2f1a'); v.box(2, 4, 1, 1, 2, 1, WOOD); v.box(3, 5, 1, 2, 1, 1, '#3f8f3a'); return v; };
const crates = () => { const v = new Vox(); v.box(0, 0, 0, 3, 3, 3, (x, y) => (x === 1 && y === 1 ? '#b9853a' : '#9c6a3a')); v.box(3, 0, 1, 2, 2, 2, '#8a5a34'); v.box(5, 0, 0, 1, 7, 1, WOOD); v.box(3, 5, 0, 2, 2, 1, '#2f7fb8'); v.box(0, 3, 0, 2, 1, 2, CREAM); return v; };
const shelf = () => { const v = new Vox(); v.box(0, 0, 0, 5, 7, 2, '#6b4a2b'); for (const y of [1, 3, 5]) for (let x = 1; x < 4; x++) v.set(x, y, 1, [CREAM, RED, '#2f7fb8', CREAM, '#3f8f3a'][(x + y) % 5]); v.box(0, 7, 0, 5, 1, 2, '#5a3a20'); return v; };
const obelisk = (c = '#d8c9a3', tip = GOLD) => { const v = new Vox(); v.box(0, 0, 0, 4, 1, 4, c); v.box(1, 1, 1, 2, 9, 2, (x, y) => (y % 3 === 0 ? '#b8a57a' : c)); v.box(1, 10, 1, 2, 1, 2, tip); return v; };
const column = (flag) => { const v = new Vox(); v.box(0, 0, 0, 3, 1, 3, CREAM); v.box(0, 1, 0, 2, 6, 2, (x, y) => (y % 2 ? '#e3d6b0' : CREAM)).box(0, 7, 0, 3, 1, 3, CREAM); v.box(5, 0, 1, 1, 9, 1, WOOD); v.box(3, 5, 1, 2, 4, 1, (x, y) => (y === 5 ? GOLD : flag)); return v; };
const statue = () => { const v = new Vox(); v.box(0, 0, 0, 5, 2, 4, '#8f959b'); v.box(1, 2, 0, 3, 3, 2, STONE); v.box(1, 2, 2, 3, 1, 2, STONE); v.box(1, 5, 0, 3, 2, 2, STONE); v.box(1, 7, 0, 3, 1, 2, GOLD); v.set(1, 6, 1, '#5d6168').set(3, 6, 1, '#5d6168'); return v; };
const brazier = () => { const v = new Vox(); v.box(1, 0, 1, 1, 3, 1, '#4a4d52'); v.box(0, 3, 0, 3, 1, 3, '#b9853a'); v.set(1, 4, 1, FIRE[0]).set(1, 5, 1, FIRE[1]).set(0, 4, 1, FIRE[1]).set(2, 4, 1, FIRE[0]); return v; };
const goldGate = () => { const v = obelisk('#f0dca0', GOLD); v.add(brazier(), 3, 0, 3); return v; };

export const buildCamel = camel;

export function buildSphinx() {
  const v = new Vox(), c = '#b9925a';
  v.box(0, 0, 0, 7, 3, 4, c); v.box(7, 0, 0, 2, 1, 1, c).box(7, 0, 3, 2, 1, 1, c);
  v.box(5, 3, 0, 3, 4, 4, c);
  for (let y = 3; y < 7; y++) { v.box(4, y, 0, 1, 1, 4, y % 2 ? '#2456a6' : GOLD); v.box(5, y, -1, 3, 1, 1, y % 2 ? '#2456a6' : GOLD); v.box(5, y, 4, 3, 1, 1, y % 2 ? '#2456a6' : GOLD); }
  v.box(5, 7, 0, 3, 1, 4, GOLD); v.set(7, 5, 3, '#2b2018');
  return v;
}

export function buildBoat() {
  const v = new Vox();
  v.box(1, 0, 0, 10, 1, 3, '#8a5a34'); v.box(0, 1, 0, 12, 1, 3, '#9c6a3a'); v.set(0, 2, 1, '#9c6a3a').set(11, 2, 1, '#9c6a3a');
  v.box(6, 2, 1, 1, 8, 1, WOOD);
  for (let y = 3; y < 10; y++) v.box(7, y, 1, Math.max(1, 5 - Math.abs(y - 5)), 1, 1, y % 2 ? CREAM : '#e3d6b0');
  v.box(2, 2, 1, 2, 1, 1, '#c8643c');
  return v;
}

export function buildBird() { const v = new Vox(), c = '#3a2f3a'; v.box(2, 0, 0, 2, 1, 1, c); v.set(1, 1, 0, c).set(0, 2, 0, c).set(4, 1, 0, c).set(5, 2, 0, c); return v; }

/** For rank k: [left prop, right prop]. `fire` marks where a flame is, for a flickering glow. */
export const PROPS = [
  [null, pots],
  [hut, pots],
  [forge, works],
  [stall, camel],
  [tent, crates],
  [shelf, () => obelisk()],
  [() => column('#6b3fa0'), () => column('#6b3fa0')],
  [statue, statue],
  [goldGate, goldGate],
];
export const FIRES = { 2: [[[1.5, 1.5, 3]], []], 8: [[[4.5, 5, 4.5]], [[4.5, 5, 4.5]]] };

// The colour of the painted band under each terrace's edge, bottom rung to top.
export const BANDS = ['#7d8187', '#b9853a', '#c8643c', '#2a8f8a', '#3f8f3a', '#2f7fb8', '#6b3fa0', '#c23b2e', '#e2b33c'];
