// A stand-in for the Google services gas/Code.gs uses, so the built server can run in Node.
// It is a model, not the real thing: it keeps a "Sheet" as arrays and drops a leading apostrophe
// the way Sheets does. Used by tests/server.test.mjs and tools/gas-preview.mjs.
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

export const OWNER = 'teacher@school.test';

export function loadServer(distUrl = new URL('../dist/', import.meta.url)) {
  const state = { sheets: {}, props: {}, cache: new Map(), user: OWNER, created: 0, log: [] };
  const plain = (v) => { const s = String(v == null ? '' : v); return s.startsWith("'") ? s.slice(1) : s; };
  const sheet = (name) => {
    const rows = () => state.sheets[name];
    return {
      getMaxRows: () => 1000, setFrozenRows() {}, getLastRow: () => rows().length,
      getDataRange: () => ({ getValues: () => { const w = Math.max(1, ...rows().map((r) => r.length)); return (rows().length ? rows() : [[]]).map((r) => Array.from({ length: w }, (_, i) => (r[i] == null ? '' : r[i]))); } }),
      getRange: (r, c) => { const api = { setNumberFormat: () => api, setFontWeight: () => api, setValues: (vals) => { vals.forEach((line, i) => { const row = (rows()[r - 1 + i] = rows()[r - 1 + i] || []); line.forEach((v, j) => { row[c - 1 + j] = plain(v); }); }); return api; } }; return api; },
      appendRow: (line) => { rows().push(line.map(plain)); },
      deleteRow: (r) => { rows().splice(r - 1, 1); },
    };
  };
  const ss = { getId: () => 'sheet-1', getSheetByName: (n) => (state.sheets[n] ? sheet(n) : null), insertSheet: (n) => { state.sheets[n] = []; return sheet(n); } };
  const box = vm.createContext({
    console: { error() {}, warn() {}, log() {} },
    SpreadsheetApp: { getActiveSpreadsheet: () => null, create: () => { state.created++; return ss; }, openById: () => ss, flush: () => { state.log.push('flush'); } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => state.props[k] || null, setProperty: (k, v) => { state.props[k] = v; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() { state.log.push('release'); } }) },
    CacheService: { getScriptCache: () => ({ get: (k) => (state.cache.has(k) ? state.cache.get(k) : null), put: (k, v) => state.cache.set(k, v), remove: (k) => state.cache.delete(k) }) },
    Session: { getActiveUser: () => ({ getEmail: () => state.user }), getEffectiveUser: () => ({ getEmail: () => OWNER }) },
    Utilities: { sleep() {} },
    ScriptApp: { getService: () => ({ getUrl: () => 'https://script.test/exec' }) },
    Classroom: { Courses: {
      list: () => ({ courses: [{ id: 'c1', name: 'Social Studies', section: 'Team 3' }] }),
      Students: { list: () => ({ students: [['Maya', 'Moss'], ['Maya', 'Reyes'], ['Sol', 'Ito']].map(([g, f]) => ({ profile: { emailAddress: (g + f).toLowerCase() + '@school.test', name: { givenName: g, familyName: f } } })) }) },
    } },
  });
  const src = ['Content', 'Logic', 'Code'].map((f) => readFileSync(new URL(f + '.gs', distUrl), 'utf8')).join('\n');
  vm.runInContext(src + '\nthis.__api = api;', box);
  return {
    state,
    /** Call the server as someone. Returns the data, or throws the server's message. */
    api(user, method, args) {
      state.user = user;
      vm.runInContext('spreadsheet_ = null;', box); // each real request starts fresh
      const res = JSON.parse(box.__api(method, JSON.stringify(args || {})));
      if (!res.ok) throw new Error(res.error);
      return res.data;
    },
  };
}
