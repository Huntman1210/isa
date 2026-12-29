// pw_rules.js  "Superpowers", the fourth way to play: Classic cards and rules plus one power for each player. Sits on top of rules.js and changes nothing there. window.PW; in node: require('./pw_rules.js')(require('rules.js'))
// Every use makes a power stronger and gives it one more light: level 1, 2, 3, and after the big one it starts small again. A new round starts at level 1.
// S.m is 3 and S.pw = { k: how often each player has used the power in this round, offer: the three powers each player may choose from, never the same one for both, id: the chosen ones ('' = not yet), lit: lights that are on, ice: frozen cards of each player, cold: for how many more of their turns, up: shield is up (its level), time: more turns before the other one moves, used: who used the power in this turn or -1, at: the move that was counted last }
(() => {
const make = R => {
  const { CARDS: C, COLORS, other, copy, topCard, give, shuffle, worth, goal } = R;
  // the numbers. need = lights, n = how much the power does at level 1, 2, 3. Found by thousands of simulated rounds, see balance.txt
  const LIST = [
    { id: 'fire', name: 'Fire', need: [4, 5, 6], n: [2, 3, 4] },            // cards of mine that burn
    { id: 'ice', name: 'Ice', need: [4, 5, 6], n: [3, 5, 7] },              // cards of theirs that freeze, never more than 7 at a time. One thaws in each of their turns, and until the last one is free their power is frozen too
    { id: 'lightning', name: 'Lightning', need: [3, 4, 5], n: [1, 2, 3] },  // cards of mine that strike into their hand
    { id: 'time', name: 'Time', need: [3, 4, 5], n: [2, 3, 5] },            // more cards before they move
    { id: 'mind', name: 'Mind', need: [3, 4, 5], n: [1, 2, 3] },            // cards to swap
    { id: 'shield', name: 'Shield', need: [3, 4, 5], n: [2, 3, 4] },        // cards the attacker draws on top
    { id: 'magnet', name: 'Magnet', need: [4, 5, 6], n: [1, 2, 3] },        // colors to throw off
    { id: 'portal', name: 'Portal', need: [3, 4, 5], n: [0, 1, 2] }];       // more cards to play after the trade
  // what it does at a level, in words
  function says(id, lv = 1) {
    const n = BY[id].n[lv - 1]; return { fire: `Burn ${n} of your cards`, ice: `Freeze ${n} of their cards and their power`, lightning: `Strike ${n === 1 ? 'one' : n} of your cards into their hand`, time: `Play ${n} more cards before they move`, mind: n === 1 ? 'See their hand and swap one card' : `See their hand and swap up to ${n} cards`, shield: 'The next attack bounces back' + (n ? ` and they draw ${n} more` : ''), magnet: n === 1 ? 'Throw off every card of one color' : `Throw off every card of ${n} colors`, portal: 'You two trade hands' + (n ? `, then you play ${n} more` : '') }[id];
  }
  const MODE = 3, TOP = 3, COLD = 7, BY = Object.fromEntries(LIST.map(x => [x.id, x])), num = v => /^\d$/.test(v);
  const level = (S, p) => 1 + ((S.pw.k || [])[p] || 0) % TOP, much = (S, p) => BY[S.pw.id[p]].n[level(S, p) - 1], need = (S, p) => { const v = BY[S.pw.id[p]].need; return v[level(S, p) - 1] || v; }, plus = up => up ? BY.shield.n[(+up || 1) - 1] : 0, many = v => v === undefined ? [] : [...new Set([].concat(v))];   // a table begun before there were levels has no k, and its shield is just true
  const mine = (S, p) => S && S.pw ? BY[S.pw.id[p]] : undefined, frozen = (S, p, k) => !!(S && S.pw) && S.pw.ice[p].includes(k), light = (S, p, n) => { if (S.pw.ice[p].length) return; S.pw.lit[p] = Math.min(S.pw.lit[p] + n, S.pw.id[p] ? need(S, p) : 7); };
  const lone = (S, p, said) => { if (S.hands[p].length === 1) { if (!S.said[p]) { S.said[p] = !!said; S.risk[p] = !said; } } else S.said[p] = S.risk[p] = false; };   // down to one card: it has to be called
  const melt = S => { for (const p of [0, 1]) { S.pw.ice[p] = S.pw.ice[p].filter(k => S.hands[p].includes(k)); S.pw.cold[p] = S.pw.ice[p].length; } };   // a card that leaves the hand is not frozen any more

  // ---- a new round
  function deal(S) {   // S = a freshly dealt Classic table
    const ids = shuffle(LIST.map(x => x.id)); S.m = MODE; S.pw = { k: [0, 0], offer: [ids.slice(0, 3), ids.slice(3, 6)], id: ['', ''], lit: [0, 0], ice: [[], []], cold: [0, 0], up: [false, false], time: [0, 0], used: -1, at: S.n };
    if (S.ev.took) light(S, S.ev.p, 1); return S;   // the first card was a +2: the one it hit gets a light
  }
  const start = (old, first, set = {}, deck) => deal(R.deal(old && (old.pw ? { ...old, m: 0 } : { ...old, champ: 0 }), first, { ...set, m: 0, awa: undefined }, deck));   // like deal() in rules.js: the next Superpowers round. A match goes on, coming from another game a new one begins
  function choose(S, p, id) {   // also when it is not p's turn; then the phone whose turn it is does it for them
    if (!S || !S.pw || S.win >= 0 || S.pw.id[p] || !S.pw.offer[p].includes(id)) return null;
    S = copy(S); S.v++; S.pw.id[p] = id; light(S, p, 0); S.ev = { k: 'pick', p, id }; return S;
  }

  // ---- normal moves
  const canPlay = (S, p, k) => R.can(S, p, k) && (!S.pw || (!!S.pw.id[p] && !S.pw.ice[p].includes(k)));
  const some = (S, p) => S.hands[p].some(k => canPlay(S, p, k));
  function after(N, B) {   // N = the table a move of rules.js gave, B = the table before it. Lights, shield, ice and stopped time
    if (!N || !N.pw || !B || !B.pw || N.n === B.n || N.pw.at === N.n) return N;
    const w = N.pw, e = N.ev, p = e.p, q = other(p), v = e.k === 'play' ? C[e.c].v : '', hit = r => { if (N.win < 0) light(N, r, 1); }; w.at = N.n;
    if (v) {
      light(N, p, num(v) ? 1 : 2);
      if (v === '+4') N.bluff = N.hands[p].some(x => C[x].c === B.color && !frozen(B, p, x));   // a frozen card could not be played, so it is no bluff
      if (w.up[q] && ['+2', '+4', 'skip', 'rev'].includes(v) && (N.win < 0 || e.took)) bounce(N, B, p, q, v);
      else {
        if (N.pend && N.turn === q && (w.time[p] || (!some(N, q) && !R.canDare(N, q)))) { e.who = q; e.took = give(N, q, N.pend).length; N.pend = 0; N.turn = p; }   // nothing to answer with, or time stands still
        if (e.took) hit(q);
      }
    }
    if (e.k === 'take' && e.n) hit(p); if (e.k === 'dare' && e.n) hit(e.right ? q : p);
    const over = v || ['take', 'pass'].includes(e.k) || (e.k === 'draw' && N.drew < 0) || (e.k === 'dare' && !e.right);   // was that a whole turn?
    if (over && w.ice[p].length) { const k = w.ice[p].shift(); if (N.hands[p].includes(k)) e.thaw = [k]; }   // one card thaws in every turn of its owner
    melt(N);
    if (over && N.win < 0 && N.turn === q && w.time[p] > 0) { N.turn = p; w.time[p]--; e.time = w.time[p]; }   // time stands still: the turn comes back. A skip gives a turn anyway and costs nothing
    if (N.turn !== w.used) w.used = -1; return N;
  }
  function bounce(N, B, p, q, v) {   // p's card hits q's shield
    const w = N.pw, e = N.ev, more = plus(w.up[q]); w.up[q] = false; e.shield = q;
    if (e.took) {   // q had already drawn: those cards go to p. After p's last card nobody takes them and they do not count
      const got = N.hands[q].filter(k => !B.hands[q].includes(k)); N.hands[q] = N.hands[q].filter(k => !got.includes(k)); N.said[q] = B.said[q];
      if (N.win >= 0) { N.deck.push(...got); e.took = 0; N.gain -= got.reduce((n, k) => n + worth(k), 0); N.score = [...B.score]; N.score[p] += N.gain; const big = N.score[p] >= goal(N); N.champ = big ? p : -1; N.won = [...B.won]; if (big) N.won[p]++; return; }
      N.hands[p].push(...got); e.who = p;
    } else if (N.pend) { e.who = p; e.took = give(N, p, N.pend).length; N.pend = 0; }
    if (more) { e.who = p; e.took = (e.took || 0) + give(N, p, more).length; }   // a grown shield hits back harder
    N.turn = q; N.bluff = false; if (e.took) light(N, p, 1); if (N.hands[p].length > 1) N.said[p] = N.risk[p] = false;
  }
  const does = f => (S, p, ...a) => { if (S.pw && !S.pw.id[p]) return null; return after(f(S, p, ...a), S); };   // the moves of rules.js with everything above done: use these or call after() yourself
  const play = (S, p, k, ...a) => canPlay(S, p, k) ? after(R.play(S, p, k, ...a), S) : null;

  // ---- the power
  function why(S, p) {   // '' = go, else the reason in words for the player
    const x = mine(S, p), w = S && S.pw; if (!w) return 'No powers here'; if (!x) return 'Pick your power first'; if (S.win >= 0) return 'The round is over';
    if (w.up[p]) return 'Your shield is up'; if (w.ice[p].length) return 'Your power is frozen'; const d = need(S, p) - w.lit[p]; if (d > 0) return d === 1 ? '1 more light' : d + ' more lights';
    if (S.turn !== p) return 'On your turn'; if (S.ask >= 0) return 'Pick a color first'; if (S.pend) return 'Take the cards first'; if (S.drew >= 0) return 'Next turn, before you draw'; if (w.used === p) return 'Once per turn';
    if (['fire', 'magnet', 'lightning'].includes(x.id) && S.hands[p].length < 2) return 'Your last card has to be played';
    if (x.id === 'magnet' && !S.hands[p].some(k => C[k].c !== 'w')) return 'You have no color to throw off'; return '';
  }
  const ready = (S, p) => why(S, p) === '', ATTACK = { lightning: 'back', ice: 'back', mind: 'block', portal: 'block' };
  const stopped = (S, p) => { const x = mine(S, p); return x && S.pw.up[other(p)] ? ATTACK[x.id] || '' : ''; };   // would their shield stop my power? 'back' = it hits me, 'block' = nothing happens. Then ask for nothing and show nothing of their hand
  const burn = (S, p) => Math.min(much(S, p), S.hands[p].length - 1);   // how many cards Fire and Lightning ask for
  // a: fire { cards: [burn(S, p) of mine] }, mind { give: mine, take: theirs, one or as many of each as the level allows }, magnet { colors: as many as the level allows, keep: which one stays when all my cards would go }, the others nothing. said: true = "Isa!" said at once
  function use(S, p, a = {}) {
    if (!ready(S, p)) return null; const x = mine(S, p), q = other(p), h = S.hands[p], stop = stopped(S, p), lv = level(S, p), n = much(S, p), G = many(a.give), K = many(a.take), cols = many(a.colors || a.color); let gone = [];
    if (x.id === 'fire' || (x.id === 'lightning' && !stop)) { gone = [...new Set(a.cards || [])]; if (gone.length !== burn(S, p) || !gone.every(k => h.includes(k))) return null; }
    if (x.id === 'mind' && !stop && !(G.length && G.length <= n && G.length === K.length && G.every(k => h.includes(k)) && K.every(k => S.hands[q].includes(k)))) return null;
    if (x.id === 'magnet') { gone = h.filter(k => cols.includes(C[k].c)); if (!gone.length || cols.length > n || !cols.every(c => COLORS.includes(c))) return null; if (gone.length === h.length) { const stay = h.includes(a.keep) ? a.keep : [...h].sort((k, l) => canPlay(S, p, l) - canPlay(S, p, k) || worth(k) - worth(l))[0]; gone = gone.filter(k => k !== stay); } }
    S = copy(S); S.v++; S.n++; S.risk = [false, false]; const w = S.pw, more = stop ? plus(w.up[q]) : 0, e = S.ev = { k: 'power', p, id: x.id, lv, to: ['fire', 'time', 'shield', 'magnet'].includes(x.id) ? p : stop === 'back' ? p : q, cards: gone }; w.at = S.n; w.lit[p] = 0; w.used = p; w.k = [...(w.k || [0, 0])]; w.k[p]++;
    if (stop) { w.up[q] = false; e.shield = q; e.stop = stop; } const t = e.to;
    if (gone.length) { S.hands[p] = S.hands[p].filter(k => !gone.includes(k)); if (x.id === 'lightning') S.hands[q].push(...gone); else S.pile.splice(-1, 0, ...gone); }
    if (x.id === 'magnet') { e.color = cols[0]; e.colors = cols; }
    if (x.id === 'lightning') { if (stop) { gone = shuffle([...S.hands[q]]).slice(0, Math.min(n, S.hands[q].length - 1)); S.hands[q] = S.hands[q].filter(k => !gone.includes(k)); S.hands[p].push(...gone); e.cards = gone; } if (S.hands[t].length > 1) S.said[t] = S.risk[t] = false; if (gone.length) light(S, t, 1); }
    if (x.id === 'ice') { const all = S.hands[t], old = w.ice[t]; w.ice[t] = [...old, ...shuffle(all.filter(k => !old.includes(k))).slice(0, n)].slice(0, COLD); w.cold[t] = w.ice[t].length; e.cards = [...w.ice[t]];  }   // thrown back at me it counts from this very turn
    if (x.id === 'time') { w.time[p] = n; e.n = n; }
    if (x.id === 'shield') w.up[p] = lv;
    if (x.id === 'mind' && !stop) { G.forEach((g, i) => { S.hands[p].splice(S.hands[p].indexOf(g), 1, K[i]); S.hands[q].splice(S.hands[q].indexOf(K[i]), 1, g); }); e.cards = G.flatMap((g, i) => [g, K[i]]); }
    if (x.id === 'portal' && !stop) { S.hands.reverse(); S.said = [false, false]; if (n) w.time[p] = e.more = n; e.n = [S.hands[0].length, S.hands[1].length]; }
    if (more) { e.plus = give(S, p, more).length; if (e.plus) light(S, p, 1); }   // it ran into a grown shield
    melt(S); const swap = x.id === 'portal' && !stop; if (swap || S.hands[p].length !== h.length) lone(S, p, a.said); if (swap || (x.id === 'lightning' && stop)) lone(S, q); return S;
  }
  for (const x of LIST) x.line = says(x.id);
  return { LIST, MODE, TOP, level, much, need, says, deal, start, choose, ready, why, use, burn, stopped, canPlay, some, after, frozen, play, draw: does(R.draw), pass: does(R.pass), dare: does(R.dare), color: (S, p, c) => after(R.choose(S, p, c), S) };
};
if (typeof module !== 'undefined') module.exports = make; else window.PW = make({ CARDS, COLORS, other, copy, topCard, give, shuffle, worth, goal, can, canDare, play, draw, pass, dare, choose, deal });
})();
