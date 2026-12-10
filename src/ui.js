// Small helpers for building the page without a framework.

/** h('div', { class: 'card', onclick: fn }, child, 'text', ...) */
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') for (const [n, val] of Object.entries(v)) (n.startsWith('--') ? el.style.setProperty(n, val) : (el.style[n] = val));
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter((c) => c != null && c !== false));
  return el;
}

export function toast(text, bad) {
  const t = h('div', { class: 'toast' + (bad ? ' bad' : '') }, text);
  document.getElementById('toasts').append(t);
  setTimeout(() => t.remove(), bad ? 6000 : 3500);
}

let closeTop = null;
/** A pop-up. Returns a function that closes it. */
export function modal(title, body, opts = {}) {
  const root = document.getElementById('modal-root');
  const close = () => { root.replaceChildren(); document.removeEventListener('keydown', onKey); closeTop = null; };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const box = h('div', { class: 'modal ' + (opts.class || ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div', { class: 'modal-head' }, h('h2', {}, title), h('button', { class: 'x', onclick: close, 'aria-label': 'Close' }, '✕')),
    body);
  root.replaceChildren(h('div', { class: 'shade', onclick: (e) => { if (e.target.classList.contains('shade')) close(); } }, box));
  document.addEventListener('keydown', onKey);
  closeTop = close;
  const first = box.querySelector('input, textarea, select, button:not(.x)');
  if (first) first.focus();
  return close;
}
export function closeModal() { if (closeTop) closeTop(); }

/** Run something that talks to the server from a button: the button waits, errors become a message. */
export async function busy(button, work) {
  if (button.disabled) return;
  const label = button.textContent;
  button.disabled = true; button.classList.add('waiting');
  try { return await work(); } catch (e) { toast(e.message || String(e), true); } finally {
    button.disabled = false; button.classList.remove('waiting'); button.textContent = label;
  }
}

export function ago(iso) {
  const d = (Date.now() - new Date(iso).getTime()) / 60000;
  if (!Number.isFinite(d)) return '';
  if (d < 60) return 'just now';
  if (d < 1440) return Math.round(d / 60) + ' h ago';
  const days = Math.round(d / 1440);
  return days === 1 ? 'yesterday' : days + ' days ago';
}

// Movement is on for everyone to begin with, even on a device that asks for less of it: the school's
// Chromebooks all ask, and the teacher wants the class to see the game move. The Motion button turns
// it off for anyone who wants it still; that choice is kept in this browser.
const MOTION = 'ascend.motion';
const chosen = () => { try { return localStorage.getItem(MOTION); } catch (_) { return null; } };
export const calm = () => chosen() === 'off';
export function setMotion(on) {
  try { localStorage.setItem(MOTION, on ? 'on' : 'off'); } catch (_) { /* private windows: the choice lasts until the page closes */ }
  document.documentElement.classList.toggle('motion', on); document.documentElement.classList.toggle('calm-all', !on);
}

/** The waiting screen: a block climber on a ladder that never ends. The same markup is in the two index pages, for before this code has loaded. */
export function loading(text) {
  const i = (cls) => h('i', { class: cls });
  return h('div', { class: 'loader' },
    h('div', { class: 'loader-view' }, i('loader-wall'), i('loader-ladder'), i('loader-crown'),
      h('div', { class: 'climber' }, i('c-arm'), i('c-arm r'), i('c-leg'), i('c-leg r'), i('c-body'), i('c-head'))),
    h('p', { class: 'boot' }, text, h('span', { class: 'dots' })));
}
