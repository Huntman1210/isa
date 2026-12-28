// kr_table.js  the shared table of Karera! on two phones, on top of table() in net.js. One object: KRT. How to use it: src/karera/RULES_API.md
// Both phones keep the table and only a move the rules allow can change it. The table with more moves always wins: a new game that starts from nothing has v 1,
// so a phone that lost its storage can never push away a fuller table.
var KRT = (() => {
  const SPACE = 'karera', LOOK = 3000, BEAT = 350, SELF = 6000, TAKE = 15000;   // how long an empty phone looks for a game; the pause before a computer plays; when it plays although the screen never asked; when a phone takes over from the other one that is there but silent
  let T = null, on = {}, i = 0, me = 0, names = [], ready = false, timer = 0, quit = 0, told = false, line = false, here = false, solo = false, P = null, cpuT = 0, due = 0, dueV = '', X = null;   // X: the shared table as the screen holds it
  const call = (f, ...a) => { if (on[f]) on[f](...a); }, mem = () => 'isa.kr.solo.' + me, S = () => solo ? P : X, mod = (a, b) => ((a % b) + b) % b;
  const isReady = () => { clearTimeout(timer); timer = 0; if (!ready) { ready = true; call('onReady'); } };
  // ---- computer seats. The phone of the player who sits before a computer plays it; when that phone is away, the other one
  const job = N => N && N.win < 0 && N.cpu[N.turn] === 1, mine = N => solo || mod(N.turn - 1, 4) === me || !here;
  function playCpu(v, g) { const N = S(); if (!job(N) || N.v !== v || N.g !== g) return; put(KR.play(N, N.turn, KRB.move(N, N.turn))); }
  function arm(ms) { const N = S(); if (!job(N)) return clearTimeout(cpuT); const at = Date.now() + ms; const id = N.g + '.' + N.v; if (dueV === id && due > Date.now() && due <= at) return; clearTimeout(cpuT); due = at; dueV = id; cpuT = setTimeout(playCpu, ms, N.v, N.g); }   // asked again and again: the first promise counts
  function cpu() { const N = S(); if (job(N)) arm(mine(N) ? BEAT : TAKE); }
  function put(N) { if (!N) return; if (!solo) return T.put(N); const b = P; P = N; try { localStorage.setItem(mem(), JSON.stringify(P)); } catch (e) {} changed(P, b); }
  function changed(N, before) { arm(mine(N) ? SELF : TAKE); call('onTable', N, before); }
  // ---- the shared table
  function state(N, before) {
    isReady(); if (quit !== N.g) quit = 0; else if (N.win < 0) setTimeout(again, 0);   // I gave up, and a move of the other phone crossed it: say it again
    // both phones made the same table on their own and net.js took the other one's copy: nothing to show, but the screen goes on with the object it has.
    // So that object is brought up to date and stays THE table (a new object here left the screen without any allowed move: the freeze of build 41 to 45)
    if (X && X !== N && X.g === N.g && X.v === N.v && JSON.stringify([X.ev, X.pos]) === JSON.stringify([N.ev, N.pos])) { for (const f in X) if (!(f in N)) delete X[f]; Object.assign(X, N); return; }
    X = N; if (solo) return behind(); changed(N, before);
  }
  // I am at the practice table, the other phone still sees me here: the computer after me in the shared race goes on playing
  function behind() { const N = X; if (solo && job(N) && mod(N.turn - 1, 4) === me) setTimeout(() => { const C = X; if (solo && C.v === N.v && C.g === N.g) T.put(KR.play(C, C.turn, KRB.move(C, C.turn))); }, 2200); }
  const again = () => { const N = T.S; if (quit && N && quit === N.g && N.win < 0) T.put(KR.play(N, me, { t: 'leave' })); };
  const ok = m => { if (m && m.kr === 1 && m.f > KR.FORMAT && !told) { told = true; call('onStale'); } return KR.ok(m) && !stray(m); };   // a table of a newer page: this page is too old to touch it
  // the same game number, once as a team race and once not (an old page started its own race, or both pressed Start at once with different settings): the team race stays, and counts one further so that the other phone takes it
  const stray = m => { const N = T && T.S; if (!N || !N.teams || m.teams || m.g !== N.g) return false; setTimeout(() => { const C = T.S; if (C.teams && C.g === m.g && C.v <= m.v) T.put({ ...KR.copy(C), v: m.v + 1 }); }, 0); return true; };
  async function open(o) {
    on = o; i = o.me; me = i * 2; const n = o.names || []; names = [n[0], 'Green', n[1], 'Blue']; solo = !!o.solo; loadSolo();
    T = await table(o.secret, i, { state, stale() { call('onStale'); }, old() {}, event(m) { call('onEvent', m); }, peer(h) { here = h; const N = S(); if (job(N)) arm(mine(N) ? 2500 : TAKE); call('onPeer', h); },
      line(u) { line = u; if (u && !ready && !timer) timer = setTimeout(isReady, LOOK); if (!u && timer) { clearTimeout(timer); timer = 0; } call('onLine', u); } }, { space: SPACE, ok, fix: KR.fix });
    X = T.S; if (T.S) isReady(); behind(); if (S()) changed(S(), null);
  }
  function loadSolo() { try { P = KR.fix(JSON.parse(localStorage.getItem(mem()))); } catch (e) { P = null; } if (!KR.ok(P)) P = null; }
  function send(move) { const N = S(), M = N && KR.play(N, me, move); if (!M) return false; put(M); return true; }
  function leave() { const N = S(); if (!N || N.win >= 0) return false; if (!solo) quit = N.g; return send({ t: 'leave' }); }
  function start(o = {}) {
    const old = S(); if (!T || (!solo && !ready) || (old && old.win < 0)) return false;
    put(KR.start({ pieces: o.pieces, easy: o.easy, keep: o.keep, teams: o.teams, seats: o.computers || o.teams ? [0, 1, 2, 3] : [0, 2], cpu: solo ? [0, 1, 2, 3].filter(s => s !== me) : [1, 3], prev: old })); return true;
  }
  function goSolo(x) { x = !!x; if (x === solo) return; solo = x; clearTimeout(cpuT); due = 0; behind(); const N = S(); if (N) changed(N, null); else call('onTable', null, null); }
  return { open, send, leave, start, cpu, solo: goSolo, say(m) { if (T) T.say(m); }, SPACE, get S() { return S() || null; }, get me() { return me; }, get names() { return solo ? names.map((n, q) => q === (me + 2) % 4 ? 'Computer' : n) : names; }, get ready() { return solo || ready; }, get line() { return line; }, get isSolo() { return solo; } };
})();
