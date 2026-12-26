// The teacher's pages: answer requests, look after the roster, set the game up.
import { h, modal, closeModal, toast, busy, ago, loading } from '../ui.js';
import { QUESTS } from '../shared/content.js';
import { questOf } from './parts.js';
import { itemPic } from '../game/items.js';
import { LANDS } from '../game/lands/index.js';
import { roster_ } from '../shared/logic.js';

export function teacherPage(app) {
  const box = h('div', {});
  let tab = app.teacherTab || 'requests', data = null;
  // the admin may look at every teacher's sections; whichever is showing is sent with each request so the answer matches
  let everyone = !!app.teacherAll;
  const call = (method, args) => app.call(method, Object.assign({ all: everyone }, args));
  const load = async () => { data = await call('teacher'); app.cfg = data.cfg || app.cfg; app.waiting = data.pending.length; draw(); };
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
    call('decide', { id: c.id, ok, xp, reply }).then((d) => {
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
    const newcomers = data.people.filter((p) => !p.ok).length;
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
        h('div', { class: 'row between' }, h('h2', {}, c.name, h('span', { class: 'muted' }, ' · ' + c.section)), h('span', { class: 'muted' }, ago(c.at))),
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
    const admin = app.owner;
    const cards = list.map((f) => h('div', { class: 'card feedback' },
      h('div', { class: 'row' }, h('span', { class: 'kind ' + f.kind }, f.kind === 'bug' ? 'Bug' : 'Idea'), h('strong', {}, f.name), h('span', { class: 'muted' }, f.section + ' · ' + ago(f.at)), h('span', { class: 'grow' }),
        h('button', { class: 'btn small', onclick: (e) => busy(e.target, async () => take(await call('feedbackDone', { id: f.id }))) }, 'Done')),
      h('p', { class: 'said' }, f.text)));
    const none = h('div', { class: 'card' }, h('h2', {}, 'No feedback yet'), h('p', { class: 'muted' }, admin
      ? 'Students and teachers can press Feedback to report a bug or suggest an idea. All of it shows up here.'
      : 'Students can press Feedback at the top of their page to report a bug or suggest an idea. It shows up here and goes to the admin too.'));
    return h('div', { class: 'stack' }, admin ? null : tell(), list.length ? cards : none);
  };
  // a teacher's own bug report or idea, which only the admin reads
  const tell = () => {
    let kind = 'idea';
    const text = h('textarea', { rows: 3, maxLength: 1000, placeholder: 'What should the app do, or what went wrong?' });
    const kinds = h('div', { class: 'chips' }, [['idea', 'I have an idea'], ['bug', 'Something is broken']].map(([id, label]) => h('button', { class: 'chip' + (id === kind ? ' on' : ''), onclick: (e) => {
      kind = id; kinds.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === e.target));
    } }, label)));
    return h('div', { class: 'card tell' }, h('h2', {}, 'Tell the admin'), h('p', { class: 'muted' }, 'Your ideas and bug reports go to the admin, who updates the app.'),
      h('div', { class: 'form' }, kinds, text,
        h('button', { class: 'btn gold', onclick: (e) => busy(e.target, async () => { await call('feedback', { kind, text: text.value }); text.value = ''; toast('Sent to the admin. Thank you!'); }) }, 'Send to the admin')));
  };

  let secFilter = '';
  const picked = new Set(); // students ticked in the table, to move to a section together
  const students = () => {
    const secs = data.sections, mine = secs.filter((s) => s.mine || app.owner);
    if (secFilter && !secs.some((s) => s.id === secFilter)) secFilter = '';
    const sec = secs.find((s) => s.id === secFilter);
    const whose = app.owner ? h('div', { class: 'chips' }, [[false, 'My sections'], [true, 'Every teacher']].map(([all, label]) => h('button', { class: 'chip small' + (everyone === all ? ' on' : ''), onclick: (e) => { if (everyone !== all) busy(e.target, async () => { everyone = app.teacherAll = all; secFilter = ''; picked.clear(); await load(); }); } }, label))) : null;
    const addButton = h('button', { class: 'btn gold', onclick: () => addSection() }, '+ Add a section');
    if (!secs.length) return h('div', { class: 'stack' }, whose, h('div', { class: 'card' }, h('h2', {}, 'Add your first section'),
      h('p', {}, 'A section is one class. Upload its list from Google Classroom and every student is added, already signed in.'),
      h('ol', { class: 'steps' }, h('li', {}, 'In Google Classroom, open the class, then ', h('strong', {}, 'Grades'), '.'), h('li', {}, 'Open the gear at the top right and choose ', h('strong', {}, 'Download all grades as CSV'), '.'), h('li', {}, 'Press ', h('strong', {}, 'Add a section'), ' here and choose that file. Last names and grades are thrown away.')),
      addButton));
    const list = data.people.filter((p) => !secFilter || p.section === secFilter).sort((a, b) => b.xp - a.xp || (a.name < b.name ? -1 : 1));
    const fresh = list.filter((p) => !p.ok);
    const filter = h('div', { class: 'chips' }, [{ id: '', name: 'All', count: data.people.length }, ...secs].map((s) => h('button', { class: 'chip' + (secFilter === s.id ? ' on' : ''), title: s.teacher ? 'Teacher: ' + s.teacher : '', onclick: () => { secFilter = s.id; draw(); } }, s.name, h('small', {}, ' ' + s.count))));
    const rows = list.filter((p) => p.ok);
    for (const id of [...picked]) if (!rows.some((p) => p.id === id)) picked.delete(id);
    const bulk = h('div', { class: 'row bulk' });
    const drawBulk = () => {
      bulk.hidden = !picked.size;
      const to = h('select', { 'aria-label': 'Section to move to' }, mine.map((s) => h('option', { value: s.id }, s.name)));
      bulk.replaceChildren(h('strong', {}, picked.size + ' selected'), h('span', {}, 'Move to'), to,
        h('button', { class: 'btn small gold', onclick: (e) => busy(e.target, async () => { const n = picked.size, name = to.selectedOptions[0].textContent, d = await call('movePeople', { ids: [...picked], section: to.value }); picked.clear(); take(d); toast(n + ' moved to ' + name); }) }, 'Move'),
        h('button', { class: 'btn small', title: 'One ticket is one run of Caravan or The Commander’s Trial', onclick: (e) => busy(e.target, async () => { const d = await call('giveTickets', { ids: [...picked] }); picked.clear(); take(d); toast(d.gave + (d.gave === 1 ? ' student' : ' students') + ' got a game ticket'); }) }, 'Give a game ticket'),
        h('button', { class: 'btn small', onclick: () => { picked.clear(); draw(); } }, 'Clear'));
    };
    const all = h('input', { type: 'checkbox', 'aria-label': 'Select everyone shown', checked: rows.length > 0 && rows.every((p) => picked.has(p.id)), onchange: (e) => { rows.forEach((p) => (e.target.checked ? picked.add(p.id) : picked.delete(p.id))); draw(); } });
    drawBulk();
    const row = (p) => h('tr', {},
      h('td', { class: 'tick' }, h('input', { type: 'checkbox', 'aria-label': 'Select ' + p.name, checked: picked.has(p.id), onchange: (e) => { if (e.target.checked) picked.add(p.id); else picked.delete(p.id); all.checked = rows.every((x) => picked.has(x.id)); drawBulk(); } })),
      h('td', {}, h('strong', {}, p.name), h('div', { class: 'muted small' }, p.email + (p.tickets ? ' · ' + p.tickets + (p.tickets === 1 ? ' game ticket' : ' game tickets') : ''))),
      h('td', {}, p.sectionName),
      h('td', {}, app.cfg.ranks[p.rung].name),
      h('td', { class: 'num' }, p.xp),
      h('td', { class: 'acts' },
        h('button', { class: 'btn small gold', onclick: () => paperQuests(p, rows) }, 'Quests'),
        h('button', { class: 'btn small', onclick: () => giveXP(p) }, 'Give XP'),
        h('button', { class: 'btn small', onclick: () => editPerson(p, mine) }, 'Edit')));
    // the section in view: its own settings
    const secBar = sec && (sec.mine || app.owner) ? h('div', { class: 'row sec-bar' },
      h('strong', {}, sec.name), everyone ? h('span', { class: 'muted' }, sec.teacher + (sec.team ? ' · ' + sec.team : '')) : null, h('span', { class: 'grow' }),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: sec.game, onchange: (e) => busy(e.target, async () => take(await call('saveSection', { id: sec.id, game: e.target.checked }))) }), ' Game unlocked for this section'),
      h('button', { class: 'btn small', title: 'One ticket is one run of Caravan or The Commander’s Trial', onclick: (e) => busy(e.target, async () => { const d = await call('giveTickets', { section: sec.id }); take(d); toast('A game ticket for each of the ' + d.gave + ' in ' + sec.name); }) }, 'Game ticket for all'),
      h('button', { class: 'btn small', onclick: () => addStudents(sec) }, 'Add students'),
      h('button', { class: 'btn small', onclick: () => editSection(sec) }, 'Section settings')) : null;
    return h('div', { class: 'stack' },
      whose,
      fresh.length ? h('div', { class: 'card' }, h('h2', {}, 'Waiting to be let in'),
        h('p', { class: 'muted' }, 'These students typed their own name. They are hidden from the ladder until you let them in.'),
        fresh.map((p) => h('div', { class: 'row line' }, h('strong', {}, p.name), h('span', { class: 'muted' }, p.email + ' · ' + p.sectionName), h('span', { class: 'grow' }),
          h('button', { class: 'btn small gold', onclick: (e) => busy(e.target, async () => take(await call('savePerson', { id: p.id, ok: true }))) }, 'Let in'),
          h('button', { class: 'btn small', onclick: () => editPerson(p, mine) }, 'Edit')))) : null,
      h('div', { class: 'card' }, h('div', { class: 'row between' }, filter, addButton),
        secBar, bulk,
        rows.length ? h('table', { class: 'table' }, h('thead', {}, h('tr', {}, h('th', { class: 'tick' }, all), ['Name', 'Section', 'Rank', 'XP', ''].map((t) => h('th', {}, t)))), h('tbody', {}, rows.map(row)))
          : h('p', { class: 'muted' }, 'No students here yet. Press Add students to upload a class list.')));
  };

  // A class list: a file from Google Classroom (Grades, gear, Download all grades as CSV), or lines typed in.
  // Only names and school emails ever leave this page: a chosen file is read here, and its last names and grades go no further.
  const rosterBox = (onName) => {
    let fromFile = null;
    const text = h('textarea', { rows: 4, placeholder: 'Or type or paste here. One student per line:\nSadie, sadie@school.org' });
    const found = h('p', { class: 'muted found' });
    const rows = () => fromFile || roster_(text.value);
    const count = () => { const r = rows(); found.textContent = r.length ? r.length + ' students found: ' + r.slice(0, 8).map((x) => x.name).join(', ') + (r.length > 8 ? '…' : '') : fromFile || text.value.trim() ? 'No students found. The list needs First Name, Last Name and Email Address columns, or one "name, email" per line.' : ''; };
    text.oninput = () => { fromFile = null; file.value = ''; count(); };
    const file = h('input', { type: 'file', accept: '.csv,.tsv,.txt,text/csv', onchange: async () => {
      const f = file.files[0];
      if (!f) return;
      fromFile = roster_(await f.text()); text.value = ''; count();
      if (onName) onName(f.name.replace(/\.[a-z]+$/i, '').replace(/[_-]+/g, ' ').trim());
    } });
    return { rows, el: h('div', {}, h('label', {}, 'Class list from Google Classroom (the grades CSV file)', file), found, text,
      h('p', { class: 'muted small' }, 'Only the first name, the first letter of the last name and the school email are kept. Grades are thrown away.')) };
  };
  const added = (d) => { take(d); closeModal(); toast([d.added + ' added', d.moved ? d.moved + ' moved here with their XP' : '', d.skipped ? d.skipped + ' skipped (already here, in another teacher’s section, or no email)' : ''].filter(Boolean).join(', ')); };
  const addSection = () => {
    const name = h('input', { type: 'text', maxLength: 40, placeholder: 'For example: 6th Monday 1st' });
    const box = rosterBox((n) => { if (!name.value) name.value = n.slice(0, 40); });
    const courses = h('select', {}, h('option', { value: '' }, 'Loading your classes…'));
    if (app.owner) app.call('courses').then((list) => courses.replaceChildren(h('option', { value: '' }, list.length ? 'Choose a class' : 'No classes found'), ...list.map((c) => h('option', { value: c.id }, c.name))),
      (e) => courses.replaceChildren(h('option', { value: '' }, 'Could not load classes: ' + e.message)));
    modal('Add a section', h('div', { class: 'form' },
      box.el, h('label', {}, 'Section name', name),
      h('button', { class: 'btn gold big', onclick: (e) => busy(e.target, async () => { const d = await call('addSection', { name: name.value, rows: box.rows() }); secFilter = d.section; added(d); }) }, 'Add this section'),
      app.owner ? h('details', {}, h('summary', {}, 'Or bring one of your own classes straight from Google Classroom'),
        h('div', { class: 'row' }, courses, h('button', { class: 'btn', onclick: (e) => { if (courses.value) busy(e.target, async () => { const d = await call('importCourse', { course: courses.value, name: courses.selectedOptions[0].textContent.slice(0, 40) }); secFilter = d.section; added(d); }); } }, 'Import'))) : null));
  };
  const addStudents = (sec) => {
    const box = rosterBox();
    modal('Add students to ' + sec.name, h('div', { class: 'form' }, box.el,
      h('button', { class: 'btn gold big', onclick: (e) => busy(e.target, async () => added(await call('addPeople', { section: sec.id, rows: box.rows() }))) }, 'Add these students')));
  };
  const editSection = (sec) => {
    const name = h('input', { type: 'text', value: sec.name, maxLength: 40 });
    const owner = app.owner && data.teachers ? h('select', {}, data.teachers.map((t) => h('option', { value: t.email, selected: t.name === sec.teacher }, t.name + (t.admin ? ' (admin)' : '')))) : null;
    modal(sec.name, h('div', { class: 'form' },
      h('label', {}, 'Section name', name), owner ? h('label', {}, 'Teacher', owner) : null,
      h('div', { class: 'row between' },
        h('button', { class: 'btn danger', disabled: sec.count > 0, title: sec.count ? 'Move or remove its students first' : '', onclick: (e) => busy(e.target, async () => { take(await call('removeSection', { id: sec.id })); closeModal(); }) }, 'Remove section'),
        h('button', { class: 'btn gold', onclick: (e) => busy(e.target, async () => { take(await call('saveSection', Object.assign({ id: sec.id, name: name.value }, owner && owner.selectedOptions[0].textContent.replace(' (admin)', '') !== sec.teacher ? { teacher: owner.value } : {}))); closeModal(); }) }, 'Save')),
      sec.count ? h('p', { class: 'muted small' }, 'A section can be removed once it has no students.') : null));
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
      if (ticks.size) { take(await call('awardQuests', { person: p.id, quests: [...ticks] })); toast(p.name + ': ' + sum.textContent); }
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
      h('button', { class: 'btn gold big', onclick: (e) => busy(e.target, async () => { take(await call('award', { person: p.id, quest: quest.value, xp: Number(xp.value), note: note.value })); closeModal(); toast('Done!'); }) }, 'Give XP')));
  };

  const editPerson = (p, secs) => {
    const name = h('input', { type: 'text', value: p.name, maxLength: 18 });
    const sec = h('select', {}, secs.map((x) => h('option', { value: x.id, selected: x.id === p.section }, x.name)));
    const game = h('input', { type: 'checkbox', checked: p.game });
    modal('Edit ' + p.name, h('div', { class: 'form' },
      h('label', {}, 'Name on the ladder', name), h('label', {}, 'Section', sec),
      h('label', { class: 'check' }, game, ' Game unlocked for ' + p.name + ' every day' + (p.tickets ? ' (has ' + p.tickets + (p.tickets === 1 ? ' ticket' : ' tickets') + ')' : '')),
      h('div', { class: 'row between' },
        h('button', { class: 'btn danger', onclick: (e) => { if (confirm('Remove ' + p.name + ' from the ladder?')) busy(e.target, async () => { take(await call('removePerson', { id: p.id })); closeModal(); }); } }, 'Remove'),
        h('button', { class: 'btn gold', onclick: (e) => busy(e.target, async () => { take(await call('savePerson', { id: p.id, name: name.value, section: sec.value, game: game.checked })); closeModal(); }) }, 'Save'))));
  };

  // the email the admin sends a new teacher: it opens in Gmail to read over and send
  const invite = (t) => {
    const link = app.params.link || location.href.split(/[?#]/)[0], guide = app.cfg.guideLink, kids = app.cfg.studentGuide;
    const body = ['Hi ' + t.name + ',', '', 'I have added you as a teacher on Ascend the Ladder, our quest ladder for social studies. Students do optional quests, you approve them, and their characters climb the ladder on your wall display.', '',
      'Open it here with your school Google account:', link, '', 'To get started:',
      '1. In Google Classroom, open a class, go to Grades, open the gear and choose "Download all grades as CSV".',
      '2. In Ascend the Ladder, open Students, press "Add a section" and choose that file. Only first names, last initials and school emails are kept.',
      '3. Do the same for each of your sections. Your students open the same link and are signed in already.',
      '4. Open Setup to choose what your wall display shows, then press "Open the display" on the classroom screen.',
      '5. When a student finishes a quest it appears under Requests for you to approve.', '',
      guide ? 'A short slideshow with pictures of every step:' : null, guide || null, guide ? '' : null,
      kids ? 'A slideshow to show your students how to play (they also have it as “How to play” at the top of their page):' : null, kids || null, kids ? '' : null, 'Thanks!'].filter((x) => x != null).join('\n');
    window.open('https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(t.email) + '&su=' + encodeURIComponent('You are set up on Ascend the Ladder') + '&body=' + encodeURIComponent(body), '_blank', 'noopener');
  };

  const setup = () => {
    const cfg = app.cfg, save = async (patch, say) => { const r = await app.call('saveSetup', patch); app.cfg = r.cfg; data.cfg = r.cfg; app.stale = true; toast(say || 'Saved!'); };
    const shown = cfg.display;
    const showWho = h('select', {}, [['mine', 'My sections'], ['team', 'Every section on my team'], ['all', 'Every section on every team']].map(([v, t]) => h('option', { value: v, selected: v === shown.show }, t)));
    const showLand = h('select', {}, h('option', { value: '' }, 'A new land each night'), LANDS.map((l) => h('option', { value: l.id, selected: l.id === shown.land }, 'Stay in ' + l.name)));
    showWho.onchange = showLand.onchange = (e) => busy(e.target, () => save({ display: { show: showWho.value, section: showWho.value === shown.show ? shown.section : '', land: showLand.value } }, 'Saved! Your display follows within a minute.'));
    const display = h('div', { class: 'card' }, h('h2', {}, 'My class display'),
      h('p', {}, 'For the screen on your wall. It shows one section at a time and refreshes itself.'),
      h('div', { class: 'row' }, h('button', { class: 'btn gold', onclick: () => app.go('display') }, 'Open the display'), h('span', { class: 'muted' }, 'Press F11 for full screen, M to turn movement on or off, T for the next section, L for the next land, C to hide or show the controls, Esc to come back.')),
      h('div', { class: 'row show-picks' }, h('label', {}, 'Show', showWho), h('label', {}, 'Land', showLand)),
      h('p', { class: 'muted small' }, 'These are your own choices; other teachers have theirs. Move the mouse on the display to stay on one section or take turns. To start a screen straight on the display, add ?view=display to the end of the app link.'),
      cfg.guideLink ? h('p', {}, h('a', { href: cfg.guideLink, target: '_blank', rel: 'noopener' }, 'How to use Ascend the Ladder (slideshow) ↗')) : null,
      cfg.studentGuide ? h('p', {}, h('a', { href: cfg.studentGuide, target: '_blank', rel: 'noopener' }, 'How to play, for your students (slideshow) ↗')) : null);
    const play = cfg.game || { when: 'school', rank: cfg.gameRank, runs: cfg.gameRuns };
    const school = cfg.ranks[cfg.gameRank].name + ', ' + cfg.gameRuns + (cfg.gameRuns === 1 ? ' run' : ' runs') + ' a day';
    const when = h('select', {}, [['school', 'The school setting (' + school + ')'], ['rank', 'At a rank I choose'], ['quest', 'A ticket each time I approve a quest'], ['ticket', 'Only with tickets I hand out']].map(([v, t]) => h('option', { value: v, selected: v === play.when }, t)));
    const myRank = h('select', {}, cfg.ranks.map((r, i) => h('option', { value: i, selected: i === play.rank }, i ? r.name + ' (' + r.min + ' XP)' : 'Everyone, from the start')));
    const myRuns = h('input', { type: 'number', value: play.runs, min: 1, max: 20, class: 'xp-in' });
    const own = h('div', { class: 'row show-picks' }, h('label', {}, 'Opens at', myRank), h('label', {}, 'Runs each day', myRuns));
    const hint = h('p', { class: 'muted small' });
    const HINTS = {
      school: 'Your students play when they reach the rank the admin set.',
      rank: 'Your students play when they reach the rank you pick here.',
      quest: 'Each quest you approve on the Requests tab gives that student one ticket. A ticket is one run.',
      ticket: 'Nobody plays until you give a ticket. A ticket is one run.',
    };
    const showOwn = () => { own.hidden = when.value !== 'rank'; hint.textContent = HINTS[when.value] + ' On the Students tab you can always give tickets: tick students and press “Give a game ticket”, or “Game ticket for all” on a section.'; };
    when.onchange = showOwn; showOwn();
    const myGame = h('div', { class: 'card my-game' }, h('h2', {}, 'When my students play the games'),
      h('p', { class: 'muted' }, 'Caravan and The Commander’s Trial, as a reward. They share the runs and give no XP.'),
      h('div', { class: 'row show-picks' }, h('label', {}, 'My students can play', when)), own, hint,
      h('button', { class: 'btn gold', onclick: (e) => busy(e.target, () => save({ game: { when: when.value, rank: Number(myRank.value), runs: Number(myRuns.value) } })) }, 'Save'));
    if (!app.owner) return h('div', { class: 'stack' }, display, myGame);

    // the admin's part: teachers and teams, the rungs, the game
    const teams = cfg.teams, list = data.teachers || [];
    const tName = h('input', { type: 'text', maxLength: 18, placeholder: 'Name, for example Mr Lee' }), tMail = h('input', { type: 'text', maxLength: 120, placeholder: 'School email' });
    const tTeam = h('select', {}, h('option', { value: '' }, 'No team'), teams.map((t) => h('option', { value: t }, t)));
    const guide = h('input', { type: 'url', value: cfg.guideLink, placeholder: 'https://docs.google.com/presentation/…' });
    const kidGuide = h('input', { type: 'url', value: cfg.studentGuide, placeholder: 'https://docs.google.com/presentation/…' });
    const teachers = h('div', { class: 'card' }, h('h2', {}, 'Teachers'),
      h('p', { class: 'muted' }, 'Each teacher adds their own sections and sees only their own students. You are the admin: you can see everyone.'),
      h('table', { class: 'table' }, h('thead', {}, h('tr', {}, ['Teacher', 'Team', 'Sections', ''].map((t) => h('th', {}, t)))), h('tbody', {}, list.map((t) => h('tr', {},
        h('td', {}, h('strong', {}, t.name), t.admin ? h('span', { class: 'kind idea' }, 'Admin') : null, h('div', { class: 'muted small' }, t.email)),
        h('td', {}, h('select', { 'aria-label': 'Team of ' + t.name, onchange: (e) => busy(e.target, async () => take(await call('saveTeacher', { email: t.email, name: t.name, team: e.target.value }))) }, h('option', { value: '' }, 'No team'), teams.map((x) => h('option', { value: x, selected: x === t.team }, x)))),
        h('td', { class: 'num' }, t.sections),
        h('td', { class: 'acts' }, t.admin ? null : h('button', { class: 'btn small gold', onclick: () => invite(t) }, 'Email instructions'),
          t.admin ? null : h('button', { class: 'btn small', onclick: (e) => { if (confirm('Remove ' + t.name + ' as a teacher? Their sections and students stay, in your care.')) busy(e.target, async () => take(await call('removeTeacher', { id: t.id }))); } }, 'Remove')))))),
      h('h3', {}, 'Add a teacher'),
      h('div', { class: 'row add-teacher' }, tName, tMail, tTeam, h('button', { class: 'btn gold', onclick: (e) => busy(e.target, async () => {
        const d = await call('saveTeacher', { email: tMail.value, name: tName.value, team: tTeam.value });
        const t = d.teachers.find((x) => x.email === tMail.value.trim().toLowerCase());
        take(d); toast('Added. Press “Email instructions” to tell them how to start.');
        if (t && confirm('Open an email to ' + t.name + ' with the instructions now?')) invite(t);
      }) }, 'Add')),
      h('label', {}, 'Link to the how-to slideshow (goes in the email and on every teacher’s Setup page)', guide),
      h('label', {}, 'Link to the students’ slideshow (goes in the email and shows as “How to play” at the top of every student’s page)', kidGuide),
      h('button', { class: 'btn', onclick: (e) => busy(e.target, () => save({ guideLink: guide.value, studentGuide: kidGuide.value })) }, 'Save links'));

    const mins = cfg.ranks.map((r, i) => h('input', { type: 'number', value: r.min, min: 0, disabled: i === 0, class: 'xp-in' }));
    const teamNames = h('input', { type: 'text', value: cfg.teams.join(', ') });
    const open = h('input', { type: 'checkbox', checked: cfg.openJoin });
    const gameRank = h('select', {}, cfg.ranks.map((r, i) => h('option', { value: i, selected: i === cfg.gameRank }, i ? r.name + ' (' + r.min + ' XP)' : 'Everyone, from the start')));
    const gameRuns = h('input', { type: 'number', value: cfg.gameRuns, min: 1, max: 20, class: 'xp-in' });
    return h('div', { class: 'stack' }, display, myGame, teachers,
      h('div', { class: 'card' }, h('h2', {}, 'Games: the school setting'),
        h('p', { class: 'muted' }, 'What every teacher starts with. Each teacher can choose their own rule for their students in the card above.'),
        h('div', { class: 'row show-picks' }, h('label', {}, 'Opens by itself at', gameRank), h('label', {}, 'Runs each day', gameRuns)),
        h('button', { class: 'btn gold', onclick: (e) => busy(e.target, () => save({ gameRank: Number(gameRank.value), gameRuns: Number(gameRuns.value) })) }, 'Save school setting')),
      h('div', { class: 'card' }, h('h2', {}, 'XP for each rung'),
        h('div', { class: 'rungs' }, cfg.ranks.map((r, i) => h('label', { class: 'rung' }, h('span', {}, r.name), mins[i])).reverse()),
        h('h2', {}, 'Teams'), h('label', {}, 'Team names, separated by commas. Each teacher is on one.', teamNames),
        h('label', { class: 'check' }, open, ' Students who are not on a class list can join by themselves (their teacher approves the name before it shows)'),
        h('button', { class: 'btn gold', onclick: (e) => busy(e.target, async () => { await save({ mins: mins.map((m) => Number(m.value)), teams: teamNames.value.split(','), openJoin: open.checked }); draw(); }) }, 'Save setup')),
      app.demo ? h('div', { class: 'card' }, h('h2', {}, 'Demo'), h('p', { class: 'muted' }, 'This is demo mode: the students are made up and everything is kept in this browser.'),
        h('button', { class: 'btn', onclick: () => { app.demo.reset(); location.reload(); } }, 'Start the demo over')) : null);
  };

  box.append(loading('Opening the record room'));
  load().catch((e) => box.replaceChildren(h('div', { class: 'card' }, h('h2', {}, 'Could not load'), h('p', {}, e.message))));
  return box;
}
