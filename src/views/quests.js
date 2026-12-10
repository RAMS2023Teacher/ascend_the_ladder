// The quest map: a port with three ways out. Short trips go on foot along the green road, expeditions
// by camel across the desert, great journeys by ship from island to island. Every stop is one quest;
// the traveller for that road goes there when it is picked, and then the quest opens.
import { h, calm } from '../ui.js';
import { QUESTS } from '../shared/content.js';
import { Vox, render, noise } from '../game/voxel.js';
import { characterSprite, buildPalm, buildPyramid, tint } from '../game/models.js';
import { buildBoat, buildCamel } from '../game/props.js';
import { itemPic } from '../game/items.js';

const W = 150, D = 94, PITCH = 50, FIRST = 36, GAP = 13;
// xp, name, how far back the road runs, and where its traveller waits. Stops zig-zag so their names do not run into each other.
const ROADS = [
  { xp: 10, name: 'Expeditions', z: 13, start: [25, 13] },
  { xp: 5, name: 'Short trips', z: 43, start: [25, 43] },
  { xp: 20, name: 'Great journeys', z: 73, start: [27, 71] },
];
const coast = (x) => 59 + 2 * Math.sin(x * 0.15) + Math.sin(x * 0.4);     // where the land meets the sea
const dunes = (x) => 28 + 2 * Math.sin(x * 0.2 + 1) + Math.sin(x * 0.55); // where the grass gives way to sand

const house = (roof) => { const v = new Vox(); v.box(0, 0, 0, 5, 3, 4, '#efe3c2'); v.box(2, 0, 3, 1, 2, 1, '#5a3a20'); v.box(0, 3, 0, 5, 1, 4, roof); v.box(1, 4, 1, 3, 1, 2, tint(roof, 0.9)); return v; };

function buildMap() {
  const v = new Vox();
  const stops = ROADS.map((r) => Array.from({ length: 9 }, (_, i) => [FIRST + i * GAP, r.z + (i % 2 ? 5 : -4)]));
  const near = (x, z, d) => stops.some((row) => row.some(([sx, sz]) => Math.abs(sx - x) < d && Math.abs(sz - z) < d));
  for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
    const n = noise(x >> 1, 1, z >> 1);
    if (z >= coast(x)) v.set(x, -2, z, noise(x >> 2, 5, z) > 0.82 ? '#7cc4dc' : n > 0.55 ? '#3f97c2' : '#3489b6');
    else if (z < dunes(x)) { v.set(x, -1, z, n > 0.9 ? '#e3c98a' : n < 0.1 ? '#d2b572' : '#dcc07e'); if (Math.sin(x * 0.3 + z * 0.2) + noise(x >> 2, 8, z >> 2) > 1.75 && !near(x, z, 5)) v.set(x, 0, z, '#e3c98a'); }
    else v.set(x, -1, z, z > coast(x) - 2 ? '#e6d29a' : n > 0.85 ? '#9ccb72' : n < 0.12 ? '#7fb060' : '#8fbf6a');
  }
  // islands for the sea road
  stops[2].forEach(([sx, sz], i) => {
    for (let x = sx - 5; x <= sx + 5; x++) for (let z = sz - 4; z <= sz + 4; z++) if ((x - sx) ** 2 / 26 + (z - sz) ** 2 / 14 < 1 - noise(x, 9, z) * 0.25) v.set(x, -1, z, (x - sx) ** 2 + (z - sz) ** 2 < 5 ? '#9ccb72' : '#e6d29a');
    if (i % 2 === 0) v.add(buildPalm(i % 4 ? 1 : -1), sx + 3, 0, sz - 3);
  });
  // the roads: worn ground on land, a dotted line on the water
  ROADS.forEach((r, k) => {
    const pts = [r.start, ...stops[k]];
    for (let s = 0; s < pts.length - 1; s++) {
      const [ax, az] = pts[s], [bx, bz] = pts[s + 1], steps = Math.abs(bx - ax) * 2;
      for (let t = 0; t <= steps; t++) {
        const x = Math.round(ax + ((bx - ax) * t) / steps), z = Math.round(az + ((bz - az) * t) / steps + Math.sin(t * 0.5) * 0.6);
        if (k === 2) { if (t % 4 < 2 && v.has(x, -2, z) && !v.has(x, -1, z)) v.set(x, -2, z, '#d9f1f7'); }
        else for (const dz of [0, 1]) if (v.has(x, -1, z + dz)) { v.set(x, -1, z + dz, k === 0 ? '#c09a5c' : '#c8ab72'); v.m.delete(x + ',0,' + (z + dz)); }
      }
    }
  });
  // a stone to stand each treasure on
  stops.forEach((row) => row.forEach(([sx, sz]) => v.box(sx - 1, 0, sz - 1, 3, 1, 3, (x, y, z) => ((x + z) % 2 ? '#c9c2b0' : '#b8b09c'))));
  // the port: houses, a tower with a flag, a pier
  [[3, 24, '#c8643c'], [11, 22, '#2a8f8a'], [2, 33, '#d19a22'], [15, 34, '#c8643c'], [18, 26, '#6b3fa0']].forEach(([x, z, roof]) => v.add(house(roof), x, 0, z));
  v.box(9, 0, 29, 3, 8, 3, '#d8c9a3'); v.box(8, 8, 28, 5, 1, 5, '#b8a57a'); v.box(10, 9, 30, 1, 4, 1, '#7a4a22'); v.box(11, 11, 30, 3, 2, 1, '#c23b2e');
  for (let z = Math.floor(coast(20)) - 1; z < 74; z++) { v.box(19, -1, z, 3, 1, 1, z % 2 ? '#9c6a3a' : '#8a5a34'); if (z % 4 === 0) { v.set(18, -1, z, '#6b3f1d'); v.set(22, -1, z, '#6b3f1d'); v.set(18, 0, z, '#6b3f1d'); v.set(22, 0, z, '#6b3f1d'); } }
  // far pyramids, palms on the grass, rocks in the sea
  v.add(buildPyramid(6), 4, 0, 2); v.add(buildPyramid(5), 84, 0, 1); v.add(buildPyramid(4), 136, 0, 1);
  for (let i = 0; i < 16; i++) {
    const x = 26 + Math.floor(noise(i, 1, 77) * (W - 32)), z = Math.floor(dunes(x) + 2 + noise(i, 2, 77) * (coast(x) - dunes(x) - 6));
    if (!near(x, z, 9)) v.add(buildPalm(i % 2 ? 1 : -1), x, 0, z);
  }
  for (let i = 0; i < 9; i++) { const x = 30 + Math.floor(noise(i, 3, 55) * (W - 36)), z = 63 + Math.floor(noise(i, 4, 55) * 23); if (!near(x, z, 9) && z > coast(x) + 1) { v.box(x, -2, z, 2, 2, 2, '#8f959b'); v.set(x, 0, z, '#a3a9af'); } }
  return { v, stops };
}

/** The map. opts: { waiting: Set of quest ids, open(quest) }. */
export function questMap(app, opts) {
  const host = h('div', { class: 'qmap' });
  let last = 0, timer = 0;
  const draw = () => {
    const width = host.clientWidth;
    if (!width || width === last) return;
    last = width;
    const scale = width / W, { v, stops } = buildMap();
    const r = render(v, { scale, yaw: 0, pitch: PITCH, grain: 0.04, pad: 0 });
    r.canvas.className = 'qmap-land';
    const layer = h('div', { class: 'qmap-layer' + (calm() ? ' calm' : ''), style: { fontSize: scale + 'px' } });
    const sprite = (pic, foot, cls) => { pic.style.left = -foot[0] + 'px'; pic.style.top = -foot[1] + 'px'; return h('div', { class: 'mover ' + cls }, h('div', { class: 'mover-bob' }, pic)); };
    const place = (el, at) => { el.style.left = at[0] + 'px'; el.style.top = at[1] + 'px'; return el; };

    ROADS.forEach((road, k) => {
      const here = r.at(road.start[0] + 0.5, k === 2 ? -1 : 0, road.start[1] + 0.5);
      // who travels this road: the student on foot, a camel, a ship
      let mover;
      if (k === 1) { const s = characterSprite(app.me.look, { scale: scale * 0.32, yaw: 24 }); mover = sprite(s.canvas, s.feet, 'walker'); }
      else { const m = render(k === 0 ? buildCamel() : buildBoat(), { scale: scale * (k === 0 ? 0.75 : 0.7), yaw: k === 0 ? 0 : -14, pitch: PITCH - 14, grain: 0.05 }); mover = sprite(m.canvas, m.at(k === 0 ? 2.5 : 6, 0, 1), k === 0 ? 'camel' : 'ship'); }
      layer.append(place(mover, here));
      layer.append(place(h('div', { class: 'road-sign' }, h('span', { class: 'xp-chip' }, road.xp + ' XP'), ' ', road.name), [r.at(11, 0, road.start[1])[0], here[1] - 2 * scale]));
      QUESTS.filter((q) => q.xp === road.xp).slice(0, 9).forEach((q, i) => {
        const at = r.at(stops[k][i][0] + 0.5, k === 2 ? 0 : 1, stops[k][i][1] + 0.5);
        const got = app.me.items[q.id] || 0, waiting = opts.waiting.has(q.id);
        const stop = h('button', { class: 'stop' + (waiting ? ' waiting' : got ? ' done' : ''), title: q.name, onclick: () => {
          if (calm()) return opts.open(q);
          place(mover, [at[0], at[1] + 0.5 * scale]); mover.classList.add('going');
          setTimeout(() => { mover.classList.remove('going'); opts.open(q); }, 750);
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
