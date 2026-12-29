// buo_cpu.js  the computer at the puzzle table: buo.html?cpu=1. It sits on the other side of the same table, takes one piece at a time, carries it over and snaps it in. Whoever closes more joints wins.
// It plays with the same messages as a second phone (mv = a part in its hand, dr = laid down), so the table shows it like a person. H = what the table lets it see: { Z, cur(), boxes(id, n), held(): the part in my hand or null, touched(): when the screen was touched last, quiet(): nothing open over the table, event }
const BUOCPU = (() => {
  const B = BUO, now = () => Date.now(), R = Math.random, r = ([a, b]) => a + R() * (b - a);
  // seconds between two pieces, how often it tries a wrong place first, how fast the hand is, how often it takes the piece that closes the most
  const PACE = [{ wait: [11, 19], wrong: .3, hand: .55, best: .15 }, { wait: [5.5, 10], wrong: .12, hand: .8, best: .5 }, { wait: [2.2, 4.6], wrong: .03, hand: 1.2, best: .85 }], REST = 45000;   // REST: nobody has touched the screen for so long: it waits for you
  function table(me, on) {   // the same handle as table() in net.js, on this phone alone
    const key = 'isa.cpu.buo.' + me; let S = null; try { S = JSON.parse(localStorage.getItem(key)); if (!S || S.buo !== 1 || !S.z) S = null; } catch (e) { S = null; }
    return { get S() { return S; }, put(N) { S = N; try { localStorage.setItem(key, JSON.stringify(S)); } catch (e) {} on.state(S); }, say() {} };
  }
  // every part that could go somewhere right now: to its place in the frame or onto a part that belongs beside it. n = how many joints that closes
  function moves(d, busy) {
    const v = B.look(d), N = B.nest(d), L = [], near = new Map(); for (const e of B.joints(d)) if (d.l[e] === undefined) { const [a, b] = B.ends(d, e), P = v.of[a], Q = v.of[b]; if (P === Q || P.box || Q.box) continue; for (const [x, y] of [[P, Q], [Q, P]]) { if (!near.has(x)) near.set(x, new Map()); near.get(x).set(y, (near.get(x).get(y) || 0) + 1); } }
    const edge = P => P.m.some(k => B.isEdge(d, k)), any = v.parts.some(P => P.home);
    for (const P of v.parts) {
      if (P.box || P.home || busy(P)) continue; let home = 0; const M = near.get(P) || new Map(); for (const [Q, n] of M) if (Q.home) home += n;
      if (home || (!any && edge(P))) L.push({ P, to: null, n: home }); for (const [Q, n] of M) if (!Q.home && !busy(Q) && Q.m.length >= P.m.length && P.m.length < 4) L.push({ P, to: Q.m[0], n });
    }
    if (!L.length) for (const P of v.parts) if (!P.box && !P.home && !busy(P)) L.push({ P, to: null, n: 0 }); return { L, N, v };
  }
  function pick(d, busy, best) { const { L, N } = moves(d, busy); if (!L.length) return null; const top = Math.max(...L.map(m => m.n)), good = R() < best ? L.filter(m => m.n === top) : L.filter(m => m.n > 0), from = good.length ? good : L, m = from[Math.floor(R() * from.length)]; return { k: m.P.m[0], to: m.to, N }; }
  const goal = (d, m) => { if (m.to === null) return { O: m.N, r: 0 }; const Q = B.look(d).of[m.to]; return { O: Q.O, r: Q.r }; };
  function lay(d, m, bot, busy, BX, tol) {   // lets go of the part above its goal. What changed is said like a phone would say it
    const g = goal(d, m), D = B.copy(d), made = B.drop(D, m.k, g.O[0] + (R() - .5) * tol * .5, g.O[1] + (R() - .5) * tol * .5, bot, now(), tol, busy), p = { ...B.settle(D, BX, bot, now(), busy, made) }; if (made.length || made.home) Object.assign(p, B.feed(D, BX, bot, now())); p[m.k] = D.p[m.k]; const l = {}; for (const e of made) l[e] = bot; return { p, l, made: made.length, home: made.home };
  }
  function play(H, me) {
    const bot = 1 - me; let next = 0, seq = now(), id = null, g = 0, m = null; const tell = x => H.event({ q: id, g, c: ++seq, ...x }), busy = P => { const h = H.held(); return h !== null && P.m.includes(h); }, L = () => PACE[CPU.level()];
    const rest = f => { next = now() + r(L().wait) * 1000 * f; }, middle = (d, k, O, t) => B.at(d, k, O, t);
    setInterval(() => {   // the next piece
      if (m) return; const cur = H.cur(), d = cur && H.Z[cur]; if (!d || !H.quiet() || document.hidden || B.done(d)) { id = null; return; }
      if (cur !== id || d.g !== g) { id = cur; g = d.g; rest(1.1); return; } if (now() < next || now() - H.touched() > REST) return;
      const s = B.score(d), ahead = (s[bot] - s[me]) / Math.max(12, B.total(d)); m = pick(d, busy, L().best); if (!m) return rest(.5); m.after = 1 + Math.max(-.35, Math.min(.6, ahead * 2)); turn();   // far ahead it takes its time, far behind it hurries a little
    }, 250);
    const fine = () => H.cur() === id && H.Z[id] && H.Z[id].g === g && H.quiet() && !busy(B.look(H.Z[id]).of[m.k]), stop = () => { if (m && m.up && H.cur() === id) tell({ t: 'dr' }); m = null; rest(.4); };
    function turn() {   // a piece that lies turned is turned first, a quarter at a time
      if (!m || !fine()) return stop(); const d = H.Z[id], P = B.look(d).of[m.k], t = goal(d, m).r; if (P.r === t) return setTimeout(carry, 160); const D = B.copy(d); B.turn(D, m.k, bot, now(), 0, busy); tell({ t: 'dr', p: { [m.k]: D.p[m.k] }, l: {} }); setTimeout(turn, 420 / L().hand);
    }
    function carry() {
      if (!m || !fine()) return stop(); const d = H.Z[id], P = B.look(d).of[m.k], a = [...P.O], g0 = goal(d, m), T = B.table(d), miss = R() < L().wrong ? [(R() - .5) * T[0] * .3, (R() - .5) * T[1] * .16] : null, way = [], add = O => way.push(O);
      if (miss) { add([g0.O[0] + miss[0], g0.O[1] + miss[1]]); add([g0.O[0] + miss[0] * .8, g0.O[1] + miss[1] * 1.2]); } add(null); let i = 0, from = a, t0 = performance.now(), ms = 0; const bow = (R() - .5) * .22; m.up = true;
      const step = () => {
        if (!m) return; if (!fine()) return stop(); const to = way[i] || goal(H.Z[id], m).O; if (!ms) ms = (340 + Math.hypot(to[0] - from[0], to[1] - from[1]) * .62) / L().hand;
        const q = Math.min(1, (performance.now() - t0) / ms), e = q < .5 ? 4 * q * q * q : 1 - (-2 * q + 2) ** 3 / 2, b = Math.sin(Math.PI * e) * bow, x = to[0] - from[0], y = to[1] - from[1]; tell({ t: 'mv', k: m.k, x: Math.round(from[0] + x * e - y * b), y: Math.round(from[1] + y * e + x * b) });
        if (q < 1) return setTimeout(step, 45); if (++i < way.length) { from = to; ms = 0; t0 = performance.now() + 170; return setTimeout(step, 170); } setTimeout(down, 120);
      }; step();
    }
    function down() { if (!m || !fine()) return stop(); const d = H.Z[id], c = B.cell(d), x = lay(d, m, bot, busy, H.boxes(id, d.n), .3 * Math.min(...c)), after = m.after; m = null; tell({ t: 'dr', p: x.p, l: x.l }); rest(after); }
    return { get busy() { return !!m; } };
  }
  return { table, play, moves, pick, lay, goal, PACE };
})();
