// The Commander's Trial: a reward game like Caravan. The student leads four armies from ancient history, one battle
// at a time (what is happening, a question, a plan, the battle, what really happened), then makes Ashoka's choice
// about peace. It gives points, never XP, and tells the server once, when a run ends, with `gameDone`.
// The words and numbers are in ../game/commander-data.js and the rules of a battle in ../game/commander-rules.js.
import { h, toast, calm } from '../ui.js';
import { Vox, render, noise } from '../game/voxel.js';
import { characterSprite, buildPalm, tint } from '../game/models.js';
import { buildBoat } from '../game/props.js';
import { itemPic } from '../game/items.js';
import { tent } from './quests.js';
import { gameOf, lockedSay, runsSay } from './games.js';
import { BATTLES, KINDS, PEACE, POINTS, TITLES } from '../game/commander-data.js';
import { COLS, ROWS, muster, reach, hit, targets, move, strike, foesTurn, act, nextTurn, at, land, side, nameOf } from '../game/commander-rules.js';

const shuffled = (n) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// ---------------------------------------------------------------------------------------------
// The squads: small block soldiers. Ours are blue and face right; theirs are red and the picture is turned round.

const COATS = { us: ['#2f6fb8', '#24578f'], them: ['#c23b2e', '#96291f'] };
function soldier(v, x, z, kind, [coat, dark], y = 0) {
  if (!y) v.box(x, 0, z, 1, 2, 2, '#7c4d2a').box(x + 2, 0, z, 1, 2, 2, '#7c4d2a');
  v.box(x, y + 2, z, 3, 3, 2, (xx, yy) => (yy === y + 2 ? dark : coat));
  v.box(x, y + 5, z, 3, 2, 2, '#cf9765'); v.set(x + 2, y + 6, z + 1, '#2b2018');
  v.box(x, y + 7, z, 3, 1, 2, '#e2b33c'); v.box(x, y + 8, z, 2, 1, 1, coat);
  if (kind === 'archer') { v.box(x + 4, y + 1, z + 1, 1, 6, 1, '#8a5a34'); v.set(x + 3, y, z + 1, '#8a5a34').set(x + 3, y + 7, z + 1, '#8a5a34').set(x + 3, y + 4, z + 1, '#f3ead2'); }
  else { v.box(x + 4, y, z, 1, 10, 1, '#8a5a34'); v.set(x + 4, y + 10, z, '#d9dde2'); if (kind === 'spear') v.box(x + 1, y + 1, z + 2, 3, 4, 1, (xx, yy) => (xx === x + 2 && yy > y + 1 && yy < y + 4 ? '#e2b33c' : dark)); }
}
function horse(v, x, z) {
  const c = '#8a5a34', d = '#5a3a20';
  for (const lx of [x, x + 6]) v.box(lx, 0, z, 1, 3, 1, d).box(lx, 0, z + 2, 1, 3, 1, d);
  v.box(x, 3, z, 7, 3, 3, c); v.box(x + 6, 5, z + 1, 2, 4, 1, c); v.box(x + 7, 7, z + 1, 3, 2, 1, c); v.box(x + 5, 6, z + 1, 1, 4, 1, d); v.box(x - 1, 2, z + 1, 1, 4, 1, d);
}
function squad(kind, us, chariot) {
  const v = new Vox(), coat = COATS[us ? 'us' : 'them'];
  if (kind !== 'horse') { soldier(v, 0, 0, kind, coat); soldier(v, 7, 0, kind, coat); soldier(v, 3, 5, kind, coat); return v; }
  if (!chariot) { horse(v, 1, 0); soldier(v, 3, 0, 'horse', coat, 4); return v; }
  horse(v, 8, 1);
  v.box(0, 2, 0, 7, 1, 5, '#7a4a22'); v.box(6, 3, 0, 1, 3, 5, coat[1]); v.box(0, 3, 4, 6, 1, 1, '#e2b33c'); v.box(7, 3, 2, 2, 1, 1, '#7a4a22');
  for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) { const r = (x - 2) ** 2 + (y - 2) ** 2; if (r > 2.5 && r < 7) v.set(x + 1, y, 5, '#5a3a20'); else if (r === 0) v.set(x + 1, y, 5, '#e2b33c'); }
  soldier(v, 1, 1, 'archer', coat, 1);
  return v;
}

// ---------------------------------------------------------------------------------------------
// The field: every square is SQ blocks wide and deep, with a strip of country around it.

const SQ = 8, EDGE = 9, BACK = 9, PITCH = 40;
const LOOKS = {
  desert: { ground: ['#dcc07e', '#d3b571'], hill: '#c79f5c', back: '#c49c5c', rock: '#a8895a' },
  coast: { ground: ['#a9c673', '#9fbd69'], hill: '#7fa655', back: '#3f97c2', rock: '#a3a9af', sea: true },
  pass: { ground: ['#b6b88a', '#abad7f'], hill: '#7f9a5c', back: '#8a8578', rock: '#8f8a7e' },
  plain: { ground: ['#d9c776', '#d0bd6b'], hill: '#a9b45e', back: '#8fae5e', rock: '#a8987a' },
  peace: { ground: ['#9ccb72', '#96c56c'], hill: '#7fb060', back: '#7fb060', rock: '#a8987a' },
};
const OPEN = Array.from({ length: ROWS }, () => '.'.repeat(COLS));
const levelOf = (c) => (c === 'h' ? 2 : c === '~' ? -1 : 0);

function buildField(look, map) {
  const v = new Vox(), L = LOOKS[look];
  const cell = (x, z) => { const cx = Math.floor(x / SQ), cz = Math.floor(z / SQ); return cx < 0 || cz < 0 || cx >= COLS || cz >= ROWS ? '' : map[cz][cx]; };
  const top = (x, z) => {
    const c = cell(x, z);
    if (c === '^') return 2 + Math.round(noise(x >> 1, 4, z >> 1) * 3);
    if (c) return levelOf(c);
    if (z < 0) return L.sea ? (z < -2 ? -1 : 0) : Math.round((-z / 3) * (0.4 + noise(x >> 2, 3, 2) * 0.9));
    // a river runs on past the edge of the field
    return cell(Math.max(0, Math.min(COLS * SQ - 1, x)), Math.min(ROWS * SQ - 1, z)) === '~' ? -1 : noise(x >> 1, 6, z >> 1) > 0.88 ? 1 : 0;
  };
  for (let x = -EDGE; x < COLS * SQ + EDGE; x++) for (let z = -BACK; z < ROWS * SQ + 2; z++) {
    const c = cell(x, z), y = top(x, z), n = noise(x, 1, z);
    let col;
    if (y < 0) col = noise(x >> 1, 5, z) > 0.8 ? '#7cc4dc' : n > 0.5 ? '#3f97c2' : '#3489b6';
    else if (c === '^') col = y > 4 ? tint(L.rock, 1.15) : n > 0.5 ? L.rock : tint(L.rock, 0.92);
    else if (c === '=') col = x % 2 ? '#9c6a3a' : '#8a5a34';
    else if (c === 'h') col = L.hill;
    else if (c) col = L.ground[(Math.floor(x / SQ) + Math.floor(z / SQ)) % 2];
    else col = z < 0 && y > 0 ? tint(L.back, 0.9 + y * 0.04) : tint(L.ground[0], 0.9);
    if (n > 0.93 && y >= 0 && c !== '=') col = tint(col, 1.07);
    for (let yy = Math.min(y, -1); yy <= y; yy++) v.set(x, yy, z, yy < y ? tint(y > 2 ? L.rock : '#b3874a', 0.95) : col);
  }
  map.forEach((row, cz) => [...row].forEach((c, cx) => { if (c === 'c') v.add(tent('#2f6fb8'), cx * SQ + 1, 1, cz * SQ); }));
  // a flag for each side, and a little country behind the field
  const flag = (x, z, c) => { v.box(x, 1, z, 1, 9, 1, '#6b3f1d'); v.box(x + 1, 7, z, 4, 3, 1, c); };
  if (look !== 'peace') { flag(-6, 8, COATS.us[0]); flag(COLS * SQ + 3, 8, COATS.them[0]); }
  if (look === 'coast') { v.add(buildBoat(), 50, 0, -8); v.add(buildBoat(), 30, 0, -9); }
  if (look === 'desert') [[COLS * SQ + 4, 40, -1], [COLS * SQ + 5, 20, 1]].forEach(([x, z, lean]) => v.add(buildPalm(lean), x, 1, z));
  if (look === 'peace') {
    // a stupa and a pillar with a lion on top, like the ones Ashoka had made
    for (let y = 0; y < 9; y++) for (let x = -10; x <= 10; x++) for (let z = -8; z <= 8; z++) if ((x / 10) ** 2 + (z / 8) ** 2 + (y / 9) ** 2 < 1) v.set(36 + x, y + 2, 16 + z, y % 4 === 3 ? '#e2c48a' : '#f3ead2');
    v.box(25, 1, 7, 23, 1, 19, '#d8c9a3'); v.box(35, 11, 15, 3, 2, 3, '#d8c9a3'); v.box(36, 13, 16, 1, 3, 1, '#e2b33c'); v.box(34, 14, 14, 5, 1, 5, '#e2b33c');
    v.box(59, 1, 19, 4, 1, 4, '#c9b48a'); v.box(60, 2, 20, 2, 16, 2, '#e2c48a'); v.box(59, 18, 19, 4, 1, 4, '#c9b48a'); v.box(59, 19, 20, 4, 2, 2, '#c9a05a'); v.box(62, 20, 20, 2, 2, 2, '#c9a05a'); v.box(61, 20, 19, 1, 3, 4, '#a87a3a');
    [[4, 8, 1], [14, 30, -1], [70, 34, 1], [76, 10, -1]].forEach(([x, z, lean]) => v.add(buildPalm(lean), x, 1, z));
    for (let i = 0; i < 40; i++) { const x = Math.floor(noise(i, 1, 9) * 76), z = 28 + Math.floor(noise(i, 2, 9) * 18); if (!v.has(x, 1, z)) v.set(x, 1, z, ['#e58fb0', '#ffd23f', '#ffffff', '#e0803a'][i % 4]); }
  }
  return v;
}

/** The field as a page element. `tap(x, y)` is called for a square or the squad on it. */
function fieldOf(app, tap) {
  const inner = h('div', { class: 'cm-land' }), el = h('div', { class: 'cm-stage' }, inner);
  let scene = null, squads = [], battle = null, marks = {}, drawn = 0, timer = 0, layer = null, spot = null, scale = 0;
  let tiles = [], pins = new Map(), art = new Map();
  const place = (s) => spot(s.x * SQ + SQ / 2, s.y * SQ + SQ * 0.72, levelOf(battle ? battle.map[s.y][s.x] : '.') + 1);
  const picture = (kind, us) => {
    const key = kind + us;
    if (!art.has(key)) { const r = render(squad(kind, us, kind === 'horse' && battle.names && battle.names.horse === 'Chariots'), { scale: scale * 0.44, yaw: -18, pitch: 24, grain: 0.05 }); art.set(key, { url: r.canvas.toDataURL(), w: r.canvas.width, h: r.canvas.height }); }
    return art.get(key);
  };
  const pinOf = (s) => {
    const p = picture(s.kind, s.us), img = h('img', { src: p.url, alt: '', style: { left: -p.w / 2 + 'px', top: -p.h + 0.8 * scale + 'px' } });
    const bar = h('div', { class: 'cm-hp' }), pin = h('div', { class: 'cm-squad ' + (s.us ? 'us' : 'them'), onclick: () => { const now = squads.find((q) => q.id === s.id); if (now) tap(now.x, now.y); } }, h('div', { class: 'cm-body' }, img), bar);
    layer.append(pin);
    return pin;
  };
  const sync = () => {
    if (!layer) return;
    const alive = new Set();
    for (const s of squads) {
      alive.add(s.id);
      const isNew = !pins.has(s.id);
      if (isNew) pins.set(s.id, pinOf(s));
      const pin = pins.get(s.id), [x, y] = place(s);
      pin.style.left = x + 'px'; pin.style.top = y + 'px'; pin.firstChild.style.zIndex = 10 + s.y * 2; // the picture is layered by row, and every strength bar stays over all the pictures
      pin.classList.toggle('spent', s.us && s.done); pin.classList.toggle('on', marks.on === s.id);
      pin.lastChild.replaceChildren(...Array.from({ length: s.max }, (_, i) => h('i', { class: i < s.hp ? 'full' : '' })));
    }
    for (const [id, pin] of pins) if (!alive.has(id)) { pins.delete(id); pin.classList.add('gone'); setTimeout(() => pin.remove(), calm() ? 0 : 900); }
    const can = new Set((marks.go || []).map((c) => c.x + ',' + c.y)), hits = marks.hits || {};
    tiles.forEach((t) => {
      const who = squads.find((s) => s.x === t.x && s.y === t.y), k = t.x + ',' + t.y, c = battle.map[t.y][t.x];
      t.el.className = 'cm-tile' + (can.has(k) ? ' go' : '') + (hits[k] ? ' foe' : '') + (who && who.id === marks.on ? ' on' : '');
      t.el.replaceChildren(...(hits[k] ? [h('b', {}, '−' + hits[k].n)] : []));
      t.el.style.zIndex = hits[k] ? 60 : 1;
      t.el.disabled = !marks.live;
      t.el.title = hits[k] ? 'Strike for ' + hits[k].n + (hits[k].why.length ? ': ' + hits[k].why.join(', ') : '') : '';
      t.el.setAttribute('aria-label', 'Row ' + (t.y + 1) + ', square ' + (t.x + 1) + ': ' + (who ? (who.us ? 'your ' : 'enemy ') + nameOf(battle, who.kind) + ', strength ' + who.hp + ' of ' + who.max : { h: 'hill', '~': 'water', '^': 'mountain', '=': 'crossing', c: 'your camp' }[c] || 'open ground')
        + (can.has(k) ? ', you can move here' : '') + (hits[k] ? ', you can strike for ' + hits[k].n : ''));
    });
  };
  const draw = (force) => {
    const width = inner.clientWidth;
    if (!width || !scene || (!force && width === drawn)) return;
    drawn = width; scale = width / (COLS * SQ + EDGE * 2); art = new Map(); pins = new Map(); tiles = [];
    const r = render(buildField(scene.look, scene.map), { scale, yaw: 0, pitch: PITCH, grain: 0.035, pad: 0 });
    r.canvas.className = 'cm-canvas';
    spot = (x, z, y) => r.at(x, y, z);
    layer = h('div', { class: 'cm-layer', style: { fontSize: scale + 'px' } });
    if (battle) for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const up = levelOf(battle.map[y][x]) + 1, [x0, y0] = r.at(x * SQ, up, y * SQ), [x1, y1] = r.at((x + 1) * SQ, up, (y + 1) * SQ);
      const t = { x, y, el: h('button', { style: { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' }, onclick: () => tap(x, y) }) };
      tiles.push(t); layer.append(t.el);
    }
    // the student's own character is the commander
    const me = characterSprite(app.me.look, { scale: scale * 0.6, yaw: 24 }), [mx, my] = battle ? r.at(-4.5, 1, 26) : r.at(20, 1, 34);
    me.canvas.className = 'cm-me'; me.canvas.style.left = mx - me.feet[0] + 'px'; me.canvas.style.top = my - me.feet[1] + 'px';
    layer.append(me.canvas);
    inner.replaceChildren(r.canvas, layer);
    sync();
  };
  const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(() => draw(), 150); });
  ro.observe(inner);
  return {
    el,
    /** Draw again at once if the page has just given the field another size. */
    fit() { requestAnimationFrame(() => draw()); },
    /** Show a battle's field, or the land at peace when there is none. */
    open(b) { if (scene && battle === b) return; battle = b; squads = []; marks = {}; scene = b ? { look: b.look, map: b.map } : { look: 'peace', map: OPEN }; requestAnimationFrame(() => draw(true)); },
    show(list, m = {}) { squads = list.slice(); marks = m; sync(); },
    /** A number that floats up from a square. */
    pop(s, text) { if (!layer) return; const [x, y] = place(s), p = h('div', { class: 'cm-pop', style: { left: x + 'px', top: y + 'px' } }, text); layer.append(p); setTimeout(() => p.remove(), 1100); const pin = pins.get(s.id); if (pin) { pin.classList.remove('struck'); void pin.offsetWidth; pin.classList.add('struck'); } },
    lunge(s, to) { const pin = pins.get(s.id); if (!pin) return; pin.style.setProperty('--lx', Math.sign(to.x - s.x) * 1.6 + 'em'); pin.style.setProperty('--ly', Math.sign(to.y - s.y) * 1.2 + 'em'); pin.classList.remove('lunge'); void pin.offsetWidth; pin.classList.add('lunge'); },
  };
}

// ---------------------------------------------------------------------------------------------
// The page.

const fresh = () => ({ v: 1, stage: 0, phase: 'brief', plan: 0, q: null, extra: false, tries: [0, 0, 0, 0], won: [false, false, false, false], right: 0, asked: [], choice: '', points: 0, sent: false, done: null });
const titleFor = (points) => TITLES.find((t) => points >= t.min).name;
let sending = null; // the one `gameDone` call that is on its way, so a redrawn page can wait for it too

export function commanderPage(app) {
  const key = 'ascend.trial.' + app.me.id;
  let run = null; // kept on this Chromebook, so a run can be finished another day
  try { const s = JSON.parse(localStorage.getItem(key)); if (s && s.v === 1 && s.stage <= BATTLES.length + 1) run = s; } catch (_) { run = null; }
  if (run && run.phase === 'fight') run.phase = 'plan'; // a battle that was left starts again from its plan
  const keep = () => { try { if (run) localStorage.setItem(key, JSON.stringify(run)); else localStorage.removeItem(key); } catch (_) { /* a blocked store only loses the bookmark */ } };

  let fight = null, chosen = null, undo = null, busyNow = false, line = '';
  const field = fieldOf(app, (x, y) => tap(x, y));
  const steps = h('ol', { class: 'cm-steps' }), orders = h('div', { class: 'cm-orders' }), card = h('div', { class: 'card cv-card cm-card' });
  const page = h('div', { class: 'cm' + (calm() ? ' calm' : '') },
    h('div', { class: 'row trip-head' }, h('button', { class: 'btn', onclick: () => app.go('game') }, '← Games'), itemPic('commander', 'trip-icon'), h('h1', {}, 'The Commander’s Trial'), h('span', { class: 'grow' }), steps),
    field.el, orders, card);

  const battle = () => BATTLES[run.stage];
  const go = (work) => { work(); keep(); draw(); };
  const big = (text, onclick, more) => h('button', Object.assign({ class: 'btn gold big', onclick }, more), text);
  const say = (text) => h('p', { class: 'cv-say' }, text);
  const label = (chip, text, right) => h('div', { class: 'cv-label' }, h('span', { class: 'xp-chip' }, chip), text ? h('span', {}, text) : null, h('span', { class: 'grow' }), right ? h('small', {}, right) : null);
  const foot = (...kids) => h('div', { class: 'row' }, h('span', { class: 'grow' }), kids);
  const fill = (...kids) => { card.hidden = false; card.replaceChildren(...kids.filter(Boolean)); };
  const ease = () => Math.min(2, run.tries[run.stage]); // each new try meets a more tired enemy, so nobody is stuck

  // ---- the battle ----
  const marks = () => {
    if (busyNow || !fight || fight.over) return {};
    const m = { live: true };
    if (chosen) {
      m.on = chosen.id;
      if (!chosen.moved) m.go = reach(fight, chosen).slice(1);
      m.hits = {};
      for (const foe of targets(fight, chosen)) m.hits[foe.x + ',' + foe.y] = hit(fight, chosen, foe);
    }
    return m;
  };
  const drawFight = () => {
    const b = battle(), left = side(fight, true).filter((s) => !s.done).length;
    field.show(fight.squads, marks());
    orders.replaceChildren(
      h('span', { class: 'cm-turn' }, 'Turn ' + fight.turn + (b.hold ? ' of ' + b.hold : '')),
      h('span', { class: 'cm-line', role: 'status' }, line || (chosen ? (chosen.moved ? 'Tap a red number to strike.' : 'Tap a blue square to move, or a red number to strike.') : left ? 'Tap one of your blue squads.' : 'All your squads have gone. End your turn.')),
      h('button', { class: 'btn small', disabled: busyNow || !undo, onclick: () => { const u = undo; u.s.x = u.x; u.s.y = u.y; u.s.moved = false; u.s.done = false; chosen = u.s; undo = null; line = ''; drawFight(); } }, 'Undo move'),
      h('button', { class: 'btn gold' + (left ? '' : ' cm-ready'), disabled: busyNow || !!fight.over, onclick: endTurn }, 'End turn →'));
  };
  function tap(x, y) {
    if (!run || !fight || busyNow || fight.over || run.phase !== 'fight') return;
    const who = at(fight, x, y);
    line = '';
    if (who && who.us) {
      if (who.done && !(undo && undo.s === who)) line = 'That squad has already gone this turn.';
      else chosen = chosen === who ? null : who;
    } else if (who) {
      if (!chosen) line = nameOf(battle(), who.kind) + ': strength ' + who.hp + ' of ' + who.max + '. Tap one of your squads first.';
      else if (!targets(fight, chosen).includes(who)) line = chosen.moved ? 'That squad is too far away to strike.' : 'Too far to strike. Move closer first.';
      else {
        const why = hit(fight, chosen, who).why, s = chosen;
        field.lunge(s, who);
        const { n, gone } = strike(fight, s, who);
        field.pop(who, '−' + n);
        line = gone ? 'They leave the field!' : 'A hit of ' + n + (why.length ? ': ' + why.join(', ') : '') + '.';
        chosen = null; undo = null;
        if (fight.over) return finish();
      }
    } else if (chosen && !chosen.moved && reach(fight, chosen).some((c) => c.x === x && c.y === y)) {
      undo = { s: chosen, x: chosen.x, y: chosen.y };
      move(fight, chosen, x, y);
      if (!targets(fight, chosen).length) { chosen.done = true; chosen = null; }
    } else if (chosen && land(fight, x, y) === 'h') line = 'A hill. A squad standing there is harder to hurt.';
    else chosen = null;
    drawFight();
  }
  async function endTurn() {
    const mine = fight, pause = calm() ? 350 : 620, here = () => mine === fight && page.isConnected;
    chosen = null; undo = null; busyNow = true;
    const foes = foesTurn(mine);
    line = foes.length ? battle().them + (battle().them.startsWith('The ') ? ' are' : ' is') + ' moving…' : 'They have not seen you yet.';
    drawFight();
    await wait(pause);
    for (const s of foes) {
      if (!here()) return;
      if (mine.over || !mine.squads.includes(s)) continue;
      const did = act(mine, s);
      field.show(mine.squads.concat(did.gone ? [did.foe] : []), {});
      if (did.foe) {
        await wait(pause * 0.6);
        if (!here()) return;
        field.lunge(s, did.foe); field.pop(did.foe, '−' + did.n);
        field.show(mine.squads, {});
      }
      await wait(pause);
    }
    if (!here()) return;
    const came = nextTurn(mine);
    busyNow = false;
    line = came.length ? 'Help has arrived! ' + came.length + ' new squads join you.' : '';
    if (mine.over) return finish();
    drawFight();
  }
  async function finish() {
    const mine = fight;
    busyNow = true;
    if (mine.over === 'won') line = 'The field is yours!'; else line = 'Your army has to pull back.';
    drawFight();
    await wait(calm() ? 500 : 1300);
    if (mine !== fight || !page.isConnected) return;
    busyNow = false; line = '';
    go(() => {
      if (mine.over === 'won') { run.won[run.stage] = true; run.points += POINTS.win - POINTS.retry * Math.min(3, run.tries[run.stage]) + POINTS.squad * side(mine, true).length; run.phase = 'won'; } else { run.tries[run.stage]++; run.phase = 'lost'; }
    });
  }

  // ---- the cards ----
  const onward = () => go(() => { run.stage++; run.phase = 'brief'; run.q = null; run.extra = false; run.plan = 0; });
  const askOne = () => {
    // a question this battle has not asked yet, if there is one
    const pool = battle().ask.map((_, i) => i).filter((i) => !run.asked.includes(run.stage + '.' + i)), all = pool.length ? pool : battle().ask.map((_, i) => i);
    const n = all[Math.floor(Math.random() * all.length)];
    run.asked.push(run.stage + '.' + n);
    run.q = { n, order: shuffled(4), picked: null }; run.phase = 'ask';
  };
  const cards = {
    brief() {
      const b = battle();
      fill(label('Battle ' + (run.stage + 1), b.when, b.us + ' against ' + b.them.replace(/^The /, 'the ')), h('h2', { class: 'cv-city' }, b.name), say(b.say), foot(big('Next →', () => go(askOne))));
    },
    ask() {
      const b = battle(), q = b.ask[run.q.n], done = run.q.picked != null, ok = done && run.q.order[run.q.picked] === 0;
      fill(label('Question', b.name, done ? null : 'A right answer brings one more squad'), h('p', { class: 'cv-q' }, q.q),
        h('div', { class: 'cv-answers' }, run.q.order.map((a, k) => h('button', {
          class: 'btn cv-answer' + (done && a === 0 ? ' right' : done && k === run.q.picked ? ' wrong' : ''), disabled: done && a !== 0 && k !== run.q.picked,
          onclick: done ? null : () => go(() => { run.q.picked = k; if (a === 0) { run.extra = true; if (!run.tries[run.stage]) { run.right++; run.points += POINTS.right; } } }),
        }, q.a[a]))),
        done ? h('div', { class: 'cv-why ' + (ok ? 'good' : 'bad') }, h('strong', {}, ok ? 'Right! One more squad joins you. ' : 'Not quite. '), q.why) : null,
        done ? foot(big('Make a plan →', () => go(() => { run.phase = 'plan'; }))) : null);
    },
    plan() {
      const b = battle();
      fill(label('Your plan', b.name, run.extra ? 'You have one extra squad' : null), h('p', { class: 'cv-q' }, b.goal),
        h('div', { class: 'cv-choices' }, b.plans.map((p, i) => h('button', { class: 'btn big cv-choice cm-plan' + (run.plan === i ? ' on' : ''), 'aria-pressed': String(run.plan === i), onclick: () => go(() => { run.plan = i; }) }, p.name, h('small', {}, p.say)))),
        h('p', { class: 'cv-hint' }, b.tip),
        foot(big('To the field →', () => { fight = muster(b, run.plan, run.extra, ease()); chosen = null; undo = null; line = ''; go(() => { run.phase = 'fight'; }); page.scrollIntoView({ block: 'start' }); })));
    },
    fight() {
      const b = battle(), key = (kind) => h('span', { class: 'cm-key' }, h('strong', {}, nameOf(b, kind)), ' beat ' + nameOf(b, KINDS[kind].beats).toLowerCase());
      fill(h('p', { class: 'cm-goal' }, h('strong', {}, 'Goal: '), b.goal), h('div', { class: 'cm-keys' }, key('spear'), key('horse'), key('archer'), h('span', { class: 'cm-key' }, h('strong', {}, 'Friends'), ' beside your target add +1')));
    },
    won() {
      const b = battle(), real = b.plans[run.plan].real;
      fill(label('You did it!', b.name, real ? 'You chose the plan from history' : null), h('h2', { class: 'cv-title' }, 'What really happened'), say(b.truth),
        foot(big(run.stage === BATTLES.length - 1 ? 'One last choice →' : 'Next battle →', onward)));
    },
    lost() {
      const b = battle(), n = run.tries[run.stage];
      fill(label('Pull back', b.name), h('h2', { class: 'cv-title' }, 'Every commander loses sometimes'), say(b.tip),
        h('p', { class: 'muted' }, 'The enemy is more tired now, so the next try is easier.'),
        foot(n >= 3 ? h('button', { class: 'btn big', onclick: onward }, 'Go on without it') : null, big('Try again →', () => go(() => { if (run.extra) run.phase = 'plan'; else askOne(); }))));
    },
    peace() {
      const picked = run.choice;
      fill(label('The last choice', PEACE.when, PEACE.place), h('h2', { class: 'cv-city' }, PEACE.name), say(PEACE.say),
        h('p', { class: 'cv-q' }, PEACE.ask),
        h('div', { class: 'cv-choices cm-three' }, PEACE.pick.map((p) => h('button', { class: 'btn big cv-choice cm-plan' + (picked === p ? ' on' : ''), 'aria-pressed': String(picked === p), onclick: () => go(() => { run.choice = p; }) }, p))),
        picked ? h('div', { class: 'cv-why good' }, h('strong', {}, 'What Ashoka did: '), PEACE.truth) : null,
        picked ? foot(big('Finish the trial →', () => go(() => { run.stage++; }))) : null);
    },
    end() {
      const g = gameOf(app), left = run.done ? run.done.left : g.left, best = Math.max(run.done ? run.done.best : g.trial, run.points);
      fill(label('The trial is over', 'Battles won: ' + run.won.filter(Boolean).length + ' of ' + BATTLES.length),
        h('div', { class: 'cv-end' }, h('div', { class: 'cv-total' }, h('strong', {}, String(run.points)), h('span', {}, 'points')),
          h('div', { class: 'cv-end-text' }, h('h2', { class: 'cv-title' }, titleFor(run.points)), h('p', {}, 'You got ' + run.right + ' of ' + BATTLES.length + ' questions right the first time. Your best is ' + best + ' points.'))),
        h('div', { class: 'row' }, h('button', { class: 'btn big', onclick: () => { run = null; keep(); app.go('game'); } }, 'Back to the games'), h('span', { class: 'grow' }),
          sending ? h('span', { class: 'muted' }, 'Saving your score…') : left > 0 ? big('Play again →', () => go(() => { run = fresh(); })) : h('span', { class: 'muted' }, 'That was your last run for now.')));
    },
  };

  /** Tell the server how the run went: once, whatever happens to the page meanwhile. */
  const send = () => {
    if (run.sent) return;
    run.sent = true; keep();
    const mine = run;
    sending = (async () => {
      try {
        const me = await app.call('gameDone', { game: 'commander', gold: mine.points });
        if (me && me.id) { app.me = me; if (me.game) mine.done = { left: me.game.left, best: me.game.trial }; }
      } catch (e) { toast((e && e.message) || String(e), true); }
      sending = null;
    })();
    sending.then(() => { if (page.isConnected && run === mine) { keep(); draw(); } });
  };
  /** The page before a run: what the game is, or why it cannot be played now. */
  const intro = () => {
    const g = gameOf(app), back = h('button', { class: 'btn big', onclick: () => app.go('game') }, 'Back to the games');
    if (!g.open) return fill(say(lockedSay(g)), h('div', { class: 'row' }, back));
    if (g.left <= 0) return fill(say('You have played all your runs for today. Come back tomorrow!'), g.trial ? h('p', { class: 'cv-best' }, 'Your best: ', h('strong', {}, g.trial + ' points'), ' · ', titleFor(g.trial)) : null, h('div', { class: 'row' }, back));
    fill(say('Lead four armies from ancient history. Then decide what a wise ruler does next.'),
      h('div', { class: 'row' }, h('span', { class: 'chip cv-chip' }, runsSay(g)), g.trial ? h('span', { class: 'chip cv-chip' }, 'Best: ' + g.trial + ' points') : null, h('span', { class: 'grow' }), big('Begin →', () => go(() => { run = fresh(); }))));
  };

  function draw() {
    const names = BATTLES.map((b) => b.name).concat(['Peace']);
    steps.replaceChildren(...names.map((n, i) => h('li', { class: !run ? '' : i < run.stage ? 'done' : i === run.stage ? 'on' : '' }, n)));
    page.classList.toggle('talk', !run || run.phase !== 'fight'); field.fit(); // a smaller picture while there is something to read
    orders.replaceChildren(); orders.hidden = !run || run.phase !== 'fight';
    if (!run) { fight = null; field.open(BATTLES[0]); field.show(muster(BATTLES[0], 0, false).squads); return intro(); }
    if (run.stage >= BATTLES.length) { fight = null; field.open(null); if (run.stage === BATTLES.length) return cards.peace(); send(); return cards.end(); }
    field.open(battle());
    if (run.phase === 'fight') { cards.fight(); return drawFight(); }
    // before a battle the field shows how the two armies would line up
    if (run.phase !== 'won' && run.phase !== 'lost') field.show(muster(battle(), run.plan, run.extra, ease()).squads.filter((s) => run.phase === 'plan' || !s.us));
    cards[run.phase]();
  }
  draw();
  return page;
}
