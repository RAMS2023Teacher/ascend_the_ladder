// The wall display: the whole ladder for one team at a time, a spotlight on one student and
// their treasures, and the latest adventures. It refreshes itself and nothing on it needs a click.
import { h, calm, setMotion, toast } from '../ui.js';
import { LANDS, landNow } from '../game/lands/index.js';
import { ladder, stepLand } from './board.js';
import { turning, satchel, questOf } from './parts.js';
import { itemPic } from '../game/items.js';

const REFRESH = 45000, SPOTLIGHT = 9000, TEAM_TURN = 40000;

export function displayPage(app) {
  // What to show is the teacher's choice, saved for every screen: one team or each in turn, one land or a new one each night.
  // A team in the link (&team=Team 3) still holds that one screen to it.
  const linked = app.params.team && app.cfg.teams.find((t) => t.toLowerCase() === String(app.params.team).toLowerCase());
  let board = app.board, spot = 0, timers = [], saves = 0;
  const mode = Object.assign({ team: '', land: '' }, app.cfg.display, board.display);
  const stay = () => linked || app.cfg.teams.find((t) => t === mode.team) || '';
  let team = stay();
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
  stepLand(0); // the display follows the saved choice, not a land once held by hand in this browser
  const opts = { land: mode.land || app.params.land };
  const view = ladder(host, here(), app.cfg, opts);

  // the controls: they show when the mouse moves, and a teacher's choice is saved as the default
  const teamPick = h('select', { 'aria-label': 'Team', disabled: !!linked, onchange: (e) => choose({ team: e.target.value }) });
  const landPick = h('select', { 'aria-label': 'Land', onchange: (e) => choose({ land: e.target.value }) });
  const drawPicks = () => {
    teamPick.replaceChildren(h('option', { value: '', selected: !stay() }, 'Each team in turn'), ...app.cfg.teams.map((t) => h('option', { value: t, selected: t === stay() }, 'Stay on ' + t)));
    landPick.replaceChildren(h('option', { value: '', selected: !mode.land }, 'A new land each night'), ...LANDS.map((l) => h('option', { value: l.id, selected: l.id === mode.land }, 'Stay in ' + l.name)));
  };
  const ctl = h('div', { class: 'display-ctl' }, h('label', {}, 'Team', teamPick), h('label', {}, 'Land', landPick),
    h('button', { class: 'btn small', onclick: () => leave() }, 'Leave (Esc)'));
  page.append(ctl);
  let hide = 0;
  const wake = () => { page.classList.add('ctl-on'); clearTimeout(hide); hide = setTimeout(() => { if (!ctl.contains(document.activeElement)) page.classList.remove('ctl-on'); else wake(); }, 5000); };
  page.addEventListener('mousemove', wake);
  const choose = (patch) => {
    Object.assign(mode, patch);
    if (patch.land != null) { stepLand(0); opts.land = mode.land || app.params.land; } // a land held by hand in this browser gives way
    if (patch.team != null && stay()) team = stay();
    drawPicks(); show();
    if (app.role !== 'teacher' || app.preview) return;
    saves++;
    app.call('saveSetup', { display: { team: mode.team, land: mode.land } }).then((r) => { app.cfg = r.cfg; app.stale = true; }, (e) => toast('That choice was not saved: ' + e.message, true)).then(() => { saves--; });
  };
  drawPicks();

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
      // the teacher may have changed what to show from another screen
      if (next.display && !saves && (next.display.team !== mode.team || next.display.land !== mode.land)) { Object.assign(mode, next.display); opts.land = mode.land || app.params.land; if (stay()) team = stay(); drawPicks(); }
      if (climbed.length) {
        const p = climbed[0];
        team = stay() || p.team;
        cheer.replaceChildren(h('div', { class: 'cheer-top' }, p.name + ' climbed the ladder!'), h('div', { class: 'cheer-rank' }, app.cfg.ranks[p.rung].name));
        cheer.hidden = false;
        setTimeout(() => { cheer.hidden = true; }, 9000);
      }
      show({ hop: climbed.map((p) => p.id) });
    } catch (_) { /* the wall display just tries again next time */ }
  };
  const turn = () => {
    if (stay() || document.hidden) return;
    const list = teams();
    if (list.length < 2) return;
    team = list[(list.indexOf(team) + 1) % list.length];
    show();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') leave();
    if (e.key === 'm' || e.key === 'M') { setMotion(calm()); page.classList.toggle('calm', calm()); show(); } // M turns movement on and off
    if (e.target.tagName === 'SELECT') return;
    const k = e.key.toLowerCase();
    if (k === 'l') choose({ land: LANDS[(LANDS.indexOf(landNow(mode.land || app.params.land)) + 1) % LANDS.length].id }); // L stays in the next land, A goes back to a new land each night
    if (k === 'a') choose({ land: '' });
    if (k === 't' && !linked) { const list = teams(); if (list.length) choose({ team: list[(list.indexOf(team) + 1) % list.length] }); } // T stays on the next team, R goes back to turns
    if (k === 'r' && !linked) choose({ team: '' });
  };
  const leave = () => { clearTimeout(hide); timers.forEach(clearInterval); view.stop(); document.removeEventListener('keydown', onKey); document.body.classList.remove('on-display'); app.params.view = ''; app.go(app.role === 'teacher' ? 'teacher' : 'home'); };

  timers = [setInterval(refresh, REFRESH), setInterval(showSpot, SPOTLIGHT), setInterval(turn, TEAM_TURN)];
  document.addEventListener('keydown', onKey);
  document.body.classList.add('on-display');
  if (calm()) page.classList.add('calm');
  setTimeout(() => show(), 50);
  return page;
}
