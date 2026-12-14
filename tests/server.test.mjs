// The built Apps Script server (dist/), run against the stand-in Google services. Run: npm test
// (run `npm run build` first; the tests read dist/).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadServer, OWNER } from './fake-gas.mjs';

test('the Sheet is made once, with text tabs, and rows survive a round trip', () => {
  const s = loadServer();
  assert.equal(s.api(OWNER, 'boot').role, 'teacher');
  s.api(OWNER, 'addPeople', { text: 'Ari, ari@school.test, 30\n=HYPERLINK("x"), sneaky@school.test', team: 'Team 3' });
  assert.equal(s.state.created, 1);
  assert.equal(s.api(OWNER, 'boot').board.people.length, 2);
  assert.equal(s.state.created, 1, 'a second request opens the same Sheet');
  assert.deepEqual(s.state.sheets.People[0].slice(0, 3), ['id', 'email', 'name']);
  const me = s.api('ari@school.test', 'boot').me;
  assert.equal(me.xp, 30);
  assert.equal(s.api(OWNER, 'teacher').people.find((p) => p.email === 'sneaky@school.test').name, '=HYPERLINK("x")', 'formula-like text comes back as text');
});

test('claim, approve, remove: row numbers stay right', () => {
  const s = loadServer();
  s.api(OWNER, 'addPeople', { text: 'Ari, ari@school.test\nBea, bea@school.test\nCruz, cruz@school.test', team: 'Team 1' });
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

test('the shared board is only handed to people on the roster', () => {
  const s = loadServer();
  s.api(OWNER, 'addPeople', { text: 'Ari, ari@school.test', team: 'Team 1' });
  s.api('ari@school.test', 'board'); // fills the shared copy
  assert.throws(() => s.api('stranger@elsewhere.test', 'board'), /Join/);
  assert.throws(() => s.api('', 'boot'), /sign in/);
  assert.throws(() => s.api('ari@school.test', 'importCourse', { course: 'c1', team: 'Team 1' }), /Only a teacher/);
});

test('Classroom import uses first names, with a last initial for twins', () => {
  const s = loadServer();
  const r = s.api(OWNER, 'importCourse', { course: 'c1', team: 'Team 3' });
  assert.equal(r.added, 3);
  assert.deepEqual(r.people.map((p) => p.name).sort(), ['Maya M', 'Maya R', 'Sol']);
  assert.equal(s.api(OWNER, 'importCourse', { course: 'c1', team: 'Team 3' }).skipped, 3, 'importing twice adds nobody twice');
});
