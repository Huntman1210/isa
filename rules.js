// rules.js  the rules of Isa!, nothing else. Cards are numbers 0..107, players are 0 and 1.
const COLORS = ['r', 'y', 'g', 'b'];
const CARDS = [];
for (const c of COLORS) {
  CARDS.push({ c, v: '0' });
  for (let i = 1; i <= 9; i++) CARDS.push({ c, v: String(i) }, { c, v: String(i) });
  for (const v of ['skip', 'rev', '+2']) CARDS.push({ c, v }, { c, v });
}
for (const v of ['wild', '+4']) for (let i = 0; i < 4; i++) CARDS.push({ c: 'w', v });

const other = p => 1 - p;
const copy = S => JSON.parse(JSON.stringify(S));
const GOAL = 500, worth = k => { const v = CARDS[k].v; return /\d/.test(v[0]) ? +v : CARDS[k].c === 'w' ? 50 : 20; };   // points to win, and what a card counts
const topCard = S => S.pile[S.pile.length - 1];
function shuffle(a) {
  const r = crypto.getRandomValues(new Uint32Array(a.length));
  for (let i = a.length - 1; i > 0; i--) { const j = r[i] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function deal(old, first, stack) {
  const deck = shuffle([...CARDS.keys()]), hands = [[], []];
  for (let i = 0; i < 7; i++) { hands[0].push(deck.pop()); hands[1].push(deck.pop()); }
  const t = deck.splice(deck.findIndex(k => /^\d$/.test(CARDS[k].v)), 1)[0];
  return { v: (old ? old.v : 0) + 1, g: (old ? old.g : 0) + 1, n: 0, deck, pile: [t], hands, turn: first, color: CARDS[t].c, pend: 0, drew: -1, said: [false, false], risk: -1, win: -1, score: old && !(old.champ >= 0) ? old.score : [0, 0], won: old ? old.won : [0, 0], champ: -1, gain: 0, bluff: false, stack, ev: { k: 'deal', p: first } };
}
function give(S, p, n) {
  const got = [];
  for (let i = 0; i < n; i++) {
    if (!S.deck.length) { const t = S.pile.pop(); S.deck = shuffle(S.pile); S.pile = [t]; }
    if (!S.deck.length) break;
    const k = S.deck.pop(); S.hands[p].push(k); got.push(k);
  }
  if (S.hands[p].length > 1) { S.said[p] = false; if (S.risk === p) S.risk = -1; }
  return got;
}
function can(S, p, k) {
  if (S.win >= 0 || S.turn !== p || !S.hands[p].includes(k)) return false;
  const c = CARDS[k], t = CARDS[topCard(S)];
  if (S.pend) return S.stack && (c.v === '+4' || (c.v === '+2' && t.v === '+2'));
  if (S.drew >= 0 && k !== S.drew) return false;
  return c.c === 'w' || c.c === S.color || c.v === t.v;
}
function play(S, p, k, color, said) {
  if (!can(S, p, k)) return null;
  S = copy(S); S.v++; S.n++; S.drew = -1; if (S.risk === other(p)) S.risk = -1;
  S.hands[p].splice(S.hands[p].indexOf(k), 1); S.pile.push(k);
  const c = CARDS[k], q = other(p); if (c.v === '+4') S.bluff = S.hands[p].some(x => CARDS[x].c === S.color); S.color = c.c === 'w' ? color : c.c; S.ev = { k: 'play', p, c: k }; S.turn = q;
  if (c.v === 'skip' || c.v === 'rev') S.turn = p;
  if (c.v === '+2') S.pend += 2;
  if (c.v === '+4') S.pend += 4;
  if (!S.hands[p].length) {   // out! the other one still draws for a last +2 or +4, then the cards left over are counted
    if (S.pend) give(S, q, S.pend); S.pend = 0; S.risk = -1; S.win = p; S.gain = S.hands[q].reduce((n, x) => n + worth(x), 0); S.score[p] += S.gain;
    if (S.score[p] >= GOAL) { S.champ = p; S.won[p]++; } return S;
  }
  if (S.pend === 2 && !S.stack) { S.ev.took = give(S, q, S.pend).length; S.pend = 0; S.turn = p; }
  if (S.hands[p].length === 1) { S.said[p] = !!said; S.risk = said ? -1 : p; } else { S.said[p] = false; if (S.risk === p) S.risk = -1; }
  return S;
}
function draw(S, p) {
  if (S.win >= 0 || S.turn !== p || S.drew >= 0) return null;
  S = copy(S); S.v++; S.n++; if (S.risk === other(p)) S.risk = -1;
  if (S.pend) { const n = give(S, p, S.pend).length; S.pend = 0; S.turn = other(p); S.ev = { k: 'take', p, n }; return S; }
  const k = give(S, p, 1)[0]; S.ev = { k: 'draw', p, n: k === undefined ? 0 : 1 };
  if (k !== undefined && can(S, p, k)) S.drew = k; else S.turn = other(p);
  return S;
}
function dare(S, p) {   // "you had a card of that color!" The one who bluffed draws 4, a wrong guess costs 6
  if (!canDare(S, p)) return null; const q = other(p);
  S = copy(S); S.v++; S.n++; S.pend = 0; if (S.risk === q) S.risk = -1;
  if (S.bluff) S.ev = { k: 'dare', p, right: true, n: give(S, q, 4).length }; else { S.ev = { k: 'dare', p, right: false, n: give(S, p, 6).length }; S.turn = q; }
  return S;
}
const canDare = (S, p) => S.win < 0 && S.turn === p && S.pend === 4 && CARDS[topCard(S)].v === '+4';
function pass(S, p) {
  if (S.win >= 0 || S.turn !== p || S.drew < 0) return null;
  S = copy(S); S.v++; S.n++; S.drew = -1; S.turn = other(p); S.ev = { k: 'pass', p }; return S;
}
function sayIsa(S, p) {
  if (S.win >= 0 || S.hands[p].length !== 1 || S.said[p]) return null;
  S = copy(S); S.v++; S.said[p] = true; if (S.risk === p) S.risk = -1; S.ev = { k: 'isa', p }; return S;
}
function caught(S, p) {   // p forgot to say it
  if (S.win >= 0 || S.risk !== p) return null;
  S = copy(S); S.v++; S.risk = -1; give(S, p, 2); S.ev = { k: 'catch', p }; return S;
}
if (typeof module !== 'undefined') module.exports = { COLORS, CARDS, other, copy, topCard, deal, give, can, play, draw, pass, sayIsa, caught, dare, canDare, worth, GOAL };
