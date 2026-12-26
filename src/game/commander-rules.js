// The rules of a battle in the Commander's Trial: who can go where, how hard a hit is, and what the enemy does.
// Nothing is random, so a student can work out what will happen. No browser code, so the tests can play battles too.
import { KINDS, STRENGTH } from './commander-data.js';

export const COLS = 9, ROWS = 6;
const away = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const land = (fight, x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? '^' : fight.battle.map[y][x]);
/** What a kind of squad is called in this battle. */
export const nameOf = (battle, kind) => (battle.names && battle.names[kind]) || KINDS[kind].name;
const open = (c) => c !== '~' && c !== '^';
export const at = (fight, x, y) => fight.squads.find((s) => s.x === x && s.y === y) || null;
export const side = (fight, us) => fight.squads.filter((s) => s.us === us);

function enlist(fight, list, us) {
  const came = [];
  for (const [kind, x, y, hp] of list) {
    let spot = { x, y };
    // somebody is in the way: the nearest free square will do
    if (at(fight, x, y)) spot = squares().filter((c) => open(land(fight, c.x, c.y)) && !at(fight, c.x, c.y)).sort((a, b) => away(a, spot) - away(b, spot))[0];
    const s = { id: (us ? 'us-' : 'them-') + kind + fight.next++, us, kind, x: spot.x, y: spot.y, hp: hp || STRENGTH, max: hp || STRENGTH, moved: false, done: false };
    fight.squads.push(s); came.push(s);
  }
  return came;
}
function squares() { const out = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) out.push({ x, y }); return out; }

/** A battle ready to play. `extra` says the student earned the extra squad; `ease` takes that much strength from every enemy squad, for another try. */
export function muster(battle, plan, extra, ease = 0) {
  const fight = { battle, squads: [], turn: 1, next: 1, over: '', awake: !battle.wait };
  enlist(fight, battle.plans[plan].squads, true);
  if (extra) enlist(fight, [battle.extra], true);
  enlist(fight, battle.foes.map(([kind, x, y, hp]) => [kind, x, y, Math.max(1, (hp || STRENGTH) - ease)]), false);
  return fight;
}

/** Every square a squad can walk to, itself first: [{ x, y, steps }]. Squads may pass friends, not enemies. */
export function reach(fight, s, far) {
  const most = far || KINDS[s.kind].move, seen = new Map([[s.x + ',' + s.y, 0]]), line = [{ x: s.x, y: s.y, steps: 0 }], out = [line[0]];
  while (line.length) {
    const c = line.shift();
    if (c.steps >= most) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = c.x + dx, y = c.y + dy, k = x + ',' + y;
      if (seen.has(k) || !open(land(fight, x, y))) continue;
      const who = at(fight, x, y);
      if (who && who.us !== s.us) continue;
      seen.set(k, c.steps + 1);
      const n = { x, y, steps: c.steps + 1 };
      line.push(n);
      if (!who) out.push(n);
    }
  }
  return out;
}

/** How hard `s`, standing at `from`, would hit `foe`, and why. */
export function hit(fight, s, foe, from = s) {
  const why = [];
  let n = 2;
  if (KINDS[s.kind].beats === foe.kind) { n++; why.push('strong against ' + nameOf(fight.battle, foe.kind).toLowerCase()); }
  if (KINDS[foe.kind].beats === s.kind) { n--; why.push('weak against them'); }
  if (s.kind === 'archer' && away(from, foe) === 1) { n--; why.push('too close to aim'); }
  const friends = Math.min(2, fight.squads.filter((f) => f.us === s.us && f !== s && away(f, foe) === 1).length);
  if (friends) { n += friends; why.push(friends > 1 ? 'two friends help' : 'a friend helps'); }
  if (land(fight, foe.x, foe.y) === 'h') { n--; why.push('they are on a hill'); }
  return { n: Math.max(1, n), why };
}
export const targets = (fight, s, from = s) => fight.squads.filter((f) => f.us !== s.us && away(from, f) <= KINDS[s.kind].range);

export function move(fight, s, x, y) { s.x = x; s.y = y; s.moved = true; }
/** Strike. Returns { n, gone }; a squad with no strength left leaves the field. */
export function strike(fight, s, foe) {
  const { n } = hit(fight, s, foe);
  foe.hp = Math.max(0, foe.hp - n); s.moved = true; s.done = true; fight.awake = true;
  if (!foe.hp) fight.squads = fight.squads.filter((f) => f !== foe);
  settle(fight);
  return { n, gone: !foe.hp };
}
const camp = (fight) => { for (const c of squares()) if (land(fight, c.x, c.y) === 'c') return c; return null; };
function settle(fight) {
  const c = camp(fight), inCamp = c && at(fight, c.x, c.y);
  if (!side(fight, true).length || (inCamp && !inCamp.us)) fight.over = 'lost';
  else if (!side(fight, false).length) fight.over = 'won';
}

/** What an enemy squad (or, in the tests, any squad) does now: { x, y, foe }, where foe may be null. */
export function think(fight, s) {
  const c = s.us ? null : camp(fight), spots = reach(fight, s);
  let best = null;
  if (c) { const into = spots.find((p) => p.x === c.x && p.y === c.y); if (into) return { x: c.x, y: c.y, foe: null }; }
  for (const p of spots) for (const foe of targets(fight, s, p)) {
    const { n } = hit(fight, s, foe, p);
    const near = fight.squads.filter((f) => f.us !== s.us && away(f, p) === 1).length;
    const score = Math.min(n, foe.hp) * 10 + (n >= foe.hp ? 15 : 0) - near * 2 + (land(fight, p.x, p.y) === 'h' ? 4 : 0) - foe.hp - p.steps * 0.1;
    if (!best || score > best.score) best = { x: p.x, y: p.y, foe, score };
  }
  if (best) return best;
  // nobody in reach: walk toward the camp, or the nearest enemy
  const goals = c ? [c] : fight.squads.filter((f) => f.us !== s.us);
  const all = new Map(reach(Object.assign({}, fight, { squads: [] }), { x: s.x, y: s.y, kind: s.kind, us: s.us }, 99).map((p) => [p.x + ',' + p.y, p]));
  const to = goals.filter((g) => all.has(g.x + ',' + g.y)).sort((a, b) => all.get(a.x + ',' + a.y).steps - all.get(b.x + ',' + b.y).steps)[0];
  if (!to) return { x: s.x, y: s.y, foe: null };
  const back = new Map(reach(Object.assign({}, fight, { squads: [] }), { x: to.x, y: to.y, kind: s.kind, us: s.us }, 99).map((p) => [p.x + ',' + p.y, p.steps]));
  const next = spots.slice().sort((a, b) => back.get(a.x + ',' + a.y) - back.get(b.x + ',' + b.y) || a.steps - b.steps)[0];
  return { x: next.x, y: next.y, foe: null };
}

/** The enemy squads that act this turn. An army that waits wakes when it is struck or somebody comes too near. */
export function foesTurn(fight) {
  const foes = side(fight, false);
  if (!fight.awake && foes.some((f) => side(fight, true).some((s) => away(s, f) <= fight.battle.wait))) fight.awake = true;
  return fight.awake ? foes : [];
}
/** After the enemy has moved: the next turn begins, or the battle ends. Returns the squads that arrived to help. */
export function nextTurn(fight) {
  settle(fight);
  if (fight.over) return [];
  if (fight.battle.hold && fight.turn >= fight.battle.hold) { fight.over = 'won'; return []; }
  fight.turn++;
  for (const s of fight.squads) { s.moved = false; s.done = false; }
  const help = fight.battle.help;
  return help && help.turn === fight.turn ? enlist(fight, help.squads, true) : [];
}
/** One enemy squad's go. Returns { from, foe, n, gone } for the picture. */
export function act(fight, s) {
  const plan = think(fight, s), from = { x: s.x, y: s.y };
  move(fight, s, plan.x, plan.y); s.done = true;
  if (plan.foe) return Object.assign({ from, foe: plan.foe }, strike(fight, s, plan.foe));
  settle(fight);
  return { from, foe: null };
}
