// The ladder: a stepped monument with one terrace per rank, seen from the front and a little
// above. Students stand on the terrace of their rank; a wooden ladder climbs the middle.
import { Vox, render, noise } from './voxel.js';
import { mix, tint, buildPalm, buildPyramid, buildStones } from './models.js';

const PITCH = 28;
const WALL = 7;     // blocks from one terrace up to the next
const DEPTH = 6;    // how far back each terrace goes
const FRONT = 13;   // sand in front of the monument
const FAR = 46;     // sand behind it, to the horizon
export const UNITS_TALL = 101; // the whole picture, in screen units, at this pitch

// Carvings for the walls, 5 by 5: ankh, eye, sun, bird, pyramid.
const GLYPHS = ['01110 01010 11111 00100 00100', '00000 01110 10101 01110 00010', '00100 10101 01110 10101 00100', '01100 11110 01111 00110 00101', '00100 01110 01110 11111 11111'].map((g) => g.split(' '));

/**
 * Build the picture for a box of width x height pixels. There is one block per rank, each set
 * back from the one below. Rank k's name hangs on the front wall of block k and its students
 * stand in front of that wall. Returns { canvas, scale, tiers, centerX, topY } in canvas pixels:
 *   tiers[k] = { left, right, gapLeft, gapRight, feetY, backY, faceTop, faceBottom }.
 */
export function buildScene(width, height, levels) {
  const scale = height / UNITS_TALL;
  const W = Math.max(60, Math.round(width / scale));
  const cx = Math.round(W / 2);
  const margin = Math.round(W * 0.05), inset = Math.max(1, Math.round(W * 0.038));
  const v = new Vox();

  // sand
  for (let x = 0; x < W; x++) for (let z = -FAR; z < FRONT; z++) {
    const n = noise(x >> 1, 0, z >> 1);
    v.set(x, -1, z, n > 0.9 ? '#e3c98a' : n < 0.08 ? '#d2b572' : '#dcc07e');
  }
  for (let x = 0; x < W; x++) v.box(x, -3, FRONT - 1, 1, 2, 1, '#c9aa66');

  const x0 = (k) => margin + k * inset, x1 = (k) => W - margin - k * inset;
  const zf = (k) => -k * DEPTH; // the front of block k
  for (let k = 0; k <= levels; k++) {
    const t = k / Math.max(1, levels);
    const stone = mix('#cfa567', '#f0dca0', t), cap = mix('#e6c88a', '#fff2c4', t);
    const yb = k * WALL, yt = yb + WALL - 1;
    for (let x = x0(k); x < x1(k); x++) {
      for (let y = yb; y <= yt; y++) {
        const row = (y - yb) >> 1, off = (row % 2) * 2;
        const brick = noise((x + off) >> 2, row, k * 7 + 3);
        let c = tint(stone, 0.93 + brick * 0.14);
        if ((x + off) % 4 === 0 && y < yt) c = tint(stone, 0.84);
        if ((y - yb) % 2 === 1 && y < yt - 1) c = tint(c, 0.95);
        if (y === yt) c = cap;
        v.set(x, y, zf(k) - 1, c);
      }
      // the terrace: as deep as the next block's front where one stands on it, else to the back
      const under = k < levels && x >= x0(k + 1) && x < x1(k + 1);
      const back = under ? zf(k + 1) : zf(levels) - DEPTH;
      for (let z = back - 1; z < zf(k) - 1; z++) v.set(x, yt, z, tint(cap, 0.97 + noise(x, k, z) * 0.06));
    }
    // carvings, away from the ladder
    for (let gx = x0(k) + 3; gx < x1(k) - 7; gx += 9) {
      const pick = noise(gx, k, 91);
      if (pick > 0.5 || Math.abs(gx + 2 - cx) < 16) continue;
      const g = GLYPHS[Math.floor(pick * 2 * GLYPHS.length) % GLYPHS.length];
      g.forEach((line, r) => [...line].forEach((bit, i) => { if (bit === '1') v.set(gx + i, yt - 1 - r, zf(k) - 1, tint(stone, 0.78)); }));
    }
    // ladder up this wall
    const lz = zf(k);
    for (const lx of [cx - 5, cx + 4]) v.box(lx, yb, lz, 1, WALL + (k < levels ? 2 : 0), 1, '#6b3f1d');
    for (let y = yb + 1; y < yb + WALL; y += 2) v.box(cx - 4, y, lz, 8, 1, 1, '#9c6a3a');
  }

  // things from the poster, out on the sand
  v.add(buildPyramid(Math.max(4, Math.min(9, margin))), 1, 0, -30);
  v.add(buildStones(), W - 27, 0, -34);
  v.add(buildPalm(1), Math.max(1, margin - 7), 0, 2);
  v.add(buildPalm(-1), W - Math.max(3, margin - 5), 0, -1);

  const r = render(v, { scale, yaw: 0, pitch: PITCH, grain: 0.03, pad: 0 });
  const tiers = [];
  for (let k = 0; k <= levels; k++) {
    const y = k * WALL, stand = k === 0 ? 4 : zf(k) + DEPTH / 2 + 0.5;
    tiers.push({
      left: r.at(x0(k) + 1, 0, 0)[0], right: r.at(x1(k) - 1, 0, 0)[0],
      gapLeft: r.at(cx - 13, 0, 0)[0], gapRight: r.at(cx + 13, 0, 0)[0],
      feetY: r.at(0, y, stand)[1], backY: r.at(0, y, stand - 2)[1],
      faceTop: r.at(0, y + WALL, zf(k))[1], faceBottom: r.at(0, y, zf(k))[1],
    });
  }
  return { canvas: r.canvas, scale, tiers, centerX: r.at(cx, 0, 0)[0], topY: r.at(0, (levels + 1) * WALL, zf(levels) - 3)[1], frontY: r.at(0, 0, FRONT - 3)[1] };
}
