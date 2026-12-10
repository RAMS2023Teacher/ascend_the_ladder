// The ladder with everyone standing on it. Used on the student's Ladder page and on the class display.
// The land is one picture; names, characters and rank planks are ordinary page elements placed
// over it, so they stay sharp and are never hidden behind a block.
import { h, calm } from '../ui.js';
import { render } from '../game/voxel.js';
import { buildScene } from '../game/scene.js';
import { characterSprite, buildCroc, buildCrown, buildCloud } from '../game/models.js';
import { buildBoat, buildBird } from '../game/props.js';

const sprites = new Map();
function spriteFor(look, scale, flip) {
  const key = JSON.stringify(look) + '|' + scale.toFixed(2) + flip;
  if (!sprites.has(key)) {
    if (sprites.size > 400) sprites.clear();
    sprites.set(key, characterSprite(look, { scale, yaw: flip ? 22 : -22 }));
  }
  return sprites.get(key);
}
const copy = (canvas) => { const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); return c; };

/**
 * Draw the ladder into `host` (which must already have a size).
 * people: board cards; cfg: settings; opts: { me: id to highlight, hop: [ids that just climbed] }.
 */
export function drawLadder(host, people, cfg, opts = {}) {
  const width = host.clientWidth, height = host.clientHeight;
  const levels = cfg.ranks.length - 1;
  const scene = buildScene(width, height, levels);
  const u = scene.scale; // one block of the land, in pixels
  const land = scene.canvas;
  land.className = 'land';
  const layer = h('div', { class: 'layer', style: { width: land.width + 'px', height: land.height + 'px' } });
  const sky = h('div', { class: 'sky' });

  // clouds and sun
  if (!opts.plain) {
    sky.append(h('div', { class: 'sun', style: { width: 7 * u + 'px', height: 7 * u + 'px', left: '66%', top: '4%' } }));
    [[8, 14, 5], [70, 6, 9], [42, 20, 4], [88, 26, 6]].forEach(([left, top, size], i) => {
      const c = render(buildCloud(10 + size), { scale: u * 0.8, yaw: 0, pitch: 28, grain: 0 }).canvas;
      c.className = 'cloud'; c.style.left = left + '%'; c.style.top = top + '%'; c.style.animationDelay = -i * 17 + 's';
      sky.append(c);
    });
  }

  const byRung = cfg.ranks.map(() => []);
  for (const p of people) byRung[Math.min(levels, p.rung)].push(p);

  cfg.ranks.forEach((rank, L) => {
    const t = scene.tiers[L];
    // the plank with the rank's name, where the poster has its rungs
    layer.append(h('div', { class: 'plank' + (L === levels ? ' top' : L === 0 ? ' gate' : ''), style: { left: scene.centerX + 'px', top: (t.faceTop + t.faceBottom) / 2 + 'px', minWidth: 22 * u + 'px', fontSize: (rank.name.length > 18 ? 1.5 : 1.9) * u + 'px' } },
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
        pic.className = 'pin-pic';
        pic.style.left = -sp.feet[0] + 'px'; pic.style.top = -sp.feet[1] + 'px';
        const lift = sp.feet[1] + (twoLines && k % 2 === 1 ? font * 1.25 : 0) + 2;
        const pin = h('div', { class: 'pin' + (p.id === opts.me ? ' me' : '') + (opts.hop && opts.hop.includes(p.id) ? ' hop' : ''), 'data-id': p.id,
          style: { left: x + 'px', top: (back ? t.backY : t.feetY) + 'px', zIndex: String(100 - L * 10 + (back ? 0 : 1)), '--d': ((k * 37 + L * 11) % 23) / 10 + 's' } },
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
  const croc = h('div', { class: 'croc', style: { left: scene.centerX + 'px', top: scene.frontY + 'px' } });
  crocs.forEach((r, i) => { r.canvas.className = 'croc-pic ' + (i ? 'b' : 'a'); const f = r.at(15, 0, 3); r.canvas.style.left = -f[0] + 'px'; r.canvas.style.top = -f[1] + 'px'; croc.append(r.canvas); });
  layer.append(croc);
  const cr = render(buildCrown(), { scale: u * 0.62, yaw: -20, pitch: 24, grain: 0.04 });
  const cf = cr.at(4, 0, 3);
  cr.canvas.style.left = -cf[0] + 'px'; cr.canvas.style.top = -cf[1] + 'px';
  layer.append(h('div', { class: 'crown', style: { left: scene.centerX + 'px', top: scene.topY - 3 * u + 'px' } }, cr.canvas));

  // life: a boat on the river, birds, firelight, and light behind the crown
  if (!opts.plain) {
    const boat = render(buildBoat(), { scale: u * 0.7, yaw: -18, pitch: 24, grain: 0.05 }).canvas;
    boat.className = 'boat'; boat.style.top = scene.riverY - boat.height * 0.86 + 'px';
    layer.append(boat);
    [[9, 0], [13, 4], [17, 9]].forEach(([top, delay], i) => {
      const b = render(buildBird(), { scale: u * 0.45, yaw: 0, pitch: 10, grain: 0 }).canvas;
      b.className = 'bird'; b.style.top = top + '%'; b.style.animationDelay = -delay - i * 0.3 + 's, ' + -i * 0.2 + 's';
      sky.append(b);
    });
    scene.fires.forEach(([x, y], i) => layer.append(h('div', { class: 'fire', style: { left: x + 'px', top: y + 'px', width: 5 * u + 'px', height: 5 * u + 'px', animationDelay: -i * 0.37 + 's' } })));
    layer.append(h('div', { class: 'rays', style: { left: scene.centerX + 'px', top: scene.topY - 6 * u + 'px', width: 34 * u + 'px', height: 34 * u + 'px' } }));
  }

  host.replaceChildren(sky, land, layer);
  host.classList.add('scene');
  if (calm()) host.classList.add('calm');
  return { scene, layer };
}

/** Draw now and again whenever the box changes size. Returns { update(people), stop() }. */
export function ladder(host, people, cfg, opts) {
  let now = people, timer = 0, last = '';
  const go = (extra) => {
    if (!host.isConnected || !host.clientWidth) return;
    last = host.clientWidth + 'x' + host.clientHeight;
    drawLadder(host, now, cfg, Object.assign({}, opts, extra));
  };
  const ro = new ResizeObserver(() => {
    if (host.clientWidth + 'x' + host.clientHeight === last) return;
    clearTimeout(timer); timer = setTimeout(go, 150);
  });
  ro.observe(host);
  requestAnimationFrame(() => go());
  return { update: (p, extra) => { now = p; go(extra); }, stop: () => ro.disconnect() };
}
