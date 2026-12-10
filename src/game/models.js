// Block models: the student's character and the things around the ladder.
import { Vox, render } from './voxel.js';
import { PARTS, DEFAULT_LOOK } from '../shared/content.js';

const hex = (n) => n.toString(16).padStart(2, '0');
/** A hex colour made lighter or darker, still as hex. */
export function tint(c, f) {
  const n = parseInt(c.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return '#' + hex(ch(n >> 16)) + hex(ch((n >> 8) & 255)) + hex(ch(n & 255));
}
export function mix(a, b, t) {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return '#' + hex(ch(16)) + hex(ch(8)) + hex(ch(0));
}

const GOLD = '#e2b33c', WOOD = '#7a4a22', RED = '#c23b2e', CREAM = '#efe3c2', PURPLE = '#6b3fa0', EYE = '#2b2018';
const colorOf = (slot, id) => (PARTS[slot].find((p) => p.id === id) || PARTS[slot][0]).color;

/** Blocks around the outside of the head at height y (the head is x 2..7, z 0..5). */
function ring(v, y, c, skip) {
  for (let x = 1; x <= 8; x++) for (let z = -1; z <= 6; z++) {
    if (x > 1 && x < 8 && z > -1 && z < 6) continue;
    if (skip && skip(x, z)) continue;
    v.set(x, y, z, typeof c === 'function' ? c(x, z) : c);
  }
}

/**
 * A character is 10 wide, 17 tall and 6 deep, feet at y = 0, facing +z.
 * Body centre is x = 5, z = 2.5. Pets stand to the right, from x = 11.
 */
export function buildCharacter(lookIn) {
  const look = Object.assign({}, DEFAULT_LOOK, lookIn);
  const v = new Vox();
  const skin = colorOf('skin', look.skin), hair = colorOf('hairColor', look.hairColor), tunic = colorOf('tunic', look.tunic);
  const trim = tint(tunic, 0.78);

  // legs, sandals, tunic
  for (const x of [2, 6]) { v.box(x, 0, 1, 2, 1, 3, '#5a3a20'); v.box(x, 1, 1, 2, 2, 3, skin); }
  v.box(2, 3, 1, 6, 2, 3, tunic);
  v.box(2, 5, 1, 6, 6, 3, tunic);
  v.box(2, 5, 1, 6, 1, 3, look.tunic === 't10' ? '#8a5a1a' : GOLD); // belt
  v.box(2, 3, 1, 6, 1, 3, trim); // hem
  for (const x of [0, 8]) { v.box(x, 5, 1, 2, 6, 3, skin); v.box(x, 9, 1, 2, 2, 3, tunic); }

  // cape hangs behind the body
  if (look.cape === 'pack') {
    v.box(3, 5, -1, 4, 5, 2, '#8a5a34'); v.box(3, 9, -1, 4, 1, 2, '#6b4a2b'); v.box(4, 6, -2, 2, 2, 1, '#cdbb86');
    for (const x of [2, 7]) v.box(x, 6, 4, 1, 5, 1, '#6b4a2b');
  } else if (look.cape === 'wings') {
    for (const dir of [-1, 1]) for (let i = 0; i < 5; i++) {
      const x = dir < 0 ? 1 - i : 8 + i;
      v.box(x, 6 + Math.floor(i / 2), 0, 1, 7 - i, 1, i % 2 ? '#1f9c8f' : GOLD);
    }
  } else if (look.cape === 'poncho') {
    // a woven poncho: a striped diamond front and back, and over the shoulders
    const band = (y) => ({ 10: RED, 9: '#1f9c8f', 8: RED, 7: GOLD, 6: RED }[y]);
    const weave = (x, y) => (y === 9 && x % 2 ? CREAM : band(y));
    for (let y = 6; y <= 10; y++) {
      const inset = Math.max(0, 9 - y);
      for (let x = 1 + inset; x <= 8 - inset; x++) { v.set(x, y, 4, weave(x, y)); v.set(x, y, 0, weave(x, y)); }
    }
    for (const x of [0, 8]) v.box(x, 9, 0, 2, 2, 5, (i, y) => weave(i, y));
  } else if (look.cape === 'toga') {
    // a toga: white cloth over one shoulder and across the body, with a purple border
    v.box(2, 3, 0, 6, 8, 1, CREAM);
    for (let y = 3; y <= 10; y++) for (let x = 2; x <= 7; x++) {
      const edge = 3 + (10 - y);
      if (y <= 4 || x <= edge) v.set(x, y, 4, y > 4 && x === edge ? PURPLE : '#f6f0e0');
    }
    v.box(0, 8, 1, 2, 3, 3, '#f6f0e0'); v.box(0, 8, 4, 2, 3, 1, '#f6f0e0'); v.box(0, 8, 0, 2, 3, 1, CREAM);
    v.box(0, 7, 1, 2, 1, 3, PURPLE);
  } else if (look.cape === 'fur') {
    // a fur cloak: shaggy down the back, with a thick grey collar on the shoulders
    const shag = (x, y) => ['#6b5138', '#7d6144', '#5c452f'][(x * 7 + y * 3) % 3];
    v.box(0, 2, 0, 10, 9, 1, (x, y) => (y === 2 && x % 2 ? null : shag(x, y)));
    const fluff = (x, y, z) => ((x + y + z) % 2 ? '#b8b0a2' : '#9a9388');
    v.box(0, 10, 0, 10, 1, 1, fluff);
    for (const x of [0, 8]) { v.box(x, 11, 0, 2, 1, 4, fluff); v.box(x, 10, 4, 2, 1, 1, fluff); }
    v.box(2, 9, 4, 2, 2, 1, fluff); v.box(6, 9, 4, 2, 2, 1, fluff);
    v.set(4, 10, 4, GOLD).set(5, 10, 4, GOLD);
  } else if (look.cape !== 'none') {
    const c = { cloak: '#6b4a2b', royal: PURPLE, legend: RED }[look.cape];
    v.box(1, 2, 0, 8, 9, 1, (x, y) => (look.cape !== 'cloak' && (y === 2 || x === 1 || x === 8) ? GOLD : c));
    v.box(1, 10, 0, 8, 1, 1, look.cape === 'cloak' ? tint(c, 0.8) : GOLD);
  }

  // head and face
  v.box(2, 11, 0, 6, 6, 6, skin);
  v.set(3, 13, 5, EYE).set(6, 13, 5, EYE);
  v.set(4, 12, 5, tint(skin, 0.8)).set(5, 12, 5, tint(skin, 0.8));

  // hair sits around the head as an extra layer (the head is x 2..7, y 11..16, z 0..5)
  const hv = new Vox();
  const style = look.hair;
  const cap = () => {
    hv.box(2, 17, 0, 6, 1, 6, hair);            // top
    hv.box(2, 13, -1, 6, 5, 1, hair);           // back
    for (const x of [1, 8]) hv.box(x, 14, 0, 1, 4, 4, hair); // sides
    hv.box(2, 16, 6, 6, 1, 1, hair);            // fringe
  };
  const tie = RED;
  switch (style) {
    case 'none': break;
    case 'buzz': hv.box(2, 17, 0, 6, 1, 6, hair); hv.box(2, 15, -1, 6, 3, 1, hair); for (const x of [1, 8]) hv.box(x, 16, 0, 1, 2, 3, hair); break;
    case 'mohawk': hv.box(4, 17, -1, 2, 3, 7, hair); hv.box(4, 13, -1, 2, 4, 1, hair); break;
    case 'afro':
      for (let x = 0; x <= 9; x++) for (let y = 13; y <= 20; y++) for (let z = -2; z <= 7; z++) {
        const inside = x >= 2 && x <= 7 && y <= 16 && z >= 0 && z <= 5;
        const face = z >= 6 && y < 16;
        const edges = (x === 0 || x === 9 ? 1 : 0) + (y === 13 || y === 20 ? 1 : 0) + (z === -2 || z === 7 ? 1 : 0);
        if (!inside && !face && edges < 2) hv.set(x, y, z, hair);
      }
      break;
    default:
      cap();
      if (style === 'bob') { hv.box(2, 11, -1, 6, 2, 1, hair); for (const x of [1, 8]) hv.box(x, 11, 0, 1, 7, 5, hair); }
      if (style === 'long') { hv.box(2, 6, -1, 6, 7, 1, hair); for (const x of [1, 8]) hv.box(x, 11, 0, 1, 3, 3, hair); }
      if (style === 'wavy') {
        hv.box(2, 5, -1, 6, 8, 1, hair); hv.box(1, 6, -1, 1, 5, 1, hair); hv.box(8, 6, -1, 1, 5, 1, hair);
        for (const x of [1, 8]) { hv.box(x, 11, 0, 1, 6, 5, hair); hv.box(x, 8, 4, 1, 3, 1, hair); }
      }
      if (style === 'curly') {
        for (const x of [1, 8]) hv.box(x, 13, 0, 1, 5, 6, hair);
        for (let x = 2; x <= 7; x++) for (let z = 0; z <= 5; z++) if ((x + z) % 2 === 0) hv.set(x, 18, z, hair);
        hv.box(2, 15, 6, 6, 1, 1, hair);
      }
      if (style === 'spiky') {
        for (let x = 2; x <= 7; x++) for (let z = 0; z <= 5; z++) { if ((x + z) % 2 === 0) hv.set(x, 18, z, hair); if ((x * 3 + z) % 5 === 0) hv.box(x, 18, z, 1, 2, 1, hair); }
        hv.set(3, 17, 6, hair).set(6, 17, 6, hair);
      }
      if (style === 'topknot') { hv.box(4, 18, 2, 2, 2, 2, hair); hv.box(2, 19, 2, 6, 1, 1, '#2fa36b'); hv.set(2, 19, 2, GOLD).set(7, 19, 2, GOLD); }
      if (style === 'bun') hv.box(4, 18, 2, 2, 2, 2, hair);
      if (style === 'tail') { hv.box(4, 15, -2, 2, 2, 1, hair); hv.box(4, 9, -2, 2, 6, 1, hair); }
      if (style === 'puffs') for (const x of [1, 6]) hv.box(x, 17, 1, 3, 3, 3, hair);
      if (style === 'pigtails') for (const x of [0, 9]) { hv.box(x, 12, 2, 1, 4, 2, hair); hv.set(x, 16, 2, tie).set(x, 16, 3, tie); }
      if (style === 'braids') for (const x of [1, 8]) { hv.box(x, 8, 4, 1, 6, 1, hair); hv.set(x, 7, 4, tie); }
  }
  // a hat that covers the head hides the hair on top, so nothing pokes through it
  const covers = ['straw', 'bandana', 'turban', 'pith', 'nemes', 'helm', 'chullo', 'bamboo', 'viking', 'jturban', 'roman', 'feathers'].includes(look.hat);
  for (const [x, y, z, c] of hv.m.values()) {
    if (covers && (y >= 17 || (y === 16 && z === 6))) continue;
    v.set(x, y, z, c);
  }

  // facial hair, in the hair colour
  switch (look.face) {
    case 'mustache': v.box(3, 12, 6, 4, 1, 1, hair); break;
    case 'goatee': v.box(4, 11, 6, 2, 1, 1, hair); v.set(3, 12, 6, hair).set(6, 12, 6, hair); break;
    case 'sideburns': for (const x of [1, 8]) v.box(x, 11, 3, 1, 4, 3, hair); break;
    case 'beard': case 'longbeard': case 'braidbeard':
      v.box(2, 11, 6, 6, 1, 1, hair); v.box(2, 12, 6, 2, 1, 1, hair); v.box(6, 12, 6, 2, 1, 1, hair);
      for (const x of [1, 8]) v.box(x, 11, 2, 1, 3, 5, hair);
      if (look.face === 'longbeard') { v.box(3, 9, 5, 4, 2, 2, hair); v.box(4, 7, 5, 2, 2, 1, hair); }
      if (look.face === 'braidbeard') {
        v.box(3, 10, 5, 4, 1, 2, hair);
        for (const x of [3, 6]) { v.box(x, 8, 5, 1, 2, 1, (i, y) => (y % 2 ? hair : tint(hair, 0.75))); v.set(x, 7, 5, GOLD); }
      }
      break;
    case 'pharaoh': v.box(4, 11, 6, 2, 1, 1, GOLD); v.box(4, 7, 5, 2, 4, 1, (x, y) => (y % 2 ? '#2456a6' : GOLD)); break;
  }

  // hats
  const perimeter = (x, z) => x === 1 || x === 8 || z === -1 || z === 6;
  switch (look.hat) {
    case 'band': ring(v, 15, RED); break;
    case 'straw': {
      const c = '#d9bd6a';
      v.box(0, 17, -2, 10, 1, 10, c); v.box(2, 18, 0, 6, 1, 6, tint(c, 0.75)); v.box(3, 19, 1, 4, 1, 4, c);
      break;
    }
    case 'bandana':
      v.box(2, 17, 0, 6, 1, 6, RED); ring(v, 16, RED); v.box(4, 15, -2, 2, 2, 1, RED);
      break;
    case 'turban':
      v.box(1, 16, -1, 8, 3, 8, (x, y) => (y === 17 ? '#f4ecd8' : CREAM)); v.box(2, 19, 0, 6, 1, 6, CREAM);
      v.set(4, 17, 6, '#1f9c8f').set(5, 17, 6, '#1f9c8f');
      break;
    case 'pith': {
      const c = '#cdbb86';
      v.box(0, 17, -2, 10, 1, 10, c);
      v.box(2, 18, 0, 6, 1, 6, '#7a5a34'); v.box(2, 19, 0, 6, 1, 6, c); v.box(3, 20, 1, 4, 1, 4, c);
      break;
    }
    case 'laurel':
      ring(v, 16, '#3f8f3a', (x, z) => z === 6 && (x === 4 || x === 5));
      for (const x of [1, 8]) for (const z of [0, 2, 4]) v.set(x, 17, z, '#56a84a');
      break;
    case 'nemes': {
      const stripe = (y) => (y % 2 ? '#2456a6' : GOLD);
      v.box(1, 17, -1, 8, 1, 8, GOLD);
      for (let y = 11; y <= 16; y++) { ring(v, y, stripe(y), (x, z) => z === 6); }
      for (const x of [1, 8]) v.box(x, 8, 3, 1, 3, 3, (i, y) => stripe(y));
      ring(v, 16, GOLD, (x, z) => z !== 6);
      v.set(4, 17, 6, '#2456a6').set(5, 17, 6, '#2456a6');
      break;
    }
    case 'helm': {
      const c = '#b9853a';
      v.box(1, 17, -1, 8, 1, 8, c);
      for (let y = 13; y <= 16; y++) ring(v, y, c, (x, z) => z === 6 && y < 16 && x > 2 && x < 7);
      v.box(4, 18, -1, 2, 2, 7, RED); v.box(4, 20, 0, 2, 1, 4, RED);
      break;
    }
    case 'chullo': {
      // Andean knitted cap with ear flaps and tassels
      const teal = '#1f9c8f';
      v.box(2, 17, 0, 6, 1, 6, RED); v.box(3, 18, 1, 4, 1, 4, teal); v.box(4, 19, 2, 2, 1, 2, RED); v.set(4, 20, 2, CREAM);
      ring(v, 16, (x, z) => ((x + z) % 2 ? CREAM : teal)); ring(v, 15, RED, (x, z) => z === 6);
      for (const x of [1, 8]) { v.box(x, 12, 2, 1, 3, 3, (i, y) => (y === 13 ? GOLD : RED)); v.set(x, 11, 3, CREAM).set(x, 10, 3, teal); }
      break;
    }
    case 'bamboo': {
      // a wide cone of woven bamboo
      const c = '#d2b266', d = '#b8974c';
      v.box(-1, 17, -3, 12, 1, 12, (x, y, z) => ((x + z) % 3 ? c : d));
      v.box(1, 18, -1, 8, 1, 8, d); v.box(3, 19, 1, 4, 1, 4, c); v.box(4, 20, 2, 2, 1, 2, d);
      break;
    }
    case 'viking': {
      // a rounded iron cap with a nose guard; real Viking helmets had no horns
      const c = '#9a9da4', d = '#6f7279';
      v.box(1, 17, -1, 8, 1, 8, c); v.box(2, 18, 0, 6, 1, 6, c); v.box(3, 19, 1, 4, 1, 4, c);
      v.box(4, 17, -1, 2, 1, 8, d); v.box(4, 18, 0, 2, 1, 6, d); v.box(4, 19, 1, 2, 1, 4, d);
      ring(v, 16, (x, z) => ((x + z) % 3 === 0 ? '#c9a24a' : d)); ring(v, 15, c, (x, z) => z === 6);
      v.box(4, 13, 6, 2, 3, 1, d);
      break;
    }
    case 'jturban': {
      // a rich turban with a jewel and a plume
      const c = '#d9591f';
      v.box(1, 16, -1, 8, 3, 8, (x, y, z) => ((x + y + z) % 4 === 0 ? GOLD : c)); v.box(2, 19, 0, 6, 1, 6, tint(c, 0.88));
      v.box(4, 16, 7, 2, 3, 1, GOLD); v.box(4, 17, 7, 2, 1, 1, '#1fb8a8');
      v.box(4, 19, 6, 2, 2, 1, '#ffffff'); v.set(5, 21, 6, '#ffffff');
      break;
    }
    case 'roman': {
      // a legionary's steel helmet: cheek guards, a neck guard and a crest from side to side
      const c = '#b4b8bf', d = '#8f949c';
      v.box(1, 17, -1, 8, 1, 8, c); v.box(2, 18, 0, 6, 1, 6, c);
      ring(v, 16, c); ring(v, 15, c, (x, z) => z === 6); ring(v, 14, c, (x, z) => z > 1); ring(v, 13, c, (x, z) => z > -1);
      v.box(1, 16, 7, 8, 1, 1, GOLD);
      v.box(1, 12, -2, 8, 1, 1, d);
      for (const x of [1, 8]) v.box(x, 11, 3, 1, 4, 3, d);
      v.set(2, 12, 6, d).set(2, 11, 6, d).set(7, 12, 6, d).set(7, 11, 6, d);
      v.box(1, 19, 2, 8, 1, 2, RED); v.box(2, 20, 2, 6, 1, 2, RED); v.box(1, 18, 2, 1, 1, 2, RED); v.box(8, 18, 2, 1, 1, 2, RED);
      break;
    }
    case 'feathers': {
      // a jade band with a tall fan of bright feathers
      const jade = '#2fa36b';
      v.box(2, 17, 0, 6, 1, 6, GOLD);
      ring(v, 16, (x, z) => ((x + z) % 2 ? jade : GOLD)); ring(v, 15, GOLD, (x, z) => z === 6);
      v.box(4, 17, 6, 2, 1, 1, RED);
      for (let x = 0; x <= 9; x++) {
        const tall = 6 - Math.round(Math.abs(x - 4.5));
        v.box(x, 17, 1, 1, tall, 1, (i, y) => (y === 16 + tall ? RED : x % 2 ? '#1f9c8f' : '#2f8f3a'));
        if (tall > 2) v.box(x, 17, 0, 1, tall - 2, 1, x % 2 ? '#2456a6' : '#ffd23f');
      }
      break;
    }
    case 'crown':
      ring(v, 17, GOLD);
      for (let x = 1; x <= 8; x++) for (let z = -1; z <= 6; z++) if (perimeter(x, z) && (x + z) % 2 === 0) v.set(x, 18, z, GOLD);
      v.set(4, 17, 6, RED).set(5, 17, 6, RED).set(1, 17, 2, '#2456a6').set(8, 17, 3, '#2456a6');
      break;
  }

  // held in the hand on the viewer's right
  switch (look.hold) {
    case 'torch': v.box(9, 5, 4, 1, 5, 1, WOOD); v.set(9, 10, 4, '#f08a24').set(9, 11, 4, '#ffd23f'); break;
    case 'hammer': v.box(9, 5, 4, 1, 6, 1, WOOD); v.box(8, 10, 4, 3, 2, 1, '#8d8d93'); break;
    case 'pouch': v.box(8, 3, 4, 2, 2, 2, '#8a5a34'); v.set(8, 5, 4, GOLD).set(9, 5, 5, GOLD); break;
    case 'map': v.box(8, 6, 4, 3, 3, 1, CREAM); v.set(9, 7, 4, RED); break;
    case 'scroll': v.box(9, 5, 4, 1, 6, 1, CREAM); v.set(9, 5, 4, '#9a5a3a').set(9, 10, 4, '#9a5a3a'); break;
    case 'staff': v.box(10, 0, 3, 1, 18, 1, WOOD); v.set(10, 18, 3, GOLD).set(10, 19, 3, PURPLE); break;
    case 'book': v.box(8, 6, 4, 3, 4, 1, '#8a2a2a'); v.set(9, 8, 4, GOLD); break;
    case 'maize':
      v.box(9, 6, 4, 1, 5, 1, (x, y) => (y % 2 ? '#f2c53d' : '#ffe07a')); v.set(9, 5, 4, '#4f9a54');
      v.box(8, 6, 4, 1, 3, 1, '#4f9a54'); v.box(10, 6, 4, 1, 2, 1, '#6bb35a');
      break;
    case 'fan': {
      // a folding silk fan
      const silk = (x) => (x % 2 ? '#d94a5a' : '#f3b8b0');
      v.set(9, 5, 4, WOOD).set(9, 6, 4, WOOD);
      v.box(8, 7, 4, 3, 1, 1, silk); v.box(7, 8, 4, 5, 2, 1, silk); v.box(8, 10, 4, 3, 1, 1, GOLD);
      v.set(7, 9, 4, GOLD).set(11, 9, 4, GOLD);
      break;
    }
    case 'lamp':
      // a clay oil lamp with one small flame
      v.box(8, 6, 4, 3, 1, 2, '#b5562e'); v.box(8, 5, 4, 2, 1, 2, '#96431f'); v.set(7, 6, 4, '#96431f');
      v.set(10, 7, 5, '#f08a24').set(10, 8, 5, '#ffd23f');
      break;
    case 'horn': {
      const c = '#e9dcb8';
      v.set(8, 5, 4, '#5a3a20').set(8, 6, 4, c).set(9, 6, 4, c);
      v.box(9, 7, 4, 2, 2, 1, c); v.box(9, 9, 4, 2, 1, 1, GOLD); v.set(9, 7, 4, GOLD);
      break;
    }
    case 'lyre':
      v.box(8, 5, 4, 3, 2, 1, '#8a5a34'); v.set(9, 6, 4, '#6b4a2b');
      for (const x of [7, 11]) v.box(x, 6, 4, 1, 5, 1, GOLD);
      v.box(7, 10, 4, 5, 1, 1, GOLD);
      for (const x of [8, 10]) v.box(x, 7, 4, 1, 3, 1, CREAM);
      break;
    case 'shield':
      // a round shield of painted planks with an iron boss
      for (let x = 6; x <= 11; x++) for (let y = 4; y <= 9; y++) {
        const dx = Math.abs(x - 8.5), dy = Math.abs(y - 6.5);
        if (dx + dy > 4) continue;
        v.set(x, y, 4, dx + dy > 2.6 || dx > 2 || dy > 2 ? '#8a2a2a' : x % 2 ? '#c9925a' : '#a8743f');
      }
      v.box(8, 6, 5, 2, 2, 1, '#9a9da4');
      break;
    case 'lantern':
      // a red paper lantern hanging from the hand
      v.set(9, 5, 4, GOLD); v.box(8, 4, 4, 3, 1, 2, GOLD);
      v.box(8, 1, 4, 3, 3, 2, (x, y) => (x === 9 ? '#ff7a4a' : RED)); v.set(9, 2, 5, '#ffe07a');
      v.set(9, 0, 4, GOLD);
      break;
    case 'pfan': {
      // a fan of peacock feathers
      const g = '#1f9c6b';
      v.box(9, 5, 4, 1, 2, 1, GOLD);
      v.box(8, 7, 4, 3, 1, 1, g); v.box(7, 8, 4, 5, 3, 1, (x) => (x % 2 ? g : '#2f8f3a')); v.box(8, 11, 4, 3, 1, 1, g);
      for (const [x, y] of [[7, 10], [9, 11], [11, 10]]) v.set(x, y, 4, '#2456a6');
      for (const [x, y] of [[7, 9], [9, 10], [11, 9]]) v.set(x, y, 4, GOLD);
      break;
    }
    case 'scepter': v.box(9, 5, 4, 1, 8, 1, GOLD); v.set(8, 12, 4, GOLD).set(10, 12, 4, GOLD).set(9, 13, 4, RED); break;
  }

  // swag: jewellery and other finishing touches
  const sw = look.swag, all = sw === 'bling';
  if (sw === 'chain' || all) { v.box(3, 10, 4, 4, 1, 1, GOLD); v.box(4, 9, 4, 2, 1, 1, GOLD); if (all) v.set(4, 8, 4, GOLD).set(5, 8, 4, '#1f9c8f'); }
  if (sw === 'cuffs' || all) for (const x of [0, 8]) v.box(x, 6, 1, 2, 2, 3, GOLD);
  if (sw === 'shades' || all) { v.box(2, 13, 6, 6, 1, 1, '#17131a'); v.set(3, 14, 6, '#17131a').set(6, 14, 6, '#17131a'); for (const x of [1, 8]) v.box(x, 13, 3, 1, 1, 3, '#17131a'); }
  if (sw === 'earrings' || all) for (const x of [1, 8]) v.box(x, 11, 3, 1, 2, 1, GOLD);
  if (sw === 'ankh') { v.set(3, 10, 4, WOOD).set(6, 10, 4, WOOD); v.box(4, 9, 4, 2, 1, 1, GOLD); v.box(3, 8, 4, 4, 1, 1, GOLD); v.box(4, 6, 4, 2, 2, 1, GOLD); }
  if (sw === 'sandals' || all) for (const x of [2, 6]) { v.box(x, 0, 1, 2, 1, 4, GOLD); v.set(x, 1, 3, GOLD).set(x + 1, 1, 3, GOLD); }
  if (sw === 'sash') for (let i = 0; i < 6; i++) { v.set(2 + i, 10 - i, 4, RED); if (i < 5) v.set(3 + i, 10 - i, 4, GOLD); }
  if (sw === 'collar' || all) { v.box(2, 10, 4, 6, 1, 1, GOLD); v.box(2, 9, 4, 6, 1, 1, (x) => (x % 2 ? '#1f9c8f' : RED)); v.box(3, 8, 4, 4, 1, 1, GOLD); for (const x of [0, 8]) v.box(x, 10, 1, 2, 1, 3, GOLD); }

  if (sw === 'garland') {
    const petals = ['#f08a24', '#ffd23f', '#e0568a', '#fff3d6'];
    [[2, 10], [2, 9], [3, 8], [4, 7], [5, 7], [6, 8], [7, 9], [7, 10]].forEach(([x, y], i) => v.set(x, y, 4, petals[i % 4]));
  }
  if (sw === 'torc') { // a twisted neck ring, open at the front
    const twist = (x) => (x % 2 ? GOLD : '#b9853a');
    v.box(2, 10, 4, 6, 1, 1, twist); v.set(2, 9, 4, '#b9853a').set(7, 9, 4, '#b9853a');
    v.box(3, 9, 4, 1, 1, 2, '#f4d67a'); v.box(6, 9, 4, 1, 1, 2, '#f4d67a');
  }
  if (sw === 'silk') { // a silk sash tied at the waist
    const c = '#b0243a';
    v.box(2, 5, 4, 6, 2, 1, (x, y) => (y === 6 ? tint(c, 1.2) : c)); v.box(2, 5, 0, 6, 2, 1, c);
    v.box(3, 5, 5, 1, 2, 1, tint(c, 1.35)); v.box(3, 3, 4, 1, 2, 1, c); v.box(4, 4, 4, 1, 1, 1, c);
    v.set(3, 2, 4, GOLD).set(4, 3, 4, GOLD);
  }
  if (sw === 'jade') {
    const bead = (x) => (x % 2 ? '#2fa36b' : '#8fdcb0');
    v.box(2, 10, 4, 6, 1, 1, bead); v.set(3, 9, 4, '#8fdcb0').set(6, 9, 4, '#8fdcb0');
    v.box(4, 8, 4, 2, 2, 1, '#1f8a5a'); v.set(4, 7, 4, GOLD).set(5, 7, 4, GOLD);
  }

  // aura: sparks floating around the character (the glow itself is added to the picture)
  const aura = PARTS.aura.find((p) => p.id === look.aura);
  if (aura && aura.glow) {
    const cols = aura.id === 'rainbow' ? ['#ff5a5a', '#ffb13d', '#ffe94d', '#5fd68a', '#5ab4ff', '#b48cff'] : [aura.glow, tint(aura.glow, 1.25), '#ffffff'];
    [[-2, 3, 4], [11, 5, 5], [-1, 10, -1], [11, 13, 4], [-2, 16, 3], [10, 20, 0], [1, 22, 4], [7, 23, 1], [-3, 7, 1], [5, 24, 3], [-1, 20, 5], [12, 17, 0]]
      .forEach(([x, y, z], i) => v.set(x, y, z, cols[i % cols.length]));
  }

  // pets
  switch (look.pet) {
    case 'cat': {
      const c = '#c9a46a';
      v.box(12, 1, 0, 2, 2, 4, c); for (const z of [0, 3]) v.box(12, 0, z, 2, 1, 1, tint(c, 0.8));
      v.box(12, 3, 3, 2, 2, 2, c); v.set(12, 5, 4, c).set(13, 5, 4, c); v.set(12, 4, 4, '#2e7d4f').set(13, 4, 4, '#2e7d4f');
      v.set(12, 3, -1, c).set(12, 4, -1, c);
      break;
    }
    case 'falcon': {
      v.box(12, 0, 2, 1, 6, 1, WOOD); v.box(11, 5, 2, 3, 1, 1, WOOD);
      v.box(12, 6, 1, 2, 3, 2, '#6b4a2b'); v.box(12, 6, 2, 2, 2, 1, CREAM); v.box(12, 9, 1, 2, 2, 2, '#efe6d0');
      v.set(12, 9, 3, '#e0a526'); v.set(13, 10, 2, EYE);
      break;
    }
    case 'owl': {
      // an owl on a short stone column
      const stone = '#e6dcc0', c = '#8a6a44', pale = '#d9c296';
      v.box(11, 0, 1, 4, 1, 4, stone); v.box(12, 1, 2, 2, 3, 2, (x, y, z) => ((x + z) % 2 ? stone : tint(stone, 0.88))); v.box(11, 4, 1, 4, 1, 4, stone);
      v.box(11, 5, 1, 4, 6, 3, c);
      v.box(12, 5, 3, 2, 3, 1, (x, y) => ((x + y) % 2 ? pale : CREAM));
      v.box(11, 8, 3, 4, 3, 1, pale);
      v.box(11, 10, 3, 4, 1, 1, c); v.set(11, 9, 3, EYE).set(14, 9, 3, EYE);
      v.box(12, 8, 3, 2, 1, 1, '#e0a526');
      v.set(11, 11, 2, c).set(14, 11, 2, c);
      for (const x of [11, 14]) v.box(x, 5, 1, 1, 3, 2, tint(c, 0.8));
      break;
    }
    case 'wolf': {
      const c = '#8d9199', pale = '#d6d8dc';
      for (const x of [12, 14]) for (const z of [0, 4]) v.box(x, 0, z, 1, 2, 1, tint(c, 0.85));
      v.box(12, 2, 0, 3, 2, 5, c); v.box(13, 2, 4, 1, 1, 1, pale);
      v.box(12, 3, 4, 3, 3, 3, c); v.box(13, 3, 7, 1, 1, 1, pale);
      v.set(12, 4, 6, EYE).set(14, 4, 6, EYE);
      v.set(12, 6, 5, tint(c, 0.8)).set(14, 6, 5, tint(c, 0.8));
      v.set(13, 3, -1, c).set(13, 4, -1, c).set(13, 5, -1, pale);
      break;
    }
    case 'llama': {
      const c = '#efe3c2', d = '#d9c79a';
      for (const x of [12, 14]) for (const z of [0, 4]) v.box(x, 0, z, 1, 3, 1, d);
      v.box(12, 3, 0, 3, 3, 5, c);
      v.box(12, 6, 1, 3, 1, 2, RED);
      for (const x of [12, 14]) v.box(x, 4, 1, 1, 2, 2, (i, y, z) => (y === 5 ? (z % 2 ? GOLD : '#1f9c8f') : RED));
      v.box(13, 6, 3, 1, 3, 2, c); v.box(12, 9, 3, 3, 2, 3, c); v.set(13, 9, 6, d);
      v.set(12, 10, 5, EYE).set(14, 10, 5, EYE);
      v.set(12, 11, 3, c).set(14, 11, 3, c);
      v.set(13, 5, -1, d);
      break;
    }
    case 'panda': {
      const w = '#f4f1ea', k = '#26232a';
      v.box(12, 0, 1, 5, 4, 3, w);
      for (const x of [12, 16]) { v.box(x, 1, 1, 1, 3, 3, k); v.box(x, 2, 4, 1, 1, 1, k); }
      v.box(12, 0, 4, 2, 1, 1, k); v.box(15, 0, 4, 2, 1, 1, k);
      v.box(12, 4, 1, 5, 3, 4, w);
      v.set(13, 5, 4, k).set(15, 5, 4, k).set(14, 4, 4, k);
      v.set(12, 7, 2, k).set(16, 7, 2, k);
      v.box(14, 1, 4, 1, 3, 1, (x, y) => (y === 2 ? '#3f8f3a' : '#56a84a')); v.set(15, 3, 4, '#56a84a');
      break;
    }
    case 'dragon': {
      // a small, friendly dragon with a golden mane
      const c = '#d2402f', belly = '#ffd98a';
      for (const x of [12, 14]) for (const z of [0, 4]) v.box(x, 0, z, 1, 1, 1, GOLD);
      v.box(12, 1, 0, 3, 2, 5, (x, y, z) => (y === 1 && x === 13 ? belly : c));
      for (const z of [0, 2]) v.set(13, 3, z, GOLD);
      v.box(12, 3, 3, 3, 2, 2, c); v.set(13, 3, 4, belly).set(13, 4, 4, belly);
      v.box(12, 5, 3, 3, 2, 3, c); v.box(12, 5, 6, 3, 1, 1, c);
      v.set(12, 6, 5, '#ffffff').set(14, 6, 5, '#ffffff');
      v.set(12, 7, 3, GOLD).set(14, 7, 3, GOLD).set(11, 5, 6, GOLD).set(15, 5, 6, GOLD);
      v.set(13, 7, 3, GOLD).set(13, 7, 4, GOLD);
      v.set(13, 2, -1, c).set(13, 3, -2, c).set(13, 4, -2, c).set(13, 5, -2, GOLD);
      break;
    }
    case 'croc': {
      const c = '#4f8f3a';
      v.box(11, 0, 2, 1, 1, 2, c); v.box(12, 0, 1, 4, 2, 3, c); v.box(16, 0, 1, 3, 1, 3, c);
      v.set(16, 1, 1, '#ffd23f').set(16, 1, 3, '#ffd23f'); v.set(13, 2, 2, tint(c, 0.8)).set(15, 2, 2, tint(c, 0.8));
      break;
    }
  }
  return v;
}

/** The colour of a look's aura glow, or '' for none. */
export function glowOf(look) {
  const a = PARTS.aura.find((p) => p.id === (look && look.aura));
  return (a && a.glow) || '';
}

/** A character as a picture. Returns { canvas, feet: [px, py] } where feet is the spot it stands on. */
export function characterSprite(look, opts = {}) {
  const r = render(buildCharacter(look), Object.assign({ scale: 5, yaw: -22, pitch: 24, grain: 0.05 }, opts));
  const feet = r.at(5, 0, 2.5), glow = glowOf(look);
  if (!glow) return { canvas: r.canvas, feet };
  // the aura's glow: the picture drawn again with a coloured halo behind it
  const pad = Math.ceil(r.scale * 3);
  const c = document.createElement('canvas');
  c.width = r.canvas.width + pad * 2; c.height = r.canvas.height + pad * 2;
  const g = c.getContext('2d');
  g.shadowColor = glow; g.shadowBlur = pad * 0.8;
  g.drawImage(r.canvas, pad, pad); g.drawImage(r.canvas, pad, pad);
  g.shadowBlur = 0; g.drawImage(r.canvas, pad, pad);
  return { canvas: c, feet: [feet[0] + pad, feet[1] + pad] };
}

/** The crocodile from the poster. `open` lifts its jaw. Runs along x, nose to the right. */
export function buildCroc(open) {
  const v = new Vox();
  const G = '#57963c', D = '#3f7430', B = '#d8cf8c';
  for (let x = 0; x < 9; x++) { const big = x > 3; v.box(x, 1, big ? 1 : 2, 1, big ? 2 : 1, big ? 4 : 2, G); if (x % 2) v.set(x, big ? 3 : 2, 2, D); }
  v.box(9, 1, 0, 12, 4, 6, (x, y, z) => (y === 1 ? B : G));
  for (let x = 9; x < 21; x += 2) v.box(x, 5, 2, 1, 1, 2, D);
  for (const x of [10, 17]) for (const z of [-1, 5]) v.box(x, 0, z, 2, 2, 2, D);
  v.box(21, 1, 1, 9, 1, 4, G); // lower jaw
  for (let x = 22; x < 30; x += 2) { v.set(x, 2, 1, '#ffffff'); v.set(x, 2, 4, '#ffffff'); }
  if (open) v.box(21, 2, 2, 8, 1, 2, '#d9707a');
  for (let i = 0; i < 9; i++) {
    const lift = open ? 2 + Math.round(i * 0.55) : 2;
    v.box(21 + i, lift, 1, 1, i < 3 ? 3 : 2, 4, G);
    if (i > 1 && i % 2 === 0) { v.set(21 + i, lift - (open ? 1 : 0), 1, open ? '#ffffff' : G); v.set(21 + i, lift - (open ? 1 : 0), 4, open ? '#ffffff' : G); }
  }
  v.box(20, 5, 1, 2, 1, 1, '#ffd23f').box(20, 5, 4, 2, 1, 1, '#ffd23f'); v.set(21, 5, 4, EYE);
  return v;
}

/** The crown on its cushion, the prize at the top of the ladder. */
export function buildCrown() {
  const v = new Vox();
  v.box(-1, 0, -1, 10, 2, 8, (x, y) => (y === 0 ? '#8f2222' : RED));
  for (const [x, z] of [[-1, -1], [8, -1], [-1, 6], [8, 6]]) v.set(x, 0, z, GOLD);
  for (let x = 0; x < 8; x++) for (let z = 0; z < 6; z++) {
    if (x > 0 && x < 7 && z > 0 && z < 5) { v.set(x, 2, z, '#7a1d1d'); continue; }
    v.box(x, 2, z, 1, 3, 1, GOLD);
    if ((x + z) % 2 === 0) v.box(x, 5, z, 1, 2, 1, GOLD);
  }
  v.set(2, 3, 5, RED).set(5, 3, 5, '#2456a6').set(3, 3, 5, GOLD).set(4, 4, 5, '#1f9c8f');
  v.box(3, 3, 2, 2, 3, 2, '#7a1d1d'); v.box(3, 6, 2, 2, 1, 2, GOLD);
  return v;
}

export function buildPalm(lean = 1) {
  const v = new Vox();
  for (let y = 0; y < 12; y++) v.box(Math.round((y / 5) * lean), y, 0, 2, 1, 2, y % 3 ? '#8a6238' : '#6f4c28');
  const tx = Math.round((11 / 5) * lean), G = '#3f9a4a';
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]) {
    for (let i = 1; i <= 5; i++) v.box(tx + dx * i, 12 - Math.floor((i * i) / 9), dz * i, 2, 1, 2, i % 2 ? G : '#2f7d3a');
  }
  v.box(tx, 12, 0, 2, 1, 2, G);
  return v;
}

export function buildPyramid(n, c = '#e0c07a') {
  const v = new Vox();
  for (let i = 0; i < n; i++) {
    // a square step; only its outer two rows can be seen, so only those are made
    const w = (n - i) * 2;
    for (let x = 0; x < w; x++) for (let z = 0; z < w; z++) if (x < 2 || z < 2 || x >= w - 2 || z >= w - 2) v.set(i + x, i, -i - z, c);
  }
  return v;
}

export function buildCloud(w = 12) {
  const v = new Vox(), c = '#ffffff';
  v.box(0, 0, 0, w, 2, 3, c); v.box(2, 2, 0, Math.round(w * 0.5), 2, 3, c); v.box(Math.round(w * 0.55), 2, 0, Math.round(w * 0.3), 1, 3, c);
  return v;
}
