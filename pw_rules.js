// pw_rules.js  "Superpowers", the fourth way to play: Classic cards and rules plus one power for each player. Sits on top of rules.js and changes nothing there. window.PW; in node: require('./pw_rules.js')(require('rules.js'))
// S.m is 3 and S.pw = { offer: the three powers each player may choose from, id: the chosen ones ('' = not yet), lit: lights that are on, ice: frozen cards of each player, cold: for how many more of their turns, up: shield is up, time: more turns before the other one moves, used: who used the power in this turn or -1, at: the move that was counted last }
(() => {
const make = R => {
  const { CARDS: C, COLORS, other, copy, topCard, give, shuffle, worth, goal } = R;
  // the numbers. need = lights, n = how much the power does. Found by thousands of simulated rounds, see balance.txt
  const LIST = [
    { id: 'fire', name: 'Fire', need: 4, n: 2, line: 'Burn 2 of your cards' },
    { id: 'ice', name: 'Ice', need: 4, n: 3, line: 'Freeze 3 of their cards for 2 turns' },
    { id: 'lightning', name: 'Lightning', need: 5, n: 3, line: 'They draw 3 cards' },
    { id: 'time', name: 'Time', need: 6, n: 2, line: 'Play 2 more cards before they move' },
    { id: 'mind', name: 'Mind', need: 3, n: 1, line: 'See their hand and swap one card' },
    { id: 'shield', name: 'Shield', need: 4, n: 1, line: 'The next attack bounces back' },
    { id: 'magnet', name: 'Magnet', need: 5, n: 0, line: 'Throw off every card of one color' },
    { id: 'portal', name: 'Portal', need: 7, n: 0, line: 'You two trade hands' }];
  const MODE = 3, COLD = 2, BY = Object.fromEntries(LIST.map(x => [x.id, x])), num = v => /^\d$/.test(v);
  const mine = (S, p) => S && S.pw ? BY[S.pw.id[p]] : undefined, frozen = (S, p, k) => !!(S && S.pw) && S.pw.ice[p].includes(k), light = (S, p, n) => { S.pw.lit[p] = Math.min(S.pw.lit[p] + n, S.pw.id[p] ? mine(S, p).need : 7); };
  const lone = (S, p, said) => { if (S.hands[p].length === 1) { if (!S.said[p]) { S.said[p] = !!said; S.risk[p] = !said; } } else S.said[p] = S.risk[p] = false; };   // down to one card: it has to be called
  const melt = S => { for (const p of [0, 1]) { S.pw.ice[p] = S.pw.ice[p].filter(k => S.hands[p].includes(k)); if (!S.pw.ice[p].length) S.pw.cold[p] = 0; } };   // a card that leaves the hand is not frozen any more

  // ---- a new round
  function deal(S) {   // S = a freshly dealt Classic table
    const ids = LIST.map(x => x.id); S.m = MODE; S.pw = { offer: [0, 1].map(() => shuffle([...ids]).slice(0, 3)), id: ['', ''], lit: [0, 0], ice: [[], []], cold: [0, 0], up: [false, false], time: [0, 0], used: -1, at: S.n };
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
    if (over && w.ice[p].length && --w.cold[p] <= 0) { const t = w.ice[p].filter(k => N.hands[p].includes(k)); if (t.length) e.thaw = t; w.ice[p] = []; }
    melt(N);
    if (over && N.win < 0 && N.turn === q && w.time[p] > 0) { N.turn = p; w.time[p]--; e.time = w.time[p]; }   // time stands still: the turn comes back. A skip gives a turn anyway and costs nothing
    if (N.turn !== w.used) w.used = -1; return N;
  }
  function bounce(N, B, p, q, v) {   // p's card hits q's shield
    const w = N.pw, e = N.ev; w.up[q] = false; e.shield = q;
    if (e.took) {   // q had already drawn: those cards go to p. After p's last card nobody takes them and they do not count
      const got = N.hands[q].filter(k => !B.hands[q].includes(k)); N.hands[q] = N.hands[q].filter(k => !got.includes(k)); N.said[q] = B.said[q];
      if (N.win >= 0) { N.deck.push(...got); e.took = 0; N.gain -= got.reduce((n, k) => n + worth(k), 0); N.score = [...B.score]; N.score[p] += N.gain; const big = N.score[p] >= goal(N); N.champ = big ? p : -1; N.won = [...B.won]; if (big) N.won[p]++; return; }
      N.hands[p].push(...got); e.who = p;
    } else if (N.pend) { e.who = p; e.took = give(N, p, N.pend).length; N.pend = 0; }
    N.turn = q; N.bluff = false; if (e.took) light(N, p, 1); if (N.hands[p].length > 1) N.said[p] = N.risk[p] = false;
  }
  const does = f => (S, p, ...a) => { if (S.pw && !S.pw.id[p]) return null; return after(f(S, p, ...a), S); };   // the moves of rules.js with everything above done: use these or call after() yourself
  const play = (S, p, k, ...a) => canPlay(S, p, k) ? after(R.play(S, p, k, ...a), S) : null;

  // ---- the power
  function why(S, p) {   // '' = go, else the reason in words for the player
    const x = mine(S, p), w = S && S.pw; if (!w) return 'No powers here'; if (!x) return 'Pick your power first'; if (S.win >= 0) return 'The round is over';
    if (w.up[p]) return 'Your shield is up'; const d = x.need - w.lit[p]; if (d > 0) return d === 1 ? '1 more light' : d + ' more lights';
    if (S.turn !== p) return 'On your turn'; if (S.ask >= 0) return 'Pick a color first'; if (S.pend) return 'Take the cards first'; if (S.drew >= 0) return 'Next turn, before you draw'; if (w.used === p) return 'Once per turn';
    if (x.id === 'ice' && S.hands[other(p)].length < 2) return 'Their last card cannot freeze'; if (['fire', 'magnet'].includes(x.id) && S.hands[p].length < 2) return 'Your last card has to be played';
    if (x.id === 'magnet' && !S.hands[p].some(k => C[k].c !== 'w')) return 'You have no color to throw off'; return '';
  }
  const ready = (S, p) => why(S, p) === '', ATTACK = { lightning: 'back', ice: 'back', mind: 'block', portal: 'block' };
  const stopped = (S, p) => { const x = mine(S, p); return x && S.pw.up[other(p)] ? ATTACK[x.id] || '' : ''; };   // would their shield stop my power? 'back' = it hits me, 'block' = nothing happens. Then ask for nothing and show nothing of their hand
  const burn = (S, p) => Math.min(BY.fire.n, S.hands[p].length - 1);   // how many cards Fire asks for
  // a: fire { cards: [burn(S, p) of mine] }, mind { give: mine, take: theirs }, magnet { color, keep: which one stays when all my cards have that color }, the others nothing. said: true = "Isa!" said at once
  function use(S, p, a = {}) {
    if (!ready(S, p)) return null; const x = mine(S, p), q = other(p), h = S.hands[p], stop = stopped(S, p); let gone = [];
    if (x.id === 'fire') { gone = [...new Set(a.cards || [])]; if (gone.length !== burn(S, p) || !gone.every(k => h.includes(k))) return null; }
    if (x.id === 'mind' && !stop && !(h.includes(a.give) && S.hands[q].includes(a.take))) return null;
    if (x.id === 'magnet') { gone = h.filter(k => C[k].c === a.color); if (!COLORS.includes(a.color) || !gone.length) return null; if (gone.length === h.length) { const stay = h.includes(a.keep) ? a.keep : [...h].sort((k, l) => canPlay(S, p, l) - canPlay(S, p, k) || worth(k) - worth(l))[0]; gone = gone.filter(k => k !== stay); } }
    S = copy(S); S.v++; S.n++; S.risk = [false, false]; const w = S.pw, e = S.ev = { k: 'power', p, id: x.id, to: ['fire', 'time', 'shield', 'magnet'].includes(x.id) ? p : stop === 'back' ? p : q, cards: gone }; w.at = S.n; w.lit[p] = 0; w.used = p;
    if (stop) { w.up[q] = false; e.shield = q; e.stop = stop; } const t = e.to;
    if (gone.length) { S.hands[p] = S.hands[p].filter(k => !gone.includes(k)); S.pile.splice(-1, 0, ...gone); }
    if (x.id === 'magnet') e.color = a.color;
    if (x.id === 'lightning') { e.cards = give(S, t, x.n); if (e.cards.length) light(S, t, 1); }
    if (x.id === 'ice') { const all = S.hands[t], old = w.ice[t]; w.ice[t] = [...shuffle([...old]), ...shuffle(all.filter(k => !old.includes(k))).slice(0, x.n)].slice(0, all.length - 1); w.cold[t] = w.ice[t].length ? COLD : 0; e.cards = [...w.ice[t]]; }   // thrown back at me it counts from this very turn
    if (x.id === 'time') { w.time[p] = x.n; e.n = x.n; }
    if (x.id === 'shield') w.up[p] = true;
    if (x.id === 'mind' && !stop) { S.hands[p].splice(S.hands[p].indexOf(a.give), 1, a.take); S.hands[q].splice(S.hands[q].indexOf(a.take), 1, a.give); e.cards = [a.give, a.take]; }
    if (x.id === 'portal' && !stop) { S.hands.reverse(); S.said = [false, false]; e.n = [S.hands[0].length, S.hands[1].length]; }
    melt(S); const swap = x.id === 'portal' && !stop; if (swap || S.hands[p].length !== h.length) lone(S, p, a.said); if (swap) lone(S, q); return S;
  }
  return { LIST, MODE, deal, start, choose, ready, why, use, burn, stopped, canPlay, some, after, frozen, play, draw: does(R.draw), pass: does(R.pass), dare: does(R.dare), color: (S, p, c) => after(R.choose(S, p, c), S) };
};
if (typeof module !== 'undefined') module.exports = make; else window.PW = make({ CARDS, COLORS, other, copy, topCard, give, shuffle, worth, goal, can, canDare, play, draw, pass, dare, choose, deal });
})();
