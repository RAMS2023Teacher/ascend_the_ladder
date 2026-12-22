/**
 * Ascend the Ladder of Ancient Legends: the Apps Script side.
 *
 * The rules of the game live in Logic.gs and Content.gs (built from src/shared). This file only
 * does what needs Google: who is signed in, the Sheet the data is kept in, and Google Classroom.
 *
 * Top-level functions without a trailing _ can be called from the page, so only doGet and api lack one.
 */

const BUSY_ = 'BUSY: The ladder is busy. Trying again…';
const DATA_NAME_ = 'Ascend the Ladder Data';
let spreadsheet_ = null;

function doGet(e) {
  const t = HtmlService.createTemplateFromFile('Index');
  // Only these two page settings are read from the link, and only as plain words.
  const p = (e && e.parameter) || {};
  const clean = (v) => String(v || '').replace(/[^\w .-]/g, '').slice(0, 40);
  t.params = JSON.stringify({ view: clean(p.view), section: clean(p.section), land: clean(p.land), link: ScriptApp.getService().getUrl() });
  return t.evaluate()
    .setTitle('Ascend the Ladder')
    .setFaviconUrl('https://fonts.gstatic.com/s/e/notoemoji/latest/1fa9c/512.png')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function include_(name) {
  return HtmlService.createHtmlOutputFromFile(name).getContent();
}

/** The only door in. Who is asking comes from Google sign-in, never from the page. */
function api(method, argsJson) {
  try {
    const who = whoIs_();
    const args = argsJson ? JSON.parse(argsJson) : {};
    const reads = READS.indexOf(method) >= 0 || method === 'courses';
    db_(); // find the data before taking the lock, so "busy" stops here and changes nothing
    const cache = CacheService.getScriptCache();
    // Each asker's board is kept for a few seconds under their own name, because what they may see differs.
    // Any change raises the stamp, which leaves every kept board behind.
    let boardKey = '';
    if (method === 'board') {
      boardKey = 'board:' + (cache.get('stamp') || '0') + ':' + who.email + ':' + String(args.scope || '').slice(0, 20);
      const hit = cache.get(boardKey);
      if (hit) return hit;
    }
    const run = () => {
      const store = sheetStore_();
      if (method === 'courses') return courses_(store, who);
      if (method === 'importCourse') return importCourse_(store, who, args);
      return handle_(store, who, method, args, new Date().toISOString());
    };
    let out;
    if (reads) out = run();
    else {
      const lock = LockService.getScriptLock();
      try { lock.waitLock(20000); } catch (_) { throw new Error(BUSY_); }
      // Sheets holds writes back: flush them before the next asker reads, or their save could put an old row back.
      try { out = run(); SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
      cache.put('stamp', Date.now() + '-' + Math.random().toString(36).slice(2, 8), 21600);
    }
    const json = JSON.stringify({ ok: true, data: out });
    if (boardKey && json.length < 95000) cache.put(boardKey, json, 20);
    return json;
  } catch (err) {
    const msg = String((err && err.message) || err);
    if (msg.indexOf('BUSY:') !== 0) console.error(method + ': ' + msg);
    return JSON.stringify({ ok: false, error: msg });
  }
}

function whoIs_() {
  const email = String(Session.getActiveUser().getEmail() || '').toLowerCase();
  if (!email) throw new Error('Please sign in with your school Google account.');
  const admin = String(Session.getEffectiveUser().getEmail() || '').toLowerCase(); // the app runs as the teacher who deployed it: the admin
  return { email: email, owner: email === admin, admin: admin };
}

// The Sheet ----------------------------------------------------------------------------------------

/**
 * Open the data Sheet. A new one is made only when no id has ever been saved. After that, a Sheet
 * that will not open means "busy, try again", never "start an empty one": that mistake once
 * replaced a whole class's work in a sibling app.
 */
function db_() {
  if (spreadsheet_) return spreadsheet_;
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('DATA_SHEET_ID');
  if (id) return (spreadsheet_ = openSheet_(id));
  const lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (_) { throw new Error(BUSY_); }
  try {
    id = props.getProperty('DATA_SHEET_ID');
    if (id) return (spreadsheet_ = openSheet_(id));
    const ss = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.create(DATA_NAME_);
    props.setProperty('DATA_SHEET_ID', ss.getId());
    return (spreadsheet_ = ss);
  } finally {
    lock.releaseLock();
  }
}

function openSheet_(id) {
  for (let i = 0; i < 4; i++) {
    try {
      const ss = SpreadsheetApp.openById(id);
      if (ss) return ss;
    } catch (e) {
      console.warn('OPEN_RETRY ' + (i + 1) + ': ' + (e && e.message));
    }
    Utilities.sleep(300 * (i + 1));
  }
  throw new Error(BUSY_);
}

/** Text that could act as a formula is stored with a leading apostrophe, which Sheets hides. */
function enc_(v) {
  const s = String(v == null ? '' : v);
  return /^[=+\-@']/.test(s) ? "'" + s : s;
}

/** The store that Logic.gs works against: each table is a tab, each row a line, every cell text. */
function sheetStore_() {
  const ss = db_();
  const loaded = {};
  function load(name) {
    if (loaded[name]) return loaded[name];
    const cols = TABLES[name];
    let sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
      sh.getRange(1, 1, sh.getMaxRows(), cols.length).setNumberFormat('@');
      sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
    const values = sh.getDataRange().getValues();
    let head = values[0].map(String);
    const missing = cols.filter((c) => head.indexOf(c) < 0);
    if (missing.length) { // a newer version added a column: put it after the existing ones
      sh.getRange(1, head.length + 1, 1, missing.length).setValues([missing]);
      head = head.concat(missing);
    }
    const rows = [];
    for (let r = 1; r < values.length; r++) {
      if (String(values[r][0]) === '') continue;
      const o = { _row: r + 1 };
      head.forEach((h, c) => { if (h) o[h] = String(values[r][c] == null ? '' : values[r][c]); });
      rows.push(o);
    }
    return (loaded[name] = { sh: sh, head: head, rows: rows });
  }
  const line = (t, o) => t.head.map((h) => enc_(o[h]));
  return {
    all: (name) => load(name).rows,
    insert: (name, row) => {
      const t = load(name);
      t.sh.appendRow(line(t, row));
      t.rows.push(Object.assign({ _row: t.sh.getLastRow() }, row));
    },
    update: (name, id, patch) => {
      const t = load(name);
      const row = t.rows.find((r) => r.id === id);
      if (!row) throw new Error('That row is gone. Reload.');
      Object.assign(row, patch);
      t.sh.getRange(row._row, 1, 1, t.head.length).setValues([line(t, row)]);
    },
    remove: (name, id) => {
      const t = load(name);
      const row = t.rows.find((r) => r.id === id);
      if (!row) return;
      t.sh.deleteRow(row._row);
      delete loaded[name]; // row numbers below it moved
    },
  };
}

// Google Classroom -----------------------------------------------------------------------------------
// The app runs as the teacher who deployed it (the admin), so it sees only the admin's classes. Other teachers upload a class list.

function teacherOnly_(store, who) {
  if (!who.owner) throw new Error('Only the admin can import from Google Classroom. Upload a class list instead.');
}

function courses_(store, who) {
  teacherOnly_(store, who);
  const res = Classroom.Courses.list({ teacherId: 'me', courseStates: ['ACTIVE'], pageSize: 100 });
  return (res.courses || []).map((c) => ({ id: c.id, name: c.name + (c.section ? ' · ' + c.section : '') }));
}

function importCourse_(store, who, args) {
  teacherOnly_(store, who);
  const found = [];
  let token = null;
  do {
    const res = Classroom.Courses.Students.list(String(args.course), { pageSize: 100, pageToken: token });
    (res.students || []).forEach((s) => {
      const n = (s.profile && s.profile.name) || {};
      found.push({ email: s.profile && s.profile.emailAddress, first: n.givenName || '', last: n.familyName || '' });
    });
    token = res.nextPageToken;
  } while (token);
  // First name and last initial, the same as a class list that is uploaded.
  const rows = found.filter((s) => s.email).map((s) => ({ email: s.email, name: (s.first + (s.last ? ' ' + s.last.charAt(0).toUpperCase() : '')).trim() }));
  const now = new Date().toISOString();
  return args.section ? handle_(store, who, 'addPeople', { rows: rows, section: args.section }, now) : handle_(store, who, 'addSection', { rows: rows, name: args.name }, now);
}
