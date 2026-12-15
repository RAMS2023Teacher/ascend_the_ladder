// The ladder with everyone standing on it. Used on the student's Ladder page and on the class display.
// The land is one picture; names, characters and rank planks are ordinary page elements placed
// over it, so they stay sharp and are never hidden behind a block.
import { h, calm, modal } from '../ui.js';
import { render } from '../game/voxel.js';
import { noise } from '../game/voxel.js';
import { buildScene, UNITS_TALL, PITCH_DEG, YAW_DEG } from '../game/scene.js';
import { characterSprite, buildCroc, buildCrown, buildCloud } from '../game/models.js';
import { buildBoat, buildBird } from '../game/props.js';
import { DAY, LANDS, landNow, untilNextLand } from '../game/lands/index.js';

// The land can be held by hand: the arrows beside its name (or L on the display) step through the lands,
// and Auto (or A) lets the clock choose again. The choice is kept in this browser and beats the link's.
const HELD = 'ascend.land';
let heldNow = null; // for a private window, where nothing can be kept
export const heldLand = () => { try { return localStorage.getItem(HELD) || ''; } catch (_) { return heldNow || ''; } };
/** Hold the next land (step 1), the one before (-1), or go back to the clock's choice (0). */
export function stepLand(step, linked) {
  const at = LANDS.indexOf(landNow(heldLand() || linked));
  const id = step ? LANDS[(at + step + LANDS.length) % LANDS.length].id : '';
  heldNow = id;
  try { if (id) localStorage.setItem(HELD, id); else localStorage.removeItem(HELD); } catch (_) { /* kept until the page closes */ }
}

const sprites = new Map();
function spriteFor(look, scale, flip) {
  const key = JSON.stringify(look) + '|' + scale.toFixed(2) + flip;
  if (!sprites.has(key)) {
    if (sprites.size > 400) sprites.clear();
    sprites.set(key, characterSprite(look, { scale, yaw: flip ? 22 : -22 }));
  }
  return sprites.get(key);
}

// The display draws the ladder again every time it refreshes. Slow animations take their place
// from the clock, so a redraw does not send the sun, the boat or the camera back to the start.
const clock = (el, period, shift = 0) => { el.style.animationDelay = -((Date.now() / 1000 + shift) % period).toFixed(2) + 's'; return el; };
const blank = (w, hgt) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(hgt)); return c; };

/** The same picture in another light: every painted pixel multiplied by `color`. */
function inLight(canvas, color, cls) {
  const c = blank(canvas.width, canvas.height), g = c.getContext('2d');
  g.drawImage(canvas, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(canvas, 0, 0);
  c.className = cls;
  return clock(c, DAY);
}
/** A picture with its sunset and night versions laid over it; they fade in and out with the day. */
const lit = (canvas, cls, plain) => h('div', { class: cls }, canvas, plain ? null : inLight(canvas, '#ffb489', 'dusk'), plain ? null : inLight(canvas, '#6878bd', 'night'));

/** A row of blocky hills: one column per `step` pixels, heights (in steps) from `rise(i)`. */
function ridge(g, base, step, rise, color) {
  g.fillStyle = color;
  for (let i = 0, x = 0; x < g.canvas.width; i++, x += step) { const up = Math.max(1, Math.round(rise(i))) * step; g.fillRect(x, base - up, step + 1, up + step * 6); }
}

/** What is beyond the edge of the sand: two rows of hazy mountains, which move less than the land. */
function backdrop(w, hgt, u, horizon, land) {
  const far = blank(w, hgt), mid = blank(w, hgt);
  ridge(far.getContext('2d'), horizon, u * 1.5, (i) => 9 + 4 * Math.sin(i * 0.11 + 1) + 3 * Math.sin(i * 0.29) + 2 * Math.sin(i * 0.7 + 2), land.hills[0]);
  ridge(mid.getContext('2d'), horizon, u, (i) => 6 + 3 * Math.sin(i * 0.07 + 4) + 2 * Math.sin(i * 0.21 + 1) + noise(i, 2, 9), land.hills[1]);
  return { far, mid };
}

/** Papyrus close to the camera, for a bottom corner. `side` is 1 on the left, -1 on the right. */
function papyrus(u, side) {
  const q = u * 0.9, cols = 11, c = blank(cols * q, 15 * q), g = c.getContext('2d');
  for (let i = 0; i < cols; i++) {
    const edge = side > 0 ? i : cols - 1 - i; // 0 at the edge of the screen
    if (noise(edge, 7, side + 3) < 0.25) continue;
    const tall = Math.max(2, Math.round(13 - edge * 1.1 - noise(edge, 8, side + 3) * 4));
    const x = i * q, top = c.height - tall * q;
    g.fillStyle = edge % 2 ? '#1f5a3c' : '#2a6d47'; g.fillRect(x + q * 0.25, top, q * 0.5, tall * q);
    g.fillStyle = '#3d8a55'; g.fillRect(x - q * 0.5, top - q, q * 2, q); g.fillRect(x, top - q * 2, q, q);
    g.fillStyle = '#c9a544'; g.fillRect(x - q * 0.5, top - q * 2, q * 0.5, q); g.fillRect(x + q, top - q * 2, q * 0.5, q);
  }
  return c;
}

const FISH = ['.xxx.x', 'xxoxxx', '.xxx.x'];
function fishPic(u) {
  const q = Math.max(2, Math.round(u * 0.4)), c = blank(6 * q, 3 * q), g = c.getContext('2d');
  FISH.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = ch === 'o' ? '#2b2018' : '#f2913a'; g.fillRect(x * q, y * q, q, q); } }));
  return c;
}

// The land takes a moment to paint and only changes with the size of the box, so the last one is kept.
let kept = null;
function landFor(w, hgt, levels, land) {
  const key = w + 'x' + hgt + 'x' + levels + land.id;
  if (!kept || kept.key !== key) kept = { key, scene: buildScene(w, hgt, levels, land) };
  return kept.scene;
}

const copy = (canvas) => { const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); return c; };

/**
 * Draw the ladder into `host` (which must already have a size).
 * people: board cards; cfg: settings; opts: { me: id to highlight, hop: [ids that just climbed] }.
 */
export function drawLadder(host, people, cfg, opts = {}) {
  const width = host.clientWidth, height = host.clientHeight;
  const levels = cfg.ranks.length - 1;
  const still = !!opts.plain || calm();
  // the land is a little wider than the box, because the camera drifts from side to side
  const spare = opts.plain ? 0 : Math.round((height / UNITS_TALL) * 2.5);
  const held = heldLand();
  const land0 = landNow(held || opts.land);
  const turnTo = (step) => { stepLand(step, opts.land); if (opts.redraw) opts.redraw(); };
  const scene = landFor(width + spare * 2, height, levels, land0);
  const u = scene.scale; // one block of the land, in pixels
  const land = scene.canvas;
  const size = { width: land.width + 'px', height: land.height + 'px' };
  const layer = h('div', { class: 'layer', style: Object.assign({ fontSize: u + 'px' }, size) });
  const sky = h('div', { class: 'sky' });
  // Things move by how near they are: the mountains least, the land more, the reeds in front most.
  const depth = (el, blocks) => { el.style.setProperty('--sway', blocks * u + 'px'); el.style.left = (width - land.width) / 2 + 'px'; el.classList.add('sway'); return clock(el, 76); };

  // clouds and sun
  if (!opts.plain) {
    const stars = blank(width, height * 0.7), sg = stars.getContext('2d');
    for (let i = 0; i < 110; i++) { const big = noise(i, 3, 1) > 0.85 ? 3 : 2; sg.fillStyle = noise(i, 4, 1) > 0.7 ? '#fff3c4' : '#ffffff'; sg.globalAlpha = 0.5 + noise(i, 5, 1) * 0.5; sg.fillRect(Math.round(noise(i, 1, 1) * width), Math.round(noise(i, 2, 1) ** 1.6 * stars.height), big, big); }
    stars.className = 'stars';
    const orb = { width: 7 * u + 'px', height: 7 * u + 'px', left: '66%', top: '4%', '--drop': height * 0.75 + 'px' };
    sky.append(clock(h('div', { class: 'sky-dusk' }), DAY), clock(h('div', { class: 'sky-night' }), DAY), clock(stars, DAY),
      clock(h('div', { class: 'shooting', style: { fontSize: u + 'px' } }), DAY),
      clock(h('div', { class: 'sun', style: orb }), DAY), clock(h('div', { class: 'moon', style: Object.assign({}, orb, { left: '30%', top: '7%', width: 5 * u + 'px', height: 5 * u + 'px' }) }), DAY));
    [[8, 14, 5], [70, 6, 9], [42, 20, 4], [88, 26, 6]].forEach(([left, top, size], i) => {
      const c = render(buildCloud(10 + size), { scale: u * 0.8, yaw: 0, pitch: 28, grain: 0 }).canvas;
      c.className = 'cloud'; c.style.left = left + '%'; c.style.top = top + '%'; sky.append(clock(c, 180, i * 17));
    });
  }

  const byRung = cfg.ranks.map(() => []);
  for (const p of people) byRung[Math.min(levels, p.rung)].push(p);

  cfg.ranks.forEach((rank, L) => {
    const t = scene.tiers[L];
    // the plank with the rank's name, where the poster has its rungs
    layer.append(h('div', { class: 'plank' + (L === levels ? ' top' : L === 0 ? ' gate' : ''), style: { left: t.centerX + 'px', top: (t.faceTop + t.faceBottom) / 2 + 'px', minWidth: 24 * u + 'px', fontSize: (rank.name.length > 18 ? 1.75 : 2.3) * u + 'px' } },
      h('span', { class: 'plank-name' }, rank.name), L ? h('span', { class: 'plank-xp' }, rank.min + ' XP') : null));
    const here = byRung[L].slice().sort((a, b) => b.xp - a.xp || (a.name < b.name ? -1 : 1));
    if (!here.length) return;
    const sides = [[], []];
    here.forEach((p, i) => sides[i % 2].push(p));
    const big = 1;
    const cs = u * 0.36; // pixels per block of a character
    const cw = cs * 12;
    sides.forEach((list, s) => {
      if (!list.length) return;
      const room = s === 0 ? t.gapLeft - t.left : t.right - t.gapRight;
      const slot = Math.min(10 * u * big, room / list.length);
      const longest = Math.max(...list.map((p) => p.name.length), 4);
      const base = 1.5 * u * big;
      const twoLines = slot < longest * 0.6 * base + 8 || slot < cw;
      const font = Math.max(9, Math.min(base, ((twoLines ? slot * 2 : slot) - 8) / (longest * 0.6)));
      list.forEach((p, k) => {
        // every other rung is shifted half a place, so a name tag is not under the feet of someone above
        const step = k + 0.5 + (L % 2 && room - list.length * slot > slot / 2 ? 0.5 : 0);
        const x = s === 0 ? t.gapLeft - step * slot : t.gapRight + step * slot;
        const back = slot < cw && k % 2 === 1;
        const sp = spriteFor(p.look, cs, s === 1);
        const pic = copy(sp.canvas);
        pic.className = 'pin-pic i' + ((k * 7 + L * 3 + s) % 5); // some bob, some hop, some look round, some shuffle
        pic.style.transformOrigin = sp.feet[0] + 'px ' + sp.feet[1] + 'px';
        pic.style.left = -sp.feet[0] + 'px'; pic.style.top = -sp.feet[1] + 'px';
        const lift = sp.feet[1] + (twoLines && k % 2 === 1 ? font * 1.25 : 0) + 2;
        const pin = h('div', { class: 'pin' + (p.id === opts.me ? ' me' : '') + (opts.hop && opts.hop.includes(p.id) ? ' hop' : ''), 'data-id': p.id,
          style: { left: x + 'px', top: (back ? t.backY : t.feetY) + (x - t.centerX) * scene.slope + 'px', zIndex: String(100 - L * 10 + (back ? 0 : 1)), '--d': ((k * 37 + L * 11) % 23) / 10 + 's' } },
          h('div', { class: 'pin-shadow', style: { width: cs * 9 + 'px', height: cs * 3 + 'px' } }),
          pic,
          h('div', { class: 'tag', style: { bottom: lift + 'px', fontSize: font + 'px' } }, p.name));
        if (opts.onPick) { pin.tabIndex = 0; pin.addEventListener('click', () => opts.onPick(p)); pin.addEventListener('keydown', (e) => { if (e.key === 'Enter') opts.onPick(p); }); pin.classList.add('pick'); }
        layer.append(pin);
      });
    });
  });

  // the crocodile at the foot of the ladder, and the crown at the top
  const g = scene.tiers[0];
  const crocs = [false, true].map((open) => render(buildCroc(open), { scale: u * 0.55, yaw: 0, pitch: 28, grain: 0.06 }));
  const croc = h('div', { class: 'croc', style: { left: scene.croc[0] + 'px', top: scene.croc[1] + 'px' } });
  crocs.forEach((r, i) => { r.canvas.className = 'croc-pic ' + (i ? 'b' : 'a'); const f = r.at(15, 0, 3); r.canvas.style.left = -f[0] + 'px'; r.canvas.style.top = -f[1] + 'px'; croc.append(r.canvas); });
  layer.append(opts.plain ? croc : clock(croc, 95)); // it sinks out of the way while the boat sails past: the same 95s as the boat's `sail`
  const cr = render(buildCrown(), { scale: u * 0.62, yaw: -20, pitch: 24, grain: 0.04 });
  const cf = cr.at(4, 0, 3);
  cr.canvas.style.left = -cf[0] + 'px'; cr.canvas.style.top = -cf[1] + 'px';
  layer.append(h('div', { class: 'crown', style: { left: scene.top[0] + 'px', top: scene.top[1] - 3 * u + 'px' } }, cr.canvas));

  // life: a boat on the river, birds, firelight, and light behind the crown
  if (!opts.plain) {
    const boat = render((land0.boat || buildBoat)(), { scale: u * 0.7, yaw: -18, pitch: 24, grain: 0.05 }).canvas;
    boat.className = 'boat';
    // the river runs along the foot of the ladder, so on the turned picture it slopes; what floats on it slopes with it
    const slant = (cls) => h('div', { class: 'slant ' + cls, style: { transform: 'skewY(' + Math.atan(scene.slope) + 'rad)', transformOrigin: scene.centerX + 'px 0' } });
    const water = slant('under'), afloat = slant('over');
    layer.append(water, afloat);
    afloat.append(clock(h('div', { class: 'boat-way', style: { top: scene.riverY - boat.height * 0.86 + 'px' } }, boat), 95));
    [[9, 0], [13, 4], [17, 9]].forEach(([top, delay], i) => {
      const b = render(buildBird(), { scale: u * 0.45, yaw: 0, pitch: 10, grain: 0 }).canvas;
      b.className = 'bird'; b.style.top = top + '%';
      sky.append(clock(b, 48, delay + i * 0.3));
    });
    scene.fires.forEach(([x, y], i) => {
      const at = { left: x + 'px', top: y + 'px' };
      layer.append(h('div', { class: 'fire', style: Object.assign({ width: 5 * u + 'px', height: 5 * u + 'px', animationDelay: -i * 0.37 + 's' }, at) }),
        clock(h('div', { class: 'fire-night', style: Object.assign({ width: 16 * u + 'px', height: 16 * u + 'px' }, at) }), DAY),
        ...[0, 1, 2].map((n) => h('div', { class: 'smoke', style: Object.assign({ animationDelay: -(n * 1.5 + i * 0.4) + 's' }, at) })));
    });
    // the river glints and runs, and now and then a fish jumps
    const riverTall = land.height - scene.bankY + Math.abs(scene.slope) * land.width, tileW = Math.round(60 * u);
    const tile = blank(tileW, riverTall), tg = tile.getContext('2d');
    for (let i = 0; i < 46; i++) { tg.fillStyle = 'rgba(255,255,255,' + (0.18 + noise(i, 6, 2) * 0.3) + ')'; tg.fillRect(Math.round(noise(i, 1, 2) * (tileW - 5 * u)), Math.round((0.12 + noise(i, 2, 2) * 0.8) * riverTall), Math.round((1.5 + noise(i, 3, 2) * 3) * u), Math.max(2, Math.round(u * 0.3))); }
    water.append(h('div', { class: 'river', style: { top: scene.bankY + 'px', height: riverTall + 'px' } },
      h('div', { class: 'glint', style: { width: land.width + tileW + 'px', backgroundImage: 'url(' + tile.toDataURL() + ')', '--run': -tileW + 'px' } })));
    [[0.2, 0], [0.63, 5], [0.86, 9]].forEach(([left, wait]) => { const f = fishPic(u); f.className = 'fish'; f.style.left = left * land.width + 'px'; f.style.top = scene.bankY + (land.height - scene.bankY) * 0.6 + 'px'; afloat.append(clock(f, 14, wait)); });
    // palms that lean in the wind
    scene.palms.forEach(({ at, lean }, i) => {
      const r = render(land0.tree(lean), { scale: u, yaw: YAW_DEG, pitch: PITCH_DEG, grain: 0.03 }), foot = r.at(1, 0, 1);
      r.canvas.className = 'palm';
      Object.assign(r.canvas.style, { left: at[0] - foot[0] + 'px', top: at[1] - foot[1] + 'px', transformOrigin: foot[0] + 'px ' + foot[1] + 'px', animationDelay: -i * 1.7 + 's' });
      layer.append(r.canvas);
    });
    // a falcon circling the top
    const falcon = render(buildBird(), { scale: u * 0.6, yaw: 0, pitch: 10, grain: 0 }).canvas;
    falcon.className = 'falcon';
    layer.append(h('div', { class: 'circle-x', style: { left: scene.top[0] + 'px', top: scene.top[1] - 9 * u + 'px' } }, h('div', { class: 'circle-y' }, falcon)));
    // sparkles on the crown
    [[-5, -1], [4.5, -3], [-2.5, -7], [3, -8], [0, -4.5], [6, -6.5]].forEach(([dx, dy], i) => layer.append(h('div', { class: 'twinkle', style: { left: scene.top[0] + dx * u + 'px', top: scene.top[1] - 3 * u + dy * u + 'px', animationDelay: -i * 0.45 + 's' } })));
    layer.append(h('div', { class: 'rays', style: { left: scene.top[0] + 'px', top: scene.top[1] - 6 * u + 'px', width: 34 * u + 'px', height: 34 * u + 'px' } }));
  }

  // landmarks a student can tap to read about (not on the wall display, where nobody taps)
  if (opts.onPick) scene.notes.forEach((n) => layer.append(h('button', { class: 'note-pin', title: n.name, 'aria-label': 'About: ' + n.name, style: { left: n.at[0] + 'px', top: n.at[1] + 'px', fontSize: Math.max(13, 2.4 * u) + 'px' },
    onclick: () => modal(n.name, h('p', { class: 'fact-text' }, n.text)) }, '?')));
  const world = depth(h('div', { class: 'world', style: size }, lit(land, 'land', still), layer), 1.6);
  if (opts.plain) host.replaceChildren(sky, world);
  else {
    const back = backdrop(land.width, land.height, u, scene.horizonY, land0);
    const far = depth(lit(back.far, 'back', still), 0.3), mid = depth(lit(back.mid, 'back', still), 0.7);
    Object.assign(far.style, size); Object.assign(mid.style, size);
    const haze = h('div', { class: 'haze', style: { top: scene.horizonY - 12 * u + 'px', height: 16 * u + 'px' } });
    const reeds = [1, -1].map((side) => { const c = papyrus(u, side); c.className = 'reeds sway'; c.style[side > 0 ? 'left' : 'right'] = -2 * u + 'px'; c.style.setProperty('--sway', 4.5 * u + 'px'); return clock(c, 76); });
    const motes = h('div', { class: 'motes', style: { fontSize: u + 'px', '--far': width + 'px' } },
      Array.from({ length: 10 }, (_, i) => clock(h('div', { class: 'mote', style: { top: 30 + noise(i, 1, 5) * 58 + '%', animationDuration: 22 + Math.round(noise(i, 2, 5) * 18) + 's' } }), 22 + Math.round(noise(i, 2, 5) * 18), i * 4.3)));
    host.replaceChildren(sky, far, mid, haze, world, ...reeds, motes, h('div', { class: 'land-name' },
      h('button', { title: 'The land before', onclick: () => turnTo(-1) }, '◀'),
      h('span', {}, land0.name),
      h('button', { title: 'The next land (L)', onclick: () => turnTo(1) }, '▶'),
      land0.about ? h('button', { class: 'land-about', title: 'About ' + land0.name, onclick: () => modal(land0.name, h('p', { class: 'fact-text' }, land0.about)) }, '?') : null,
      held ? h('button', { class: 'land-auto', title: 'Let the lands change by themselves again (A)', onclick: () => turnTo(0) }, 'Auto') : null));
  }
  host.style.background = land0.sky || '';
  // the rank signs are in the land's own style
  const sign = land0.sign || {};
  [['--sign-a', sign.face && sign.face[0]], ['--sign-b', sign.face && sign.face[1]], ['--sign-edge', sign.edge], ['--sign-ink', sign.ink], ['--sign-glow', sign.glow]]
    .forEach(([name, value]) => (value ? host.style.setProperty(name, value) : host.style.removeProperty(name)));
  host.classList.add('scene');
  host.classList.toggle('calm', calm());
  return { scene, layer };
}

/** Draw now and again whenever the box changes size. Returns { update(people), stop() }. */
export function ladder(host, people, cfg, opts) {
  let now = people, timer = 0, travel = 0, last = '';
  const go = (extra) => {
    if (!host.isConnected || !host.clientWidth) return;
    last = host.clientWidth + 'x' + host.clientHeight;
    drawLadder(host, now, cfg, Object.assign({ redraw: () => go() }, opts, extra));
    // at midnight the ladder moves to the next land
    clearTimeout(travel); travel = setTimeout(go, untilNextLand() + 300);
  };
  const ro = new ResizeObserver(() => {
    if (host.clientWidth + 'x' + host.clientHeight === last) return;
    clearTimeout(timer); timer = setTimeout(go, 150);
  });
  ro.observe(host);
  requestAnimationFrame(() => go());
  return { update: (p, extra) => { now = p; go(extra); }, stop: () => { ro.disconnect(); clearTimeout(travel); clearTimeout(timer); } };
}
