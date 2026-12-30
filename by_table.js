// by_table.js  the shared table of Biyahe!, on top of table() in net.js. One object: BYT. How to use it: src/biyahe/RULES_API.md
// Every phone keeps the table. Only a move the rules allow can change it. The table with more moves always wins. Computer seats: any phone may play them, the app decides which one does.
var BYT = (() => {
  const SPACE = 'biyahe', LOOK = 3000; let T = null, on = {}, me = 0, names = [], picks = [null, null], ready = false, timer = 0, quit = 0, told = false, line = false, solo = false;
  const call = (f, ...a) => { if (on[f]) on[f](...a); }, key = () => 'isa.by.tok.' + me, S = () => T && T.S;
  const isReady = () => { clearTimeout(timer); timer = 0; if (!ready) { ready = true; call('onReady'); } };
  const tellPick = ask => { if (T && picks[me]) T.say({ t: 'tok', k: picks[me], ask }); };
  function state(N, before) {
    isReady(); call('onTable', N, before);
    if (quit !== N.g) quit = 0; else if (N.win === -1) setTimeout(leave, 0);   // I gave up, and a move of the other phone crossed it: say it again
  }
  const ok = m => { if (m && m.by === 1 && m.f > BY.FORMAT && !told) { told = true; call('onStale'); } return BY.ok(m); };   // a table of a newer page: this page is too old to touch it
  async function open(o) {
    on = o; me = o.me; names = o.names || []; try { const k = localStorage.getItem(key()); if (BY.TOKENS.includes(k)) picks[me] = k; } catch (e) {}
    if (o.solo) {   // against the computer: a table of this phone only, the shared one is not even opened
      solo = true; const box = 'isa.by.solo.' + me; let P = null; try { P = JSON.parse(localStorage.getItem(box)); if (!P || !BY.ok(P)) P = null; else if (BY.fix) P = BY.fix(P) || P; } catch (e) { P = null; }
      T = { get S() { return P; }, put(N) { const b = P; P = N; try { localStorage.setItem(box, JSON.stringify(N)); } catch (e) {} state(N, b); }, say() {} }; line = true; const free = BY.TOKENS.filter(k => k !== picks[me]); picks[1 - me] = P ? P.tok[1 - me] : free[Math.floor(Math.random() * free.length)];
      call('onLine', true); call('onPeer', true); isReady(); if (P) call('onTable', P, null); return;
    }
    T = await table(o.secret, me, {
      state, stale() { call('onStale'); }, old() {},
      event(m) { if (m.t === 'tok') { if (BY.TOKENS.includes(m.k)) { picks[1 - me] = m.k; call('onPicks', picks); } if (m.ask) tellPick(0); } else call('onEvent', m); },
      peer(h) { if (h) tellPick(1); call('onPeer', h); },
      line(u) { line = u; if (u && !ready && !timer) timer = setTimeout(isReady, LOOK); if (!u && timer) { clearTimeout(timer); timer = 0; } call('onLine', u); }
    }, { space: SPACE, ok, fix: BY.fix });
    if (T.S) { isReady(); call('onTable', T.S, null); }
  }
  // my own move, or one of a computer seat
  function send(move, seat = me) { const s = S(); if (!s || (seat !== me && !s.who[seat])) return false; const R = BY.play(s, seat, move); if (!R.state) return false; T.put(R.state); return true; }
  function leave() { if (!S() || S().win !== -1) return false; quit = S().g; return send({ m: 'leave' }); }
  function start(o = {}) {
    const old = S(); if (!T || !ready || (old && old.win === -1)) return false;
T.put(BY.start({ seats: o.seats, who: o.who, prev: old, by: me, seed: Math.floor(Math.random() * 4294967296), tok: [0, 1, 2, 3].map(p => picks[p] || null) })); return true;
  }
  function pick(k) { if (!BY.TOKENS.includes(k)) return; picks[me] = k; if (solo && picks[1 - me] === k) picks[1 - me] = BY.TOKENS.find(t => t !== k); try { localStorage.setItem(key(), k); } catch (e) {} tellPick(0); call('onPicks', picks); }
  return { open, send, leave, get solo() { return solo; }, start, pick, say(m) { if (T) T.say(m); }, SPACE, get S() { return S() || null; }, get me() { return me; }, get names() { return names; }, get picks() { return picks; }, get ready() { return ready; }, get line() { return line; } };
})();
