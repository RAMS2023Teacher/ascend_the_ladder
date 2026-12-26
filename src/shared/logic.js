// Every rule of the game, written once. The browser demo runs this against localStorage and
// Apps Script runs the very same text against a Google Sheet (the build copies it to Logic.gs
// with import/export removed). So: no browser APIs, no Google APIs, only `store`.
//
// store.all(table) -> rows   store.insert(table, row)   store.update(table, id, patch)   store.remove(table, id)
// Every cell is text. Names end in _ so Apps Script never offers them to the browser directly.
import { RANKS, TEAMS, QUESTS, rankIndex, cleanLook } from './content.js';

export const TABLES = {
  People: ['id', 'email', 'name', 'team', 'role', 'ok', 'look', 'joined_at', 'section', 'game', 'tickets'],
  Claims: ['id', 'person', 'quest', 'xp', 'status', 'note', 'link', 'reply', 'by', 'created_at', 'decided_at'],
  Settings: ['id', 'value'],
  Feedback: ['id', 'person', 'kind', 'text', 'created_at'],
  Sections: ['id', 'name', 'teacher', 'game', 'created_at'],
  Games: ['id', 'person', 'gold', 'created_at', 'ticket', 'game'],
};

// Who is who. The teacher who deployed the app is the admin (`who.owner`): the admin adds teachers and puts each on a
// team. A teacher owns sections (classes) and a student is in one section. A teacher works with the students of their
// own sections; the admin may work with everyone. A teacher's row in People has role 'teacher' and their team in `team`.
// A student's section id is in `section`; a student from before sections existed has only `team`, and that name is
// treated as a section of the admin's until it is given to a teacher.

// Methods that change nothing. Apps Script skips the save lock for these.
export const READS = ['boot', 'board', 'teacher'];

const TEACHER_ONLY = ['teacher', 'decide', 'award', 'awardQuests', 'savePerson', 'removePerson', 'movePeople', 'addPeople', 'addSection', 'saveSection', 'removeSection', 'saveSetup', 'feedbackDone', 'giveTickets'];
const ADMIN_ONLY = ['saveTeacher', 'removeTeacher'];
const SHOWS = ['mine', 'team', 'all'];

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

function mail_(v) {
  const s = text_(v, 120).toLowerCase();
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s) ? s : '';
}

/** One line of a CSV or of cells copied from a spreadsheet, as its cells. */
function cells_(line) {
  if (line.indexOf('\t') >= 0) return line.split('\t').map((c) => c.trim());
  const out = [];
  let cur = '', quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') quoted = false; else cur += ch; }
    else if (ch === '"') quoted = true;
    else if (ch === ',') { out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

/**
 * A class list as rows of { email, name, xp }. Two shapes are read:
 * - a Google Classroom grade export (a heading row with First Name, Last Name and Email Address): the name becomes the
 *   first name and the first letter of the last name, and everything else on the row, grades included, is thrown away;
 * - plain lines of "Name, email, starting XP", where the name is kept as typed.
 */
export function roster_(text) {
  const lines = String(text || '').split(/\r?\n/).map(cells_);
  const at = lines.findIndex((c) => c.some((x) => /^e-?mail/i.test(x)) && c.some((x) => /^first/i.test(x)));
  if (at >= 0) {
    const head = lines[at].map((x) => x.toLowerCase());
    const col = (re) => head.findIndex((x) => re.test(x));
    const e = col(/^e-?mail/), f = col(/^first/), l = col(/^(last|family|sur)/);
    return lines.slice(at + 1).filter((c) => /@/.test(c[e] || '')).map((c) => {
      const first = text_(c[f], 40).replace(/\s+nmn$/i, ''), last = l >= 0 ? text_(c[l], 40) : ''; // "Nmn" is how some rosters write "no middle name"
      return { email: c[e], name: (first.slice(0, 16) + (last ? ' ' + last.charAt(0).toUpperCase() : '')).trim() };
    });
  }
  return lines.map((parts) => {
    const i = parts.findIndex((x) => /@/.test(x));
    return i < 0 ? null : { email: parts[i], name: parts[i === 0 ? 1 : 0], xp: parts.find((x, j) => j !== i && /^\d+$/.test(x)) };
  }).filter(Boolean);
}

/** The game's settings: the Sheet's values where they exist and make sense, else the defaults. `email` picks whose display choices. */
export function config_(store, email) {
  const rows = store.all('Settings');
  const get = (k) => { const r = rows.find((x) => x.id === k); return r ? r.value : ''; };
  const mins = json_(get('mins'), null);
  const okMins = Array.isArray(mins) && mins.length === RANKS.length && mins.every((m, i) => Number.isFinite(m) && (i === 0 ? m === 0 : m > mins[i - 1]));
  const teams = json_(get('teams'), null);
  const rank = Math.round(Number(get('gameRank') === '' ? 4 : get('gameRank'))), runs = Math.round(Number(get('gameRuns') || 3));
  const old = json_(get('display'), {}); // one choice for everyone, from before each teacher had their own
  return {
    ranks: RANKS.map((r, i) => ({ id: r.id, name: r.name, say: r.say, min: okMins ? mins[i] : r.min })),
    teams: Array.isArray(teams) && teams.length ? teams.map((t) => text_(t, 24)).filter(Boolean) : TEAMS.slice(),
    openJoin: get('openJoin') !== '0',
    display: display_(Object.assign({ land: old && old.land }, json_(get('display:' + (email || '')), {}))),
    gameRank: rank >= 0 && rank < RANKS.length ? rank : 4,
    gameRuns: runs >= 1 && runs <= 20 ? runs : 3,
    game: play_(json_(get('game:' + (email || '')), {})),
    guideLink: link_(get('guideLink')),
    studentGuide: link_(get('studentGuide')),
  };
}

/** What a teacher's wall display shows: their own sections, their team's, or everyone's; one section or each in turn (''); one land or each in turn (''). */
function display_(d) {
  const land = text_(d && d.land, 16);
  return { show: SHOWS.indexOf(d && d.show) >= 0 ? d.show : 'mine', section: text_(d && d.section, 40), land: /^[a-z]+$/.test(land) ? land : '' };
}

/**
 * When a teacher's own students may play the games. `when` is 'school' (the admin's rank and runs), 'rank' (this
 * teacher's own rank and runs a day), 'quest' (a ticket each time a quest is approved) or 'ticket' (only tickets
 * the teacher hands out). A ticket is one run, and a teacher may hand them out under any of the four.
 */
const WHENS = ['school', 'rank', 'quest', 'ticket'];
function play_(g) {
  const rank = Math.round(Number(g && g.rank)), runs = Math.round(Number(g && g.runs));
  return { when: WHENS.indexOf(g && g.when) >= 0 ? g.when : 'school', rank: rank >= 0 && rank < RANKS.length ? rank : 4, runs: runs >= 1 && runs <= 20 ? runs : 3 };
}
function playOf_(store, teacher) {
  const r = store.all('Settings').find((x) => x.id === 'game:' + teacher);
  return play_(r ? json_(r.value, {}) : {});
}

const keyOf_ = (p) => p.section || p.team || 'Unsorted';

/** Everyone and every section, with who teaches what. `admin` is the admin's email. */
function world_(store, admin) {
  const people = store.all('People');
  const teachers = {};
  for (const p of people) if (p.role === 'teacher') teachers[p.email] = p;
  const sections = store.all('Sections').map((s) => ({ id: s.id, name: s.name, teacher: s.teacher || admin, game: s.game === '1', real: true }));
  const byId = {};
  for (const s of sections) byId[s.id] = s;
  for (const p of people) {
    if (p.role === 'teacher') continue;
    const k = keyOf_(p);
    if (!byId[k]) sections.push((byId[k] = { id: k, name: k, teacher: admin, game: false, real: false }));
  }
  for (const s of sections) {
    const t = teachers[s.teacher];
    s.teacherName = t ? t.name : String(s.teacher).split('@')[0];
    s.team = t ? t.team : '';
    s.count = 0;
  }
  for (const p of people) if (p.role !== 'teacher') byId[keyOf_(p)].count++;
  sections.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  return { people, teachers, sections, byId, admin };
}

function totals_(claims) {
  const xp = {};
  for (const c of claims) if (c.status === 'approved') xp[c.person] = (xp[c.person] || 0) + (Number(c.xp) || 0);
  return xp;
}

/** What classmates may see of someone: never an email. */
function card_(p, claims, xp, cfg, w) {
  const mine = claims.filter((c) => c.person === p.id && c.status === 'approved');
  const items = {};
  for (const c of mine) if (c.quest) items[c.quest] = (items[c.quest] || 0) + 1;
  const total = Math.max(0, xp[p.id] || 0);
  const rung = rankIndex(total, cfg.ranks);
  const sec = w.byId[keyOf_(p)];
  return { id: p.id, name: p.name, section: sec.id, sectionName: sec.name, xp: total, rung, look: cleanLook(json_(p.look, {}), rung), items, quests: mine.filter((c) => c.quest).length };
}

/** The ladder for the sections `pick` lets through. */
export function board_(store, cfg, w, pick) {
  const claims = store.all('Claims');
  const xp = totals_(claims);
  const sections = w.sections.filter(pick);
  const ids = {};
  for (const s of sections) ids[s.id] = s;
  const shown = w.people.filter((p) => p.role !== 'teacher' && p.ok === '1' && ids[keyOf_(p)]);
  const byId = {};
  for (const p of shown) byId[p.id] = p;
  const recent = claims
    .filter((c) => c.status === 'approved' && c.quest && byId[c.person] && Number(c.xp) > 0)
    .sort((a, b) => (a.decided_at < b.decided_at ? 1 : -1)).slice(0, 40)
    .map((c) => ({ who: c.person, name: byId[c.person].name, section: keyOf_(byId[c.person]), quest: c.quest, xp: Number(c.xp), at: c.decided_at }));
  return { people: shown.map((p) => card_(p, claims, xp, cfg, w)), sections: sections.map((s) => ({ id: s.id, name: s.name, teacher: s.teacherName, team: s.team })), recent };
}

/**
 * Whether the games are open to a student, how many runs they have now, and their best in each.
 * The two games, Caravan and The Commander's Trial, share the runs: a finished run of either uses one.
 * Runs come from the day's allowance (when their rank or a teacher's tick opens the game) and from tickets.
 */
function game_(store, cfg, p, rung, w, now) {
  const runs = store.all('Games').filter((g) => g.person === p.id);
  const today = String(now).slice(0, 10);
  const sec = w.byId[keyOf_(p)], play = playOf_(store, sec.teacher);
  const rank = play.when === 'rank' ? play.rank : cfg.gameRank, perDay = play.when === 'rank' ? play.runs : cfg.gameRuns;
  const byRank = play.when === 'school' || play.when === 'rank';
  const daily = (byRank && rung >= rank) || p.game === '1' || sec.game;
  const tickets = Math.max(0, Math.round(Number(p.tickets)) || 0);
  const day = daily ? Math.max(0, perDay - runs.filter((g) => g.ticket !== '1' && String(g.created_at).slice(0, 10) === today).length) : 0;
  const best = (game) => runs.reduce((m, g) => ((g.game || '') === game ? Math.max(m, Number(g.gold) || 0) : m), 0);
  return {
    open: daily || tickets > 0,
    daily: !!daily,
    how: play.when,
    need: byRank ? cfg.ranks[rank].name : '',
    left: day + tickets,
    day,
    tickets,
    best: best(''), // Caravan, in gold
    trial: best('commander'), // The Commander's Trial, in points
  };
}

function mine_(store, person, cfg, w, now) {
  const claims = store.all('Claims');
  const card = card_(person, claims, totals_(claims), cfg, w);
  card.ok = person.ok === '1';
  card.teacher = w.byId[card.section].teacherName;
  card.game = game_(store, cfg, person, card.rung, w, now);
  card.claims = claims.filter((c) => c.person === person.id)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .map((c) => ({ id: c.id, quest: c.quest, xp: Number(c.xp) || 0, status: c.status, note: c.note, link: c.link, reply: c.reply, at: c.created_at }));
  return card;
}

/** What a teacher works with: the students, requests and feedback of the sections `owns` lets through. */
function teacherView_(store, cfg, w, ctx) {
  const claims = store.all('Claims');
  const xp = totals_(claims);
  const owns = (s) => s.teacher === ctx.email;
  const sections = w.sections.filter((s) => (ctx.all && ctx.owner) || owns(s));
  const ids = {};
  for (const s of sections) ids[s.id] = s;
  const kids = w.people.filter((p) => p.role !== 'teacher' && ids[keyOf_(p)]);
  const names = {};
  for (const p of kids) names[p.id] = p;
  const out = {
    all: !!(ctx.all && ctx.owner),
    people: kids.map((p) => Object.assign(card_(p, claims, xp, cfg, w), { email: p.email, ok: p.ok === '1', game: p.game === '1', tickets: Math.max(0, Math.round(Number(p.tickets)) || 0) })),
    pending: claims.filter((c) => c.status === 'pending' && names[c.person])
      .sort((a, b) => (a.created_at > b.created_at ? 1 : -1))
      .map((c) => ({ id: c.id, person: c.person, name: names[c.person].name, section: w.byId[keyOf_(names[c.person])].name, quest: c.quest, xp: Number(c.xp) || 0, note: c.note, link: c.link, at: c.created_at })),
    // the admin reads everything, from students and teachers alike; a teacher reads their own students'
    feedback: store.all('Feedback').filter((f) => ctx.owner || names[f.person])
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
      .map((f) => {
        const p = w.people.find((x) => x.id === f.person), t = !!p && p.role === 'teacher';
        return { id: f.id, name: p ? p.name : 'Someone', teacher: t, section: t ? 'Teacher' : p && w.byId[keyOf_(p)] ? w.byId[keyOf_(p)].name : '', kind: f.kind, text: f.text, at: f.created_at };
      }),
    sections: sections.map((s) => ({ id: s.id, name: s.name, teacher: s.teacherName, team: s.team, game: s.game, count: s.count, mine: owns(s) })),
  };
  if (ctx.owner) {
    const rows = Object.keys(w.teachers).map((k) => w.teachers[k]);
    out.teachers = rows.map((t) => ({ id: t.id, email: t.email, name: t.name, team: t.team, admin: t.email === w.admin, sections: w.sections.filter((s) => s.teacher === t.email).length }));
    if (!w.teachers[w.admin]) out.teachers.unshift({ id: '', email: w.admin, name: String(w.admin).split('@')[0], team: '', admin: true, sections: w.sections.filter((s) => s.teacher === w.admin).length });
  }
  return out;
}

function need_(v, msg) { if (!v) throw new Error(msg); return v; }

/**
 * The one way in. `who` is { email, owner, admin } and comes from Google sign-in on the server, never from the page:
 * `owner` says the asker is the admin, `admin` is the admin's email. Returns plain data; throws an Error whose message
 * is fit to show a student.
 */
export function handle_(store, who, method, args, now) {
  const a = args || {};
  const email = String(who.email || '').toLowerCase();
  need_(email, 'Please sign in with your school Google account.');
  const owner = !!who.owner;
  const cfg = config_(store, email);
  let w = world_(store, String(who.admin || (owner ? email : '')).toLowerCase());
  const people = w.people;
  let me = people.find((p) => p.email === email) || null;
  const teacher = owner || !!(me && me.role === 'teacher');
  if (ADMIN_ONLY.includes(method) && !owner) throw new Error('Only the admin can do that.');
  if (TEACHER_ONLY.includes(method) && !teacher) throw new Error('Only a teacher can do that.');

  // whose sections "mine" means: a teacher's own, a student's teacher's
  const mineOf = () => (teacher ? email : me ? w.byId[keyOf_(me)].teacher : '');
  const scope = (name) => {
    const t = mineOf(), team = w.teachers[t] ? w.teachers[t].team : '';
    if (teacher && name === 'all') return () => true;
    if (teacher && name === 'team' && team) return (s) => s.team === team;
    return (s) => s.teacher === t;
  };
  const owns = (s) => !!s && (owner || s.teacher === email);
  const student = (id) => {
    const p = need_(people.find((x) => x.id === id && x.role !== 'teacher'), 'That student was not found.');
    if (!owns(w.byId[keyOf_(p)])) throw new Error('That student is not in one of your sections.');
    return p;
  };
  const view = (extra) => { w = world_(store, w.admin); return Object.assign(teacherView_(store, cfg, w, { email, owner, all: !!a.all }), extra); };
  const mine = () => mine_(store, me, cfg, world_(store, w.admin), now);
  // put the rows of a class list into a section: new students are added, and a student already here moves over with their XP
  const enroll = (rows, sec) => {
    const out = { added: 0, moved: 0, skipped: 0 };
    const known = {};
    for (const p of people) known[p.email] = p;
    for (const r of rows.slice(0, 400)) {
      const mail = mail_(r.email), name = name_(r.name) || name_(mail.split('@')[0]);
      const old = known[mail];
      if (!mail || old === true) { out.skipped++; continue; }
      if (old) {
        const from = w.byId[keyOf_(old)];
        if (old.role === 'teacher' || from.id === sec.id || !(owns(from) || !from.real)) { out.skipped++; continue; }
        store.update('People', old.id, { section: sec.id });
        out.moved++; continue;
      }
      known[mail] = true;
      const p = { id: id_(), email: mail, name, team: '', role: 'student', ok: '1', look: '', joined_at: now, section: sec.id, game: '', tickets: '' };
      store.insert('People', p);
      const xp = Math.round(Number(r.xp));
      if (xp > 0) store.insert('Claims', { id: id_(), person: p.id, quest: '', xp: String(xp_(xp, 1000)), status: 'approved', note: 'XP earned on the paper ladder', link: '', reply: '', by: email, created_at: now, decided_at: now });
      out.added++;
    }
    return out;
  };
  const rowsOf = () => (Array.isArray(a.rows) ? a.rows : roster_(a.text));

  switch (method) {
    case 'boot': {
      const out = { cfg, role: teacher ? 'teacher' : me ? 'student' : cfg.openJoin ? 'new' : 'closed', board: board_(store, cfg, w, scope(teacher ? cfg.display.show : 'mine')) };
      if (out.role === 'new') out.sections = w.sections.map((s) => ({ id: s.id, name: s.name, teacher: s.teacherName }));
      if (me && !teacher) out.me = mine_(store, me, cfg, w, now);
      if (teacher) { out.waiting = teacherView_(store, cfg, w, { email, owner }).pending.length; out.owner = owner; }
      return out;
    }
    case 'board':
      need_(me || teacher, 'Join first.');
      return Object.assign(board_(store, cfg, w, scope(teacher ? a.scope || cfg.display.show : 'mine')), teacher ? { display: cfg.display } : {});

    // Students ---------------------------------------------------------------------------------
    case 'join': {
      if (teacher) throw new Error('Teachers do not need to join.');
      if (me) return mine();
      need_(cfg.openJoin, 'Ask your teacher to add you.');
      const name = need_(name_(a.name), 'Type the first name you go by.');
      const sec = need_(w.byId[a.section], 'Pick your class.');
      // A self-typed name stays off the class display until a teacher has seen it.
      me = { id: id_(), email, name, team: '', role: 'student', ok: '0', look: JSON.stringify(cleanLook(a.look, 0)), joined_at: now, section: sec.id, game: '', tickets: '' };
      store.insert('People', me);
      return mine();
    }
    case 'saveLook': {
      need_(me, 'Join first.');
      const rung = card_(me, store.all('Claims'), totals_(store.all('Claims')), cfg, w).rung;
      store.update('People', me.id, { look: JSON.stringify(cleanLook(a.look, rung)) });
      me = Object.assign({}, me, { look: JSON.stringify(cleanLook(a.look, rung)) });
      return mine_(store, me, cfg, w, now);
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
      return mine();
    }
    case 'cancel': {
      need_(me, 'Join first.');
      const c = store.all('Claims').find((x) => x.id === a.id && x.person === me.id);
      if (c && c.status !== 'approved') store.remove('Claims', c.id);
      return mine();
    }
    case 'feedback': {
      // a bug report or an idea: a student's goes to their teacher and the admin, a teacher's to the admin
      need_(me, 'Join first.');
      const say = need_(text_(a.text, me.role === 'teacher' ? 1000 : 400), 'Type what you want to tell us.');
      const most = me.role === 'teacher' ? 20 : 5;
      if (store.all('Feedback').filter((f) => f.person === me.id).length >= most) throw new Error(me.role === 'teacher' ? 'You have sent a lot already. The admin will read them soon.' : 'You have sent a lot already. Your teacher will read them soon.');
      store.insert('Feedback', { id: id_(), person: me.id, kind: a.kind === 'bug' ? 'bug' : 'idea', text: say, created_at: now });
      return { ok: true };
    }
    case 'gameDone': {
      // a finished run of a game: `gold` is its score, `game` is 'commander' or nothing for Caravan. It gives no XP: the ladder is for classwork.
      need_(me && !teacher, 'Join first.');
      const g = mine().game;
      need_(g.open, 'The game is still locked.');
      need_(g.left > 0, g.daily ? 'You have played all your runs for today.' : 'You need a ticket to play.');
      // the day's runs are used first; after that a run costs a ticket
      if (!g.day) store.update('People', me.id, { tickets: String(g.tickets - 1) });
      store.insert('Games', { id: id_(), person: me.id, gold: String(Math.max(0, Math.min(100000, Math.round(Number(a.gold)) || 0))), created_at: now, ticket: g.day ? '' : '1', game: a.game === 'commander' ? 'commander' : '' });
      return mine();
    }

    // Teachers ---------------------------------------------------------------------------------
    case 'teacher':
      return view({ cfg });
    case 'decide': {
      const c = need_(store.all('Claims').find((x) => x.id === a.id), 'That request is gone. Reload.');
      student(c.person);
      if (c.status !== 'pending') throw new Error('Someone already answered that one.');
      const patch = a.ok
        ? { status: 'approved', xp: String(xp_(a.xp == null ? c.xp : a.xp, 100)) }
        : { status: 'returned' };
      store.update('Claims', c.id, Object.assign(patch, { reply: text_(a.reply, 200), by: email, decided_at: now }));
      // where the student's teacher gives a game ticket for each approved quest
      const p = people.find((x) => x.id === c.person);
      if (a.ok && playOf_(store, w.byId[keyOf_(p)].teacher).when === 'quest') store.update('People', p.id, { tickets: String(Math.min(99, (Math.round(Number(p.tickets)) || 0) + 1)) });
      return view();
    }
    case 'award': {
      const p = student(a.person);
      const quest = a.quest ? need_(QUESTS.find((q) => q.id === a.quest), 'That quest was not found.') : null;
      const xp = xp_(a.xp == null && quest ? quest.xp : a.xp);
      if (!xp) throw new Error('How much XP?');
      store.insert('Claims', { id: id_(), person: p.id, quest: quest ? quest.id : '', xp: String(xp), status: 'approved', note: text_(a.note, 200), link: '', reply: '', by: email, created_at: now, decided_at: now });
      return view();
    }
    case 'awardQuests': {
      // quests a student finished on paper: each one ticked becomes an approved quest, once
      const p = student(a.person);
      const have = new Set(store.all('Claims').filter((c) => c.person === p.id && c.status === 'approved').map((c) => c.quest));
      for (const id of Array.isArray(a.quests) ? a.quests.slice(0, 60) : []) {
        const quest = QUESTS.find((q) => q.id === id);
        if (!quest || have.has(quest.id)) continue;
        have.add(quest.id);
        store.insert('Claims', { id: id_(), person: p.id, quest: quest.id, xp: String(quest.xp), status: 'approved', note: 'Done on paper', link: '', reply: '', by: email, created_at: now, decided_at: now });
      }
      return view();
    }
    case 'giveTickets': {
      // game tickets, one run each: to the students ticked, or to a whole section
      const n = Math.max(1, Math.min(10, Math.round(Number(a.n)) || 1));
      let to = (Array.isArray(a.ids) ? a.ids : []).slice(0, 400).map(student);
      if (a.section) { const sec = w.byId[a.section]; need_(owns(sec), 'Pick one of your sections.'); to = people.filter((p) => p.role !== 'teacher' && keyOf_(p) === sec.id); }
      for (const p of to) store.update('People', p.id, { tickets: String(Math.min(99, (Math.round(Number(p.tickets)) || 0) + n)) });
      return view({ gave: to.length });
    }
    case 'movePeople': {
      const sec = w.byId[a.section];
      need_(owns(sec), 'Pick one of your sections.');
      for (const id of (Array.isArray(a.ids) ? a.ids : []).slice(0, 400)) { const p = student(id); if (keyOf_(p) !== sec.id) store.update('People', p.id, { section: sec.id }); }
      return view();
    }
    case 'feedbackDone': {
      const f = store.all('Feedback').find((x) => x.id === a.id);
      if (f) { if (!owner) student(f.person); store.remove('Feedback', f.id); }
      return view();
    }
    case 'savePerson': {
      const p = student(a.id);
      const patch = {};
      if (a.name != null) patch.name = need_(name_(a.name), 'A name is needed.');
      if (a.section != null) { need_(owns(w.byId[a.section]), 'Pick one of your sections.'); patch.section = a.section; }
      if (a.ok != null) patch.ok = a.ok ? '1' : '0';
      if (a.game != null) patch.game = a.game ? '1' : '';
      store.update('People', p.id, patch);
      return view();
    }
    case 'removePerson': {
      store.remove('People', student(a.id).id);
      return view();
    }
    case 'addSection': {
      // a new section of the asker's, filled from a class list in the same step
      const name = need_(text_(a.name, 40), 'Give the section a name.');
      const sec = { id: id_(), name, teacher: email, game: false, real: true };
      store.insert('Sections', { id: sec.id, name, teacher: email, game: '', created_at: now });
      return view(Object.assign(enroll(rowsOf(), sec), { section: sec.id }));
    }
    case 'addPeople': {
      const sec = w.byId[a.section];
      need_(owns(sec), 'Pick one of your sections.');
      return view(enroll(rowsOf(), sec));
    }
    case 'saveSection': {
      const sec = w.byId[a.id];
      need_(owns(sec), 'That section was not found.');
      const row = { id: sec.id, name: sec.name, teacher: sec.teacher, game: sec.game ? '1' : '', created_at: now };
      if (a.name != null) row.name = need_(text_(a.name, 40), 'Give the section a name.');
      if (a.game != null) row.game = a.game ? '1' : '';
      if (a.teacher != null) {
        if (!owner) throw new Error('Only the admin can give a section to another teacher.');
        row.teacher = need_(a.teacher === w.admin ? w.admin : w.teachers[String(a.teacher).toLowerCase()] && String(a.teacher).toLowerCase(), 'That teacher was not found.');
      }
      if (sec.real) store.update('Sections', sec.id, { name: row.name, teacher: row.teacher, game: row.game });
      else store.insert('Sections', row); // a group from before sections existed becomes a real section, under the same name
      return view();
    }
    case 'removeSection': {
      const sec = w.byId[a.id];
      need_(owns(sec), 'That section was not found.');
      if (sec.count) throw new Error('Move or remove its ' + sec.count + ' students first.');
      if (sec.real) store.remove('Sections', sec.id);
      return view();
    }
    case 'saveTeacher': {
      const mail = need_(mail_(a.email), 'Type the teacher’s school email.');
      const team = a.team ? need_(cfg.teams.find((t) => t === a.team), 'Pick a team.') : '';
      const old = people.find((p) => p.email === mail);
      const name = name_(a.name) || (old && old.name) || name_(mail.split('@')[0]);
      if (old) store.update('People', old.id, { name, team, role: 'teacher', ok: '1' });
      else store.insert('People', { id: id_(), email: mail, name, team, role: 'teacher', ok: '1', look: '', joined_at: now, section: '', game: '', tickets: '' });
      return view();
    }
    case 'removeTeacher': {
      const t = need_(people.find((p) => p.id === a.id && p.role === 'teacher'), 'That teacher was not found.');
      // their sections and students stay, in the admin's care
      for (const s of w.sections) if (s.real && s.teacher === t.email && t.email !== w.admin) store.update('Sections', s.id, { teacher: '' });
      store.remove('People', t.id);
      return view();
    }
    case 'saveSetup': {
      const put = (k, v) => (store.all('Settings').find((r) => r.id === k) ? store.update('Settings', k, { value: v }) : store.insert('Settings', { id: k, value: v }));
      if (!owner && ['mins', 'teams', 'openJoin', 'gameRank', 'gameRuns', 'guideLink', 'studentGuide'].some((k) => a[k] != null)) throw new Error('Only the admin can change that.');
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
      if (a.gameRank != null) put('gameRank', String(Math.max(0, Math.min(RANKS.length - 1, Math.round(Number(a.gameRank)) || 0))));
      if (a.gameRuns != null) put('gameRuns', String(Math.max(1, Math.min(20, Math.round(Number(a.gameRuns)) || 3))));
      if (a.guideLink != null) put('guideLink', link_(a.guideLink));
      if (a.studentGuide != null) put('studentGuide', link_(a.studentGuide));
      if (a.display != null) put('display:' + email, JSON.stringify(display_(a.display)));
      if (a.game != null) put('game:' + email, JSON.stringify(play_(a.game)));
      return { cfg: config_(store, email) };
    }
  }
  throw new Error('Unknown request: ' + method);
}
