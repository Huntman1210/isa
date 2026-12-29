// pw_brain.js  a sensible simple player for Superpowers: the tests play with it, and it can be the computer opponent. brain(S, me, rnd, set) gives the next table. It never looks at cards a person could not see (Mind shows them when it is used)
(() => {
const make = (R, PW) => {
  const C = R.CARDS, sign = v => !/^\d$/.test(v), COL = ['r', 'y', 'g', 'b'], SET = { fire: 0, lightning: 3, ice: 99, time: 1, mind: 99, magnet: 1, portal: 1, portalMax: 9 };   // when to use the power, see wants()
  const count = (S, p) => { const n = { r: 0, y: 0, g: 0, b: 0 }; for (const k of S.hands[p]) if (C[k].c !== 'w' && !PW.frozen(S, p, k)) n[C[k].c]++; return n; }, most = n => COL.reduce((a, c) => n[c] > n[a] ? c : a, 'r');
  const fits = (S, k) => { const c = C[k], t = C[R.topCard(S)]; return c.c === 'w' || c.c === S.color || c.v === t.v; };
  function value(S, me, k, n) {   // how much I like to play this card now
    const { c, v } = C[k], w = S.pw, you = 1 - me, few = S.hands[you].length <= 3, wild = c === 'w', plus = v[0] === '+', up = w && w.up[you], still = w && w.time[me] > 0;
    let x = (wild ? -6 : 0) + (n[c] || 0) * .5;
    if (sign(v) && v !== 'wild') x += up ? (plus ? (few ? -1 : -4) : 1) : wild ? (few || still ? 9 : -2) : (few ? 4 : .6) + (still ? 3 : 0);
    if (S.hands[me].length === 2 && !up && ['skip', 'rev', '+2'].includes(v) && S.hands[me].some(x => x !== k && !PW.frozen(S, me, x) && (C[x].c === c || C[x].c === 'w' || C[x].v === v))) x += 20;   // and then the last one goes too
    return x;
  }
  function move(S, me, rnd = Math.random) {   // the ordinary part of a turn
    const n = count(S, me), best = most(n), own = S.hands[me].some(k => C[k].c === S.color && !PW.frozen(S, me, k)); if (S.ask === me) return PW.color(S, me, best);
    let k = -1, top = -1e9; for (const x of S.hands[me]) if (PW.canPlay(S, me, x) && !(C[x].v === '+4' && !S.pend && own)) { const y = value(S, me, x, n) + rnd(); if (y > top) { top = y; k = x; } }
    if (k >= 0) return PW.play(S, me, k, C[k].c === 'w' ? best : undefined); return S.drew >= 0 ? PW.pass(S, me) : PW.draw(S, me);
  }
  const keep = (S, k, n) => (C[k].c === 'w' ? 5 : 0) + (fits(S, k) ? 2.5 : 0) + (sign(C[k].v) ? 1 : 0) + (n[C[k].c] || 0) * .4;   // how good a card is to keep: a wild, one that fits now, a sign, a color I have more of
  function chain(S, me) {   // how many cards could I put down one after the other
    let left = S.hands[me].filter(k => !PW.frozen(S, me, k)), c = S.color, v = C[R.topCard(S)].v, m = 0; const same = x => left.filter(k => C[k].c === C[x].c).length;
    for (;;) {
      const f = left.filter(k => C[k].c === 'w' || C[k].c === c || C[k].v === v); if (!f.length) return m; const n = new Map(f.map(k => [k, (C[k].c === 'w' ? 100 : 0) - same(k)])), k = f.reduce((a, b) => n.get(b) < n.get(a) ? b : a); left = left.filter(x => x !== k);
      if (C[k].c === 'w') { const n = { r: 0, y: 0, g: 0, b: 0 }; for (const x of left) if (n[C[x].c] !== undefined) n[C[x].c]++; c = most(n); } else c = C[k].c; v = C[k].v; m++;
    }
  }
  function args(S, me) {   // what I would do with my power now
    const id = S.pw.id[me], h = S.hands[me], n = count(S, me);
    if (id === 'fire' || id === 'lightning') return { cards: [...h].sort((a, b) => keep(S, a, n) - keep(S, b, n)).slice(0, PW.burn(S, me)) };
    if (id === 'magnet') {   // the best set of colors, as many as the level allows
      const have = COL.filter(c => h.some(k => C[k].c === c)), max = PW.much(S, me), sets = [[]]; for (const c of have) for (const x of [...sets]) if (x.length < max) sets.push([...x, c]);
      const score = L => { const l = h.filter(k => !L.includes(C[k].c)), one = l.length ? l : h; return h.length - l.length + (l.length <= 1 && one.some(k => fits(S, k)) ? 10 : 0) + (one.some(k => fits(S, k)) ? .6 : 0); }, best = sets.slice(1).map(x => [x, score(x)]).reduce((a, b) => b[1] > a[1] ? b : a)[0];
      return { colors: best, n: Math.min(h.length - 1, h.filter(k => best.includes(C[k].c)).length) };
    }
    if (id === 'mind' && !PW.stopped(S, me)) {   // take their best card, give my worst
      const t = S.hands[1 - me], good = k => keep(S, k, n) + (t.length === 1 && fits(S, k) ? 9 : 0) + (sign(C[k].v) ? 1 : 0) + (C[k].v === '+4' ? 1.5 : 0);
      const give = [...h].sort((a, b) => keep(S, a, n) - keep(S, b, n)), take = [...t].sort((a, b) => good(b) - good(a)), m = Math.min(PW.much(S, me), h.length, t.length); let i = 1; while (i < m && good(take[i]) > keep(S, give[i], n)) i++; return { give: give.slice(0, i), take: take.slice(0, i) };
    }
    return {};
  }
  function wants(S, me, set = SET) {   // is now a good moment? A power that is not grown yet is used soon, so that it grows
    const id = S.pw.id[me], h = S.hands[me].length, t = S.hands[1 - me].length, lv = PW.level(S, me), soon = lv < 3 ? set.soon || 0 : 0; if (S.pw.up[1 - me] && ['lightning', 'ice', 'mind', 'portal'].includes(id)) return false;   // a shield is up over there: first play a skip or a plain card
    if (id === 'fire' || id === 'lightning') { const b = args(S, me).cards; return h > (id === 'fire' ? set.fire : set.lightning) - soon || t <= 2 || (h - b.length === 1 && S.hands[me].some(k => !b.includes(k) && fits(S, k))); } if (id === 'ice') return t <= set.ice + soon;
    if (id === 'time') return chain(S, me) >= Math.min(h, set.time + (set.timeUp || 0) * (lv - 1)) || (t <= 2 && chain(S, me) > 1);
    if (id === 'mind') return h <= set.mind || t <= 2; if (id === 'magnet') { const a = args(S, me); return a.n >= set.magnet + (lv - 1) * (set.magnetUp || 0) - (soon ? 1 : 0) || h - a.n <= 1 || t <= 2; } if (id === 'portal') return (h - t + (lv - 1) * (set.portalUp || 0) >= set.portal && t <= (set.portalMax || 5)) || (t === 1 && h > 1); return true;
  }
  function brain(S, me, rnd = Math.random, set = SET) {
    if (S.pw && !S.pw.id[me]) return PW.choose(S, me, S.pw.offer[me][Math.floor(rnd() * 3)]);
    if (S.pw && PW.ready(S, me) && wants(S, me, set)) { const N = PW.use(S, me, args(S, me)); if (N) return N; }
    return move(S, me, rnd);
  }
  return Object.assign(brain, { move, args, wants, SET, chain });
};
if (typeof module !== 'undefined') module.exports = make; else window.PWBRAIN = make({ CARDS, topCard }, window.PW);
})();
