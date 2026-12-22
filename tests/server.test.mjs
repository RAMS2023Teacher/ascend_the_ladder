// The built Apps Script server (dist/), run against the stand-in Google services. Run: npm test
// (run `npm run build` first; the tests read dist/).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadServer, OWNER } from './fake-gas.mjs';

test('the Sheet is made once, with text tabs, and rows survive a round trip', () => {
  const s = loadServer();
  assert.equal(s.api(OWNER, 'boot').role, 'teacher');
  s.api(OWNER, 'addSection', { name: 'Period 1', text: 'Ari, ari@school.test, 30\n=NOW(), sneaky@school.test' });
  assert.equal(s.state.created, 1);
  assert.equal(s.api(OWNER, 'boot').board.people.length, 2);
  assert.equal(s.state.created, 1, 'a second request opens the same Sheet');
  assert.deepEqual(s.state.sheets.People[0].slice(0, 3), ['id', 'email', 'name']);
  const me = s.api('ari@school.test', 'boot').me;
  assert.equal(me.xp, 30);
  assert.equal(s.api(OWNER, 'teacher').people.find((p) => p.email === 'sneaky@school.test').name, '=NOW()', 'formula-like text comes back as text');
});

test('claim, approve, remove: row numbers stay right', () => {
  const s = loadServer();
  s.api(OWNER, 'addSection', { name: 'Period 1', text: 'Ari, ari@school.test\nBea, bea@school.test\nCruz, cruz@school.test' });
  s.api('ari@school.test', 'claim', { quest: 'haiku', note: 'I wrote it in my notebook.' });
  s.api('bea@school.test', 'claim', { quest: 'novel', note: 'I read the whole book.' });
  s.api('ari@school.test', 'cancel', { id: s.api('ari@school.test', 'boot').me.claims[0].id });
  const t = s.api(OWNER, 'teacher');
  assert.equal(t.pending.length, 1);
  s.api(OWNER, 'decide', { id: t.pending[0].id, ok: true, xp: 20, reply: 'Great' });
  s.api(OWNER, 'removePerson', { id: t.people.find((p) => p.name === 'Ari').id });
  s.api(OWNER, 'savePerson', { id: t.people.find((p) => p.name === 'Cruz').id, name: 'Cruz T' });
  const board = s.api('bea@school.test', 'board');
  assert.deepEqual(board.people.map((p) => p.name + ':' + p.xp).sort(), ['Bea:20', 'Cruz T:0']);
});

test('a kept board is each asker\'s own, and a change is seen at once', () => {
  const s = loadServer();
  s.api(OWNER, 'saveTeacher', { email: 'rivera@school.test', name: 'Ms Rivera', team: 'Team 2' });
  s.api(OWNER, 'addSection', { name: 'Period 1', text: 'Ari, ari@school.test' });
  s.api('rivera@school.test', 'addSection', { name: 'Rivera 1st', text: 'Bea, bea@school.test' });
  assert.deepEqual(s.api('ari@school.test', 'board').people.map((p) => p.name), ['Ari']);
  assert.deepEqual(s.api('bea@school.test', 'board').people.map((p) => p.name), ['Bea'], 'not the board kept for Ari');
  assert.deepEqual(s.api('rivera@school.test', 'board', { scope: 'all' }).people.map((p) => p.name).sort(), ['Ari', 'Bea']);
  assert.deepEqual(s.api('rivera@school.test', 'board', { scope: 'mine' }).people.map((p) => p.name), ['Bea']);
  s.api('rivera@school.test', 'award', { person: s.api('rivera@school.test', 'teacher').people[0].id, xp: 20 });
  assert.equal(s.api('bea@school.test', 'board').people[0].xp, 20);
  assert.throws(() => s.api('stranger@elsewhere.test', 'board'), /Join/);
  assert.throws(() => s.api('', 'boot'), /sign in/);
  assert.throws(() => s.api('rivera@school.test', 'importCourse', { course: 'c1', name: 'x' }), /Only the admin/);
});

test('Classroom import makes a section with first names and last initials', () => {
  const s = loadServer();
  const r = s.api(OWNER, 'importCourse', { course: 'c1', name: 'Social Studies' });
  assert.equal(r.added, 3);
  assert.deepEqual(r.people.map((p) => p.name + ' in ' + p.sectionName).sort(), ['Maya M in Social Studies', 'Maya R in Social Studies', 'Sol I in Social Studies']);
  assert.equal(s.api(OWNER, 'importCourse', { course: 'c1', section: r.section }).skipped, 3, 'importing twice adds nobody twice');
});

test('a new look is on the wall display\'s next board, and is written out before the next save may start', () => {
  const s = loadServer();
  s.api(OWNER, 'addSection', { name: 'Period 1', text: 'Ari, ari@school.test\nBea, bea@school.test' });
  const hair = () => s.api(OWNER, 'board', { scope: 'mine' }).people.find((p) => p.name === 'Ari').look.hair;
  assert.equal(hair(), 'short');
  s.state.log.length = 0;
  s.api('ari@school.test', 'saveLook', { look: { hair: 'afro' } });
  assert.deepEqual(s.state.log, ['flush', 'release']);
  assert.equal(hair(), 'afro', 'not the board kept from before');
  s.api('bea@school.test', 'saveLook', { look: { hair: 'bun' } });
  assert.equal(hair(), 'afro');
});
