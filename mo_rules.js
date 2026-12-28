// mo_rules.js  the rules of "Mo or Toad": rounds, cards, hearts, crowns, and every number both devices must know alike. No pictures, no network
'use strict';
const MOR = (() => {
  // c: bull = shoot five bullseyes, drive = the driving test, mo = save Mo from the toads. lv: how hard
  const ROUNDS = [
    { w: 'gate', c: 'bull', lv: 1, name: 'Castle Gate', task: 'Shoot 5 bullseyes!' },
    { w: 'road', c: 'drive', lv: 2, name: 'Dragon Road', task: 'Drive! Do not crash!' },
    { w: 'tower', c: 'mo', lv: 3, name: 'Dragon Tower', task: 'Save Mo from the toads!' },
  ];
  const HEARTS = 5, MAX = 9, NEED = 5, HURRY = 40, BATTLE = 90;
  // the same luck on both devices: numbers made from the game's name, the round and a word
  const seed = (...a) => { let h = 2166136261; for (const c of a.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const rnd = (...a) => { let s = seed(...a); return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const mix = (list, R) => { const d = [...list]; for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
  const deck = (g, r, seat) => mix(['mo', 'mo', 'toad'], rnd(g, 'cards', r, seat));
  const hearts = (mos, card) => Math.max(1, Math.min(MAX, HEARTS + mos - (card === 'toad' ? 2 : 0)));
  // steps of a round; "round * 10 + step" says who is how far
  const LOAD = 0, IN = 1, GO = 2, DONE = 3, PICK = 4, READY = 5, FIGHT = 6, OVER = 7, at = f => f.r * 10 + f.st;
  const fresh = (g, hero) => ({ g, r: 0, st: LOAD, have: 0, ok: 0, pick: -1, card: '', mos: 0, h: HEARTS, lost: [], hero });
  // the waves of toads: when, from where, how big. Both devices make the same list, so a toad stands at the same place on both
  function waves(g, r, lv) {
    const R = rnd(g, 'toads', r), W = [], N = [5, 7, 9].map(n => n + (lv - 3 > 0 ? lv - 3 : 0) * 2); let id = 0;
    for (let w = 0; w < 3; w++) { const L = []; let a = R() * 7, t = .4; for (let i = 0; i < N[w]; i++) { a += 1.1 + R() * 2.4; const big = w > 0 && R() < .16 + .1 * w; L.push({ id: id++, a, t, v: (big ? 1.25 : 1.6 + .2 * w) * (1 + R() * .25), big, hp: big ? 3 : 1, sway: R() * 6 }); t += (w ? 1.5 : 2) * (.7 + R() * .6); } W.push(L); }
    return W;
  }
  return { ROUNDS, HEARTS, MAX, NEED, HURRY, BATTLE, seed, rnd, mix, deck, hearts, LOAD, IN, GO, DONE, PICK, READY, FIGHT, OVER, at, fresh, waves };
})();
if (typeof module === 'object') module.exports = MOR;
