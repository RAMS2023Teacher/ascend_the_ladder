// Caravan: a short trading game along the Silk Road. The student leads camels west from Chang'an to Antioch.
// At every city there is one thing on screen at a time: arrive, answer a question, trade in the market,
// then take the road (which costs water and brings one choice). At the last city everything is sold.
// The words and numbers are all in ../game/caravan-data.js. The game gives gold only; it tells the server
// once, when a run ends, with `gameDone`.
import { h, toast, calm } from '../ui.js';
import { Vox, render, noise } from '../game/voxel.js';
import { tint } from '../game/models.js';
import { traveller, tent } from './quests.js';
import { START, GOODS, CITIES, EVENTS, TITLES } from '../game/caravan-data.js';

const LAST = CITIES.length - 1;
const rnd = (n) => Math.floor(Math.random() * n);
const shuffled = (n) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

// ---------------------------------------------------------------------------------------------
// The rules. A run is plain data so it can be kept in sessionStorage and picked up after a redraw.

const fresh = () => ({ v: 1, city: 0, phase: 'arrive', gold: START.gold, water: START.water, cargo: {}, right: 0, used: [], q: null, ev: null, sold: null, sent: false, done: null });
const carried = (run) => GOODS.reduce((n, g) => n + (run.cargo[g.id] || 0), 0);
export const titleFor = (gold) => TITLES.find((t) => gold >= t.min).name;

/** Take one camel-load away at random. With nothing to lose, it costs 10 gold instead. Returns what went, for the card. */
function loseLoad(run) {
  const have = GOODS.filter((g) => run.cargo[g.id] > 0);
  if (!have.length) { const pay = Math.min(10, run.gold); run.gold -= pay; return pay ? ['-' + pay + ' gold', 'bad'] : null; }
  let k = rnd(carried(run)), lost = have[0];
  for (const g of have) { if (k < run.cargo[g.id]) { lost = g; break; } k -= run.cargo[g.id]; }
  run.cargo[lost.id]--;
  return ['-1 ' + lost.name, 'bad'];
}

/** Change gold, water and loads. Water that is not there is paid for in goods, so a run can never get stuck. Returns the changes as [text, 'good' | 'bad']. */
function change(run, d) {
  const out = [];
  if (d.gold) { const g = d.gold < 0 ? -Math.min(-d.gold, run.gold) : d.gold; run.gold += g; if (g) out.push([(g > 0 ? '+' : '') + g + ' gold', g > 0 ? 'good' : 'bad']); }
  let loads = d.load ? -d.load : 0;
  if (d.water) {
    const before = run.water, want = before + d.water;
    run.water = Math.max(0, Math.min(START.waterMax, want));
    if (run.water !== before) out.push([(run.water > before ? '+' : '') + (run.water - before) + ' water', run.water > before ? 'good' : 'bad']);
    if (want < 0) loads += 1; // out of water: one load is traded away for it, however much was missing
  }
  for (let i = 0; i < loads; i++) { const lost = loseLoad(run); if (lost) out.push(lost); }
  return out;
}

function pickQuestion(run) { const pool = CITIES[run.city].ask; run.q = { n: rnd(pool.length), order: shuffled(4), picked: null, got: [] }; }
function answer(run, k) {
  const city = CITIES[run.city], q = run.q;
  q.picked = k;
  if (q.order[k] === 0) { run.right++; q.got = change(run, city.reward); }
}
/** Leave the market: the road takes its water, and something happens on the way. */
function setOff(run) {
  const leg = run.city, short = Math.max(0, CITIES[leg].water - run.water);
  const cost = change(run, { water: -CITIES[leg].water });
  const fit = EVENTS.filter((e) => !e.legs || e.legs.includes(leg)), unused = fit.filter((e) => !run.used.includes(e.id));
  const can = unused.length ? unused : fit; // one that has not happened yet on this run, if there is one
  const ev = can[rnd(can.length)];
  run.used.push(ev.id);
  run.ev = { id: ev.id, cost, short, choice: null, say: '', got: [] };
  run.phase = 'road';
}
function choose(run, k) {
  const ev = EVENTS.find((e) => e.id === run.ev.id), c = ev.pick[k];
  const what = c.risk && Math.random() < 0.5 ? c.risk : c;
  run.ev.choice = k; run.ev.say = what.say; run.ev.got = change(run, what);
}
function sellAll(run) {
  run.sold = GOODS.filter((g) => run.cargo[g.id] > 0).map((g) => [g.name, run.cargo[g.id], g.price[LAST]]);
  run.sold.forEach(([, n, each]) => { run.gold += n * each; });
  run.cargo = {}; run.phase = 'end';
}

// ---------------------------------------------------------------------------------------------
// The picture: the whole road, east (right) to west (left), with a small landmark for every city.

const X0 = -6, SW = 132, SD = 21, SPITCH = 34; // the picture runs from x = X0 to SW
const CX = CITIES.map((_, i) => 118 - i * 18);         // where each city's landmark stands
const TZ = CITIES.map((_, i) => (i % 2 ? 17 : 15));    // where the road passes it
const SEA = 5, RIVER = 37;                             // the Mediterranean on the left; the Tigris just east of Baghdad
const PEAKS = [[64, 6], [72, 10], [81, 12], [90, 10], [98, 7]]; // the high mountains of Central Asia, behind Kashgar

const pagoda = () => { // Chang'an: a tower with three roofs
  const v = new Vox(); v.box(0, 0, 0, 9, 1, 6, (x, y, z) => ((x + z) % 2 ? '#c9c2b0' : '#b8b09c'));
  let y = 1;
  for (let t = 0; t < 3; t++) {
    const w = 7 - 2 * t, d = 3 - t, x0 = 1 + t, z0 = 2;
    v.box(x0, y, z0, w, 3, d, (x, yy) => (x === x0 || x === x0 + w - 1 || yy === y + 2 ? '#b5402f' : '#efe3c2'));
    v.box(x0 - 1, y + 3, z0, w + 2, 1, d + 1, (x, yy, z) => (z === z0 + d ? '#4f8a84' : '#3d6b66'));
    y += 4;
  }
  v.box(4, 1, 4, 1, 2, 1, '#5a3a20'); v.box(4, y, 2, 1, 2, 1, '#e2b33c');
  return v;
};
const caves = () => { // Dunhuang: a cliff full of cave mouths, with the tall red porch in front
  const v = new Vox();
  v.box(0, 0, 0, 11, 7, 3, (x, y, z) => (y % 3 === 2 ? '#b8925a' : noise(x, y, z) > 0.8 ? '#d4b47a' : '#c9a66b'));
  for (let x = 0; x < 11; x++) if (noise(x, 3, 9) > 0.45) v.box(x, 7, 0, 1, 1, 2, '#c9a66b');
  for (const y of [1, 3, 5]) for (let x = 1; x < 10; x += 2) if (x < 3 || x > 7) v.set(x, y, 2, '#3a2a1a');
  for (let y = 0; y < 9; y++) { if (y % 3 === 2) v.box(3, y, 3, 5, 1, 2, '#7a4a22'); else v.box(4, y, 3, 3, 1, 1, (x) => (x === 5 && y < 2 ? '#3a2a1a' : y % 3 ? '#c8643c' : '#b5402f')); }
  return v;
};
const bazaar = () => { // Kashgar: market tents and bales of goods
  const v = new Vox(); v.add(tent('#2a8f8a'), 0, 0, 1); v.add(tent('#c23b2e'), 6, 0, 0);
  v.box(5, 0, 5, 2, 2, 1, '#9c6a3a'); v.set(7, 0, 5, '#e2b33c').set(4, 0, 5, '#3f9a6a').set(8, 0, 4, '#c23b6e').set(10, 0, 5, '#efe3c2').set(11, 0, 4, '#e0803a');
  return v;
};
const dome = () => { // Samarkand: a hall with a blue dome and a tall doorway
  const v = new Vox(), T = '#e3cf9c', B = '#2a8fb5';
  v.box(1, 0, 0, 7, 4, 5, (x, y, z) => (y === 3 ? ((x + z) % 2 ? B : '#3aa6c9') : T));
  v.box(3, 0, 5, 3, 6, 1, (x, y) => (x === 4 && y < 4 ? '#4a2f1a' : y === 5 || x !== 4 ? B : T));
  v.box(2, 4, 1, 5, 1, 3, T); v.box(2, 5, 1, 5, 2, 3, '#35b0c4'); v.box(3, 7, 1, 3, 1, 3, '#4cc4d6'); v.set(4, 8, 2, '#e2b33c');
  for (const x of [0, 8]) { v.box(x, 0, 4, 1, 7, 1, T); v.set(x, 7, 4, B); }
  return v;
};
const fort = () => { // Merv: mud-brick walls around an oasis city
  const v = new Vox();
  for (let x = 0; x < 10; x++) for (let z = 0; z < 6; z++) {
    if (x > 0 && x < 9 && z > 0 && z < 5) continue;
    v.box(x, 0, z, 1, 4, 1, (x + z) % 2 ? '#c9a36a' : '#bd965c'); if ((x + z) % 2 === 0) v.set(x, 4, z, '#c9a36a');
  }
  for (const [x, z] of [[0, 0], [8, 0], [0, 4], [8, 4]]) v.box(x, 0, z, 2, 6, 2, (xx, y) => (y === 5 ? '#d4b47a' : '#b98d55'));
  v.box(4, 0, 5, 2, 3, 1, '#4a2f1a'); v.box(3, 0, 2, 2, 5, 2, '#d9c08a'); v.box(6, 0, 1, 2, 3, 2, '#e3cf9c');
  return v;
};
const round = () => { // Baghdad: the round city, with the green dome of the palace in the middle
  const v = new Vox();
  for (let x = 0; x < 11; x++) for (let z = 0; z < 9; z++) {
    const r2 = (x - 5) ** 2 + ((z - 4) * 1.25) ** 2;
    if (r2 >= 17 && r2 <= 28) { v.box(x, 0, z, 1, 2, 1, '#d9c08a'); if ((x + z) % 2) v.set(x, 2, z, '#e6d6a8'); } else if (r2 < 17) v.set(x, 0, z, (x + z) % 2 ? '#e9dcb4' : '#e0d0a2');
  }
  v.box(4, 1, 3, 3, 2, 3, '#efe3c2'); v.box(4, 3, 3, 3, 1, 3, '#3f9a6a'); v.set(5, 4, 4, '#3f9a6a').set(5, 5, 4, '#e2b33c');
  v.set(2, 1, 4, '#efe3c2').set(8, 1, 5, '#efe3c2').set(3, 1, 6, '#efe3c2').set(7, 1, 2, '#efe3c2');
  v.box(5, 0, 8, 1, 2, 1, '#4a2f1a'); v.set(5, 2, 8, '#d9c08a');
  return v;
};
const temple = () => { // Antioch: a Roman temple by the harbour
  const v = new Vox();
  v.box(0, 0, 0, 7, 1, 5, '#d9d4c8'); v.box(1, 1, 0, 5, 3, 3, '#efe3c2');
  for (const x of [0, 2, 4, 6]) v.box(x, 1, 4, 1, 3, 1, '#f7f4ea');
  for (const x of [0, 6]) v.box(x, 1, 1, 1, 3, 1, '#f7f4ea');
  v.box(0, 4, 0, 7, 1, 5, '#c8643c'); v.box(1, 5, 0, 5, 1, 5, '#b5552f'); v.box(2, 6, 0, 3, 1, 5, '#c8643c');
  return v;
};
const ship = () => { const v = new Vox(); v.box(1, 0, 0, 3, 1, 2, '#8a5a34'); v.box(0, 1, 0, 5, 1, 2, '#9c6a3a'); v.box(2, 2, 1, 1, 5, 1, '#6b3f1d'); for (let y = 3; y < 7; y++) v.box(0, y, 1, 2, 1, 1, y % 2 ? '#efe3c2' : '#e3d6b0'); return v; };
const palm = (lean) => { // a small palm, so it does not hide the cities
  const v = new Vox(), G = '#3f9a4a', D = '#2f7d3a';
  for (let y = 0; y < 6; y++) v.set(y > 2 ? lean : 0, y, 0, y % 2 ? '#8a6238' : '#6f4c28');
  v.box(lean - 2, 6, 0, 5, 1, 1, G); v.box(lean, 6, -2, 1, 1, 5, G); v.set(lean, 7, 0, G);
  v.set(lean - 3, 5, 0, D).set(lean + 3, 5, 0, D).set(lean, 5, 3, D).set(lean - 1, 6, 1, D).set(lean + 1, 6, -1, D);
  return v;
};

// each city's model, and how far its left edge is from the city's middle
const MARKS = [[pagoda, 4], [caves, 5], [bazaar, 6], [dome, 4], [fort, 5], [round, 5], [temple, 3]];

let sceneCache = null;
function buildScene() {
  if (sceneCache) return sceneCache;
  const v = new Vox();
  const oasis = (x, z) => [1, 2, 4].some((i) => (x - CX[i]) ** 2 / 80 + (z - TZ[i] + 5) ** 2 / 26 < 1 - noise(x, 4, z) * 0.3);
  const river = (x, z) => { const m = RIVER + Math.round(Math.sin(z * 0.45) * 1.1); return x >= m && x <= m + 1; };
  const peak = (x, z) => Math.max(0, ...PEAKS.map(([px, ph]) => ph - Math.abs(x - px) * 1.25 - z * 1.3));
  const ground = (x, z) => {
    if (x < SEA) return -1;
    const m = peak(x, z), back = z < 4 ? 4 - z + Math.round(noise(x >> 1, 3, z) * 2) : 0;
    return Math.max(back, m > 0 ? Math.round(m + noise(x >> 1, 3, z >> 1) * 1.6) : 0);
  };
  const top = (x, z) => (river(x, z) ? 0 : ground(x, z));
  const colour = (x, y, z) => {
    const n = noise(x >> 1, 1, z >> 1), e = x + (noise(x, 2, z) - 0.5) * 6;
    const pick = (a, b, c) => (n > 0.86 ? b : n < 0.13 ? c : a);
    if (x < SEA) return noise(x, 5, z >> 1) > 0.8 ? '#7cc4dc' : n > 0.55 ? '#3f97c2' : '#3489b6';
    if (river(x, z)) return (z + x) % 5 ? '#4aa3c7' : '#7cc4dc';
    if (y > 0) {
      if (peak(x, z) > 0) return y > 7 ? (n > 0.5 ? '#f4f2fa' : '#e6e3f0') : y > 4 ? pick('#a9a3b4', '#b6b0c0', '#9c96a8') : pick('#b3a48c', '#c0b29a', '#a39378');
      return e > 107 ? tint('#7fb060', 0.92 + y * 0.04) : e < 19 ? tint('#8aa860', 0.92 + y * 0.04) : y % 2 ? '#cfa96a' : '#c49c5c';
    }
    if (x < SEA + 2) return '#e6d29a';
    if (e > 107 || e < 19 || (e > 24 && e < 41) || oasis(x, z)) return pick('#8fbf6a', '#9ccb72', '#7fb060');
    if (e > 56 && e < 70) return pick('#c4c27a', '#d0cc86', '#b4b26c');   // the dry grassland around Samarkand
    if (e >= 70 && e < 77) return pick('#b9a98a', '#c9bb9c', '#a8987a');  // bare rock in the pass
    return pick('#dcc07e', '#ecd39a', '#d2b572');
  };
  for (let x = X0; x < SW; x++) for (let z = 0; z < SD; z++) {
    const y = top(x, z);
    const low = Math.min(y, z + 1 < SD ? top(x, z + 1) : -2, x + 1 < SW ? top(x + 1, z) : y, x > X0 ? top(x - 1, z) : y);
    for (let yy = low; yy <= y; yy++) v.set(x, yy, z, yy < y && y < 1 ? '#b3874a' : colour(x, y, z));
  }
  // the road, with a wooden bridge over the river and a pier at the far end
  const pts = [[SW - 1, TZ[0]], ...CITIES.map((_, i) => [CX[i] + 7, TZ[i]]), [SEA + 2, TZ[LAST]]];
  for (let s = 0; s < pts.length - 1; s++) {
    const [ax, az] = pts[s], [bx, bz] = pts[s + 1], steps = Math.abs(bx - ax) * 2;
    for (let t = 0; t <= steps; t++) {
      const x = Math.round(ax + ((bx - ax) * t) / steps), z = Math.round(az + ((bz - az) * t) / steps);
      for (const dz of [0, 1]) v.set(x, 0, z + dz, river(x, z + dz) ? (x % 2 ? '#9c6a3a' : '#8a5a34') : (x + dz) % 3 ? '#b48a4c' : '#a67c40');
    }
  }
  for (let x = -1; x < SEA + 2; x++) { v.box(x, 0, TZ[LAST], 1, 1, 2, x & 1 ? '#9c6a3a' : '#8a5a34'); if (!(x & 1) && x < SEA) v.box(x, -1, TZ[LAST] + 2, 1, 2, 1, '#6b3f1d'); }
  v.add(ship(), -4, 0, 9);
  // the landmarks stand behind the road; each one's name tag floats over its roof
  const marks = MARKS.map(([make, left], i) => {
    const m = make(); let deep = 0, tall = 0;
    for (const [, y, z] of m.m.values()) { deep = Math.max(deep, z + 1); tall = Math.max(tall, y + 1); }
    v.add(m, CX[i] - left, 1, TZ[i] - 3 - deep);
    return [CX[i] + 0.5, tall + 2.2, TZ[i] - 3 - deep / 2];
  });
  // a little life around them: fields in China, palms at the oases and by the river and the sea
  for (let a = 0; a < 6; a++) for (let b = 0; b < 3; b++) { v.set(124 + a, 1, 6 + b, a % 2 ? '#e3c14e' : '#d4ad3a'); v.set(108 + a, 1, 8 + b, a % 2 ? '#e3c14e' : '#d4ad3a'); }
  [[93, 6, 1], [107, 8, -1], [89, 12, 1], [75, 13, -1], [53, 8, 1], [39, 13, -1], [35, 7, 1], [21, 9, -1], [16, 7, 1], [57, 19, -1], [88, 20, 1]].forEach(([x, z, lean]) => { if (top(x, z) < 1) v.add(palm(lean), x, 1, z); });
  for (let i = 0; i < 10; i++) { const x = 62 + Math.floor(noise(i, 1, 23) * 26), z = i % 2 ? 19 + (i % 3 ? 1 : 0) : 12 - (i % 3); if (!v.has(x, 1, z) && Math.abs(z - 16) > 2) { v.set(x, 1, z, '#a8987a'); if (i % 3 === 0) v.box(x + 1, 1, z, 1, 2, 1, '#9c96a8'); } } // rocks in the pass
  return (sceneCache = { v, marks });
}

/** The scene as a page element. Returns { el, show(run, moving) }. */
function stage(app) {
  const el = h('div', { class: 'cv-stage' }), inner = h('div', { class: 'cv-land' });
  el.append(inner, h('span', { class: 'cv-compass' }, '← West'), h('span', { class: 'cv-compass east' }, 'East →'));
  let place = () => {}, last = 0, timer = 0, trip = 0, state = { city: 0, road: false }, drawn = null;
  const draw = () => {
    const width = inner.clientWidth;
    if (!width || width === last) return;
    last = width;
    const scale = width / (SW - X0), { v, marks } = buildScene();
    const r = render(v, { scale, yaw: 0, pitch: SPITCH, grain: 0.04, pad: 0 });
    r.canvas.className = 'cv-canvas';
    const layer = h('div', { class: 'cv-layer' + (calm() ? ' calm' : ''), style: { fontSize: scale + 'px' } });
    const { mover, board } = traveller(app.me.look, scale * 1.05);
    board(0);
    mover.classList.add('cv-mover');
    const tags = CITIES.map((c, i) => { const p = r.at(...marks[i]); return h('div', { class: 'cv-tag', style: { left: p[0] + 'px', top: p[1] + 'px' } }, h('span', {}, c.name)); });
    const stand = (s) => { const p = r.at(s.road ? CX[s.city] - 6.5 : CX[s.city] + 8, 1, TZ[s.road ? s.city + 1 : s.city] + 1.5); mover.style.left = p[0] + 'px'; mover.style.top = p[1] + 'px'; };
    place = (s, moving) => {
      tags.forEach((t, i) => { t.className = 'cv-tag' + (i < s.city || s.over ? ' done' : i === s.city && !s.road ? ' on' : '') + (s.road && i === s.city + 1 ? ' next' : ''); });
      if (!moving || calm()) { mover.style.transitionDuration = '0s'; return stand(s); }
      mover.style.transitionDuration = '1.5s'; mover.classList.add('going'); stand(s);
      clearTimeout(trip); trip = setTimeout(() => mover.classList.remove('going'), 1550);
    };
    layer.append(...tags, mover);
    inner.replaceChildren(r.canvas, layer);
    drawn = true;
    place(state, false);
  };
  const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(draw, 150); });
  ro.observe(inner);
  requestAnimationFrame(draw);
  return { el, show(s, moving) { const same = s.city === state.city && !!s.road === !!state.road; state = s; if (drawn) place(s, moving && !same); } };
}

// ---------------------------------------------------------------------------------------------
// The page.

let sending = null; // the one `gameDone` call that is on its way, so a redrawn page can wait for it too

export function caravanPage(app) {
  const game = () => Object.assign({ open: true, daily: true, how: 'school', need: '', left: 3, day: 3, tickets: 0, best: 0 }, app.me.game || {});
  const key = 'ascend.caravan.' + app.me.id;
  let run = null;
  try { const s = JSON.parse(sessionStorage.getItem(key)); if (s && s.v === 1 && CITIES[s.city]) run = s; } catch (_) { run = null; }
  const keep = () => { try { if (run) sessionStorage.setItem(key, JSON.stringify(run)); else sessionStorage.removeItem(key); } catch (_) { /* a blocked store only loses the bookmark */ } };

  const scene = stage(app);
  const status = h('div', { class: 'cv-status' });
  const card = h('div', { class: 'card cv-card' });
  const page = h('div', { class: 'cv' + (calm() ? ' calm' : '') }, scene.el, status, card);

  const fill = (...kids) => card.replaceChildren(...kids.filter(Boolean)); // replaceChildren would print a null as text
  const stat = (kind, label, value) => h('div', { class: 'cv-stat ' + kind }, h('i', { class: 'cv-ico ' + kind }), h('span', { class: 'cv-stat-label' }, label), h('strong', {}, value));
  const chips = (list) => (list && list.length ? h('div', { class: 'cv-got' }, list.map(([text, kind]) => h('span', { class: 'cv-delta ' + kind }, text))) : null);
  const label = (chip, text, right) => h('div', { class: 'cv-label' }, h('span', { class: 'xp-chip' }, chip), text ? h('span', {}, text) : null, h('span', { class: 'grow' }), right ? h('small', {}, right) : null);
  const say = (text) => h('p', { class: 'cv-say' }, text);
  const big = (text, go, more) => h('button', Object.assign({ class: 'btn gold big', onclick: go }, more), text);

  const drawStatus = () => {
    if (!run) return status.replaceChildren();
    const n = carried(run);
    status.replaceChildren(
      stat('gold', 'Gold', String(run.gold)), stat('water', 'Water', String(run.water)), stat('load', 'Loads', n + ' / ' + START.slots),
      h('div', { class: 'cv-cargo' }, GOODS.filter((g) => run.cargo[g.id] > 0).map((g) => h('span', { class: 'cv-pack', title: g.name }, h('i', { class: 'cv-swatch', style: { background: g.color } }), run.cargo[g.id] + ' ' + g.name))),
      h('span', { class: 'grow' }),
      h('span', { class: 'cv-where' }, run.phase === 'end' ? 'Journey done' : 'City ' + (run.city + 1) + ' of ' + CITIES.length));
  };

  /** Change the run, remember it, and draw it. `moving` lets the camel walk to its new place. */
  const step = (work, moving) => { work(); keep(); draw(moving); };
  const begin = () => step(() => { run = fresh(); }, false);
  const leave = () => { run = null; keep(); app.go('home'); };

  const cards = {
    arrive() {
      const c = CITIES[run.city];
      fill(label(run.city ? 'You arrive' : 'Start', c.land), h('h2', { class: 'cv-city' }, c.name), say(c.say),
        h('div', { class: 'row' }, h('span', { class: 'grow' }), big('Next →', () => step(() => { pickQuestion(run); run.phase = 'ask'; }))));
    },
    ask() {
      const c = CITIES[run.city], q = c.ask[run.q.n], done = run.q.picked != null, ok = done && run.q.order[run.q.picked] === 0;
      const prize = c.reward.gold ? '+' + c.reward.gold + ' gold' : '+' + c.reward.water + ' water';
      const next = run.city === LAST ? big('Sell everything →', () => step(() => sellAll(run))) : big('To the market →', () => step(() => { run.phase = 'market'; }));
      fill(label('Question', c.name, done ? null : 'A right answer wins ' + prize), h('p', { class: 'cv-q' }, q.q),
        h('div', { class: 'cv-answers' }, run.q.order.map((a, k) => h('button', {
          class: 'btn cv-answer' + (done && a === 0 ? ' right' : done && k === run.q.picked ? ' wrong' : ''), disabled: done && a !== 0 && k !== run.q.picked,
          onclick: done ? null : () => step(() => answer(run, k)),
        }, q.a[a]))),
        done ? h('div', { class: 'cv-why ' + (ok ? 'good' : 'bad') }, h('strong', {}, ok ? 'Right! ' : 'Not quite. '), q.why, ok ? chips(run.q.got) : null) : null,
        done ? h('div', { class: 'row' }, h('span', { class: 'grow' }), next) : null);
    },
    market() {
      const i = run.city, c = CITIES[i], next = CITIES[i + 1], free = START.slots - carried(run);
      const trade = (g, by) => step(() => { run.cargo[g.id] = (run.cargo[g.id] || 0) + by; run.gold -= by * g.price[i]; });
      const goods = GOODS.map((g) => {
        const p = g.price[i], have = run.cargo[g.id] || 0, low = Math.min(...g.price), high = Math.max(...g.price);
        const tag = p <= low * 1.45 ? ['Cheap here', 'cheap'] : p >= high * 0.8 ? ['Dear here', 'dear'] : null;
        return h('div', { class: 'cv-good' + (have ? ' have' : '') },
          h('i', { class: 'cv-swatch big', style: { background: g.color } }),
          h('div', { class: 'cv-good-name' }, h('strong', {}, g.name), tag ? h('span', { class: 'cv-mark ' + tag[1] }, tag[0]) : null, h('small', {}, g.from)),
          h('div', { class: 'cv-price' }, h('i', { class: 'cv-ico gold' }), String(p)),
          h('div', { class: 'cv-count' },
            h('button', { class: 'btn cv-pm', disabled: !have, 'aria-label': 'Sell one ' + g.name, onclick: () => trade(g, -1) }, '−'),
            h('span', { class: 'cv-n', 'aria-label': 'You carry ' + have }, String(have)),
            h('button', { class: 'btn cv-pm', disabled: !free || run.gold < p, 'aria-label': 'Buy one ' + g.name, onclick: () => trade(g, 1) }, '+')));
      });
      const short = run.water < c.water;
      fill(label('Market', c.name, free ? plural(free, 'camel is free', 'camels are free') : 'All your camels are loaded'),
        c.hint ? h('p', { class: 'cv-hint' }, c.hint) : null,
        h('div', { class: 'cv-goods' }, goods),
        h('div', { class: 'cv-water-row' + (short ? ' short' : '') },
          h('i', { class: 'cv-ico water' }), h('span', {}, 'The road to ' + next.name + ' needs ', h('strong', {}, c.water + ' water'), '. You have ' + run.water + '.' + (short ? ' Buy more, or lose a load!' : '')),
          h('span', { class: 'grow' }),
          h('button', { class: 'btn', disabled: run.gold < START.waterPrice || run.water >= START.waterMax, onclick: () => step(() => { run.water++; run.gold -= START.waterPrice; }) }, '+1 water for ' + START.waterPrice + ' gold'),
          big('Set off for ' + next.name + ' →', () => step(() => setOff(run), true))));
    },
    road() {
      const i = run.city, c = CITIES[i], next = CITIES[i + 1], ev = EVENTS.find((e) => e.id === run.ev.id), done = run.ev.choice != null;
      const head = label('The road', 'to ' + next.name, c.road);
      const short = run.ev.short ? h('p', { class: 'cv-short' }, 'You ran out of water and had to trade for more.') : null;
      if (done) {
        return fill(head, say(run.ev.say), chips(run.ev.got),
          h('div', { class: 'row' }, h('span', { class: 'grow' }), big('Ride on to ' + next.name + ' →', () => step(() => { run.city++; run.phase = 'arrive'; run.ev = null; run.q = null; }, true))));
      }
      fill(head, chips(run.ev.cost), short, say(ev.say),
        h('div', { class: 'cv-choices' }, ev.pick.map((p, k) => {
          const poor = p.gold < 0 && run.gold < -p.gold;
          return h('button', { class: 'btn big cv-choice', disabled: poor, onclick: () => step(() => choose(run, k)) }, p.label, poor ? h('small', {}, 'Not enough gold') : null);
        })));
    },
    end() {
      const g = game(), left = run.done ? run.done.left : g.left, best = Math.max(run.done ? run.done.best : g.best, run.gold);
      fill(label('Antioch', 'Your goods are sold'),
        h('div', { class: 'cv-end' },
          h('div', { class: 'cv-total' }, h('i', { class: 'cv-ico gold' }), h('strong', {}, String(run.gold)), h('span', {}, 'gold')),
          h('div', { class: 'cv-end-text' },
            h('h2', { class: 'cv-title' }, titleFor(run.gold)),
            h('p', {}, 'You got ' + run.right + ' of ' + CITIES.length + ' questions right. Your best is ' + best + ' gold.'),
            run.sold.length ? h('p', { class: 'muted cv-sold' }, 'Sold in Antioch: ' + run.sold.map(([name, n, each]) => n + ' ' + name + ' for ' + n * each).join(', ') + '.') : h('p', { class: 'muted cv-sold' }, 'You had no goods left to sell in Antioch.'))),
        h('div', { class: 'row' }, h('button', { class: 'btn big', onclick: leave }, 'Back to my legend'), h('span', { class: 'grow' }),
          sending ? h('span', { class: 'muted' }, 'Saving your score…') : left > 0 ? big('Play again →', begin) : h('span', { class: 'muted' }, 'That was your last run for now.')));
    },
  };

  /** Tell the server how the run went: once, whatever happens to the page meanwhile. */
  const send = () => {
    if (run.sent) return;
    run.sent = true; keep();
    const mine = run;
    sending = (async () => {
      try {
        const me = await app.call('gameDone', { gold: mine.gold });
        if (me && me.id) { app.me = me; if (me.game) mine.done = { left: me.game.left, best: me.game.best }; }
      } catch (e) { toast((e && e.message) || String(e), true); }
      sending = null;
    })();
  };

  function draw(moving) {
    const g = game();
    if (!g.open && !run) {
      status.replaceChildren(); scene.show({ city: 0 }, false);
      return fill(h('h1', {}, 'Caravan'), say(g.need ? 'Reach the rank of ' + g.need + ' to unlock Caravan, or ask your teacher.' : g.how === 'quest' ? 'You need a ticket to play. You get one each time your teacher approves a quest.' : 'You need a ticket to play. Your teacher gives them out.'),
        h('div', { class: 'row' }, h('button', { class: 'btn big', onclick: () => app.go('home') }, 'Back to my legend')));
    }
    drawStatus();
    if (!run) {
      scene.show({ city: 0 }, false);
      if (g.left <= 0) return fill(h('h1', {}, 'Caravan'), say('You have played all your runs for today. Come back tomorrow!'),
        h('p', { class: 'cv-best' }, 'Your best: ', h('strong', {}, g.best + ' gold'), ' · ', titleFor(g.best)),
        h('div', { class: 'row' }, h('button', { class: 'btn big', onclick: () => app.go('home') }, 'Back to my legend')));
      return fill(h('h1', {}, 'Caravan'), say('Lead your camels west along the Silk Road. Buy goods where they are cheap and sell them where they are dear.'),
        h('div', { class: 'row' }, h('span', { class: 'chip cv-chip' }, (g.daily ? plural(g.day, 'run', 'runs') + ' left today' + (g.tickets ? ' + ' + plural(g.tickets, 'ticket', 'tickets') : '') : plural(g.tickets, 'ticket', 'tickets'))), g.best ? h('span', { class: 'chip cv-chip' }, 'Best: ' + g.best + ' gold') : null,
          h('span', { class: 'grow' }), big('Set off →', begin)));
    }
    scene.show({ city: run.city, road: run.phase === 'road', over: run.phase === 'end' }, moving);
    if (run.phase === 'end') {
      const first = !run.sent;
      send();
      if (sending && (first || !run.done)) sending.then(() => { if (page.isConnected && run && run.phase === 'end') { keep(); draw(false); } });
    }
    cards[run.phase]();
  }
  draw(false);
  return page;
}
