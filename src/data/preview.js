// "Student view" for teachers: an example student to click around as, so a teacher can see and
// try everything a student can. It runs the real rules (src/shared/logic.js) on a copy kept in
// this page's memory. Nothing is sent to the server and nothing is saved.
import { handle_, TABLES } from '../shared/logic.js';
import { QUESTS } from '../shared/content.js';

const ME = 'example@preview';

/** Returns a call(method, args) that answers as the example student, standing among the real class. */
export function previewCall(board, cfg) {
  const db = {};
  for (const t of Object.keys(TABLES)) db[t] = [];
  const store = {
    all: (t) => db[t],
    insert: (t, row) => { db[t].push(Object.assign({}, row)); },
    update: (t, id, patch) => { Object.assign(db[t].find((r) => r.id === id), patch); },
    remove: (t, id) => { db[t] = db[t].filter((r) => r.id !== id); },
  };
  db.Settings.push({ id: 'mins', value: JSON.stringify(cfg.ranks.map((r) => r.min)) }, { id: 'teams', value: JSON.stringify(cfg.teams) }, { id: 'gameRank', value: String(cfg.gameRank) }, { id: 'gameRuns', value: String(cfg.gameRuns) });
  for (const sec of board.sections || []) db.Sections.push({ id: sec.id, name: sec.name, teacher: '', game: '', created_at: '' });

  const day = 86400000, t = (daysAgo) => new Date(Date.now() - daysAgo * day).toISOString();
  let n = 0;
  const claim = (person, quest, xp, status, at, extra) => db.Claims.push(Object.assign({ id: 'c' + n++, person, quest, xp: String(xp), status, note: 'In the turn-in bin', link: '', reply: '', by: '', created_at: at, decided_at: status === 'pending' ? '' : at }, extra));

  // the real class, so the ladder looks as it does for students
  for (const p of board.people) {
    db.People.push({ id: p.id, email: p.id + '@preview', name: p.name, team: '', section: p.section, role: 'student', ok: '1', look: JSON.stringify(p.look), joined_at: t(30) });
    let left = p.xp;
    for (const q of QUESTS) for (let i = 0; i < (p.items[q.id] || 0); i++) { claim(p.id, q.id, q.xp, 'approved', t(30)); left -= q.xp; }
    if (left) claim(p.id, '', left, 'approved', t(30));
  }

  // the example student: a Merchant with a few treasures, one quest waiting and one sent back
  const section = ((board.sections || []).find((x) => board.people.some((p) => p.section === x.id)) || (board.sections || [])[0] || { id: 'Example class' }).id;
  db.People.push({ id: 'example', email: ME, name: 'Sam (example)', team: '', section, role: 'student', ok: '1', joined_at: t(20),
    look: JSON.stringify({ skin: 's3', hair: 'short', hairColor: 'h2', tunic: 't6', hat: 'turban', hold: 'hammer', cape: 'none', swag: 'chain', aura: 'spark', pet: 'cat' }) });
  const mins = cfg.ranks.map((r) => r.min);
  [['novel', 12], ['border', 9], ['drawing', 6], ['haiku', 3], ['postcard', 1]].forEach(([id, ago]) => claim('example', id, QUESTS.find((q) => q.id === id).xp, 'approved', t(ago)));
  const have = 45, want = Math.max(have, mins[3] + 5); // keep Sam a Merchant even if the rungs were changed
  if (want > have) claim('example', '', want - have, 'approved', t(14), { note: 'Bonus XP' });
  claim('example', 'comic', 10, 'pending', t(0), { note: 'My comic is on your desk.' });
  claim('example', 'venn', 5, 'returned', t(2), { reply: 'Add two more facts to the middle, then send it again.' });

  return async (method, args) => {
    await new Promise((r) => setTimeout(r, 80));
    return JSON.parse(JSON.stringify(handle_(store, { email: ME, owner: false }, method, JSON.parse(JSON.stringify(args || {})), new Date().toISOString())));
  };
}
