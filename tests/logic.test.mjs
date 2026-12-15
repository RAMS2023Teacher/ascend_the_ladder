// The rules of the game, run against a store kept in memory. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, existsSync } from 'node:fs';
import { handle_, TABLES } from '../src/shared/logic.js';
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
const kid = (n) => ({ email: n + '@school.test', owner: false });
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
  let me = run(s, kid('ari'), 'join', { name: 'Ari', team: 'Team 3' });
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
  run(s, OWNER, 'addPeople', { text: 'Ari, ari@school.test, 30\nBea, bea@school.test', team: 'Team 3' });
  for (const m of ['teacher', 'decide', 'award', 'savePerson', 'removePerson', 'addPeople', 'saveSetup']) assert.throws(() => run(s, kid('ari'), m, {}), /Only a teacher/, m);
  assert.throws(() => run(s, kid('stranger'), 'board'), /Join/);
  const bea = run(s, kid('bea'), 'claim', { quest: 'haiku', note: 'I wrote a haiku about the Nile.' });
  run(s, kid('ari'), 'cancel', { id: bea.claims[0].id });
  assert.equal(run(s, kid('bea'), 'boot').me.claims.length, 1, "Ari cannot cancel Bea's request");
  const ari = run(s, kid('ari'), 'boot');
  assert.equal(ari.me.xp, 30, 'XP from the paper ladder came across');
  assert.ok(!JSON.stringify(ari).includes('bea@school.test'), 'classmates never see an email');
  assert.equal(run(s, kid('ari'), 'saveLook', { look: { hat: 'crown', pet: 'cat' } }).look.hat, 'none');
});

test('a co-teacher can approve but only the owner makes teachers', () => {
  const s = memory();
  run(s, OWNER, 'addPeople', { text: 'Ms R, msr@school.test', team: 'Team 1', role: 'teacher' });
  run(s, OWNER, 'addPeople', { text: 'Ari, ari@school.test', team: 'Team 1' });
  const co = kid('msr');
  assert.equal(run(s, co, 'boot').role, 'teacher');
  const ari = run(s, co, 'teacher').people.find((p) => p.name === 'Ari');
  assert.throws(() => run(s, co, 'savePerson', { id: ari.id, role: 'teacher' }), /set this up/);
  run(s, co, 'award', { person: ari.id, quest: 'novel' });
  assert.equal(run(s, kid('ari'), 'boot').me.xp, 20);
  assert.equal(run(s, OWNER, 'boot').board.people.length, 1, 'teachers are not on the ladder');
});

test('setup refuses rungs that do not climb', () => {
  const s = memory();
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
  run(s, OWNER, 'addPeople', { text: 'Ari, ari@school.test, 30', team: 'Team 3' });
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
  let t = run(s, OWNER, 'addPeople', { text: 'Ari, ari@school.test\nBea, bea@school.test', team: 'Team 3' });
  const [ari, bea] = t.people;
  t = run(s, OWNER, 'awardQuests', { person: ari.id, quests: ['border', 'haiku', 'nope', 'border'] });
  assert.equal(t.people.find((p) => p.id === ari.id).xp, 15);
  t = run(s, OWNER, 'awardQuests', { person: ari.id, quests: ['border', 'novel'] });
  assert.equal(t.people.find((p) => p.id === ari.id).xp, 35, 'a quest already ticked is not counted twice');
  assert.deepEqual(t.people.find((p) => p.id === ari.id).items, { border: 1, haiku: 1, novel: 1 });
  assert.throws(() => run(s, kid('bea'), 'awardQuests', { person: bea.id, quests: ['novel'] }), /Only a teacher/);
  assert.throws(() => run(s, kid('ari'), 'claim', { quest: 'build3d', note: 'I built it in Tinkercad.' }), /not found/, 'a retired quest cannot be sent in');

  t = run(s, OWNER, 'movePeople', { ids: [ari.id, bea.id], team: 'Team 2' });
  assert.deepEqual(t.people.map((p) => p.team), ['Team 2', 'Team 2']);
  assert.throws(() => run(s, OWNER, 'movePeople', { ids: [ari.id], team: 'Nowhere' }), /Pick a team/);

  assert.throws(() => run(s, kid('ari'), 'feedback', { kind: 'bug', text: ' ' }), /Type what/);
  run(s, kid('ari'), 'feedback', { kind: 'bug', text: 'The camel <b>walks</b> backwards.' });
  t = run(s, OWNER, 'teacher');
  assert.equal(t.feedback.length, 1);
  assert.equal(t.feedback[0].name, 'Ari'); assert.equal(t.feedback[0].kind, 'bug'); assert.ok(!/[<>]/.test(t.feedback[0].text));
  assert.equal(run(s, OWNER, 'feedbackDone', { id: t.feedback[0].id }).feedback.length, 0);
  for (let i = 0; i < 5; i++) run(s, kid('bea'), 'feedback', { kind: 'idea', text: 'Add a dragon pet ' + i });
  assert.throws(() => run(s, kid('bea'), 'feedback', { kind: 'idea', text: 'One more idea' }), /a lot already/);
});

test('the display follows what the teacher set: a team or turns, a land or turns', () => {
  const s = memory();
  assert.deepEqual(run(s, OWNER, 'boot').cfg.display, { team: '', land: '' });
  run(s, OWNER, 'saveSetup', { display: { team: 'Team 3', land: 'rome' } });
  assert.deepEqual(run(s, OWNER, 'boot').board.display, { team: 'Team 3', land: 'rome' });
  run(s, OWNER, 'saveSetup', { display: { team: 'No such team', land: 'Not A Land!' } });
  assert.deepEqual(run(s, OWNER, 'boot').cfg.display, { team: '', land: '' });
});
