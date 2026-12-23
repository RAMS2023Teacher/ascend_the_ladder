# Ascend the Ladder of Ancient Legends

A digital version of the 6th grade social studies "Ascend the Ladder" board. When students finish
their classwork they pick a quest (a drawing, a haiku, a novel, an artifact analysis…), do it, and
tell their teacher. The teacher approves it, the student earns XP and a treasure, and their block
character climbs the ladder on the class display.

![The class display](docs/display.png)

It runs on **Google Apps Script** with school Google accounts and keeps its data in a **Google Sheet**.
No outside hosting or services.

## What is here (first sketch)

| For | What they get |
| --- | --- |
| Students | **My Legend** (character, rank, XP bar, satchel of treasures, adventures), **Quests** (all 27 options from the doc, sorted 5 / 10 / 20 XP), **Character** (15 hair styles, facial hair, hats, tools, capes, wings, swag, auras and pets, most unlocking as they climb), **Ladder** (their team) |
| Teachers | **Requests** (approve or send back, change the XP, leave a note), **Students** (import from Google Classroom or paste a list, give XP, rename, let newcomers in), **Setup** (XP per rung, team names), **Student view** (click around as an example student; nothing is saved) |
| The wall monitor | **Display**: the whole ladder for one team at a time, a spotlight on one student and their treasures, the latest adventures, and a cheer when someone climbs a rung. It refreshes itself. |

Rules built in: a student's email is never sent to classmates; a self-typed name stays off the
display until a teacher lets it in; rewards come only from the ladder's XP.

## Try it (demo mode, made-up students)

```bash
npm install
```

```bash
npm start
```

Open http://localhost:8080. The menu at the top right switches between the teacher and a few
students. `?view=display` opens the wall display.

Other commands: `npm test` (rules and server tests), `npm run build` (makes `dist/`),
`npm run preview` (the packed app with the real server code on a pretend Sheet, at :8081).

## Put it on Apps Script

1. Go to script.google.com and make a new project named **Ascend the Ladder**.
2. Make these files and paste in the matching file from `dist/`:
   script files `Code`, `Content`, `Logic`; HTML files `Index`, `Styles`, `App`.
3. Project Settings → tick **Show "appsscript.json"**, then paste `dist/appsscript.json` over it.
4. Deploy → New deployment → Web app. **Execute as: Me. Who has access: anyone in your school.**
   Approve the permissions (Sheets, and Classroom for the roster import).
5. Open the link. You are the admin teacher. The app makes a Sheet called **Ascend the Ladder Data** in your Drive.
6. Teacher → Students → **Add a section**: choose the grades CSV downloaded from Google Classroom
   (Grades → gear → Download all grades as CSV), or type a list (`name, email, XP already earned`).
7. Post the link in Google Classroom. For the monitor, open the link with `?view=display` on the end.

Other teachers use the same link. Setup → **Teachers** → add their name, school email and team, then
**Email instructions**. Each teacher adds their own sections and sees only their own students; the admin
can see everyone. Classroom's direct import only works for the admin, because the app runs as the admin.

**Not yet run on real Apps Script.** The server is tested against a stand-in for Google's services
(`tests/fake-gas.mjs`); expect a first-deploy shakedown.

## Things to decide / what is next

- **XP for the lower rungs.** The poster photo shows 100 / 140 / 180 / 250+ for the top four. The
  lower four (1 / 20 / 40 / 70) are a guess. Change them in Teacher → Setup.
- Teachers cannot yet edit the quest list in the app (it lives in `src/shared/content.js`).
- The Commander’s Trial facts (`src/game/commander-data.js`) need a read-through by a teacher.
- More "adventure": a map of the ancient world where each quest is a place visited.
- Display polish once it is on the real monitor (name size with a full team of 46, portrait mode).
