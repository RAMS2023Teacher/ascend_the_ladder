// Egypt: the land of the paper poster. Every land is one file like this one; see index.js.
import { buildPalm, buildPyramid, tint } from '../models.js';
import { PROPS, FIRES, BANDS } from '../props.js';
import { Vox, noise } from '../voxel.js';

/** The Great Sphinx, lying down and facing the viewer: paws forward, striped headcloth. 16 wide, 17 high, 26 deep. */
function buildGreatSphinx() {
  const v = new Vox(), SAND = '#c9a164', BLUE = '#2456a6', GOLD = '#e8b93a';
  const stone = (f) => (x, y, z) => tint(SAND, f * (0.95 + noise(x, y, z) * 0.1));
  v.box(3, 0, 0, 10, 6, 17, stone(1));                       // the body, running away from the viewer
  v.box(2, 0, 0, 12, 7, 6, stone(0.97));                     // haunches
  v.box(3, 0, 17, 3, 2, 8, stone(1.06)); v.box(10, 0, 17, 3, 2, 8, stone(1.06)); // the two paws
  v.box(3, 2, 24, 3, 1, 1, stone(0.8)); v.box(10, 2, 24, 3, 1, 1, stone(0.8));
  v.box(4, 0, 14, 8, 9, 4, stone(1.02));                     // chest
  // the headcloth: wide behind the face, with flaps down to the shoulders
  v.box(2, 7, 12, 12, 9, 4, (x, y) => (y % 2 ? BLUE : GOLD));
  v.box(3, 16, 12, 10, 1, 4, GOLD);
  v.box(5, 9, 14, 6, 7, 5, stone(1.1));                      // the face
  v.box(5, 15, 14, 6, 1, 5, GOLD); v.box(7, 15, 19, 2, 2, 1, GOLD); // the band on the brow and its cobra
  for (const x of [6, 9]) v.set(x, 13, 18, '#2b2018');       // eyes
  v.box(7, 11, 18, 2, 2, 1, stone(0.9)); v.box(7, 10, 18, 2, 1, 1, stone(0.72)); // nose and mouth
  v.box(7, 6, 18, 2, 3, 1, (x, y) => (y % 2 ? BLUE : GOLD)); // the beard
  return v;
}

export default {
  id: 'egypt',
  name: 'Ancient Egypt',
  ground: ['#dcc07e', '#e3c98a', '#d2b572'], // the ground: most of it, light specks, dark specks
  haze: '#f3e4ba',                           // what far ground and far buildings fade towards
  water: ['#3489b6', '#3f97c2', '#7cc4dc'],  // deep, mid, glints
  reeds: ['#4f9a54', '#8a6238'],             // stalk, tip
  stone: ['#cfa567', '#f0dca0'],             // the ladder's walls: bottom rank, top rank
  cap: ['#e6c88a', '#fff2c4'],               // the terraces: bottom rank, top rank
  bands: BANDS,                              // the painted band under each terrace's edge, bottom rank to top
  hills: ['#7fb5c6', '#a9c9bd'],             // the far mountains: back row, front row
  sky: '',                                   // a CSS gradient for the day sky, or '' for the usual one
  // carvings for the walls, 5 by 5: ankh, eye, sun, bird, pyramid
  glyphs: ['01110 01010 11111 00100 00100', '00000 01110 10101 01110 00010', '00100 10101 01110 10101 00100', '01100 11110 01111 00110 00101', '00100 01110 01110 11111 11111'],
  props: PROPS,                              // for rank k: [left, right], each a function that returns a model up to 6 wide and 5 deep, or null
  fires: FIRES,                              // { rank: [[[x, y, z], ...] for the left prop, [...] for the right] }: where flames are, for glow and smoke
  tree: buildPalm,                           // (lean: 1 or -1) => the three trees near the front that sway; null for none
  // The ladder itself. scene.js builds a plain stepped monument: block k (k = 0 at the bottom) is the wall
  // for rank k. Its front wall is the plane z = m.zf(k) - 1, from x = m.x0(k) to m.x1(k) - 1 and from
  // y = m.yb(k) up to m.yt(k) (the top row, which is also the terrace). Optional fields turn it
  // into this land's own landmark; Egypt uses none of them:
  //   paint(colour, { x, row, k, W, cx, levels, stone, cap }) => colour for one wall block (row 0 is the foot of
  //     wall k, row 6 its top edge, row 5 the painted band), or nothing to keep it;
  //   ladder: false to leave out the wooden ladder (then build() should make stairs up the middle, x = cx - 5 .. cx + 4);
  //   build(m) to add or replace blocks with m.v.set / m.v.box, where m = { v, levels, W, cx, WALL, DEPTH,
  //     SHOULDER, x0, x1, zf, yb, yt, stone(k), cap(k), band(k), tint, mix, noise }.
  //   boat: () => model, a boat of this land's own to sail the river in place of the plain one.
  /** What stands on the ground far behind. g: { W, FAR, behind, put(model, x, z, times) }; x runs 0..W, z from `behind` (just behind the ladder) to -FAR (the horizon). */
  far(g) {
    g.put(buildPyramid(22, '#d8b874'), 0, -80);
    g.put(buildPyramid(11, '#dcbd78'), Math.round(g.W * 0.2), -135);
    // one and a half times its model's size: each block becomes one or two across, in turn
    const sphinx = new Vox(), at = (n) => Math.floor(n * 1.5);
    for (const [x, y, z, c] of buildGreatSphinx().m.values()) sphinx.box(at(x), at(y), at(z), at(x + 1) - at(x), at(y + 1) - at(y), at(z + 1) - at(z), c);
    g.put(sphinx, g.W - 28, -128); // out in the open on the right, where the ladder does not hide it
    g.put(buildPalm(1), g.W - 4, g.behind - 14); g.put(buildPalm(-1), g.W - 46, g.behind + 2);
  },
};
