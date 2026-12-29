// buo_core.js  the jigsaw itself, without any screen: shapes of the pieces, how they snap together, and how two phones' versions of the same puzzle are joined.
// The picture is W x H units, the table is bigger (table(d)), the same on every phone. Piece k sits in column k % C, row k / C of the picture.
// Everything lies on one screen: no zoom, no scrolling. With 63 and 108 pieces the edges come first and the others wait in the box; they come out by themselves when there is room (feed).
// A puzzle is { g: when it was started, n: size, r: 1 = the pieces start turned, 0 = they stay straight, w: 3 = the table of one screen, p: { k: [x, y, time, seat, turn] }, l: { joint: seat } }
// p: how a part lies = where the picture's upper left corner would be if the whole picture hung on it, and how many quarter turns to the right. The newest entry in a part counts for the whole part.
// l: the joints that are closed, and who closed them. Joint 2k = piece k with the one on its right, 2k + 1 = with the one below
const BUO = (() => {
  const SIZES = [[3, 4], [5, 6], [7, 9], [9, 12]], W = 1000, H = 1308, ONE = [[1500, 2460], [1465, 2402], [1160, 1902], [1090, 1788]], FULL = .62, LEAST = [0, 0, 14, 18], TABLE = [[1640, 3400], [1410, 4200], [1210, 4730], [1120, 5180]], WIDE = [[2200, 3400], [2300, 3700], [2600, 4200], [3000, 4900]], BEFORE = [[1900, 3150], [2100, 3450], [2500, 4100], [3000, 4900]];   // ONE: the table, in the shape of a phone's screen. FULL: how full it may get before the box waits, but at least so many single pieces lie there (LEAST). TABLE, WIDE, BEFORE: where older puzzles were started (w = 2, 1, none)
  const rnd = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const num = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const obj = o => !!o && typeof o === 'object' && !Array.isArray(o), clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
  const head = d => { const h = { g: d.g, n: d.n }; if (d.r !== undefined) h.r = d.r; if (d.w) h.w = d.w; if (d.a !== undefined) h.a = d.a; return h; }, fresh = (n, g, r = 1) => ({ g, n, r, w: 3, p: {}, l: {} }), copy = d => ({ ...head(d), p: { ...d.p }, l: { ...d.l } }), ok = d => obj(d) && typeof d.g === 'number' && SIZES[d.n] !== undefined && obj(d.p) && obj(d.l);
  const table = d => (d.w === 3 ? ONE : d.w === 2 ? TABLE : d.w ? WIDE : BEFORE)[d.n], old = d => d.r === undefined ? table(d).map((x, i) => (x - [1300, 2160][i]) / 2) : [0, 0];   // old: tables from before turning came were small, they lie in the middle now
  const total = d => SIZES[d.n][0] * SIZES[d.n][1], cell = d => [W / SIZES[d.n][0], H / SIZES[d.n][1]];
  const home = (d, k) => { const [cw, ch] = cell(d), C = SIZES[d.n][0]; return [k % C * cw, Math.floor(k / C) * ch]; };
  // rot: a quarter turn to the right, r times. mid: the middle of piece k in the picture. at: where that middle lies on the table. from: the spot of the picture's corner when the middle of k lies at x, y
  const rot = (u, v, r) => { r &= 3; return r === 0 ? [u, v] : r === 1 ? [-v, u] : r === 2 ? [-u, -v] : [v, -u]; }, mid = (d, k) => { const h = home(d, k), c = cell(d); return [h[0] + c[0] / 2, h[1] + c[1] / 2]; }, at = (d, k, O, r) => { const q = rot(...mid(d, k), r); return [O[0] + q[0], O[1] + q[1]]; }, from = (d, k, x, y, r) => { const q = rot(...mid(d, k), r); return [x - q[0], y - q[1]]; };
  const isEdge = (d, k) => { const [C, R] = SIZES[d.n], c = k % C, r = Math.floor(k / C); return !c || !r || c === C - 1 || r === R - 1; };
  const ends = (d, e) => [e >> 1, e & 1 ? (e >> 1) + SIZES[d.n][0] : (e >> 1) + 1];
  const joints = d => { const [C, R] = SIZES[d.n], L = []; for (let k = 0; k < C * R; k++) { if (k % C < C - 1) L.push(2 * k); if (k < C * (R - 1)) L.push(2 * k + 1); } return L; };

  // joining two versions: closed joints stay closed, the newest spot wins. The order of joining never matters
  const newer = (a, b) => a[2] !== b[2] ? a[2] > b[2] : a[3] !== b[3] ? a[3] > b[3] : a[0] !== b[0] ? a[0] > b[0] : a[1] >= b[1];
  // a: when somebody first began this picture, on a phone that knew no puzzle of it. Starting over keeps it. Two different puzzles of one picture: with the same beginning the one started last counts, it was started over on purpose;
  // else the one with more joints. So a puzzle begun before the half built one of the other phone has arrived never pushes that one out. Older pages do not know a: such a puzzle belongs to the other one's beginning, or it is from before
  const began = (x, y) => x.a !== undefined ? x.a : y.a !== undefined && x.g < y.a ? x.g : y.a, counts = (x, y) => { const p = began(x, y), q = began(y, x), more = Object.keys(x.l).length - Object.keys(y.l).length; return p === q ? x.g > y.g : more ? more > 0 : p < q; };
  function merge(a, b) {
    if (!a || !b) return a || b; if (a.g !== b.g) return counts(a, b) ? a : b; if (a.n !== b.n) return a.n > b.n ? a : b; if (a.r !== b.r) return (a.r || 0) > (b.r || 0) ? a : b;
    const p = { ...a.p }, l = { ...a.l }; for (const k in b.p) if (!p[k] || !newer(p[k], b.p[k])) p[k] = b.p[k]; for (const e in b.l) l[e] = l[e] === undefined ? b.l[e] : Math.min(l[e], b.l[e]); return { ...head((a.w || 0) >= (b.w || 0) ? a : b), ...(a.a !== undefined ? { a: a.a } : b.a !== undefined && { a: b.a }), p, l };
  }
  const eq = (x, y) => { const a = Object.keys(x); return a.length === Object.keys(y).length && a.every(k => y[k] !== undefined && String(x[k]) === String(y[k])); };
  const same = (a, b) => !a || !b ? a === b : a.g === b.g && a.n === b.n && a.r === b.r && a.a === b.a && eq(a.p, b.p) && eq(a.l, b.l);

  // at the start the middle of the table is free for building, and the pieces lie around it, turned or straight, the same on both phones
  const wide = d => { const c = cell(d); return Math.max(...c) + .6 * Math.min(...c) + 6; };   // a piece with a knob on every side
  const nest = d => table(d).map((x, i) => Math.round((x - [W, H][i]) / 2));   // where the picture goes: the frame in the middle of the table. A part laid there clicks in and stays
  const far = (d, k, r) => { const t = table(d); return from(d, k, t[0] / 2, t[1] + 5000, r).map(Math.round); };   // the box is a spot far below the table
  let kept = null; const inner = (d, x, y, m) => Math.abs(x - table(d)[0] / 2) < W / 2 + m * .5 && Math.abs(y - table(d)[1] / 2) < H / 2 + m * .5;
  function spread(d) {
    if (kept && kept.g === d.g && kept.n === d.n && kept.r === d.r && kept.w === d.w) return kept.S;
    const [TW, TH] = table(d), T = total(d), m = Math.max(...cell(d)), r = rnd(num(d.g + '.' + d.n)), S = []; let L = [], gx = 0, gy = 0;
    if (d.w === 3) { for (let k = 0; k < T; k++) { const q = Math.floor(r() * 4), w = d.r === 1 ? q : 0; S[k] = { O: far(d, k, w), r: w }; } kept = { g: d.g, n: d.n, r: d.r, w: d.w, S }; return S; }   // all in the box: feed lays them out
    const u = d.w ? wide(d) : m * 1.2, e = m * (d.w ? .8 : .74); for (let f = d.w ? 2.1 : 1.6; L.length < T; f -= .01) { const C = Math.floor(TW / (m * f)), R = Math.floor(TH / (m * f)); gx = TW / C; gy = TH / R; L = []; for (let i = 0; i < C * R; i++) { const x = (i % C + .5) * gx, y = (Math.floor(i / C) + .5) * gy; if (!inner(d, x, y, m)) L.push([x, y]); } }
    for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    for (let k = 0; k < T; k++) { const x = clamp(L[k][0] + (r() - .5) * Math.max(0, gx - u), e, TW - e), y = clamp(L[k][1] + (r() - .5) * Math.max(0, gy - u), e, TH - e), q = Math.floor(r() * 4), w = d.r === 1 ? q : 0, O = from(d, k, x, y, w); S[k] = { O: [Math.round(O[0]), Math.round(O[1])], r: w }; }
    kept = { g: d.g, n: d.n, r: d.r, w: d.w, S }; return S;
  }
  // the table as it is now: parts = [{ m: pieces, O: where it lies, r: quarter turns, t: when it was moved last }], of[k] = the part piece k belongs to
  function look(d) {
    const T = total(d), up = [...Array(T).keys()], top = k => { while (up[k] !== k) k = up[k] = up[up[k]]; return k; }, S = spread(d), o = old(d), of = [], parts = [];
    for (const e in d.l) { const [a, b] = ends(d, +e), x = top(a), y = top(b); if (x !== y) up[Math.max(x, y)] = Math.min(x, y); }
    for (let k = 0; k < T; k++) { const q = top(k); let P = q === k ? null : of[q]; if (!P) { P = { m: [], O: S[k].O, r: S[k].r, t: 0, e: null }; parts.push(P); } P.m.push(k); of[k] = P; const e = d.p[k]; if (e && (!P.e || newer(e, P.e))) { P.e = e; P.O = [e[0] + o[0], e[1] + o[1]]; P.r = e[4] & 3; P.t = e[2]; } }
    if (d.w === 3) { const y = table(d)[1] + 2500; const n = nest(d); for (const P of parts) { P.box = P.O[1] > y; P.home = !P.r && Math.abs(P.O[0] - n[0]) < 1.5 && Math.abs(P.O[1] - n[1]) < 1.5; } } return { parts, of };
  }
  const parts = d => look(d).parts.length, done = d => ok(d) && Object.keys(d.l).length >= total(d) - 1 && parts(d) === 1;
  function within(d, m, O, r) {   // the whole part stays on the table
    const [TW, TH] = table(d), c = cell(d), X = [], Y = []; for (const k of m) { const h = home(d, k); for (const q of [rot(h[0], h[1], r), rot(h[0] + c[0], h[1] + c[1], r)]) { X.push(q[0]); Y.push(q[1]); } }
    return [clamp(O[0], 14 - Math.min(...X), TW - 14 - Math.max(...X)), clamp(O[1], 14 - Math.min(...Y), TH - 14 - Math.max(...Y))];
  }
  // a part that is too long to lie across the table lies upright instead
  function upright(d, m, O, r) { const [cw, ch] = cell(d), C = SIZES[d.n][0], x = m.map(k => k % C), y = m.map(k => Math.floor(k / C)), y0 = Math.min(...y), y1 = Math.max(...y) + 1; if (!(r & 1) || (y1 - y0) * ch <= table(d)[0] - 28) return [O, r]; const p = [(Math.min(...x) + Math.max(...x) + 1) / 2 * cw, (y0 + y1) / 2 * ch], q = rot(...p, r); return [[O[0] + q[0] - p[0], O[1] + q[1] - p[1]], 0]; }
  const entry = (d, O, t, seat, r) => { const q = old(d); return [Math.round(O[0] - q[0]), Math.round(O[1] - q[1]), t, seat, r]; };
  // the part with piece k now lies at O, turned r times; true neighbours that are turned the same way and lie closer than tol snap on, and so does its place in the frame. busy(part): somebody holds that one
  function lay(d, k, O, r, seat, now, tol, busy) {
    const v = look(d), A = v.of[k], has = new Set(A.m), J = joints(d), made = [], N = nest(d); let t = A.t, first = true, home = d.w === 3 && r === 0 ? null : false;
    for (;;) {
      let best = null, bd = first ? tol : tol * .75; if (home === null) { const q = Math.hypot(N[0] - O[0], N[1] - O[1]); if (q < bd) { bd = q; best = N; } } for (const e of J) { const [a, b] = ends(d, e), i = has.has(a); if (i === has.has(b)) continue; const P = v.of[i ? b : a]; if (P.r !== r || P.box) continue; const q = Math.hypot(P.O[0] - O[0], P.O[1] - O[1]); if (q < bd && !(busy && busy(P))) { bd = q; best = P; } }
      if (!best) break; if (best === N) { O = [...N]; home = true; continue; } O = [...best.O]; first = false; t = Math.max(t, best.t); for (const m of best.m) has.add(m);
    }
    if (!first) for (const e of J) if (d.l[e] === undefined) { const [a, b] = ends(d, e); if (has.has(a) && has.has(b)) { d.l[e] = seat; made.push(e); } }
    [O, r] = upright(d, [...has], O, r); d.p[k] = entry(d, within(d, [...has], O, r), Math.max(now, t + 1), seat, r); made.home = home === true && !A.home; return made;
  }
  const drop = (d, k, x, y, seat, now, tol, busy) => lay(d, k, [x, y], look(d).of[k].r, seat, now, tol, busy);
  function turn(d, k, seat, now, tol, busy) { const P = look(d).of[k]; let r = P.r + 1 & 3; if (upright(d, P.m, P.O, r)[1] !== r) r = r + 1 & 3; return lay(d, k, from(d, k, ...at(d, k, P.O, P.r), r), r, seat, now, tol, busy); }   // a quarter turn to the right around the middle of piece k
  // a puzzle that was started on an older table moves to the new one: what is joined stays joined and keeps its place around the middle, loose pieces are laid out anew. Both phones get the same
  function move(d, BX) {
    if (d.w === 3) return d; const a = table(d), N = { g: d.g + 1, n: d.n, r: d.r === 1 ? 1 : 0, w: 3, p: {}, l: { ...d.l } }, b = table(N);
    for (const P of look(d).parts) { const k = P.m[0]; if (P.m.length > 1) { const [O, r] = upright(N, P.m, [P.O[0] + (b[0] - a[0]) / 2, P.O[1] + (b[1] - a[1]) / 2], P.r); N.p[k] = entry(N, within(N, P.m, O, r), P.t || 1, 0, r); } else if (d.r === 1 && P.e) N.p[k] = entry(N, far(N, k, P.r), 1, 0, P.r); }
    settle(N, BX, 0, 2); feed(N, BX, 0, 3); return N;
  }
  // spread out: the biggest part stays, smaller parts that cover each other move to the closest free place, then every single piece gets a free place near it, outside the middle if there is room
  function tidy(d, seat, now, busy) {
    const [TW, TH] = table(d), v = look(d), m = Math.max(...cell(d)); v.parts = v.parts.filter(P => !P.box); const one = v.parts.filter(P => P.m.length === 1 && !(busy && busy(P))), cover = [], moved = {}, set = (P, O) => { d.p[P.m[0]] = moved[P.m[0]] = entry(d, O, Math.max(now, P.t + 1), seat, P.r); };
    for (const P of v.parts.filter(P => !one.includes(P)).sort((a, b) => b.m.length - a.m.length || a.m[0] - b.m[0])) {
      const clear = O => P.m.every(k => { const c = at(d, k, O, P.r); return c[0] > m * .45 && c[1] > m * .45 && c[0] < TW - m * .45 && c[1] < TH - m * .45 && !cover.some(q => Math.abs(q[0] - c[0]) < m * 1.08 && Math.abs(q[1] - c[1]) < m * 1.08); }); let O = P.O;
      if (cover.length && !(busy && busy(P)) && !clear(O)) { let bd = 1e9; for (let y = m * .5; y < TH; y += m * .34) for (let x = m * .5; x < TW; x += m * .34) { const N = from(d, P.m[0], x, y, P.r), q = Math.hypot(N[0] - P.O[0], N[1] - P.O[1]); if (q < bd && clear(N)) { bd = q; O = N; } } if (O !== P.O) set(P, O); }
      for (const k of P.m) cover.push(at(d, k, O, P.r));
    }
    for (const f of [wide(d) / m * 1.12, wide(d) / m, 1.32, 1.2, 1.1, 1, .9, .8, .7, .6, .5]) {
      const C = Math.max(1, Math.floor(TW / (m * f))), R = Math.max(1, Math.floor(TH / (m * f))), free = []; for (let i = 0; i < C * R; i++) { const x = (i % C + .5) * TW / C, y = (Math.floor(i / C) + .5) * TH / R; if (!cover.some(q => Math.abs(q[0] - x) < m * Math.max(1.05, f) * .99 && Math.abs(q[1] - y) < m * Math.max(1.05, f) * .99)) free.push([x, y, inner(d, x, y, 0) ? 900 : 0]); }
      if (free.length < one.length && f > .5) continue; const now_ = one.map(P => at(d, P.m[0], P.O, P.r));
      const pairs = now_.flatMap((a, i) => free.map((q, j) => [Math.hypot(q[0] - a[0], q[1] - a[1]) + q[2], i, j])).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]), I = new Set(), Q = new Set(); for (const [, i, j] of pairs) { if (I.has(i) || Q.has(j)) continue; I.add(i); Q.add(j); const P = one[i]; set(P, from(d, P.m[0], free[j][0], free[j][1], P.r)); } break;
    }
    return moved;
  }
  // no two parts may cover each other. boxes: the room each piece takes up, its body and every knob, as rectangles in the picture (E = the cut)
  function boxes(E, n) {
    const [C, R] = SIZES[n], cw = W / C, ch = H / R, L = []; for (let k = 0; k < C * R; k++) { const x = k % C, y = Math.floor(k / C); L.push([[x * cw, y * ch, (x + 1) * cw, (y + 1) * ch].map(Math.round)]); }
    for (const e in E) {
      const p = E[e], [y, x] = e.slice(1).split('_').map(Number), a = e[0] === 'h' ? 1 : 0, line = a ? y * ch : x * cw, bow = f => { const o = []; for (let i = 0; i <= 10; i++) { const t = i / 10, u = 1 - t; o.push([0, 1].map(j => u * u * u * p[f][j] + 3 * u * u * t * p[f + 1][j] + 3 * u * t * t * p[f + 2][j] + t * t * t * p[f + 3][j])); } return o; };
      const q = bow(3), X = q.map(z => z[0]), Y = q.map(z => z[1]), b = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)], out = b[a] + b[a + 2] > 2 * line, k = y * C + x, up = k - (a ? C : 1); b[out ? a : a + 2] = line; L[out ? up : k].push(b.map(Math.round));   // the knob belongs to the piece it grows out of
      const wave = [...bow(0), ...bow(6)].filter(z => (z[a] > line) !== out || z[1 - a] < b[1 - a] || z[1 - a] > b[3 - a]).map(z => z[a]); L[up][0][a + 2] = Math.ceil(Math.max(line, ...wave)); L[k][0][a] = Math.floor(Math.min(line, ...wave));   // and the edge is never quite straight
    }
    return L;
  }
  // the ground: what lies where. hold: the rectangles of a part (P.b, and P.q around all of them). hits: would P, laid at O, touch Q. free: the closest free place for P
  function ground(d, BX) {
    const [TW, TH] = table(d), m = Math.max(...cell(d)), g = Math.round(m * .025);
    const hold = P => { P.b = P.m.flatMap(k => BX[k].map(b => { const p = rot(b[0], b[1], P.r), q = rot(b[2], b[3], P.r); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; })); P.q = [0, 1, 2, 3].map(i => P.b.reduce((v, b) => i < 2 ? Math.min(v, b[i]) : Math.max(v, b[i]), i < 2 ? 1e9 : -1e9)); return P; };
    const meet = (a, b, x, y) => a[0] + x < b[2] + g && a[2] + x > b[0] - g && a[1] + y < b[3] + g && a[3] + y > b[1] - g, hits = (P, O, Q) => { const x = O[0] - Q.O[0], y = O[1] - Q.O[1]; return meet(P.q, Q.q, x, y) && P.b.some(a => meet(a, Q.q, x, y) && Q.b.some(b => meet(a, b, x, y))); };
    function free(P, others) {   // a map of all the places P could move to; every place where it would touch something is crossed out
      const s = Math.max(4, Math.round(m * .08)), i0 = Math.ceil((8 - P.q[0] - P.O[0]) / s), i1 = Math.floor((TW - 8 - P.q[2] - P.O[0]) / s), j0 = Math.ceil((8 - P.q[1] - P.O[1]) / s), j1 = Math.floor((TH - 8 - P.q[3] - P.O[1]) / s), w = i1 - i0 + 1, h = j1 - j0 + 1; if (w < 1 || h < 1) return null;
      const no = new Uint8Array(w * h); for (const Q of others) { const X = Q.O[0] - P.O[0], Y = Q.O[1] - P.O[1]; for (const b of Q.b) for (const a of P.b) { const ia = Math.max(i0, Math.floor((X + b[0] - a[2] - g) / s) + 1) - i0, ib = Math.min(i1, Math.ceil((X + b[2] - a[0] + g) / s) - 1) - i0, ja = Math.max(j0, Math.floor((Y + b[1] - a[3] - g) / s) + 1) - j0, jb = Math.min(j1, Math.ceil((Y + b[3] - a[1] + g) / s) - 1) - j0; if (ia <= ib) for (let j = ja; j <= jb; j++) no.fill(1, j * w + ia, j * w + ib + 1); } }
      let O = null, bd = Infinity; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!no[j * w + i]) { const x = (i + i0) * s, y = (j + j0) * s, q = x * x + y * y; if (q < bd) { bd = q; O = [P.O[0] + x, P.O[1] + y]; } } if (!O) return null;
      for (let q = s; q >= 1; q >>= 1) for (const a of [0, 1]) if (Math.abs(P.O[a] - O[a]) >= q) { const N = [...O]; N[a] += Math.sign(P.O[a] - O[a]) * q; if (!others.some(Q => hits(P, N, Q))) O = N; } return O;   // and as close as it gets
    }
    return { hold, hits, free, m, TW, TH };
  }
  // parts that cover each other: what is in the frame stays, then the bigger one, of two equal ones the one that lay there first; the other one slides to the closest free place. No place left: a part goes to its place in the frame, a single piece back into the box.
  // The same on both phones. busy(part): somebody holds that one. made: gets the joints that closed on the way
  function settle(d, BX, seat, now, busy, made = []) {
    const G = ground(d, BX), moved = {}, N = nest(d); for (let again = true, i = 0; again && i < 40; i++) {
      again = false; const L = look(d).parts.filter(P => !P.box && !(busy && busy(P))).sort((a, b) => (b.home ? 1 : 0) - (a.home ? 1 : 0) || b.m.length - a.m.length || a.t - b.t || a.m[0] - b.m[0]).map(G.hold);
      if (d.w === 3) for (const P of L) {   // joined on two phones at once, a part can end up too long to lie across, or reach over the side: upright again, and nothing sticks out, not even a knob
        const [U, r] = upright(d, P.m, P.O, P.r); if (r !== P.r) { P.r = r; G.hold(P); } const O = [clamp(U[0], 8 - P.q[0], G.TW - 8 - P.q[2]), clamp(U[1], 8 - P.q[1], G.TH - 8 - P.q[3])]; if (Math.hypot(O[0] - P.O[0], O[1] - P.O[1]) > 1) { P.O = O; d.p[P.m[0]] = moved[P.m[0]] = entry(d, O, Math.max(now, P.t + 1), seat, r); }
      }
      for (let i = 1; i < L.length; i++) {
        const P = L[i], k = P.m[0], on = L.slice(0, i).filter(Q => !Q.box); if (P.home || !on.some(Q => G.hits(P, P.O, Q))) continue; let O = G.free(P, L.filter(Q => Q !== P && !Q.box)) || G.free(P, on);
        if (!O && d.w === 3 && P.m.length > 1) { made.push(...lay(d, k, N, 0, seat, Math.max(now, P.t + 1), 1, busy)); moved[k] = d.p[k]; again = true; break; } if (!O && d.w === 3) { P.box = true; O = far(d, k, P.r); }
        if (O) { P.O = O; d.p[k] = moved[k] = entry(d, O, Math.max(now, P.t + 1), seat, P.r); }
      }
    }
    return moved;
  }
  // the box: first the parts that had to go back, then the edges, then ring by ring towards the middle. Out come as many as the table takes well, and always so many that something fits together. more = that many anyway, if there is a place
  const ring = (d, k) => { const [C, R] = SIZES[d.n], c = k % C, r = Math.floor(k / C); return Math.min(c, r, C - 1 - c, R - 1 - r); }, boxed = d => look(d).parts.reduce((n, P) => n + (P.box ? P.m.length : 0), 0);
  function feed(d, BX, seat, now, more = 0) {
    const out = {}; if (d.w !== 3) return out; const v = look(d), r = rnd(num(d.g + '.q' + d.n)), key = [...Array(total(d)).keys()].map(k => { const q = ring(d, k); return q + r() * (q ? 1.4 : 1); }), Q = v.parts.filter(P => P.box).sort((a, b) => b.m.length - a.m.length || key[a.m[0]] - key[b.m[0]]); if (!Q.length) return out;
    const G = ground(d, BX), [TW, TH] = table(d), [cw, ch] = cell(d), [CC] = SIZES[d.n], on = v.parts.filter(P => !P.box).map(G.hold), C = Math.max(1, Math.floor(TW / (cw * 1.34))), R = Math.max(1, Math.floor(TH / (ch * 1.34))), gx = TW / C, gy = TH / R, start = !Object.keys(d.l).length;
    const share = P => { const has = new Set(P.m); let u = 0; for (const k of P.m) u += 1 + .22 * ((k % CC && has.has(k - 1) ? 0 : 1) + (k % CC < CC - 1 && has.has(k + 1) ? 0 : 1) + (has.has(k - CC) ? 0 : 1) + (has.has(k + CC) ? 0 : 1)); return u * cw * ch / (TW * TH); };
    const match = () => joints(d).some(e => { const [a, b] = ends(d, e); return v.of[a] !== v.of[b] && !v.of[a].box && !v.of[b].box; }); let used = on.reduce((u, P) => u + share(P), 0), loose = on.filter(P => P.m.length === 1 && !P.home).length;
    for (const P of Q) {
      if (!(more-- > 0 || d.n < 2 || used + share(P) <= FULL || loose < LEAST[d.n] || !match())) break; G.hold(P); const w = P.q[2] - P.q[0], h = P.q[3] - P.q[1], put = (x, y) => [x - (P.q[0] + P.q[2]) / 2, y - (P.q[1] + P.q[3]) / 2]; let O = null, bs = -1e9;
      for (let i = 0; i < C * R; i++) {   // the places of a loose grid: a free one, at the start as far from the middle as possible, later where there is room
        const x = clamp((i % C + .5) * gx, w / 2 + 8, TW - w / 2 - 8), y = clamp((Math.floor(i / C) + .5) * gy, h / 2 + 8, TH - h / 2 - 8), N = put(x, y); if (on.some(q => G.hits(P, N, q))) continue;
        let near = G.m; for (const q of on) for (const b of q.b) near = Math.min(near, Math.max(q.O[0] + b[0] - x - w / 2, x - w / 2 - q.O[0] - b[2], q.O[1] + b[1] - y - h / 2, y - h / 2 - q.O[1] - b[3])); const s = Math.hypot((x - TW / 2) / TW, (y - TH / 2) / TH) * (start ? 9 : 1) + Math.min(near / G.m, .5) + r() * .3; if (s > bs) { bs = s; O = N; }
      }
      if (O) { const N = [O[0] + (r() - .5) * Math.max(0, gx - w), O[1] + (r() - .5) * Math.max(0, gy - h)]; if (N[0] + P.q[0] > 8 && N[1] + P.q[1] > 8 && N[0] + P.q[2] < TW - 8 && N[1] + P.q[3] < TH - 8 && !on.some(q => G.hits(P, N, q))) O = N; } else { P.O = put(TW / 2, TH / 2); O = G.free(P, on); if (!O) continue; }
      P.O = O; P.box = false; used += share(P); if (P.m.length === 1) loose++; on.push(P); out[P.m[0]] = d.p[P.m[0]] = entry(d, O, Math.max(now, P.t + 1), seat, P.r);
    }
    return out;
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
  return { SIZES, W, H, table, rnd, num, fresh, copy, ok, total, cell, home, rot, mid, at, from, isEdge, ends, joints, merge, same, spread, look, parts, done, drop, turn, tidy, boxes, settle, move, feed, boxed, nest, score, took, cuts, outline, trace };
})();
if (typeof module !== 'undefined') module.exports = BUO;
