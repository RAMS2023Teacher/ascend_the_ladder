// The quest map: a port with three ways out. Short trips go on foot along the green road, expeditions
// by camel across the desert, great journeys by ship from island to island. Every stop is one quest;
// the student's own character goes there when it is picked (riding on three of the roads), and then the quest opens.
import { h, calm } from '../ui.js';
import { QUESTS } from '../shared/content.js';
import { Vox, render, noise } from '../game/voxel.js';
import { characterSprite, buildPalm, tint } from '../game/models.js';
import { buildBoat, buildCamel } from '../game/props.js';
import { itemPic } from '../game/items.js';

const W = 150, D = 112, PITCH = 42, FIRST = 36, GAP = 13;
// xp, name, how far back the road runs, and where its traveller waits. Stops zig-zag so their names do not run into each other.
// The fourth road is for the digital quests of any XP: it runs along the highland at the back, by flying carpet.
export const ROADS = [
  { id: 10, tag: '10 XP', name: 'Expeditions', by: 'by camel', z: 17, start: [26, 17], gap: GAP, quests: () => QUESTS.filter((q) => q.xp === 10 && !q.kind) },
  { id: 5, tag: '5 XP', name: 'Short trips', by: 'on foot', z: 52, start: [25, 52], gap: GAP, quests: () => QUESTS.filter((q) => q.xp === 5 && !q.kind) },
  { id: 20, tag: '20 XP', name: 'Great journeys', by: 'by ship', z: 91, start: [27, 90], gap: GAP, quests: () => QUESTS.filter((q) => q.xp === 20 && !q.kind) },
  { id: 'd', tag: '3D', name: 'Digital voyages', by: 'by flying carpet', z: -15, start: [26, -15], gap: 20, quests: () => QUESTS.filter((q) => q.kind === 'digital') },
];
const BACK = -27, HIGH = 7; // the highland runs from z = BACK to 0 and stands this high
const coast = (x) => 71 + 2 * Math.sin(x * 0.15) + Math.sin(x * 0.4);     // where the land meets the sea
const dunes = (x) => 34 + 2 * Math.sin(x * 0.2 + 1) + Math.sin(x * 0.55); // where the grass ends at the desert cliff
const PORT = 21, MESA = 4;                                                // the port's ground is low; the desert stands this high above it

export const house = (roof, tall = 3) => { const v = new Vox(); v.box(0, 0, 0, 5, tall, 4, '#efe3c2'); v.box(2, 0, 3, 1, 2, 1, '#5a3a20'); v.set(0, tall - 1, 3, '#7fb7d6').set(4, tall - 1, 3, '#7fb7d6'); v.box(0, tall, 0, 5, 1, 4, roof); v.box(1, tall + 1, 1, 3, 1, 2, tint(roof, 0.9)); return v; };
export const carpet = () => { const v = new Vox(); v.box(0, 0, 0, 7, 1, 4, (x, y, z) => (x === 0 || x === 6 ? '#e8b93a' : z === 0 || z === 3 ? '#b03a6a' : (x + z) % 2 ? '#7a4fc0' : '#9a6fe0')); return v; };
export const column = (tall) => { const v = new Vox(); v.box(0, 0, 0, 3, 1, 3, '#d9d4e6'); v.box(1, 1, 1, 1, tall, 1, (x, y) => (y % 2 ? '#efeaf8' : '#d9d4e6')); if (tall > 4) v.box(0, tall + 1, 0, 3, 1, 3, '#d9d4e6'); return v; };
export const portal = () => { const v = new Vox(); v.box(0, 0, 0, 2, 7, 2, '#8f88a6').box(6, 0, 0, 2, 7, 2, '#8f88a6').box(0, 7, 0, 8, 2, 2, '#a59ec0'); v.box(2, 0, 0, 4, 7, 1, (x, y) => ((x + y) % 2 ? '#6fe0ff' : '#a98bff')); return v; };
export const tent = (c) => { const v = new Vox(); for (let i = 0; i < 3; i++) v.box(i, i, 0, 6 - 2 * i, 1, 4, (x) => (x % 2 ? c : '#f3ead2')); v.set(2, 0, 3, '#3a2a1a').set(3, 0, 3, '#3a2a1a'); return v; };

/** A whole stepped pyramid for the map, n steps high, coming to a point with a gold cap. Its front-left corner is at (0, 0, 0) and it runs back to z = -(2n - 2). */
export function pyramid(n) {
  const v = new Vox();
  for (let i = 0; i < n; i++) {
    const w = 2 * (n - i) - 1, c = i === n - 1 ? '#f0c64a' : tint('#b98a48', (i % 2 ? 1.08 : 0.94) + i * 0.02);
    for (let x = 0; x < w; x++) for (let z = 0; z < w; z++) if (x < 2 || z < 2 || x >= w - 2 || z >= w - 2) v.set(i + x, i, -i - z, c);
  }
  return v;
}

/** How high the ground stands at (x, z): the sea is -2, the shore -1, the meadow rolls, the desert is a mesa. */
function ground(x, z) {
  if (z < 0) return HIGH + (z < BACK + 5 ? (BACK + 5 - z) * 2 + Math.round(noise(x >> 2, 4, 1) * 3) : noise(x >> 1, 6, z >> 1) > 0.86 ? 1 : 0); // the highland, with peaks along its far edge
  if (z >= coast(x)) return -2;
  if (z < dunes(x)) {
    if (x < PORT) return -1;
    const ramp = x < PORT + 5 && Math.abs(z - 17) < 4 ? x - PORT : MESA;           // the camel road climbs here
    return Math.min(MESA, ramp) - 1 + (Math.sin(x * 0.3 + z * 0.25) + noise(x >> 2, 8, z >> 2) > 1.55 ? 1 : 0) + (z < 4 ? 3 - z + Math.round(noise(x >> 2, 2, 3) * 2) : 0);
  }
  if (z > coast(x) - 3 || x < PORT) return -1;
  return -1 + Math.max(0, Math.round(1.4 + 1.9 * Math.sin(x * 0.11 + 1) * Math.sin(z * 0.17 + 0.5)));
}

function buildMap() {
  const v = new Vox();
  const stops = ROADS.map((r) => r.quests().slice(0, 9).map((_, i) => [FIRST + i * r.gap, r.z + (i % 2 ? 6 : -5)]));
  const near = (x, z, d) => stops.some((row) => row.some(([sx, sz]) => Math.abs(sx - x) < d && Math.abs(sz - z) < d));
  const flat = new Map(); // around a stop the ground is level, so its stone stands straight
  stops.forEach((row, k) => { if (k !== 2) row.forEach(([sx, sz]) => { const y = ground(sx, sz); for (let x = sx - 2; x <= sx + 2; x++) for (let z = sz - 2; z <= sz + 2; z++) flat.set(x + ',' + z, y); }); });
  const top = (x, z) => (flat.has(x + ',' + z) ? flat.get(x + ',' + z) : ground(x, z));
  for (let x = 0; x < W; x++) for (let z = BACK; z < D; z++) {
    const y = top(x, z), n = noise(x >> 1, 1, z >> 1), sea = z >= coast(x), sand = z < dunes(x) || z > coast(x) - 3, high = z < 0;
    // only what can be seen is made: the top, and the wall down to the lowest ground beside it
    const low = Math.min(y, z + 1 < D ? top(x, z + 1) : -3, x + 1 < W ? top(x + 1, z) : -3, x > 0 ? top(x - 1, z) : -3);
    for (let yy = low; yy <= y; yy++) {
      let c;
      if (high) c = yy < y ? ((yy & 1) ? '#8f88a6' : '#837c9a') : y > HIGH + 5 ? '#f4f2fa' : n > 0.8 ? '#c9c3da' : n < 0.15 ? '#aaa3c0' : '#b9b3cf'; // cool stone, snow on the peaks
      else if (sea) c = noise(x >> 2, 5, z) > 0.82 ? '#7cc4dc' : n > 0.55 ? '#3f97c2' : '#3489b6';
      else if (yy < y) c = sand ? ((yy & 1) ? '#c0975a' : '#b3874a') : (yy === y - 1 ? '#8a6238' : '#7a5530'); // strata in the cliff, earth under the grass
      else if (z < dunes(x) && z < 4 + (y > MESA + 2 ? 2 : 0)) c = y > MESA + 3 ? '#b98d55' : '#cfa96a';      // the far rocky ridge
      else if (sand) c = n > 0.9 ? '#ecd39a' : n < 0.1 ? '#d2b572' : z > coast(x) - 3 ? '#e6d29a' : '#dcc07e';
      else c = tint(n > 0.85 ? '#9ccb72' : n < 0.12 ? '#7fb060' : '#8fbf6a', 0.94 + (y + 1) * 0.05);          // higher meadow is lighter
      v.set(x, yy, z, c);
    }
  }
  // islands for the sea road
  stops[2].forEach(([sx, sz], i) => {
    for (let x = sx - 5; x <= sx + 5; x++) for (let z = sz - 4; z <= sz + 4; z++) {
      const d = (x - sx) ** 2 / 26 + (z - sz) ** 2 / 14;
      if (d < 1 - noise(x, 9, z) * 0.25) { v.set(x, -1, z, '#e6d29a'); if (d < 0.4) v.set(x, 0, z, (x + z) % 3 ? '#8fbf6a' : '#9ccb72'); }
    }
    if (i % 2 === 0) v.add(buildPalm(i % 4 ? 1 : -1), sx + 3, 0, sz - 3);
  });
  // the roads: worn ground on land, a dotted line on the water
  ROADS.forEach((r, k) => {
    const pts = [r.start, ...stops[k]];
    for (let s = 0; s < pts.length - 1; s++) {
      const [ax, az] = pts[s], [bx, bz] = pts[s + 1], steps = Math.abs(bx - ax) * 2;
      for (let t = 0; t <= steps; t++) {
        const x = Math.round(ax + ((bx - ax) * t) / steps), z = Math.round(az + ((bz - az) * t) / steps + Math.sin(t * 0.5) * 0.6);
        if (k === 2) { if (t % 4 < 2 && !v.has(x, -1, z)) v.set(x, -2, z, '#e6f6fa'); }
        else for (const dz of [0, 1]) v.set(x, top(x, z + dz), z + dz, k === 3 ? ((x + dz) % 2 ? '#ece8f6' : '#d6d0e6') : k === 0 ? ((x + dz) % 3 ? '#b48a4c' : '#a67c40') : ((x + dz) % 3 ? '#cdb078' : '#bfa068'));
      }
    }
  });
  // a stone to stand each treasure on, in its road's colour
  const height = (k, sx, sz) => (k === 2 ? 1 : top(sx, sz) + 1);
  stops.forEach((row, k) => row.forEach(([sx, sz]) => { const y = height(k, sx, sz); v.box(sx - 1, y, sz - 1, 3, 2, 3, (x, yy, z) => (yy > y ? ['#e8b93a', '#5fae5a', '#3f8fd0', '#8a5fd0'][k] : (x + z) % 2 ? '#c9c2b0' : '#b8b09c')); }));
  // the port: houses, a tower with a flag, a pier and a lighthouse on its rock
  [[2, 46, '#c8643c', 3], [13, 45, '#2a8f8a', 3], [1, 56, '#d19a22', 4], [14, 63, '#c8643c', 3], [5, 65, '#6b3fa0', 3], [15, 54, '#c8643c', 3]].forEach(([x, z, roof, tall]) => v.add(house(roof, tall), x, 0, z));
  v.box(8, 0, 55, 4, 7, 4, (x, y) => (y % 4 === 3 ? '#b8a57a' : '#d8c9a3')); v.box(7, 7, 54, 6, 1, 6, '#b8a57a'); v.box(10, 8, 56, 1, 4, 1, '#7a4a22'); v.box(11, 10, 56, 3, 2, 1, '#c23b2e');
  for (let z = Math.floor(coast(20)) - 1; z < 93; z++) { v.box(19, -1, z, 3, 1, 1, z % 2 ? '#9c6a3a' : '#8a5a34'); if (z % 4 === 0) for (const x of [18, 22]) v.box(x, -2, z, 1, 3, 1, '#6b3f1d'); }
  v.box(5, -2, 99, 7, 2, 6, (x, y, z) => ((x + z) % 2 ? '#8f959b' : '#a3a9af')); v.box(7, 0, 101, 3, 8, 3, (x, y) => (y % 4 < 2 ? '#f4f1e6' : '#c23b2e')); v.box(6, 8, 100, 5, 1, 5, '#5a4a3a'); v.box(7, 9, 101, 3, 2, 3, '#ffe27a'); v.box(7, 11, 101, 3, 1, 3, '#c23b2e');
  // the highland: a glowing gate where the carpet waits, and old columns
  v.add(portal(), 12, top(15, -15) + 1, -16);
  [[30, -24, 6], [57, -23, 3], [84, -24, 7], [111, -23, 4], [138, -24, 6], [70, -6, 2], [124, -5, 5]].forEach(([x, z, tall]) => { if (!near(x + 1, z + 1, 6)) v.add(column(tall), x, top(x + 1, z + 1) + 1, z); });
  // the desert: pyramids at the back, a camp and an oasis; palms and wheat on the meadow; rocks in the sea
  [[43, 6, 15], [94, 7, 15], [121, 6, 15]].forEach(([x, n, z]) => v.add(pyramid(n), x, MESA, z)); // each stands wholly on the mesa, between two stops
  [[118, 26, '#2a8f8a'], [84, 27, '#6b3fa0']].forEach(([x, z, c]) => { if (!near(x + 3, z + 2, 7)) v.add(tent(c), x, top(x + 3, z + 2) + 1, z); });
  for (let x = 68; x < 78; x++) for (let z = 5; z < 11; z++) if ((x - 73) ** 2 + (z - 8) ** 2 * 2 < 12) v.set(x, top(x, z), z, '#4aa3c7');
  v.add(buildPalm(1), 77, top(77, 6) + 1, 6); v.add(buildPalm(-1), 67, top(67, 8) + 1, 8);
  for (let i = 0; i < 16; i++) {
    const x = 26 + Math.floor(noise(i, 1, 77) * (W - 32)), z = Math.floor(dunes(x) + 3 + noise(i, 2, 77) * (coast(x) - dunes(x) - 8));
    if (!near(x, z, 9)) v.add(buildPalm(i % 2 ? 1 : -1), x, top(x, z) + 1, z);
  }
  for (let i = 0; i < 5; i++) { // little fields of wheat
    const x = 30 + Math.floor(noise(i, 6, 31) * (W - 44)), z = Math.floor(dunes(x) + 5 + noise(i, 7, 31) * 22);
    if (!near(x + 3, z + 2, 8)) for (let a = 0; a < 7; a++) for (let b = 0; b < 4; b++) v.set(x + a, top(x + a, z + b) + 1, z + b, a % 2 ? '#e3c14e' : '#d4ad3a');
  }
  for (let i = 0; i < 10; i++) { const x = 30 + Math.floor(noise(i, 3, 55) * (W - 36)), z = 76 + Math.floor(noise(i, 4, 55) * 32); if (!near(x, z, 9) && z > coast(x) + 1) { v.box(x, -2, z, 2, 2, 2, '#8f959b'); v.set(x, 0, z, '#a3a9af'); } }
  return { v, stops, height, top };
}

/** Which road a quest is on: an index into ROADS. */
export const roadOf = (q) => (q.kind === 'digital' ? 3 : q.xp === 10 ? 0 : q.xp === 5 ? 1 : 2);

/**
 * The student's character as a traveller. It walks the green road, and on the others it rides: a camel in
 * the desert, a ship at sea, a flying carpet over the highland. unit is the picture's pixels per block.
 * Returns { mover, board(k) }: place `mover` with left/top, and call board(k) to change rides.
 */
export function traveller(look, unit) {
  const pin = (pic, foot) => { pic.style.left = -foot[0] + 'px'; pic.style.top = -foot[1] + 'px'; return pic; };
  const me = characterSprite(look, { scale: unit * 0.32, yaw: 24 });
  const rider = h('div', { class: 'rider' }, pin(me.canvas, me.feet));
  const rides = ROADS.map((road, k) => {
    if (k === 1) return null;
    const m = render(k === 0 ? buildCamel() : k === 3 ? carpet() : buildBoat(), { scale: unit * (k === 0 ? 1.15 : k === 2 ? 0.9 : 0.8), yaw: k === 0 ? 0 : -14, pitch: PITCH - 14, grain: 0.05 });
    const c = pin(m.canvas, m.at(k === 0 ? 2.5 : k === 3 ? 3.5 : 6, 0, k === 3 ? 2 : 1)); c.hidden = true; return c;
  });
  const mover = h('div', { class: 'mover' }, h('div', { class: 'mover-bob' }, ...rides.filter(Boolean), rider));
  const LIFT = [4.4, 0, 1.6, 1]; // how high the rider sits on each road's ride, in blocks
  const board = (k) => { rides.forEach((c, i) => { if (c) c.hidden = i !== k; }); rider.style.transform = 'translateY(' + -LIFT[k] * unit + 'px)'; mover.classList.toggle('ship', k === 2); };
  return { mover, board };
}

/** The map. opts: { waiting: Set of quest ids, open(quest) }. */
export function questMap(app, opts) {
  const host = h('div', { class: 'qmap' });
  let last = 0, timer = 0, trip = 0;
  const draw = () => {
    const width = host.clientWidth;
    if (!width || width === last) return;
    last = width;
    const scale = width / W, { v, stops, height, top } = buildMap();
    const r = render(v, { scale, yaw: 0, pitch: PITCH, grain: 0.04, pad: 0 });
    r.canvas.className = 'qmap-land';
    const layer = h('div', { class: 'qmap-layer' + (calm() ? ' calm' : ''), style: { fontSize: scale + 'px' } });
    const place = (el, at) => { el.style.left = at[0] + 'px'; el.style.top = at[1] + 'px'; return el; };

    // One traveller for the whole map: the student's own character.
    const { mover, board } = traveller(app.me.look, scale);
    const beside = (k, at) => [at[0] - 7.5 * scale, at[1] + (k === 3 ? 0.5 : 2.2) * scale]; // next to the stop, not on top of its treasure
    // it waits where it last went, or at the port
    const lastId = sessionStorage.getItem('ascend.at');
    let home = null;
    ROADS.forEach((road, k) => road.quests().slice(0, 9).forEach((q, i) => { if (q.id === lastId) home = [k, r.at(stops[k][i][0] + 0.5, height(k, stops[k][i][0], stops[k][i][1]) + 2, stops[k][i][1] + 0.5)]; }));
    if (home) { board(home[0]); place(mover, beside(home[0], home[1])); } else { board(1); place(mover, r.at(ROADS[1].start[0] + 0.5, top(ROADS[1].start[0], ROADS[1].start[1]) + 1, ROADS[1].start[1] + 0.5)); }
    layer.append(mover);

    ROADS.forEach((road, k) => {
      layer.append(place(h('div', { class: 'road-sign r' + road.id }, h('span', { class: 'road-xp' }, road.tag), h('span', { class: 'road-name' }, road.name, h('small', {}, road.by))), [r.at(k === 2 ? 12 : 11, 0, road.start[1])[0], r.at(11, k === 3 ? HIGH : 0, [20, 38, 78, -6][k])[1]]));
      road.quests().slice(0, 9).forEach((q, i) => {
        const at = r.at(stops[k][i][0] + 0.5, height(k, stops[k][i][0], stops[k][i][1]) + 2, stops[k][i][1] + 0.5);
        const got = app.me.items[q.id] || 0, waiting = opts.waiting.has(q.id);
        const stop = h('button', { class: 'stop r' + road.id + (waiting ? ' waiting' : got ? ' done' : ''), title: q.name, onclick: () => {
          sessionStorage.setItem('ascend.at', q.id);
          const to = beside(k, at);
          if (calm()) { board(k); place(mover, to); return opts.open(q); }
          // a longer trip takes longer, so the pace looks the same everywhere
          const far = Math.hypot(to[0] - parseFloat(mover.style.left), to[1] - parseFloat(mover.style.top)) / scale;
          const secs = Math.max(0.5, Math.min(2.2, far / 45));
          mover.style.transitionDuration = secs + 's';
          board(k); place(mover, to); mover.classList.add('going');
          clearTimeout(trip); trip = setTimeout(() => { mover.classList.remove('going'); opts.open(q); }, secs * 1000 + 80);
        } },
          itemPic(q.id, 'stop-pic'),
          waiting ? h('span', { class: 'stop-mark' }, '⏳') : got ? h('span', { class: 'stop-mark' }, '✓' + (got > 1 ? '×' + got : '')) : null,
          h('span', { class: 'stop-name' }, q.name));
        layer.append(place(stop, at));
      });
    });
    host.style.height = r.canvas.height + 'px';
    host.replaceChildren(r.canvas, layer);
  };
  const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(draw, 150); });
  ro.observe(host);
  requestAnimationFrame(draw);
  return host;
}
