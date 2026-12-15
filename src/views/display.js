// The wall display: the whole ladder for one team at a time, a spotlight on one student and
// their treasures, and the latest adventures. It refreshes itself and nothing on it needs a click.
import { h, calm, setMotion, toast } from '../ui.js';
import { LANDS, landNow } from '../game/lands/index.js';
import { ladder, stepLand } from './board.js';
import { turning, satchel, questOf } from './parts.js';
import { itemPic } from '../game/items.js';

const REFRESH = 45000, SPOTLIGHT = 9000, TEAM_TURN = 40000;

export function displayPage(app) {
  // What to show is each teacher's own saved choice: whose sections (their own, their team's, everyone's), one section
  // or each in turn, one land or a new one each night. A section named in the link (&section=Period 1) holds that screen to it.
  const saved = app.role === 'teacher' && !app.preview;
  let board = app.board, spot = 0, timers = [], saves = 0;
  const mode = Object.assign({ show: 'mine', section: '', land: '' }, app.cfg.display);
  const linked = String(app.params.section || '').toLowerCase();
  const host = h('div', { class: 'display-scene' });
  const title = h('div', { class: 'banner' }, h('span', { class: 'banner-small' }, 'Ascend the Ladder of'), h('span', { class: 'banner-big' }, 'Ancient Legends'));
  const teamTag = h('div', { class: 'team-tag' });
  const spotBox = h('div', { class: 'spot' });
  const news = h('div', { class: 'news' });
  const cheer = h('div', { class: 'cheer', hidden: true });
  const page = h('div', { class: 'display' }, host, title, teamTag, spotBox, news, cheer,
    h('button', { class: 'display-exit', title: 'Leave the display (Esc)', onclick: () => leave() }, '✕'));

  const sections = () => board.sections.filter((s) => board.people.some((p) => p.section === s.id));
  const held = () => { const l = linked && board.sections.find((s) => s.name.toLowerCase() === linked); return l ? l.id : board.sections.some((s) => s.id === mode.section) ? mode.section : ''; };
  const stay = () => held();
  let section = stay() || (sections()[0] || board.sections[0] || { id: '' }).id;
  const here = () => board.people.filter((p) => p.section === section);
  const label = () => { const s = board.sections.find((x) => x.id === section); return s ? s.name + (mode.show !== 'mine' && s.teacher ? ' · ' + s.teacher : '') : 'No sections yet'; };
  stepLand(0); // the display follows the saved choice, not a land once held by hand in this browser
  const opts = { land: mode.land || app.params.land };
  const view = ladder(host, here(), app.cfg, opts);

  // the controls: they show when the mouse moves, and a teacher's choice is saved as their default
  const showPick = h('select', { 'aria-label': 'Show', onchange: (e) => choose({ show: e.target.value, section: '' }) });
  const secPick = h('select', { 'aria-label': 'Section', disabled: !!linked, onchange: (e) => choose({ section: e.target.value }) });
  const landPick = h('select', { 'aria-label': 'Land', onchange: (e) => choose({ land: e.target.value }) });
  const drawPicks = () => {
    showPick.replaceChildren(...[['mine', 'My sections'], ['team', 'My team’s sections'], ['all', 'Every team']].map(([v, t]) => h('option', { value: v, selected: v === mode.show }, t)));
    secPick.replaceChildren(h('option', { value: '', selected: !stay() }, 'Each section in turn'), ...board.sections.map((s) => h('option', { value: s.id, selected: s.id === stay() }, 'Stay on ' + s.name + (mode.show !== 'mine' && s.teacher ? ' (' + s.teacher + ')' : ''))));
    landPick.replaceChildren(h('option', { value: '', selected: !mode.land }, 'A new land each night'), ...LANDS.map((l) => h('option', { value: l.id, selected: l.id === mode.land }, 'Stay in ' + l.name)));
  };
  const ctl = h('div', { class: 'display-ctl' }, saved ? h('label', {}, 'Show', showPick) : null, h('label', {}, 'Section', secPick), h('label', {}, 'Land', landPick),
    h('button', { class: 'btn small', title: 'Keep the controls off the screen, even when the mouse moves', onclick: () => tuck(true) }, 'Hide (C)'),
    h('button', { class: 'btn small', onclick: () => leave() }, 'Leave (Esc)'));
  page.append(ctl);
  let hide = 0;
  // hidden by hand: the mouse no longer brings the controls up in this browser, until C or a double click
  const TUCK = 'ascend.display.hideControls';
  let tucked = false;
  try { tucked = localStorage.getItem(TUCK) === '1'; } catch (_) { tucked = false; }
  const tuck = (on) => {
    tucked = on;
    try { localStorage.setItem(TUCK, on ? '1' : '0'); } catch (_) { /* a browser that keeps nothing still hides them for now */ }
    if (on) { clearTimeout(hide); if (ctl.contains(document.activeElement)) document.activeElement.blur(); page.classList.remove('ctl-on'); toast('Controls hidden. Press C or double-click to bring them back.'); } else wake();
  };
  page.addEventListener('dblclick', () => { if (tucked) tuck(false); });
  const wake = () => { if (tucked) return; page.classList.add('ctl-on'); clearTimeout(hide); hide = setTimeout(() => { if (!ctl.contains(document.activeElement)) page.classList.remove('ctl-on'); else wake(); }, 5000); };
  page.addEventListener('mousemove', wake);
  const land = () => { opts.land = mode.land || app.params.land; };
  const settle = () => { if (stay()) section = stay(); else if (!board.sections.some((s) => s.id === section)) section = (sections()[0] || board.sections[0] || { id: '' }).id; };
  const choose = async (patch) => {
    Object.assign(mode, patch);
    if (patch.land != null) { stepLand(0); land(); } // a land held by hand in this browser gives way
    saves++;
    try {
      if (patch.show != null && saved) board = app.board = await app.call('board', { scope: mode.show }); // other sections to show
      settle(); drawPicks(); show();
      if (saved) { const r = await app.call('saveSetup', { display: { show: mode.show, section: mode.section, land: mode.land } }); app.cfg = r.cfg; app.stale = true; }
    } catch (e) { toast('That choice was not saved: ' + e.message, true); }
    saves--;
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
    const list = board.recent.filter((r) => r.section === section).slice(0, 3);
    news.hidden = !list.length;
    news.replaceChildren(h('div', { class: 'spot-label' }, 'Latest adventures'), ...list.map((r) => {
      const q = questOf(r.quest);
      return h('div', { class: 'news-line' }, itemPic(r.quest, 'news-icon'), h('span', {}, h('strong', {}, r.name), ' found the ', q ? q.item : 'treasure'), h('span', { class: 'xp-chip' }, '+' + r.xp));
    }));
  };
  const show = (extra) => {
    teamTag.textContent = label();
    view.update(here(), extra);
    showNews();
    setTimeout(showSpot, 400);
  };

  const refresh = async () => {
    if (document.hidden) return;
    try {
      const next = await app.call('board', saved ? { scope: mode.show } : {});
      if (saves) return; // a choice is being saved: the next refresh will have it
      // who climbed a rung since the last look?
      const before = {};
      board.people.forEach((p) => { before[p.id] = p.rung; });
      const climbed = next.people.filter((p) => before[p.id] != null && p.rung > before[p.id]);
      board = app.board = next;
      // the teacher may have changed what to show from another screen
      const d = next.display;
      if (d && (d.show !== mode.show || d.section !== mode.section || d.land !== mode.land)) {
        const wider = d.show !== mode.show;
        Object.assign(mode, d); land();
        if (wider) board = app.board = await app.call('board', { scope: mode.show });
        drawPicks();
      }
      settle();
      if (climbed.length) {
        const p = climbed[0];
        section = stay() || p.section;
        cheer.replaceChildren(h('div', { class: 'cheer-top' }, p.name + ' climbed the ladder!'), h('div', { class: 'cheer-rank' }, app.cfg.ranks[p.rung].name));
        cheer.hidden = false;
        setTimeout(() => { cheer.hidden = true; }, 9000);
      }
      show({ hop: climbed.map((p) => p.id) });
    } catch (_) { /* the wall display just tries again next time */ }
  };
  const turn = () => {
    if (stay() || document.hidden) return;
    const list = sections();
    if (list.length < 2) return;
    section = list[(list.findIndex((x) => x.id === section) + 1) % list.length].id;
    show();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') leave();
    if (e.key === 'm' || e.key === 'M') { setMotion(calm()); page.classList.toggle('calm', calm()); show(); } // M turns movement on and off
    if (e.target.tagName === 'SELECT') return;
    const k = e.key.toLowerCase();
    if (k === 'c') tuck(!tucked); // C hides the controls for good, or brings them back
    if (k === 'l') choose({ land: LANDS[(LANDS.indexOf(landNow(mode.land || app.params.land)) + 1) % LANDS.length].id }); // L stays in the next land, A goes back to a new land each night
    if (k === 'a') choose({ land: '' });
    if (k === 't' && !linked) { const list = sections(); if (list.length) choose({ section: list[(list.findIndex((x) => x.id === section) + 1) % list.length].id }); } // T stays on the next section, R goes back to turns
    if (k === 'r' && !linked) choose({ section: '' });
  };
  const leave = () => { clearTimeout(hide); timers.forEach(clearInterval); view.stop(); document.removeEventListener('keydown', onKey); document.body.classList.remove('on-display'); app.params.view = ''; app.go(app.role === 'teacher' ? 'teacher' : 'home'); };

  timers = [setInterval(refresh, REFRESH), setInterval(showSpot, SPOTLIGHT), setInterval(turn, TEAM_TURN)];
  document.addEventListener('keydown', onKey);
  document.body.classList.add('on-display');
  if (calm()) page.classList.add('calm');
  setTimeout(() => show(), 50);
  return page;
}
