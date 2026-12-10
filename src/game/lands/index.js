// The lands the ladder visits. Each is one file that says what the ground, the ladder's stone, the
// scenery on each rank and the far landmarks look like there; scene.js builds the same ladder in any of them.
import egypt from './egypt.js';
import greece from './greece.js';
import china from './china.js';
import maya from './maya.js';
import india from './india.js';
import north from './north.js';

export const LANDS = [egypt, greece, china, india, maya, north];
export const DAY = 240;      // seconds from one sunrise to the next; must match the day's keyframes in app.css
const MIDNIGHT = 0.76;       // the part of the day when it is darkest, which is when the land changes

/** How many lands have gone by, counted from the clock: it goes up by one each midnight. */
export const landCount = (now = Date.now()) => Math.floor(now / 1000 / DAY + 1 - MIDNIGHT);
/** Milliseconds until the next change of land. */
export const untilNextLand = (now = Date.now()) => (1 - ((now / 1000 / DAY + 1 - MIDNIGHT) % 1)) * DAY * 1000;
/** The land to show: the one asked for by id (the `land` in the link), else the one whose turn it is. */
export const landNow = (pick, now) => LANDS.find((l) => l.id === pick) || LANDS[landCount(now) % LANDS.length];
