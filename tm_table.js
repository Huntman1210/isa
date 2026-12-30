// tm_table.js  the shared table of Tamis!, on top of table() in net.js. One object: TMT. How to use it: src/tamis/RULES_API.md
// Every phone keeps the table. Only a move the rules allow can change it. The table with more moves always wins. Computer seats: any phone may play them, the app decides which one does.
var TMT = (() => {
  const SPACE = 'tamis', LOOK = 3000; let T = null, on = {}, me = 0, names = [], picks = [null, null], ready = false, timer = 0, quit = 0, told = false, line = false, solo = false;
  const call = (f, ...a) => { if (on[f]) on[f](...a); }, key = () => 'isa.tm.tok.' + me, S = () => T && T.S;
  const isReady = () => { clearTimeout(timer); timer = 0; if (!ready) { ready = true; call('onReady'); } };
  const tellPick = ask => { if (T && picks[me]) T.say({ t: 'tok', k: picks[me], ask }); };
  function state(N, before) {
    isReady(); call('onTable', N, before);
    if (quit !== N.g) quit = 0; else if (N.win === -1) setTimeout(leave, 0);   // I gave up, and a move of the other phone crossed it: say it again
  }
  const ok = m => { if (m && m.tm === 1 && m.f > TM.FORMAT && !told) { told = true; call('onStale'); } return TM.ok(m); };   // a table of a newer page: this page is too old to touch it
  async function open(o) {
    on = o; me = o.me; names = o.names || []; try { const k = localStorage.getItem(key()); if (TM.TOKENS.includes(k)) picks[me] = k; } catch (e) {}
    if (o.solo) {   // against the computer: a table of this phone only, the shared one is not even opened
      solo = true; const box = 'isa.tm.solo.' + me; let P = null; try { P = JSON.parse(localStorage.getItem(box)); if (!P || !TM.ok(P)) P = null; else if (TM.fix) P = TM.fix(P) || P; } catch (e) { P = null; }
      T = { get S() { return P; }, put(N) { const b = P; P = N; try { localStorage.setItem(box, JSON.stringify(N)); } catch (e) {} state(N, b); }, say() {} }; line = true; const free = TM.TOKENS.filter(k => k !== picks[me]); picks[1 - me] = P ? P.tok[1 - me] : free[Math.floor(Math.random() * free.length)];
      call('onLine', true); call('onPeer', true); isReady(); if (P) call('onTable', P, null); return;
    }
    T = await table(o.secret, me, {
      state, stale() { call('onStale'); }, old() {},
      event(m) { if (m.t === 'tok') { if (TM.TOKENS.includes(m.k)) { picks[1 - me] = m.k; call('onPicks', picks); } if (m.ask) tellPick(0); } else call('onEvent', m); },
      peer(h) { if (h) tellPick(1); call('onPeer', h); },
      line(u) { line = u; if (u && !ready && !timer) timer = setTimeout(isReady, LOOK); if (!u && timer) { clearTimeout(timer); timer = 0; } call('onLine', u); }
    }, { space: SPACE, ok, fix: TM.fix });
    if (T.S) { isReady(); call('onTable', T.S, null); }
  }
  // my own move, or one of a computer seat
  function send(move) { const s = S(), by = move.by === undefined ? me : move.by; if (!s || (by !== me && !s.mind[by])) return false; const R = TM.play(s, { ...move, by }); if (!R.state) return false; T.put(R.state); return true; }
  function leave() { if (!S() || S().win !== -1) return false; quit = S().g; return send({ m: 'leave' }); }
  function start(o = {}) {
    const old = S(); if (!T || !ready || (old && old.win === -1)) return false;
T.put(TM.start({ seats: o.seats, mind: o.mind, prev: old, by: me, tok: [0, 1, 2, 3].map(p => picks[p] || null) })); return true;
  }
  function pick(k) { if (!TM.TOKENS.includes(k)) return; picks[me] = k; if (solo && picks[1 - me] === k) picks[1 - me] = TM.TOKENS.find(t => t !== k); try { localStorage.setItem(key(), k); } catch (e) {} tellPick(0); call('onPicks', picks); }
  return { open, send, leave, get solo() { return solo; }, start, pick, say(m) { if (T) T.say(m); }, SPACE, get S() { return S() || null; }, get me() { return me; }, get names() { return names; }, get picks() { return picks; }, get ready() { return ready; }, get line() { return line; } };
})();
