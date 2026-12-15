// Every rule of the game, written once. The browser demo runs this against localStorage and
// Apps Script runs the very same text against a Google Sheet (the build copies it to Logic.gs
// with import/export removed). So: no browser APIs, no Google APIs, only `store`.
//
// store.all(table) -> rows   store.insert(table, row)   store.update(table, id, patch)   store.remove(table, id)
// Every cell is text. Names end in _ so Apps Script never offers them to the browser directly.
import { RANKS, TEAMS, QUESTS, rankIndex, cleanLook } from './content.js';

export const TABLES = {
  People: ['id', 'email', 'name', 'team', 'role', 'ok', 'look', 'joined_at'],
  Claims: ['id', 'person', 'quest', 'xp', 'status', 'note', 'link', 'reply', 'by', 'created_at', 'decided_at'],
  Settings: ['id', 'value'],
  Feedback: ['id', 'person', 'kind', 'text', 'created_at'],
};

// Methods that change nothing. Apps Script skips the save lock for these.
export const READS = ['boot', 'board', 'teacher'];

const TEACHER_ONLY = ['teacher', 'decide', 'award', 'savePerson', 'removePerson', 'addPeople', 'saveSetup', 'movePeople', 'awardQuests', 'feedbackDone'];

function id_() {
  return (Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 8)).padEnd(12, '0');
}
function text_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}
function name_(v) { return text_(v, 18); }
function link_(v) {
  const s = text_(v, 400);
  return /^https:\/\/[^\s]+$/.test(s) ? s : '';
}
function xp_(v, max) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) throw new Error('XP must be a number.');
  return Math.max(-(max || 500), Math.min(max || 500, n));
}
function json_(s, fallback) {
  try { const v = JSON.parse(s); return v == null ? fallback : v; } catch (_) { return fallback; }
}

/** The game's settings: the Sheet's values where they exist and make sense, else the defaults. */
export function config_(store) {
  const rows = store.all('Settings');
  const get = (k) => { const r = rows.find((x) => x.id === k); return r ? r.value : ''; };
  const mins = json_(get('mins'), null);
  const okMins = Array.isArray(mins) && mins.length === RANKS.length && mins.every((m, i) => Number.isFinite(m) && (i === 0 ? m === 0 : m > mins[i - 1]));
  const teams = json_(get('teams'), null);
  const okTeams = Array.isArray(teams) && teams.length ? teams.map((t) => text_(t, 24)).filter(Boolean) : TEAMS.slice();
  return {
    ranks: RANKS.map((r, i) => ({ id: r.id, name: r.name, say: r.say, min: okMins ? mins[i] : r.min })),
    teams: okTeams,
    openJoin: get('openJoin') !== '0',
    display: display_(json_(get('display'), {}), okTeams),
  };
}

/** What the wall display shows: one team or each in turn (''), one land or each in turn (''). */
function display_(d, teams) {
  const land = text_(d && d.land, 16);
  return { team: teams.find((t) => t === (d && d.team)) || '', land: /^[a-z]+$/.test(land) ? land : '' };
}

function totals_(claims) {
  const xp = {};
  for (const c of claims) if (c.status === 'approved') xp[c.person] = (xp[c.person] || 0) + (Number(c.xp) || 0);
  return xp;
}

/** What classmates may see of someone: never an email. */
function card_(p, claims, xp, cfg) {
  const mine = claims.filter((c) => c.person === p.id && c.status === 'approved');
  const items = {};
  for (const c of mine) if (c.quest) items[c.quest] = (items[c.quest] || 0) + 1;
  const total = Math.max(0, xp[p.id] || 0);
  const rung = rankIndex(total, cfg.ranks);
  return { id: p.id, name: p.name, team: p.team, xp: total, rung, look: cleanLook(json_(p.look, {}), rung), items, quests: mine.filter((c) => c.quest).length };
}

export function board_(store, cfg) {
  const people = store.all('People');
  const claims = store.all('Claims');
  const xp = totals_(claims);
  const shown = people.filter((p) => p.role !== 'teacher' && p.ok === '1');
  const byId = {};
  for (const p of shown) byId[p.id] = p;
  const recent = claims
    .filter((c) => c.status === 'approved' && c.quest && byId[c.person] && Number(c.xp) > 0)
    .sort((a, b) => (a.decided_at < b.decided_at ? 1 : -1)).slice(0, 12)
    .map((c) => ({ who: c.person, name: byId[c.person].name, team: byId[c.person].team, quest: c.quest, xp: Number(c.xp), at: c.decided_at }));
  return { people: shown.map((p) => card_(p, claims, xp, cfg)), recent, display: cfg.display };
}

function mine_(store, person, cfg) {
  const claims = store.all('Claims');
  const card = card_(person, claims, totals_(claims), cfg);
  card.ok = person.ok === '1';
  card.claims = claims.filter((c) => c.person === person.id)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .map((c) => ({ id: c.id, quest: c.quest, xp: Number(c.xp) || 0, status: c.status, note: c.note, link: c.link, reply: c.reply, at: c.created_at }));
  return card;
}

function teacherView_(store, cfg) {
  const people = store.all('People');
  const claims = store.all('Claims');
  const xp = totals_(claims);
  const names = {};
  for (const p of people) names[p.id] = p;
  return {
    people: people.map((p) => Object.assign(card_(p, claims, xp, cfg), { email: p.email, role: p.role || 'student', ok: p.ok === '1' })),
    pending: claims.filter((c) => c.status === 'pending' && names[c.person])
      .sort((a, b) => (a.created_at > b.created_at ? 1 : -1))
      .map((c) => ({ id: c.id, person: c.person, name: names[c.person].name, team: names[c.person].team, quest: c.quest, xp: Number(c.xp) || 0, note: c.note, link: c.link, at: c.created_at })),
    feedback: store.all('Feedback').sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
      .map((f) => ({ id: f.id, name: names[f.person] ? names[f.person].name : 'Someone', team: names[f.person] ? names[f.person].team : '', kind: f.kind, text: f.text, at: f.created_at })),
  };
}

function need_(v, msg) { if (!v) throw new Error(msg); return v; }

/**
 * The one way in. `who` is { email, owner } and comes from Google sign-in on the server, never
 * from the page. Returns plain data; throws an Error whose message is fit to show a student.
 */
export function handle_(store, who, method, args, now) {
  const a = args || {};
  const email = String(who.email || '').toLowerCase();
  need_(email, 'Please sign in with your school Google account.');
  const cfg = config_(store);
  const people = store.all('People');
  let me = people.find((p) => p.email === email) || null;
  const teacher = !!who.owner || (me && me.role === 'teacher');
  if (TEACHER_ONLY.includes(method) && !teacher) throw new Error('Only a teacher can do that.');

  switch (method) {
    case 'boot': {
      const out = { cfg, role: teacher ? 'teacher' : me ? 'student' : cfg.openJoin ? 'new' : 'closed', board: board_(store, cfg) };
      if (me && !teacher) out.me = mine_(store, me, cfg);
      if (teacher) { out.waiting = teacherView_(store, cfg).pending.length; out.owner = !!who.owner; }
      return out;
    }
    case 'board':
      need_(me || teacher, 'Join first.');
      return board_(store, cfg);

    // Students ---------------------------------------------------------------------------------
    case 'join': {
      if (teacher) throw new Error('Teachers do not need to join.');
      if (me) return mine_(store, me, cfg);
      need_(cfg.openJoin, 'Ask your teacher to add you.');
      const name = need_(name_(a.name), 'Type the first name you go by.');
      const team = need_(cfg.teams.find((t) => t === a.team), 'Pick your team.');
      // A self-typed name stays off the class display until a teacher has seen it.
      me = { id: id_(), email, name, team, role: 'student', ok: '0', look: JSON.stringify(cleanLook(a.look, 0)), joined_at: now };
      store.insert('People', me);
      return mine_(store, me, cfg);
    }
    case 'saveLook': {
      need_(me, 'Join first.');
      const rung = card_(me, store.all('Claims'), totals_(store.all('Claims')), cfg).rung;
      store.update('People', me.id, { look: JSON.stringify(cleanLook(a.look, rung)) });
      return mine_(store, Object.assign({}, me, { look: JSON.stringify(cleanLook(a.look, rung)) }), cfg);
    }
    case 'claim': {
      need_(me, 'Join first.');
      const quest = need_(QUESTS.find((q) => q.id === a.quest), 'That quest was not found.');
      const open = store.all('Claims').find((c) => c.person === me.id && c.quest === quest.id && c.status === 'pending');
      if (open) throw new Error('You already sent this one in. Your teacher is checking it.');
      // a full sentence about what was done; a guided quest adds its answers after it, so the room is larger
      const note = text_(a.note, 900);
      if (note.split(' ').filter(Boolean).length < 4) throw new Error('Write a full sentence telling your teacher what you did.');
      store.insert('Claims', { id: id_(), person: me.id, quest: quest.id, xp: String(quest.xp), status: 'pending', note, link: link_(a.link), reply: '', by: '', created_at: now, decided_at: '' });
      return mine_(store, me, cfg);
    }
    case 'cancel': {
      need_(me, 'Join first.');
      const c = store.all('Claims').find((x) => x.id === a.id && x.person === me.id);
      if (c && c.status !== 'approved') store.remove('Claims', c.id);
      return mine_(store, me, cfg);
    }

    case 'feedback': {
      // a bug report or an idea, for the teacher to read
      need_(me, 'Join first.');
      const say = need_(text_(a.text, 400), 'Type what you want to tell us.');
      if (store.all('Feedback').filter((f) => f.person === me.id).length >= 5) throw new Error('You have sent a lot already. Your teacher will read them soon.');
      store.insert('Feedback', { id: id_(), person: me.id, kind: a.kind === 'bug' ? 'bug' : 'idea', text: say, created_at: now });
      return { ok: true };
    }

    // Teachers ---------------------------------------------------------------------------------
    case 'teacher':
      return Object.assign(teacherView_(store, cfg), { cfg });
    case 'decide': {
      const c = need_(store.all('Claims').find((x) => x.id === a.id), 'That request is gone. Reload.');
      if (c.status !== 'pending') throw new Error('Someone already answered that one.');
      const patch = a.ok
        ? { status: 'approved', xp: String(xp_(a.xp == null ? c.xp : a.xp, 100)) }
        : { status: 'returned' };
      store.update('Claims', c.id, Object.assign(patch, { reply: text_(a.reply, 200), by: email, decided_at: now }));
      return teacherView_(store, cfg);
    }
    case 'award': {
      const p = need_(people.find((x) => x.id === a.person), 'That student was not found.');
      const quest = a.quest ? need_(QUESTS.find((q) => q.id === a.quest), 'That quest was not found.') : null;
      const xp = xp_(a.xp == null && quest ? quest.xp : a.xp);
      if (!xp) throw new Error('How much XP?');
      store.insert('Claims', { id: id_(), person: p.id, quest: quest ? quest.id : '', xp: String(xp), status: 'approved', note: text_(a.note, 200), link: '', reply: '', by: email, created_at: now, decided_at: now });
      return teacherView_(store, cfg);
    }
    case 'awardQuests': {
      // quests a student finished on paper: each one ticked becomes an approved quest, once
      const p = need_(people.find((x) => x.id === a.person), 'That student was not found.');
      const have = new Set(store.all('Claims').filter((c) => c.person === p.id && c.status === 'approved').map((c) => c.quest));
      for (const id of Array.isArray(a.quests) ? a.quests.slice(0, 60) : []) {
        const quest = QUESTS.find((q) => q.id === id);
        if (!quest || have.has(quest.id)) continue;
        have.add(quest.id);
        store.insert('Claims', { id: id_(), person: p.id, quest: quest.id, xp: String(quest.xp), status: 'approved', note: 'Done on paper', link: '', reply: '', by: email, created_at: now, decided_at: now });
      }
      return teacherView_(store, cfg);
    }
    case 'movePeople': {
      const team = need_(cfg.teams.find((t) => t === a.team), 'Pick a team.');
      const ids = new Set(Array.isArray(a.ids) ? a.ids : []);
      for (const p of people) if (ids.has(p.id) && p.team !== team) store.update('People', p.id, { team });
      return teacherView_(store, cfg);
    }
    case 'feedbackDone': {
      if (store.all('Feedback').find((f) => f.id === a.id)) store.remove('Feedback', a.id);
      return teacherView_(store, cfg);
    }
    case 'savePerson': {
      const p = need_(people.find((x) => x.id === a.id), 'That person was not found.');
      const patch = {};
      if (a.name != null) patch.name = need_(name_(a.name), 'A name is needed.');
      if (a.team != null) patch.team = need_(cfg.teams.find((t) => t === a.team), 'Pick a team.');
      if (a.ok != null) patch.ok = a.ok ? '1' : '0';
      if (a.role != null) {
        if (!who.owner) throw new Error('Only the teacher who set this up can change who is a teacher.');
        patch.role = a.role === 'teacher' ? 'teacher' : 'student';
      }
      store.update('People', p.id, patch);
      return teacherView_(store, cfg);
    }
    case 'removePerson': {
      const p = need_(people.find((x) => x.id === a.id), 'That person was not found.');
      if (p.role === 'teacher' && !who.owner) throw new Error('Only the teacher who set this up can remove a teacher.');
      store.remove('People', p.id);
      return teacherView_(store, cfg);
    }
    case 'addPeople': {
      // rows: [{ name, email, xp? }], or `text` with one "Name, email, starting XP" per line.
      const rows = Array.isArray(a.rows) ? a.rows : String(a.text || '').split(/\n/).map((line) => {
        const parts = line.split(/[,\t]/).map((s) => s.trim());
        const at = parts.findIndex((s) => /@/.test(s));
        return at < 0 ? null : { email: parts[at], name: parts[at === 0 ? 1 : 0], xp: parts.find((s, i) => i !== at && /^\d+$/.test(s)) };
      }).filter(Boolean);
      const team = need_(cfg.teams.find((t) => t === a.team), 'Pick a team.');
      const role = a.role === 'teacher' && who.owner ? 'teacher' : 'student';
      const taken = new Set(people.map((p) => p.email));
      let added = 0, skipped = 0;
      for (const r of rows.slice(0, 400)) {
        const mail = text_(r.email, 120).toLowerCase();
        const name = name_(r.name) || name_(mail.split('@')[0]);
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail) || taken.has(mail)) { skipped++; continue; }
        taken.add(mail);
        const p = { id: id_(), email: mail, name, team, role, ok: '1', look: '', joined_at: now };
        store.insert('People', p);
        const xp = Math.round(Number(r.xp));
        if (role === 'student' && xp > 0) store.insert('Claims', { id: id_(), person: p.id, quest: '', xp: String(xp_(xp, 1000)), status: 'approved', note: 'XP earned on the paper ladder', link: '', reply: '', by: email, created_at: now, decided_at: now });
        added++;
      }
      return Object.assign(teacherView_(store, cfg), { added, skipped });
    }
    case 'saveSetup': {
      const put = (k, v) => (store.all('Settings').find((r) => r.id === k) ? store.update('Settings', k, { value: v }) : store.insert('Settings', { id: k, value: v }));
      if (a.mins != null) {
        const mins = a.mins.map((m) => Math.round(Number(m)));
        if (mins.length !== RANKS.length || mins[0] !== 0 || mins.some((m, i) => !Number.isFinite(m) || (i > 0 && m <= mins[i - 1]))) throw new Error('Each rung needs more XP than the one below it.');
        put('mins', JSON.stringify(mins));
      }
      if (a.teams != null) {
        const teams = a.teams.map((t) => text_(t, 24)).filter(Boolean);
        need_(teams.length, 'At least one team is needed.');
        put('teams', JSON.stringify(teams));
      }
      if (a.openJoin != null) put('openJoin', a.openJoin ? '1' : '0');
      if (a.display != null) put('display', JSON.stringify(display_(a.display, config_(store).teams)));
      return { cfg: config_(store) };
    }
  }
  throw new Error('Unknown request: ' + method);
}
