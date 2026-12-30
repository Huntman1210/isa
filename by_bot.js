// by_bot.js  the computer players of Biyahe!. BYB.move(S, seat) -> a move for BY.play, or null when it is not that seat. It never looks at S.deck or S.dreamDeck.
// It tries every legal move that shows its result at once and asks what the table is worth; the rest (a fork, a stone ahead) it knows by heart
var BYB = (() => {
  const B = typeof BY !== 'undefined' ? BY : require('./by_rules.js'), K = B.K;
  const dice = S => { let x = (S.seed ^ Math.imul(S.v + 7, 2654435761)) | 0; return () => { x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
  const D = i => B.DREAMS[i], wants = (S, p, k, v) => S.dreams[p].some(i => D(i).need.k === k && (v === undefined || D(i).need.v === v));
  // can this dream still come true, and how likely
  function hope(S, p, i) {
    const n = D(i).need, left = S.max - S.spun[p], c = S.coins[p], h = S.hearts[p]; if (B.met(S, p, D(i))) return n.k === 'coins' || n.k === 'hearts' ? .85 : 1;
    if (n.k === 'coins') return Math.max(.05, Math.min(.8, ((c + left * 1.05) / n.n - .62) * 1.35)); if (n.k === 'hearts') return Math.max(.05, Math.min(.85, ((h + left * 1.05) / n.n - .62) * 1.35));
    if (n.k === 'study' || n.k === 'job' || n.k === 'home' || n.k === 'life') return S[n.k][p] ? 0 : n.v === 'tall' && c < 4 && S.at[p] > 60 ? .4 : .9;
    if (n.k === 'hits') return Math.min(.9, (S.hobbyHits[p] + left * (S.hobby[p] === 'kites' || S.hobby[p] === 'buns' ? .55 : .12)) / n.n * .8); if (n.k === 'helped') return Math.min(.9, (S.helped[p] + left * .09) / n.n * .85); if (n.k === 'prize') return S.prize[n.v] === p ? 1 : S.prize[n.v] >= 0 || S.at[p] > 15 ? 0 : .3; return n.k === 'sea' ? .9 : .3;
  }
  const PICK = { pages: 3.5, pay: 3.2, desk: 3.4, shop: 3, tent: 1.6, cozy: 2.6, tall: 1.2, family: 3.3, trip: 3, both: 2.4 }, KEY = { 28: 'study', 56: 'job', 84: 'home', 112: 'life' };
  const STONE = { card: 1.5, well: 1.3, picnic: 1.4, hobby: 1.6, pay: 1.6, friend: 1, dream: .5, prize: 3.6, market: 1.1 };
  function ahead(S, p, face, hard) { const w = B.walk(S.at[p], face), k = B.kindOf(w.to); let v = STONE[k] || 0; if (k === 'prize') { const id = B.prizeId(w.to), o = S.prize[id]; v = o >= 0 ? 1 : 3 + (wants(S, p, 'prize', id) ? K.dream : 0); } if (k === 'pay') v = 1 + (S.job[p] === 'desk' ? 2 : S.job[p] === 'shop' ? Math.max(0, face - 3) : 0); if (k === 'friend' && wants(S, p, 'helped') && S.helped[p] < K.helpNeed) v += 2.5; if (k === 'hobby' && wants(S, p, 'hits') && S.hobbyHits[p] < K.hobbyNeed) v += 1.8; if (KEY[w.to] !== undefined) v = 2.4; if (w.to >= K.goal) v = 3 + (wants(S, p, 'sea') ? 2 : 0); return v + (hard ? (w.to - S.at[p]) * .06 : 0); }
  function move(S, p) {
    if (S.win !== -1 || S.turn !== p) return null; const L = B.legal(S, p); if (!L.length) return null; const mind = S.who && S.who[p] || 'normal', rnd = dice(S), any = a => a[Math.floor(rnd() * a.length)], of = m => L.find(x => x.m === m), hard = mind === 'hard';
    if (mind === 'easy') { if (S.ph === 'nudge') return of('go'); if (S.ph === 'market' && rnd() < .5) return of('done'); return any(L); }
    const best = f => { let b = L[0], t = -1e9; for (const m of L) { const v = f(m) + rnd() * (hard ? .02 : .6); if (v > t) { t = v; b = m; } } return b; };
    if (S.ph === 'hobby') return best(m => (({ kites: 2, buns: 2, songs: 1.2, stars: 1.7 }[m.id] || 1) + (wants(S, p, 'coins') && m.id === 'buns' || wants(S, p, 'hearts') && m.id === 'kites' || wants(S, p, 'hits') && (m.id === 'kites' || m.id === 'buns') ? 1.5 : 0)));
    if (S.ph === 'wish' || S.ph === 'dream') { const w = S.dreams[p].map(i => hope(S, p, i)), lo = Math.min(...w), i = w.indexOf(lo), s = L.find(m => m.m === 'swap' && m.i === i); return s && lo < (hard ? .32 : .2) && S.max - S.spun[p] > 3 ? s : of('keep'); }
    if (S.ph === 'nudge') { const now = ahead(S, p, S.face, hard); return best(m => m.m === 'go' ? now : ahead(S, p, m.face, hard) - m.cost * 1.15 - (hard ? .5 : 1)); }
    if (S.ph === 'fork') return best(m => { let v = PICK[m.id] || 1; const key = KEY[S.at[p]]; if (wants(S, p, key, m.id)) v += K.dream; if (hard && (m.id === 'tall' || m.id === 'cozy') && !wants(S, p, 'home', m.id) && wants(S, p, 'coins') && S.coins[p] >= K.jar * .4) v -= K.dream * .5; if (m.id === 'tall' && wants(S, p, 'helped') && S.helped[p] < K.helpNeed) v += 1.5; return v; });
    if (S.ph === 'claim') return of('take') || L[0];
    const now = worth(S, p); return best(m => { if (m.m === 'offer') return hard && ((m.give === 'coins' && S.coins[p] > K.jar + 3 && S.hearts[p] < K.glow) || (m.give === 'hearts' && S.hearts[p] > K.glow + 2)) ? .4 : -1; const R = B.play(S, p, m); if (!R.state) return -9; let v = worth(R.state, p) - now; if (m.m === 'help' || m.m === 'invite') v += wants(S, p, 'helped') && S.helped[p] < K.helpNeed ? 2.5 : 0; if (m.m === 'no') v += .1; return v; });
  }
  const worth = (S, p) => S.coins[p] + S.hearts[p] * 1.05 + S.dreams[p].reduce((a, i) => a + hope(S, p, i) * K.dream, 0);
  return { move };
})();
if (typeof module !== 'undefined') module.exports = BYB;
