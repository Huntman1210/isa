// iPhone and iPad, opened from the Home Screen: everything that is fixed to the edges of the screen ends too early, by the height of the status bar, as long as the document itself is not taller than that. So the document gets the missing piece; where that does not help, the page itself becomes the frame for all of it.
if (navigator.standalone) {
  const css = document.createElement('style'); css.textContent = 'html { min-height: calc(100% + env(safe-area-inset-top, 0px)) !important; } html.short body { height: var(--tall) !important; transform: translateZ(0); }'; document.head.append(css);
  const rod = document.createElement('div'); rod.id = 'rod'; rod.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none;z-index:-1'; document.documentElement.append(rod); let was = 0;
  const tall = last => { const R = document.documentElement, h = rod.offsetHeight, miss = innerHeight - h; if (last === true) { R.classList.toggle('short', miss > 3); R.style.setProperty('--tall', innerHeight + 'px'); } const now = (R.classList.contains('short') ? 1e4 : 0) + Math.max(h, 1); if (now !== was) { const first = !was; was = now; if (!first) dispatchEvent(new Event('resize')); } };
  tall(); for (const t of [60, 250]) setTimeout(tall, t); for (const t of [700, 1600, 4000]) setTimeout(tall, t, true); addEventListener('pageshow', () => setTimeout(tall, 300, true)); document.addEventListener('visibilitychange', () => setTimeout(tall, 400, true)); addEventListener('orientationchange', () => setTimeout(tall, 700, true));
}
// net.js  connects the two phones. Every message is locked with a key made from the secret in the link, then passed on by free public relays (MQTT). Three at once, so one can fail.
const RELAYS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://public.cloud.shiftr.io:443/mqtt'];
const VERSION = 11;   // raise it when old pages cannot understand the table any more: they reload by themselves
// a link for a child: &kid=1 = the same games without the life game and with friendly reactions, and it never replaces the link this device already knows; &me=1 or &me=2 says who holds this device (an iPad calls itself a Mac)
const KID = (() => { try { const h = location.hash.length < 4 ? localStorage.getItem('isa.link') || '' : location.hash.slice(1), q = new URLSearchParams(h), t = q.get('t'), m = q.get('me'); if (t && (m === '1' || m === '2')) localStorage.setItem('isa.seat.' + t, String(m - 1)); return q.get('kid') === '1'; } catch (e) { return false; } })();
if (KID && /(index|play|tahanan|akin)\.html$/.test(location.pathname)) location.replace('./' + location.hash);   // a friend room lives at the main address like ours: an iPhone may show its browser bars as soon as an app leaves the address it was saved from
if (KID) { const n = (new URLSearchParams((location.hash.length < 4 ? localStorage.getItem('isa.link') : location.hash.slice(1)) || '').get('b') || '').replace(/[^\p{L}\p{N} .'-]/gu, '').slice(0, 14), t = n ? n + '\u2019s Games' : 'Game Room', m = document.querySelector('meta[name="apple-mobile-web-app-title"]'); document.title = t; if (m) m.content = t; for (const l of document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')) l.href = 'logo_play.png?1'; const h = document.querySelector('#top h1'); if (h && h.textContent === 'Laro Natin') h.textContent = t; }
const LINK = () => (KID ? new URL('play.html' + location.hash, location.href).href : location.href).replace(/([&#]me=)([12])/, (_, k, m) => k + (m === '1' ? 2 : 1));   // the link to give away: the other one's
const WHOSE = /iPhone|iPad|iPod/.test(navigator.userAgent) ? '0' : /Android/.test(navigator.userAgent) ? '1' : /^America\//.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? '0' : '1';   // nobody has to say who they are: an iPhone or a computer in America is the first name in the link, an Android phone or any other computer the second. "Wrong name?" in the menu changes it for good, &ask=1 in the link brings the question back
const utf = new TextEncoder(), unutf = new TextDecoder(), PEER = { here: false, line: 0 };   // is the other phone here, and since when do we have a line
const hash = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', utf.encode(s)));

function relay(url, topics, onMsg, onUp) {   // a very small MQTT 3.1.1 client
  let ws, buf = new Uint8Array(0), up = false, beat, seen = 0, wait = 500, over = false, timer;
  const str = s => { const b = utf.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const pack = (h, body) => { let n = body.length; const l = []; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; l.push(d); } while (n); return Uint8Array.from([h, ...l, ...body]); };
  function got(h, b) {
    const k = h >> 4;
    if (k === 2) {
      if (b[1]) return ws.close();
      up = true; wait = 500; ws.send(pack(0x82, [0, 1, ...topics.flatMap(t => [...str(t), 0])]));
      beat = setInterval(probe, 9000); PEER.line = PEER.line || Date.now(); onUp(true, url);
    } else if (k === 3) { const n = b[0] << 8 | b[1], q = (h >> 1) & 3; onMsg(unutf.decode(b.subarray(2, 2 + n)), b.slice(2 + n + (q ? 2 : 0)), url); }
  }
  // a line can be dead without anybody telling us (the phone was in another app, or changed from Wi-Fi to mobile): ask, and if no answer comes, take a new one at once
  function fresh() { const w = ws; ws = null; try { w.close(); } catch (e) {} clearTimeout(timer); clearInterval(beat); if (up) { up = false; onUp(false, url); } open(); }
  function probe(ms = 4000) { const w = ws, t = Date.now(); if (!up || !w || w.readyState !== 1) return; try { w.send(pack(0xC0, [])); } catch (e) {} setTimeout(() => { if (w === ws && up && !over && seen < t) fresh(); }, ms === +ms ? ms : 4000); }
  function open() {
    clearTimeout(timer); if (over) return;
    try { ws = new WebSocket(url, 'mqtt'); } catch (e) { timer = setTimeout(open, 5000); return; }
    const w = ws, late = setTimeout(() => w.close(), 9000); ws.binaryType = 'arraybuffer'; buf = new Uint8Array(0);
    ws.onopen = () => { const open_ = url.includes('shiftr'); w.send(pack(0x10, [...str('MQTT'), 4, open_ ? 0xC2 : 2, 0, 40, ...str('isa' + Math.random().toString(36).slice(2, 14)), ...(open_ ? [...str('public'), ...str('public')] : [])])); };
    ws.onmessage = e => {
      if (w !== ws) return; clearTimeout(late); seen = Date.now(); const a = new Uint8Array(e.data), j = new Uint8Array(buf.length + a.length); j.set(buf); j.set(a, buf.length); buf = j;
      for (;;) {
        let i = 1, m = 1, n = 0, d; if (buf.length < 2) return;
        do { if (i >= buf.length) return; d = buf[i++]; n += (d & 127) * m; m *= 128; } while (d & 128);
        if (buf.length < i + n) return; const h = buf[0], b = buf.slice(i, i + n); buf = buf.slice(i + n); got(h, b);
      }
    };
    ws.onclose = () => { clearTimeout(late); if (w !== ws) return; clearInterval(beat); if (up) { up = false; onUp(false, url); } timer = setTimeout(open, wait); wait = Math.min(wait * 1.7, 12000); };
  }
  open();
  return { send(topic, bytes, keep) { if (up && ws && ws.readyState === 1) { ws.send(pack(0x30 | (keep ? 1 : 0), [...str(topic), ...bytes])); return true; } return false; }, isUp: () => up, wake() { wait = 300; if (!up || Date.now() - seen > 22000) fresh(); else probe(1300); }, stop() { over = true; if (ws) ws.close(); } };
}

const keyOf = async secret => crypto.subtle.importKey('raw', await hash('isa key ' + secret), 'AES-GCM', false, ['encrypt', 'decrypt']);
const baseOf = async (secret, space) => 'isa-card-game/' + [...await hash('isa topic ' + secret + (space ? ' ' + space : ''))].slice(0, 14).map(b => b.toString(16).padStart(2, '0')).join('');
const lock = key => ({
  seal: async o => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, utf.encode(JSON.stringify(o)))), r = new Uint8Array(12 + c.length); r.set(iv); r.set(c, 12); return r; },
  open: async b => { try { return JSON.parse(unutf.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12)))); } catch (e) { return null; } }
});

// table(secret, seat, on, opt): on.state(S, before), on.event(m), on.peer(here), on.line(up), on.old(o), on.stale()
// opt.space: '' is the card game, another word is another game with its own table. opt.ok(m): is this a table of that game. opt.fix(m): bring a table saved by an older page up to date
async function table(secret, seat, on, opt = {}) {
  const { seal, open } = lock(await keyOf(secret)), ok = opt.ok || (m => Array.isArray(m.hands)), fix = opt.fix || (typeof modern === 'function' ? modern : m => m);
  const base = await baseOf(secret, opt.space), tS = base + '/s', tE = base + '/e';
  const mem = 'isa.' + base.slice(-12) + '.' + seat; let S = null, echo = 0, again, lastHi = 0, peerAt = 0, peerOn = false, was = null; const ids = [];
  try { S = fix(JSON.parse(localStorage.getItem(mem))); if (S && !(typeof S.v === 'number' && ok(S))) S = null; } catch (e) { S = null; }
  // a newer page is playing: get the new page too, at most once a minute (the address gets a new ?u= so no old copy comes back)
  const outdated = m => { if (!(m.x > VERSION)) return false; on.stale(); let t = NaN; try { t = +sessionStorage.getItem('isa.re') || 0; } catch (e) {} if (Date.now() - t > 60000) { try { sessionStorage.setItem('isa.re', Date.now()); location.replace(location.pathname + '?u=' + Date.now().toString(36) + location.hash); } catch (e) {} } return true; };
  const newer = (a, b) => !b || a.v > b.v || (a.v === b.v && a.w < b.w);
  const save = () => { try { localStorage.setItem(mem, JSON.stringify(S)); } catch (e) {} };
  async function push() {   // send the table; repeat until it comes back from a relay
    if (!S) return; clearTimeout(again); const v = S.v, b = await seal(S); lines.forEach(l => l.send(tS, b, true)); again = setTimeout(() => { if (S.v === v && echo < v) push(); }, 2500);
  }
  async function say(m) { m.x = VERSION; m.i = Math.random().toString(36).slice(2, 10); m.s = seat; ids.push(m.i); const b = await seal(m); lines.forEach(l => l.send(tE, b, false)); }
  const hi = () => { lastHi = Date.now(); say({ t: 'hi', v: S ? S.v : 0, on: !document.hidden }); };
  const peer = () => { const h = peerOn && Date.now() - peerAt < 14000; PEER.here = h; if (h !== was) { was = h; on.peer(h); } };
  async function msg(topic, bytes) {
    const m = await open(bytes); if (!m || outdated(m)) return;
    if (topic === tS) {
      if (typeof m.v !== 'number' || !ok(m)) return; fix(m);
      if (S && m.v === S.v && m.w === S.w) { echo = m.v; return; }
      if (newer(m, S)) { const b = S; S = m; echo = m.v; save(); on.state(S, b); } else if (Date.now() - lastPush > 700) { lastPush = Date.now(); push(); }
      return;
    }
    if (ids.includes(m.i)) return; ids.push(m.i); if (ids.length > 300) ids.splice(0, 150);
    if (m.s === seat) return; const back = m.on && !(peerOn && Date.now() - peerAt < 14000); peerAt = Date.now(); peerOn = m.t !== 'hi' || m.on; peer();
    on.old(!(m.x >= VERSION)); if (m.t === 'hi') { if (S && m.v < S.v) push(); if (back || m.v > (S ? S.v : 0) || Date.now() - lastHi > 1200) hi(); } else on.event(m);
  }
  let lastPush = 0; const lines = RELAYS.map(u => relay(u, [tS, tE], msg, up => { on.line(lines.some(l => l.isUp())); if (up) { hi(); if (S && echo < S.v) push(); } }));
  setInterval(() => { peer(); if (!document.hidden && Date.now() - lastHi > 4000) hi(); }, 1000);
  document.addEventListener('visibilitychange', () => { hi(); if (!document.hidden) lines.forEach(l => l.wake()); }); addEventListener('online', () => lines.forEach(l => l.wake())); addEventListener('pagehide', () => say({ t: 'hi', v: S ? S.v : 0, on: false }));
  return { get S() { return S; }, put(N) { if (!N) return; N.w = seat; N.x = VERSION; const b = S; S = N; save(); push(); on.state(S, b); }, say, lines };
}

// note: what this phone leaves for the other one (get) and what that one left here (got); the relays keep it, also when a phone is off
// lobby(secret, seat, on): for the game room. Says "this phone is in the game room" and reports where the other phone is right now: on({ hub, cards, akin }), true = there
async function lobby(secret, seat, on, games = { cards: '', akin: 'akin' }, note) {
  const { seal, open } = lock(await keyOf(secret)), tL = await baseOf(secret, 'lobby') + '/e', names = { [tL]: 'hub' }; for (const g in games) names[await baseOf(secret, games[g]) + '/e'] = g;
  const at = {}, tN = tL.slice(0, -1) + 'n'; let was = '', lastSay = 0;
  const leave = async () => { const d = note && note.get(); if (!d) return; const b = await seal({ t: 'note', d }); lines.forEach(l => l.send(tN + seat, b, true)); };
  const tell = () => { const now = {}; for (const g of Object.values(names)) now[g] = !!at[g] && at[g].on && Date.now() - at[g].t < 14000; PEER.here = Object.values(now).some(Boolean); const s = JSON.stringify(now); if (s !== was) { was = s; on(now); } };
  const say = async here => { lastSay = Date.now(); const b = await seal({ t: 'at', s: seat, on: here, x: VERSION }); lines.forEach(l => l.send(tL, b, false)); };
  async function msg(topic, bytes) {
    const m = await open(bytes); if (topic === tN + (1 - seat)) { if (m && m.t === 'note' && note) note.got(m.d); return; }
    if (!m || (m.s !== 0 && m.s !== 1) || m.s === seat || !names[topic]) return;
    at[names[topic]] = { on: (m.t !== 'hi' && m.t !== 'at') || !!m.on, t: Date.now() }; tell(); if (m.t === 'at' && m.on && Date.now() - lastSay > 1500) say(!document.hidden);
  }
  const lines = RELAYS.map(u => relay(u, [...Object.keys(names), tN + (1 - seat)], msg, up => { if (up) { say(!document.hidden); leave(); } }));
  setInterval(() => { tell(); if (!document.hidden && Date.now() - lastSay > 4000) say(true); }, 1000);
  document.addEventListener('visibilitychange', () => { say(!document.hidden); if (!document.hidden) lines.forEach(l => l.wake()); }); addEventListener('online', () => lines.forEach(l => l.wake())); addEventListener('pagehide', () => say(false));
  return { lines, leave };
}
