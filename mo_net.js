// mo_net.js  the line between the two devices of "Mo or Toad". The page loads it after net.js; it uses relay, keyOf, baseOf and lock from there.
// MoNet.open({ secret, seat, onMsg(m), onPeer(here, fresh), onLine({ way, ms }) }) -> { fast(o), sure(o), close(), ms, here }
// fast: only the newest counts, may get lost, does nothing while nobody is there. sure: exactly once and in order, also over a break; what was not confirmed waits, also for the next opening of the other side
// fresh: the other side was opened anew (first time or reload) and knows nothing yet: send it everything. way: 'direct', 'relay', or 'none' = no line at all. ms: one way, 0 = not measured yet
(() => {
  const GONE = 5000, GAP = 100, ROOM = 900, CROWD = 60, now = Date.now;   // silence until "gone", pause between two packets through the relays, letters in a packet, unconfirmed messages on the way
  const STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
  const run = (f, ...a) => { try { f(...a); } catch (e) { setTimeout(() => { throw e; }); } };   // a mistake in the game shows up as always but does not stop the line
  function open({ secret, seat, onMsg = () => {}, onPeer = () => {}, onLine = () => {} }) {
    seat = +seat; const me = now().toString(36) + Math.random().toString(36).slice(2, 7).padEnd(5, '0'), pairs = {}, lines = RELAYS.map(url => ({ url, wait: 2500, heard: 0, asked: 0, ping: 0, pong: 0, ms: 0 }));
    // one pair = my opening and one opening of the other seat: out = not confirmed yet, n = last number given, got = last number received, fo and fi = the same for fast
    const pair = id => pairs[id] = pairs[id] || { id, out: [], n: 0, got: 0, hold: {}, fo: 0, fi: 0, seen: 0, any: 0, deaf: 0 };
    let P = pair(''), box, base, farewell, was = false, over = false, wait = null, ack = false, timer = 0, soon = false, had = false, off = false, last = 0, beat = now(), woke = now(), eager = now(), stir = now(), cur = null, way = 'none', ms = 0, told = 0;
    let d = null, called = 0, next = 0, calls = 0, job = Promise.resolve();   // d = the direct line
    const here = () => now() - P.seen < GONE;
    // ---- through the relays: /e is the sign of life for everybody (and our own echo tells that the line works), /0 and /1 is what that seat says
    const post = async (to, m, where = '/' + seat) => { const b = await box.seal({ ...m, s: seat, i: me, to: P.id || undefined, a: P.got || undefined }); if (!over) for (const l of to) l.r.send(base + where, b); };
    const hi = l => { const t = now(); if (l.ping > l.pong && t - l.ping > 900) l.ms = 0; l.ping = t; l.asked = l.asked || t; post([l], { t: 'hi', on: true, p: t }, '/e'); };
    function plug(l) {
      const r = l.r = relay(l.url, [base + '/e', base + '/' + (1 - seat)], (topic, b) => box.open(b).then(m => { if (over || !m || l.r !== r) return; l.heard = now(); l.asked = 0; l.wait = 2500; if (m.s === 1 - seat) take(m, l); }),
        up => { if (over || l.r !== r) return; l.ms = l.asked = 0; if (up) { eager = now(); hi(l); again(); if (off) { off = false; for (const x of lines) if (!x.r.isUp()) x.r.wake(); } } else if (now() - woke < 3000) setTimeout(() => { if (!over && l.r === r) r.wake(); }); report(); });
    }
    const again = () => { for (const e of P.out) e.at = e.w = 0; kick(); };   // send at once what is not confirmed
    const renew = l => { const r = l.r; l.wait = Math.min(l.wait * 2, 20000); l.asked = l.ms = 0; plug(l); r.stop(); };
    function best() {   // the quickest relay to the other device; it changes only for a clearly quicker one
      const ok = lines.filter(l => l.ms && l.r.isUp()).sort((a, b) => a.ms - b.ms); if (!ok.includes(cur) || ok[0].ms < cur.ms * .8) cur = ok[0] || null; return cur ? [cur] : lines;
    }
    // ---- the direct line: seat 0 calls, seat 1 answers. Offer, answer and addresses travel as sure messages of our own (third field 1). Two channels: f may lose things, s may not
    const good = () => { const t = now(); return !!d && d.up && d.f.readyState === 'open' && d.s.readyState === 'open' && t - d.heard < 1500 && t - d.pong < 4000; };
    const say = (m, c = 'f') => { try { d[c].send(JSON.stringify({ ...m, s: seat, i: me, to: P.id, a: P.got || undefined })); } catch (e) {} };
    const tell = o => { P.out.push({ n: ++P.n, o, k: 1, at: 0, w: 0 }); kick(); };
    const drop = () => { const o = d; d = null; if (o) { clearTimeout(o.late); try { o.pc.close(); } catch (e) {} } };
    function make(k) {
      drop(); const pc = new RTCPeerConnection({ iceServers: STUN }), L = d = { pc, k, heard: 0, ping: 0, pong: 0, ms: 0, up: false, told: false };
      L.f = pc.createDataChannel('f', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }); L.s = pc.createDataChannel('s', { negotiated: true, id: 2 });
      for (const c of [L.f, L.s]) { c.onmessage = e => { if (L === d) { L.heard = now(); take(JSON.parse(e.data), L); } }; c.onopen = () => { if (L === d) tick(); }; c.onclose = () => { if (L === d) { drop(); report(); } }; }
      pc.onicecandidate = e => { const c = e.candidate && e.candidate.candidate; if (L === d && L.told && c && !/ tcp /i.test(c)) tell({ k, c }); };
      pc.onconnectionstatechange = () => { if (L === d && pc.connectionState === 'failed') { drop(); report(); } };
      L.late = setTimeout(() => { if (L === d && !L.up) drop(); }, 8000); return L;
    }
    async function call() {
      called = now(); next = called + 15000;
      try { const L = make(++calls); await L.pc.setLocalDescription(await L.pc.createOffer()); if (L === d) { tell({ k: L.k, d: L.pc.localDescription.sdp }); L.told = true; } } catch (e) { drop(); }
    }
    function signal(o) {
      const p = P; job = job.then(async () => {
        if (over || P !== p) return; if (o.no) { P.no = true; return drop(); }   // the other browser cannot do it
        if (o.call !== undefined) { if (d && d.k === o.call) drop(); next = 0; return tick(); }   // seat 1 came back and its end is dead
        if (o.d && seat) {
          let L; try { L = make(o.k); } catch (e) { return tell({ k: o.k, no: 1 }); }
          await L.pc.setRemoteDescription({ type: 'offer', sdp: o.d }); await L.pc.setLocalDescription(await L.pc.createAnswer()); if (L === d) { tell({ k: o.k, d: L.pc.localDescription.sdp }); L.told = true; } return;
        }
        if (d && d.k === o.k) await (o.d ? d.pc.setRemoteDescription({ type: 'answer', sdp: o.d }) : d.pc.addIceCandidate({ candidate: o.c, sdpMLineIndex: 0 }));
      }).catch(() => {});
    }
    // ---- who is there
    function peer() {
      const h = here(); if (h === was || over) return; was = h; const fresh = h && !P.met; if (h) { P.met = true; setTimeout(tick); } else { wait = null; eager = now(); }
      run(onPeer, h, fresh); report(); again();
    }
    function turn(id) {   // another opening of the other seat counts now
      const old = P; P = pair(id); for (const e of old.out) if (!e.k && !P.out.some(x => x.o === e.o)) P.out.push({ n: ++P.n, o: e.o, at: 0, w: 0 });
      P.seen = 0; wait = null; drop(); next = 0; peer(); bye();
    }
    const bye = async () => { farewell = await box.seal({ t: 'hi', on: false, bye: 1, s: seat, i: me, to: P.id }); };   // sealed in advance: a page that closes has no time for it
    const leave = () => { if (d) say({ bye: 1 }, 's'); if (farewell) for (const l of lines) l.r.send(base + '/e', farewell); };
    // ---- a packet: s seat, i opening, to = for which opening, a = confirmed up to, q = sure ones, f = a fast one, p ping, o = its answer. l = the line it came by
    function take(m, l) {
      if (over || !m.i) return; const t = now(), straight = l === d;
      if (m.i !== P.id) { if (m.bye || m.i < P.id && t - P.any < GONE) return; turn(m.i); }   // the newest opening counts, an older one only when the newest is silent
      P.any = t; if (m.to !== me) { if (!m.bye && !(m.to > me) && l.r) hi(l); return; }   // it does not know me yet
      if (m.bye) { P.seen = P.any = 0; P.deaf = t + 1200; drop(); return peer(); } if (t < P.deaf) return;   // late packets of a page that has said goodbye
      P.seen = t; peer(); if (m.a && P.out.length && P.out[0].n <= m.a) { P.out = P.out.filter(e => e.n > m.a); kick(); }
      if (m.p) straight ? say({ o: m.p }) : post([l], { o: m.p });
      if (m.o) { l.pong = t; l.ms = l.ms ? l.ms * .6 + (t - m.o) * .2 : Math.max(1, (t - m.o) / 2); if (straight && !l.up) { l.up = true; clearTimeout(l.late); kick(); } report(); }
      if (m.f && m.f[0] > P.fi) { P.fi = m.f[0]; run(onMsg, m.f[1]); }
      if (m.q) { let x; for (const [n, o, k] of m.q) if (n > P.got) P.hold[n] = [o, k]; while (!over && (x = P.hold[P.got + 1])) { delete P.hold[++P.got]; x[1] ? signal(x[0]) : run(onMsg, x[0]); } ack = true; kick(); }
    }
    // ---- sending. Directly: at once. Through the relays: at most one packet every 100 ms, sure ones over all of them until confirmed, a fast one over the quickest
    function pick(t, first) {
      const q = []; let size = 0; for (const e of P.out.slice(0, CROWD)) { if (first ? e.at : t - e.at < e.w) continue; const b = JSON.stringify(e.o).length + 8; if (size && size + b > ROOM) { q.more = true; break; } size += b; e.at = t; e.w = Math.min(4000, Math.max(e.w * 1.6, 500 + ms * 4)); q.push(e.k ? [e.n, e.o, 1] : [e.n, e.o]); }
      return q;
    }
    function kick() {
      if (over || !here()) return; const t = now(), g = good(); if (g && !soon) { soon = true; queueMicrotask(direct); }
      if (timer || !(wait || (g ? P.out.some(e => e.at && t - e.at >= e.w) : ack || P.out.length))) return; const w = last + GAP - t; if (w > 0) timer = setTimeout(flush, w); else { timer = 1; queueMicrotask(flush); }
    }
    function direct() { soon = false; if (over || !good()) return; let q; while ((q = pick(now(), true)).length) { say({ q }, 's'); ack = false; } if (ack) { say({}, 's'); ack = false; } }
    function flush() {
      timer = 0; if (over || !here()) return; if (!lines.some(l => l.r.isUp())) { wait = null; return; } const t = now(), q = pick(t), m = {}; if (!q.length && !ack && !wait) return; if (q.length) m.q = q; if (wait) m.f = wait;
      post(q.length || ack ? lines : best(), m); wait = null; ack = false; last = t; if (q.more) kick();
    }
    function report() {
      const w = good() ? 'direct' : lines.some(l => l.r && l.r.isUp()) ? 'relay' : 'none', raw = !here() || w === 'none' ? 0 : w === 'direct' ? d.ms : best()[0].ms, x = raw && Math.max(1, Math.round(raw)), t = now();
      if (over || w === way && (x === ms || t - told < 1000)) return; if (way === 'direct' && w !== way) again();   // what the direct line did not confirm goes through the relays at once
      way = w; ms = x; told = t; run(onLine, { way, ms });
    }
    // ---- the clock, and coming back to the page (an iPhone freezes a page in the background and its lines die)
    function tick() {
      const t = now(); if (over) return; if (t - beat > 2500) { stir = t; back(); } beat = t; peer(); const h = here(), g = good(), pace = g ? 5000 : h ? 2000 : t - eager < 20000 ? 1000 : 3000;
      for (const l of lines) if (l.r.isUp()) { if (l.asked && t - l.asked > l.wait) renew(l); else if (t - l.ping > pace) hi(l); }
      if (lines.some(l => l.r.isUp())) { stir = t; had = true; } else if (had && t - stir > 3000) { stir = t; off = true; lines[0].r.wake(); lines.push(lines.shift()); }   // no internet: ask one relay after the other instead of waiting longer and longer
      if (d && d.f.readyState === 'open' && t - d.ping > 950) { d.ping = t; say({ p: t }); } if (d && d.up && t - d.heard > 5000) { drop(); next = 0; }
      if (!seat && h && !g && !P.no && t > next && t - called > 2500 && !(d && !d.up) && typeof RTCPeerConnection === 'function') call();
      kick(); report();
    }
    function back() {
      const t = now(), L = d; if (over || !box || document.hidden || t - woke < 300) return; woke = eager = stir = t; if (was) P.seen = Math.max(P.seen, t - GONE + 2000);   // two seconds to find each other again before the game hears "gone"
      for (const l of lines) if (l.r.isUp()) { const r = l.r; hi(l); setTimeout(() => { if (!over && l.r === r && l.heard < t) renew(l); }, 350); } else l.r.wake();
      if (L) { L.ping = t; say({ p: t }); } setTimeout(() => { if (over || d !== L || L && L.heard >= t) return; drop(); next = 0; if (seat && P.id) tell({ call: L ? L.k : 0 }); report(); }, 400);
    }
    const on = [[document, 'visibilitychange', back], [window, 'pageshow', back], [window, 'online', back], [window, 'pagehide', leave]]; let clock;
    (async () => { box = lock(await keyOf(secret)); base = await baseOf(secret, 'mo'); if (over) return; bye(); lines.forEach(plug); for (const [w, e, f] of on) w.addEventListener(e, f); clock = setInterval(tick, 250); })();
    return {
      fast(o) { if (over || !here()) return; const f = [++P.fo, o], g = good(); if (g && d.f.bufferedAmount < 8000) say({ f }); if (!g || now() - d.heard > 700) { wait = f; kick(); } },
      sure(o) { if (over) return; P.out.push({ n: ++P.n, o: JSON.parse(JSON.stringify(o)), at: 0, w: 0 }); kick(); },
      close() { if (over) return; leave(); over = true; drop(); clearInterval(clock); clearTimeout(timer); for (const l of lines) if (l.r) l.r.stop(); for (const [w, e, f] of on) w.removeEventListener(e, f); },
      get ms() { return ms; }, get here() { return was; },
    };
  }
  window.MoNet = { open };
})();
