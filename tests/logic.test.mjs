// The rules of the game, run against a store kept in memory. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, existsSync } from 'node:fs';
import { handle_, TABLES, roster_ } from '../src/shared/logic.js';
import { QUESTS, RANKS, PARTS, cleanLook, rankIndex } from '../src/shared/content.js';

function memory() {
  const db = {};
  for (const t of Object.keys(TABLES)) db[t] = [];
  return {
    db,
    all: (t) => db[t],
    insert: (t, row) => { db[t].push({ ...row }); },
    update: (t, id, patch) => { Object.assign(db[t].find((r) => r.id === id), patch); },
    remove: (t, id) => { db[t] = db[t].filter((r) => r.id !== id); },
  };
}
const OWNER = { email: 'teacher@school.test', owner: true };
const kid = (n) => ({ email: n + '@school.test', owner: false, admin: OWNER.email });
/** Make a section of the admin's and return its id. */
const period = (s, text = '', name = 'Period 1', who = OWNER) => run(s, who, 'addSection', { name, text }).section;
const now = () => new Date().toISOString();
const run = (store, who, method, args) => handle_(store, who, method, args, now());

test('every quest in the doc is here, with 5, 10 or 20 XP and a treasure', () => {
  assert.equal(QUESTS.length, 31);
  for (const xp of [5, 10, 20]) assert.equal(QUESTS.filter((q) => q.xp === xp && !q.kind).length, 9);
  const digital = QUESTS.filter((q) => q.kind === 'digital');
  assert.equal(digital.length, 4);
  for (const q of digital) assert.match(q.link, /^https:\/\//, q.id);
  for (const q of digital) for (const st of q.steps) assert.ok(st.say.split(/\s+/).length <= 20, q.id + ' has a step that says too much');
  assert.equal(new Set(QUESTS.map((q) => q.id)).size, QUESTS.length);
  for (const q of QUESTS) { assert.ok(q.item && q.icon && q.do, q.id); assert.ok(q.do.split(/\s+/).length <= 20, q.id + ' says too much'); }
});

test('ranks climb, and the top four match the poster', () => {
  RANKS.forEach((r, i) => { if (i) assert.ok(r.min > RANKS[i - 1].min); });
  assert.deepEqual(RANKS.slice(-4).map((r) => r.min), [100, 140, 180, 250]);
  assert.equal(rankIndex(0), 0); assert.equal(rankIndex(5), 1); assert.equal(rankIndex(99), 4); assert.equal(rankIndex(999), 8);
});

test('a student cannot wear what their rung has not unlocked', () => {
  assert.equal(cleanLook({ hat: 'crown', tunic: 't2' }, 1).hat, 'none');
  assert.equal(cleanLook({ hat: 'crown' }, 8).hat, 'crown');
  assert.equal(cleanLook({ hat: '<script>' }, 8).hat, 'none');
  for (const slot of Object.keys(PARTS)) assert.ok(!(PARTS[slot][0].rank > 0), slot + ' needs a free first choice');
});

test('a quest goes from student to teacher to XP and a treasure', () => {
  const s = memory();
  assert.equal(run(s, kid('ari'), 'boot').role, 'new');
  const p1 = period(s);
  assert.deepEqual(run(s, kid('ari'), 'boot').sections.map((x) => x.name), ['Period 1']);
  assert.throws(() => run(s, kid('ari'), 'join', { name: 'Ari', section: 'nope' }), /Pick your class/);
  let me = run(s, kid('ari'), 'join', { name: 'Ari', section: p1 });
  assert.equal(me.ok, false);
  assert.equal(run(s, OWNER, 'boot').board.people.length, 0, 'a self-typed name is hidden until a teacher lets it in');
  run(s, OWNER, 'savePerson', { id: me.id, ok: true });
  me = run(s, kid('ari'), 'claim', { quest: 'border', note: 'I drew it and put it in the bin.' });
  assert.equal(me.xp, 0);
  assert.throws(() => run(s, kid('ari'), 'claim', { quest: 'border', note: 'I did it once more.' }), /already/);
  assert.throws(() => run(s, kid('ari'), 'claim', { quest: 'haiku', note: 'Done' }), /full sentence/);
  const t = run(s, OWNER, 'teacher');
  assert.equal(t.pending.length, 1);
  run(s, OWNER, 'decide', { id: t.pending[0].id, ok: true });
  me = run(s, kid('ari'), 'boot').me;
  assert.equal(me.xp, 10); assert.equal(me.rung, 1); assert.equal(me.items.border, 1);
  assert.throws(() => run(s, OWNER, 'decide', { id: t.pending[0].id, ok: true }), /already/);
});

test('students cannot do teacher things, or touch each other', () => {
  const s = memory();
  period(s, 'Ari, ari@school.test, 30\nBea, bea@school.test');
  for (const m of ['teacher', 'decide', 'award', 'savePerson', 'removePerson', 'addPeople', 'addSection', 'saveSection', 'movePeople', 'saveSetup']) assert.throws(() => run(s, kid('ari'), m, {}), /Only a teacher/, m);
  assert.throws(() => run(s, kid('stranger'), 'board'), /Join/);
  const bea = run(s, kid('bea'), 'claim', { quest: 'haiku', note: 'I wrote a haiku about the Nile.' });
  run(s, kid('ari'), 'cancel', { id: bea.claims[0].id });
  assert.equal(run(s, kid('bea'), 'boot').me.claims.length, 1, "Ari cannot cancel Bea's request");
  const ari = run(s, kid('ari'), 'boot');
  assert.equal(ari.me.xp, 30, 'XP from the paper ladder came across');
  assert.ok(!JSON.stringify(ari).includes('bea@school.test'), 'classmates never see an email');
  assert.equal(run(s, kid('ari'), 'saveLook', { look: { hat: 'crown', pet: 'cat' } }).look.hat, 'none');
});

test('each teacher works with their own sections; the admin adds teachers and sees everyone', () => {
  const s = memory();
  const rivera = kid('rivera'), okafor = kid('okafor');
  assert.throws(() => run(s, rivera, 'saveTeacher', { email: 'x@school.test' }), /Only the admin/);
  run(s, OWNER, 'saveTeacher', { email: 'Rivera@school.test', name: 'Ms Rivera', team: 'Team 2' });
  run(s, OWNER, 'saveTeacher', { email: 'okafor@school.test', name: 'Mr Okafor', team: 'Team 2' });
  run(s, OWNER, 'saveTeacher', { email: OWNER.email, name: 'Mr P', team: 'Team 3' });
  assert.equal(run(s, rivera, 'boot').role, 'teacher');
  const r1 = period(s, 'Ari, ari@school.test\nBea, bea@school.test', 'Rivera 1st', rivera);
  period(s, 'Cruz, cruz@school.test', 'Okafor 2nd', okafor);
  period(s, 'Dara, dara@school.test', 'Mr P 5th');

  // a teacher sees and changes only their own students
  let t = run(s, rivera, 'teacher');
  assert.deepEqual(t.people.map((p) => p.name).sort(), ['Ari', 'Bea']);
  assert.deepEqual(t.sections.map((x) => x.name), ['Rivera 1st']);
  assert.equal(t.teachers, undefined, 'only the admin sees the list of teachers');
  const cruz = run(s, okafor, 'teacher').people[0];
  assert.throws(() => run(s, rivera, 'award', { person: cruz.id, xp: 5 }), /not in one of your sections/);
  assert.throws(() => run(s, rivera, 'savePerson', { id: cruz.id, name: 'Zed' }), /not in one of your sections/);
  assert.throws(() => run(s, rivera, 'movePeople', { ids: [cruz.id], section: r1 }), /not in one of your sections/);
  run(s, kid('cruz'), 'claim', { quest: 'haiku', note: 'I wrote a haiku about rivers.' });
  assert.equal(run(s, rivera, 'teacher').pending.length, 0);
  assert.throws(() => run(s, rivera, 'decide', { id: run(s, okafor, 'teacher').pending[0].id, ok: true }), /not in one of your sections/);
  run(s, okafor, 'decide', { id: run(s, okafor, 'teacher').pending[0].id, ok: true });
  assert.throws(() => run(s, rivera, 'saveSetup', { mins: [0, 5, 25, 50, 75, 100, 150, 200, 300] }), /Only the admin/);
  assert.equal(run(s, rivera, 'addSection', { name: 'Rivera 2nd', text: 'Cruz, cruz@school.test\nEli, eli@school.test' }).skipped, 1, 'a student in another teacher’s section is not taken');

  // the admin can see everyone, and give a section to another teacher
  t = run(s, OWNER, 'teacher', { all: true });
  assert.equal(t.people.length, 5);
  assert.deepEqual(t.teachers.map((x) => x.name + ':' + x.team + ':' + x.sections).sort(), ['Mr Okafor:Team 2:1', 'Mr P:Team 3:1', 'Ms Rivera:Team 2:2']);
  assert.deepEqual(run(s, OWNER, 'teacher').people.map((p) => p.name), ['Dara'], 'without asking for everyone, the admin sees their own sections');
  run(s, OWNER, 'award', { person: cruz.id, xp: 5 });

  // what a ladder shows: a teacher's own sections, their team's, or everyone's; a student sees their teacher's
  const names = (b) => b.people.map((p) => p.name).sort().join();
  assert.equal(names(run(s, rivera, 'boot').board), 'Ari,Bea,Eli');
  assert.equal(names(run(s, rivera, 'board', { scope: 'team' })), 'Ari,Bea,Cruz,Eli');
  assert.equal(names(run(s, rivera, 'board', { scope: 'all' })), 'Ari,Bea,Cruz,Dara,Eli');
  assert.equal(names(run(s, kid('ari'), 'board', { scope: 'all' })), 'Ari,Bea,Eli', 'a student cannot widen it');
  run(s, rivera, 'saveSetup', { display: { show: 'team', section: r1, land: 'rome' } });
  assert.deepEqual(run(s, rivera, 'boot').cfg.display, { show: 'team', section: r1, land: 'rome' });
  assert.equal(names(run(s, rivera, 'boot').board), 'Ari,Bea,Cruz,Eli');
  assert.deepEqual(run(s, okafor, 'boot').cfg.display, { show: 'mine', section: '', land: '' }, 'each teacher has their own display choices');
  assert.ok(!JSON.stringify(run(s, kid('ari'), 'boot')).includes('rivera@'), 'students are not sent teacher emails');

  // removing a teacher leaves their students with the admin
  run(s, OWNER, 'removeTeacher', { id: run(s, OWNER, 'teacher').teachers.find((x) => x.name === 'Mr Okafor').id });
  assert.equal(run(s, okafor, 'boot').role, 'new');
  assert.deepEqual(run(s, OWNER, 'teacher').people.map((p) => p.name).sort(), ['Cruz', 'Dara']);
});

test('a class list from Google Classroom keeps first name and last initial, and nothing else', () => {
  const csv = ['Last Name,First Name,Email Address,0.1 - Sign in,"2.1: Hello, Sprite!"', 'Date,,,"Sep 28, 2026","Oct 5, 2026"', 'Points,,,5.0,5.0',
    'Moss,Maya,mossmay@school.test,5.0,5.0', 'Reyes,Maya,reyesmay@school.test,5.0,', 'St. Pierre,Jo Nmn,stpierrejo@school.test,5.0,4.0', 'De La Cruz,Sol,delacruzsol@school.test,,', ''].join('\r\n');
  assert.deepEqual(roster_(csv), [{ email: 'mossmay@school.test', name: 'Maya M' }, { email: 'reyesmay@school.test', name: 'Maya R' }, { email: 'stpierrejo@school.test', name: 'Jo S' }, { email: 'delacruzsol@school.test', name: 'Sol D' }]);
  assert.deepEqual(roster_('First Name\tLast Name\tEmail\nAri\tStone\tari@school.test'), [{ email: 'ari@school.test', name: 'Ari S' }], 'cells copied from a spreadsheet work too');
  const s = memory();
  const r = run(s, OWNER, 'addSection', { name: '6th Monday 1st', text: csv });
  assert.equal(r.added, 4);
  assert.ok(r.people.every((p) => p.xp === 0), 'grades never become XP');
  assert.ok(!JSON.stringify(s.db).includes('Moss') && !JSON.stringify(s.db).includes('5.0'), 'last names and grades are not kept anywhere');
});

test('students from before sections existed keep their XP, and a class list moves them into a section', () => {
  const s = memory();
  s.db.People.push({ id: 'old1', email: 'ari@school.test', name: 'Ari', team: 'Team 3', role: 'student', ok: '1', look: '', joined_at: now() });
  s.db.Claims.push({ id: 'c1', person: 'old1', quest: 'novel', xp: '20', status: 'approved', note: '', link: '', reply: '', by: '', created_at: now(), decided_at: now() });
  s.db.People.push({ id: 't1', email: 'rivera@school.test', name: 'Ms Rivera', team: 'Team 2', role: 'teacher', ok: '1', look: '', joined_at: now() });
  let t = run(s, OWNER, 'teacher');
  assert.deepEqual(t.sections.map((x) => x.name + ':' + x.count), ['Team 3:1'], 'the old team shows as a section of the admin’s');
  assert.equal(run(s, kid('ari'), 'boot').me.xp, 20);
  s.db.People.push({ id: 'old2', email: 'bea@school.test', name: 'Bea', team: 'Team 9', role: 'student', ok: '1', look: '', joined_at: now() });
  assert.equal(run(s, kid('rivera'), 'addSection', { name: 'Rivera 3rd', text: 'Bea, bea@school.test' }).moved, 1, 'a teacher’s class list takes their students out of an old team');
  run(s, OWNER, 'saveSection', { id: 'Team 3', name: 'Old Team 3' });
  assert.deepEqual(run(s, OWNER, 'teacher').sections.map((x) => x.name + ':' + x.count), ['Old Team 3:1'], 'renaming it keeps its students');
  const r = run(s, kid('rivera'), 'addSection', { name: 'Rivera 1st', text: 'Ari, ari@school.test' });
  assert.equal(r.moved, 0, 'once a section is the admin’s own, another teacher cannot take its students');
  run(s, OWNER, 'movePeople', { ids: ['old1'], section: r.section });
  assert.deepEqual(run(s, kid('rivera'), 'teacher').people.map((p) => p.name + ':' + p.xp + ':' + p.sectionName).sort(), ['Ari:20:Rivera 1st', 'Bea:0:Rivera 3rd']);
  assert.throws(() => run(s, OWNER, 'removeSection', { id: r.section }), /Move or remove/);
  run(s, OWNER, 'removeSection', { id: 'Team 3' });
  assert.deepEqual(run(s, OWNER, 'teacher', { all: true }).sections.map((x) => x.name), ['Rivera 1st', 'Rivera 3rd']);
});

test('the game opens at a rank or when a teacher unlocks it, with a few runs a day and no XP', () => {
  const s = memory();
  const p1 = period(s, 'Ari, ari@school.test\nBea, bea@school.test, 80');
  let ari = run(s, kid('ari'), 'boot').me;
  assert.deepEqual(ari.game, { open: false, daily: false, how: 'school', need: 'Explorer', left: 0, day: 0, tickets: 0, best: 0, trial: 0 });
  assert.throws(() => run(s, kid('ari'), 'gameDone', { gold: 500 }), /locked/);
  assert.equal(run(s, kid('bea'), 'boot').me.game.open, true, 'an Explorer has it');
  run(s, OWNER, 'savePerson', { id: ari.id, game: true });
  assert.equal(run(s, kid('ari'), 'gameDone', { gold: 420.4 }).game.best, 420);
  run(s, kid('ari'), 'gameDone', { gold: 100 }); 
  ari = run(s, kid('ari'), 'gameDone', { gold: 9e9 });
  assert.deepEqual([ari.game.left, ari.game.best, ari.xp], [0, 100000, 0]);
  assert.throws(() => run(s, kid('ari'), 'gameDone', { gold: 1 }), /all your runs/);
  assert.throws(() => run(s, kid('ari'), 'gameDone', { game: 'commander', gold: 1 }), /all your runs/, 'the games share the runs');
  run(s, OWNER, 'giveTickets', { ids: [ari.id] });
  ari = run(s, kid('ari'), 'gameDone', { game: 'commander', gold: 480 });
  assert.deepEqual([ari.game.left, ari.game.best, ari.game.trial, ari.xp], [0, 100000, 480, 0], 'each game keeps its own best, and neither gives XP');
  assert.equal(handle_(s, kid('ari'), 'boot', {}, new Date(Date.now() + 2 * 86400000).toISOString()).me.game.left, 3, 'a new day brings new runs');
  run(s, OWNER, 'savePerson', { id: ari.id, game: false });
  run(s, OWNER, 'saveSection', { id: p1, game: true });
  assert.equal(run(s, kid('ari'), 'boot').me.game.open, true, 'a whole section can be unlocked');
  run(s, OWNER, 'saveSetup', { gameRank: 0, gameRuns: 1 });
  assert.equal(run(s, kid('bea'), 'boot').me.game.left, 1);
});

test('each teacher chooses when their students play: the school rule, their own rank, a ticket per quest, or tickets by hand', () => {
  const s = memory();
  period(s, 'Ari, ari@school.test\nBea, bea@school.test, 80');
  const rivera = { email: 'rivera@school.test', owner: false, admin: OWNER.email };
  run(s, OWNER, 'saveTeacher', { email: rivera.email, name: 'Ms Rivera', team: 'Team 2' });
  let t = run(s, rivera, 'addSection', { name: 'Rivera 2nd', text: 'Cal, cal@school.test\nDee, dee@school.test' });
  const [cal, dee] = t.people;
  const game = (n) => run(s, kid(n), 'boot').me.game;

  // her own rank and runs, without touching the admin's students
  assert.deepEqual(run(s, rivera, 'saveSetup', { game: { when: 'rank', rank: 0, runs: 2 } }).cfg.game, { when: 'rank', rank: 0, runs: 2 });
  assert.deepEqual([game('cal').open, game('cal').left, game('ari').open], [true, 2, false]);
  assert.equal(run(s, rivera, 'saveSetup', { game: { when: 'nonsense', rank: 99 } }).cfg.game.when, 'school');

  // tickets by hand: nobody plays by rank, a ticket is one run and is used up
  run(s, rivera, 'saveSetup', { game: { when: 'ticket' } });
  assert.deepEqual([game('cal').open, game('cal').how, game('cal').need], [false, 'ticket', '']);
  assert.throws(() => run(s, kid('cal'), 'gameDone', { gold: 5 }), /locked/);
  t = run(s, rivera, 'giveTickets', { ids: [cal.id], n: 2 });
  assert.equal(t.gave, 1); assert.equal(t.people.find((p) => p.id === cal.id).tickets, 2);
  assert.deepEqual([game('cal').open, game('cal').left, game('dee').open], [true, 2, false]);
  run(s, kid('cal'), 'gameDone', { gold: 50 });
  assert.equal(run(s, kid('cal'), 'gameDone', { gold: 60 }).game.left, 0);
  assert.throws(() => run(s, kid('cal'), 'gameDone', { gold: 5 }), /locked/);
  assert.equal(run(s, rivera, 'giveTickets', { section: t.sections[0].id }).gave, 2, 'a ticket for the whole section');
  assert.throws(() => run(s, rivera, 'giveTickets', { ids: [run(s, OWNER, 'teacher').people[0].id] }), /not in one of your sections/);
  assert.throws(() => run(s, kid('cal'), 'giveTickets', { ids: [cal.id] }), /Only a teacher/);

  // a ticket for each approved quest
  run(s, rivera, 'saveSetup', { game: { when: 'quest' } });
  run(s, kid('dee'), 'claim', { quest: 'border', note: 'I drew the border on paper.' });
  t = run(s, rivera, 'teacher');
  run(s, rivera, 'decide', { id: t.pending[0].id, ok: true });
  assert.equal(game('dee').tickets, 2);
  run(s, kid('dee'), 'claim', { quest: 'haiku', note: 'I wrote a haiku about Rome.' });
  run(s, rivera, 'decide', { id: run(s, rivera, 'teacher').pending[0].id, ok: false });
  assert.equal(game('dee').tickets, 2, 'a quest sent back gives none');

  // with the day's runs and tickets together, the day's runs go first
  run(s, OWNER, 'giveTickets', { ids: [run(s, OWNER, 'teacher').people.find((p) => p.name === 'Bea').id] });
  assert.deepEqual([game('bea').left, game('bea').day, game('bea').tickets], [4, 3, 1]);
  for (let i = 0; i < 3; i++) run(s, kid('bea'), 'gameDone', { gold: 1 });
  assert.deepEqual([game('bea').left, game('bea').tickets], [1, 1]);
  assert.equal(run(s, kid('bea'), 'gameDone', { gold: 1 }).game.left, 0);
});

test('setup refuses rungs that do not climb', () => {
  const s = memory();
  assert.equal(run(s, OWNER, 'saveSetup', { studentGuide: 'https://docs.google.com/presentation/d/abc' }).cfg.studentGuide, 'https://docs.google.com/presentation/d/abc');
  assert.equal(run(s, OWNER, 'saveSetup', { studentGuide: 'javascript:alert(1)' }).cfg.studentGuide, '');
  assert.throws(() => run(s, OWNER, 'saveSetup', { mins: [0, 10, 5, 40, 70, 100, 140, 180, 250] }), /more XP/);
  assert.equal(run(s, OWNER, 'saveSetup', { mins: [0, 5, 25, 50, 75, 100, 150, 200, 300] }).cfg.ranks[8].min, 300);
});

test('the built Apps Script files hold the same rules', { skip: !existsSync(new URL('../dist/Logic.gs', import.meta.url)) }, () => {
  const src = ['Content', 'Logic'].map((f) => readFileSync(new URL(`../dist/${f}.gs`, import.meta.url), 'utf8')).join('\n');
  assert.ok(!/^\s*(import|export)\s/m.test(src));
  const box = vm.createContext({});
  vm.runInContext(src + '\nthis.go = handle_; this.reads = READS;', box);
  const s = memory();
  assert.equal(box.go(s, OWNER, 'boot', {}, now()).role, 'teacher');
  assert.ok(box.reads.includes('board'));
});

test('the teacher\'s student view answers as an example student and touches nothing real', async () => {
  const { previewCall } = await import('../src/data/preview.js');
  const s = memory();
  period(s, 'Ari, ari@school.test, 30');
  const before = JSON.stringify(s.db);
  const boot = run(s, OWNER, 'boot');
  const call = previewCall(boot.board, boot.cfg);
  const b = await call('boot');
  assert.equal(b.role, 'student');
  assert.equal(b.cfg.ranks[b.me.rung].id, 'merchant');
  assert.deepEqual(b.board.people.map((p) => p.name + ':' + p.xp).sort(), ['Ari:30', 'Sam (example):45']);
  assert.equal((await call('claim', { quest: 'flag', note: 'I made a flag, it is on my desk.' })).claims.filter((c) => c.status === 'pending').length, 2);
  await assert.rejects(call('teacher'), /Only a teacher/);
  assert.equal(JSON.stringify(s.db), before);
});

test('every quest has block art for its treasure', async () => {
  const { ITEM_ART } = await import('../src/game/items.js');
  for (const q of QUESTS) {
    const art = ITEM_ART[q.id];
    assert.ok(art, q.id + ' has no art');
    assert.ok(art.every((row) => row.length === art[0].length), q.id + ' has rows of different widths');
  }
  assert.ok(ITEM_ART.star);
});

test('a teacher ticks off paper quests, moves students together, and reads feedback', () => {
  const s = memory();
  let t = run(s, OWNER, 'addSection', { name: 'Period 1', text: 'Ari, ari@school.test\nBea, bea@school.test' });
  const p2 = period(s, '', 'Period 2');
  const [ari, bea] = t.people;
  t = run(s, OWNER, 'awardQuests', { person: ari.id, quests: ['border', 'haiku', 'nope', 'border'] });
  assert.equal(t.people.find((p) => p.id === ari.id).xp, 15);
  t = run(s, OWNER, 'awardQuests', { person: ari.id, quests: ['border', 'novel'] });
  assert.equal(t.people.find((p) => p.id === ari.id).xp, 35, 'a quest already ticked is not counted twice');
  assert.deepEqual(t.people.find((p) => p.id === ari.id).items, { border: 1, haiku: 1, novel: 1 });
  assert.throws(() => run(s, kid('bea'), 'awardQuests', { person: bea.id, quests: ['novel'] }), /Only a teacher/);
  assert.throws(() => run(s, kid('ari'), 'claim', { quest: 'build3d', note: 'I built it in Tinkercad.' }), /not found/, 'a retired quest cannot be sent in');

  t = run(s, OWNER, 'movePeople', { ids: [ari.id, bea.id], section: p2 });
  assert.deepEqual(t.people.map((p) => p.sectionName), ['Period 2', 'Period 2']);
  assert.throws(() => run(s, OWNER, 'movePeople', { ids: [ari.id], section: 'Nowhere' }), /Pick one of your sections/);

  assert.throws(() => run(s, kid('ari'), 'feedback', { kind: 'bug', text: ' ' }), /Type what/);
  run(s, kid('ari'), 'feedback', { kind: 'bug', text: 'The camel <b>walks</b> backwards.' });
  t = run(s, OWNER, 'teacher');
  assert.equal(t.feedback.length, 1);
  assert.equal(t.feedback[0].name, 'Ari'); assert.equal(t.feedback[0].kind, 'bug'); assert.ok(!/[<>]/.test(t.feedback[0].text));
  assert.equal(run(s, OWNER, 'feedbackDone', { id: t.feedback[0].id }).feedback.length, 0);
  for (let i = 0; i < 5; i++) run(s, kid('bea'), 'feedback', { kind: 'idea', text: 'Add a dragon pet ' + i });
  assert.throws(() => run(s, kid('bea'), 'feedback', { kind: 'idea', text: 'One more idea' }), /a lot already/);

  // a teacher's own ideas go to the admin, who reads everything; the teacher reads only their own students'
  const rivera = { email: 'rivera@school.test', owner: false, admin: OWNER.email };
  run(s, OWNER, 'saveTeacher', { email: rivera.email, name: 'Ms Rivera', team: 'Team 2' });
  run(s, rivera, 'addSection', { name: 'Rivera 2nd', text: 'Cal, cal@school.test' });
  run(s, kid('cal'), 'feedback', { kind: 'idea', text: 'Add a boat race.' });
  run(s, rivera, 'feedback', { kind: 'idea', text: 'Let me sort students by XP.' });
  const hers = run(s, rivera, 'teacher').feedback;
  assert.deepEqual(hers.map((f) => f.name), ['Cal']);
  t = run(s, OWNER, 'teacher');
  assert.equal(t.feedback.length, 7, 'the admin sees every section and every teacher');
  const note = t.feedback.find((f) => f.teacher);
  assert.equal(note.name, 'Ms Rivera'); assert.equal(note.section, 'Teacher');
  assert.throws(() => run(s, rivera, 'feedbackDone', { id: note.id }), /not found/);
  assert.equal(run(s, OWNER, 'feedbackDone', { id: note.id }).feedback.length, 6);
});
