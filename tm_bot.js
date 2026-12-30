// tm_bot.js  the computer players of Tamis!. TMB.move(S, me) -> a move for TM.play, or null when it is not me. It never looks at S.deck.
// easy: often just any card. normal: what this walk brings. hard: also what it does to the crown, to the bridge ahead and to the hand that stays
var TMB = (() => {
  const T = typeof TM !== 'undefined' ? TM : require('./tm_rules.js'), P = T.PALACE;
  const dice = S => { let x = (S.seed ^ Math.imul(S.v + 1, 2654435761)) | 0; return () => { x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
  function worth(S, me, m, hard) {
    const far = Math.max(...S.pos.filter((x, q) => q !== me && !S.out[q]), -1), race = S.crown < 0;
    if (m.m === 'dab') { const lead = S.pos[m.to] - S.pos[me], close = race && S.pos[m.to] > P * .55; return hard ? 1 + (close ? 1.4 : 0) + Math.max(-1, Math.min(1.6, lead / 9)) + (T.score(S, m.to) > T.score(S, me) ? .6 : 0) : 1.1 + Math.max(-.6, Math.min(1, lead / 10)); }
    const r = T.look(S, m); if (!r) return 0; const step = r.to - r.from; let v = r.treat + (r.spoon - S.spoon[me]) * (hard ? .8 : .6) + step * (race ? .17 : .1);
    if (r.stickyAt !== undefined && r.stickyAt !== null && r.stickyAt >= 0) v -= hard ? 1.25 : .8; if (r.arrive) v += T.K.arrive * .5 + (r.crown ? T.K.crown : 0);
    if (hard) { if (race && Math.max(far, S.pos[me]) > P * .45) v += step * .13; if (r.cut >= 0 && r.cut !== null && r.cut !== undefined && r.cut !== false) v += .35; if (S.max && 0) v += 0; if (T.K.max - S.spent[me] < (P - S.pos[me]) / 3.2) v += step * .15; }
    return v;
  }
  function move(S, me) {
    if (S.win !== -1 || S.turn !== me) return null; const L = T.legal(S, me); if (!L.length) return null; const mind = S.mind && S.mind[me] || 'normal', rnd = dice(S);
    if (mind === 'easy' && rnd() < .55) return L[Math.floor(rnd() * L.length)];
    let best = L[0], top = -1e9; for (const m of L) { const v = worth(S, me, m, mind === 'hard') + rnd() * (mind === 'hard' ? .04 : mind === 'normal' ? .5 : 1.6); if (v > top) { top = v; best = m; } } return best;
  }
  return { move, worth };
})();
if (typeof module !== 'undefined') module.exports = TMB;
