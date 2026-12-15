// Pieces shared by several pages: a turning character, an XP bar, a satchel of items.
import { h, calm } from '../ui.js';
import { render } from '../game/voxel.js';
import { buildCharacter, glowOf } from '../game/models.js';
import { QUESTS, RETIRED } from '../shared/content.js';
import { itemPic } from '../game/items.js';

export const questOf = (id) => QUESTS.find((q) => q.id === id) || RETIRED.find((q) => q.id === id);

/** A character that slowly turns from side to side. `getLook` is asked each time it is drawn. */
export function turning(getLook, size = 260) {
  const canvas = h('canvas', { class: 'turning', width: size, height: size, 'aria-hidden': 'true' });
  const g = canvas.getContext('2d');
  let key = '', model = null, glow = '', t0 = performance.now(), lastYaw = 999;
  const draw = (now) => {
    if (!canvas.isConnected && now - t0 > 500) return; // the page moved on
    const look = getLook();
    const k = JSON.stringify(look);
    if (k !== key) { key = k; model = buildCharacter(look); glow = glowOf(look); lastYaw = 999; }
    const yaw = calm() ? -24 : Math.round(Math.sin((now - t0) / 1700) * 38);
    if (yaw !== lastYaw || (glow && !calm())) {
      lastYaw = yaw;
      const r = render(model, { scale: size / 31, yaw, pitch: 20, grain: 0.05 });
      const f = r.at(5.5, 0, 2.5);
      g.clearRect(0, 0, size, size);
      g.fillStyle = 'rgba(60,36,20,.18)';
      g.beginPath(); g.ellipse(size / 2, size * 0.9, size * 0.2, size * 0.045, 0, 0, 7); g.fill();
      const x = Math.round(size / 2 - f[0]), y = Math.round(size * 0.9 - f[1]);
      if (glow) { // the aura breathes
        g.shadowColor = glow; g.shadowBlur = size * (0.07 + 0.03 * Math.sin((now - t0) / 500));
        g.drawImage(r.canvas, x, y); g.drawImage(r.canvas, x, y);
        g.shadowBlur = 0;
      }
      g.drawImage(r.canvas, x, y);
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
  return canvas;
}

/** "45 XP · 25 more to Explorer" with a bar. */
export function xpBar(card, cfg) {
  const next = cfg.ranks[card.rung + 1];
  const from = cfg.ranks[card.rung].min;
  const pct = next ? Math.max(4, Math.min(100, ((card.xp - from) / (next.min - from)) * 100)) : 100;
  return h('div', { class: 'xp' },
    h('div', { class: 'xp-line' }, h('strong', {}, card.xp + ' XP'), h('span', {}, next ? (next.min - card.xp) + ' more to ' + next.name : 'Top of the ladder!')),
    h('div', { class: 'bar' }, h('div', { class: 'bar-fill', style: { width: pct + '%' } })));
}

/** The things a student has collected, one per kind of quest finished. */
export function satchel(items, small) {
  const got = QUESTS.concat(RETIRED).filter((q) => items[q.id]);
  if (!got.length) return h('p', { class: 'muted' }, 'Empty for now. Every quest adds a treasure.');
  return h('div', { class: 'satchel' + (small ? ' small' : '') }, got.map((q) =>
    h('div', { class: 'item', title: q.item + ' (from ' + q.name + ')' },
      itemPic(q.id, 'item-icon'),
      items[q.id] > 1 ? h('span', { class: 'item-n' }, '×' + items[q.id]) : null,
      small ? null : h('span', { class: 'item-name' }, q.item))));
}
