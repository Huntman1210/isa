// ak_bot.js  the computer player of Akin!. AKB.move(S, me) -> a move for AK.play, or null when it is not me
var AKB = (() => {
  const A = typeof AK !== 'undefined' ? AK : require('./ak_rules.js'), { K, STOPS, PLACES, N } = A, other = p => 1 - p;
  // how often the other player will still stop on one certain step: about once in 26 of their turns
  const visits = S => Math.max(0, S.lim - S.t / 2 - .5) / 26, row = (S, p, i) => Math.min(A.rowOf(S.own, i, p), K.row);
  // what owning place i is worth to p on top of its price: its rent, longer rows beside it, and a row of theirs that ends there
  function good(S, p, i) {
    const v = visits(S), k = PLACES.indexOf(i), beside = [1, PLACES.length - 1].map(d => PLACES[(k + d) % PLACES.length]), l = A.level(S, i); let x = A.rentAt(i, l, row(S, p, i)) * v;
    for (const j of beside) { if (S.own[j] === p) x += A.rentAt(j, A.level(S, j)) * Math.max(0, row(S, p, i) - Math.min(A.rowOf(S.own, j), K.row)) * v; if (S.own[j] === other(p)) x += A.rentAt(j, A.level(S, j)) * .5 * v; }
    return x + K.per * (S.lim - S.t / 2) / 2.2;   // the Middle pays for it too, about every second turn
  }
  // the worst bill the next throw can bring, and what to keep for it
  const danger = (S, p) => { let w = 0; for (let d = 1; d < 7; d++) { const i = (S.pos[p] + d) % N, x = A.what(S, p, i); if (x.k === 'pay') w = Math.max(w, x.n); } return w; };
  const mineGain = (S, p, i) => { const n = A.minePrice(S, i), x = STOPS[i].price; return good(S, p, i) + good(S, other(p), i) - 2 * (n - x); };
  // what it is worth to p to stand on step i (deep: also look at what an open card leads to)
  function stand(S, p, i, deep = true) {
    const w = A.what(S, p, i), s = STOPS[i], c = S.cash[p]; if (w.k === 'mid' || w.k === 'own' || w.k === 'short') return 0;
    if (w.k === 'buy') return good(S, p, i) + good(S, other(p), i) * .5 - (c - s.price < danger(S, p) ? 3 : 0);
    if (w.k === 'pay') { const after = c - w.n, m = !A.level(S, i) && after >= A.minePrice(S, i) ? Math.max(0, mineGain(S, p, i)) : 0; return -2 * w.n - (after < 0 ? 8 : 0) + m; }
    if (w.k === 'ride') return c < K.ride ? 0 : Math.max(0, best(S, p, K.ride).v - K.ride); return deep ? Math.max(card(S, p, 0, i), card(S, p, 1, i)) : 6;
  }
  function best(S, p, fare) { let top = null, v = 0; for (const j of PLACES) if (S.own[j] !== p) { const T = fare ? { ...S, cash: S.cash.map((x, q) => q === p ? x - fare : x) } : S, x = stand(T, p, j, false); if (x > v) { v = x; top = j; } } return { i: top, v }; }
  const mean = (S, p) => { const a = A.places(S, p); return a.length ? a.reduce((n, i) => n + A.rent(S, i), 0) / a.length : 0; };
  function card(S, p, c, at = S.pos[p]) {
    const id = A.CARDS[S.two[c]].id, mine = A.places(S, p), left = S.lim - S.t / 2;
    if (id === 'good') return K.good; if (id === 'thanks') return 2 * Math.min(K.thanks, S.cash[other(p)] + 4); if (id === 'day') return K.day * mine.length; if (id === 'again') return left > 1 ? 9 : 6;
    if (id === 'half') return S.half[p] || !mine.some(i => A.level(S, i) < 3) || left < 2 ? 0 : 7; if (id === 'guest') return S.guest[p] || left < 2 ? 0 : 2 * mean(S, other(p)) * Math.min(1, left / 5) + 1;
    if (id === 'twice') return S.twice[p] || left < 2 ? 0 : 2 * mean(S, p) * Math.min(1, left / 5) + 1; if (id === 'level') return Math.max(0, ...mine.filter(i => A.level(S, i) < 3).map(i => lift(S, p, i) + STOPS[i].price * K.build));
    if (id === 'ride') return best(S, p, 0).v; if (id === 'more') return stand(S, p, (at + K.more) % N, false); return 0;
  }
  const lift = (S, p, i) => { const l = A.level(S, i), x = A.times(S, i); return (A.rentAt(i, l + 1, x) - A.rentAt(i, l, x)) * visits(S) * 2 + (l ? 0 : 1); };   // what one more level brings (the first one also locks out Mine!)
  function move(S, p, o = {}) {
    const can = A.can(S, p); if (!can.length) return null; const top = f => can.map(m => [f(m), m]).sort((a, b) => b[0] - a[0])[0][1], c = S.cash[p];
    if (S.ph === 'walk') return top(m => m.n + stand(S, p, m.i)); if (S.ph === 'card') return top(m => card(S, p, m.c)); if (S.ph === 'level') return top(m => lift(S, p, m.i) + STOPS[m.i].price * K.build);
    if (S.ph === 'buy') return can[0]; if (S.ph === 'mine') return o.mine === 0 ? can[1] : o.mine === 1 || (mineGain(S, p, S.pos[p]) > 0 && c - can[0].n >= danger(S, p) * .5) ? can[0] : can[1];
    if (S.ph === 'ride' || S.ph === 'free') { const b = best(S, p, S.ph === 'ride' ? K.ride : 0); return b.i !== null && b.v > (S.ph === 'ride' ? K.ride : 0) ? can.find(m => m.i === b.i) : can[can.length - 1]; }
    // before the throw: build where it brings most, but keep enough for the next bill and, while places are free, for buying
    const free = PLACES.filter(i => S.own[i] < 0).length, hold = Math.max(danger(S, p), o.keep || 0) + (free > 2 ? 22 : 6), B = can.filter(m => m.m === 'build' && c - m.n >= hold); let b = null, v = 0;
    for (const m of B) { const x = lift(S, p, m.i) / Math.max(1, m.n); if (x > v) { v = x; b = m; } } return b && S.lim - S.t / 2 > 1 ? b : { m: 'roll' };
  }
  return { move, stand, card, danger, good };
})();
if (typeof module !== 'undefined') module.exports = AKB;
