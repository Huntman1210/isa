// by_rules.js  the rules of Biyahe!, nothing else: no screen, no clock, no network. One object: BY.
// How to use it: RULES_API.md. Players are seats 0..3 (a game uses 2, 3 or 4). A table S is plain JSON.
// BY.play(S, seat, move) => { state, events, why }. state is a NEW table. why is a short reason when the move is not allowed.
// Chance comes only from S.seed, so two phones and a reload play the same game.
var BY = (() => {
  const FORMAT = 1;
  const K = {
    coins: 6, hearts: 4, late: 1,          // start coins and hearts; everyone but the starter gets `late` extra coins
    nudges: 2,                              // bumps of the wheel in one turn
    turns: 34,                              // spins (or porch visits) each player gets
    goal: 136,                              // the Quiet House
    gates: [28, 56, 84, 112],               // forks: school, work, home, life
    dream: 12, starExtra: 3,                 // points for a finished dream; Star Jars adds this much more
    diploma: 2, job: 2, home: 2, tent: 1, prize: 6,
    seaCoins: 1, seaHearts: 2,
    cozyCost: 3, cozyHearts: 2, tallCost: 7, tallHearts: 3,
    pagesHeart: 1, payCoins: 4,
    familyHearts: 3, tripCoins: 3, bothHeart: 1,
    pocket: 1, salary: 2, slow: 1,          // pay window: pocket money, steady desk, extra on a 1
    jar: 50, glow: 47, hobbyNeed: 15, helpNeed: 4,
    bunCoins: 2, bunHearts: 2, storyHearts: 2, storyCoins: 3,
    offerCoins: 2, offerHeart: 1
  };
  const TOKENS = ['kite', 'drum', 'hat', 'mug'];
  const HOBBIES = [
    { id: 'kites', n: 'Kite Club', text: 'Odd spins give you a heart.' },
    { id: 'buns', n: 'Bun Bench', text: 'Even spins give you a coin.' },
    { id: 'songs', n: 'Song Book', text: 'When you help or invite, you gain an extra heart.' },
    { id: 'stars', n: 'Star Jars', text: 'Each finished dream scores 2 more. Once, swap a dream for free.' }
  ];
  const CHAPTERS = [
    { id: 'young', n: 'Little Years' },
    { id: 'first', n: 'First Road' },
    { id: 'work', n: 'Work Lane' },
    { id: 'home', n: 'Home Lane' },
    { id: 'middle', n: 'Middle Years' },
    { id: 'sea', n: 'The Sea' }
  ];
  const FORKS = {
    28: { id: 'study', n: 'School Fork', picks: ['pages', 'pay'] },
    56: { id: 'job', n: 'Work Fork', picks: ['desk', 'shop'] },
    84: { id: 'home', n: 'Home Fork', picks: ['tent', 'cozy', 'tall'] },
    112: { id: 'life', n: 'Life Fork', picks: ['family', 'trip', 'both'] }
  };
  const PICKS = {
    pages: { n: 'More Pages', fork: 'study' },
    pay: { n: 'First Coin', fork: 'study' },
    desk: { n: 'Steady Desk', fork: 'job' },
    shop: { n: 'Own Shop', fork: 'job' },
    tent: { n: 'Snug Tent', fork: 'home' },
    cozy: { n: 'Cozy Nook', fork: 'home' },
    tall: { n: 'Tall House', fork: 'home' },
    family: { n: 'Family Table', fork: 'life' },
    trip: { n: 'Far Trip', fork: 'life' },
    both: { n: 'Both', fork: 'life' }
  };
  // one chapter of road, offsets 1..27. Offset 15 is a prize only in chapters 0, 2 and 4.
  const PAT = ['card', 'well', 'picnic', 'card', 'hobby', 'card', 'pay', 'card', 'friend', 'card', 'well', 'card', 'dream', 'card', 'prize', 'card', 'market', 'card', 'picnic', 'pay', 'card', 'friend', 'card', 'hobby', 'dream', 'pay', 'card'];
  const DREAMS = [
    { id: 'jar', n: 'Full Jar', lines: ['You want a heavy coin jar.', 'Finish with ' + K.jar + ' or more coins.'], need: { k: 'coins', n: K.jar } },
    { id: 'glow', n: 'Big Glow', lines: ['You want a very happy heart.', 'Finish with ' + K.glow + ' or more hearts.'], need: { k: 'hearts', n: K.glow } },
    { id: 'pages', n: 'Page Turner', lines: ['You dream of more school.', 'Choose More Pages.'], need: { k: 'study', v: 'pages' } },
    { id: 'early', n: 'First Pay', lines: ['You dream of earning now.', 'Choose First Coin.'], need: { k: 'study', v: 'pay' } },
    { id: 'desk', n: 'Steady Lamp', lines: ['You dream of a safe job.', 'Choose the Steady Desk.'], need: { k: 'job', v: 'desk' } },
    { id: 'shop', n: 'My Shop', lines: ['You dream of your own shop.', 'Choose Own Shop.'], need: { k: 'job', v: 'shop' } },
    { id: 'cozy', n: 'Cozy Roof', lines: ['You dream of a small home.', 'Choose the Cozy Nook.'], need: { k: 'home', v: 'cozy' } },
    { id: 'tall', n: 'Tall Windows', lines: ['You dream of a big home.', 'Choose the Tall House.'], need: { k: 'home', v: 'tall' } },
    { id: 'tent', n: 'Sky Tent', lines: ['You dream of sleeping under the sky.', 'Choose the Snug Tent.'], need: { k: 'home', v: 'tent' } },
    { id: 'family', n: 'Long Table', lines: ['You dream of a big family table.', 'Choose the Family Table.'], need: { k: 'life', v: 'family' } },
    { id: 'trip', n: 'Far Stamps', lines: ['You dream of a long trip.', 'Choose the Far Trip.'], need: { k: 'life', v: 'trip' } },
    { id: 'both', n: 'Full Plate', lines: ['You dream of doing both.', 'Choose Both.'], need: { k: 'life', v: 'both' } },
    { id: 'hobby', n: 'Hobby Hero', lines: ['You want your hobby to shine.', 'Trigger your hobby ' + K.hobbyNeed + ' times.'], need: { k: 'hits', n: K.hobbyNeed } },
    { id: 'neighbor', n: 'Good Neighbor', lines: ['You want to help friends.', 'Help or invite ' + K.helpNeed + ' times.'], need: { k: 'helped', n: K.helpNeed } },
    { id: 'bike', n: 'Blue Bike', lines: ['You dream of the blue bicycle.', 'Hold the Blue Bicycle.'], need: { k: 'prize', v: 'bike' } },
    { id: 'sea', n: 'Sea Door', lines: ['You dream of the quiet house.', 'Reach the Quiet House.'], need: { k: 'sea' } }
  ].map(d => ({ ...d, text: d.lines[0] + ' ' + d.lines[1], pic: d.id }));

  const card = (id, n, a, b, fx) => ({ id, n, lines: [a, b], text: a + ' ' + b, pic: id, fx });
  const CARDS = [
    card('coat', 'Sunny Pocket', 'You find three pretty coins in an old coat.', 'Take 3 coins.', { k: 'coins', n: 3 }),
    card('bun', 'Warm Bun', 'A neighbor hands you a bun, still warm.', 'Take 2 hearts.', { k: 'hearts', n: 2 }),
    card('cheer', 'Kite Cheer', 'Your kite loops and everybody cheers.', 'Every player takes 1 heart.', { k: 'all', n: 1 }),
    card('tailwind', 'Tailwind', 'A warm wind gives you a little push.', 'Move 2 more.', { k: 'hop', n: 2 }),
    card('penny', 'Shiny Penny', 'A penny sits on the lane, shining.', 'The picnic basket gains 1. Take 1 heart.', { k: 'basket', n: 1, h: 1 }),
    card('song', 'Favorite Song', 'Someone starts your favorite song.', 'Take 2 hearts.', { k: 'hearts', n: 2 }),
    card('pebble', 'Lucky Pebble', 'A friend lends you a lucky pebble.', 'Your next nudge is free.', { k: 'free' }),
    card('hat', 'Dropped Hat', 'You turn back for a dropped hat.', 'Move back 1.', { k: 'back' }),
    card('blanket', 'Picnic Blanket', 'You share a blanket on the grass.', 'Every player takes 1 heart.', { k: 'all', n: 1 }),
    card('cakesale', 'Cake Sale', 'Your tiny cake sale sells out.', 'Take 3 coins.', { k: 'coins', n: 3 }),
    card('hugs', 'Hug Train', 'Three hugs happen in a row.', 'Take 2 hearts.', { k: 'hearts', n: 2 }),
    card('thanks', 'Basket Thanks', 'A note on the basket says thanks.', 'The picnic basket gains 2. Take 1 heart.', { k: 'basket', n: 2, h: 1 }),
    card('window', 'Window Song', 'You sing at an open window.', 'Take 1 coin and 1 heart.', { k: 'both', c: 1, h: 1 }),
    card('snort', 'Big Laugh', 'You laugh until you snort.', 'Take 2 hearts.', { k: 'hearts', n: 2 }),
    card('smudge', 'Map Smudge', 'A smudge on the map. You check the last stone.', 'Move back 1.', { k: 'back' }),
    card('dog', 'Helpful Dog', 'A dog leads you to a sunny spot.', 'Move 2 more.', { k: 'hop', n: 2 }),
    card('crown', 'Paper Crown', 'You wear a paper crown all afternoon.', 'Take 2 hearts.', { k: 'hearts', n: 2 }),
    card('lemon', 'Lemon Water', 'A cool cup on a warm day.', 'Take 1 heart.', { k: 'hearts', n: 1 }),
    card('tip', 'Tip Jar', 'Your little song earns a tip.', 'Take 2 coins.', { k: 'coins', n: 2 }),
    card('shade', 'Shared Shade', 'You share a patch of shade.', 'You and the next player take 1 heart.', { k: 'pair', n: 1 }),
    card('balloon', 'Balloon Tug', 'A balloon string tugs you along.', 'Move 2 more.', { k: 'hop', n: 2 }),
    card('mug', 'Found Mug', 'You return a mug. Coins were tucked inside.', 'Take 2 coins.', { k: 'coins', n: 2 }),
    card('tree', 'Nap Tree', 'A perfect tree for a short rest.', 'Take 2 hearts.', { k: 'hearts', n: 2 }),
    card('lucky', 'Second Pebble', 'Another lucky pebble, smooth and warm.', 'Your next nudge is free.', { k: 'free' }),
    card('confetti', 'Confetti Pop', 'Someone pops a handful of confetti.', 'Every player takes 1 heart.', { k: 'all', n: 1 }),
    card('bread', 'Bread Prize', 'You win a silly bread contest.', 'Take 2 coins and 1 heart.', { k: 'both', c: 2, h: 1 }),
    card('stones', 'Pebble Path', 'The stones here are wonderfully smooth.', 'Move 2 more.', { k: 'hop', n: 2 }),
    card('hatmix', 'Hat Mixup', 'Two of you wear the wrong hats and giggle.', 'You and the next player take 1 heart.', { k: 'pair', n: 1 }),
    card('fountain', 'Coin Fountain', 'The fountain gives coins to anyone who waves.', 'Take 3 coins.', { k: 'coins', n: 3 }),
    card('sticker', 'Gold Sticker', 'A gold star sticker for your sleeve.', 'Take 2 hearts.', { k: 'hearts', n: 2 }),
    card('shortcut', 'Silly Shortcut', 'A shortcut that is mostly giggles.', 'Move 2 more.', { k: 'hop', n: 2 }),
    card('basketnote', 'Basket Note', 'The basket holds a friendly note and a coin.', 'The picnic basket gains 1. Take 2 hearts.', { k: 'basket', n: 1, h: 2 }),
    card('drum', 'Pot Drum', 'You drum a happy rhythm on a pot.', 'Every player takes 1 heart.', { k: 'all', n: 1 }),
    card('extrabun', 'Extra Bun', 'There is one bun left, and it has your name.', 'Take 1 coin and 1 heart.', { k: 'both', c: 1, h: 1 }),
    card('rain', 'Gentle Rain', 'The rain is warm and the flowers open.', 'Take 2 hearts. The Big Umbrella adds 1.', { k: 'hearts', n: 2, umbrella: 1 }),
    card('marble', 'Glass Marble', 'A glass marble winks in the grass.', 'Take 1 coin and 1 heart.', { k: 'both', c: 1, h: 1 }),
    card('parade', 'Tiny Parade', 'You are waved into a tiny parade.', 'Take 1 heart and move 2 more.', { k: 'hop', n: 2, h: 1 }),
    card('cookies', 'Cookie Share', 'A plate of cookies goes all the way around.', 'Every player takes 1 heart.', { k: 'all', n: 1 }),
    card('envelope', 'Little Envelope', 'A small envelope of coins with your name.', 'Take 3 coins.', { k: 'coins', n: 3 }),
    card('feather', 'Wish Feather', 'A feather lands on your dream cards.', 'Your next dream swap is free.', { k: 'freeswap' }),
    card('cocoa', 'Back for Cocoa', 'You step back. Someone saved you a cocoa.', 'Move back 1 and take 1 heart.', { k: 'back', h: 1 }),
    card('highfive', 'High Five', 'You and the next traveler trade a high five.', 'You and the next player take 1 heart.', { k: 'pair', n: 1 }),
    card('whistle', 'Shop Whistle', 'A whistle means the shop is open.', 'Own Shop takes 2 coins. Anyone else takes 1.', { k: 'when', key: 'job', val: 'shop', yes: { k: 'coins', n: 2 }, no: { k: 'coins', n: 1 } }),
    card('lamp', 'Desk Lamp', 'The lamp at the steady desk glows.', 'Steady Desk takes 1 coin and 1 heart. Anyone else takes 1 heart.', { k: 'when', key: 'job', val: 'desk', yes: { k: 'both', c: 1, h: 1 }, no: { k: 'hearts', n: 1 } }),
    card('glowbook', 'Glowing Book', 'A book glows like a window at dusk.', 'More Pages takes 2 hearts. Anyone else takes 1.', { k: 'when', key: 'study', val: 'pages', yes: { k: 'hearts', n: 2 }, no: { k: 'hearts', n: 1 } }),
    card('soup', 'Home Soup', 'Soup is on, and the door is open.', 'A home takes 2 hearts. No home yet takes 1.', { k: 'when', key: 'home', val: 'any', yes: { k: 'hearts', n: 2 }, no: { k: 'hearts', n: 1 } }),
    card('skystory', 'Sky Story', 'The tent tells a story to the stars.', 'The Snug Tent takes 2 hearts. Anyone else takes 1 coin.', { k: 'when', key: 'home', val: 'tent', yes: { k: 'hearts', n: 2 }, no: { k: 'coins', n: 1 } }),
    card('bell', 'Family Bell', 'A bell calls everyone to the long table.', 'Family Table takes 2 hearts. Anyone else takes 1.', { k: 'when', key: 'life', val: 'family', yes: { k: 'hearts', n: 2 }, no: { k: 'hearts', n: 1 } }),
    card('postcard', 'Bright Postcard', 'A postcard from your own trip.', 'Far Trip takes 2 coins. Anyone else takes 1.', { k: 'when', key: 'life', val: 'trip', yes: { k: 'coins', n: 2 }, no: { k: 'coins', n: 1 } }),
    card('bee', 'Busy Bee', 'You hum and get two things done.', 'Both takes 1 coin and 1 heart. Anyone else takes 1 heart.', { k: 'when', key: 'life', val: 'both', yes: { k: 'both', c: 1, h: 1 }, no: { k: 'hearts', n: 1 } }),
    card('bikebell', 'Bike Bell', 'A bright bell rings on the lane.', 'The Blue Bicycle moves 2 more. Anyone else takes 1 heart.', { k: 'when', key: 'prize', val: 'bike', yes: { k: 'hop', n: 2 }, no: { k: 'hearts', n: 1 } }),
    card('smell', 'Bakery Smell', 'The corner smells like fresh bread.', 'The Corner Bakery takes 2 coins. Anyone else takes 1 heart.', { k: 'when', key: 'prize', val: 'bakery', yes: { k: 'coins', n: 2 }, no: { k: 'hearts', n: 1 } }),
    card('shine', 'Umbrella Shine', 'Rain beads shine on a big umbrella.', 'The Big Umbrella takes 2 hearts. Anyone else takes 1.', { k: 'when', key: 'prize', val: 'umbrella', yes: { k: 'hearts', n: 2 }, no: { k: 'hearts', n: 1 } }),
    card('spark', 'Hobby Spark', 'Your hobby suddenly goes right.', 'Your hobby triggers now.', { k: 'hobby' }),
    card('note', 'Neighbor Note', 'A note says the basket needed one more coin.', 'The picnic basket gains 1. Take 1 coin.', { k: 'basket', n: 1, c: 1 }),
    card('hiccup', 'Hiccup Laugh', 'You laugh until you hiccup.', 'Take 3 hearts.', { k: 'hearts', n: 3 }),
    card('trail', 'Coin Trail', 'Someone left a trail of coins for fun.', 'Take 2 coins.', { k: 'coins', n: 2 }),
    card('friends', 'Forward Friends', 'Friends wave you two stones ahead.', 'Move 2 more.', { k: 'hop', n: 2 }),
    card('soft', 'Soft Landing', 'The grass here is ridiculously soft.', 'Take 2 hearts.', { k: 'hearts', n: 2 }),
    card('morning', 'Morning Gift', 'Morning leaves you a gift on the step.', 'Take 1 coin and 2 hearts.', { k: 'both', c: 1, h: 2 })
  ];

  const copy = S => JSON.parse(JSON.stringify(S));
  const roll = seed => { seed = (seed + 0x6D2B79F5) >>> 0; let x = Math.imul(seed ^ (seed >>> 15), seed | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); x = (x ^ (x >>> 14)) >>> 0; return { seed, x, n: Math.floor(x / 536870912) + 1 }; };   // the old one repeated its eight numbers for ever: the result comes from the top of a well mixed number
  const pull = S => { const r = roll(S.seed); S.seed = r.seed; return r; };
  const shuffle = (a, S) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = pull(S).x % (i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const others = (S, p) => [...Array(S.seats).keys()].filter(i => i !== p);
  const snap = S => ({ coins: [...S.coins], hearts: [...S.hearts], basket: S.basket });

  function spot(pos) {
    if (pos <= 0) return { chapter: 0, off: 0, gate: false, quiet: false, start: true };
    if (pos >= K.goal) return { chapter: 5, off: 0, gate: false, quiet: true, start: false };
    let start = 0;
    for (let c = 0; c < K.gates.length; c++) {
      const g = K.gates[c];
      if (pos < g) return { chapter: c, off: pos - start, gate: false, quiet: false, start: false };
      if (pos === g) return { chapter: c, off: pos - start, gate: true, quiet: false, start: false };
      start = g;
    }
    return { chapter: 4, off: pos - start, gate: false, quiet: false, start: false };
  }
  const chapterOf = pos => spot(pos).chapter;
  function prizeId(pos) {
    const s = spot(pos);
    if (s.gate || s.quiet || s.off !== 15) return null;
    return s.chapter === 0 ? 'bike' : s.chapter === 2 ? 'bakery' : s.chapter === 4 ? 'umbrella' : null;
  }
  function kindOf(pos) {
    if (pos <= 0) return 'start';
    if (pos >= K.goal) return 'quiet';
    const s = spot(pos);
    if (s.gate) return 'gate';
    let k = PAT[s.off - 1] || 'card';
    if (k === 'prize' && !prizeId(pos)) k = 'picnic';
    return k;
  }
  function place(pos, S, p) {
    const kind = kindOf(pos), s = spot(pos), prize = prizeId(pos);
    const NAMES = { start: 'Little Gate', quiet: 'Quiet House', well: 'Coin Well', card: 'Story Stone', picnic: 'Picnic Grass', hobby: 'Hobby Corner', pay: 'Pay Window', friend: 'Friend Door', dream: 'Wish Stone', market: 'Market Rug', prize: 'Prize Post', gate: 'Fork' };
    let n = NAMES[kind];
    if (kind === 'gate' && FORKS[pos]) n = FORKS[pos].n;
    if (prize === 'bike') n = 'Blue Bicycle';
    if (prize === 'bakery') n = 'Corner Bakery';
    if (prize === 'umbrella') n = 'Big Umbrella';
    const chapter = s.quiet ? 5 : s.chapter;
    let chapterName = CHAPTERS[chapter].n;
    if (S && p != null && chapter === 1) {
      if (S.study[p] === 'pages') chapterName = 'Book Street';
      if (S.study[p] === 'pay') chapterName = 'Pay Street';
    }
    return { pos, kind, n, chapter, chapterName, prize };
  }
  function walk(from, face) {
    const path = []; let to = from;
    for (let i = 0; i < face; i++) {
      if (to >= K.goal) break;
      to += 1; path.push(to);
      if (to >= K.goal || FORKS[to]) break;
    }
    return { from, to, path };
  }
  function met(S, p, d) {
    const n = d.need;
    if (n.k === 'coins') return S.coins[p] >= n.n;
    if (n.k === 'hearts') return S.hearts[p] >= n.n;
    if (n.k === 'study') return S.study[p] === n.v;
    if (n.k === 'job') return S.job[p] === n.v;
    if (n.k === 'home') return S.home[p] === n.v;
    if (n.k === 'life') return S.life[p] === n.v;
    if (n.k === 'hits') return S.hobbyHits[p] >= n.n;
    if (n.k === 'helped') return S.helped[p] >= n.n;
    if (n.k === 'prize') return S.prize[n.v] === p;
    if (n.k === 'sea') return !!S.done[p];
    return false;
  }
  function dreamIds(S, p) { return S.dreams[p].map(i => DREAMS[i]); }
  function score(S, p) {
    let s = S.coins[p] + S.hearts[p], dreams = 0;
    for (const d of dreamIds(S, p)) if (met(S, p, d)) dreams++;
    s += dreams * K.dream;
    if (S.hobby[p] === 'stars') s += dreams * K.starExtra;
    if (S.study[p] === 'pages') s += K.diploma;
    if (S.job[p]) s += K.job;
    if (S.home[p] === 'cozy' || S.home[p] === 'tall') s += K.home;
    if (S.home[p] === 'tent') s += K.tent;
    for (const id of ['bike', 'bakery', 'umbrella']) if (S.prize[id] === p) s += K.prize;
    return s;
  }
  const over = S => !S || S.ph === 'end' || S.win >= 0;
  function endGame(S, why) {
    const scores = [...Array(S.seats).keys()].map(p => score(S, p));
    let best = -1, winners = [];
    for (let p = 0; p < S.seats; p++) if (!S.out[p] && scores[p] >= best) {
      if (scores[p] > best) { best = scores[p]; winners = [p]; } else winners.push(p);
    }
    S.scores = scores; S.winners = winners; S.win = winners.length === 1 ? winners[0] : 4; S.why = why; S.ph = 'end';
    S.ev.s.push({ t: 'end', win: S.win, why, winners: [...winners], scores, tie: winners.length !== 1 });
    return S;
  }
  function addCoins(S, p, n, why) {
    if (!n) return;
    S.coins[p] += n;
    S.ev.s.push({ t: 'coins', p, n, why, ...snap(S) });
  }
  function addHearts(S, p, n, why) {
    if (!n) return;
    S.hearts[p] += n;
    S.ev.s.push({ t: 'hearts', p, n, why, ...snap(S) });
  }
  function nudgeCost(S, p) {
    if (S.nudges === 0 && (S.prize.bike === p || S.freeBump[p])) return 0;
    return 1;
  }
  function canPayHome(S, p, id) {
    if (id === 'cozy') return S.coins[p] >= K.cozyCost;
    if (id === 'tall') return S.coins[p] >= K.tallCost;
    return true;
  }
  function dreamReady(S) { return S.dreamDeck.length > 0 || S.dreamDiscard.length > 0; }
  function canSwap(S, p, free) {
    if (!dreamReady(S)) return false;
    if (free) return true;
    if (S.freeSwap[p]) return true;
    if (S.hobby[p] === 'stars' && !S.starUsed[p]) return true;
    return S.hearts[p] >= 1;
  }
  function canInvite(S, p) { return S.home[p] === 'tall' && S.guestAt[p] !== chapterOf(S.at[p]); }

  function legal(S, seat) {
    if (!S || over(S) || S.turn !== seat || S.out[seat]) return [];
    const p = seat, L = [];
    if (S.ph === 'hobby') for (const h of HOBBIES) L.push({ m: 'hobby', id: h.id });
    if (S.ph === 'wish') {
      L.push({ m: 'keep' });
      if (dreamReady(S)) for (let i = 0; i < 3; i++) L.push({ m: 'swap', i });
    }
    if (S.ph === 'spin') L.push({ m: 'spin' });
    if (S.ph === 'nudge') {
      L.push({ m: 'go' });
      const cost = nudgeCost(S, p);
      if (S.nudges < K.nudges && S.coins[p] >= cost) {
        if (S.face < 8) L.push({ m: 'bump', dir: 1, cost, face: S.face + 1 });
        if (S.face > 1) L.push({ m: 'bump', dir: -1, cost, face: S.face - 1 });
      }
    }
    if (S.ph === 'fork') {
      const f = FORKS[S.at[p]];
      if (f) for (const id of f.picks) if (canPayHome(S, p, id)) L.push({ m: 'pick', id });
    }
    if (S.ph === 'claim') L.push({ m: 'take' }, { m: 'share' });
    if (S.ph === 'market') {
      L.push({ m: 'done' });
      if (S.coins[p] >= K.bunCoins) L.push({ m: 'bun' });
      if (S.hearts[p] >= K.storyHearts) L.push({ m: 'story' });
      for (const to of others(S, p)) {
        if (S.coins[p] >= K.offerCoins && S.hearts[to] >= K.offerHeart) L.push({ m: 'offer', to, give: 'coins' });
        if (S.hearts[p] >= K.offerHeart && S.coins[to] >= K.offerCoins) L.push({ m: 'offer', to, give: 'hearts' });
      }
    }
    if (S.ph === 'help') {
      L.push({ m: 'wave' });
      if (S.basket > 0) L.push({ m: 'take' });
      for (const to of others(S, p)) {
        if (S.coins[p] >= 1) L.push({ m: 'help', to });
        if (canInvite(S, p)) L.push({ m: 'invite', to });
      }
    }
    if (S.ph === 'dream') {
      L.push({ m: 'keep' });
      if (canSwap(S, p, false)) for (let i = 0; i < 3; i++) L.push({ m: 'swap', i });
    }
    if (S.ph === 'answer' && S.offer && S.offer.to === p) {
      L.push({ m: 'no' });
      const o = S.offer, from = o.from;
      if (o.give === 'coins' && S.coins[from] >= K.offerCoins && S.hearts[p] >= K.offerHeart) L.push({ m: 'yes' });
      if (o.give === 'hearts' && S.hearts[from] >= K.offerHeart && S.coins[p] >= K.offerCoins) L.push({ m: 'yes' });
    }
    if (S.ph === 'porch') L.push({ m: 'tea' }, { m: 'letter' });
    return L;
  }
  function same(a, m) {
    if (!m || a.m !== m.m) return false;
    for (const k of ['id', 'dir', 'to', 'give', 'i']) if (a[k] !== undefined && a[k] !== m[k]) return false;
    return true;
  }
  function why(S, seat, move) {
    if (!S) return 'There is no game.';
    if (over(S)) return 'The trip is over.';
    if (seat !== 0 && seat !== 1 && seat !== 2 && seat !== 3 || seat >= S.seats) return 'That is not a player.';
    if (S.out[seat]) return 'You already left.';
    if (move && move.m === 'leave') return 'You cannot do that now.';
    if (seat !== S.turn) return 'It is not your turn.';
    if (!move || !move.m) return 'That is not a move.';
    const m = move.m, p = seat;
    if (S.ph === 'nudge' && m === 'bump') {
      if (S.nudges >= K.nudges) return 'You can nudge only twice.';
      if (move.dir === 1 && S.face >= 8) return 'The wheel stops at 8.';
      if (move.dir === -1 && S.face <= 1) return 'The wheel stops at 1.';
      if (S.coins[p] < nudgeCost(S, p)) return 'You need a coin to nudge.';
    }
    if (S.ph === 'fork' && m === 'pick' && (move.id === 'tall' || move.id === 'cozy') && !canPayHome(S, p, move.id)) return 'You cannot pay for that home.';
    if ((S.ph === 'wish' || S.ph === 'dream') && m === 'swap') {
      if (move.i !== 0 && move.i !== 1 && move.i !== 2) return 'That dream is not in your hand.';
      if (!dreamReady(S)) return 'No dreams left to draw.';
      if (S.ph === 'dream' && !canSwap(S, p, false)) return 'You need a heart to swap.';
    }
    if ((S.ph === 'help' || S.ph === 'market') && (m === 'help' || m === 'invite' || m === 'offer') && (move.to === p || move.to < 0 || move.to >= S.seats || typeof move.to !== 'number')) return 'Pick a person on this trip.';
    if (S.ph === 'help' && m === 'help' && S.coins[p] < 1) return 'You need a coin to help.';
    if (S.ph === 'help' && m === 'invite' && S.home[p] !== 'tall') return 'You need the tall house to invite.';
    if (S.ph === 'help' && m === 'invite' && !canInvite(S, p)) return 'The guest room was used.';
    if (S.ph === 'market' && (m === 'bun' || m === 'story' || m === 'offer') && !legal(S, p).some(a => same(a, move))) return 'You cannot pay that.';
    if (S.ph === 'answer' && m === 'yes') return 'They cannot pay that.';
    if (S.ph === 'hobby' && m === 'hobby' && !HOBBIES.some(h => h.id === move.id)) return 'That is not one of the hobbies.';
    return 'You cannot do that now.';
  }

  function passSetup(S, ph, turn) {
    S.t++; S.turn = turn; S.ph = ph;
    S.ev.s.push({ t: 'turn', p: turn, spun: S.spun[turn], left: S.max - S.spun[turn] });
    return S;
  }
  function nextSeat(S, p) {
    for (let k = 1; k <= S.seats; k++) { const q = (p + k) % S.seats; if (!S.out[q]) return q; }
    return p;
  }
  function finishTravel(S, p) {
    S.spun[p]++; S.face = null; S.nudges = 0; S.busy = null; S.offer = null; S.t++;
    const all = [...Array(S.seats).keys()].every(i => S.out[i] || S.spun[i] >= S.max);
    if (all) return endGame(S, 'turns');
    if (S.v > 6000) return endGame(S, 'bell');
    const q = nextSeat(S, p);
    S.turn = q; S.ph = S.at[q] >= K.goal ? 'porch' : 'spin';
    S.ev.s.push({ t: 'turn', p: q, spun: S.spun[q], left: S.max - S.spun[q] });
    return S;
  }
  function afterChoice(S, p, flag) { return flag === 'wait' ? S : finishTravel(S, p); }

  function doHobby(S, p) {
    const h = S.hobby[p];
    S.hobbyHits[p]++;
    if (h === 'kites' || h === 'songs' || h === 'stars') addHearts(S, p, 1, h || 'hobby');
    if (h === 'buns') addCoins(S, p, 1, 'buns');
    addHearts(S, p, 1, 'hobby');
  }
  function hobbyGo(S, p, face) {
    if (S.hobby[p] === 'kites' && face % 2 === 1) { S.hobbyHits[p]++; addHearts(S, p, 1, 'kites'); }
    if (S.hobby[p] === 'buns' && face % 2 === 0) { S.hobbyHits[p]++; addCoins(S, p, 1, 'buns'); }
    if (S.life[p] === 'both' && face >= 7) { addCoins(S, p, 1, 'both'); addHearts(S, p, 1, 'both'); }
  }
  function doPay(S, p) {
    const f = S.face || 1; let n = K.pocket;
    if (S.study[p] === 'pages') n += 1;
    if (S.job[p] === 'desk') { n += K.salary; if (f === 1) n += K.slow; }
    if (S.job[p] === 'shop' && f >= 4) n += f - 3;
    if (S.prize.bakery === p) n += 1;
    addCoins(S, p, n, 'pay');
    if (S.job[p] === 'shop' && f === 8) addHearts(S, p, 1, 'shop');
  }
  function doWell(S, p) {
    const f = S.face || 1; let n = 1;
    if (f >= 6) n += 1;
    if (S.life[p] === 'trip') n += 1;
    if (chapterOf(S.at[p]) === 1 && S.study[p] === 'pay') n += 1;
    addCoins(S, p, n, 'well');
    if (chapterOf(S.at[p]) === 1 && S.study[p] === 'pages') addHearts(S, p, 1, 'books');
  }
  function doPicnic(S, p) {
    const f = S.face || 1; let n = 1;
    if (f <= 3) n += 1;
    if (S.life[p] === 'family') n += 1;
    if (S.prize.umbrella === p) n += 1;
    addHearts(S, p, n, 'picnic');
  }
  function sea(S, p) {
    if (S.done[p]) return;
    S.done[p] = true; S.at[p] = K.goal;
    addCoins(S, p, K.seaCoins, 'sea');
    addHearts(S, p, K.seaHearts, 'sea');
    if (S.home[p] === 'cozy') addHearts(S, p, 1, 'cozy');
  }
  function whenTrue(S, p, fx) {
    if (fx.key === 'job') return S.job[p] === fx.val;
    if (fx.key === 'study') return S.study[p] === fx.val;
    if (fx.key === 'life') return S.life[p] === fx.val;
    if (fx.key === 'home') return fx.val === 'any' ? !!S.home[p] : S.home[p] === fx.val;
    if (fx.key === 'prize') return S.prize[fx.val] === p;
    return false;
  }
  function resolve(S, p, how) {
    const pos = S.at[p], k = kindOf(pos);
    if (pos >= K.goal || k === 'quiet') { sea(S, p); return 'done'; }
    if (k === 'gate') {
      if (S.home[p] === 'cozy') addHearts(S, p, 1, 'cozy');
      S.ph = 'fork'; return 'wait';
    }
    if (k === 'start') { addHearts(S, p, 1, 'little'); return 'done'; }
    if (k === 'card') {
      if (how === 'card') { addHearts(S, p, 1, 'sunshine'); return 'done'; }
      return drawCard(S, p);
    }
    if (k === 'pay') { doPay(S, p); return 'done'; }
    if (k === 'well') { doWell(S, p); return 'done'; }
    if (k === 'picnic') { doPicnic(S, p); return 'done'; }
    if (k === 'hobby') { doHobby(S, p); return 'done'; }
    if (k === 'dream') { S.ph = 'dream'; return 'wait'; }
    if (k === 'friend') { S.ph = 'help'; return 'wait'; }
    if (k === 'market') { S.ph = 'market'; return 'wait'; }
    if (k === 'prize') {
      const id = prizeId(pos);
      if (id && S.prize[id] < 0) { S.ph = 'claim'; return 'wait'; }
      addHearts(S, p, 1, 'prize'); return 'done';
    }
    return 'done';
  }
  function apply(S, p, fx) {
    if (!fx) return 'done';
    if (fx.k === 'coins') { addCoins(S, p, fx.n, 'card'); return 'done'; }
    if (fx.k === 'hearts') {
      addHearts(S, p, fx.n, 'card');
      if (fx.umbrella && S.prize.umbrella === p) addHearts(S, p, 1, 'umbrella');
      return 'done';
    }
    if (fx.k === 'both') { if (fx.c) addCoins(S, p, fx.c, 'card'); if (fx.h) addHearts(S, p, fx.h, 'card'); return 'done'; }
    if (fx.k === 'all') { for (let i = 0; i < S.seats; i++) addHearts(S, i, fx.n, 'card'); return 'done'; }
    if (fx.k === 'pair') { addHearts(S, p, fx.n, 'card'); addHearts(S, (p + 1) % S.seats, fx.n, 'card'); return 'done'; }
    if (fx.k === 'basket') {
      S.basket += fx.n;
      S.ev.s.push({ t: 'basket', p, n: fx.n, ...snap(S) });
      if (fx.h) addHearts(S, p, fx.h, 'card');
      if (fx.c) addCoins(S, p, fx.c, 'card');
      return 'done';
    }
    if (fx.k === 'free') { S.freeBump[p] = true; S.ev.s.push({ t: 'free', p, what: 'nudge' }); return 'done'; }
    if (fx.k === 'freeswap') { S.freeSwap[p] = true; S.ev.s.push({ t: 'free', p, what: 'swap' }); return 'done'; }
    if (fx.k === 'hobby') { doHobby(S, p); return 'done'; }
    if (fx.k === 'hop') {
      if (fx.h) addHearts(S, p, fx.h, 'card');
      const from = S.at[p], w = walk(from, fx.n);
      S.at[p] = w.to;
      S.ev.s.push({ t: 'go', p, from, to: w.to, path: w.path, how: 'hop' });
      return resolve(S, p, 'card');
    }
    if (fx.k === 'back') return doBack(S, p, fx.h);
    if (fx.k === 'when') return apply(S, p, whenTrue(S, p, fx) ? fx.yes : fx.no);
    return 'done';
  }
  function drawCard(S, p) {
    if (!S.deck.length) {
      const pile = S.used.length ? S.used : CARDS.map((_, i) => i);
      S.deck = shuffle(pile, S); S.used = [];
    }
    const c = S.deck.pop(); S.used.push(c);
    S.ev.s.push({ t: 'card', p, c, id: CARDS[c].id, i: S.at[p] });
    return apply(S, p, CARDS[c].fx);
  }
  function doBack(S, p, heart) {
    if (heart) addHearts(S, p, 1, 'cocoa');
    const from = S.at[p]; let floor = 0;
    for (const g of K.gates) if (g < from) floor = g;
    const min = floor === 0 ? 0 : floor + 1;
    if (from - 1 < min) { if (!heart) addHearts(S, p, 1, 'cocoa'); return 'done'; }
    const to = from - 1; S.at[p] = to;
    S.ev.s.push({ t: 'go', p, from, to, path: [to], how: 'back' });
    return resolve(S, p, 'card');
  }
  function drawDream(S) {
    if (!S.dreamDeck.length) { S.dreamDeck = shuffle(S.dreamDiscard, S); S.dreamDiscard = []; }
    return S.dreamDeck.pop();
  }
  function paySwap(S, p) {
    if (S.freeSwap[p]) { S.freeSwap[p] = false; return true; }
    if (S.hobby[p] === 'stars' && !S.starUsed[p]) { S.starUsed[p] = true; S.ev.s.push({ t: 'free', p, what: 'star' }); return true; }
    if (S.hearts[p] < 1) return false;
    S.hearts[p]--;
    S.ev.s.push({ t: 'pay', p, what: 'heart', n: 1, why: 'swap', ...snap(S) });
    return true;
  }
  function doSwap(S, p, i, free) {
    if (!free && !paySwap(S, p)) return false;
    const from = S.dreams[p][i];
    S.dreamDiscard.push(from);
    const to = drawDream(S);
    S.dreams[p][i] = to;
    S.ev.s.push({ t: 'swap', p, i, from, to, free: !!free, ...snap(S) });
    return true;
  }

  function goMove(S, p) {
    const face = S.face, from = S.at[p], w = walk(from, face);
    S.at[p] = w.to;
    S.ev.s.push({ t: 'go', p, from, to: w.to, path: w.path, how: 'walk', face });
    hobbyGo(S, p, face);
    return afterChoice(S, p, resolve(S, p, 'walk'));
  }
  function pick(S, p, id) {
    const fork = FORKS[S.at[p]];
    if (fork.id === 'study') S.study[p] = id;
    if (fork.id === 'job') S.job[p] = id;
    if (fork.id === 'home') S.home[p] = id;
    if (fork.id === 'life') S.life[p] = id;
    S.ev.s.push({ t: 'chose', p, fork: fork.id, id });
    if (id === 'pages') addHearts(S, p, K.pagesHeart, 'pages');
    if (id === 'pay') addCoins(S, p, K.payCoins, 'pay');
    if (id === 'tent') addHearts(S, p, 1, 'tent');
    if (id === 'cozy') { S.coins[p] -= K.cozyCost; S.ev.s.push({ t: 'pay', p, what: 'coin', n: K.cozyCost, why: 'cozy', ...snap(S) }); addHearts(S, p, K.cozyHearts, 'cozy'); }
    if (id === 'tall') { S.coins[p] -= K.tallCost; S.ev.s.push({ t: 'pay', p, what: 'coin', n: K.tallCost, why: 'tall', ...snap(S) }); addHearts(S, p, K.tallHearts, 'tall'); }
    if (id === 'family') addHearts(S, p, K.familyHearts, 'family');
    if (id === 'trip') addCoins(S, p, K.tripCoins, 'trip');
    if (id === 'both') {
      if (S.coins[p] > 0) { S.coins[p]--; S.ev.s.push({ t: 'pay', p, what: 'coin', n: 1, why: 'both', ...snap(S) }); }
      addHearts(S, p, K.bothHeart, 'both');
    }
    return finishTravel(S, p);
  }

  function play(S, seat, move) {
    if (!S) return { state: null, events: [], why: 'There is no game.' };
    const leaving = !!(move && move.m === 'leave' && !over(S) && seat >= 0 && seat < S.seats && !S.out[seat]);
    if (!leaving && (seat < 0 || seat >= S.seats || !move || !legal(S, seat).some(a => same(a, move)))) {
      return { state: null, events: [], why: why(S, seat, move) };
    }
    S = copy(S); S.v++; const m = move.m, p = seat;
    S.ev = { k: m, p, s: [] };
    if (m === 'leave') {
      S.out[p] = true; S.ev.s.push({ t: 'leave', p });
      return pack(endGame(S, 'left'));
    }
    if (m === 'hobby') { S.hobby[p] = move.id; S.ev.s.push({ t: 'hobby', p, id: move.id });
      if (S.hobby.every(h => !!h)) return pack(passSetup(S, 'wish', S.first));
      return pack(passSetup(S, 'hobby', (p + 1) % S.seats));
    }
    if (m === 'keep' && S.ph === 'wish') {
      S.ev.s.push({ t: 'wish', p, id: 'keep' });
      const last = (p + 1) % S.seats === S.first;
      if (last) return pack(passSetup(S, 'spin', S.first));
      return pack(passSetup(S, 'wish', (p + 1) % S.seats));
    }
    if (m === 'swap' && S.ph === 'wish') {
      doSwap(S, p, move.i, true);
      const last = (p + 1) % S.seats === S.first;
      if (last) return pack(passSetup(S, 'spin', S.first));
      return pack(passSetup(S, 'wish', (p + 1) % S.seats));
    }
    if (m === 'spin') {
      const r = pull(S); S.face = r.n; S.nudges = 0; S.ph = 'nudge';
      S.ev.s.push({ t: 'spin', p, n: r.n });
      return pack(S);
    }
    if (m === 'bump') {
      const cost = nudgeCost(S, p);
      if (cost === 0 && S.prize.bike !== p) S.freeBump[p] = false;
      S.coins[p] -= cost; S.face += move.dir; S.nudges++;
      S.ev.s.push({ t: 'bump', p, dir: move.dir, n: S.face, cost, ...snap(S) });
      return pack(S);
    }
    if (m === 'go') return pack(goMove(S, p));
    if (m === 'pick') return pack(pick(S, p, move.id));
    if (m === 'take' && S.ph === 'claim') {
      const id = prizeId(S.at[p]); S.prize[id] = p;
      S.ev.s.push({ t: 'prize', p, id, how: 'take' });
      return pack(finishTravel(S, p));
    }
    if (m === 'share') {
      const id = prizeId(S.at[p]);
      for (let i = 0; i < S.seats; i++) addHearts(S, i, 1, 'share');
      S.ev.s.push({ t: 'prize', p, id, how: 'share', ...snap(S) });
      return pack(finishTravel(S, p));
    }
    if (m === 'done') return pack(finishTravel(S, p));
    if (m === 'bun') { S.coins[p] -= K.bunCoins; S.ev.s.push({ t: 'pay', p, what: 'coin', n: K.bunCoins, why: 'bun', ...snap(S) }); addHearts(S, p, K.bunHearts, 'bun'); S.ev.s.push({ t: 'trade', p, id: 'bun', ...snap(S) }); return pack(finishTravel(S, p)); }
    if (m === 'story') { S.hearts[p] -= K.storyHearts; S.ev.s.push({ t: 'pay', p, what: 'heart', n: K.storyHearts, why: 'story', ...snap(S) }); addCoins(S, p, K.storyCoins, 'story'); S.ev.s.push({ t: 'trade', p, id: 'story', ...snap(S) }); return pack(finishTravel(S, p)); }
    if (m === 'offer') {
      S.offer = { from: p, to: move.to, give: move.give }; S.busy = p; S.turn = move.to; S.ph = 'answer';
      S.ev.s.push({ t: 'offer', p, to: move.to, give: move.give });
      S.ev.s.push({ t: 'turn', p: move.to, spun: S.spun[move.to], left: S.max - S.spun[move.to], ask: true });
      return pack(S);
    }
    if (m === 'yes' || m === 'no') {
      const o = S.offer, from = o.from, to = o.to;
      if (m === 'yes' && o.give === 'coins') {
        S.coins[from] -= K.offerCoins; S.coins[to] += K.offerCoins; S.hearts[to] -= K.offerHeart; S.hearts[from] += K.offerHeart;
      }
      if (m === 'yes' && o.give === 'hearts') {
        S.hearts[from] -= K.offerHeart; S.hearts[to] += K.offerHeart; S.coins[to] -= K.offerCoins; S.coins[from] += K.offerCoins;
      }
      S.ev.s.push({ t: 'answer', p: to, from, yes: m === 'yes', give: o.give, ...snap(S) });
      return pack(finishTravel(S, from));
    }
    if (m === 'wave') { addHearts(S, p, 1, 'wave'); S.ev.s.push({ t: 'wave', p, ...snap(S) }); return pack(finishTravel(S, p)); }
    if (m === 'take' && S.ph === 'help') {
      const n = S.basket; S.basket = 0; addCoins(S, p, n, 'basket');
      S.ev.s.push({ t: 'basket', p, n, took: true, ...snap(S) });
      return pack(finishTravel(S, p));
    }
    if (m === 'help') {
      const to = move.to;
      S.coins[p]--; S.coins[to]++;
      S.ev.s.push({ t: 'give', p, to, n: 1, why: 'help', ...snap(S) });
      addHearts(S, p, 1, 'help'); addHearts(S, to, 1, 'help');
      if (S.hobby[p] === 'songs') { S.hobbyHits[p]++; addHearts(S, p, 1, 'songs'); }
      S.helped[p]++;
      S.ev.s.push({ t: 'help', p, to, ...snap(S) });
      return pack(finishTravel(S, p));
    }
    if (m === 'invite') {
      const to = move.to;
      addHearts(S, p, 2, 'invite'); addHearts(S, to, 2, 'invite');
      if (S.hobby[p] === 'songs') { S.hobbyHits[p]++; addHearts(S, p, 1, 'songs'); }
      S.helped[p]++; S.guestAt[p] = chapterOf(S.at[p]);
      S.ev.s.push({ t: 'invite', p, to, ...snap(S) });
      return pack(finishTravel(S, p));
    }
    if (m === 'keep' && S.ph === 'dream') { S.ev.s.push({ t: 'wish', p, id: 'keep' }); return pack(finishTravel(S, p)); }
    if (m === 'swap' && S.ph === 'dream') { doSwap(S, p, move.i, false); return pack(finishTravel(S, p)); }
    if (m === 'tea') { addHearts(S, p, 1, 'tea'); S.ev.s.push({ t: 'porch', p, id: 'tea', ...snap(S) }); return pack(finishTravel(S, p)); }
    if (m === 'letter') { addCoins(S, p, 1, 'letter'); S.ev.s.push({ t: 'porch', p, id: 'letter', ...snap(S) }); return pack(finishTravel(S, p)); }
    return { state: null, events: [], why: 'You cannot do that now.' };
  }
  const pack = S => ({ state: S, events: S.ev.s, why: '' });

  function tokensFor(o, seats) {
    const wish = o.tok || [], keep = o.by >= 0 && o.by < seats ? o.by : 0;
    const order = [keep, ...[...Array(seats).keys()].filter(p => p !== keep)];
    const out = Array(seats).fill(null); const taken = new Set();
    for (const p of order) if (TOKENS.includes(wish[p]) && !taken.has(wish[p])) { out[p] = wish[p]; taken.add(wish[p]); }
    for (const p of order) if (!out[p]) { const t = TOKENS.find(x => !taken.has(x)); out[p] = t; taken.add(t); }
    return out;
  }
  function start(o = {}) {
    let seats = o.seats | 0; if (seats < 2 || seats > 4) seats = 2;
    const prev = o.prev || null;
    let seed = o.seed >>> 0;
    if (!seed) { try { seed = crypto.getRandomValues(new Uint32Array(1))[0] >>> 0; } catch (e) { seed = (Math.random() * 4294967296) >>> 0; } }
    if (!seed) seed = 1;
    const scratch = { seed };
    const draw = () => pull(scratch);
    let first = o.first >= 0 && o.first < seats ? o.first : draw().x % seats;
    if (prev && (o.first !== 0 && o.first !== 1 && o.first !== 2 && o.first !== 3)) {
      if (prev.win >= 0 && prev.win < seats) first = (prev.win + 1) % seats;
      else if (prev.win === 4) first = ((prev.first || 0) + 1) % seats;
    }
    const who = Array.from({ length: seats }, (_, i) => (o.who && (o.who[i] === 'easy' || o.who[i] === 'normal' || o.who[i] === 'hard') ? o.who[i] : null));
    let deck = shuffle(CARDS.map((_, i) => i), scratch);
    let dreamDeck = shuffle(DREAMS.map((_, i) => i), scratch);
    const dreams = Array.from({ length: seats }, () => []);
    for (let p = 0; p < seats; p++) for (let k = 0; k < 3; k++) dreams[p].push(dreamDeck.pop());
    const max = o.turns >= 8 && o.turns <= 80 ? o.turns | 0 : K.turns;
    return {
      by: 1, f: FORMAT, v: (prev ? prev.v : 0) + 1, g: (prev ? prev.g : 0) + 1,
      seats, who, tok: tokensFor(o, seats), host: o.by >= 0 && o.by < seats ? o.by : null,
      first, turn: first, ph: 'hobby', t: 0, spun: Array(seats).fill(0), max, seed: scratch.seed,
      at: Array(seats).fill(0),
      coins: Array.from({ length: seats }, (_, p) => K.coins + (p === first ? 0 : K.late)),
      hearts: Array(seats).fill(K.hearts),
      hobby: Array(seats).fill(null), study: Array(seats).fill(null), job: Array(seats).fill(null), home: Array(seats).fill(null), life: Array(seats).fill(null),
      prize: { bike: -1, bakery: -1, umbrella: -1 },
      dreams, dreamDeck, dreamDiscard: [], deck, used: [], basket: 0,
      hobbyHits: Array(seats).fill(0), helped: Array(seats).fill(0), guestAt: Array(seats).fill(-1),
      freeBump: Array(seats).fill(false), freeSwap: Array(seats).fill(false), starUsed: Array(seats).fill(false),
      face: null, nudges: 0, busy: null, offer: null, done: Array(seats).fill(false), out: Array(seats).fill(false),
      winners: [], scores: null, win: -1, why: '', ev: { k: 'new', p: first, s: [] }
    };
  }
  const ok = m => !!m && m.by === 1 && m.f >= 1 && m.f <= FORMAT && typeof m.v === 'number' && typeof m.seed === 'number' && Array.isArray(m.at) && Array.isArray(m.coins) && Array.isArray(m.dreams) && Array.isArray(m.deck) && !!m.ev && m.seats >= 2 && m.seats <= 4;
  const fix = m => { if (m && m.by === 1 && m.f < FORMAT) m.f = FORMAT; return m; };

  return {
    FORMAT, K, TOKENS, HOBBIES, CHAPTERS, FORKS, PICKS, PAT, DREAMS, CARDS,
    roll, walk, spot, kindOf, place, prizeId, chapterOf, met, score, legal, why, play, start, ok, fix, copy
  };
})();
if (typeof module !== 'undefined') module.exports = BY;
