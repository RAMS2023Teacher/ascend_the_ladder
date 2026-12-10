// Egypt: the land of the paper poster. Every land is one file like this one; see index.js.
import { buildPalm, buildPyramid } from '../models.js';
import { PROPS, FIRES, BANDS, buildSphinx } from '../props.js';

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
  /** What stands on the ground far behind. g: { W, FAR, behind, put(model, x, z, times) }; x runs 0..W, z from `behind` (just behind the ladder) to -FAR (the horizon). */
  far(g) {
    g.put(buildPyramid(22, '#d8b874'), 0, -80);
    g.put(buildPyramid(17, '#dcbd78'), g.W - 34, -100);
    g.put(buildPyramid(11, '#dcbd78'), Math.round(g.W * 0.2), -135);
    g.put(buildSphinx(), g.W - 38, g.behind - 4, 2);
    g.put(buildPalm(1), g.W - 4, g.behind - 14); g.put(buildPalm(-1), g.W - 46, g.behind + 2);
  },
};
