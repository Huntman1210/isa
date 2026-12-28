// wins.js  the list of our wins: one line per finished game, [id, when, which game, who won]. Nothing here touches the page.
// Both phones keep the whole list and join them when they meet; the id is made when the cards are dealt, so a game can never count twice
const WINS = (() => {
  const DAY = 864e5, FLIP = 4 * 36e5;   // a new day begins at 4 in the morning, in the time zone the table was opened in (tz = minutes from UTC, kept in the table), at the same moment on both phones
  const good = e => Array.isArray(e) && /^[a-z0-9]{4,12}$/.test(e[0]) && e[1] > 1.7e12 && e[1] < 1e14 && [0, 1, 2, 3].includes(e[2]) && [0, 1].includes(e[3]);
  const order = (a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[3] - b[3]);
  const join = (...lists) => { const by = new Map(); for (const e of lists.flat()) if (good(e)) { const o = by.get(e[0]); if (!o || order(e, o) < 0) by.set(e[0], e.slice(0, 4)); } return [...by.values()].sort(order); };
  const stamp = L => { let h = 2166136261; for (const c of JSON.stringify(L)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return L.length + '.' + (h >>> 0).toString(36); };   // two phones with the same stamp have the same list
  const day = (t, tz) => Math.floor((t + tz * 6e4 - FLIP) / DAY), flip = (d, tz) => (d + 1) * DAY + FLIP - tz * 6e4;   // flip: the moment day d is over
  const count = L => { const n = [0, 0]; for (const e of L) n[e[3]]++; return n; };
  const streak = L => { const best = [0, 0]; let n = 0, who = -1; for (const e of L) { n = e[3] === who ? n + 1 : 1; who = e[3]; best[who] = Math.max(best[who], n); } return best; };
  return { join, stamp, day, flip, count, streak };
})();
if (typeof module !== 'undefined') module.exports = WINS;
