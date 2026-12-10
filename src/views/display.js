// The wall display: the whole ladder for one team at a time, a spotlight on one student and
// their treasures, and the latest adventures. It refreshes itself and nothing on it needs a click.
import { h, calm, setMotion } from '../ui.js';
import { ladder, stepLand } from './board.js';
import { turning, satchel, questOf } from './parts.js';
import { itemPic } from '../game/items.js';

const REFRESH = 45000, SPOTLIGHT = 9000, TEAM_TURN = 40000;

export function displayPage(app) {
  const fixed = app.params.team && app.cfg.teams.find((t) => t.toLowerCase() === String(app.params.team).toLowerCase());
  let board = app.board, team = fixed || '', spot = 0, timers = [];
  const host = h('div', { class: 'display-scene' });
  const title = h('div', { class: 'banner' }, h('span', { class: 'banner-small' }, 'Ascend the Ladder of'), h('span', { class: 'banner-big' }, 'Ancient Legends'));
  const teamTag = h('div', { class: 'team-tag' });
  const spotBox = h('div', { class: 'spot' });
  const news = h('div', { class: 'news' });
  const cheer = h('div', { class: 'cheer', hidden: true });
  const page = h('div', { class: 'display' }, host, title, teamTag, spotBox, news, cheer,
    h('button', { class: 'display-exit', title: 'Leave the display (Esc)', onclick: () => leave() }, '✕'));

  const teams = () => app.cfg.teams.filter((t) => board.people.some((p) => p.team === t));
  const here = () => board.people.filter((p) => p.team === team);
  if (!team) team = teams()[0] || app.cfg.teams[0];
  const view = ladder(host, here(), app.cfg, { land: app.params.land });

  let spotLook = null;
  const showSpot = () => {
    const pool = here().filter((p) => p.quests > 0);
    if (!pool.length) { spotBox.hidden = true; return; }
    spotBox.hidden = false;
    const p = pool[spot++ % pool.length];
    spotLook = p.look;
    spotBox.replaceChildren(
      h('div', { class: 'spot-label' }, 'Spotlight'),
      turning(() => spotLook, 190),
      h('div', { class: 'spot-name' }, p.name),
      h('div', { class: 'spot-rank' }, app.cfg.ranks[p.rung].name + ' · ' + p.xp + ' XP'),
      satchel(p.items, true));
    host.querySelectorAll('.pin.lit').forEach((el) => el.classList.remove('lit'));
    const pin = host.querySelector('.pin[data-id="' + p.id + '"]');
    if (pin) pin.classList.add('lit');
  };
  const showNews = () => {
    const list = board.recent.filter((r) => r.team === team).slice(0, 3);
    news.hidden = !list.length;
    news.replaceChildren(h('div', { class: 'spot-label' }, 'Latest adventures'), ...list.map((r) => {
      const q = questOf(r.quest);
      return h('div', { class: 'news-line' }, itemPic(r.quest, 'news-icon'), h('span', {}, h('strong', {}, r.name), ' found the ', q ? q.item : 'treasure'), h('span', { class: 'xp-chip' }, '+' + r.xp));
    }));
  };
  const show = (extra) => {
    teamTag.textContent = team;
    view.update(here(), extra);
    showNews();
    setTimeout(showSpot, 400);
  };

  const refresh = async () => {
    if (document.hidden) return;
    try {
      const next = await app.call('board');
      // who climbed a rung since the last look?
      const before = {};
      board.people.forEach((p) => { before[p.id] = p.rung; });
      const climbed = next.people.filter((p) => before[p.id] != null && p.rung > before[p.id]);
      board = app.board = next;
      if (climbed.length) {
        const p = climbed[0];
        team = fixed || p.team;
        cheer.replaceChildren(h('div', { class: 'cheer-top' }, p.name + ' climbed the ladder!'), h('div', { class: 'cheer-rank' }, app.cfg.ranks[p.rung].name));
        cheer.hidden = false;
        setTimeout(() => { cheer.hidden = true; }, 9000);
      }
      show({ hop: climbed.map((p) => p.id) });
    } catch (_) { /* the wall display just tries again next time */ }
  };
  const turn = () => {
    if (fixed || document.hidden) return;
    const list = teams();
    if (list.length < 2) return;
    team = list[(list.indexOf(team) + 1) % list.length];
    show();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') leave();
    if (e.key === 'm' || e.key === 'M') { setMotion(calm()); page.classList.toggle('calm', calm()); show(); } // M turns movement on and off
    if (e.key === 'l' || e.key === 'L') { stepLand(1, app.params.land); show(); } // L holds the next land, A lets them change by themselves
    if (e.key === 'a' || e.key === 'A') { stepLand(0); show(); }
  };
  const leave = () => { timers.forEach(clearInterval); view.stop(); document.removeEventListener('keydown', onKey); document.body.classList.remove('on-display'); app.params.view = ''; app.go(app.role === 'teacher' ? 'teacher' : 'home'); };

  timers = [setInterval(refresh, REFRESH), setInterval(showSpot, SPOTLIGHT), setInterval(turn, TEAM_TURN)];
  document.addEventListener('keydown', onKey);
  document.body.classList.add('on-display');
  if (calm()) page.classList.add('calm');
  setTimeout(() => show(), 50);
  return page;
}
