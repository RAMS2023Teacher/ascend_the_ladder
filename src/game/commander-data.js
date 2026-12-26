// Everything the Commander's Trial says: the battles, the plans, the questions and the choice at the end.
//
// TEACHER, PLEASE CHECK: these facts were written from general knowledge, not from your textbook.
// Read them through before the class plays, and change or delete anything that does not match your course.
// The little battlefields are for playing on. They are not real maps, and the numbers of squads are made up.
//
// Nobody is hurt on screen: a squad that is out of strength leaves the field.
// Plain data, no browser or Google code, so it can be read anywhere.

/** The three kinds of squad. `beats` is the kind it is strong against. */
export const KINDS = {
  spear: { name: 'Spears', move: 2, range: 1, beats: 'horse' },
  horse: { name: 'Riders', move: 4, range: 1, beats: 'archer' },
  archer: { name: 'Archers', move: 2, range: 2, beats: 'spear' },
};
export const STRENGTH = 6; // what a fresh squad has

/**
 * The battles, in the order they are played. The field is 9 squares wide and 6 deep:
 * . open ground   h hill   ~ water   = bridge   ^ mountain   c your camp
 * `us` and `them` name the two sides; `names` renames a kind of squad for this battle.
 * A squad is [kind, across, down] and may end with its strength. Yours start on the left.
 * `foes` are the enemy squads. `plans` are the ways to line up, `best` marks the one meant to work best, `real` the one from history (Kadesh has none), and `extra` is the squad a right answer brings.
 * `hold` is how many turns to keep the enemy out of the camp; without it, every enemy squad must leave the field.
 * `help` is squads that come on a later turn. `wait` keeps the enemy still until you are this close or strike first.
 * Every question lists the RIGHT ANSWER FIRST; the game shuffles them.
 */
export const BATTLES = [
  {
    id: 'kadesh', name: 'Kadesh', when: 'About 1274 BCE', us: 'Egypt', them: 'The Hittites', look: 'desert',
    say: 'Ramesses II of Egypt marches to Kadesh. Hittite chariots surprise his camp!',
    goal: 'Keep the Hittites out of your camp for 6 turns. Help comes on turn 3.',
    tip: 'Spears are strong against chariots. Stand them between the enemy and your camp.',
    names: { horse: 'Chariots' },
    map: ['...~.....', '...=.....', '.h.~..h..', 'c..~.....', '...=.....', '.h.~.....'],
    hold: 6,
    foes: [['horse', 6, 1, 5], ['archer', 7, 2, 4], ['horse', 6, 4, 5], ['spear', 8, 2, 5], ['archer', 7, 4, 4]],
    help: { turn: 3, squads: [['horse', 0, 0], ['spear', 0, 5]] },
    extra: ['spear', 1, 3],
    plans: [
      { name: 'Guard the bridges', say: 'Block the two places where they can cross.', best: true, squads: [['spear', 2, 1], ['spear', 2, 4], ['archer', 1, 2], ['archer', 1, 4]] },
      { name: 'Circle the camp', say: 'Stay close together around the camp.', squads: [['spear', 1, 3], ['spear', 0, 4], ['archer', 0, 2], ['archer', 1, 2]] },
    ],
    truth: 'Help really did come in time. Neither side clearly won, and years later they made a famous peace treaty.',
    ask: [
      { q: 'Which king led Egypt at Kadesh?', a: ['Ramesses II', 'Tutankhamun', 'Hammurabi', 'Julius Caesar'], why: 'Ramesses II told the story of Kadesh on the walls of his temples.' },
      { q: 'What did Egypt and the Hittites do years after the battle?', a: ['They made a peace treaty', 'They built a wall together', 'They both attacked Rome', 'They stopped using chariots'], why: 'It is one of the oldest peace treaties we still have.' },
      { q: 'Who rode in an Egyptian war chariot?', a: ['A driver and a fighter', 'Ten soldiers', 'Only the king', 'A driver and two oxen'], why: 'One held the reins while the other used a bow. Horses pulled it.' },
    ],
  },
  {
    id: 'marathon', name: 'Marathon', when: '490 BCE', us: 'Athens', them: 'Persia', look: 'coast',
    say: 'A Persian army has landed at Marathon, about 25 miles from Athens.',
    goal: 'Make every Persian squad leave the field.',
    tip: 'Archers are weak up close. Move in fast, and hit one squad from two sides.',
    names: { spear: 'Hoplites' },
    map: ['..h......', '.........', '.........', '.........', '.........', '..h......'],
    foes: [['archer', 6, 2, 2], ['archer', 6, 3, 2], ['spear', 6, 1, 3], ['spear', 6, 4, 3], ['horse', 8, 2, 2]],
    extra: ['spear', 1, 2],
    plans: [
      { name: 'Strong sides', say: 'Few squads in the middle, more on the two sides.', best: true, real: true, squads: [['spear', 3, 0], ['spear', 3, 1], ['spear', 2, 3], ['spear', 3, 4], ['spear', 3, 5]] },
      { name: 'Strong middle', say: 'Everyone together in the centre.', squads: [['spear', 2, 1], ['spear', 2, 2], ['spear', 2, 3], ['spear', 2, 4], ['spear', 1, 3]] },
    ],
    truth: 'Athens made its middle thin and its sides strong. The sides won, then closed in on the Persian middle.',
    ask: [
      { q: 'What were the heavy foot soldiers of Greece called?', a: ['Hoplites', 'Legionaries', 'Pharaohs', 'Samurai'], why: 'They were named after their gear. They carried a big round shield and a long spear.' },
      { q: 'What was a phalanx?', a: ['Rows of soldiers with shields close together', 'A fast ship', 'A stone tower', 'A Persian king'], why: 'Each shield helped protect the next soldier, so the group had to stay together.' },
      { q: 'Which city-state led the Greeks at Marathon?', a: ['Athens', 'Sparta', 'Troy', 'Rome'], why: 'Athens fought with help from the small city of Plataea. The Spartans came too late.' },
    ],
  },
  {
    id: 'maling', name: 'Maling', when: 'About 341 BCE', us: 'Qi', them: 'Wei', look: 'pass',
    say: 'In China, the planner Sun Bin sets a trap for the army of Wei in a narrow pass.',
    goal: 'Make every Wei squad leave the field.',
    tip: 'They have not seen you. Strike from the hills, where you are harder to hurt.',
    names: { archer: 'Crossbows' },
    map: ['^^.hhh.^^', '^..hhh..^', '.........', '.........', '^..hhh..^', '^^.hhh.^^'],
    foes: [['spear', 5, 2, 5], ['spear', 5, 3, 5], ['horse', 6, 2, 3], ['horse', 6, 3, 3], ['spear', 7, 2, 5], ['archer', 7, 3, 3]],
    wait: 1,
    extra: ['spear', 2, 2],
    plans: [
      { name: 'Hide on the hills', say: 'Crossbows wait on both sides of the pass.', best: true, real: true, squads: [['archer', 4, 0], ['archer', 3, 1], ['archer', 4, 5], ['archer', 3, 4], ['spear', 2, 3]] },
      { name: 'Block the road', say: 'Stand across the pass and face them.', squads: [['spear', 1, 2], ['archer', 0, 2], ['archer', 0, 3], ['archer', 1, 1], ['archer', 1, 4]] },
    ],
    truth: 'The story says Sun Bin lit fewer cooking fires each night. Wei thought his army was running away, and rushed into the trap.',
    ask: [
      { q: 'What is this time in China called?', a: ['The Warring States period', 'The Bronze Pharaoh period', 'The Roman Republic', 'The Middle Kingdom of Egypt'], why: 'Several states fought for power until Qin joined them into one empire in 221 BCE.' },
      { q: 'Which old Chinese book is about planning and strategy?', a: ['The Art of War', 'The Odyssey', 'The Book of the Dead', 'The Epic of Gilgamesh'], why: 'It is said to be by Sun Tzu. It teaches that the best win is one without fighting.' },
      { q: 'Why is a narrow pass a good place for a trap?', a: ['A big army cannot spread out there', 'It is always dark there', 'Horses are afraid of rocks', 'No one can hear there'], why: 'In a tight space, only a few soldiers can face you at one time.' },
    ],
  },
  {
    id: 'cannae', name: 'Cannae', when: '216 BCE', us: 'Carthage', them: 'Rome', look: 'plain',
    say: 'Hannibal of Carthage faces a much bigger Roman army at Cannae, in Italy.',
    goal: 'Make every Roman squad leave the field.',
    tip: 'Let them come to you. Each friend beside your target makes the hit stronger.',
    names: { spear: 'Foot soldiers' },
    map: ['.........', '.........', '.h.......', '.h.......', '.........', '~~~~~~~~~'],
    foes: [['spear', 6, 1, 5], ['spear', 6, 2, 5], ['spear', 6, 3, 5], ['spear', 7, 2, 5], ['spear', 7, 3, 5], ['horse', 7, 0, 4], ['horse', 7, 4, 4]],
    extra: ['archer', 0, 3],
    plans: [
      { name: 'The closing ring', say: 'Bend the middle back and keep riders on the sides.', best: true, real: true, squads: [['horse', 4, 0], ['spear', 2, 1], ['spear', 1, 2], ['spear', 1, 3], ['spear', 2, 4], ['horse', 4, 4], ['archer', 0, 2]] },
      { name: 'Straight ahead', say: 'One line, marching at the Romans.', squads: [['spear', 3, 0], ['spear', 3, 1], ['spear', 3, 2], ['spear', 3, 3], ['horse', 1, 1], ['horse', 1, 3], ['archer', 1, 2]] },
    ],
    truth: 'Hannibal’s middle stepped back on purpose, and his army closed around the Romans. But Rome later won the war.',
    ask: [
      { q: 'Where was the city of Carthage?', a: ['North Africa', 'Northern China', 'Britain', 'India'], why: 'Carthage was on the coast of what is now Tunisia, across the sea from Rome.' },
      { q: 'Which animals did Hannibal take over the Alps?', a: ['Elephants', 'Camels', 'Lions', 'Llamas'], why: 'He crossed the snowy mountains with war elephants to reach Italy by land.' },
      { q: 'What were the wars between Rome and Carthage called?', a: ['The Punic Wars', 'The Trojan War', 'The Persian Wars', 'The Peloponnesian War'], why: 'There were three Punic Wars, and Rome won all three.' },
    ],
  },
];

/** Points at the end of a run: a battle won (less for each try it took), a question right the first time, and each squad still standing. */
export const POINTS = { win: 100, retry: 25, right: 25, squad: 5 };
/** The title at the end, by points. The first one whose `min` is reached, from the top. */
export const TITLES = [
  { min: 560, name: 'Master Strategist' },
  { min: 440, name: 'General' },
  { min: 260, name: 'Captain' },
  { min: 0, name: 'Recruit' },
];

/** The last page: a choice with no wrong answer, and then what King Ashoka did. */
export const PEACE = {
  name: 'Ashoka’s choice', when: 'About 261 BCE', place: 'India',
  say: 'King Ashoka won a war against Kalinga. Then he saw how many people had suffered.',
  ask: 'You are the ruler now. What will you do next?',
  pick: ['Rule with peace', 'Conquer more lands', 'Only guard my borders'],
  truth: 'Ashoka was filled with regret. He turned to Buddhism and had messages about kindness carved on rocks and pillars.',
};
