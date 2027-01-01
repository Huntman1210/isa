// ak_rules.js  the rules of Akin!, nothing else: no screen, no clock, no network. One object: AK. How to use it: src/boards/rules/AKIN.md
// Players are 0 and 1, steps are 0..23 along the way, and the way passes the Middle three times (0, 8, 16). A table S is plain data (it travels between the two phones as JSON).
// AK.play(S, me, move) gives back a NEW table with v + 1 and S.ev = what just happened, step by step. A move that is not allowed gives null.
var AK = (() => {
  const FORMAT = 2;   // 1 = the game of 2026 with colour groups and a money pot. fix() turns such a table into one of these
  // ---- the numbers of the game (tuned with src/boards/rules/fair_ak.js)
  const K = {
    cash: 90, second: [3, 7, 7], // what each player starts with, and what the one who starts second gets on top (Short, Normal, Long)
    per: 2,                      // the Middle pays this much for every place you own, each time you pass or land there
    rent: [.2, .4, .7, 1],       // what a visitor pays, as a share of the price: no level, one, two, three
    row: 3,                      // places of yours that follow each other on the way make a row: rent times 2, times 3 at most
    build: .5,                   // one level costs this share of the price
    mine: 1.25,                  // Mine! costs this many times the price
    ride: 4,                     // a ride to any place
    rounds: [10, 16, 24],        // Short, Normal, Long
    good: 8, thanks: 6, day: 2, more: 3   // the cards
  };
  const LENGTHS = [{ id: 'short', n: 'Short' }, { id: 'normal', n: 'Normal' }, { id: 'long', n: 'Long' }], TOKENS = ['ring', 'knot', 'cone', 'cube'];
  const P = (n, price) => ({ k: 'place', n, price }), M = { k: 'mid', n: 'Middle', price: 0 }, C = { k: 'card', n: 'Cards', price: 0 }, R = { k: 'ride', n: 'Ride', price: 0 };
  const STOPS = [
    M, P('Bakery', 10), C, P('Florist', 16), P('Barber', 22), P('Tailor', 18), R, P('Books', 12),
    M, P('Records', 14), C, P('Printer', 22), P('Potter', 30), P('Cafe', 24), C, P('Clocks', 16),
    M, P('Piano', 18), R, P('Darkroom', 28), P('Library', 40), P('Workshop', 30), C, P('Studio', 20)
  ];
  const N = STOPS.length, PLACES = STOPS.map((s, i) => s.k === 'place' ? i : -1).filter(i => i >= 0);
  // the cards: two lie open on the table, whoever lands on Cards takes one of them. n = how many of it are in the deck
  const CARDS = [
    ['good', 'Good week', `Collect ${K.good}.`, 2], ['thanks', 'A favor returned', `The other player pays you ${K.thanks}.`, 2], ['day', 'Rent day', `Collect ${K.day} for every place you own.`, 2],
    ['half', 'Discount', 'Your next level costs half.', 2], ['ride', 'Free ride', 'Go to any place, no fare.', 2], ['guest', 'Guest pass', 'The next rent you owe costs nothing.', 2],
    ['twice', 'Full house', 'The next rent you collect counts double.', 1], ['level', 'Free level', 'One level on a place of yours, for free.', 1], ['again', 'One more turn', 'You play again right away.', 1], ['more', 'Shortcut', `Walk ${K.more} more steps.`, 1]
  ].map(([id, n, text, x]) => ({ id, n, text, x })), DECK = CARDS.flatMap((c, i) => Array(c.x).fill(i));

  // ---- small helpers
  const other = p => 1 - p, copy = S => JSON.parse(JSON.stringify(S)), rand = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296; } catch (e) { return Math.random(); } };
  const seeded = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const level = (S, i) => S.b[i].length, places = (S, p) => PLACES.filter(i => S.own[i] === p), paid = (S, i) => S.b[i].reduce((a, c) => a + c, 0);
  // how many places in a row, i among them, belong to who (the way is a loop, and steps that are not for sale do not break a row). own = another list of owners, to look ahead
  const rowOf = (own, i, who = own[i]) => { const k = PLACES.indexOf(i), m = PLACES.length; let n = 1; for (const d of [1, m - 1]) for (let j = (k + d) % m; own[PLACES[j]] === who && n < m; j = (j + d) % m) n++; return Math.min(n, m); };
  const times = (S, i) => S.own[i] < 0 ? 1 : Math.min(rowOf(S.own, i), K.row), rentAt = (i, lvl, x = 1) => Math.max(1, Math.round(STOPS[i].price * K.rent[lvl])) * x, rent = (S, i) => rentAt(i, level(S, i), times(S, i));
  const price1 = i => Math.round(STOPS[i].price * K.build), cost = (S, p, i) => S.half[p] ? Math.ceil(price1(i) / 2) : price1(i), minePrice = (S, i) => Math.round(STOPS[i].price * K.mine);
  const worth = (S, p) => S.cash[p] + PLACES.reduce((n, i) => n + (S.own[i] === p ? STOPS[i].price + paid(S, i) : 0), 0), round = S => Math.min(Math.floor(S.t / 2) + 1, S.lim);
  const canBuild = (S, p, i) => S.own[i] === p && level(S, i) < 3 && S.cash[p] >= cost(S, p, i), canMine = (S, p, i) => S.own[i] === other(p) && !level(S, i) && S.cash[p] >= minePrice(S, i);
  // what waits on step i for p, before going there: for the board and for the computer player. n = coins
  const what = (S, p, i) => { const s = STOPS[i]; return s.k !== 'place' ? { k: s.k, n: s.k === 'mid' ? K.per * places(S, p).length : 0 } : S.own[i] === p ? { k: 'own', n: 0 } : S.own[i] < 0 ? { k: S.cash[p] >= s.price ? 'buy' : 'short', n: s.price } : { k: 'pay', n: S.guest[p] ? 0 : rent(S, i) * (S.twice[other(p)] ? 2 : 1) }; };

  // ---- a new game. prev = the table before (its v and g count on, and the one who lost starts)
  function start(o = {}) {
    const prev = o.prev || null, rnd = o.rnd || (o.seed === undefined ? rand : seeded(o.seed)); let len = typeof o.length === 'number' ? o.length : LENGTHS.findIndex(l => l.id === o.length); if (![0, 1, 2].includes(len)) len = 1;
    const first = o.first === 0 || o.first === 1 ? o.first : !prev ? (rnd() < .5 ? 0 : 1) : prev.win === 0 || prev.win === 1 ? other(prev.win) : other(prev.first);
    const tok = [0, 1].map(p => o.tok && TOKENS.includes(o.tok[p]) ? o.tok[p] : null), keep = o.by === 1 ? 1 : 0;   // two wishes for the same piece: the one who pressed Start keeps it
    if (tok[0] && tok[0] === tok[1]) tok[other(keep)] = null; for (const p of [0, 1]) if (!tok[p]) tok[p] = TOKENS.find(t => !tok.includes(t));
    const deck = shuffle([...DECK], rnd), two = [deck.pop()]; two.push(deck.splice(deck.findIndex(c => c !== two[0]), 1)[0]);
    return { ak: 1, f: FORMAT, v: (prev ? prev.v : 0) + 1, g: (prev ? prev.g : 0) + 1, len, lim: K.rounds[len], tok, first, turn: first, ph: 'roll', t: 0, more: 0, d: null, pos: [0, 0], cash: [0, 1].map(p => K.cash + (p === first ? 0 : K.second[len])), own: Array(N).fill(-1), b: Array.from({ length: N }, () => []), half: [0, 0], guest: [0, 0], twice: [0, 0], two, deck, win: -1, why: '', ev: { k: 'new', p: first, s: [] } };
  }
  const tell = (S, e) => { e.cash = [...S.cash]; S.ev.s.push(e); };   // a step that moves money also says what everybody has after it
  const over = (S, win, why) => { S.win = win; S.why = why; S.ph = 'end'; S.ev.s.push({ t: 'end', win, why, worth: [worth(S, 0), worth(S, 1)] }); return S; };
  // the step is finished: once more, or it is the other player's turn, or the last round is over
  function done(S) {
    const p = S.turn, E = S.ev.s; S.d = null;
    if (S.more) { S.more = 0; S.ph = 'roll'; E.push({ t: 'again', p }); return S; }
    S.t++; if (S.t >= 2 * S.lim) { const a = worth(S, 0), b = worth(S, 1); return over(S, a > b ? 0 : b > a ? 1 : 2, 'rounds'); }
    S.turn = (S.first + S.t) % 2; S.ph = 'roll'; E.push({ t: 'turn', p: S.turn, round: round(S) }); return S;
  }
  // cannot pay: levels go back to the bank for half of what they cost (cheapest first), then places. Whoever still cannot pay it all is let off the rest: nobody ever drops out
  function sell(S, p, need) {
    const top = i => S.b[i][S.b[i].length - 1];
    while (S.cash[p] < need) {
      const built = places(S, p).filter(i => level(S, i)).sort((a, b) => top(a) - top(b) || a - b);
      if (built.length) { const i = built[0], n = Math.ceil(S.b[i].pop() / 2); S.cash[p] += n; tell(S, { t: 'sell', p, i, what: 'level', level: level(S, i), n }); continue; }
      const land = places(S, p).sort((a, b) => STOPS[a].price - STOPS[b].price || a - b); if (!land.length) break;
      const i = land[0], n = Math.ceil(STOPS[i].price / 2); S.own[i] = -1; S.cash[p] += n; tell(S, { t: 'sell', p, i, what: 'place', level: 0, n });
    }
  }
  function pay(S, p, to, n, why, i) { if (S.cash[p] < n) sell(S, p, n); const m = Math.min(n, S.cash[p]), e = { t: 'pay', p, to, n: m, why, i }; if (m < n) e.owe = n; S.cash[p] -= m; if (to !== 'bank') S.cash[to] += m; tell(S, e); }
  const get = (S, p, n, why) => { S.cash[p] += n; tell(S, { t: 'get', p, n, why }); };
  // move the piece. how: 'walk' (step by step; reaching or passing the Middle pays) or 'ride' (straight there)
  function go(S, p, to, how) {
    const from = S.pos[p], path = []; if (how === 'walk') for (let i = from; i !== to;) path.push(i = (i + 1) % N); else path.push(to);
    S.pos[p] = to; S.ev.s.push({ t: 'go', p, from, to, path, how }); const n = K.per * places(S, p).length; if (how === 'walk' && n && path.some(i => STOPS[i].k === 'mid')) { S.cash[p] += n; tell(S, { t: 'payday', p, n, i: path.find(i => STOPS[i].k === 'mid') }); }
  }
  // p has arrived
  function land(S, p) {
    const i = S.pos[p], st = STOPS[i], q = other(p), E = S.ev.s;
    if (st.k === 'card') { S.ph = 'card'; return S; } if (st.k === 'ride') { if (S.cash[p] >= K.ride) { S.ph = 'ride'; return S; } E.push({ t: 'cannot', p, i, what: 'ride', n: K.ride }); }
    if (st.k === 'place' && S.own[i] < 0) { if (S.cash[p] >= st.price) { S.ph = 'buy'; return S; } E.push({ t: 'cannot', p, i, what: 'buy', n: st.price }); }
    if (st.k === 'place' && S.own[i] === q) {
      if (S.guest[p]) { S.guest[p]--; E.push({ t: 'guest', p, i }); } else { const x = S.twice[q] ? 2 : 1; if (S.twice[q]) S.twice[q]--; pay(S, p, q, rent(S, i) * x, 'rent', i); }
      if (canMine(S, p, i)) { S.ph = 'mine'; return S; }
    }
    return done(S);
  }
  function take(S, p, c, rnd) {   // the open card c goes to p, a new one takes its place
    const id = CARDS[S.two[c]].id, was = S.two[c]; if (!S.deck.some(x => x !== S.two[1 - c])) S.deck = shuffle([...DECK], rnd);   // nothing new left: shuffle again
    let k = S.deck.length - 1; while (S.deck[k] === S.two[1 - c]) k--; S.two[c] = S.deck.splice(k, 1)[0]; S.ev.s.push({ t: 'card', p, c, id, card: was, next: S.two[c], i: S.pos[p] });
    if (id === 'good') get(S, p, K.good, 'card'); if (id === 'thanks') pay(S, other(p), p, K.thanks, 'card', S.pos[p]); if (id === 'day') get(S, p, K.day * places(S, p).length, 'card');
    if (id === 'half' || id === 'guest' || id === 'twice') { S[id][p] = (S[id][p] | 0) + 1;   /* a second one of the same kind waits its turn */ S.ev.s.push({ t: 'keep', p, id }); } if (id === 'again') S.more = 1;
    if (id === 'ride') { S.ph = 'free'; return S; } if (id === 'level') { if (places(S, p).some(i => level(S, i) < 3)) { S.ph = 'level'; return S; } S.ev.s.push({ t: 'nothing', p, id }); }
    if (id === 'more') { go(S, p, (S.pos[p] + K.more) % N, 'walk'); return land(S, p); }
    return done(S);
  }

  // ---- the moves p may make now. Each one can be handed to play() as it is. (Giving up, { m: 'leave' }, is always allowed and not in the list)
  function can(S, p) {
    if (!S || S.win >= 0 || S.turn !== p) return []; const i = S.pos[p];
    if (S.ph === 'roll') return [{ m: 'roll' }, ...PLACES.filter(j => canBuild(S, p, j)).map(j => ({ m: 'build', i: j, n: cost(S, p, j) }))];
    if (S.ph === 'walk') return [0, 1].map(k => ({ m: 'walk', c: k, d: S.d[k], i: (i + S.d[k]) % N, n: S.d[1 - k] }));   // walk one die, the other one pays n
    if (S.ph === 'buy') return [{ m: 'buy', i, n: STOPS[i].price }, { m: 'pass' }]; if (S.ph === 'mine') return [{ m: 'mine', i, n: minePrice(S, i) }, { m: 'no' }];
    if (S.ph === 'card') return [0, 1].map(k => ({ m: 'card', c: k, id: CARDS[S.two[k]].id })); if (S.ph === 'level') return PLACES.filter(j => S.own[j] === p && level(S, j) < 3).map(j => ({ m: 'level', i: j }));
    if (S.ph === 'ride' || S.ph === 'free') return [...PLACES.filter(j => S.own[j] !== p).map(j => ({ m: 'ride', i: j, n: S.ph === 'ride' ? K.ride : 0 })), { m: 'stay' }]; return [];
  }
  function play(S, p, move, rnd = rand) {
    if (!S || !move || S.win >= 0 || (p !== 0 && p !== 1)) return null; const m = move.m;
    const x = m === 'leave' ? move : can(S, p).find(a => a.m === m && (a.i === undefined || a.m === 'buy' || a.m === 'mine' || a.m === 'walk' || a.i === move.i) && (a.c === undefined || a.c === move.c)); if (!x) return null;
    S = copy(S); S.v++; S.ev = { k: m, p, s: [] }; const i = S.pos[p], E = S.ev.s;
    if (m === 'leave') { E.push({ t: 'leave', p }); return over(S, other(p), 'left'); }
    if (m === 'roll') { const d = S.d = [1 + Math.floor(rnd() * 6), 1 + Math.floor(rnd() * 6)], pair = d[0] === d[1]; E.push({ t: 'dice', p, d, pair }); if (!pair) { S.ph = 'walk'; return S; } get(S, p, 2 * d[0], 'pair'); go(S, p, (i + d[0]) % N, 'walk'); return land(S, p); }   // a pair: no choice, but both dice pay
    if (m === 'walk') { get(S, p, x.n, 'die'); go(S, p, x.i, 'walk'); return land(S, p); }
    if (m === 'build') { if (S.half[p]) S.half[p]--; pay(S, p, 'bank', x.n, 'build', x.i); S.b[x.i].push(price1(x.i)); E.push({ t: 'built', p, i: x.i, level: level(S, x.i) }); return S; }
    if (m === 'level') { S.b[x.i].push(price1(x.i)); E.push({ t: 'built', p, i: x.i, level: level(S, x.i), free: 1 }); }
    if (m === 'buy' || m === 'mine') { const from = S.own[i]; pay(S, p, m === 'buy' ? 'bank' : other(p), x.n, m, i); S.own[i] = p; E.push({ t: 'own', p, i, from, row: Math.min(rowOf(S.own, i), K.row) }); }
    if (m === 'card') return take(S, p, x.c, rnd); if (m === 'ride') { if (x.n) pay(S, p, 'bank', x.n, 'ride', i); go(S, p, x.i, 'ride'); return land(S, p); }
    return done(S);   // also for pass, no and stay
  }

  // ---- saved and sent tables: is this one of ours, and bring an older one up to date (changes m itself; both phones get exactly the same)
  const ok = m => !!m && m.ak === 1 && m.f >= 1 && m.f <= FORMAT && typeof m.v === 'number' && Array.isArray(m.pos) && Array.isArray(m.own) && m.own.length === N && Array.isArray(m.b) && Array.isArray(m.deck) && !!m.ev;
  const OLD = [1, 2, 4, 6, 7, 9, 11, 13, 14, 16, 17, 19, 21, 22, 23];   // where the 15 places lay in format 1
  function fix(m) {
    if (!m || m.ak !== 1 || m.f >= FORMAT) return m; const own = Array(N).fill(-1), b = Array.from({ length: N }, () => []), n = start({ seed: m.v * 131 + m.g, length: m.len, first: m.first });
    OLD.forEach((o, k) => { own[PLACES[k]] = m.own[o]; b[PLACES[k]] = m.b[o].map(() => price1(PLACES[k])); }); const cash = m.cash.map(c => Math.round(c * K.cash / 1500)), end = m.win >= 0;
    const keep = { v: m.v, g: m.g, win: m.win, why: m.why === 'broke' ? 'rounds' : m.why, turn: m.turn, ph: end ? 'end' : 'roll', own, b, cash, pos: m.pos, half: (m.half || [0, 0]).map(x => +x || 0), ev: { k: 'old', p: m.turn, s: end ? [{ t: 'end', win: m.win, why: m.why, worth: [0, 0] }] : [] } };
    let t = Math.min(m.t, 2 * n.lim - 6); if ((m.first + t) % 2 !== m.turn) t++; for (const k in m) delete m[k]; Object.assign(m, n, keep, { t: Math.max(0, t) }); if (end) m.ev.s[0].worth = [worth(m, 0), worth(m, 1)]; return m;
  }

  return { FORMAT, K, STOPS, LENGTHS, TOKENS, CARDS, DECK, PLACES, N, other, copy, seeded, level, rowOf, times, rent, rentAt, cost, minePrice, paid, worth, round, places, what, start, can, play, ok, fix };
})();
if (typeof module !== 'undefined') module.exports = AK;
