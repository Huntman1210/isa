// rules.js  the rules of Isa!, nothing else. Players are 0 and 1. Cards are numbers: 0..107 the classic deck, 200..367 the No Mercy deck (S.awa, "walang awa"), 400..511 the deck where every card is wild ("puro wild"). S.m says which game: 0, 1 or 2.
const COLORS = ['r', 'y', 'g', 'b'], AWA = 200, WILD = 400, LIMIT = 25;
const CARDS = [];
for (const c of COLORS) {
  CARDS.push({ c, v: '0' });
  for (let i = 1; i <= 9; i++) CARDS.push({ c, v: String(i) }, { c, v: String(i) });
  for (const v of ['skip', 'rev', '+2']) CARDS.push({ c, v }, { c, v });
}
for (const v of ['wild', '+4']) for (let i = 0; i < 4; i++) CARDS.push({ c: 'w', v });
{ // No Mercy, 168 cards. d = how much a draw card is worth when you stack
  let n = AWA; const add = (m, c, v, d) => { for (let i = 0; i < m; i++) CARDS[n++] = { c, v, awa: true, d }; };
  for (const c of COLORS) { for (let i = 0; i <= 9; i++) add(2, c, String(i)); add(3, c, 'skip'); add(3, c, 'rev'); add(3, c, 'all'); add(3, c, '+2', 2); add(2, c, 'every'); add(2, c, '+4', 4); }
  add(8, 'w', 'r4', 4); add(4, 'w', '+6', 6); add(4, 'w', '+10', 10); add(8, 'w', 'roul');
}
{ // Puro Wild, 112 cards. Every card is wild (color 'a'): 54 plain ones and 58 with a sign
  let n = WILD; const add = (m, v) => { for (let i = 0; i < m; i++) CARDS[n++] = { c: 'a', v }; };
  add(54, 'wild'); add(14, 'skip'); add(14, 'rev'); add(6, 'skip2'); add(10, '+2'); add(4, 't2'); add(6, '+4'); add(4, 'swap');   // t2 = aimed +2 (they keep their turn), swap = trade hands
}
const DECK = [[...Array(108).keys()], [...Array(168).keys()].map(i => i + AWA), [...Array(112).keys()].map(i => i + WILD)];

const other = p => 1 - p, number = v => /^\d$/.test(v);
const copy = S => JSON.parse(JSON.stringify(S));
const modeOf = S => S ? (S.m !== undefined ? S.m : S.awa ? 1 : 0) : 0;   // which game a table plays
const goal = S => S.awa ? 1000 : 500, worth = k => { const c = CARDS[k]; return c.c === 'a' ? (c.v === 'wild' ? 20 : 50) : number(c.v) ? +c.v : c.c === 'w' ? 50 : 20; };   // points to win a match, and what a card left in the hand counts
const topCard = S => S.pile[S.pile.length - 1];
function shuffle(a) {
  const r = crypto.getRandomValues(new Uint32Array(a.length));
  for (let i = a.length - 1; i > 0; i--) { const j = r[i] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// gid = the name of this game for the list of wins (wins.js), at = when it ended, tz = whose clock says when a new day begins
// set = { m, stack, call }  (awa: true still means m 1); another game starts a new match
function deal(old, first, set = {}, deck) {
  const m = set.m !== undefined ? +set.m : set.awa !== undefined ? +!!set.awa : modeOf(old), o = { stack: false, call: false, ...(old ? { stack: old.stack, call: old.call } : {}), ...set, m, awa: m === 1 }, on = old && modeOf(old) === m && old.champ < 0; o.stack = !!o.stack; o.call = !!o.call; deck = deck || shuffle([...DECK[m]]);
  const hands = [[], []], pile = []; for (let i = 0; i < 7; i++) { hands[first].push(deck.pop()); hands[other(first)].push(deck.pop()); }
  const S = { v: (old ? old.v : 0) + 1, g: (old ? old.g : 0) + 1, n: 0, deck, pile, hands, turn: first, color: '', pend: 0, drew: -1, ask: -1, why: '', said: [false, false], risk: [false, false], win: -1, out: -1, score: on ? old.score : [0, 0], won: old ? old.won : [0, 0], champ: -1, gain: 0, bluff: false, gid: Math.random().toString(36).slice(2, 10).padEnd(8, '0'), tz: old && Number.isFinite(old.tz) ? old.tz : -new Date().getTimezoneOffset(), ...o, ev: { k: 'deal', p: first } };
  if (m === 2) { pile.push(deck.pop()); return S; }   // every card wild: the first card is only turned over, a sign on it does nothing
  if (o.awa) { do pile.push(deck.pop()); while (!number(CARDS[topCard(S)].v)); S.color = CARDS[topCard(S)].c; return S; }   // No Mercy: an action card is ignored, the next one is turned over
  let i = deck.length - 1; while (CARDS[deck[i]].v === '+4') i--; const t = deck.splice(i, 1)[0], v = CARDS[t].v; pile.push(t); S.color = CARDS[t].c;   // classic: a wild +4 goes back, every other action card counts at once
  if (!number(v)) S.ev.start = v;
  if (v === '+2') { S.ev.took = give(S, first, 2).length; S.turn = other(first); }
  if (v === 'skip' || v === 'rev') S.turn = other(first);
  if (v === 'wild') { S.color = ''; S.ask = first; S.why = 'start'; }
  return S;
}
function give(S, p, n) {   // n cards from the deck; at 25 a No Mercy player is out and takes no more
  const got = [];
  for (let i = 0; i < n && !(S.awa && S.hands[p].length >= LIMIT); i++) {
    if (!S.deck.length) { const t = S.pile.pop(); S.deck = shuffle(S.pile); S.pile = [t]; }
    if (!S.deck.length) break;
    const k = S.deck.pop(); S.hands[p].push(k); got.push(k);
  }
  if (S.hands[p].length > 1) S.said[p] = S.risk[p] = false;
  return got;
}
function finish(S, p, out) {   // p wins the round, by going out or because the other one reached 25 cards
  const q = other(p); S.win = p; S.at = Date.now(); S.out = out ? q : -1; S.pend = 0; S.ask = -1; S.drew = -1; S.risk = [false, false];
  S.gain = out ? 250 : S.hands[q].reduce((n, x) => n + worth(x), 0); S.score = [...S.score]; S.score[p] += S.gain; if (S.score[p] >= goal(S)) { S.champ = p; S.won = [...S.won]; S.won[p]++; } return S;
}
const mercy = S => { for (const p of [0, 1]) if (S.awa && S.win < 0 && S.hands[p].length >= LIMIT) finish(S, other(p), true); return S; };
function can(S, p, k) {
  if (S.win >= 0 || S.turn !== p || S.ask >= 0 || !S.hands[p].includes(k)) return false;
  if (S.m === 2) return !(S.drew >= 0 && k !== S.drew);   // every card wild: anything goes on anything
  const c = CARDS[k], t = CARDS[topCard(S)];
  if (S.pend) return S.awa ? c.d >= t.d : S.stack && (c.v === '+4' || (c.v === '+2' && t.v === '+2'));
  if (S.drew >= 0 && k !== S.drew) return false;
  return c.c === 'w' || c.c === S.color || c.v === t.v;
}
const some = (S, p) => S.hands[p].some(k => can(S, p, k));
const next = S => { S = copy(S); S.v++; S.n++; S.drew = -1; S.risk = [false, false]; return S; };   // a move begins: from now on nobody can be caught for the last one
const trades = (S, k) => { const v = CARDS[k].v; return S.m === 2 ? v === 'swap' : !!S.awa && (v === '7' || v === '0'); };   // cards that may trade the two hands. There is only one other hand to choose, so the choice is: trade, or keep your own
function playWild(S, p, c, said, trade) {   // every card wild. With two players a skip, a skip two or a turn-around is another turn
  const q = other(p), n = c.v === '+2' || c.v === 't2' ? 2 : c.v === '+4' ? 4 : 0;
  if (n) { S.ev.took = give(S, q, n).length; S.ev.who = q; }   // drawn before the win is counted, like a last +2 in the classic game
  if (!S.hands[p].length) return finish(S, p, false);
  if (['skip', 'skip2', 'rev', '+2', '+4'].includes(c.v)) S.turn = p;   // the aimed +2 leaves them their turn
  if (c.v === 'swap') swapHands(S, trade);
  for (const r of [p, q]) if (S.hands[r].length === 1 && (r === p || S.ev.swap)) { S.said[r] = r === p && !!said; S.risk[r] = !S.said[r]; } else if (S.hands[r].length > 1) S.said[r] = false;
  return S;
}
const swapHands = (S, trade) => { if (trade === false) { S.ev.kept = true; return; } S.hands.reverse(); S.ev.swap = true; S.said = [false, false]; };
function play(S, p, k, color, said, trade) {   // trade: false = keep my own hand, for a card that may trade
  if (!can(S, p, k)) return null; const c = CARDS[k], q = other(p); if (c.c === 'w' && c.v !== 'roul' && S.hands[p].length > 1 && !COLORS.includes(color)) return null;
  S = next(S); S.hands[p].splice(S.hands[p].indexOf(k), 1); S.pile.push(k); S.turn = q; S.ev = { k: 'play', p, c: k };
  if (S.m === 2) return playWild(S, p, c, said, trade);
  if (!S.awa && c.v === '+4') S.bluff = S.hands[p].some(x => CARDS[x].c === S.color);
  if (c.v !== 'roul') S.color = c.c === 'w' ? color || S.color : c.c;
  if (['skip', 'rev', 'every'].includes(c.v)) S.turn = p;
  if (c.v === '+2') S.pend += 2; if (c.v === '+4' || c.v === 'r4') S.pend += 4; if (c.v === '+6') S.pend += 6; if (c.v === '+10') S.pend += 10;   // both ways around the table sits the other one, so a turn-around +4 is always for them
  if (c.v === 'all') { const d = S.hands[p].filter(x => CARDS[x].c === c.c); S.hands[p] = S.hands[p].filter(x => CARDS[x].c !== c.c); S.pile.splice(-1, 0, ...d); S.ev.drop = d.length; }
  if (!S.hands[p].length) { if (S.pend && !S.awa) S.ev.took = give(S, q, S.pend).length; return finish(S, p, false); }   // out! In the classic game the other one still draws for a last +2 or +4 before the points are counted
  if (trades(S, k)) swapHands(S, trade);   // with two players, "swap with someone" and "everybody passes on" are the same
  if (c.v === 'roul') { S.ask = q; S.why = 'roul'; }
  if (S.pend && !some(S, S.turn) && !canDare(S, S.turn)) { const w = S.turn; S.ev.who = w; S.ev.took = give(S, w, S.pend).length; S.pend = 0; S.turn = other(w); }   // nothing to answer with: the cards are drawn and the turn is lost
  for (const r of [p, q]) if (S.hands[r].length === 1 && (r === p || S.ev.swap)) { S.said[r] = r === p && !!said; S.risk[r] = !S.said[r]; } else if (S.hands[r].length > 1) S.said[r] = false;
  return mercy(S);
}
function draw(S, p) {
  if (S.win >= 0 || S.turn !== p || S.drew >= 0 || S.ask >= 0) return null; S = next(S);
  if (S.pend) { const n = give(S, p, S.pend).length; S.pend = 0; S.turn = other(p); S.ev = { k: 'take', p, n }; return mercy(S); }
  let n = 0, k; do { k = give(S, p, 1)[0]; if (k === undefined) break; n++; if (can(S, p, k)) S.drew = k; } while (S.awa && S.drew < 0 && S.hands[p].length < LIMIT);   // classic: one card. No Mercy: until one fits
  S.ev = { k: 'draw', p, n }; if (S.drew < 0) S.turn = other(p);
  return mercy(S);
}
function choose(S, p, color) {   // the color after a first wild, or for the color roulette
  if (S.win >= 0 || S.ask !== p || !COLORS.includes(color)) return null; const roul = S.why === 'roul'; S = next(S); S.color = color; S.ask = -1; S.why = ''; S.ev = { k: 'color', p, color };
  if (roul) { const got = []; for (;;) { const k = give(S, p, 1)[0]; if (k === undefined) break; got.push(k); if (CARDS[k].c === color) break; } S.ev = { k: 'roul', p, color, cards: got }; S.turn = other(p); }
  return mercy(S);
}
const canDare = (S, p) => !S.awa && S.win < 0 && S.turn === p && S.pend === 4 && CARDS[topCard(S)].v === '+4';
function dare(S, p) {   // "you had a card of that color!" The one who bluffed draws 4, a wrong guess costs 6 and the turn
  if (!canDare(S, p)) return null; const q = other(p); S = next(S); S.pend = 0;
  if (S.bluff) S.ev = { k: 'dare', p, right: true, n: give(S, q, 4).length }; else { S.ev = { k: 'dare', p, right: false, n: give(S, p, 6).length }; S.turn = q; }
  return S;
}
const canKeep = (S, p) => !S.awa && S.win < 0 && S.turn === p && S.drew >= 0;
function pass(S, p) { if (!canKeep(S, p)) return null; S = next(S); S.turn = other(p); S.ev = { k: 'pass', p }; return S; }
function sayIsa(S, p) {
  if (S.win >= 0 || S.hands[p].length !== 1 || S.said[p]) return null;
  S = copy(S); S.v++; S.said[p] = true; S.risk[p] = false; S.ev = { k: 'isa', p }; return S;
}
function caught(S, p) {   // p forgot to say it
  if (S.win >= 0 || !S.risk[p]) return null;
  S = copy(S); S.v++; S.risk[p] = false; give(S, p, 2); S.ev = { k: 'catch', p }; return S;
}
const callOpen = S => !S || S.win >= 0 || S.n === 0;   // "we are on a call" can only change before the first card of a round, or between rounds
function change(S, what, on) { if (what === 'call' && !callOpen(S)) return S; S = copy(S); S.v++; S[what] = !!on; S.ev = { k: 'set', what, on: !!on }; return S; }   // stack, call
function modern(S) {   // a table saved by the first version
  if (S && !Array.isArray(S.risk)) { S.risk = [S.risk === 0, S.risk === 1]; S.awa = false; S.call = false; S.ask = -1; S.why = ''; S.out = -1; } if (S && S.m === undefined) S.m = S.awa ? 1 : 0; return S;
}
if (typeof module !== 'undefined') module.exports = { COLORS, CARDS, DECK, AWA, WILD, LIMIT, modeOf, other, copy, topCard, deal, give, can, some, trades, play, draw, choose, pass, canKeep, sayIsa, caught, change, callOpen, modern, dare, canDare, worth, goal, shuffle };
