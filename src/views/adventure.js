// A quest's own page. Picking a quest on the map (or in the list) comes here: a trail in that road's country
// with one camp per step and the treasure at the far end. The student's character travels a camp further
// each time a step is done, and the last camp is where the sentence for the teacher is written and sent.
import { h, toast, busy, calm } from '../ui.js';
import { QUESTS } from '../shared/content.js';
import { Vox, render, noise } from '../game/voxel.js';
import { buildPalm, tint } from '../game/models.js';
import { itemPic } from '../game/items.js';
import { ROADS, roadOf, traveller, pyramid, house, tent, column, portal } from './quests.js';
import { WONDERS, wonderPic } from '../game/wonders.js';
import { commanderPage } from './commander.js';

const TW = 100, TD = 25, TPITCH = 34;
const words = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length;

/** The trail for road k with n camps. Returns the blocks, where each camp is, and how high its stone stands. */
function buildTrail(k, n) {
  const v = new Vox();
  const camps = Array.from({ length: n }, (_, i) => [Math.round(10 + (i * 78) / (n - 1)), 14 + (i % 2 ? 5 : -4)]);
  const near = (x, z, d) => camps.some(([cx, cz]) => x - cx < d && cx - x < d + 7 && Math.abs(cz - z) < d); // the traveller stands to the left of a camp
  const ground = (x, z) => {
    const back = z < 5 ? (5 - z) * 2 + Math.round(noise(x >> 2, 3, k) * 3) : 0; // hills along the far edge
    if (k === 2) return z < 4 ? back - 2 : -2;
    if (k === 0) return (z < 3 ? back : 0) + (Math.sin(x * 0.22 + z * 0.3) + noise(x >> 2, 8, z >> 2) > 1.45 ? 1 : 0);
    if (k === 3) return back + (noise(x >> 1, 6, z >> 1) > 0.86 ? 1 : 0);
    return back + Math.max(0, Math.round(0.9 + 1.5 * Math.sin(x * 0.12 + 1) * Math.sin(z * 0.2 + 0.5)));
  };
  const flat = new Map(); // level ground around each camp
  if (k !== 2) camps.forEach(([cx, cz]) => { const y = ground(cx, cz); for (let x = cx - 9; x <= cx + 2; x++) for (let z = cz - 2; z <= cz + 3; z++) flat.set(x + ',' + z, y); });
  const top = (x, z) => (flat.has(x + ',' + z) ? flat.get(x + ',' + z) : ground(x, z));
  for (let x = 0; x < TW; x++) for (let z = 0; z < TD; z++) {
    const y = top(x, z), m = noise(x >> 1, 1, z >> 1);
    const low = Math.min(y, z + 1 < TD ? top(x, z + 1) : -3, x + 1 < TW ? top(x + 1, z) : -3, x > 0 ? top(x - 1, z) : -3);
    for (let yy = low; yy <= y; yy++) {
      let c;
      if (k === 2) c = y > -2 ? (yy < y ? '#b3874a' : '#dcc07e') : noise(x >> 2, 5, z) > 0.82 ? '#7cc4dc' : m > 0.55 ? '#3f97c2' : '#3489b6';
      else if (k === 3) c = yy < y ? ((yy & 1) ? '#8f88a6' : '#837c9a') : y > 9 ? '#f4f2fa' : m > 0.8 ? '#c9c3da' : m < 0.15 ? '#aaa3c0' : '#b9b3cf';
      else if (yy < y) c = k === 0 ? ((yy & 1) ? '#c0975a' : '#b3874a') : (yy === y - 1 ? '#8a6238' : '#7a5530');
      else if (k === 0) c = m > 0.9 ? '#ecd39a' : m < 0.1 ? '#d2b572' : '#dcc07e';
      else c = tint(m > 0.85 ? '#9ccb72' : m < 0.12 ? '#7fb060' : '#8fbf6a', 0.94 + y * 0.05);
      v.set(x, yy, z, c);
    }
  }
  if (k === 2) camps.forEach(([cx, cz], i) => { // an island for each camp
    for (let x = cx - 11; x <= cx + 4; x++) for (let z = cz - 4; z <= cz + 4; z++) {
      const d = (x - cx + 3.5) ** 2 / 52 + (z - cz) ** 2 / 14;
      if (d < 1 - noise(x, 9, z) * 0.25) { v.set(x, -1, z, '#e6d29a'); if (d < 0.45) v.set(x, 0, z, (x + z) % 3 ? '#8fbf6a' : '#9ccb72'); }
    }
    if (i % 2 === 0) v.add(buildPalm(i % 4 ? 1 : -1), cx + 2, 0, cz - 3);
  });
  // the way from camp to camp
  for (let s = 0; s < n - 1; s++) {
    const [ax, az] = camps[s], [bx, bz] = camps[s + 1], steps = (bx - ax) * 2;
    for (let t = 0; t <= steps; t++) {
      const x = Math.round(ax + ((bx - ax) * t) / steps), z = Math.round(az + ((bz - az) * t) / steps);
      if (k === 2) { if (t % 4 < 2 && !v.has(x, -1, z)) v.set(x, -2, z, '#e6f6fa'); }
      else for (const dz of [0, 1]) v.set(x, top(x, z + dz), z + dz, k === 3 ? ((x + dz) % 2 ? '#ece8f6' : '#d6d0e6') : k === 0 ? ((x + dz) % 3 ? '#b48a4c' : '#a67c40') : ((x + dz) % 3 ? '#cdb078' : '#bfa068'));
    }
  }
  const height = (i) => (k === 2 ? 1 : top(camps[i][0], camps[i][1]) + 1);
  const hue = ['#e8b93a', '#5fae5a', '#3f8fd0', '#8a5fd0'][k];
  camps.forEach(([cx, cz], i) => {
    const y = height(i), end = i === n - 1;
    v.box(cx - 1, y, cz - 1, 3, end ? 3 : 1, 3, (x, yy, z) => (end && yy === y + 2 ? '#f0c64a' : (x + z) % 2 ? '#c9c2b0' : '#b8b09c'));
    if (!end) { v.box(cx + 1, y + 1, cz - 1, 1, 5, 1, '#6b3f1d'); v.box(cx - 1, y + 4, cz - 1, 2, 2, 1, hue); } // a flag
  });
  // the country around the trail
  const scatter = (count, seed, put, far = 7) => {
    for (let i = 0; i < count; i++) { const x = 3 + Math.floor(noise(i, 1, seed) * (TW - 8)), z = 6 + Math.floor(noise(i, 2, seed) * (TD - 9)); if (!near(x, z, far)) put(x, z, i); }
  };
  if (k === 0) {
    v.add(pyramid(8), 22, 0, 12); v.add(pyramid(6), 66, 0, 9); v.add(pyramid(4), 50, 0, 6);
    scatter(7, 41, (x, z, i) => v.add(buildPalm(i % 2 ? 1 : -1), x, top(x, z) + 1, z));
    scatter(2, 43, (x, z, i) => v.add(tent(i ? '#2a8f8a' : '#6b3fa0'), x, top(x + 3, z + 2) + 1, z), 9);
  } else if (k === 1) {
    scatter(4, 51, (x, z, i) => v.add(house(['#c8643c', '#2a8f8a', '#d19a22', '#6b3fa0'][i], 3 + (i % 2)), x, top(x + 2, z + 2) + 1, z), 9);
    scatter(9, 53, (x, z, i) => v.add(buildPalm(i % 2 ? 1 : -1), x, top(x, z) + 1, z));
    scatter(4, 57, (x, z) => { for (let a = 0; a < 6; a++) for (let b = 0; b < 3; b++) v.set(x + a, top(x + a, z + b) + 1, z + b, a % 2 ? '#e3c14e' : '#d4ad3a'); }, 9);
  } else if (k === 2) {
    scatter(12, 61, (x, z) => { if (!v.has(x, -1, z)) { v.box(x, -2, z, 2, 2, 2, '#8f959b'); v.set(x, 0, z, '#a3a9af'); } }, 10);
    v.box(92, -2, 4, 5, 2, 5, '#8f959b'); v.box(93, 0, 5, 3, 8, 3, (x, y) => (y % 4 < 2 ? '#f4f1e6' : '#c23b2e')); v.box(93, 8, 5, 3, 2, 3, '#ffe27a'); v.box(93, 10, 5, 3, 1, 3, '#c23b2e');
  } else {
    v.add(portal(), 1, top(4, camps[0][1]) + 1, camps[0][1] - 3);
    scatter(10, 73, (x, z, i) => { const y = top(x, z) + 1, c = i % 2 ? '#6fe0ff' : '#a98bff'; v.box(x, y, z, 2, 2, 2, c); v.box(x, y + 2, z, 1, 2 + (i % 3), 1, tint(c, 1.15)); }, 5); // crystals
    scatter(16, 71, (x, z, i) => v.add(column(3 + (i * 3) % 5), x, top(x + 1, z + 1) + 1, z), 5);
  }
  return { v, camps, height };
}

/** The page. It reads the quest from app.quest. */
export function adventurePage(app) {
  const q = QUESTS.find((x) => x.id === app.quest);
  if (!q) { queueMicrotask(() => app.go('quests')); return h('div', {}); }
  if (q.play) return commanderPage(app, q);
  const k = roadOf(q), road = ROADS[k];
  const waiting = app.me.claims.some((c) => c.quest === q.id && c.status === 'pending');
  // every quest is walked the same way: set off, do each part, then tell the teacher
  const steps = [{ start: true, say: q.do, go: !!q.link && !q.steps }]
    .concat(q.steps || (q.list ? q.list.map((say, i) => ({ say, part: 'Part ' + (i + 1) + ' of ' + q.list.length })) : [{ say: 'Go and do your quest. Come back here when it is finished.' }]))
    .concat([{ end: true, say: 'You made it! Tell your teacher what you did.' }]);
  const n = steps.length;

  // where the student is on this quest is kept on this Chromebook, so a quest can be finished another day
  const key = 'ascend.trip.' + app.me.id + '.' + q.id;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch (_) { saved = {}; }
  const answers = saved.answers || {};
  let at = waiting ? n - 1 : Math.max(0, Math.min(saved.at || 0, n - 1)), note = saved.note || '', link = saved.link || '';
  const keep = () => { try { localStorage.setItem(key, JSON.stringify({ at, answers, note, link })); } catch (_) { /* a full or blocked store only loses the bookmark */ } };

  const stage = h('div', { class: 'trail t' + road.id });
  const card = h('div', { class: 'card step-card' });
  const side = h('div', { class: 'trip-side' });
  let travel = () => {};

  const picked = () => { for (const st of steps) if (st.pick && WONDERS[answers[st.ask]]) return answers[st.ask]; return null; };
  const drawSide = () => {
    const name = picked();
    side.replaceChildren(
      name ? h('div', { class: 'card show-card' }, h('h3', {}, name), wonderPic(name), h('p', {}, WONDERS[name][2]))
        : h('div', { class: 'card show-card prize' }, h('h3', {}, 'Your reward'), itemPic(q.id, 'prize-pic'), h('p', {}, h('strong', {}, '+' + q.xp + ' XP'), ' and the ', h('strong', {}, q.item))),
      h('div', { class: 'card log' }, h('h3', {}, 'Quest log'), h('ol', {}, steps.map((st, i) => h('li', { class: i < at || waiting ? 'done' : i === at ? 'on' : '' },
        i < at && !waiting ? h('button', { onclick: () => go(i) }, st.end ? 'Tell your teacher' : st.say) : st.end ? 'Tell your teacher' : st.say)))));
  };
  const go = (to) => { at = to; keep(); travel(at, true); drawCard(); drawSide(); };

  const drawCard = () => {
    const st = steps[at];
    const label = h('div', { class: 'step-label' }, h('span', { class: 'xp-chip' }, at === 0 ? 'Start' : st.end ? 'Treasure' : 'Camp ' + at), st.part ? h('span', {}, st.part) : null, h('span', { class: 'grow' }), h('small', {}, 'Step ' + (at + 1) + ' of ' + n));
    const back = at && !waiting ? h('button', { class: 'btn', onclick: () => go(at - 1) }, '← Back') : null;
    if (waiting) return card.replaceChildren(label, h('p', { class: 'step-say' }, 'Quest sent! Your teacher is checking it.'), h('div', { class: 'row' }, h('button', { class: 'btn gold big', onclick: () => app.go('quests') }, 'Back to the quest map')));
    if (st.end) {
      const text = h('textarea', { rows: 2, maxLength: 300, value: note, placeholder: 'Example: I drew the Nile and labeled five cities. It is in the turn-in bin.', oninput: (e) => { note = e.target.value; keep(); } });
      const url = h('input', { type: 'url', value: link, placeholder: 'https://…  (only if you made it on a Chromebook)', oninput: (e) => { link = e.target.value; keep(); } });
      const send = h('button', { class: 'btn gold big', onclick: (e) => {
        if (words(note) < 4) { toast('Write a full sentence telling your teacher what you did.', true); text.focus(); return; }
        busy(e.target, async () => {
          const extra = steps.filter((s) => s.ask && answers[s.ask]).map((s) => s.ask + ': ' + answers[s.ask]);
          app.me = await app.call('claim', { quest: q.id, note: [note.trim(), ...extra].join(' | '), link });
          try { localStorage.removeItem(key); } catch (_) { /* nothing to clear */ }
          toast('Sent to your teacher!'); app.render();
        });
      } }, 'Send to my teacher');
      card.replaceChildren(label, h('p', { class: 'step-say' }, st.say), h('label', {}, 'What did you do? Write a full sentence for your teacher.', text), h('label', {}, 'Link (optional)', url), h('div', { class: 'row' }, back, h('span', { class: 'grow' }), send));
      return text.focus({ preventScroll: true });
    }
    const input = st.ask ? h('input', { type: 'text', maxLength: 120, value: answers[st.ask] || '', placeholder: 'Type your answer', 'aria-label': st.ask }) : null;
    const next = h('button', { class: 'btn gold big', onclick: () => {
      if (input && words(input.value) < 1) { toast('Type your answer first.', true); input.focus(); return; }
      go(at + 1);
    } }, st.start ? 'Set off →' : input ? 'Next camp →' : 'Done! Next camp →');
    if (input) {
      input.oninput = () => { answers[st.ask] = input.value.trim(); keep(); if (st.pick) drawSide(); };
      input.onkeydown = (e) => { if (e.key === 'Enter') next.click(); };
    }
    card.replaceChildren(...[label, st.part ? h('p', { class: 'step-why' }, q.do) : null, h('p', { class: 'step-say' }, st.say),
      st.go ? h('a', { class: 'btn', href: q.link, target: '_blank', rel: 'noopener' }, q.linkName + ' ↗') : null,
      st.pick ? h('div', { class: 'chips' }, st.pick.map((name) => h('button', { class: 'chip' + (answers[st.ask] === name ? ' on' : ''), onclick: () => { input.value = name; input.oninput(); drawCard(); } }, name))) : null,
      input, h('div', { class: 'row' }, back, h('span', { class: 'grow' }), next)].filter(Boolean));
    if (input) input.focus({ preventScroll: true });
  };

  // the trail is drawn to fit the page, and again if the page changes width
  let last = 0, timer = 0, trip = 0;
  const draw = () => {
    const width = stage.clientWidth;
    if (!width || width === last) return;
    last = width;
    const scale = width / TW, { v, camps, height } = buildTrail(k, n);
    const r = render(v, { scale, yaw: 0, pitch: TPITCH, grain: 0.04, pad: 0 });
    r.canvas.className = 'trail-land';
    const layer = h('div', { class: 'qmap-layer' + (calm() ? ' calm' : ''), style: { fontSize: scale + 'px' } });
    const spot = (i, up = 0) => r.at(camps[i][0] + 0.5, height(i) + (i === n - 1 ? 3 : 1) + up, camps[i][1] + 0.5);
    const { mover, board } = traveller(app.me.look, scale * 1.25);
    board(k);
    const stand = (i) => { const p = r.at(camps[i][0] - 6, height(i) + (k === 2 ? -2.4 : 0), camps[i][1] + 1.5); mover.style.left = p[0] + 'px'; mover.style.top = p[1] + 'px'; };
    const tags = camps.map((_, i) => {
      const p = spot(i, i === n - 1 ? 0 : 6);
      return h('div', { class: 'camp-tag', style: { left: p[0] + 'px', top: p[1] + 'px' } }, i === n - 1 ? itemPic(q.id, 'trail-prize') : null, h('span', {}));
    });
    const mark = () => tags.forEach((t, i) => { t.className = 'camp-tag' + (i === n - 1 ? ' end' : '') + (i < at || waiting ? ' done' : i === at ? ' on' : ''); t.lastChild.textContent = i === n - 1 ? '' : i < at || waiting ? '✓' : i === 0 ? 'Start' : String(i); });
    travel = (i, moving) => {
      mark();
      if (!moving || calm()) { mover.style.transitionDuration = '0s'; return stand(i); }
      mover.style.transitionDuration = '1.1s'; mover.classList.add('going'); stand(i);
      clearTimeout(trip); trip = setTimeout(() => mover.classList.remove('going'), 1150);
    };
    layer.append(...tags, mover);
    stage.replaceChildren(r.canvas, layer);
    travel(at, false);
  };
  const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(draw, 150); });
  ro.observe(stage);
  requestAnimationFrame(draw);

  drawCard(); drawSide();
  return h('div', { class: 'adventure' + (calm() ? ' calm' : '') },
    h('div', { class: 'row trip-head' },
      h('button', { class: 'btn', onclick: () => app.go('quests') }, '← Quest map'),
      itemPic(q.id, 'trip-icon'), h('h1', {}, q.name), h('span', { class: 'grow' }),
      h('span', { class: 'road-sign r' + road.id + ' inline' }, h('span', { class: 'road-xp' }, '+' + q.xp + ' XP'), h('span', { class: 'road-name' }, road.name, h('small', {}, road.by)))),
    stage,
    h('div', { class: 'trip-body' }, card, side));
}
