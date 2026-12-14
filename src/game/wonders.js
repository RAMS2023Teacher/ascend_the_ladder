// Wonders a quest can show: the far landmarks of the lands, each with one true sentence.
import { render } from './voxel.js';
import { buildGiza, buildGreatSphinx } from './lands/egypt.js';
import { arena } from './lands/rome.js';
import { buildWall } from './lands/china.js';
import { buildCastillo, buildAndes } from './lands/maya.js';

// name (as a quest's `pick` spells it): [model, pixels per block, the sentence]
export const WONDERS = {
  'Pyramids of Giza': [() => buildGiza(24), 5, 'The Great Pyramid was built about 4,500 years ago as a tomb for the pharaoh Khufu.'],
  'Great Sphinx': [buildGreatSphinx, 9, 'The Great Sphinx was carved from one giant piece of limestone: a lion’s body with a king’s head.'],
  Colosseum: [arena, 6, 'The Colosseum in Rome opened in the year 80 and held about 50,000 people.'],
  'Great Wall of China': [() => buildWall(64), 4, 'The Great Wall was built over many centuries to guard China’s northern border.'],
  'Machu Picchu': [buildAndes, 4, 'The Inca built Machu Picchu high in the Andes around 1450, fitting its stones without mortar.'],
  'Chichén Itzá': [buildCastillo, 5, 'The Maya pyramid El Castillo has 365 steps in all, one for each day of the year.'],
};

const made = new Map();
/** A picture of a wonder, or null when the name is not one we can draw. */
export function wonderPic(name) {
  const w = WONDERS[name];
  if (!w) return null;
  if (!made.has(name)) made.set(name, render(w[0](), { scale: w[1], yaw: 0, pitch: 22, grain: 0.05 }).canvas.toDataURL());
  const img = new Image();
  img.src = made.get(name); img.alt = name; img.className = 'wonder-pic';
  return img;
}
