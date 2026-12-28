// kr_bot.js  computer players of middling skill. KRB.move(S, seat) -> a move for KR.play, or null when it is not that seat
var KRB = (() => {
  const R = typeof KR !== 'undefined' ? KR : require('./kr_rules.js'), { K } = R;
  const T = { run: .25, luck: 22, foes: 60, cover: 25 };   // run: likes to push on with the piece that has come furthest (below 0: brings all along together). luck: the bit of chance that makes them human. foes: the same for the two computers that race against a team of people (more = weaker). cover: likes to hit what is close behind the partner
  // how many opposing pieces stand 1 to 6 squares behind this square and could hit it with one roll
  const danger = (S, seat, id) => { if (id[0] !== 't' || R.SAFE.has(id)) return 0; const at = +id.slice(1); let n = 0; for (const q of S.seats) if (!R.mates(S, q, seat)) for (const w of S.pos[q]) if (w >= 0 && w <= K.last) { const d = (at - (q * K.start + w) + 2 * K.track) % K.track; if (d > 0 && d < 7 && w + d <= K.last) n++; } return n; };
  function value(S, me, m) {
    const seat = m.owner === undefined ? me : m.owner, w = S.pos[seat][m.piece]; let v = m.out ? 45 : w * T.run;                                            // bring pieces out; else rather the one that has come furthest
    for (const b of m.bump) v += 60 + S.pos[b.seat][b.piece];                                             // a bump, and more so when it hurts
    if (S.teams && m.bump.length) { const at = +m.to.slice(1), q = R.other(seat); for (const u of S.pos[q]) if (u >= 0 && u <= K.last && !R.SAFE.has(R.idAt(q, u))) { const d = ((q * K.start + u) - at + 2 * K.track) % K.track; if (d > 0 && d < 7) v += T.cover; } }
    if (S.push && !m.home && m.to[0] === 't' && S.pos[R.other(seat)].some((u, i) => u >= 0 && R.idAt(R.other(seat), u, i) === m.to)) v += 12;
    if (m.home) v += 55; else if (m.to[0] === 'l') v += 22; else if (m.safe) v += 18;
    if (!m.out) v += danger(S, seat, m.from) * (12 + w / 2.5) - (R.SAFE.has(m.from) ? 8 : 0) - (m.from[0] === 'l' && !m.home ? 15 : 0);   // run away from danger, leave a safe place only for something
    return v - danger(S, seat, m.to) * (12 + (m.out ? 0 : w) / 2.5);
  }
  function move(S, seat, rnd) {
    const c = R.can(S, seat); if (c.length < 2) return c[0] || null; rnd = rnd || (S.cpu[seat] ? R.seeded(S.r ^ (S.v * 7919)) : Math.random);
    const luck = S.teams && S.cpu[seat] && S.cpu[R.other(seat)] ? T.foes : T.luck; let best = null, top = -1e9; for (const m of c) { const v = value(S, seat, m) + rnd() * luck; if (v > top) { top = v; best = m; } } return best;
  }
  return { T, move, danger };
})();
if (typeof module !== 'undefined') module.exports = KRB;
