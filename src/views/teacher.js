// The teacher's pages: answer requests, look after the roster, set the game up.
import { h, modal, closeModal, toast, busy, ago, loading } from '../ui.js';
import { QUESTS } from '../shared/content.js';
import { questOf } from './parts.js';
import { itemPic } from '../game/items.js';
import { LANDS } from '../game/lands/index.js';

export function teacherPage(app) {
  const box = h('div', {});
  let tab = app.teacherTab || 'requests', data = null;
  const load = async () => { data = await app.call('teacher'); app.cfg = data.cfg || app.cfg; app.waiting = data.pending.length; draw(); };
  // Requests the teacher has already decided but the server has not yet answered for. They leave the page at once,
  // so reviewing never waits; the answers are sent one after another behind the scenes.
  const sent = new Set();
  const saving = h('div', { class: 'saving', hidden: true });
  const showSaving = () => { saving.hidden = !sent.size; saving.textContent = 'Saving ' + sent.size + (sent.size === 1 ? ' decision…' : ' decisions…'); };
  const warn = (e) => { if (sent.size) { e.preventDefault(); e.returnValue = ''; } };
  window.addEventListener('beforeunload', warn);
  const keep = (d) => { data = Object.assign({}, data, d); data.pending = data.pending.filter((c) => !sent.has(c.id)); app.waiting = data.pending.length; app.stale = true; };
  const take = (d) => { keep(d); draw(); };
  // What the teacher has typed into a request but not sent, so a redraw never loses it; and the requests now on the page.
  const drafts = new Map();
  let shown = '';
  const same = () => tab === 'requests' && shown === data.pending.map((c) => c.id).join();
  const decide = (c, ok, xp, reply, card) => {
    sent.add(c.id); drafts.delete(c.id); showSaving();
    data.pending = data.pending.filter((x) => x.id !== c.id); app.waiting = data.pending.length;
    if (card && data.pending.length) { card.remove(); shown = data.pending.map((x) => x.id).join(); drawTabs(); app.bar(); } else draw();
    app.call('decide', { id: c.id, ok, xp, reply }).then((d) => {
      sent.delete(c.id); showSaving(); keep(d);
      if (same()) { drawTabs(); app.bar(); } else draw(); // nothing new to show: leave the page as it is
    }, (err) => {
      sent.delete(c.id); showSaving();
      toast(c.name + '’s request was not saved: ' + err.message, true);
      load().catch(() => {});
    });
  };

  const tabsBox = h('div', {});
  const drawTabs = () => {
    const newcomers = data.people.filter((p) => !p.ok && p.role !== 'teacher').length;
    tabsBox.replaceChildren(h('div', { class: 'chips tabs' }, [['requests', 'Requests' + (data.pending.length ? ' (' + data.pending.length + ')' : '')], ['students', 'Students' + (newcomers ? ' (' + newcomers + ' new)' : '')], ['feedback', 'Feedback' + ((data.feedback || []).length ? ' (' + data.feedback.length + ')' : '')], ['setup', 'Setup']]
      .map(([id, label]) => h('button', { class: 'chip' + (tab === id ? ' on' : ''), onclick: () => { tab = id; draw(); } }, label)), saving));
  };
  const draw = () => {
    app.teacherTab = tab;
    app.bar();
    drawTabs();
    box.replaceChildren(tabsBox, tab === 'requests' ? requests() : tab === 'students' ? students() : tab === 'feedback' ? feedback() : setup());
  };

  const requests = () => {
    if (!data.pending.length) return h('div', { class: 'card' }, h('h2', {}, 'All caught up'), h('p', { class: 'muted' }, 'When a student finishes a quest, it shows up here for you to approve.'));
    shown = data.pending.map((c) => c.id).join();
    const all = data.pending.slice();
    const approveAll = all.length > 1 ? h('div', { class: 'row' }, h('span', { class: 'grow' }),
      h('button', { class: 'btn', onclick: () => { if (confirm('Approve all ' + all.length + ' requests with the XP and notes shown?')) all.forEach((c) => { const d = drafts.get(c.id) || {}; decide(c, true, Number(d.xp != null ? d.xp : c.xp), d.reply || ''); }); } }, 'Approve all ' + all.length)) : null;
    return h('div', { class: 'stack' }, approveAll, data.pending.map((c) => {
      const q = questOf(c.quest);
      const [said, ...more] = String(c.note).split(' | '); // a guided quest sends its answers after the student's sentence
      const draft = drafts.get(c.id) || {};
      const xp = h('input', { type: 'number', class: 'xp-in', value: draft.xp != null ? draft.xp : c.xp, min: 0, max: 100, 'aria-label': 'XP' });
      const reply = h('input', { type: 'text', maxLength: 200, placeholder: 'A note for ' + c.name + ' (optional)', value: draft.reply || '' });
      xp.oninput = reply.oninput = () => drafts.set(c.id, { xp: xp.value, reply: reply.value });
      const send = (ok) => () => decide(c, ok, Number(xp.value), reply.value, card);
      const card = h('div', { class: 'card request' },
        h('div', { class: 'row between' }, h('h2', {}, c.name, h('span', { class: 'muted' }, ' · ' + c.team)), h('span', { class: 'muted' }, ago(c.at))),
        h('p', {}, itemPic(c.quest, 'quest-icon'), ' ', h('strong', {}, q.name), ' ', h('span', { class: 'muted' }, q.do)),
        h('p', { class: 'said' }, '“' + said + '”'),
        more.length ? h('ul', { class: 'said-more' }, more.map((m) => { const at = m.indexOf(': '); return h('li', {}, at > 0 ? h('strong', {}, m.slice(0, at + 1)) : null, at > 0 ? m.slice(at + 1) : m); })) : null,
        c.link ? h('p', {}, h('a', { href: c.link, target: '_blank', rel: 'noopener' }, 'Open their work ↗')) : null,
        reply,
        h('div', { class: 'row' }, h('button', { class: 'btn gold', onclick: send(true) }, 'Approve'), xp, h('span', {}, 'XP'), h('span', { class: 'grow' }),
          h('button', { class: 'btn', onclick: send(false) }, 'Send back')));
      return card;
    }));
  };

  // what students wrote in: bugs and ideas
  const feedback = () => {
    const list = data.feedback || [];
    if (!list.length) return h('div', { class: 'card' }, h('h2', {}, 'No feedback yet'), h('p', { class: 'muted' }, 'Students can press Feedback at the top of their page to report a bug or suggest an idea. It shows up here.'));
    return h('div', { class: 'stack' }, list.map((f) => h('div', { class: 'card feedback' },
      h('div', { class: 'row' }, h('span', { class: 'kind ' + f.kind }, f.kind === 'bug' ? 'Bug' : 'Idea'), h('strong', {}, f.name), h('span', { class: 'muted' }, f.team + ' · ' + ago(f.at)), h('span', { class: 'grow' }),
        h('button', { class: 'btn small', onclick: (e) => busy(e.target, async () => take(await app.call('feedbackDone', { id: f.id }))) }, 'Done')),
      h('p', { class: 'said' }, f.text))));
  };

  let teamFilter = '';
  const picked = new Set(); // students ticked in the table, to move to a team together
  const students = () => {
    const teams = data.cfg ? data.cfg.teams : app.cfg.teams;
    const list = data.people.filter((p) => !teamFilter || p.team === teamFilter).sort((a, b) => (a.role === b.role ? b.xp - a.xp || (a.name < b.name ? -1 : 1) : a.role === 'teacher' ? 1 : -1));
    const fresh = list.filter((p) => !p.ok && p.role !== 'teacher');
    const filter = h('div', { class: 'chips' }, ['', ...teams].map((t) => h('button', { class: 'chip' + (teamFilter === t ? ' on' : ''), onclick: () => { teamFilter = t; draw(); } }, t || 'Everyone')));
    const rows = list.filter((p) => p.ok || p.role === 'teacher');
    const kids = rows.filter((p) => p.role !== 'teacher');
    for (const id of [...picked]) if (!rows.some((p) => p.id === id)) picked.delete(id);
    const bulk = h('div', { class: 'row bulk' });
    const drawBulk = () => {
      bulk.hidden = !picked.size;
      const to = h('select', { 'aria-label': 'Team to move to' }, teams.map((t) => h('option', { value: t }, t)));
      bulk.replaceChildren(h('strong', {}, picked.size + ' selected'), h('span', {}, 'Move to'), to,
        h('button', { class: 'btn small gold', onclick: (e) => busy(e.target, async () => { const n = picked.size, d = await app.call('movePeople', { ids: [...picked], team: to.value }); picked.clear(); take(d); toast(n + ' moved to ' + to.value); }) }, 'Move'),
        h('button', { class: 'btn small', onclick: () => { picked.clear(); draw(); } }, 'Clear'));
    };
    const all = h('input', { type: 'checkbox', 'aria-label': 'Select everyone shown', checked: rows.length > 0 && rows.every((p) => picked.has(p.id)), onchange: (e) => { rows.forEach((p) => (e.target.checked ? picked.add(p.id) : picked.delete(p.id))); draw(); } });
    drawBulk();
    const row = (p) => h('tr', { class: p.role === 'teacher' ? 'is-teacher' : '' },
      h('td', { class: 'tick' }, h('input', { type: 'checkbox', 'aria-label': 'Select ' + p.name, checked: picked.has(p.id), onchange: (e) => { if (e.target.checked) picked.add(p.id); else picked.delete(p.id); all.checked = rows.every((x) => picked.has(x.id)); drawBulk(); } })),
      h('td', {}, h('strong', {}, p.name), h('div', { class: 'muted small' }, p.email)),
      h('td', {}, p.team),
      h('td', {}, p.role === 'teacher' ? 'Teacher' : app.cfg.ranks[p.rung].name),
      h('td', { class: 'num' }, p.role === 'teacher' ? '' : p.xp),
      h('td', { class: 'acts' },
        p.role === 'teacher' ? null : h('button', { class: 'btn small gold', onclick: () => paperQuests(p, kids) }, 'Quests'),
        p.role === 'teacher' ? null : h('button', { class: 'btn small', onclick: () => giveXP(p) }, 'Give XP'),
        h('button', { class: 'btn small', onclick: () => editPerson(p, teams) }, 'Edit')));
    return h('div', { class: 'stack' },
      fresh.length ? h('div', { class: 'card' }, h('h2', {}, 'Waiting to be let in'),
        h('p', { class: 'muted' }, 'These students typed their own name. They are hidden from the ladder until you let them in.'),
        fresh.map((p) => h('div', { class: 'row line' }, h('strong', {}, p.name), h('span', { class: 'muted' }, p.email + ' · ' + p.team), h('span', { class: 'grow' }),
          h('button', { class: 'btn small gold', onclick: (e) => busy(e.target, async () => take(await app.call('savePerson', { id: p.id, ok: true }))) }, 'Let in'),
          h('button', { class: 'btn small', onclick: () => editPerson(p, teams) }, 'Edit')))) : null,
      h('div', { class: 'card' }, h('div', { class: 'row between' }, filter, h('button', { class: 'btn', onclick: () => addPeople(teams) }, 'Add students')),
        bulk,
        h('table', { class: 'table' }, h('thead', {}, h('tr', {}, h('th', { class: 'tick' }, all), ['Name', 'Team', 'Rank', 'XP', ''].map((t) => h('th', {}, t)))), h('tbody', {}, rows.map(row)))));
  };

  // Quests a student already finished on paper: tick them, and each becomes an approved quest with its XP and treasure.
  const paperQuests = (p, order) => {
    const ticks = new Set();
    const sum = h('strong', {}, '+0 XP');
    const box = (q) => {
      const done = p.items[q.id];
      return h('label', { class: 'check paper' + (done ? ' done' : '') },
        h('input', { type: 'checkbox', checked: !!done, disabled: !!done, onchange: (e) => { if (e.target.checked) ticks.add(q.id); else ticks.delete(q.id); sum.textContent = '+' + QUESTS.filter((x) => ticks.has(x.id)).reduce((n, x) => n + x.xp, 0) + ' XP'; } }),
        itemPic(q.id, 'quest-icon'), h('span', { class: 'grow' }, q.name), done ? h('span', { class: 'muted small' }, 'done') : null);
    };
    const group = (key, title, list) => h('div', { class: 'tier t' + key }, h('h2', {}, title), list.map(box));
    const at = order.findIndex((x) => x.id === p.id), next = order[at + 1];
    const save = (then) => (e) => busy(e.target, async () => {
      if (ticks.size) { take(await app.call('awardQuests', { person: p.id, quests: [...ticks] })); toast(p.name + ': ' + sum.textContent); }
      closeModal();
      if (then) paperQuests(data.people.find((x) => x.id === then.id) || then, order);
    });
    modal('Quests ' + p.name + ' has finished', h('div', {},
      h('p', { class: 'muted' }, 'Tick each quest done on paper. Saving gives the XP and the treasure, and marks it done for ' + p.name + '. ', h('strong', {}, p.name + ' has ' + p.xp + ' XP now.')),
      h('div', { class: 'tiers paper-tiers' }, [[5, '5 XP'], [10, '10 XP'], [20, '20 XP']].map(([xp, title]) => group(xp, title, QUESTS.filter((q) => q.xp === xp && !q.kind))), group('d', 'Digital', QUESTS.filter((q) => q.kind === 'digital'))),
      h('div', { class: 'row paper-foot' }, sum, h('span', { class: 'grow' }),
        h('button', { class: 'btn', onclick: save(null) }, 'Save'),
        next ? h('button', { class: 'btn gold', onclick: save(next) }, 'Save, then ' + next.name + ' →') : null)), { class: 'wide' });
  };

  const giveXP = (p) => {
    const quest = h('select', {}, h('option', { value: '' }, 'Bonus XP (no quest)'), QUESTS.map((q) => h('option', { value: q.id }, q.xp + ' XP · ' + q.name)));
    const xp = h('input', { type: 'number', value: 5, min: -500, max: 500 });
    const note = h('input', { type: 'text', maxLength: 200, placeholder: 'What for? (optional)' });
    quest.addEventListener('change', () => { const q = questOf(quest.value); if (q) xp.value = q.xp; });
    modal('Give XP to ' + p.name, h('div', { class: 'form' },
      h('label', {}, 'For', quest), h('label', {}, 'XP', xp), h('label', {}, 'Note', note),
      h('p', { class: 'muted' }, 'Picking a quest also puts its treasure in their satchel. A negative number takes XP away.'),
      h('button', { class: 'btn gold big', onclick: (e) => busy(e.target, async () => { take(await app.call('award', { person: p.id, quest: quest.value, xp: Number(xp.value), note: note.value })); closeModal(); toast('Done!'); }) }, 'Give XP')));
  };

  const editPerson = (p, teams) => {
    const name = h('input', { type: 'text', value: p.name, maxLength: 18 });
    const team = h('select', {}, teams.map((t) => h('option', { value: t, selected: t === p.team }, t)));
    const role = h('select', {}, h('option', { value: 'student', selected: p.role !== 'teacher' }, 'Student'), h('option', { value: 'teacher', selected: p.role === 'teacher' }, 'Teacher'));
    modal('Edit ' + p.name, h('div', { class: 'form' },
      h('label', {}, 'Name on the ladder', name), h('label', {}, 'Team', team),
      app.owner ? h('label', {}, 'Role', role) : null,
      h('div', { class: 'row between' },
        h('button', { class: 'btn danger', onclick: (e) => { if (confirm('Remove ' + p.name + ' from the ladder?')) busy(e.target, async () => { take(await app.call('removePerson', { id: p.id })); closeModal(); }); } }, 'Remove'),
        h('button', { class: 'btn gold', onclick: (e) => busy(e.target, async () => { take(await app.call('savePerson', Object.assign({ id: p.id, name: name.value, team: team.value }, app.owner ? { role: role.value } : {}))); closeModal(); }) }, 'Save'))));
  };

  const addPeople = (teams) => {
    const team = h('select', {}, teams.map((t) => h('option', { value: t }, t)));
    const text = h('textarea', { rows: 7, placeholder: 'Sadie, sadie@school.org, 20\nBode, bode@school.org' });
    const courses = h('select', {}, h('option', { value: '' }, 'Loading your classes…'));
    app.call('courses').then((list) => courses.replaceChildren(h('option', { value: '' }, list.length ? 'Choose a class' : 'No classes found'), ...list.map((c) => h('option', { value: c.id }, c.name))),
      (e) => courses.replaceChildren(h('option', { value: '' }, 'Could not load classes: ' + e.message)));
    const done = (d) => { take(d); closeModal(); toast(d.added + ' added' + (d.skipped ? ', ' + d.skipped + ' skipped (already here or no email)' : '')); };
    modal('Add students', h('div', { class: 'form' },
      h('label', {}, 'Put them on', team),
      h('h3', {}, 'From Google Classroom'),
      h('div', { class: 'row' }, courses, h('button', { class: 'btn gold', onclick: (e) => { if (courses.value) busy(e.target, async () => done(await app.call('importCourse', { course: courses.value, team: team.value }))); } }, 'Import')),
      h('h3', {}, 'Or paste a list'),
      h('p', { class: 'muted' }, 'One student per line: name, school email, and (if they have some) the XP they already earned on the paper ladder.'),
      text,
      h('button', { class: 'btn gold', onclick: (e) => busy(e.target, async () => done(await app.call('addPeople', { text: text.value, team: team.value }))) }, 'Add these students')));
  };

  const setup = () => {
    const cfg = app.cfg;
    const mins = cfg.ranks.map((r, i) => h('input', { type: 'number', value: r.min, min: 0, disabled: i === 0, class: 'xp-in' }));
    const teams = h('input', { type: 'text', value: cfg.teams.join(', ') });
    const open = h('input', { type: 'checkbox', checked: cfg.openJoin });
    const shown = cfg.display || { team: '', land: '' };
    const showTeam = h('select', {}, h('option', { value: '' }, 'Each team in turn'), cfg.teams.map((t) => h('option', { value: t, selected: t === shown.team }, 'Stay on ' + t)));
    const showLand = h('select', {}, h('option', { value: '' }, 'A new land each night'), LANDS.map((l) => h('option', { value: l.id, selected: l.id === shown.land }, 'Stay in ' + l.name)));
    showTeam.onchange = showLand.onchange = (e) => busy(e.target, async () => {
      const r = await app.call('saveSetup', { display: { team: showTeam.value, land: showLand.value } });
      app.cfg = r.cfg; data.cfg = r.cfg; app.stale = true; toast('Saved! The display follows within a minute.');
    });
    return h('div', { class: 'stack' },
      h('div', { class: 'card' }, h('h2', {}, 'The class display'),
        h('p', {}, 'For the monitor on the wall. It shows one team at a time, takes turns between teams, and refreshes itself.'),
        h('div', { class: 'row' }, h('button', { class: 'btn gold', onclick: () => app.go('display') }, 'Open the display'), h('span', { class: 'muted' }, 'Press F11 for full screen, M to turn movement on or off, T for the next team, L for the next land, Esc to come back.')),
        h('div', { class: 'row show-picks' }, h('label', {}, 'Team', showTeam), h('label', {}, 'Land', showLand)),
        h('p', { class: 'muted small' }, 'These two choices are for every screen showing the display, and the same choices appear on the display itself when you move the mouse. To start the monitor straight on the display, add ?view=display to the end of the app link.')),
      h('div', { class: 'card' }, h('h2', {}, 'XP for each rung'),
        h('div', { class: 'rungs' }, cfg.ranks.map((r, i) => h('label', { class: 'rung' }, h('span', {}, r.name), mins[i])).reverse()),
        h('h2', {}, 'Teams'), h('label', {}, 'Names, separated by commas', teams),
        h('label', { class: 'check' }, open, ' Students can join by themselves (you approve their name before it shows)'),
        h('button', { class: 'btn gold', onclick: (e) => busy(e.target, async () => {
          const r = await app.call('saveSetup', { mins: mins.map((m) => Number(m.value)), teams: teams.value.split(','), openJoin: open.checked });
          app.cfg = r.cfg; data.cfg = r.cfg; app.stale = true; toast('Saved!'); draw();
        }) }, 'Save setup')),
      app.demo ? h('div', { class: 'card' }, h('h2', {}, 'Demo'), h('p', { class: 'muted' }, 'This is demo mode: the students are made up and everything is kept in this browser.'),
        h('button', { class: 'btn', onclick: () => { app.demo.reset(); location.reload(); } }, 'Start the demo over')) : null);
  };

  box.append(loading('Opening the record room'));
  load().catch((e) => box.replaceChildren(h('div', { class: 'card' }, h('h2', {}, 'Could not load'), h('p', {}, e.message))));
  return box;
}
