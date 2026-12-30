// ak_rules.js  the rules of Akin!, nothing else: no screen, no clock, no network. One object: AK. How to use it: src/akin/RULES_API.md
// Players are 0 and 1, stops are 0..23 around the loop. A table S is plain data (it travels between the two phones as JSON).
// AK.play(S, me, move) gives back a NEW table with v + 1 and S.ev = what just happened, step by step. A move that is not allowed gives null.
var AK = (() => {
  const FORMAT = 1;   // raise it when the fields of a table change, and teach fix() to bring an older table up to date
  // ---- the numbers of the game (tuned with src/akin/rules/fair.js)
  const K = {
    cash: 1500,                  // what each player starts with
    second: 100,                   // the one who starts second gets this much more, because going first is worth something
    payday: 200, drop: 50,       // for passing or landing on Home Port, and what the bank drops into the pot each time
    pot0: 100,                   // the pot at the start of a game
    market: 100, sail: 50,       // market fee and ferry fare (both go into the pot)
    rent: [.10, .35, .90, 2.00],   // rent as a share of the price: empty, Hut, Villa, Resort
    whole: 3,                    // ... times this when the owner has the whole group
    build: .6,                   // one building level costs this share of the price
    mine: 1.25,                  // Mine! costs this many times the price
    extra: 2,                    // extra rolls for doubles in one turn, at most
    rounds: [12, 20, 0],         // Short, Normal, Long (0 = until one is broke)
    cap: 100,                    // safety stop for Long: after this many rounds the richer one wins
    chest: 200, concert: 80, treat: 60, lantern: 100, feast: 100, hop: 3, stand: 120, roof: 40, bottle: 150, paint: 120, harvest: 30   // the luck cards
  };
  const LENGTHS = [{ id: 'short', n: 'Short' }, { id: 'normal', n: 'Normal' }, { id: 'long', n: 'Long' }];
  const GROUPS = [{ n: 'Pebble Isles', color: '#55627A' }, { n: 'Orchard Isles', color: '#5DB24A' }, { n: 'Harbor Towns', color: '#17A398' }, { n: 'High Isles', color: '#2F5FD0' }, { n: 'Crown Isles', color: '#8E6BD9' }];
  const LEVELS = ['Empty', 'Hut', 'Villa', 'Resort'], TOKENS = ['boat', 'balloon', 'plane', 'duck'];
  const P = (n, g, price, pic) => ({ k: 'place', n, g, price, pic }), X = (k, n, pic) => ({ k, n, g: -1, price: 0, pic: pic || k });
  const STOPS = [
    X('home', 'Home Port'), P('Tidepool Cove', 0, 100, 'tidepool'), P('Driftwood Beach', 0, 110, 'driftwood'), X('luck', 'Lucky Shell', 'shell'), P('Kite Hill', 0, 120, 'kite'), X('market', 'Market'),
    P('Lemon Grove', 1, 160, 'lemon'), P('Mill Pond', 1, 170, 'mill'), X('ferry', 'Ferry'), P('Honey Farm', 1, 180, 'honey'), X('luck', 'Lucky Shell', 'shell'), P('Lantern Quay', 2, 220, 'lantern'),
    X('pot', 'Treasure Pot'), P('Clocktower Square', 2, 230, 'clock'), P('Old Lighthouse', 2, 240, 'light'), X('storm', 'Storm'), P('Cloud Terrace', 3, 280, 'cloud'), P('Pine Lodge', 3, 290, 'pine'),
    X('luck', 'Lucky Shell', 'shell'), P('Waterfall Garden', 3, 300, 'waterfall'), X('ferry', 'Ferry'), P('Pearl Lagoon', 4, 350, 'pearl'), P('Sunset Palace', 4, 370, 'palace'), P('Star Observatory', 4, 400, 'star')
  ];
  const N = STOPS.length, PLACES = STOPS.map((s, i) => s.k === 'place' ? i : -1).filter(i => i >= 0), STORM = STOPS.findIndex(s => s.k === 'storm');
  // the 16 luck cards. lines: what happens in the story, and what it does. text: both in one
  const CARDS = [
    ['chest', 'Drifting chest', 'A chest full of coins washes up on your beach.', `Collect ${K.chest}.`],
    ['concert', 'Beach concert', 'Your song is the hit of the evening.', `The other player pays you ${K.concert}.`],
    ['treat', 'Ice cream for two', 'It is a hot day, and this one is on you.', `Pay the other player ${K.treat}.`],
    ['lantern', 'Lantern night', 'Paper lanterns float over all the islands.', `You both collect ${K.lantern}.`],
    ['feast', 'Harbor feast', 'Everybody brings a dish. You bring the big one.', `Put ${K.feast} into the pot.`],
    ['wind', 'Tailwind', 'A warm wind pushes you along.', `Move ${K.hop} stops ahead.`],
    ['map', 'Map upside down', 'Oops, that was the wrong way.', `Move ${K.hop} stops back.`],
    ['ticket', 'Free ferry ticket', 'A kind captain waves you aboard.', 'Sail to any place for free.'],
    ['stand', 'Lemonade stand', 'Sold out before noon!', `Collect ${K.stand}.`],
    ['roof', 'Leaky roofs', 'The rain drips into every teapot.', `Put ${K.roof} into the pot for each building level you own.`],
    ['squall', 'Sudden squall', 'The wind carries you off.', 'Go to the Storm and miss your next turn.'],
    ['sale', 'Half-price planks', 'The carpenter is in a good mood.', 'Your next building costs half.'],
    ['bottle', 'Message in a bottle', 'An old thank-you note, with coins inside.', `Collect ${K.bottle}.`],
    ['paint', 'Fresh paint', 'The old bridge needs a new coat.', `Put ${K.paint} into the pot.`],
    ['bread', 'Smell of fresh bread', 'Somebody is baking at home.', 'Go to Home Port and collect your payday.'],
    ['harvest', 'Big harvest', 'The trees are heavy with fruit.', `Collect ${K.harvest} for every place you own.`]
  ].map(([id, n, a, b]) => ({ id, n, lines: [a, b], text: a + ' ' + b, pic: id }));

  // ---- small helpers
  const other = p => 1 - p, copy = S => JSON.parse(JSON.stringify(S)), r5 = x => Math.round(x / 5) * 5;
  const rand = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296; } catch (e) { return Math.random(); } };
  const seeded = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const level = (S, i) => S.b[i].length;                                            // 0 empty, 1 Hut, 2 Villa, 3 Resort
  const mates = i => PLACES.filter(j => STOPS[j].g === STOPS[i].g);                 // the three places of its group
  const full = (S, i) => S.own[i] >= 0 && mates(i).every(j => S.own[j] === S.own[i]);   // its owner has the whole group
  const rentAt = (i, lvl, whole) => r5(STOPS[i].price * K.rent[lvl]) * (whole ? K.whole : 1);
  const rent = (S, i) => rentAt(i, level(S, i), full(S, i));                        // what a visitor pays there right now
  const price1 = i => r5(STOPS[i].price * K.build);                                 // one building level, full price
  const cost = (S, p, i) => S.half[p] ? r5(price1(i) / 2) : price1(i);              // ... for this player right now (half-price planks)
    const paid = (S, i) => S.b[i].reduce((a, c) => a + c, 0);                         // what was paid for the buildings on a place
  const minePrice = (S, i) => r5(STOPS[i].price * K.mine);
  const worth = (S, p) => S.cash[p] + PLACES.reduce((n, i) => n + (S.own[i] === p ? STOPS[i].price + paid(S, i) : 0), 0);
  const round = S => Math.min(Math.floor(S.t / 2) + 1, S.lim);                      // the round being played, 1.. (a round = both players had a turn)
  const places = (S, p) => PLACES.filter(i => S.own[i] === p);
  const safe = (S, i) => level(S, i) > 0 || full(S, i);                             // a building or a whole group protects a place from Mine!
  const canBuild = (S, p, i) => STOPS[i].k === 'place' && S.own[i] === p && level(S, i) < 3 && S.cash[p] >= cost(S, p, i);
  const canMine = (S, p, i) => STOPS[i].k === 'place' && S.own[i] === other(p) && !safe(S, i) && S.cash[p] >= minePrice(S, i);

  // ---- a new game. prev = the table before (its v and g count on, and the one who lost starts)
  function start(o = {}) {
    const prev = o.prev || null, rnd = o.rnd || (o.seed === undefined ? rand : seeded(o.seed)); let len = typeof o.length === 'number' ? o.length : LENGTHS.findIndex(l => l.id === o.length); if (![0, 1, 2].includes(len)) len = 1;
    const first = o.first === 0 || o.first === 1 ? o.first : !prev ? (rnd() < .5 ? 0 : 1) : prev.win === 0 || prev.win === 1 ? other(prev.win) : other(prev.first);
    const tok = [0, 1].map(p => o.tok && TOKENS.includes(o.tok[p]) ? o.tok[p] : null), keep = o.by === 1 ? 1 : 0;   // two wishes for the same token: the one who pressed Start keeps it
    if (tok[0] && tok[0] === tok[1]) tok[other(keep)] = null; for (const p of [0, 1]) if (!tok[p]) tok[p] = TOKENS.find(t => !tok.includes(t));
    return {
      ak: 1, f: FORMAT, v: (prev ? prev.v : 0) + 1, g: (prev ? prev.g : 0) + 1, len, lim: K.rounds[len] || K.cap, tok, first, turn: first, ph: 'roll', t: 0, more: 0, d: null,
      pos: [0, 0], cash: [0, 1].map(p => K.cash + (p === first ? 0 : K.second)), pot: K.pot0, own: Array(N).fill(-1), b: Array.from({ length: N }, () => []), skip: [0, 0], half: [false, false],
      deck: shuffle([...CARDS.keys()], rnd), win: -1, why: '', ev: { k: 'new', p: first, s: [] }
    };
  }
  const tell = (S, e) => { e.cash = [...S.cash]; e.pot = S.pot; S.ev.s.push(e); };   // a step that moves money also says what everybody has after it
  const over = (S, win, why) => { S.win = win; S.why = why; S.ph = 'end'; S.ev.s.push({ t: 'end', win, why, worth: [worth(S, 0), worth(S, 1)] }); return S; };

  // the stop is finished: roll again after doubles, or it is the other player's turn (a stranded player misses it)
  function done(S) {
    if (S.win >= 0) return S; const p = S.turn, E = S.ev.s;
    if (S.d && S.d[0] === S.d[1] && S.more < K.extra && !S.skip[p]) { S.more++; S.ph = 'roll'; E.push({ t: 'again', p }); return S; }
    S.more = 0; S.t++;
    for (;;) {
      if (S.t >= 2 * S.lim) { const a = worth(S, 0), b = worth(S, 1); return over(S, a > b ? 0 : b > a ? 1 : 2, 'rounds'); }
      const q = (S.first + S.t) % 2; if (!S.skip[q]) { S.turn = q; S.ph = 'roll'; E.push({ t: 'turn', p: q, round: round(S) }); return S; }
      S.skip[q] = 0; E.push({ t: 'skip', p: q, i: S.pos[q] }); S.t++;
    }
  }
  // cannot pay: the game sells building levels (cheapest first), then places (cheapest first), back to the bank for half of what they cost
  function sell(S, p, need) {
    const top = i => S.b[i][S.b[i].length - 1];
    while (S.cash[p] < need) {
      const built = places(S, p).filter(i => level(S, i) > 0).sort((a, b) => top(a) - top(b) || a - b);
      if (built.length) { const i = built[0], n = Math.floor(S.b[i].pop() / 10) * 5; S.cash[p] += n; tell(S, { t: 'sell', p, i, what: 'level', level: level(S, i), n }); continue; }
      const land = places(S, p).sort((a, b) => STOPS[a].price - STOPS[b].price || a - b); if (!land.length) break;
      const i = land[0], n = Math.floor(STOPS[i].price / 10) * 5; S.own[i] = -1; S.cash[p] += n; tell(S, { t: 'sell', p, i, what: 'place', level: 0, n });
    }
  }
  // p pays n to the other player (0 or 1), to 'pot' or to 'bank'. false = could not pay it all: p is broke and the game is over
  function pay(S, p, to, n, why, i) {
    if (S.cash[p] < n) sell(S, p, n);
    const m = Math.min(n, S.cash[p]), e = { t: 'pay', p, to, n: m, why, i }; if (m < n) e.owe = n;
    S.cash[p] -= m; if (to === 'pot') S.pot += m; else if (to !== 'bank') S.cash[to] += m; tell(S, e);
    if (m < n) { S.ev.s.push({ t: 'broke', p }); over(S, other(p), 'broke'); return false; }
    return true;
  }
  const get = (S, p, n, why) => { S.cash[p] += n; tell(S, { t: 'get', p, n, why }); };
  // move the token. how: 'walk' (forward, stop by stop), 'back', 'jump' (a card puts it there), 'sail'. Reaching or passing Home Port pays the payday, a ferry never does
  function go(S, p, to, how) {
    const from = S.pos[p], path = []; if (how === 'walk' || how === 'back') for (let i = from; i !== to;) path.push(i = (i + (how === 'walk' ? 1 : N - 1)) % N); else path.push(to);
    S.pos[p] = to; S.ev.s.push({ t: 'go', p, from, to, path, how });
    if (how !== 'sail' && (to === 0 || (how === 'walk' && to < from))) { S.cash[p] += K.payday; S.pot += K.drop; tell(S, { t: 'payday', p, n: K.payday, drop: K.drop }); }
  }
  function card(S, p, rnd) {
    if (!S.deck.length) S.deck = shuffle([...CARDS.keys()], rnd);
    const c = S.deck.pop(), q = other(p), id = CARDS[c].id, i = S.pos[p]; S.ev.s.push({ t: 'card', p, c, id, i });
    if (id === 'chest' || id === 'stand' || id === 'bottle') get(S, p, K[id], 'card');
    if (id === 'lantern') { get(S, p, K.lantern, 'card'); get(S, q, K.lantern, 'card'); }
    if (id === 'harvest') { const n = K.harvest * places(S, p).length; if (n) get(S, p, n, 'card'); else S.ev.s.push({ t: 'nothing', p, id }); }
    if (id === 'concert' && !pay(S, q, p, K.concert, 'card', i)) return S;
    if (id === 'treat' && !pay(S, p, q, K.treat, 'card', i)) return S;
    if ((id === 'feast' || id === 'paint') && !pay(S, p, 'pot', K[id], 'card', i)) return S;
    if (id === 'roof') { const n = K.roof * places(S, p).reduce((a, j) => a + level(S, j), 0); if (!n) S.ev.s.push({ t: 'nothing', p, id }); else if (!pay(S, p, 'pot', n, 'card', i)) return S; }
    if (id === 'sale') { S.half[p] = true; S.ev.s.push({ t: 'half', p }); }
    if (id === 'ticket') { S.ph = 'ticket'; return S; }
    if (id === 'wind') { go(S, p, (i + K.hop) % N, 'walk'); return land(S, p, 'card', rnd); }
    if (id === 'map') { go(S, p, (i - K.hop + N) % N, 'back'); return land(S, p, 'card', rnd); }
    if (id === 'squall') { go(S, p, STORM, 'jump'); return land(S, p, 'card', rnd); }
    if (id === 'bread') { go(S, p, 0, 'jump'); return land(S, p, 'card', rnd); }
    return done(S);
  }
  // p has arrived on a stop. how: 'dice', 'card' (a card moved the token: it never turns over another card) or 'sail'
  function land(S, p, how, rnd) {
    const i = S.pos[p], st = STOPS[i], q = other(p), E = S.ev.s;
    if (st.k === 'place') {
      if (S.own[i] < 0) { if (S.cash[p] >= st.price) { S.ph = 'buy'; return S; } E.push({ t: 'cannot', p, i, what: 'buy', n: st.price }); }
      else if (S.own[i] === q) { if (!pay(S, p, q, rent(S, i), 'rent', i)) return S; if (canMine(S, p, i)) { S.ph = 'mine'; return S; } }
    }
    if (st.k === 'luck' && how === 'dice') return card(S, p, rnd);
    if (st.k === 'market' && !pay(S, p, 'pot', K.market, 'market', i)) return S;
    if (st.k === 'pot') { const n = S.pot; S.cash[p] += n; S.pot = 0; tell(S, { t: 'pot', p, i, n }); }
    if (st.k === 'ferry') { if (S.cash[p] >= K.sail) { S.ph = 'ferry'; return S; } E.push({ t: 'cannot', p, i, what: 'sail', n: K.sail }); }
    if (st.k === 'storm') { S.skip[p] = 1; E.push({ t: 'storm', p, i }); }
    return done(S);
  }

  // ---- the moves p may make now. Each one can be handed to play() as it is. (Giving up, { m: 'leave' }, is always allowed and not in the list)
  function can(S, p) {
    if (!S || S.win >= 0 || S.turn !== p) return []; const i = S.pos[p];
    if (S.ph === 'roll') return [{ m: 'roll' }, ...PLACES.filter(j => canBuild(S, p, j)).map(j => ({ m: 'build', i: j, n: cost(S, p, j) }))];
    if (S.ph === 'buy') return [{ m: 'buy', i, n: STOPS[i].price }, { m: 'pass' }];
    if (S.ph === 'mine') return [{ m: 'mine', i, n: minePrice(S, i) }, { m: 'no' }];
    if (S.ph === 'ferry' || S.ph === 'ticket') return [...PLACES.map(j => ({ m: 'sail', i: j, n: S.ph === 'ferry' ? K.sail : 0 })), { m: 'stay' }];
    return [];
  }
  function play(S, p, move, rnd = rand) {
    if (!S || !move || S.win >= 0 || (p !== 0 && p !== 1)) return null; const m = move.m, q = other(p);
    const x = m === 'leave' ? move : can(S, p).find(a => a.m === m && ((m !== 'build' && m !== 'sail') || a.i === move.i)); if (!x) return null;
    S = copy(S); S.v++; S.ev = { k: m, p, s: [] }; const i = S.pos[p];
    if (m === 'leave') { S.ev.s.push({ t: 'leave', p }); return over(S, q, 'left'); }
    if (m === 'roll') { const d = S.d = [1 + Math.floor(rnd() * 6), 1 + Math.floor(rnd() * 6)]; S.ev.s.push({ t: 'dice', p, d, double: d[0] === d[1] }); go(S, p, (i + d[0] + d[1]) % N, 'walk'); return land(S, p, 'dice', rnd); }
    if (m === 'build') { S.half[p] = false; pay(S, p, 'bank', x.n, 'build', x.i); S.b[x.i].push(x.n); S.ev.s.push({ t: 'built', p, i: x.i, level: level(S, x.i) }); return S; }
    if (m === 'buy') { pay(S, p, 'bank', x.n, 'buy', i); S.own[i] = p; S.ev.s.push({ t: 'own', p, i, from: -1, whole: full(S, i) }); }
    if (m === 'mine') { pay(S, p, q, x.n, 'mine', i); S.own[i] = p; S.ev.s.push({ t: 'own', p, i, from: q, whole: full(S, i) }); }
    if (m === 'sail') { if (x.n) pay(S, p, 'pot', x.n, 'sail', i); go(S, p, x.i, 'sail'); return land(S, p, 'sail', rnd); }
    return done(S);   // also for pass, no and stay
  }

  // ---- saved and sent tables: is this one of ours, and bring an older one up to date (changes m itself)
  const ok = m => !!m && m.ak === 1 && m.f >= 1 && m.f <= FORMAT && typeof m.v === 'number' && Array.isArray(m.pos) && Array.isArray(m.own) && m.own.length === N && Array.isArray(m.b) && Array.isArray(m.deck) && !!m.ev;
  const fix = m => { if (m && m.ak === 1 && m.f < FORMAT) { /* format 1 -> 2 goes here */ m.f = FORMAT; } return m; };

  return { FORMAT, K, STOPS, GROUPS, LEVELS, LENGTHS, TOKENS, CARDS, PLACES, N, STORM, other, copy, seeded, level, mates, full, safe, rent, rentAt, cost, minePrice, paid, worth, round, places, start, can, play, ok, fix };
})();
if (typeof module !== 'undefined') module.exports = AK;
