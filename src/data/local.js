// Demo mode: the same rules as the real app (src/shared/logic.js), with the data kept in this
// browser instead of a Google Sheet. Nothing here is used on Apps Script.
import { handle_, TABLES } from '../shared/logic.js';
import { QUESTS, PARTS } from '../shared/content.js';

const KEY = 'ascend.demo.v2'; // the build checks for 'ascend.demo.'; raise the number when the demo data changes shape
export const DEMO_TEACHER = 'teacher@school.test';

function seed() {
  // Made-up students. XP comes from finished quests, as it will in class.
  const names = ['Ari', 'Bea', 'Cruz', 'Dara', 'Eli', 'Fern', 'Gus', 'Hana', 'Ivo', 'Jade', 'Kofi', 'Lena', 'Milo', 'Nia', 'Omar', 'Pia', 'Quinn', 'Rosa', 'Sami', 'Tess', 'Uma', 'Vik', 'Wren', 'Xavi', 'Yara', 'Zeke', 'Noor', 'Theo', 'Maya M', 'Maya R', 'Luca', 'Ines', 'Jo', 'Kai'];
  const want = [262, 190, 150, 120, 105, 95, 80, 75, 70, 60, 60, 55, 45, 40, 30, 30, 25, 20, 20, 20, 15, 10, 10, 10, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0];
  let seedN = 7;
  const rnd = () => ((seedN = (seedN * 16807) % 2147483647) / 2147483647);
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const db = { People: [], Claims: [], Settings: [] };
  const t0 = Date.now() - 20 * 86400000;
  names.forEach((name, i) => {
    const id = 'p' + i;
    const rung = [0, 1, 20, 40, 70, 100, 140, 180, 250].filter((m) => want[i] >= m).length - 1;
    const look = {};
    for (const slot of Object.keys(PARTS)) {
      const open = PARTS[slot].filter((p) => (p.rank || 0) <= rung);
      if (slot === 'aura' && rnd() < 0.7) { look[slot] = 'none'; continue; } // a few glow, most do not
      look[slot] = ['hat', 'hold', 'cape', 'pet', 'swag'].includes(slot) ? open[open.length - 1 - Math.floor(rnd() * Math.min(2, open.length))].id : pick(open).id;
    }
    db.People.push({ id, email: name.toLowerCase().replace(/\s/g, '') + '@school.test', name, team: i % 5 === 4 ? 'Team 2' : 'Team 3', role: 'student', ok: '1', look: JSON.stringify(look), joined_at: new Date(t0).toISOString() });
    let left = want[i], n = 0;
    while (left > 0) {
      const fits = QUESTS.filter((x) => x.xp <= left);
      const q = fits.length ? pick(fits) : { id: '', xp: left }; // a little bonus XP for the remainder
      const at = new Date(t0 + rnd() * 19 * 86400000).toISOString();
      db.Claims.push({ id: id + 'c' + n++, person: id, quest: q.id, xp: String(q.xp), status: 'approved', note: q.id ? 'Handed in on paper' : 'Bonus XP', link: '', reply: '', by: DEMO_TEACHER, created_at: at, decided_at: at });
      left -= q.xp;
    }
  });
  const now = new Date().toISOString();
  db.Claims.push({ id: 'w1', person: 'p9', quest: 'border', xp: '10', status: 'pending', note: 'My map is in the blue bin.', link: '', reply: '', by: '', created_at: now, decided_at: '' });
  db.Claims.push({ id: 'w2', person: 'p14', quest: 'haiku', xp: '5', status: 'pending', note: 'I wrote it in my notebook, page 12.', link: '', reply: '', by: '', created_at: now, decided_at: '' });
  db.People.push({ id: 'n1', email: 'newkid@school.test', name: 'Robin', team: 'Team 3', role: 'student', ok: '0', look: '', joined_at: now });
  return db;
}

function load() {
  try { const db = JSON.parse(localStorage.getItem(KEY)); if (db && db.People) return db; } catch (_) { /* start again */ }
  return seed();
}

function storeOn(db) {
  for (const t of Object.keys(TABLES)) db[t] = db[t] || [];
  return {
    all: (t) => db[t],
    insert: (t, row) => { db[t].push(Object.assign({}, row)); },
    update: (t, id, patch) => { const r = db[t].find((x) => x.id === id); if (!r) throw new Error('That row is gone. Reload.'); Object.assign(r, patch); },
    remove: (t, id) => { db[t] = db[t].filter((x) => x.id !== id); },
  };
}

/** Who the demo is signed in as: ?as=ari@school.test, remembered for the tab. */
export function demoUser() {
  const as = new URLSearchParams(location.search).get('as');
  if (as) sessionStorage.setItem('ascend.as', as.includes('@') ? as : as + '@school.test');
  return sessionStorage.getItem('ascend.as') || DEMO_TEACHER;
}

export async function call(method, args) {
  await new Promise((r) => setTimeout(r, 120)); // feel a little like the real thing
  if (method === 'courses') return [{ id: 'demo', name: 'Demo class (pretend)' }];
  if (method === 'importCourse') throw new Error('Google Classroom only works in the real app.');
  const db = load();
  const email = demoUser();
  const out = handle_(storeOn(db), { email, owner: email === DEMO_TEACHER }, method, JSON.parse(JSON.stringify(args || {})), new Date().toISOString());
  localStorage.setItem(KEY, JSON.stringify(db));
  return JSON.parse(JSON.stringify(out));
}

export function resetDemo() { localStorage.removeItem(KEY); }
