// ak_bot.js  a sensible computer player for tests and practice games. AKB.move(S, me) -> a move for AK.play, or null when it is not me
var AKB = (() => {
  const A = typeof AK !== 'undefined' ? AK : require('./ak_rules.js'), { K, STOPS, PLACES, N } = A, other = p => 1 - p;
  const mix = []; for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) mix[a + b] = (mix[a + b] || 0) + 1 / 36;   // how likely each roll is
  // the worst bill that can really come with the next roll: what to keep in the pocket
  const danger = (S, p) => { let worst = 0; for (let d = 2; d < 13; d++) { const i = (S.pos[p] + d) % N; if (S.own[i] === other(p) && mix[d] > .05) worst = Math.max(worst, A.rent(S, i)); } return worst; };
  // what taking place i means: 3 completes my group, 2 breaks up a pair of theirs, 1 gives me a pair, 0 nothing special
  const plan = (S, p, i) => { const m = A.mates(i).filter(j => j !== i), mine = m.filter(j => S.own[j] === p).length, theirs = m.filter(j => S.own[j] === other(p)).length; return mine === 2 ? 3 : theirs === 2 || (theirs === 1 && S.own[i] === other(p)) ? 2 : mine === 1 ? 1 : 0; };
  // visits still to come: the other player passes each stop about once in three and a half turns
  const visits = S => Math.min(S.lim - S.t / 2, S.len === 2 ? 20 : 99) / 3.4;
  function move(S, p, o = {}) {
    const can = A.can(S, p); if (!can.length) return null; const cash = S.cash[p], keep = Math.max(o.keep || 100, Math.min(danger(S, p), 450)), left = visits(S), end = S.len !== 2 && S.lim - S.t / 2 < 2.5;
    if (S.ph === 'roll') {
      const free = PLACES.filter(i => S.own[i] < 0).length, hold = keep + (free > 3 ? 150 : 0); let best = null, top = 0;
      for (const m of can) if (m.m === 'build' && cash - m.n >= hold) {
        const l = A.level(S, m.i), f = A.full(S, m.i), gain = A.rentAt(m.i, l + 1, f) - A.rentAt(m.i, l, f), guard = !l && !f ? (plan(S, other(p), m.i) + 1) * 15 : 0;   // a first Hut also protects the place from Mine!
        const v = (gain * left + guard) / m.n; if (v > top) { top = v; best = m; }   // money spent on buildings still counts at the end, so any rent on top is a win
      }
      return best && !end ? best : { m: 'roll' };
    }
    const i = S.pos[p], price = i => STOPS[i].price;
    if (S.ph === 'buy') return cash - price(i) >= (plan(S, p, i) >= 2 ? 0 : Math.min(keep, 200)) ? can[0] : can[1];
    if (S.ph === 'mine') { const w = plan(S, p, i), spare = cash - can[0].n; if (o.mine === 0 || (end && o.mine !== 1)) return can[1]; if (o.mine === 1) return spare >= keep ? can[0] : can[1]; return (w === 3 && spare >= 50) || (w === 2 && spare >= keep && left > 1.5) || (w === 1 && spare >= keep + 250 && left > 3) ? can[0] : can[1]; }
    let best = null, top = 0;   // the ferry: a free place I can pay, or one I can take over to complete a group
    for (const m of can) if (m.m === 'sail') {
      const j = m.i, w = plan(S, p, j); let v = 0;
      if (S.own[j] < 0 && cash - m.n - price(j) >= (w >= 2 ? 0 : 100)) v = 100 + w * 1000 + price(j);
      else if (S.own[j] === other(p) && w === 3 && !A.safe(S, j) && cash - m.n - A.rent(S, j) - A.minePrice(S, j) >= 50 && !end) v = 2500 + price(j);
      if (v > top) { top = v; best = m; }
    }
    return best || { m: 'stay' };
  }
  return { move, plan, danger };
})();
if (typeof module !== 'undefined') module.exports = AKB;
