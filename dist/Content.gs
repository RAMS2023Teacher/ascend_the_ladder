// Built from src/shared/content.js by tools/build.mjs. Change that file, not this one.
// What the game is made of: ranks, quests, teams and character parts.
// This one file is used by the browser AND by Apps Script (the build copies it to Content.gs
// with the word "export" removed), so keep it to plain constants and small functions.

// The ladder, bottom to top, from the classroom poster. `min` is the XP needed to stand on that rung.
// The poster's top four ranges were readable (100, 140, 180, 250+); the lower four are a best guess.
// Teachers can change every number in the app (Teacher > Setup), which is stored in the Sheet.
const RANKS = [
  { id: 'gates', name: 'At the Gates', min: 0, say: 'Finish one quest to step onto the ladder.' },
  { id: 'villager', name: 'Villager', min: 1, say: 'You have begun.' },
  { id: 'apprentice', name: 'Apprentice', min: 20, say: 'Learning a trade.' },
  { id: 'merchant', name: 'Merchant', min: 40, say: 'Trading ideas far and wide.' },
  { id: 'explorer', name: 'Explorer', min: 70, say: 'Mapping the unknown.' },
  { id: 'scholar', name: 'Scholar', min: 100, say: 'Keeper of knowledge.' },
  { id: 'advisor', name: 'Royal Advisor', min: 140, say: 'Trusted by kings and queens.' },
  { id: 'historian', name: 'Master Historian', min: 180, say: 'You write the story.' },
  { id: 'legend', name: 'Legend of the Ancient World', min: 250, say: 'Your name will be remembered.' },
];

const TEAMS = ['Team 1', 'Team 2', 'Team 3'];

// Every option from "Options to Ascend the Ladder". `do` is one short sentence (students get
// overwhelmed by text); `list` holds the checklist from the doc; `link` is the doc's own link.
// Finishing a quest earns its XP and puts its `item` in the student's satchel.
const QUESTS = [
  // 5 XP
  { id: 'drawing', xp: 5, name: 'Colorful Drawing', do: 'Create a detailed, colorful drawing about what we are studying.', item: 'Painter’s Palette', icon: '🎨' },
  { id: 'scholastic', xp: 5, name: 'Junior Scholastic', do: 'Take a Junior Scholastic magazine and read a historical article.', item: 'Town Crier’s News', icon: '📰' },
  { id: 'postcard', xp: 5, name: 'Ancient Postcard', do: 'Create a postcard from an ancient city or city-state you are learning about.', item: 'Sealed Letter', icon: '✉️' },
  { id: 'flag', xp: 5, name: 'Flag Designer', do: 'Design a new flag or symbol for a civilization and explain its meaning in a paragraph.', item: 'Battle Standard', icon: '🚩' },
  { id: 'memorymap', xp: 5, name: 'Memory Map', do: 'Draw a map of the area we are studying. Label as much as you can from memory.', item: 'Cartographer’s Map', icon: '🗺️' },
  { id: 'venn', xp: 5, name: 'Venn Diagram', do: 'Create a Venn diagram comparing two civilizations you have learned about.', item: 'Scales of Comparison', icon: '⚖️' },
  { id: 'poem', xp: 5, name: 'Figurative Poem', do: 'Write a poem of at least 10 lines about your favorite social studies topic.', list: ['Use a simile', 'Use a metaphor', 'Use personification'], item: 'Poet’s Quill', icon: '🪶' },
  { id: 'vocab', xp: 5, name: 'Words in My Words', do: 'Choose 5 vocabulary words from the unit and write each definition in your own words.', item: 'Word Tablet', icon: '📖' },
  { id: 'haiku', xp: 5, name: 'History Haiku', do: 'Write a haiku about your favorite topic in social studies.', item: 'Lotus Blossom', icon: '🌸' },
  // 10 XP
  { id: 'news', xp: 10, name: 'Latest Discoveries', do: 'Research the latest social science news in the area we are studying.', list: ['Are there any recent discoveries?', 'Have social scientists learned anything that changed what we thought before?'], item: 'Messenger’s Papyrus', icon: '📜' },
  { id: 'tech', xp: 10, name: 'Tools of the Past-Finders', do: 'Research the latest technology for learning about the past.', list: ['What tools are being used?', 'Is AI playing a role?'], item: 'Looking Glass', icon: '🔭' },
  { id: 'comic', xp: 10, name: 'Comic Strip', do: 'Draw a comic strip about an event you learned about in class.', item: 'Painted Frieze', icon: '🖼️' },
  { id: 'aroundworld', xp: 10, name: 'Around the World', do: 'Choose a country we have studied and discover five things about it.', list: ['Capital city', 'Population', 'Official language(s)', 'One famous landmark', 'One interesting fact'], item: 'Bronze Compass', icon: '🧭' },
  { id: 'origins', xp: 10, name: 'Artifact Origins', do: 'Pick an artifact you learned about and research where it came from.', list: ['Who were the first people to use it?', 'When?'], item: 'Clay Amphora', icon: '🏺' },
  { id: 'dayinlife', xp: 10, name: 'A Day in the Life', do: 'Write a "day in the life" journal entry as a famous historical figure from class.', item: 'Leather Journal', icon: '📔' },
  { id: 'vacation', xp: 10, name: 'Vacation Planner', do: 'Plan a five-day trip to a country we have studied.', list: ['Map', 'Transportation', 'Three places to visit', 'Traditional food', 'Budget', 'Why someone should visit'], item: 'Caravan Camel', icon: '🐫' },
  { id: 'perform', xp: 10, name: 'Poem Performance', do: 'Write a poem of at least 16 lines and perform it for the class.', list: ['Use a simile', 'Use a metaphor', 'Use personification', 'Read or perform it to the class'], item: 'Theater Mask', icon: '🎭' },
  { id: 'border', xp: 10, name: 'Border Builder', do: 'Draw an imaginary country and explain why people settled there.', list: ['Mountains', 'Rivers', 'Capital', 'Neighboring countries', 'Compass rose', 'Scale'], item: 'Mountain Stone', icon: '⛰️' },
  // 20 XP
  { id: 'novel', xp: 20, name: 'Read a Novel', do: 'Read a novel related to what we are studying.', link: 'https://docs.google.com/document/d/1BMt75ZbXBt76bKP-6U_ozMGV_gbRIEHGtl_FBiqLpBg/edit?usp=sharing', linkName: 'Book ideas', item: 'Library Scrolls', icon: '📚' },
  { id: 'marcopolo', xp: 20, name: 'Marco Polo’s Eyes', do: 'Explore the world through Marco Polo’s eyes.', link: 'https://docs.google.com/document/d/16rg-mWjxDpyjct5vNpL-RLae0aFAXrmBXG-h8w73bw8/edit?usp=sharing', linkName: 'Open the activity', item: 'Silk Road Silk', icon: '🧵' },
  { id: 'khaldun', xp: 20, name: 'The First Social Scientist', do: 'Create a slides presentation on the "first social scientist."', link: 'https://www.oerproject.com/OER-Materials/OER-Media/PDFs/BHP/Unit5/Ibn-Khaldun?&lsid=452754d2-4777-4d1c-becb-7eac394b3f19', linkName: 'Read about him', item: 'Scholar’s Lamp', icon: '🪔' },
  { id: 'mysteries', xp: 20, name: 'Unanswered Questions', do: 'Research and try to solve one unanswered question of the Ancient World.', link: 'https://docs.google.com/document/d/1VZP272YUy4EapmIMX3JGEfIulUeCBhnRmHtdmEpORqM/edit?usp=sharing', linkName: 'See the mysteries', item: 'Mystery Key', icon: '🗝️' },
  { id: 'analysis', xp: 20, name: 'Artifact Analysis', do: 'Be an artifact investigator and complete the artifact analysis.', link: 'https://docs.google.com/document/d/1K_JIqAqdDryB7LCBIKvcndE2XEOICWEw08l4or0kJMk/edit?usp=sharing', linkName: 'Open the activity', item: 'Archaeologist’s Lens', icon: '🔍' },
  { id: 'survival', xp: 20, name: 'Survival Challenge', do: 'Help your group of early humans survive in a new land.', link: 'https://docs.google.com/document/d/1LVgyXNGnwWAX36cBn1W3k27_xC02MWEdwVbm_H5Lk9k/edit?usp=sharing', linkName: 'Open the challenge', item: 'First Fire', icon: '🔥' },
  { id: 'autopsy', xp: 20, name: 'Empire Autopsy', do: 'Conduct an empire autopsy: why did it fall?', link: 'https://www.oerproject.com/Big-History-Project/Unit-5', linkName: 'Open the unit', item: 'Fallen Column', icon: '🏛️' },
  { id: 'mrnicky', xp: 20, name: 'Mr. Nicky Wannabe', do: 'Rewrite a popular song so the lyrics are all about the civilization we are studying.', list: ['Pick a popular song', 'Change the lyrics to be about this civilization', 'Performing is not required, but definitely encouraged'], item: 'Golden Lyre', icon: '🎵' },
  { id: 'horses', xp: 20, name: 'Horses in History', do: 'Create a slides presentation on how horses played a role in human history.', link: 'https://www.oerproject.com/OER-Materials/OER-Media/HTML-Articles/BHP/Unit5/Horses-and-Humans?&lsid=6931392f-730f-4849-8685-fd0c692143c9', linkName: 'Read the article', item: 'War Horse', icon: '🐎' },
  // Digital voyages: explore real places and objects in 3D. `kind: 'digital'` gives them their own road on the map.
  // `steps` makes a quest a guided lesson, one step on screen at a time: `say` is the instruction, `go: true` shows the
  // quest's link, `ask` is the label for a short answer the teacher will see, `pick` offers answers to tap.
  { id: 'earth', kind: 'digital', xp: 10, name: 'Fly to a Wonder', do: 'Fly to an ancient wonder in Google Earth and explore it in 3D.', link: 'https://earth.google.com/web/', linkName: 'Open Google Earth', item: 'Explorer’s Globe', icon: '🌍', steps: [
    { say: 'Open Google Earth in a new tab. Keep this tab open too.', go: true },
    { say: 'Search for an ancient wonder. Which one did you fly to?', ask: 'Place', pick: ['Pyramids of Giza', 'Colosseum', 'Great Wall of China', 'Machu Picchu', 'Chichén Itzá', 'Great Sphinx'] },
    { say: 'Press the 3D button and circle around it. What is it built from?', ask: 'Built from' },
    { say: 'Zoom out. Is it near a river, a sea, mountains or desert? Why build it there?', ask: 'Why there' },
  ] },
  { id: 'museum3d', kind: 'digital', xp: 10, name: 'Artifact in 3D', do: 'Pick a museum artifact in 3D, turn it all the way around, and sketch it.', link: 'https://sketchfab.com/britishmuseum', linkName: 'British Museum in 3D', item: 'Crystal Prism', icon: '💎', steps: [
    { say: 'Open the museum’s 3D models in a new tab.', go: true },
    { say: 'Pick one artifact that catches your eye. What is it called?', ask: 'Artifact' },
    { say: 'Drag to turn it all the way around. What is it made of?', ask: 'Made of' },
    { say: 'Look at the back and underneath. What surprised you?', ask: 'Surprise' },
    { say: 'What do you think it was used for?', ask: 'Used for' },
    { say: 'Sketch it on paper from your favourite side.' },
  ] },
  { id: 'walk', kind: 'digital', xp: 10, name: 'Walk Through History', do: 'Take a virtual walk through a historic place or museum.', link: 'https://artsandculture.google.com/', linkName: 'Open Arts & Culture', item: 'Traveler’s Boots', icon: '🥾', steps: [
    { say: 'Open Google Arts & Culture in a new tab.', go: true },
    { say: 'Search for a historic place or a museum and step inside. Where are you?', ask: 'Place' },
    { say: 'Walk around with the arrows. Name three things you can see.', ask: 'I saw' },
    { say: 'What one question would you ask a guide there?', ask: 'My question' },
  ] },
  { id: 'tourguide', kind: 'digital', xp: 20, name: 'Tour Guide', do: 'Make a slides tour of three historic places, with a picture and a fact for each.', link: 'https://earth.google.com/web/', linkName: 'Open Google Earth', item: 'Guide’s Lantern', icon: '🏮', steps: [
    { say: 'Choose three historic places for your tour. Which ones?', ask: 'Places' },
    { say: 'Visit each one in Google Earth and take a screenshot.', go: true },
    { say: 'Put each screenshot on its own slide and add one fact.' },
    { say: 'Which of the three would you most like to visit, and why?', ask: 'My favourite' },
  ] },
  // `play` marks a quest that is a game in the app (src/views/commander.js), so it has no link and no steps
  { id: 'commander', kind: 'digital', play: true, xp: 10, name: 'The Commander’s Trial', do: 'Lead four armies from ancient history. Then decide what a wise ruler does next.', item: 'Commander’s Shield', icon: '🛡️' },
];

// Quests taken off the board for now (Tinkercad was not working in class). They cannot be sent in, but a treasure
// already earned from one stays in the satchel, and moving one back into QUESTS brings it back.
const RETIRED = [
  { id: 'build3d', kind: 'digital', xp: 20, name: 'Build a Monument', do: 'Build a 3D model of an ancient monument in Tinkercad.', link: 'https://www.tinkercad.com/', linkName: 'Open Tinkercad', item: 'Builder’s Blocks', icon: '🧱', steps: [
    { say: 'Choose a monument to build. Which one?', ask: 'Monument', pick: ['Pyramids of Giza', 'Colosseum', 'Great Wall of China', 'Machu Picchu', 'Chichén Itzá', 'Great Sphinx'] },
    { say: 'Look at pictures of it first. What shapes is it made of?', ask: 'Shapes' },
    { say: 'Open Tinkercad and build it from those shapes.', go: true },
    { say: 'What was the hardest part to build?', ask: 'Hardest part' },
  ] },
  { id: 'replica', kind: 'digital', xp: 20, name: 'Artifact Replica', do: 'Design a 3D replica of an ancient artifact, like a vase, a mask or a coin.', link: 'https://www.tinkercad.com/', linkName: 'Open Tinkercad', item: 'Golden Mask', icon: '🗿', steps: [
    { say: 'Pick a real artifact to copy. Which one?', ask: 'Artifact', pick: ['A vase', 'A mask', 'A coin', 'A statue', 'A tool'] },
    { say: 'Find out about the real one. Who made it, and what was it for?', ask: 'About it' },
    { say: 'Open Tinkercad and model your replica.', go: true },
    { say: 'Which detail are you proudest of?', ask: 'Proud of' },
  ] },
];

// Character parts. `rank` is the rung (index into RANKS) a student must reach to wear it.
// Rewards come only from the ladder, never from grades.
// The gear comes from across the ancient world: Egypt, Rome, China, India, the Maya and Inca, and the North.
// Never rename or remove an id: saved looks refer to them.
// `note` is one true thing about the real object, shown when a student picks the part.
const PARTS = {
  skin: [
    { id: 's1', name: 'Tone 1', color: '#f6d7b8' }, { id: 's2', name: 'Tone 2', color: '#e8b98a' },
    { id: 's3', name: 'Tone 3', color: '#cf9765' }, { id: 's4', name: 'Tone 4', color: '#a8703f' },
    { id: 's5', name: 'Tone 5', color: '#7c4d2a' }, { id: 's6', name: 'Tone 6', color: '#54331d' },
  ],
  hair: [
    { id: 'short', name: 'Short' }, { id: 'buzz', name: 'Buzz cut' }, { id: 'spiky', name: 'Spiky' }, { id: 'curly', name: 'Curly' },
    { id: 'afro', name: 'Afro' }, { id: 'puffs', name: 'Puffs' }, { id: 'bob', name: 'Bob' }, { id: 'long', name: 'Long' },
    { id: 'wavy', name: 'Long wavy' }, { id: 'braids', name: 'Braids' }, { id: 'pigtails', name: 'Pigtails' }, { id: 'tail', name: 'Ponytail' },
    { id: 'bun', name: 'Bun' }, { id: 'topknot', name: 'Topknot and pin', note: 'In ancient China, men and women tied their hair in a topknot and held it with a pin.' }, { id: 'mohawk', name: 'Mohawk' }, { id: 'none', name: 'None' },
  ],
  face: [
    { id: 'none', name: 'None' }, { id: 'mustache', name: 'Mustache' }, { id: 'goatee', name: 'Goatee' }, { id: 'sideburns', name: 'Sideburns' },
    { id: 'beard', name: 'Beard' }, { id: 'longbeard', name: 'Long beard' }, { id: 'braidbeard', name: 'Braided beard', note: 'Vikings cared about grooming: combs are some of the most common things found in their graves.' }, { id: 'pharaoh', name: 'Pharaoh\u2019s beard', rank: 6, note: 'Pharaohs strapped on a false beard for ceremonies. Even Queen Hatshepsut was shown wearing one.' },
  ],
  hairColor: [
    { id: 'h1', name: 'Black', color: '#2a2019' }, { id: 'h2', name: 'Brown', color: '#5b3a22' },
    { id: 'h3', name: 'Chestnut', color: '#8a4f2a' }, { id: 'h4', name: 'Blonde', color: '#d9b25c' },
    { id: 'h5', name: 'Red', color: '#b5502a' }, { id: 'h6', name: 'Silver', color: '#b9b6ae' },
  ],
  tunic: [
    { id: 't1', name: 'Linen', color: '#efe6d0', note: 'Egyptians wove linen from the flax plant. It was light and cool in the desert heat.' }, { id: 't2', name: 'Nile blue', color: '#2f7fb8' },
    { id: 't3', name: 'Papyrus green', color: '#4f9a54' }, { id: 't4', name: 'Terracotta', color: '#c8643c' },
    { id: 't5', name: 'Saffron', color: '#e0a526' }, { id: 't6', name: 'Teal', color: '#26908a' },
    { id: 't7', name: 'Rose', color: '#c9567c' }, { id: 't8', name: 'Charcoal', color: '#4a4750' },
    { id: 't9', name: 'Royal purple', color: '#6b3fa0', rank: 6, note: 'Purple dye was made from thousands of sea snails. It cost so much that purple became the colour of rulers.' }, { id: 't10', name: 'Gold cloth', color: '#d4a017', rank: 8 },
  ],
  hat: [
    { id: 'none', name: 'No hat' },
    { id: 'band', name: 'Headband' },
    { id: 'straw', name: 'Straw hat', rank: 1 },
    { id: 'chullo', name: 'Andes knit cap', rank: 1, note: 'The chullo, a knit cap with ear flaps, comes from the Andes, where alpaca wool keeps out the mountain cold.' },
    { id: 'bandana', name: 'Workshop bandana', rank: 2 },
    { id: 'bamboo', name: 'Bamboo hat', rank: 2, note: 'Cone-shaped hats woven from bamboo and straw have shaded farmers in East Asia for many centuries.' },
    { id: 'turban', name: 'Merchant turban', rank: 3, note: 'Traders on desert roads wrapped cloth around their heads to keep off the sun and blowing sand.' },
    { id: 'viking', name: 'Viking helmet', rank: 3, note: 'Real Viking helmets were plain iron caps. The horns were made up by artists about 800 years later.' },
    { id: 'pith', name: 'Explorer helmet', rank: 4, note: 'This helmet is not ancient. Archaeologists wore it in the 1800s while digging up the ancient world.' },
    { id: 'jturban', name: 'Jeweled turban', rank: 4, note: 'Rulers in India pinned jewels to their turbans. A turban jewel was a sign of high rank.' },
    { id: 'laurel', name: 'Laurel wreath', rank: 5, note: 'Greeks crowned winners with wreaths of leaves, and Roman generals wore laurel in their victory parades.' },
    { id: 'roman', name: 'Roman helmet', rank: 5, note: 'A Roman soldier’s helmet had cheek guards and a neck guard. Officers called centurions wore a crest on top.' },
    { id: 'nemes', name: 'Royal headdress', rank: 6, note: 'Only the pharaoh wore the striped nemes headcloth. Tutankhamun’s gold mask shows one.' },
    { id: 'helm', name: 'Plumed helmet', rank: 7, note: 'Greek foot soldiers, called hoplites, wore bronze helmets topped with a crest of horsehair.' },
    { id: 'feathers', name: 'Feather headdress', rank: 7, note: 'Maya and Aztec rulers wore headdresses of long green quetzal feathers.' },
    { id: 'crown', name: 'Legend’s crown', rank: 8 },
  ],
  hold: [
    { id: 'none', name: 'Empty hands' },
    { id: 'maize', name: 'Maize', note: 'Maize (corn) was first farmed in Mexico about 9,000 years ago. It fed the Maya, the Aztec and the Inca.' },
    { id: 'torch', name: 'Torch', rank: 1 },
    { id: 'fan', name: 'Silk fan', rank: 1, note: 'People in China have carried fans of silk and bamboo for more than 2,000 years.' },
    { id: 'hammer', name: 'Hammer', rank: 2 },
    { id: 'lamp', name: 'Oil lamp', rank: 2, note: 'Romans lit their homes with small clay lamps that burned olive oil.' },
    { id: 'pouch', name: 'Coin pouch', rank: 3, note: 'The first coins were made in Lydia, in what is now Turkey, around 600 BCE.' },
    { id: 'horn', name: 'Drinking horn', rank: 3, note: 'Vikings drank from cattle horns. A horn cannot stand up, so it was passed around or emptied.' },
    { id: 'map', name: 'Treasure map', rank: 4 },
    { id: 'lyre', name: 'Lyre', rank: 4, note: 'The lyre was the favourite instrument of ancient Greece. Students learned to play it at school.' },
    { id: 'scroll', name: 'Scroll', rank: 5, note: 'Before books had pages, people wrote on long scrolls of papyrus, a paper made from Nile reeds.' },
    { id: 'shield', name: 'Round shield', rank: 5, note: 'Viking shields were round and made of wooden planks, with an iron dome in the middle to protect the hand.' },
    { id: 'staff', name: 'Advisor’s staff', rank: 6 },
    { id: 'lantern', name: 'Paper lantern', rank: 6, note: 'Paper was invented in China about 2,000 years ago.' },
    { id: 'book', name: 'Book of history', rank: 7 },
    { id: 'pfan', name: 'Peacock fan', rank: 7, note: 'The peacock comes from India, where fans of its feathers were waved for kings.' },
    { id: 'scepter', name: 'Golden scepter', rank: 8 },
  ],
  cape: [
    { id: 'none', name: 'No cape' },
    { id: 'poncho', name: 'Woven poncho', rank: 1, note: 'Andean weavers made cloth from llama and alpaca wool. The Inca valued fine cloth even more than gold.' },
    { id: 'toga', name: 'Toga', rank: 2, note: 'Only Roman citizens could wear the toga, one huge piece of wool draped around the body.' },
    { id: 'cloak', name: 'Travel cloak', rank: 3 },
    { id: 'pack', name: 'Explorer pack', rank: 4 },
    { id: 'fur', name: 'Fur cloak', rank: 5, note: 'In the cold North, Vikings pinned their wool and fur cloaks at the shoulder with a brooch.' },
    { id: 'royal', name: 'Royal cape', rank: 6 },
    { id: 'wings', name: 'Falcon wings', rank: 7, note: 'The falcon stood for Horus, the Egyptian sky god and protector of the pharaoh.' },
    { id: 'legend', name: 'Legend’s cape', rank: 8 },
  ],
  swag: [
    { id: 'none', name: 'None' },
    { id: 'chain', name: 'Gold chain' },
    { id: 'garland', name: 'Flower garland', note: 'In India, garlands of fresh flowers have been given for thousands of years to honour guests and gods.' },
    { id: 'torc', name: 'Neck ring', rank: 1, note: 'A torc is a stiff neck ring of twisted metal. Celts and Vikings wore them to show their wealth.' },
    { id: 'cuffs', name: 'Gold cuffs', rank: 1 },
    { id: 'shades', name: 'Shades', rank: 1 },
    { id: 'earrings', name: 'Earrings', rank: 2 },
    { id: 'ankh', name: 'Ankh amulet', rank: 2, note: 'The ankh was the Egyptian sign for life. Gods are often shown holding one.' },
    { id: 'silk', name: 'Silk sash', rank: 2, note: 'For centuries only China knew how to make silk. It travelled west along the Silk Road.' },
    { id: 'sandals', name: 'Golden sandals', rank: 3, note: 'Tutankhamun was buried with sandals made of gold.' },
    { id: 'jade', name: 'Jade necklace', rank: 3, note: 'In ancient China and among the Maya, jade was treasured more than gold.' },
    { id: 'sash', name: 'Champion sash', rank: 4 },
    { id: 'collar', name: 'Jeweled collar', rank: 5, note: 'Egyptians wore wide collars made of rows of coloured beads.' },
    { id: 'bling', name: 'Full pharaoh bling', rank: 8 },
  ],
  // An aura is a glow with floating sparks. `glow` is its colour.
  aura: [
    { id: 'none', name: 'No aura' },
    { id: 'spark', name: 'Sparkles', glow: '#ffe680' },
    { id: 'oasis', name: 'Oasis breeze', glow: '#5fd68a', rank: 1 },
    { id: 'frost', name: 'Frost', glow: '#8fe0ff', rank: 2 },
    { id: 'flame', name: 'Flame', glow: '#ff7a2c', rank: 3 },
    { id: 'storm', name: 'Storm', glow: '#a98bff', rank: 4 },
    { id: 'rose', name: 'Rose gold', glow: '#ff8fb8', rank: 5 },
    { id: 'shadow', name: 'Shadow', glow: '#4a2f78', rank: 6 },
    { id: 'sun', name: 'Sun god', glow: '#ffc21f', rank: 7 },
    { id: 'rainbow', name: 'Legendary', glow: '#fff2a8', rank: 8 },
  ],
  pet: [
    { id: 'none', name: 'No pet' },
    { id: 'owl', name: 'Owl', rank: 1, note: 'The owl was the bird of Athena, the Greek goddess of wisdom, and was stamped on the coins of Athens.' },
    { id: 'cat', name: 'Temple cat', rank: 2, note: 'Egyptians honoured cats, which kept mice and snakes out of the grain. The goddess Bastet had a cat’s head.' },
    { id: 'wolf', name: 'Wolf pup', rank: 3, note: 'In Roman legend, a mother wolf raised the twins Romulus and Remus, and Romulus founded Rome.' },
    { id: 'falcon', name: 'Falcon', rank: 4, note: 'Falcons were sacred to Horus, the Egyptian sky god, who was shown with a falcon’s head.' },
    { id: 'llama', name: 'Llama', rank: 5, note: 'Llamas carried loads along Inca mountain roads. The Inca had no horses and no carts.' },
    { id: 'panda', name: 'Panda', rank: 6, note: 'Giant pandas live only in the bamboo forests of China.' },
    { id: 'croc', name: 'Baby crocodile', rank: 7, note: 'The Egyptian god Sobek had a crocodile’s head. Some temples kept sacred crocodiles.' },
    { id: 'dragon', name: 'Little dragon', rank: 8, note: 'In China the dragon brings rain and good luck, and it was the sign of the emperor.' },
  ],
};

const DEFAULT_LOOK = { skin: 's3', hair: 'short', face: 'none', hairColor: 'h2', tunic: 't1', hat: 'none', hold: 'none', cape: 'none', swag: 'none', aura: 'none', pet: 'none' };

/** Which rung (index into ranks) this much XP reaches. */
function rankIndex(xp, ranks) {
  const list = ranks || RANKS;
  let at = 0;
  for (let i = 0; i < list.length; i++) if (xp >= list[i].min) at = i;
  return at;
}

/** A look with every part known and allowed at this rung; anything else falls back to the default. */
function cleanLook(look, rung) {
  const out = {};
  for (const slot of Object.keys(PARTS)) {
    const want = look && typeof look[slot] === 'string' ? look[slot] : '';
    const part = PARTS[slot].find((p) => p.id === want);
    out[slot] = part && (part.rank || 0) <= rung ? part.id : DEFAULT_LOOK[slot];
  }
  return out;
}
