// The Commander's Trial: its words, its fields, and battles played from start to end. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { BATTLES, KINDS, PEACE } from '../src/game/commander-data.js';
import { COLS, ROWS, muster, reach, hit, targets, move, strike, foesTurn, act, nextTurn, side, at, land } from '../src/game/commander-rules.js';

const count = (t) => t.split(/\s+/).length;

/** Play a battle with the computer's own choices on both sides. */
function play(battle, plan, extra, ease) {
  const fight = muster(battle, plan, extra, ease);
  while (!fight.over && fight.turn < 40) {
    for (const s of side(fight, true)) if (!fight.over) act(fight, s);
    for (const s of foesTurn(fight)) if (!fight.over && fight.squads.includes(s)) act(fight, s);
    if (!fight.over) nextTurn(fight);
  }
  return fight;
}

test('the words are short, and every question has four different answers', () => {
  for (const b of BATTLES) {
    for (const t of [b.say, b.goal, b.tip, ...b.plans.map((p) => p.say)]) assert.ok(count(t) <= 20, b.id + ' says too much: ' + t);
    assert.ok(count(b.truth) <= 26, b.id + ' tells too much');
    assert.equal(b.plans.filter((p) => p.best).length, 1, b.id);
    for (const q of b.ask) { assert.equal(new Set(q.a).size, 4, q.q); assert.ok(q.why && count(q.q) <= 20, q.q); }
  }
  assert.ok(count(PEACE.say) <= 20 && count(PEACE.truth) <= 26);
});

test('every squad starts on open ground, alone on its square', () => {
  for (const b of BATTLES) {
    assert.equal(b.map.length, ROWS); assert.ok(b.map.every((r) => r.length === COLS), b.id);
    b.plans.forEach((p, i) => {
      const fight = muster(b, i, true);
      assert.equal(fight.squads.length, p.squads.length + 1 + b.foes.length);
      assert.equal(new Set(fight.squads.map((s) => s.x + ',' + s.y)).size, fight.squads.length, b.id + ': two squads on one square');
      for (const s of fight.squads) { assert.ok(KINDS[s.kind]); assert.ok(!'~^'.includes(land(fight, s.x, s.y)), b.id + ' puts a squad in the water or on a mountain'); }
    });
  }
});

test('every battle ends, and can be won with either plan by the second extra try at most', () => {
  for (const b of BATTLES) b.plans.forEach((p, i) => {
    for (const ease of [0, 1, 2]) assert.ok(play(b, i, true, ease).over, b.id + ' never ends');
    assert.equal(play(b, i, false, 2).over, 'won', b.id + ', ' + p.name);
    if (p.best) assert.equal(play(b, i, true, 0).over, 'won', b.id + ', ' + p.name);
  });
});

test('no battle is won by only pressing End turn', () => {
  for (const b of BATTLES) b.plans.forEach((p, i) => {
    const fight = muster(b, i, true, 0);
    for (let turn = 0; turn < 15 && !fight.over; turn++) { for (const s of foesTurn(fight)) if (!fight.over && fight.squads.includes(s)) act(fight, s); if (!fight.over) nextTurn(fight); }
    assert.notEqual(fight.over, 'won', b.id + ', ' + p.name);
  });
});

test('kinds, friends, hills and distance change a hit', () => {
  const field = { map: ['.........', '....h....', '.........', '...~.....', '.........', '.........'], plans: [{ squads: [['spear', 1, 1], ['spear', 3, 2], ['archer', 0, 5]] }], foes: [['horse', 2, 1], ['spear', 4, 1], ['spear', 0, 4]] };
  const f = muster(field, 0, false), [a, b, bow, rider, onHill, near] = f.squads;
  assert.equal(hit(f, a, rider).n, 3, 'spears are strong against riders');
  assert.equal(hit(f, rider, a).n, 1, 'and riders weak against spears');
  move(f, b, 2, 2);
  assert.equal(hit(f, a, rider).n, 4, 'a friend beside the target helps');
  assert.equal(hit(f, b, onHill).n, 1, 'a hill protects');
  assert.equal(hit(f, bow, near).n, 2, 'an archer cannot aim up close');
  assert.ok(targets(f, bow, { x: 0, y: 2 }).includes(near) && !targets(f, a).includes(near));
  assert.ok(!reach(f, b).some((c) => c.x === 3 && c.y === 3), 'nobody walks into water');
  assert.ok(!reach(f, a).some((c) => c.x === 2 && c.y === 1), 'or onto an enemy');
  strike(f, a, rider); strike(f, a, rider);
  assert.equal(at(f, 2, 1), null, 'a squad with no strength leaves the field');
});

test('the camp: losing it ends the battle, holding it wins, and help comes', () => {
  const b = BATTLES.find((x) => x.hold);
  let f = muster(b, 0, false);
  const foe = side(f, false)[0], row = b.map.findIndex((r) => r.includes('c')), col = b.map[row].indexOf('c');
  move(f, foe, col + 1, row); act(f, foe);
  assert.equal(f.over, 'lost');
  f = muster(b, 0, false);
  const before = side(f, true).length;
  let came = 0;
  for (let i = 0; i < b.hold; i++) came += nextTurn(f).length;
  assert.equal(came, b.help.squads.length); assert.equal(side(f, true).length, before + came); assert.equal(f.over, 'won');
});

test('an army in a trap stays still until it is struck or somebody comes close', () => {
  const b = BATTLES.find((x) => x.wait), f = muster(b, 0, false);
  assert.equal(foesTurn(f).length, 0);
  strike(f, side(f, true)[0], side(f, false)[0]);
  assert.equal(foesTurn(f).length, side(f, false).length);
});
