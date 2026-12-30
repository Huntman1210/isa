// ak_table.js  the shared table of Akin! on two phones, on top of table() in net.js. One object: AKT. How to use it: src/akin/RULES_API.md
// Both phones keep the table. Only a move the rules allow can change it, so only the player whose turn it is (or somebody who gives up) ever does. The table with more moves always wins:
// a new game that starts from nothing has v 1, so a phone that lost its storage can never push away a fuller table.
var AKT = (() => {
  const SPACE = 'akin2', LOOK = 3000; let T = null, on = {}, me = 0, names = [], picks = [null, null], ready = false, timer = 0, quit = 0, told = false, line = false, solo = false;
  const call = (f, ...a) => { if (on[f]) on[f](...a); }, key = () => 'isa.ak.tok.' + me, S = () => T && T.S;
  const isReady = () => { clearTimeout(timer); timer = 0; if (!ready) { ready = true; call('onReady'); } };
  const tellPick = ask => { if (T && picks[me]) T.say({ t: 'tok', k: picks[me], ask }); };
  function state(N, before) {
    isReady(); call('onTable', N, before);
    if (quit !== N.g) quit = 0; else if (N.win < 0) setTimeout(leave, 0);   // I gave up, and a move of the other phone crossed it: say it again
  }
  const ok = m => { if (m && m.ak === 1 && m.f > AK.FORMAT && !told) { told = true; call('onStale'); } return AK.ok(m); };   // a table of a newer page: this page is too old to touch it
  async function open(o) {
    on = o; me = o.me; names = o.names || []; try { const k = localStorage.getItem(key()); if (AK.TOKENS.includes(k)) picks[me] = k; } catch (e) {}
    if (o.solo) {   // against the computer: a table of this phone only, the shared one is not even opened
      solo = true; const box = 'isa.ak.solo.' + me; let P = null; try { P = JSON.parse(localStorage.getItem(box)); if (!P || !AK.ok(P)) P = null; else if (AK.fix) P = AK.fix(P) || P; } catch (e) { P = null; }
      T = { get S() { return P; }, put(N) { const b = P; P = N; try { localStorage.setItem(box, JSON.stringify(N)); } catch (e) {} state(N, b); }, say() {} }; line = true; const free = AK.TOKENS.filter(k => k !== picks[me]); picks[1 - me] = P ? P.tok[1 - me] : free[Math.floor(Math.random() * free.length)];
      call('onLine', true); call('onPeer', true); isReady(); if (P) call('onTable', P, null); return;
    }
    T = await table(o.secret, me, {
      state, stale() { call('onStale'); }, old() {},
      event(m) { if (m.t === 'tok') { if (AK.TOKENS.includes(m.k)) { picks[1 - me] = m.k; call('onPicks', picks); } if (m.ask) tellPick(0); } else call('onEvent', m); },
      peer(h) { if (h) tellPick(1); call('onPeer', h); },
      line(u) { line = u; if (u && !ready && !timer) timer = setTimeout(isReady, LOOK); if (!u && timer) { clearTimeout(timer); timer = 0; } call('onLine', u); }
    }, { space: SPACE, ok, fix: AK.fix });
    if (T.S) { isReady(); call('onTable', T.S, null); }
  }
  function send(move) { const N = S() && AK.play(S(), me, move); if (!N) return false; T.put(N); return true; }
  // the computer moves: only in its own turn
  function cpu() { const s = S(), m = solo && s && s.win < 0 && s.turn !== me && AKB.move(s, 1 - me), N = m && AK.play(s, 1 - me, m); if (N) T.put(N); return !!N; }
  function leave() { if (!S() || S().win >= 0) return false; quit = S().g; return send({ m: 'leave' }); }
  function start(o = {}) {
    const old = S(); if (!T || !ready || (old && old.win < 0)) return false;
    T.put(AK.start({ length: o.length, prev: old, by: me, tok: picks.map((k, p) => k || (old && old.tok[p])) })); return true;
  }
  function pick(k) { if (!AK.TOKENS.includes(k)) return; picks[me] = k; if (solo && picks[1 - me] === k) picks[1 - me] = AK.TOKENS.find(t => t !== k); try { localStorage.setItem(key(), k); } catch (e) {} tellPick(0); call('onPicks', picks); }
  return { open, send, cpu, leave, get solo() { return solo; }, start, pick, say(m) { if (T) T.say(m); }, SPACE, get S() { return S() || null; }, get me() { return me; }, get names() { return names; }, get picks() { return picks; }, get ready() { return ready; }, get line() { return line; } };
})();
