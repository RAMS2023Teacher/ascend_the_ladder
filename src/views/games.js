// The Game page: the reward games side by side. They give no XP, and they share the day's runs and the tickets
// (`me.game`, see game_ in logic.js): one finished run of either game uses one.
import { h } from '../ui.js';
import { itemPic } from '../game/items.js';

const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
export const gameOf = (app) => Object.assign({ open: true, daily: true, how: 'school', need: '', left: 3, day: 3, tickets: 0, best: 0, trial: 0 }, app.me.game || {});
/** Why the games are shut for this student, in one or two short sentences. */
export const lockedSay = (g) => (g.need ? 'Reach the rank of ' + g.need + ' to unlock the games, or ask your teacher.' : g.how === 'quest' ? 'You need a ticket to play. You get one each time your teacher approves a quest.' : 'You need a ticket to play. Your teacher gives them out.');
/** What is left to play: the day's runs, tickets, or both. */
export const runsSay = (g) => (g.daily ? plural(g.day, 'run', 'runs') + ' left today' + (g.tickets ? ' + ' + plural(g.tickets, 'ticket', 'tickets') : '') : plural(g.tickets, 'ticket', 'tickets'));

export function gamesPage(app) {
  const g = gameOf(app);
  const game = (page, art, name, say, best) => h('div', { class: 'card game-pick' }, itemPic(art, 'game-pic'), h('h2', {}, name), h('p', {}, say), best ? h('p', { class: 'muted' }, 'Your best: ' + best) : null,
    g.open ? h('button', { class: 'btn gold big', onclick: () => app.go(page) }, 'Play ' + name) : null);
  return h('div', {}, h('div', { class: 'row between' }, h('h1', {}, 'Games'), g.open ? h('span', { class: 'chip cv-chip' }, runsSay(g)) : null),
    g.open ? null : h('p', { class: 'note' }, lockedSay(g)),
    h('div', { class: 'game-picks' },
      game('caravan', 'vacation', 'Caravan', 'Lead your camels down the Silk Road and trade for gold.', g.best ? g.best + ' gold' : ''),
      game('commander', 'commander', 'The Commander’s Trial', 'Lead four armies from ancient history, one battle at a time.', g.trial ? g.trial + ' points' : '')));
}
