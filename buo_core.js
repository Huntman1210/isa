// buo_core.js  the jigsaw itself, without any screen: shapes of the pieces, how they snap together, and how two phones' versions of the same puzzle are joined.
// The picture is W x H units, the table TW x TH, the same on every phone. Piece k sits in column k % C, row k / C of the picture.
// A puzzle is { g: when it was started, n: size, p: { k: [x, y, time, seat] }, l: { joint: seat } }
// p: where a part lies = where the picture's upper left corner would be if the whole picture hung on it. The newest entry in a part counts for the whole part.
// l: the joints that are closed, and who closed them. Joint 2k = piece k with the one on its right, 2k + 1 = with the one below
const BUO = (() => {
  const SIZES = [[3, 4], [5, 6], [7, 9], [9, 12]], W = 1000, H = 1308, TW = 1300, TH = 2160;
  const rnd = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const num = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const obj = o => !!o && typeof o === 'object' && !Array.isArray(o), clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
  const fresh = (n, g) => ({ g, n, p: {}, l: {} }), ok = d => obj(d) && typeof d.g === 'number' && SIZES[d.n] !== undefined && obj(d.p) && obj(d.l);
  const total = d => SIZES[d.n][0] * SIZES[d.n][1], cell = d => [W / SIZES[d.n][0], H / SIZES[d.n][1]];
  const home = (d, k) => { const [cw, ch] = cell(d), C = SIZES[d.n][0]; return [k % C * cw, Math.floor(k / C) * ch]; };
  const isEdge = (d, k) => { const [C, R] = SIZES[d.n], c = k % C, r = Math.floor(k / C); return !c || !r || c === C - 1 || r === R - 1; };
  const ends = (d, e) => [e >> 1, e & 1 ? (e >> 1) + SIZES[d.n][0] : (e >> 1) + 1];
  const joints = d => { const [C, R] = SIZES[d.n], L = []; for (let k = 0; k < C * R; k++) { if (k % C < C - 1) L.push(2 * k); if (k < C * (R - 1)) L.push(2 * k + 1); } return L; };

  // joining two versions: closed joints stay closed, the newest spot wins. The order of joining never matters
  const newer = (a, b) => a[2] !== b[2] ? a[2] > b[2] : a[3] !== b[3] ? a[3] > b[3] : a[0] !== b[0] ? a[0] > b[0] : a[1] >= b[1];
  function merge(a, b) {
    if (!a || !b) return a || b; if (a.g !== b.g) return a.g > b.g ? a : b; if (a.n !== b.n) return a.n > b.n ? a : b;
    const p = { ...a.p }, l = { ...a.l }; for (const k in b.p) if (!p[k] || !newer(p[k], b.p[k])) p[k] = b.p[k]; for (const e in b.l) l[e] = l[e] === undefined ? b.l[e] : Math.min(l[e], b.l[e]); return { g: a.g, n: a.n, p, l };
  }
  const eq = (x, y) => { const a = Object.keys(x); return a.length === Object.keys(y).length && a.every(k => y[k] !== undefined && String(x[k]) === String(y[k])); };
  const same = (a, b) => !a || !b ? a === b : a.g === b.g && a.n === b.n && eq(a.p, b.p) && eq(a.l, b.l);

  // at the start every piece lies somewhere else on the table, the same on both phones
  let kept = null;
  function spread(d) {
    if (kept && kept.g === d.g && kept.n === d.n) return kept.O;
    const T = total(d), [cw, ch] = cell(d), r = rnd(num(d.g + '.' + d.n)), cols = Math.ceil(Math.sqrt(T * (TW / cw) / (TH / ch))), rows = Math.ceil(T / cols), sx = TW / cols, sy = TH / rows, L = [...Array(cols * rows).keys()], O = [];
    for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    for (let k = 0; k < T; k++) { const c = L[k] % cols, w = Math.floor(L[k] / cols), h = home(d, k), jx = (r() - .5) * Math.max(0, sx - cw * 1.05), jy = (r() - .5) * Math.max(0, sy - ch * 1.05); O[k] = [Math.round((c + .5) * sx - cw / 2 + jx - h[0]), Math.round((w + .5) * sy - ch / 2 + jy - h[1])]; }
    kept = { g: d.g, n: d.n, O }; return O;
  }
  // the table as it is now: parts = [{ m: pieces, O: where it lies, t: when it was moved last }], of[k] = the part piece k belongs to
  function look(d) {
    const T = total(d), up = [...Array(T).keys()], top = k => { while (up[k] !== k) k = up[k] = up[up[k]]; return k; }, S = spread(d), of = [], parts = [];
    for (const e in d.l) { const [a, b] = ends(d, +e), x = top(a), y = top(b); if (x !== y) up[Math.max(x, y)] = Math.min(x, y); }
    for (let k = 0; k < T; k++) { const r = top(k); let P = r === k ? null : of[r]; if (!P) { P = { m: [], O: S[k], t: 0, e: null }; parts.push(P); } P.m.push(k); of[k] = P; const e = d.p[k]; if (e && (!P.e || newer(e, P.e))) { P.e = e; P.O = [e[0], e[1]]; P.t = e[2]; } }
    return { parts, of };
  }
  const parts = d => look(d).parts.length, done = d => ok(d) && Object.keys(d.l).length >= total(d) - 1 && parts(d) === 1;
  function within(d, P, x, y) {   // the whole part stays on the table
    const [cw, ch] = cell(d), H_ = P.m.map(m => home(d, m)), X = H_.map(h => h[0]), Y = H_.map(h => h[1]); return [clamp(x, 14 - Math.min(...X), TW - 14 - cw - Math.max(...X)), clamp(y, 14 - Math.min(...Y), TH - 14 - ch - Math.max(...Y))];
  }
  // letting go: the part with piece k now lies at x, y; true neighbours closer than tol snap on. busy(part): somebody holds that one
  function drop(d, k, x, y, seat, now, tol, busy) {
    const v = look(d), A = v.of[k], has = new Set(A.m), J = joints(d), made = []; let O = [x, y], t = A.t, first = true;
    for (;;) {
      let best = null, bd = first ? tol : tol * .75; for (const e of J) { const [a, b] = ends(d, e), i = has.has(a); if (i === has.has(b)) continue; const P = v.of[i ? b : a], q = Math.hypot(P.O[0] - O[0], P.O[1] - O[1]); if (q < bd && !(busy && busy(P))) { bd = q; best = P; } }
      if (!best) break; O = [...best.O]; first = false; t = Math.max(t, best.t); for (const m of best.m) has.add(m);
    }
    if (!first) for (const e of J) if (d.l[e] === undefined) { const [a, b] = ends(d, e); if (has.has(a) && has.has(b)) { d.l[e] = seat; made.push(e); } }
    O = within(d, { m: [...has] }, ...O); d.p[k] = [Math.round(O[0]), Math.round(O[1]), Math.max(now, t + 1), seat]; return made;
  }
  // spread out: the biggest part stays, smaller parts that cover each other move to the closest free place, then every single piece gets a free place near it
  function tidy(d, seat, now, busy) {
    const v = look(d), [cw, ch] = cell(d), one = v.parts.filter(P => P.m.length === 1 && !(busy && busy(P))), cover = [], moved = {}, lies = (m, O) => { const h = home(d, m); return [h[0] + O[0], h[1] + O[1]]; };
    for (const P of v.parts.filter(P => !one.includes(P)).sort((a, b) => b.m.length - a.m.length || a.m[0] - b.m[0])) {
      const clear = O => P.m.every(m => { const c = lies(m, O); return c[0] > -cw * .1 && c[1] > -ch * .1 && c[0] < TW - cw * .9 && c[1] < TH - ch * .9 && !cover.some(q => Math.abs(q[0] - c[0]) < cw * 1.08 && Math.abs(q[1] - c[1]) < ch * 1.08); }); let O = P.O;
      if (cover.length && !(busy && busy(P)) && !clear(O)) { let bd = 1e9; const h = home(d, P.m[0]); for (let y = 0; y <= TH - ch; y += ch * .34) for (let x = 0; x <= TW - cw; x += cw * .34) { const N = [Math.round(x - h[0]), Math.round(y - h[1])], q = Math.hypot(N[0] - P.O[0], N[1] - P.O[1]); if (q < bd && clear(N)) { bd = q; O = N; } } if (O !== P.O) d.p[P.m[0]] = moved[P.m[0]] = [O[0], O[1], Math.max(now, P.t + 1), seat]; }
      for (const m of P.m) cover.push(lies(m, O));
    }
    for (const f of [1.32, 1.2, 1.1, 1, .9, .8, .7, .6, .5]) {
      const cols = Math.max(1, Math.floor(TW / (cw * f))), rows = Math.max(1, Math.floor(TH / (ch * f))), sx = TW / cols, sy = TH / rows, free = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = (c + .5) * sx - cw / 2, y = (r + .5) * sy - ch / 2; if (!cover.some(q => Math.abs(q[0] - x) < cw * 1.02 && Math.abs(q[1] - y) < ch * 1.02)) free.push([x, y]); }
      if (free.length < one.length && f > .5) continue; const far = one.map(P => { const h = home(d, P.m[0]); return { k: P.m[0], t: P.t, h, x: h[0] + P.O[0], y: h[1] + P.O[1] }; });
      const pairs = far.flatMap((a, i) => free.map((q, j) => [Math.hypot(q[0] - a.x, q[1] - a.y), i, j])).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]), I = new Set(), Q = new Set(); for (const [, i, j] of pairs) { if (I.has(i) || Q.has(j)) continue; I.add(i); Q.add(j); const a = far[i]; d.p[a.k] = moved[a.k] = [Math.round(free[j][0] - a.h[0]), Math.round(free[j][1] - a.h[1]), Math.max(now, a.t + 1), seat]; } break;
    }
    return moved;
  }
  const score = d => { const s = [0, 0]; for (const e in d.l) s[d.l[e] ? 1 : 0]++; return s; }, took = d => { let t = d.g; for (const k in d.p) t = Math.max(t, d.p[k][2]); return t - d.g; };

  // the cut: every inner edge is three curves (one knob), a little different each time, the same on both phones
  function cuts(n, seed) {
    const [C, R] = SIZES[n], r = rnd(seed), cw = W / C, ch = H / R, M = Math.min(cw, ch), t = .1, E = {};
    const mk = (x0, y0, ux, uy, L) => {
      const f = r() < .5 ? 1 : -1, q = () => (r() * 2 - 1) * .042, a = q(), b = q(), c = q(), d = q(), e = q(), P = (l, w) => [x0 + ux * l * L + uy * w * f * M, y0 + uy * l * L + ux * w * f * M];
      return [P(0, 0), P(.2, a), P(.5 + b + d, -t + c), P(.5 - t + b, t + c), P(.5 - 2 * t + b - d, 3 * t + c), P(.5 + 2 * t + b - d, 3 * t + c), P(.5 + t + b, t + c), P(.5 + b + d, -t + c), P(.8, e), P(1, 0)];
    };
    for (let y = 1; y < R; y++) for (let x = 0; x < C; x++) E['h' + y + '_' + x] = mk(x * cw, y * ch, 1, 0, cw);
    for (let y = 0; y < R; y++) for (let x = 1; x < C; x++) E['v' + y + '_' + x] = mk(x * cw, y * ch, 0, 1, ch);
    return E;
  }
  function outline(E, n, k) {   // the piece's border as a list of points: first the start, then groups of three (curve) or one (straight)
    const [C, R] = SIZES[n], cw = W / C, ch = H / R, c = k % C, r = Math.floor(k / C), x = c * cw, y = r * ch, o = [[[x, y]]];
    const add = (e, back, end) => { if (!e) { o.push([end]); return; } const p = back ? [...e].reverse() : e; for (let i = 1; i < 10; i += 3) o.push([p[i], p[i + 1], p[i + 2]]); };
    add(r && E['h' + r + '_' + c], false, [x + cw, y]); add(c < C - 1 && E['v' + r + '_' + (c + 1)], false, [x + cw, y + ch]); add(r < R - 1 && E['h' + (r + 1) + '_' + c], true, [x, y + ch]); add(c && E['v' + r + '_' + c], true, [x, y]); return o;
  }
  function trace(P, o) { for (const g of o) if (g === o[0]) P.moveTo(...g[0]); else if (g.length === 1) P.lineTo(...g[0]); else P.bezierCurveTo(...g[0], ...g[1], ...g[2]); P.closePath(); return P; }
  return { SIZES, W, H, TW, TH, rnd, num, fresh, ok, total, cell, home, isEdge, ends, joints, merge, same, spread, look, parts, done, drop, tidy, score, took, cuts, outline, trace };
})();
if (typeof module !== 'undefined') module.exports = BUO;
