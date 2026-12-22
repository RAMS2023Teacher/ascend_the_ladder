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
  let section = '';
  const name = h('input', { type: 'text', maxLength: 18, placeholder: 'First name', autocomplete: 'off' });
  const list = app.sections || [];
  const classes = h('div', { class: 'chips' }, list.map((s) => h('button', { class: 'chip', onclick: (e) => {
    section = s.id; classes.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === e.currentTarget));
  } }, s.name, h('small', {}, ' ' + s.teacher))));
  if (!list.length) return h('div', { class: 'card join' }, h('h1', {}, 'Almost there'), h('p', {}, 'Ask your teacher to add you to the ladder.'));
  return h('div', { class: 'card join' },
    h('h1', {}, 'Welcome, traveler!'),
    h('p', {}, 'Every legend starts at the gates.'),
    h('label', {}, 'What name do you go by?', name),
    h('label', {}, 'Which class are you in?'), classes,
    h('button', { class: 'btn big', onclick: (e) => busy(e.target, async () => {
      app.me = await app.call('join', { name: name.value, section });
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
      me.game ? h('div', { class: 'card game-card' }, h('h2', {}, 'Caravan'),
        me.game.open ? h('p', {}, 'Lead a caravan down the Silk Road.' + (me.game.tickets ? ' You have ' + me.game.tickets + (me.game.tickets === 1 ? ' ticket.' : ' tickets.') : '') + (me.game.best ? ' Your best: ' + me.game.best + ' gold.' : '')) : h('p', { class: 'muted' }, 'A trading game. ' + (me.game.need ? 'It unlocks when you reach ' + me.game.need + '.' : me.game.how === 'quest' ? 'You get a ticket each time your teacher approves a quest.' : 'Your teacher gives out tickets to play.')),
        me.game.open ? h('button', { class: 'btn gold', onclick: () => app.go('game') }, 'Play') : null) : null,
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

/** A student tells the teacher about a bug, or suggests something to add. */
export function feedbackModal(app) {
  let kind = 'idea';
  const text = h('textarea', { rows: 4, maxLength: 400, placeholder: 'What happened? Or what should we add?' });
  const kinds = h('div', { class: 'chips' }, [['idea', 'I have an idea'], ['bug', 'Something is broken']].map(([id, label]) => h('button', { class: 'chip' + (id === kind ? ' on' : ''), onclick: (e) => {
    kind = id; kinds.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === e.target));
  } }, label)));
  modal('Feedback', h('div', { class: 'form' }, kinds, h('label', {}, 'Tell us in a sentence or two', text),
    h('button', { class: 'btn gold big', onclick: (e) => busy(e.target, async () => { await app.call('feedback', { kind, text: text.value }); closeModal(); toast('Thank you! Your teacher will read it.'); }) }, 'Send')));
}

export function questsPage(app) {
  const waiting = new Set(app.me.claims.filter((c) => c.status === 'pending').map((c) => c.quest));
  const open = (q) => { app.quest = q.id; app.go('quest'); }; // each quest has its own page: adventure.js
  const tier = (key, tag, title, list) => h('div', { class: 'tier t' + key },
    h('h2', {}, h('span', { class: 'xp-chip' }, tag), ' ', title),
    list.map((q) => h('button', { class: 'quest' + (waiting.has(q.id) ? ' waiting' : ''), onclick: () => open(q) },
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
      : questMap(app, { waiting, open }));
}

const SLOTS = [['skin', 'Skin'], ['hair', 'Hair'], ['hairColor', 'Hair color'], ['face', 'Facial hair'], ['tunic', 'Tunic'], ['hat', 'Hat'], ['hold', 'In hand'], ['cape', 'On my back'], ['swag', 'Swag'], ['aura', 'Aura'], ['pet', 'Pet']];

export function lookPage(app) {
  const me = app.me, cfg = app.cfg;
  // A look saves itself: a few seconds after the last pick, when the page is left, or at once with the button.
  // Until the server has it, it is kept in `app.draft`, so a redraw or a failed save does not lose it.
  const call = app.call, look = Object.assign({}, me.look, app.draft);
  const page = h('div', { class: 'cols' });
  const state = h('p', { class: 'muted save-state', role: 'status' });
  let timer = 0, saving = false;
  const dirty = () => JSON.stringify(look) !== JSON.stringify(app.me.look);
  const save = async () => {
    clearTimeout(timer);
    if (saving || app.call !== call || !dirty()) return;
    saving = true; draw();
    const sent = JSON.stringify(look);
    let failed = '';
    try {
      const saved = await call('saveLook', { look: JSON.parse(sent) });
      if (app.call !== call) return; // a teacher left Student view meanwhile
      app.me = saved;
      const card = app.board.people.find((p) => p.id === saved.id);
      if (card) card.look = saved.look; // the Ladder page shows it too
      if (JSON.stringify(app.draft) === sent) app.draft = null;
      if (JSON.stringify(look) === sent) Object.assign(look, saved.look);
    } catch (e) { failed = e.message || String(e); toast('Your look was not saved: ' + failed, true); }
    saving = false; draw();
    if (failed) state.textContent = 'Not saved yet. Press the button to try again.';
    else if (dirty()) { if (page.isConnected) later(); else save(); } // something was picked while this was on its way
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(save, 3000); };
  const onHide = () => { if (document.hidden) save(); };
  document.addEventListener('visibilitychange', onHide);
  app.leaving = () => { document.removeEventListener('visibilitychange', onHide); save(); };
  // one true thing about the real object, for the part picked last
  const fact = h('div', { class: 'fact' });
  const tell = (p) => fact.replaceChildren(...(p && p.note ? [h('strong', {}, p.name), p.note] : ['Parts marked ? have a story. Pick one to read it.']));
  tell();
  const draw = () => {
    const changed = dirty();
    page.querySelector('.save').disabled = !changed || saving;
    state.textContent = saving ? 'Saving…' : changed ? 'Not saved yet…' : 'Saved. The class board catches up in about a minute.';
    page.querySelectorAll('.part').forEach((b) => b.classList.toggle('on', look[b.dataset.slot] === b.dataset.id));
  };
  const group = ([slot, label]) => h('div', { class: 'group' }, h('h3', {}, label),
    h('div', { class: 'parts' }, PARTS[slot].map((p) => {
      const locked = (p.rank || 0) > me.rung;
      const b = h('button', { class: 'part' + (p.color ? ' swatch' : '') + (locked ? ' locked' : '') + (p.note ? ' has-note' : ''), 'data-slot': slot, 'data-id': p.id, disabled: locked,
        title: locked ? 'Reach ' + cfg.ranks[p.rank].name : p.name, onclick: () => { look[slot] = p.id; app.draft = Object.assign({}, look); tell(p); draw(); later(); } });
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
      h('button', { class: 'btn gold big save', onclick: save }, 'Save my look'), state,
      h('p', { class: 'muted' }, 'Climb the ladder to unlock more.'), fact),
    h('div', { class: 'card' }, SLOTS.map(group)));
  draw();
  if (dirty()) later(); // picked earlier, but the save did not go through
  return page;
}

export function ladderPage(app) {
  const secs = app.board.sections.filter((s) => app.board.people.some((p) => p.section === s.id));
  let section = (app.me && secs.some((s) => s.id === app.me.section) && app.me.section) || (secs[0] || { id: '' }).id;
  const host = h('div', { class: 'ladder-box' });
  const side = h('div', { class: 'peek' });
  const pick = (p) => {
    side.replaceChildren(h('div', { class: 'card' }, h('h2', {}, p.name), h('p', { class: 'rank-name' }, app.cfg.ranks[p.rung].name), xpBar(p, app.cfg), satchel(p.items, true)));
  };
  const only = () => app.board.people.filter((p) => p.section === section);
  const view = ladder(host, only(), app.cfg, { me: app.me && app.me.id, onPick: pick, land: app.params.land || (app.cfg.display && app.cfg.display.land) });
  const tabs = h('div', { class: 'chips' }, secs.map((s) => h('button', { class: 'chip' + (s.id === section ? ' on' : ''), onclick: (e) => {
    section = s.id; tabs.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === e.currentTarget)); view.update(only());
  } }, s.name)));
  // what the page holds may be from when it was opened: ask for today's looks and ranks
  const call = app.call;
  call('board').then((next) => {
    if (app.call !== call) return;
    const old = JSON.stringify(only());
    app.board = next;
    if (host.isConnected && JSON.stringify(only()) !== old) view.update(only());
  }).catch(() => { /* the ladder already on the page will do */ });
  return h('div', {}, h('div', { class: 'row between' }, tabs, h('span', { class: 'muted' }, 'Tap someone to see their treasures.')), host, side);
}
