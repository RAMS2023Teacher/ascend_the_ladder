# CLAUDE.md

Ascend the Ladder is a classroom game for 6th grade social studies: students finish optional
quests, a teacher approves them, and block characters climb a ladder on a wall display.
See `README.md` for what exists, how to run it, and how it is deployed.

## Requirements from the teacher

- It must run on Google Apps Script with school Google sign-in and data in a Google Sheet. No outside hosting, databases or services, and no libraries loaded from a CDN at run time (fonts aside).
- Students get overwhelmed by on-screen text: one short sentence per quest (a test caps it at 20 words), details in a checklist.
- The display is public in the classroom. First names only, never emails, and nothing derived from grades.
- Look: blocky, Minecraft-like, in the palette of the paper poster (sand, wood, teal sky, gold).

## Commands

`npm start` demo at :8080 (localStorage, made-up students; `?as=kofi` or the menu picks who is signed in).
`npm test` builds, then runs `tests/*.test.mjs`. `npm run preview` serves the packed app with the real server on a pretend Sheet at :8081 (`?as=ari@school.test`).
`dist/` is committed and is what the teacher pastes into Apps Script, so run `npm run build` after changing `src/`, `css/` or `gas/`.

## Architecture

- `src/shared/content.js` (ranks, quests, character parts) and `src/shared/logic.js` (every rule, behind one `handle_(store, who, method, args, now)`) are used by both the browser demo and Apps Script. The build copies them to `Content.gs` / `Logic.gs` with `import`/`export` stripped, so they must stay plain JavaScript with no browser or Google APIs. Add a rule once, there.
- `gas/Code.gs` is only Google: `api()` (the one function the page may call), sign-in, the Sheet store, the board cache, Classroom import. Helpers end in `_` so the page cannot call them. `db_()` creates a Sheet only when no id was ever saved; a Sheet that will not open is `BUSY:`, never "start a new one".
- `src/data/local.js` is the demo store; the build sets `DEMO` false and fails if the demo store is in the bundle. `src/data/remote.js` retries `BUSY:` answers.
- `src/data/preview.js` is the teacher's **Student view**: the real rules on an in-memory copy with an example student, so it never calls the server. Keep it that way.
- Cells are text. `enc_` guards formula-like text. New columns go at the end of a table in `TABLES`.
- `src/game/voxel.js` is the block renderer (painter-sorted cubes, top/front/one side). `models.js` builds characters (a hat that covers the head removes the hair above it; an aura is sparks in the model plus a glow added to the picture); `items.js` holds each quest's treasure as extruded pixel art; `props.js` holds each rank's scenery, which stands on the shoulder of the block below so it never hides students; `lands/` holds one file per land (Egypt, Rome, China, India, Maya and Inca, the Vikings): its colours, each rank's scenery and the far landmarks, in the shape `lands/egypt.js` documents; `lands/index.js` lists them and picks one from the clock (it changes at each midnight of the day cycle) or from `?land=id`; the arrows beside the land's name (L and A on the display) hold a land by hand in that browser (`stepLand` in `board.js`), which beats both. `scene.js` builds the same ladder in any land: one block per rank, rank k's plank on block k's front wall, rank k's students standing in front of it.
- A land may also reshape the ladder itself with `paint`, `ladder: false` and `build` (documented in `lands/egypt.js`); the stepped shape, the terraces students stand on and the middle of each wall behind the rank sign must stay clear. `src/views/quests.js` is the students' quest map (a port with a road on foot, one by camel, one by ship and one by flying carpet, one stop per quest), with the plain list kept behind a Map / List switch. One traveller, the student's own character, goes to whichever stop is picked and rides on three of the roads.
- `src/views/board.js` draws the land once to a canvas and places planks, characters and name tags over it as page elements, so names stay sharp. Names must always be visible; crowded rungs stagger into two rows and two tag lines. Depth is layers that drift by different amounts (mountains, far pyramids, the land, reeds in front). The display redraws the ladder on every refresh, so slow animations (the 240s day, the drift, the boat) are placed from the clock with `clock()`; a new one must be too, and its time must match the keyframes in `css/app.css`. Characters and name tags are not darkened at night. Movement is on by default even when the device asks for reduced motion (the teacher's choice: the school Chromebooks all ask); the Motion button and the M key on the display turn it off per browser.
- History notes: a part in `PARTS` may carry a `note` (shown on the Character page when picked); a land may carry `about` and a `[name, text]` note on any far landmark (`g.put`'s fifth argument), which `scene.js` turns into a tappable ? placed on a part of the landmark the ladder does not hide. Notes are one or two short, true sentences.
- Quests with `kind: 'digital'` (any XP) are the fourth road on the quest map and the fourth panel in the list; they link out to Google Earth, Arts & Culture and the British Museum on Sketchfab. Their `steps` are a guided lesson; the answers are sent after the student's sentence, joined by ` | `, and the teacher's card lists them.
- Picking a quest (map or list) opens its own page, `src/views/adventure.js` (page `quest`, the id in `app.quest`), never a pop-up: a trail in that road's country with one camp per step (the quest's sentence, then its `steps` or one camp per checklist line, then the sentence for the teacher), the student's character moving a camp on at each step, and the treasure at the end. A `pick` answer that names a wonder in `src/game/wonders.js` shows its model and one true sentence. Progress is kept in localStorage per student and quest so a paper quest can be finished another day.
- Teacher tools on the Students tab: tick rows and move them to a team together (`movePeople`); **Quests** opens a student's checklist of every quest, where ticking the ones done on paper gives the XP and treasure once each (`awardQuests`), with "Save, then next student". The Feedback tab lists what students sent with the Feedback button (`feedback`, at most five waiting per student; `feedbackDone` clears one).
- What the wall display shows is a saved setting, `cfg.display = { team, land }` ('' means take turns): set on Setup or with the controls that appear on the display when the mouse moves (T/R and L/A keys), sent with every `board` answer so other screens follow within a refresh. `&team=` in the link still holds one screen to a team.
- `RETIRED` in `content.js` holds quests taken off the board (the two Tinkercad ones): they cannot be sent in, but `questOf` and the satchel still know them.
- The crocodile sinks while the boat passes (`dive` and `sail` are both 95s and placed from the clock).
- Sending a quest in needs a full sentence about what was done (four words or more, checked in `logic.js`).
- Teacher review never waits for the server (`decide` in `src/views/teacher.js`): a decided request leaves the page at once, the answers are sent one after another in the background, typed notes survive redraws, and a failed save is announced and the list reloaded.
- App code is shipped to Apps Script as base64 inside `App.html` with a length check, because Apps Script rewrites inline scripts and a paste can arrive cut short.

The server has only run against `tests/fake-gas.mjs`, a model of Google's services, not the real thing.
