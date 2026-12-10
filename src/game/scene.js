// The ladder: a stepped monument with one terrace per rank, seen from the front and a little
// above. Students stand on the terrace of their rank; a wooden ladder climbs the middle.
import { Vox, render, noise, camera } from './voxel.js';
import { mix, tint, buildPalm, buildPyramid } from './models.js';
import { PROPS, FIRES, BANDS, buildSphinx } from './props.js';

const PITCH = 28;
const YAW = -5;     // turned a little, so the right-hand side of every block shows and the ladder looks solid
const WALL = 7;     // blocks from one terrace up to the next
const DEPTH = 6;    // how far back each terrace goes
const SHOULDER = 13; // how far back a terrace goes where no block stands on it; on screen its back edge then meets the top of the next wall
const SUN = [0.75, 0.3]; // for each block of height, a shadow reaches this far right and this far back
const FRONT = 13;   // sand in front of the monument
const FAR = 126;    // sand behind it. The view looks down, so the ground has to run a long way back to rise behind the ladder
export const PITCH_DEG = PITCH;
export const YAW_DEG = YAW;
export const UNITS_TALL = 101; // the whole picture, in screen units, at this pitch

// Carvings for the walls, 5 by 5: ankh, eye, sun, bird, pyramid.
const GLYPHS = ['01110 01010 11111 00100 00100', '00000 01110 10101 01110 00010', '00100 10101 01110 10101 00100', '01100 11110 01111 00110 00101', '00100 01110 01110 11111 11111'].map((g) => g.split(' '));

/**
 * Build the picture for a box of width x height pixels. There is one block per rank, each set
 * back from the one below. Rank k's name hangs on the front wall of block k and its students
 * stand in front of that wall. Returns canvas pixels: tiers[k] =
 * { left, right, gapLeft, gapRight, centerX, feetY, backY, faceTop, faceBottom }, where the heights
 * are measured at the ladder; `slope` says how they change to either side.
 */
export function buildScene(width, height, levels) {
  const scale = height / UNITS_TALL;
  const W = Math.max(60, Math.round(width / scale));
  const cx = Math.round(W / 2);
  const margin = Math.round(W * 0.05), inset = Math.max(1, Math.round(W * 0.038));
  const v = new Vox();

  const x0 = (k) => margin + k * inset, x1 = (k) => W - margin - k * inset;
  const zf = (k) => -k * DEPTH; // the front of block k
  // The sun is in front and to the left. shade(x, z, from) is how dark the spot is that lies at
  // height `from`: darker when a block of the ladder stands between it and the sun.
  const shade = (x, z, from) => {
    for (let k = levels; k >= 0; k--) {
      const top = (k + 1) * WALL;
      for (let up = 2; from + up <= top; up += 2) {
        const sx = x - SUN[0] * up, sz = z + SUN[1] * up;
        if (sx >= x0(k) && sx < x1(k) && sz < zf(k) && sz >= zf(k) - SHOULDER) return 0.72;
      }
    }
    return 1;
  };

  // Sand, then the river along the front. Because the view is turned, the ground is made wider
  // than the picture and the picture is cut out of it (see `bounds` below). The river runs along
  // the foot of the ladder; the far edge of the sand is cut level with the screen instead.
  const BANK = FRONT - 7, OVER = 44, cam = camera(YAW, PITCH);
  const away = (x, z) => -(x - cx) * cam.sa + z * cam.ca; // how far back a spot is, as the camera sees it
  for (let x = -OVER; x < W + OVER; x++) for (let z = -FAR - 26; z < FRONT + 26; z++) {
    if (away(x, z) < -FAR) continue;
    const n = noise(x >> 1, 0, z >> 1);
    if (z >= BANK) v.set(x, -2, z, noise(x >> 2, 5, z) > 0.8 ? '#7cc4dc' : n > 0.55 ? '#3f97c2' : '#3489b6');
    else {
      const sand = mix(tint(n > 0.9 ? '#e3c98a' : n < 0.08 ? '#d2b572' : '#dcc07e', shade(x, z, 0)), '#f3e4ba', Math.min(1, Math.max(0, -z) / FAR) * 0.75); // paler with distance
      v.set(x, -1, z, sand);
      // low dunes out behind the ladder
      if (z < -DEPTH * (levels + 2) && Math.sin(x * 0.13 + z * 0.05) + Math.sin(z * 0.21 + x * 0.04) + noise(x >> 2, 8, z >> 2) > 1.9) v.set(x, 0, z, tint(sand, 1.03));
      // reeds on the bank, away from the foot of the ladder
      if (z === BANK - 1 && noise(x, 3, 7) > 0.8 && Math.abs(x - cx) > 12) { const hgt = 1 + Math.floor(noise(x, 4, 7) * 3); v.box(x, -1, BANK, 1, hgt, 1, '#4f9a54'); v.set(x, -1 + hgt, BANK, '#8a6238'); }
    }
  }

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
        if (y === yt - 1) c = (x >> 1) % 2 ? BANDS[k % BANDS.length] : tint(cap, 0.96); // the rank's painted band
        if (y === yt) c = cap;
        v.set(x, y, zf(k) - 1, c);
      }
      // the terrace: as deep as the next block's front where one stands on it, else a shoulder
      const under = k < levels && x >= x0(k + 1) && x < x1(k + 1);
      const back = under ? zf(k + 1) : zf(k) - SHOULDER;
      // the wall above throws a little shade on the terrace at its foot
      for (let z = back - 1; z < zf(k) - 1; z++) v.set(x, yt, z, tint(cap, (0.97 + noise(x, k, z) * 0.06) * (under && z === back ? 0.8 : under && z === back + 1 ? 0.91 : under ? 1 : shade(x, z, yt + 1))));
    }
    // the two ends of the block; the turned view shows the right-hand one
    for (const ex of [x0(k), x1(k) - 1]) for (let z = zf(k) - SHOULDER - 1; z < zf(k) - 1; z++) for (let y = yb; y < yt; y++) {
      const row = (y - yb) >> 1;
      v.set(ex, y, z, y === yt - 1 ? ((z >> 1) % 2 ? BANDS[k % BANDS.length] : tint(cap, 0.96)) : tint(stone, (0.93 + noise((z + (row % 2) * 2) >> 2, row, k * 7 + 5) * 0.14) * ((y - yb) % 2 ? 0.95 : 1)));
    }
    // carvings, away from the ladder
    for (let gx = x0(k) + 3; gx < x1(k) - 7; gx += 9) {
      const pick = noise(gx, k, 91);
      if (pick > 0.5 || Math.abs(gx + 2 - cx) < 16) continue;
      const g = GLYPHS[Math.floor(pick * 2 * GLYPHS.length) % GLYPHS.length];
      g.forEach((line, r) => [...line].forEach((bit, i) => { if (bit === '1') v.set(gx + i, yt - 2 - r, zf(k) - 1, tint(stone, 0.78)); }));
    }
    // ladder up this wall
    const lz = zf(k);
    for (const lx of [cx - 5, cx + 4]) v.box(lx, yb, lz, 1, WALL + (k < levels ? 2 : 0), 1, '#6b3f1d');
    for (let y = yb + 1; y < yb + WALL; y += 2) v.box(cx - 4, y, lz, 8, 1, 1, '#9c6a3a');
  }

  // each rank's scenery stands on the shoulder of the block below it, clear of the students
  const fires = [];
  for (let k = 0; k <= levels; k++) {
    const pair = PROPS[k % PROPS.length], y = k * WALL, room = k === 0 ? margin : inset;
    if (room < 5) continue;
    [0, 1].forEach((side) => {
      if (!pair[side]) return;
      const px = side === 0 ? x0(k) - room + Math.max(0, Math.floor((room - 6) / 2)) : x1(k) + Math.max(0, Math.floor((room - 6) / 2));
      const pz = zf(k) - 3;
      v.add(pair[side](), px, y, pz);
      ((FIRES[k] || [])[side] || []).forEach(([fx, fy, fz]) => fires.push([px + fx, y + fy, pz + fz]));
    });
  }

  // the pyramids and the sphinx from the poster stand on the same ground, far behind
  const hazy = (c, z) => mix(c, '#f3e4ba', (-z / FAR) * 0.45);
  v.add(buildPyramid(22, hazy('#d8b874', -66)), -6, 0, -66);
  v.add(buildPyramid(17, hazy('#dcbd78', -84)), W - 26, 0, -84);
  v.add(buildPyramid(11, hazy('#dcbd78', -100)), Math.round(W * 0.2), 0, -100);
  const behind = -DEPTH * (levels + 1) - 8; // clear of the back of the ladder's lowest block
  for (const [x, y, z, c] of buildSphinx().m.values()) v.box(W - 38 + x * 2, y * 2, behind - 4 + z * 2, 2, 2, 2, hazy(c, behind)); // twice the size
  v.add(buildPalm(1), W - 4, 0, behind - 14); v.add(buildPalm(-1), W - 46, 0, behind + 2);
  const palms = [[9, -8, 1], [W - 11, -4, -1], [W - 14, 3, 1]]; // drawn by the board, so they can sway

  // cut the picture out: W wide, UNITS_TALL high, with the foot of the ladder in the middle near the bottom
  const mid = cam.p(cx, 0, zf(levels) / 2), low = cam.p(cx, -3, FRONT)[1];
  const r = render(v, { scale, yaw: YAW, pitch: PITCH, grain: 0.03, pad: 0, bounds: { minX: mid[0] - W / 2, maxX: mid[0] + W / 2, minY: low - UNITS_TALL, maxY: low } });
  const tiers = [];
  for (let k = 0; k <= levels; k++) {
    const y = k * WALL, stand = k === 0 ? 4 : zf(k) + DEPTH / 2 + 0.5;
    tiers.push({
      left: r.at(x0(k) + 1, y, stand)[0], right: r.at(x1(k) - 1, y, stand)[0],
      gapLeft: r.at(cx - 13, y, stand)[0], gapRight: r.at(cx + 13, y, stand)[0],
      centerX: r.at(cx, y, zf(k))[0], feetY: r.at(cx, y, stand)[1], backY: r.at(cx, y, stand - 2)[1],
      faceTop: r.at(cx, y + WALL, zf(k))[1], faceBottom: r.at(cx, y, zf(k))[1],
    });
  }
  const o = r.at(cx, 0, 0), far = r.at(cx + 100, 0, 0);
  return {
    canvas: r.canvas, scale, tiers,
    slope: (far[1] - o[1]) / (far[0] - o[0]), // a line along the ladder's front drops this much for each pixel to the right
    centerX: o[0], top: r.at(cx, (levels + 1) * WALL, zf(levels) - 3), croc: r.at(cx, -1, FRONT - 5),
    palms: palms.map(([x, z, lean]) => ({ at: r.at(x + 1, 0, z + 1), lean })), fires: fires.map((f) => r.at(f[0], f[1], f[2])),
    bankY: r.at(cx, -1, BANK)[1], riverY: r.at(cx, -1, FRONT - 3)[1], horizonY: r.at(cx, 0, -FAR / cam.ca)[1],
  };
}
