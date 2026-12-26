// Starts the app, decides which page to show, and keeps what the server last said.
import { h, toast, calm, setMotion } from './ui.js';
import { call as remote } from './data/remote.js';
import { call as local, demoUser, resetDemo, DEMO_TEACHER } from './data/local.js';
import { joinPage, homePage, questsPage, lookPage, ladderPage, feedbackModal } from './views/student.js';
import { previewCall } from './data/preview.js';
import { adventurePage } from './views/adventure.js';
import { gamesPage } from './views/games.js';
import { caravanPage } from './views/caravan.js';
import { commanderPage } from './views/commander.js';
import { teacherPage } from './views/teacher.js';
import { displayPage } from './views/display.js';

// DEMO is set by index.html (true) or by the build (false, which also leaves the demo store out).
const demo = DEMO ? { reset: resetDemo, user: demoUser, teacher: DEMO_TEACHER } : null;
if (!DEMO && !(window.google && window.google.script)) throw new Error('This page only works inside Google Apps Script.');

const root = document.getElementById('app');
const params = window.ATL_PARAMS || Object.fromEntries(new URLSearchParams(location.search));

const app = {
  demo, params,
  call: DEMO ? local : remote,
  page: '', role: '', cfg: null, me: null, board: null, waiting: 0, owner: false, stale: false,
  // Teachers can step into an example student's shoes. Nothing done there is saved.
  preview: null,
  draft: null, leaving: null, // a look the server does not have yet, and what to do when its page is left
  async startPreview() {
    app.preview = { call: app.call };
    app.call = previewCall(app.board, app.cfg);
    app.page = 'home';
    await app.reload();
  },
  async endPreview() {
    app.call = app.preview.call;
    app.draft = null;
    app.preview = null;
    app.page = 'teacher';
    await app.reload();
  },
  go(page) { app.page = page; if (app.stale) app.reload(); else app.render(); },
  async reload() {
    const b = await app.call('boot');
    Object.assign(app, { role: b.role, cfg: b.cfg, me: b.me || null, board: b.board, sections: b.sections || [], waiting: b.waiting || 0, owner: !!b.owner, stale: false });
    app.render();
  },
  bar() {
    const old = document.querySelector('.topbar');
    const link = (id, label) => h('button', { class: 'nav' + (app.page === id || (id === 'quests' && app.page === 'quest') || (id === 'game' && ['caravan', 'commander'].includes(app.page)) ? ' on' : ''), onclick: () => app.go(id) }, label);
    const links = app.role === 'teacher'
      ? [link('teacher', 'Teacher' + (app.waiting ? ' (' + app.waiting + ')' : '')), link('ladder', 'Ladder'), link('display', 'Display'), h('button', { class: 'nav', onclick: () => app.startPreview() }, 'Student view')]
      : app.role === 'student' ? [link('home', 'My Legend'), link('quests', 'Quests'), link('look', 'Character'), link('ladder', 'Ladder'), link('game', 'Games'), h('button', { class: 'nav', onclick: () => feedbackModal(app) }, 'Feedback'),
        app.cfg && app.cfg.studentGuide ? h('a', { class: 'nav', href: app.cfg.studentGuide, target: '_blank', rel: 'noopener' }, 'How to play') : null] : [];
    const bar = h('header', { class: 'topbar' }, h('div', { class: 'brand' }, h('span', { class: 'brand-a' }, 'Ascend the Ladder'), h('span', { class: 'brand-b' }, 'of Ancient Legends')), h('nav', {}, links),
      h('button', { class: 'motion-btn', title: 'Turn movement on or off', onclick: () => { setMotion(calm()); app.render(); } }, calm() ? 'Motion: off' : 'Motion: on'),
      demo ? h('select', { class: 'demo-as', title: 'Demo: who is signed in', onchange: (e) => { sessionStorage.setItem('ascend.as', e.target.value); location.reload(); } },
        [[demo.teacher, 'Admin teacher (demo)'], ['rivera@school.test', 'Ms Rivera (teacher)'], ['kofi@school.test', 'Kofi (student)'], ['ari@school.test', 'Ari (student)'], ['noor@school.test', 'Noor (student)'], ['someone@school.test', 'A new student']].map(([v, t]) => h('option', { value: v, selected: v === demo.user() }, t))) : null);
    if (app.preview) bar.append(h('div', { class: 'preview-bar' }, h('span', {}, 'You are seeing what a student sees, as an example student. Try anything: nothing here is saved.'),
      h('button', { class: 'btn small', onclick: () => app.endPreview() }, 'Back to teacher')));
    if (old) old.replaceWith(bar); else document.body.prepend(bar);
  },
  render() {
    const leaving = app.leaving;
    app.leaving = null;
    if (leaving) leaving(); // the Character page saves what was picked
    const pages = { home: homePage, quests: questsPage, quest: adventurePage, game: gamesPage, caravan: caravanPage, commander: commanderPage, look: lookPage, ladder: ladderPage, teacher: teacherPage, display: displayPage };
    let page = app.page;
    if (app.role === 'new') { app.bar(); root.replaceChildren(joinPage(app)); return; }
    if (app.role === 'closed') { app.bar(); root.replaceChildren(h('div', { class: 'card join' }, h('h1', {}, 'Almost there'), h('p', {}, 'Ask your teacher to add you to the ladder.'))); return; }
    if (!pages[page] || (app.role === 'student' && page === 'teacher') || (app.role === 'teacher' && ['home', 'quests', 'quest', 'game', 'caravan', 'commander', 'look'].includes(page))) page = app.role === 'teacher' ? 'teacher' : 'home';
    app.page = page;
    document.body.classList.toggle('on-display', page === 'display');
    app.bar();
    root.replaceChildren(pages[page](app));
    window.scrollTo(0, 0);
  },
};

app.page = params.view === 'display' ? 'display' : '';
app.reload().catch((e) => {
  root.replaceChildren(h('div', { class: 'card join' }, h('h1', {}, 'The ladder could not open'), h('p', {}, e.message), h('button', { class: 'btn', onclick: () => location.reload() }, 'Try again')));
});
window.addEventListener('unhandledrejection', (e) => toast(String((e.reason && e.reason.message) || e.reason), true));
