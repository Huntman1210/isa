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
if (KID && /(index|play|tahanan|akin|chat)\.html$/.test(location.pathname)) location.replace('./' + location.hash);   // a friend room lives at the main address like ours: an iPhone may show its browser bars as soon as an app leaves the address it was saved from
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

// the vault: a copy outside our two phones. A small helper of ours keeps the newest table of every game and some of every day, for good. They come and go packed small and locked like everything else, it cannot read them.
// Nothing in there is ever replaced by a phone that has not seen it: first look (see), bring it here if it is new (get) and let the game join it with ours, only then put ours in (put, with the time t of what is replaced).
// Where the helper is stands here locked: only a phone with our link can read it, so no other room ever calls it
const VAULT = (() => {
  const BOX = 'QinpQbfltQTBmyE4+IoGIef7LFjr6gXwKNlL7BQyWXbLshmnWkd3dDOyFkjbJe/XE3Ki9y9ALUygs/MSUfA1JVfyl29p/ba/bcNwtuPa48fmChKVNWD2y1h6ctKvZWEIZjZ9SHFxdB8/mrI7W7+8Kq7x28hjS9HoCntHVw==', known = {}, calls = new Set(), JOINED = { includes: s => /^(buo|tahanan|c\d+)$/.test(s) };   // JOINED: the games that can join two tables into one, and the days of our chat. In the others the table with the higher number is the right one
  const hex = a => [...a.slice(0, 20)].map(b => b.toString(16).padStart(2, '0')).join(''), un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), b64 = a => { let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
  const room = secret => known[secret] = known[secret] || (async () => { try { const key = await keyOf(secret), b = un64(BOX), at = unutf.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))).trim(); return { at, key, r: hex(await hash('isa vault room ' + secret)), k: hex(await hash('isa vault key ' + secret)) }; } catch (e) { return null; } })();
  const through = async (b, pipe) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(pipe)).arrayBuffer());
  const shut = async (R, o) => { let b = utf.encode(JSON.stringify(o)); try { b = await through(b, new CompressionStream('gzip')); } catch (e) {} const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, R.key, b)), r = new Uint8Array(12 + c.length); r.set(iv); r.set(c, 12); return b64(r); };
  const open = async (R, s) => { try { const a = un64(s); let b = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.slice(0, 12) }, R.key, a.slice(12))); if (b[0] === 31) b = await through(b, new DecompressionStream('gzip')); return JSON.parse(unutf.decode(b)); } catch (e) { return null; } };
  // one call, ms: how long it may take. Gives back the answer, a table in it opened as S; null: this room has no vault; undefined: out of reach right now. S: a table to put in. last: the page is going away, the call must live on without it
  async function ask(secret, m, ms, S, last) {
    const R = await room(secret); if (!R) return null; if (S) m.d = await shut(R, S); const body = JSON.stringify({ r: R.r, k: R.k, ...m }), c = new AbortController(), t = setTimeout(() => c.abort(), ms + body.length / 2); calls.add(c);
    try { const a = await fetch(R.at, { method: 'POST', body, signal: c.signal, keepalive: !!last && body.length < 60000 }); if (!a.ok) return undefined; const r = await a.json(); if (r.d) r.S = await open(R, r.d); return r; } catch (e) { return undefined; } finally { clearTimeout(t); calls.delete(c); }
  }
  const name = S => `${S.v}.${S.w}.${S.uid || ''}`;   // which table it is
  // what lies there: number v, time t, name i (v 0: nothing). get: with the table itself. put: ours goes in the place of the one from time t; no: another one lies there now, ours is only kept as our copy of the day
  const see = (secret, game) => ask(secret, { o: 'see', s: game || 'cards' }, 20000), get = (secret, game) => ask(secret, { o: 'get', s: game || 'cards' }, 300000), put = (secret, game, seat, S, t, last) => ask(secret, { o: 'put', s: game || 'cards', v: S.v, i: name(S), w: seat, t }, 12000, S, last);
  const stamp = L => { let h = 2166136261; for (const c of L.map(e => e[0]).sort().join()) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return L.length + '.' + (h >>> 0).toString(36); };   // the name of a list of wins: the same list, the same name
  // for the start page: whatever this phone has saved and the vault does not have yet goes in, and the lists of our wins become one. Gives back when the newest copy was made (0: nothing saved yet)
  async function all(secret, seat, games) {
    const a = await ask(secret, { o: 'all' }, 20000); if (!a) return a; let t = Math.max(0, ...a.l.map(x => x.t)), fine = true; const there = s => a.l.find(x => x.s === s) || { v: 0, t: 0, i: '' }, gave = r => { if (r) t = Math.max(t, r.at); else fine = false; return r; };
    const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
    for (const s of games) {   // q: what the game has noted about the vault, see mark() below
      const mem = 'isa.' + (await baseOf(secret, s)).slice(-12) + '.' + seat, S = read(mem), W = there(s || 'cards'), q = read('vault.' + mem) || [], join = JOINED.includes(s); if (!S || !(S.v > 0) || name(S) === W.i || name(S) === q[2] || (!join && S.v <= W.v)) continue;
      const over = !W.i || !join || (q[0] === W.i && q[1] === name(S)), r = gave(await put(secret, s, seat, S, over ? W.t : -1)); if (r) write('vault.' + mem, r.no ? [q[0], q[1], name(S)] : [r.i, name(S), name(S)]);   // a table there that ours does not know: the game itself joins them the next time it opens
    }
    const k = 'isa.wins.' + secret, mine = () => { const L = read(k); return Array.isArray(L) ? L : []; }, W = there('wins'); let L = mine(), seen = true;
    if (W.i && W.i !== stamp(L)) { const b = await get(secret, 'wins'); if (b && Array.isArray(b.S)) write(k, L = [...new Map([...b.S, ...mine()].map(e => [e[0], e])).values()].sort((x, y) => x[1] - y[1])); else fine = seen = false; }
    if (seen && L.length && stamp(L) !== W.i) gave(await ask(secret, { o: 'put', s: 'wins', v: L.length, i: stamp(L), w: seat, t: W.t }, 12000, L)); return fine ? t : undefined;
  }
  const list = async secret => { const a = await ask(secret, { o: 'all' }, 20000); return a && a.l; };   // what lies there: [{ s game, v, t, n, i }]
  return { name, see, get, put, all, list, stop() { for (const c of calls) c.abort(); } };   // stop: a call that hangs in a dead line is given up
})();

// table(secret, seat, on, opt): on.state(S, before), on.event(m), on.peer(here), on.line(up), on.old(o), on.stale(), on.older(m)
// on.state gives back true when the game will put down more in a moment (what this phone has and the new table lacks). on.older(m), only for games that can join two tables: m is a table that is not newer than ours but knows something ours may lack
// opt.space: '' is the card game, another word is another game with its own table. opt.ok(m): is this a table of that game. opt.fix(m): bring a table saved by an older page up to date
async function table(secret, seat, on, opt = {}) {
  const { seal, open } = lock(await keyOf(secret)), ok = opt.ok || (m => Array.isArray(m.hands)), fix = opt.fix || (typeof modern === 'function' ? modern : m => m);
  const base = await baseOf(secret, opt.space), tS = base + '/s', tE = base + '/e';
  const mem = 'isa.' + base.slice(-12) + '.' + seat; let S = null, again, lastHi = 0, peerAt = 0, peerOn = false, was = null; const ids = [];
  const load = k => { try { const m = fix(JSON.parse(localStorage.getItem(k))); return m && typeof m.v === 'number' && ok(m) ? m : null; } catch (e) { return null; } }; S = load(mem);
  // a newer page is playing: get the new page too, at most once a minute (the address gets a new ?u= so no old copy comes back)
  const outdated = m => { if (!(m.x > VERSION)) return false; on.stale(); let t = NaN; try { t = +sessionStorage.getItem('isa.re') || 0; } catch (e) {} if (Date.now() - t > 60000) { try { sessionStorage.setItem('isa.re', Date.now()); location.replace(location.pathname + '?u=' + Date.now().toString(36) + location.hash); } catch (e) {} } return true; };
  const newer = (a, b) => !b || a.v > b.v || (a.v === b.v && (a.w < b.w || (a.w === b.w && (a.uid || '') < (b.uid || '')))), name = VAULT.name;
  // wrote: what this page read or wrote last. Another page of this phone (a tab beside the icon) shares the place: what that one has saved is joined, never written over
  let wrote = null; try { wrote = localStorage.getItem(mem); } catch (e) {}
  const beside = () => { try { const t = localStorage.getItem(mem); if (t && t !== wrote) { wrote = t; const m = JSON.parse(t); setTimeout(() => got(m, true), 0); } } catch (e) {} };
  let kept = true; const save = () => { beside(); try { const t = JSON.stringify(S); localStorage.setItem(mem, t); wrote = t; kept = true; } catch (e) { kept = false; } };
  // had: the names of the tables that the game contains. inS: those that our saved table S contains, for a moment fewer, while the game joins a newer table with ours. mark(): notes "our table of this name contains the one in the vault", for the start page and for the next time
  // A newer table takes the place of ours at once, the two joined come a moment later. In between ours stays beside it (.b), so that nothing is gone when the page is closed right then. settled(): the game has put everything it knows into S
  const had = new Set(), keep = i => { had.add(i); if (had.size > 400) had.delete(had.values().next().value); }; if (S) { keep(name(S)); try { const q = JSON.parse(localStorage.getItem('vault.' + mem)); if (q && q[1] === name(S)) keep(q[0]); } catch (e) {} } let inS = new Set(had);
  let live = false, none = false, busy = false, top = null, sent = '', due = 0, dueAt = 0, gave = 0, looked = 0, began = 0, miss = 0, first; const late = [], heard = new Promise(r => { first = r; }), holds = i => !i || (on.older ? inS : had).has(i), mark = () => { if (top && top.i && S && holds(top.i)) try { localStorage.setItem('vault.' + mem, JSON.stringify([top.i, name(S)])); } catch (e) {} };
  const settled = () => { inS = new Set(had); for (const m of late) inS.delete(name(m)); if (kept && !late.length) try { localStorage.removeItem(mem + '.b'); } catch (e) {} mark(); }; if (S && on.older) { const b = load(mem + '.b'); if (b) late.push(b); }
  // our table goes into the vault soon after a change, then at most every 40 seconds, and when the game goes out of sight. What the other phone changed, that phone sends itself; this one only looks later whether it is there
  const later = ms => { const t = Date.now() + ms; if (due && dueAt <= t) return; clearTimeout(due); dueAt = t; due = setTimeout(store, ms); }, soon = () => { if (!busy) later(Math.max(2500, gave + 40000 - Date.now())); };
  async function round() {   // look; what this phone has not seen yet comes here and the game joins it, that is all for this time; else ours goes in
    const a = await VAULT.see(secret, opt.space); if (!a) return a; looked = Date.now();
    if (a.i && !(S && had.has(a.i))) { const b = await VAULT.get(secret, opt.space); if (!b) return undefined; if (!b.S || !got(b.S, true)) return null; /* from a newer page, or this phone cannot read it: hands off */ keep(b.i); top = b; mark(); return b; }
    top = a; if (S && !holds(a.i)) return a; /* the game has it, but not put down yet: next time */ if (S && name(S) !== a.i) { gave = Date.now(); const c = await VAULT.put(secret, opt.space, seat, S, a.t); if (!c) return undefined; if (c.no) gave = 0; else top = c; } mark(); return a;
  }
  async function store(last) {
    clearTimeout(due); due = 0; if (none) return;
    if (last === true && top && S) { const i = name(S); if (i === top.i || i === sent || !holds(top.i)) return; sent = i; const a = await VAULT.put(secret, opt.space, seat, S, top.t, true); if (a && !a.no) { top = a; mark(); } else { sent = ''; later(5000); } return; }
    if (busy) return; busy = true; began = Date.now(); let a; try { a = await round(); } finally { busy = false; } if (a === undefined) return later(S ? Math.min(60000, 5000 * 2 ** miss++) : 5000); miss = 0; first(); if (a === null) none = true; else if (S && name(S) !== top.i) soon();
  }
  // our newest table has to lie on every relay, so that it is there for the other phone also when this one is gone. has: which table each relay gave us last, own: the last one made here, tries: how often the same one was sent
  // out: what we sent to a relay last, and how often in a row it hung up on that or stayed silent instead of giving it back. From the third time on it gets a rest from our tables, longer every time; a small table on a bad line goes again almost at once
  const has = {}, out = {}, most = u => u.includes('shiftr') ? 60000 : 900000; let own = '', tries = ['', 0];   // most: a relay hangs up when a message is bigger
  async function push(all) {   // all === true: to everybody, because the other phone needs it now. Else only to the relays that do not have it yet, until all have it
    clearTimeout(again); if (!S) return; const i = name(S), t = Date.now(), rest = u => Math.max(0, (out[u] && out[u].rest || 0) - t); if (tries[0] !== i) tries = [i, 0];
    const to = RELAYS.filter((u, k) => lines[k].isUp() && (all === true || has[u] !== i)); if (all !== true) to.forEach(hung); const go = to.filter(u => !rest(u)); if (!to.length || (go.length && all !== true && tries[1]++ > 8)) return; const b = go.length && await seal(S); let n = 0;
    for (const u of go) { const l = lines[RELAYS.indexOf(u)]; if (b.length < most(u)) { if (l.send(tS, b, true)) { out[u] = { hung: 0, ...out[u], i, n: b.length, on: true }; n++; } } else if (has[u]) { l.send(tS, [], true); has[u] = ''; } }   // too big for this one: better nothing there than an old table
    clearTimeout(again); if (n) again = setTimeout(push, 2500); else if (go.length < to.length) again = setTimeout(push, 50 + Math.min(...to.map(rest).filter(Boolean)));
  }
  const fill = ms => { clearTimeout(again); tries[1] = 0; again = setTimeout(push, ms); }, hung = u => { const o = out[u]; if (o && o.on && has[u] !== o.i) { o.on = false; if (++o.hung > 2) o.rest = Date.now() + Math.min(600000, 1000 * 2 ** (o.hung - 2)) * Math.min(1, o.n / 60000); } };
  async function say(m) { m.x = VERSION; m.i = Math.random().toString(36).slice(2, 10); m.s = seat; ids.push(m.i); const b = await seal(m); lines.forEach(l => l.send(tE, b, false)); }
  const hi = () => { lastHi = Date.now(); say({ t: 'hi', v: S ? S.v : 0, on: !document.hidden }); };
  const peer = () => { const h = peerOn && Date.now() - peerAt < 14000; PEER.here = h; if (h !== was) { was = h; on.peer(h); } };
  // a table came in, from the other phone, from a relay or from the vault. Until the game has started (live), it is only kept for it. Gives back whether ours contains it now
  function got(m, vault) {
    if (m.x > VERSION) { none = true; if (live) outdated(m); else late.push(m); return false; } if (typeof m.v !== 'number' || !ok(m)) return false; fix(m); const i = name(m);   // a table from a newer page: this one is too old to put anything over it
    if (S && i === name(S)) return true;
    if (newer(m, S)) { const b = S; S = m; keep(i); inS = new Set([i]); try { if (on.older && b && b.w === seat) localStorage.setItem(mem + '.b', JSON.stringify(b)); save(); } catch (e) {} if (vault) push(true); else { fill(2500); later(75000); } first(); if (!live) { if (b) { had.delete(name(b)); late.push(b); } } else if (!on.state(S, b)) settled(); return true; }
    if (!live) { late.push(m); return true; } const v = S.v; if (!had.has(i)) { keep(i); if (on.older) { on.older(m); settled(); } } if (S.v === v && Date.now() - lastPush > 700) { lastPush = Date.now(); push(true); } return true;
  }
  async function msg(topic, bytes, url) {
    const m = await open(bytes); if (!m) return; if (topic === tS) { has[url] = name(m); if (out[url] && out[url].i === has[url]) out[url].hung = out[url].rest = 0; got(m); return; } if (!live || outdated(m)) return;
    if (ids.includes(m.i)) return; ids.push(m.i); if (ids.length > 300) ids.splice(0, 150);
    if (m.s === seat) return; const back = m.on && !(peerOn && Date.now() - peerAt < 14000); peerAt = Date.now(); peerOn = m.t !== 'hi' || m.on; peer();
    on.old(!(m.x >= VERSION)); if (m.t === 'hi') { if (S && m.v < S.v) push(true); if (back || m.v > (S ? S.v : 0) || Date.now() - lastHi > 1200) hi(); } else on.event(m);
  }
  let lastPush = 0; const lines = RELAYS.map(u => relay(u, [tS, tE], msg, up => { if (live) on.line(lines.some(l => l.isUp())); if (!up) return hung(u); hi(); if (S) fill(own === name(S) ? 0 : 1500); }));   // what the relay has comes within a moment, only then we know whether it needs ours
  // nothing saved on this phone: the game waits for the first one who has the table, a relay, the other phone or the vault, 3.5 seconds at most. If the vault says there is none, it starts at once
  store(); if (!S) await Promise.race([heard, new Promise(r => setTimeout(r, 3500))]);
  setInterval(() => { peer(); if (!document.hidden && Date.now() - lastHi > 4000) hi(); }, 1000);
  document.addEventListener('visibilitychange', () => { hi(); if (document.hidden) return store(true); lines.forEach(l => l.wake()); beside(); if (busy && Date.now() - began > 20000) VAULT.stop(); if (!S || Date.now() - looked > 60000) store(); }); addEventListener('online', () => { lines.forEach(l => l.wake()); if (busy && Date.now() - began > 20000) VAULT.stop(); if (!S || miss) store(); }); addEventListener('pagehide', () => { say({ t: 'hi', v: S ? S.v : 0, on: false }); store(true); });
  live = true; setTimeout(() => { if (lines.some(l => l.isUp())) on.line(true); for (const m of late.splice(0)) { had.delete(name(m)); got(m); } }, 0);
  return { get S() { return S; }, put(N) { if (!N) return; N.w = seat; N.x = VERSION; N.uid = Math.random().toString(36).slice(2, 10); const b = S; S = N; keep(own = name(N)); save(); settled(); push(true); soon(); on.state(S, b); }, say, lines };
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
