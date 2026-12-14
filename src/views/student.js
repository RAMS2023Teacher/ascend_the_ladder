// What a student sees: their legend, the quest board, and the character workshop.
import { h, modal, closeModal, toast, busy, ago } from '../ui.js';
import { QUESTS, PARTS } from '../shared/content.js';
import { turning, xpBar, satchel, questOf } from './parts.js';
import { characterSprite } from '../game/models.js';
import { ladder } from './board.js';
import { itemPic } from '../game/items.js';
import { questMap } from './quests.js';

const STATUS = { pending: 'Your teacher is checking it', approved: 'Done!', returned: 'Sent back' };

export function joinPage(app) {
  let team = '';
  const name = h('input', { type: 'text', maxLength: 18, placeholder: 'First name', autocomplete: 'off' });
  const teams = h('div', { class: 'chips' }, app.cfg.teams.map((t) => h('button', { class: 'chip', onclick: (e) => {
    team = t; teams.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === e.target));
  } }, t)));
  return h('div', { class: 'card join' },
    h('h1', {}, 'Welcome, traveler!'),
    h('p', {}, 'Every legend starts at the gates.'),
    h('label', {}, 'What name do you go by?', name),
    h('label', {}, 'Which team are you on?'), teams,
    h('button', { class: 'btn big', onclick: (e) => busy(e.target, async () => {
      app.me = await app.call('join', { name: name.value, team });
      await app.reload();
    }) }, 'Begin my journey'));
}

export function homePage(app) {
  const me = app.me, cfg = app.cfg;
  const rank = cfg.ranks[me.rung];
  const open = me.claims.filter((c) => c.status !== 'approved');
  const done = me.claims.filter((c) => c.status === 'approved').slice(0, 6);
  return h('div', { class: 'cols' },
    h('div', { class: 'card hero' },
      turning(() => app.me.look),
      h('h1', {}, me.name),
      h('p', { class: 'rank-name' }, rank.name),
      h('p', { class: 'muted' }, rank.say),
      xpBar(me, cfg),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: () => app.go('look') }, 'Change my look'),
        h('button', { class: 'btn gold', onclick: () => app.go('quests') }, 'Pick a quest')),
      me.ok ? null : h('p', { class: 'note' }, 'You will appear on the class ladder once your teacher lets you in.')),
    h('div', { class: 'stack' },
      open.length ? h('div', { class: 'card' }, h('h2', {}, 'On the way'), open.map((c) => claimRow(app, c))) : null,
      h('div', { class: 'card' }, h('h2', {}, 'My satchel'), satchel(me.items)),
      h('div', { class: 'card' }, h('h2', {}, 'My adventures'),
        done.length ? done.map((c) => claimRow(app, c)) : h('p', { class: 'muted' }, 'None yet. Finish your classwork, then pick a quest.'))));
}

function claimRow(app, c) {
  const q = questOf(c.quest);
  return h('div', { class: 'claim ' + c.status },
    itemPic(c.quest, 'claim-icon'),
    h('div', { class: 'claim-text' },
      h('strong', {}, q ? q.name : c.note || 'Bonus XP'),
      h('span', { class: 'muted' }, c.status === 'approved' ? ago(c.at) : STATUS[c.status]),
      c.reply ? h('span', { class: 'reply' }, '“' + c.reply + '”') : null),
    c.status === 'approved' ? h('span', { class: 'xp-chip' }, (c.xp > 0 ? '+' : '') + c.xp + ' XP') :
      h('button', { class: 'btn small', onclick: (e) => busy(e.target, async () => { app.me = await app.call('cancel', { id: c.id }); app.render(); }) }, c.status === 'returned' ? 'Clear' : 'Undo'));
}

export function questsPage(app) {
  const waiting = new Set(app.me.claims.filter((c) => c.status === 'pending').map((c) => c.quest));
  const tier = (key, tag, title, list) => h('div', { class: 'tier t' + key },
    h('h2', {}, h('span', { class: 'xp-chip' }, tag), ' ', title),
    list.map((q) => h('button', { class: 'quest' + (waiting.has(q.id) ? ' waiting' : ''), onclick: () => questModal(app, q, waiting.has(q.id)) },
      itemPic(q.id, 'quest-icon'),
      h('span', { class: 'quest-name' }, q.name),
      h('span', { class: 'quest-xp' }, '+' + q.xp + ' XP'),
      waiting.has(q.id) ? h('span', { class: 'quest-mark' }, '⏳') : app.me.items[q.id] ? h('span', { class: 'quest-mark' }, '✓' + (app.me.items[q.id] > 1 ? '×' + app.me.items[q.id] : '')) : null)));
  // the same quests two ways: a map to travel, or a plain list
  const asList = sessionStorage.getItem('ascend.quests') === 'list';
  const pick = (list, label) => h('button', { class: 'btn small' + (asList === list ? ' gold' : ''), onclick: () => { sessionStorage.setItem('ascend.quests', list ? 'list' : 'map'); app.render(); } }, label);
  return h('div', {},
    h('div', { class: 'row lead-row' }, h('p', { class: 'lead' }, 'Finished your classwork? Pick a quest, do it, then tell your teacher.'), pick(false, 'Map'), pick(true, 'List')),
    asList ? h('div', { class: 'tiers' }, ...[[5, 'Short trips'], [10, 'Expeditions'], [20, 'Great journeys']].map(([xp, title]) => tier(xp, xp + ' XP', title, QUESTS.filter((q) => q.xp === xp && !q.kind))),
        tier('d', '3D', 'Digital voyages', QUESTS.filter((q) => q.kind === 'digital')))
      : questMap(app, { waiting, open: (q) => questModal(app, q, waiting.has(q.id)) }));
}

const words = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length;

function questModal(app, q, waiting) {
  const note = h('textarea', { rows: 2, maxLength: 300, placeholder: 'Example: I drew the Nile and labeled five cities. It is in the turn-in bin.' });
  const link = h('input', { type: 'url', placeholder: 'https://…  (only if you made it on a Chromebook)' });
  // every quest ends the same way: one full sentence for the teacher, then send
  const send = (extra) => h('button', { class: 'btn big', onclick: (e) => {
    if (words(note.value) < 4) { toast('Write a full sentence telling your teacher what you did.', true); note.focus(); return; }
    busy(e.target, async () => {
      app.me = await app.call('claim', { quest: q.id, note: [note.value.trim(), ...(extra ? extra() : [])].join(' | '), link: link.value });
      sessionStorage.removeItem('ascend.guide.' + q.id);
      closeModal(); toast('Sent to your teacher!'); app.render();
    });
  } }, 'Send to my teacher');
  const finish = (extra) => [h('label', {}, 'What did you do? Write a full sentence for your teacher.', note), h('label', {}, 'Link (optional)', link), send(extra)];
  const form = waiting
    ? h('p', { class: 'note' }, 'You sent this in. Your teacher is checking it.')
    : q.steps ? guide(q, finish)
      : h('details', { class: 'finish' }, h('summary', { class: 'btn gold' }, 'I finished this!'), finish());
  modal(q.name, h('div', { class: 'quest-detail' },
    h('div', { class: 'quest-top' }, itemPic(q.id, 'quest-big'),
      h('div', {}, h('p', { class: 'do' }, q.do), h('p', { class: 'earn' }, 'Earn ', h('strong', {}, '+' + q.xp + ' XP'), ' and the ', h('strong', {}, q.item)))),
    q.list ? h('ul', { class: 'checklist' }, q.list.map((s) => h('li', {}, s))) : null,
    q.link && !q.steps ? h('a', { class: 'btn', href: q.link, target: '_blank', rel: 'noopener' }, q.linkName + ' ↗') : null,
    form));
}

/** A guided quest: one step on screen at a time. Answers are kept while the tab is open, and go to the teacher with the last sentence. */
function guide(q, finish) {
  const key = 'ascend.guide.' + q.id;
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(key)) || {}; } catch (_) { saved = {}; }
  const answers = saved.answers || {};
  let at = Math.min(saved.at || 0, q.steps.length);
  const keep = () => sessionStorage.setItem(key, JSON.stringify({ at, answers }));
  const box = h('div', { class: 'guide' });
  const last = finish(() => q.steps.filter((st) => st.ask && answers[st.ask]).map((st) => st.ask + ': ' + answers[st.ask]));
  const draw = () => {
    const total = q.steps.length + 1, st = q.steps[at];
    const dots = h('div', { class: 'guide-dots' }, Array.from({ length: total }, (_, i) => h('span', { class: i < at ? 'done' : i === at ? 'on' : '' })), h('small', {}, 'Step ' + (at + 1) + ' of ' + total));
    const back = at ? h('button', { class: 'btn', onclick: () => { at--; keep(); draw(); } }, '← Back') : null;
    if (!st) return box.replaceChildren(dots, h('p', { class: 'guide-say' }, 'Last step! Tell your teacher about it.'), ...last, h('div', { class: 'row' }, back));
    const input = st.ask ? h('input', { type: 'text', maxLength: 120, value: answers[st.ask] || '', placeholder: 'Type your answer', 'aria-label': st.ask }) : null;
    const next = h('button', { class: 'btn gold', onclick: () => {
      if (input && words(input.value) < 1) { toast('Type your answer first.', true); input.focus(); return; }
      at++; keep(); draw();
    } }, 'Next →');
    if (input) { input.oninput = () => { answers[st.ask] = input.value.trim(); keep(); }; input.onkeydown = (e) => { if (e.key === 'Enter') next.click(); }; }
    box.replaceChildren(...[dots, h('p', { class: 'guide-say' }, st.say),
      st.go ? h('a', { class: 'btn gold', href: q.link, target: '_blank', rel: 'noopener' }, q.linkName + ' ↗') : null,
      st.pick ? h('div', { class: 'chips' }, st.pick.map((name) => h('button', { class: 'chip', onclick: () => { input.value = name; input.oninput(); } }, name))) : null,
      input, h('div', { class: 'row' }, back, h('span', { class: 'grow' }), next)].filter(Boolean));
    if (input) input.focus();
  };
  draw();
  return box;
}

const SLOTS = [['skin', 'Skin'], ['hair', 'Hair'], ['hairColor', 'Hair color'], ['face', 'Facial hair'], ['tunic', 'Tunic'], ['hat', 'Hat'], ['hold', 'In hand'], ['cape', 'On my back'], ['swag', 'Swag'], ['aura', 'Aura'], ['pet', 'Pet']];

export function lookPage(app) {
  const me = app.me, cfg = app.cfg;
  const look = Object.assign({}, me.look);
  const page = h('div', { class: 'cols' });
  // one true thing about the real object, for the part picked last
  const fact = h('div', { class: 'fact' });
  const tell = (p) => fact.replaceChildren(...(p && p.note ? [h('strong', {}, p.name), p.note] : ['Parts marked ? have a story. Pick one to read it.']));
  tell();
  const draw = () => {
    const changed = JSON.stringify(look) !== JSON.stringify(app.me.look);
    page.querySelector('.save').disabled = !changed;
    page.querySelectorAll('.part').forEach((b) => b.classList.toggle('on', look[b.dataset.slot] === b.dataset.id));
  };
  const group = ([slot, label]) => h('div', { class: 'group' }, h('h3', {}, label),
    h('div', { class: 'parts' }, PARTS[slot].map((p) => {
      const locked = (p.rank || 0) > me.rung;
      const b = h('button', { class: 'part' + (p.color ? ' swatch' : '') + (locked ? ' locked' : '') + (p.note ? ' has-note' : ''), 'data-slot': slot, 'data-id': p.id, disabled: locked,
        title: locked ? 'Reach ' + cfg.ranks[p.rank].name : p.name, onclick: () => { look[slot] = p.id; tell(p); draw(); } });
      if (p.color) b.append(h('span', { class: 'dot', style: { background: p.color } }));
      else if (p.id !== 'none') {
        // a small picture of this choice on the student's own character, with nothing else in the way
        const plain = { hat: 'none', hold: 'none', cape: 'none', pet: 'none', swag: 'none', aura: 'none' };
        b.append(characterSprite(Object.assign({}, look, plain, { [slot]: p.id }), { scale: 2.6, yaw: -24 }).canvas);
      }
      b.append(h('span', { class: 'part-name' }, p.color ? '' : p.name));
      if (locked) b.append(h('span', { class: 'lock' }, '🔒 ' + cfg.ranks[p.rank].name));
      return b;
    })));
  page.append(
    h('div', { class: 'card hero sticky' }, turning(() => look), h('h1', {}, me.name), h('p', { class: 'rank-name' }, cfg.ranks[me.rung].name),
      h('button', { class: 'btn gold big save', onclick: (e) => busy(e.target, async () => { app.me = await app.call('saveLook', { look }); toast('Saved!'); draw(); }) }, 'Save my look'),
      h('p', { class: 'muted' }, 'Climb the ladder to unlock more.'), fact),
    h('div', { class: 'card' }, SLOTS.map(group)));
  draw();
  return page;
}

export function ladderPage(app) {
  const teams = app.cfg.teams.filter((t) => app.board.people.some((p) => p.team === t));
  let team = (app.me && teams.includes(app.me.team) && app.me.team) || teams[0] || app.cfg.teams[0];
  const host = h('div', { class: 'ladder-box' });
  const side = h('div', { class: 'peek' });
  const pick = (p) => {
    side.replaceChildren(h('div', { class: 'card' }, h('h2', {}, p.name), h('p', { class: 'rank-name' }, app.cfg.ranks[p.rung].name), xpBar(p, app.cfg), satchel(p.items, true)));
  };
  const only = () => app.board.people.filter((p) => p.team === team);
  const view = ladder(host, only(), app.cfg, { me: app.me && app.me.id, onPick: pick, land: app.params.land });
  const tabs = h('div', { class: 'chips' }, teams.map((t) => h('button', { class: 'chip' + (t === team ? ' on' : ''), onclick: (e) => {
    team = t; tabs.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === e.target)); view.update(only());
  } }, t)));
  return h('div', {}, h('div', { class: 'row between' }, tabs, h('span', { class: 'muted' }, 'Tap someone to see their treasures.')), host, side);
}
