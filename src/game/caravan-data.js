// Everything the Caravan game says: the cities of the Silk Road, the goods, the questions and what happens on the road.
//
// TEACHER, PLEASE CHECK: these facts were written from general knowledge, not from your textbook.
// Read them through before the class plays, and change or delete anything that does not match your course.
// The journey also mixes centuries on purpose (Chang'an of the Han and Tang, Baghdad founded in 762,
// Antioch of the Roman Empire) so that one trip can visit the famous places of the whole Silk Road.
//
// Plain data, no browser or Google code, so it can be read anywhere.

/** What a run starts with. One "load" is what one camel carries. */
export const START = { gold: 50, water: 6, slots: 8, waterPrice: 3, waterMax: 12 };

/**
 * The goods. `from` is the short line under the name in the market.
 * `price` has one number per city, in the order of CITIES (east to west).
 */
export const GOODS = [
  { id: 'silk', name: 'Silk', color: '#c23b6e', from: 'made in China', price: [10, 14, 20, 26, 32, 40, 50] },
  { id: 'paper', name: 'Paper', color: '#efe3c2', from: 'made in China', price: [6, 9, 13, 20, 24, 30, 34] },
  { id: 'jade', name: 'Jade', color: '#3f9a6a', from: 'from Khotan, near Kashgar', price: [30, 18, 8, 16, 22, 26, 28] },
  { id: 'horses', name: 'Horses', color: '#8a5a34', from: 'from Ferghana, near Samarkand', price: [40, 28, 16, 8, 16, 26, 30] },
  { id: 'spices', name: 'Spices', color: '#e0803a', from: 'from India', price: [34, 30, 24, 20, 14, 10, 36] },
  { id: 'glass', name: 'Glass', color: '#7cc4dc', from: 'made near the Mediterranean', price: [48, 44, 38, 32, 24, 14, 8] },
];

/**
 * The cities, east to west. `say` is the one sentence shown on arriving. `hint` is the line in the market.
 * `road` describes the way on to the next city, and `water` is how many water skins that road costs.
 * `reward` is what a right answer gives. Every question lists the RIGHT ANSWER FIRST; the game shuffles them.
 */
export const CITIES = [
  {
    id: 'changan', name: "Chang'an", land: 'China',
    say: "Chang'an was a capital of China and one of the biggest cities in the world.",
    hint: 'Silk and paper are made in China, so they are cheap here.',
    road: 'The road runs west through a long strip of land between mountains and desert.', water: 2,
    reward: { gold: 15 },
    ask: [
      { q: 'What did China keep secret for hundreds of years?', a: ['How to make silk', 'How to make glass', 'How to ride horses', 'How to grow wheat'], why: 'Only China knew how to make silk, so other lands paid a lot for it.' },
      { q: 'Where does silk thread come from?', a: ['The cocoons of silkworms', 'The wool of sheep', 'The cotton plant', 'The bark of trees'], why: 'Silkworms spin cocoons of fine thread, and people unwind it to weave silk.' },
      { q: 'Where was paper invented?', a: ['China', 'Egypt', 'Rome', 'Greece'], why: 'Paper was invented in China. Egypt used papyrus, which is a different thing.' },
      { q: 'Why is this route called the Silk Road?', a: ['Silk was its most famous trade good', 'The road was covered in silk', 'Only silk could be sold on it', 'It was named after a king called Silk'], why: 'Many goods were traded, but Chinese silk was the most famous one.' },
      { q: 'Which Chinese dynasty opened trade along the Silk Road about 2,100 years ago?', a: ['The Han dynasty', 'The Shang dynasty', 'The Zhou dynasty', 'The Qin dynasty'], why: 'Han emperors sent envoys west, and trade with Central Asia grew.' },
    ],
  },
  {
    id: 'dunhuang', name: 'Dunhuang', land: 'China',
    say: 'Dunhuang is an oasis town at the edge of the Taklamakan Desert.',
    hint: 'Fill your water skins. The desert is next.',
    road: 'Caravans go around the Taklamakan Desert, from oasis to oasis.', water: 3,
    reward: { water: 2 },
    ask: [
      { q: 'Which desert lies west of Dunhuang?', a: ['The Taklamakan', 'The Sahara', 'The Kalahari', 'The Mojave'], why: 'The Taklamakan is a huge sandy desert in the far west of China.' },
      { q: 'What are the Mogao Caves near Dunhuang famous for?', a: ['Buddhist paintings and statues', 'Gold mines', 'Dinosaur bones', 'Salt'], why: 'Buddhist monks carved hundreds of caves there and filled them with art.' },
      { q: 'What is an oasis?', a: ['A place in a desert that has water', 'A high mountain pass', 'A kind of camel', 'A tax on traders'], why: 'An oasis has water, so people, animals and crops can live there.' },
      { q: 'Which religion spread from India to China along the Silk Road?', a: ['Buddhism', 'The religion of the Greek gods', 'The religion of ancient Egypt', 'The religion of the Norse gods'], why: 'Monks and traders carried Buddhism from India through Central Asia to China.' },
      { q: 'Why did caravans stop at oasis towns?', a: ['To get water, food and rest', 'To hide their silk', 'To build ships', 'To turn back home'], why: 'Oasis towns were the only places with water for many miles.' },
    ],
  },
  {
    id: 'kashgar', name: 'Kashgar', land: 'Central Asia',
    say: 'Kashgar is an oasis where the roads around the Taklamakan Desert meet.',
    hint: 'Jade comes from Khotan, close to here, so it is cheap.',
    road: 'The road climbs over high, cold mountain passes.', water: 2,
    reward: { gold: 15 },
    ask: [
      { q: 'Why was Kashgar a busy trading town?', a: ['Roads around the desert met there', 'It was a port on the sea', 'It was the capital of China', 'Silk was invented there'], why: 'The north and south roads around the Taklamakan joined at Kashgar.' },
      { q: 'Why did caravans go around the Taklamakan Desert, not across it?', a: ['The middle has almost no water', 'A law said they must', 'A sea was in the way', 'A wall blocked the middle'], why: 'The oases lie along the edges of the desert, so the roads did too.' },
      { q: 'Which green stone came from Khotan, near Kashgar?', a: ['Jade', 'Amber', 'Marble', 'Flint'], why: 'Jade was found in the rivers near Khotan and was treasured in China.' },
      { q: 'Which animal carried most goods across the deserts of the Silk Road?', a: ['Camels', 'Elephants', 'Oxen', 'Llamas'], why: 'Camels can walk for days without water and carry heavy loads.' },
      { q: 'How many humps do the camels of Central Asia have?', a: ['Two', 'One', 'Three', 'None'], why: 'The Bactrian camel of Central Asia has two humps and thick fur for the cold.' },
    ],
  },
  {
    id: 'samarkand', name: 'Samarkand', land: 'Central Asia',
    say: 'Samarkand was a rich city of the Sogdians, famous traders of the Silk Road.',
    hint: 'Strong horses are raised near here, so they are cheap.',
    road: 'You cross the Oxus River, then a sandy desert.', water: 2,
    reward: { water: 2 },
    ask: [
      { q: 'Who were the famous traders of Samarkand?', a: ['The Sogdians', 'The Vikings', 'The Maya', 'The Phoenicians'], why: 'Sogdian merchants from Samarkand traded all the way to China.' },
      { q: 'What did China want from the Ferghana Valley, near Samarkand?', a: ['Strong horses', 'Silk', 'Paper', 'Rice'], why: 'Chinese emperors wanted the big, strong horses of Ferghana for their armies.' },
      { q: 'How did most goods cross the whole Silk Road?', a: ['They passed from trader to trader', 'One merchant carried them all the way', 'They floated down one river', 'Soldiers carried them'], why: 'Few people went the whole way, so goods were sold on many times.' },
      { q: 'What was the Silk Road?', a: ['A network of many trade routes', 'One paved road', 'A long river', 'A great wall'], why: 'It was many routes across Asia, not one single road.' },
      { q: 'Besides goods, what travelled along the Silk Road?', a: ['Ideas, religions and inventions', 'Nothing else', 'Only armies', 'Only letters to kings'], why: 'Traders and travellers shared beliefs, stories and new ways of making things.' },
    ],
  },
  {
    id: 'merv', name: 'Merv', land: 'Central Asia',
    say: 'Merv is a big oasis city. A river from the mountains waters its fields.',
    hint: 'You are far from China now, so silk and paper sell for much more.',
    road: 'The road crosses Persia, a land of mountains and dry plains.', water: 2,
    reward: { gold: 15 },
    ask: [
      { q: 'Why do cities grow at oases?', a: ['There is water for people, animals and crops', 'There is always gold in the ground', 'It never gets hot there', 'They are close to the sea'], why: 'Water lets people farm and lets caravans rest, so towns grow.' },
      { q: 'What was a caravanserai?', a: ['An inn where caravans could rest', 'A kind of ship', 'A tax on silk', 'A curved sword'], why: 'A caravanserai gave traders and their animals a safe place for the night.' },
      { q: 'Why did merchants travel together in caravans?', a: ['It was safer', 'It was the law everywhere', 'Camels refuse to walk alone', 'To carry less water'], why: 'A big group could guard against bandits and help each other in harsh land.' },
      { q: 'Which people between Central Asia and Rome grew rich as go-betweens in the silk trade?', a: ['The Persians', 'The Egyptians', 'The Maya', 'The Vikings'], why: 'Silk crossed Persia on its way west, and Persian traders sold it on.' },
      { q: 'Which Chinese invention spread west along the Silk Road?', a: ['Paper-making', 'The pyramid', 'The aqueduct', 'The alphabet'], why: 'The skill of making paper slowly spread from China to the west.' },
    ],
  },
  {
    id: 'baghdad', name: 'Baghdad', land: 'Mesopotamia',
    say: 'Baghdad was founded in 762 beside the Tigris River. It was built as a round city.',
    hint: 'Ships bring spices from India up the Persian Gulf, so they are cheap here.',
    road: 'The road goes up the Euphrates River, then west toward the sea.', water: 2,
    reward: { water: 2 },
    ask: [
      { q: 'On which river was Baghdad built?', a: ['The Tigris', 'The Nile', 'The Indus', 'The Yellow River'], why: 'Baghdad stands on the Tigris, close to where the Euphrates comes near.' },
      { q: 'In what shape was the first city of Baghdad built?', a: ['A circle', 'A square', 'A star', 'A triangle'], why: 'It was called the Round City, with walls in a great circle.' },
      { q: 'What is the land between the Tigris and Euphrates rivers called?', a: ['Mesopotamia', 'Nubia', 'Gaul', 'Persia'], why: 'Mesopotamia means "the land between the rivers".' },
      { q: 'Why is a big river a good place for a trading city?', a: ['Boats can carry goods, and there is water', 'Rivers keep all enemies away', 'Rivers are full of gold', 'Camels like to swim'], why: 'A river gives drinking water, water for farms, and an easy way to move goods.' },
      { q: 'Where did spices like pepper mostly come from?', a: ['India', 'Britain', 'Greece', 'Egypt'], why: 'Pepper grew in India and was carried west by ship and by caravan.' },
    ],
  },
  {
    id: 'antioch', name: 'Antioch', land: 'Syria',
    say: 'Antioch is near the Mediterranean Sea. From here, goods went on by ship.',
    hint: '',
    road: '', water: 0,
    reward: { gold: 15 },
    ask: [
      { q: 'Which sea is Antioch near?', a: ['The Mediterranean Sea', 'The Red Sea', 'The Caspian Sea', 'The Yellow Sea'], why: 'Antioch is close to the east coast of the Mediterranean Sea.' },
      { q: 'Which empire in the west bought a lot of Chinese silk?', a: ['The Roman Empire', 'The Maya', 'The Inca Empire', 'The Vikings'], why: 'Rich Romans loved silk and paid a lot of gold for it.' },
      { q: 'What did the west send east along the Silk Road?', a: ['Glass, gold and silver', 'Silk', 'Paper', 'Jade'], why: 'Roman glass, gold and silver went east to pay for silk and other goods.' },
      { q: 'About how long was the Silk Road from China to the Mediterranean?', a: ['About 4,000 miles', 'About 40 miles', 'About 400 miles', 'About 40,000 miles'], why: 'It was about 4,000 miles, which is why few people went the whole way.' },
      { q: 'How did goods go on from Antioch to Rome?', a: ['By ship across the Mediterranean', 'By camel across the Sahara', 'By river boat on the Nile', 'By cart over the Himalayas'], why: 'Ships carried the goods across the Mediterranean Sea to Roman ports.' },
    ],
  },
];

/**
 * What can happen on the road. One is picked for each road (never the same one twice in a run).
 * `legs` lists the roads it may happen on (0 is Chang'an to Dunhuang ... 5 is Baghdad to Antioch); none means any.
 * Each choice has what it changes: gold, water, load (camel-loads of goods), and `say` for what happened.
 * `risk` makes a choice a gamble: half the time `bad` happens instead.
 */
export const EVENTS = [
  { id: 'storm', legs: [1, 3], say: 'A sandstorm rolls in over the dunes!', pick: [
    { label: 'Wait until it passes', water: -1, say: 'You wait behind the camels. It costs one skin of water.' },
    { label: 'Push on through it', load: -1, say: 'In the wind and dust, a camel drops one load.' },
  ] },
  { id: 'oasis', legs: [1, 3, 4], say: 'You see a small oasis a little way off the road.', pick: [
    { label: 'Fill the water skins', water: 3, say: 'Cool, fresh water! You fill three skins.' },
    { label: 'Trade with the people there', gold: 15, say: 'The oasis farmers buy small things from you for 15 gold.' },
  ] },
  { id: 'toll', legs: [2, 4], say: 'Guards at a mountain pass ask for a toll of 15 gold.', pick: [
    { label: 'Pay the toll', gold: -15, say: 'You pay, and the guards wave you through.' },
    { label: 'Take the long way round', water: -2, say: 'The long way takes two more days and two skins of water.' },
  ] },
  { id: 'bandits', legs: [0, 2, 4, 5], say: 'Bandits block the road ahead!', pick: [
    { label: 'Pay them 20 gold', gold: -20, say: 'The bandits take the gold and let you pass.' },
    { label: 'Go around by a dry track', water: -2, say: 'You slip away. The dry track costs two skins of water.' },
  ] },
  { id: 'strap', say: 'A saddle strap breaks and one load falls to the ground.', pick: [
    { label: 'Pay 10 gold to mend it', gold: -10, say: 'A village leather worker mends the strap.' },
    { label: 'Leave the load behind', load: -1, say: 'You leave one load by the road and move on.' },
  ] },
  { id: 'thirsty', say: 'Travellers who have run out of water ask you for help.', pick: [
    { label: 'Give them one water skin', water: -1, gold: 15, say: 'They thank you with a gift of 15 gold.' },
    { label: 'Keep your water', say: 'You keep your water and ride on.' },
  ] },
  { id: 'inn', say: 'You reach a caravanserai, an inn for caravans.', pick: [
    { label: 'Pay 8 gold to stay', gold: -8, water: 2, say: 'You sleep safely and fill two water skins at the well.' },
    { label: 'Camp outside for free', say: 'A quiet night under the stars. Nothing is lost.', risk: { load: -1, say: 'In the night, a thief takes one load.' } },
  ] },
  { id: 'guide', legs: [0, 1, 2, 3], say: 'The trail splits in two. A local guide offers to lead you.', pick: [
    { label: 'Hire the guide for 10 gold', gold: -10, say: 'The guide knows the short way. You lose no time.' },
    { label: 'Find your own way', water: -2, say: 'You take a wrong turn. It costs two skins of water.' },
  ] },
  { id: 'river', legs: [3, 5], say: 'You must cross a wide river.', pick: [
    { label: 'Pay 10 gold for the ferry', gold: -10, water: 1, say: 'The ferry takes you over, and you fill a water skin.' },
    { label: 'Wade across', say: 'The water is low. Everyone gets across safely.', risk: { load: -1, say: 'A camel slips, and one load floats away.' } },
  ] },
];

/** The title at the end, by gold. The first one whose `min` is reached, from the top. */
export const TITLES = [
  { min: 420, name: 'Merchant Prince' },
  { min: 280, name: 'Caravan Master' },
  { min: 120, name: 'Trader' },
  { min: 0, name: 'Peddler' },
];
