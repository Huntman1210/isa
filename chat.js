// chat.js  the private chat of two phones: the words themselves (the page is chat_ui.js). Needs net.js
// Every day has a page of its own (c<number of the day>), shared like the table of a game: at once when both are here, by the relays and our vault when not.
// Nothing is ever cut off: a day that is over stays on both phones and in the vault. A page: { cp: 1, m: { id: message }, q: [how far each of the two has read], o: [the clock of each: [minutes behind UTC, when]] }
// a message: { t: its place in time, s: who, x: the words, c: the clock of the writer when it differs from t, k: taken back, a and b: what the first and the second one thinks of it: [sign, when] }
const CHAT = (() => {
  const DAY = 864e5, page = t => 'c' + Math.floor(t / DAY), is = p => /^c\d{4,6}$/.test(p), num = p => +p.slice(1);
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const ok = m => !!m && m.cp === 1 && !!m.m && typeof m.m === 'object' && typeof m.v === 'number', empty = () => ({ v: 0, w: 0, cp: 1, m: {}, q: [0, 0], o: [null, null] });
  // ---- two pages become one; the order does not matter
  const late = (a, b) => !a ? b || null : !b ? a : b[1] > a[1] || (b[1] === a[1] && String(b[0]) > String(a[0])) ? b : a;
  function one(a, b) { if (!a) return b; if (!b) return a; const k = Math.max(a.k || 0, b.k || 0), r = { t: a.t, s: a.s, x: k ? '' : a.x || b.x || '' }; if (a.c || b.c) r.c = a.c || b.c; if (k) r.k = k; for (const n of ['a', 'b']) { const e = late(a[n], b[n]); if (e) r[n] = e; } return r; }
  function merge(a, b) { if (!a) return b; if (!b) return a; const m = { ...a.m }; for (const i in b.m) m[i] = one(m[i], b.m[i]); return { ...a, v: Math.max(a.v, b.v), cp: 1, m, q: [0, 1].map(i => Math.max((a.q || [])[i] || 0, (b.q || [])[i] || 0)), o: [0, 1].map(i => late((a.o || [])[i], (b.o || [])[i])) }; }
  const sig = e => [e.t, e.s, e.x, e.c || 0, e.k || 0, (e.a || []).join(), (e.b || []).join()].join('\u0001');
  function same(a, b) { if (!a || !b) return a === b; const x = Object.keys(a.m), y = Object.keys(b.m); return x.length === y.length && [0, 1].every(i => ((a.q || [])[i] || 0) === ((b.q || [])[i] || 0) && String((a.o || [])[i]) === String((b.o || [])[i])) && x.every(i => b.m[i] && sig(a.m[i]) === sig(b.m[i])); }
  const place = async (secret, seat, p) => 'isa.' + (await baseOf(secret, p)).slice(-12) + '.' + seat, listed = (secret, seat) => 'isa.chat.' + secret + '.' + seat;
  const days = (secret, seat) => (read(listed(secret, seat)) || []).filter(is), note = (secret, seat, p) => { const l = days(secret, seat); if (!l.includes(p)) write(listed(secret, seat), [...l, p].sort((a, b) => num(a) - num(b))); };
  const saved = async (secret, seat, p) => { const m = read(await place(secret, seat, p)); return ok(m) ? m : null; };
  // what came from somewhere (m) goes into what this phone has saved. When ours knew more, the two joined get a name of their own
  async function put(secret, seat, p, m) { const k = await place(secret, seat, p), old = read(k), N = ok(old) ? merge(m, old) : m; if (ok(old) && same(N, old)) return old; const S = same(N, m) ? m : { ...N, v: N.v + 1, w: seat, x: VERSION, uid: Math.random().toString(36).slice(2, 10) }; write(k, S); note(secret, seat, p); return S; }
  // brings a page from the vault here, and gives it back when ours knew more
  async function pull(secret, seat, p) { const b = await VAULT.get(secret, p); if (!b || !ok(b.S)) return null; const S = await put(secret, seat, p, b.S); if (!same(S, b.S)) await VAULT.put(secret, p, seat, S, b.t); return S; }
  // the other one's words that I have not seen, in what this phone has saved of the last weeks
  async function count(secret, seat) { const L = (await Promise.all(days(secret, seat).slice(-40).map(p => saved(secret, seat, p)))).filter(Boolean), seen = Math.max(0, ...L.map(S => (S.q || [])[seat] || 0)); let n = 0; for (const S of L) for (const i in S.m) { const e = S.m[i]; if (e.s !== seat && !e.k && e.t > seen) n++; } return n; }

  // ---- the chat itself. on: { change(), event(m), peer(here), line(up) }
  async function open(secret, seat, on) {
    const P = {}, T = {}, wait = {}, days_ = () => days(secret, seat); let there = null, far = false, up = false, low = Infinity, lastMark = 0;
    const today = () => page(Date.now()), keep = (p, N) => { P[p] = N; }, soon = (p, ms) => { clearTimeout(wait[p]); wait[p] = setTimeout(() => give(p), ms); };
    const give = async p => { const t = await live(p), N = P[p]; if (!N || (t.S && same(N, t.S))) return; note(secret, seat, p); t.put({ ...N, v: Math.max(N.v, t.S ? t.S.v : 0) + 1 }); };
    function came(p, S, m) { const N = merge(merge(S, m), P[p]), news = !same(N, P[p]); keep(p, N); note(secret, seat, p); if (news) on.change(); if (same(N, S)) return false; soon(p, 60); return true; }
    const live = p => T[p] = T[p] || table(secret, seat, { state: (S, B) => came(p, S, B), older: m => { const N = merge(P[p] || m, m); if (!same(N, P[p])) { keep(p, N); on.change(); soon(p, 60); } }, event: m => m.t === 'page' ? fetch_(m.p) : on.event(m), peer: h => { if (num(p) >= num(today()) - 1) { far = h; on.peer(h); } }, line: u => { up = u; on.line(u); }, old() {}, stale() {} }, { space: p, ok, fix: m => m }).then(t => { if (t.S) came(p, t.S); return t; });
    const fetch_ = async p => { if (!is(p) || T[p]) return; const S = await pull(secret, seat, p); if (S) { const N = merge(S, P[p]); if (!same(N, P[p])) { keep(p, N); on.change(); } } };
    const all = () => [...new Set([...days_(), ...(there ? Object.keys(there) : [])])].filter(p => num(p) <= num(today()) + 1).sort((a, b) => num(b) - num(a)), top = () => { let n = 0; for (const p in P) for (const i in P[p].m) n = Math.max(n, P[p].m[i].t); return n; };
    // look into the vault: which days does it have that this phone has not, or has differently
    async function sync() {
      const a = await VAULT.list(secret); if (!a) return a; there = {}; for (const e of a) if (is(e.s)) there[e.s] = e; const near = num(today()) - 12;
      for (const p in there) if (!T[p] && (num(p) >= near || P[p])) { const S = await saved(secret, seat, p); if (!S || VAULT.name(S) !== there[p].i) await fetch_(p); }
      const mine = days_().filter(p => !T[p] && !there[p]); if (mine.length) await VAULT.all(secret, seat, mine); on.change(); return true;
    }
    // further back: the next older days, at least `n` messages more. false: there is nothing before that
    async function more(n = 30) { let got = 0, any = false; for (const p of all()) { if (num(p) >= low) continue; low = num(p); const S = P[p] || await saved(secret, seat, p) || (there && there[p] ? await pull(secret, seat, p) : null); if (S) { keep(p, merge(S, P[p])); any = true; got += Object.keys(S.m).length; } if (got >= n) break; } if (any) on.change(); return any; }
    function send(x) { x = String(x).replace(/\r\n?/g, '\n').trim().slice(0, 4000); if (!x) return null; const c = Date.now(), t = Math.max(c, top() + 1), p = page(t), id = t.toString(36) + seat + Math.floor(Math.random() * 46656).toString(36), e = { t, s: seat, x }; if (t !== c) e.c = c; const N = P[p] || empty(); keep(p, { ...N, m: { ...N.m, [id]: e } }); low = Math.min(low, num(p)); soon(p, 0); on.change(); return id; }
    const where = id => Object.keys(P).find(p => P[p].m[id]), change = (id, f) => { const p = where(id); if (!p) return; const e = f({ ...P[p].m[id] }); keep(p, { ...P[p], m: { ...P[p].m, [id]: e } }); soon(p, 0); if (num(p) < num(today()) - 1) setTimeout(() => say({ t: 'page', p }), 4000); on.change(); };
    const react = (id, sign) => change(id, e => { const k = seat ? 'b' : 'a'; e[k] = [e[k] && e[k][0] === sign ? '' : sign, Date.now()]; return e; }), back = id => change(id, e => e.s === seat ? { t: e.t, s: e.s, x: '', k: Date.now(), ...(e.c && { c: e.c }) } : e);
    const say = async m => { const t = await live(today()); t.say(m); }, sum = (k, i) => Math.max(0, ...Object.values(P).map(S => (S[k] || [])[i] || 0));
    // how far I have read, and what time it is here
    function mark() { let n = 0; for (const p in P) for (const i in P[p].m) { const e = P[p].m[i]; if (e.s !== seat) n = Math.max(n, e.t); } const off = new Date().getTimezoneOffset(), p = today(), N = P[p] || empty(), o = clock(seat); if (n <= sum('q', seat) && o && o[0] === off) return; const q = [...N.q], O = [...(N.o || [null, null])]; q[seat] = Math.max(n, q[seat] || 0); if (!o || o[0] !== off || !O[seat]) O[seat] = [off, Date.now()]; keep(p, { ...N, q, o: O }); soon(p, 700); }
    const clock = i => Object.values(P).reduce((a, S) => late(a, (S.o || [])[i]), null);
    // the newest days first from this phone, then the two live pages, then the vault
    for (const p of all().slice(0, 3)) { const S = await saved(secret, seat, p); if (S) keep(p, S); low = Math.min(low, num(p)); } low = Math.min(low, num(today()) - 1);
    const start = async () => { live(today()); live(page(Date.now() - DAY)); await sync(); }; start(); let day = today(); setInterval(() => { if (today() !== day) { day = today(); live(day); } if (!document.hidden && Date.now() - lastMark > 45000) { lastMark = Date.now(); sync(); } }, 5000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastMark = Date.now(); sync(); } });
    return { send, react, back, say, mark, more, sync, clock, seen: i => sum('q', i), get far() { return far; }, get up() { return up; }, get list() { const L = []; for (const p in P) if (num(p) >= low) for (const i in P[p].m) L.push({ id: i, ...P[p].m[i] }); return L.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)); }, T, P };
  }

  // ---- for the other pages: how many new words wait. They are counted, never shown. cb(number, it is more than before)
  async function watch(secret, seat, cb) {
    if (KID) return; const { open: unlock } = lock(await keyOf(secret)), look = [Date.now(), Date.now() - DAY].map(page), tops = {}; let n = -1; for (const p of look) tops[await baseOf(secret, p) + '/s'] = p;
    const tell = async () => { const k = await count(secret, seat); if (k !== n) { const was = n; n = k; cb(k, was >= 0 && k > was); } };
    const vault = async () => { const a = await VAULT.list(secret); if (a) for (const e of a) if (is(e.s) && num(e.s) >= num(look[1]) - 10) { const S = await saved(secret, seat, e.s); if (!S || VAULT.name(S) !== e.i) await pull(secret, seat, e.s); } tell(); };
    const lines = RELAYS.map(u => relay(u, Object.keys(tops), async (topic, bytes) => { const m = await unlock(bytes), p = tops[topic]; if (!p || !ok(m) || m.x > VERSION) return; const S = await saved(secret, seat, p); if (S && VAULT.name(S) === VAULT.name(m)) return; await put(secret, seat, p, m); tell(); }, () => {}));
    let at = Date.now(); document.addEventListener('visibilitychange', () => { if (document.hidden) return; lines.forEach(l => l.wake()); if (Date.now() - at > 15000) { at = Date.now(); vault(); } }); addEventListener('storage', e => { if (e.key && e.key.startsWith('isa.')) tell(); }); await tell(); vault(); return { tell, vault };
  }
  // in the games: a small sign when something new was written while somebody plays. No name, no word, and never in a friend room. A tap leads to the chat, its way back leads to the game again
  function sign() {
    let e = null, off = 0; const q = new URLSearchParams(location.hash.slice(1)), secret = q.get('t') || '', seat = localStorage.getItem('isa.seat.' + secret); if (KID || secret.length < 12 || (seat !== '0' && seat !== '1')) return;
    const hide = () => { clearTimeout(off); if (!e) return; e.style.opacity = 0; e.style.transform = 'translate(-50%, -26px)'; const x = e; e = null; setTimeout(() => x.remove(), 320); };
    watch(secret, +seat, (n, more) => {
      if (!n) return hide(); if (!more || document.hidden) return; if (!e) { e = document.createElement('a'); e.id = 'chatSign'; e.href = 'chat.html' + location.hash; e.setAttribute('role', 'status'); e.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#ffca78" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4.300c4.900 0 8.700 3.100 8.700 7.200s-3.800 7.200-8.700 7.200c-1 0-2-.13-2.900-.38L4.900 20.200l1-3.500c-1.600-1.300-2.600-3.100-2.600-5.200 0-4.100 3.800-7.200 8.700-7.200z"/></svg><span></span>'; e.style.cssText = 'position:fixed;z-index:9000;left:50%;top:calc(env(safe-area-inset-top, 0px) + 70px);transform:translate(-50%,-26px);opacity:0;transition:opacity .28s,transform .38s cubic-bezier(.2,.8,.2,1);display:flex;align-items:center;gap:10px;height:50px;padding:0 21px 0 16px;border-radius:25px;font:600 16.5px/1 inherit;color:#fff;background:rgba(9,15,31,.94);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 0 0 1px rgba(255,202,120,.35),0 12px 34px rgba(0,0,0,.5);text-decoration:none;white-space:nowrap;-webkit-tap-highlight-color:transparent'; e.style.fontFamily = getComputedStyle(document.body).fontFamily; e.style.fontSize = '16.5px'; e.style.fontWeight = 600;
        e.onclick = () => { try { sessionStorage.setItem('chat.from', location.pathname.split('/').pop()); } catch (x) {} }; document.body.append(e); e.offsetWidth; e.style.opacity = 1; e.style.transform = 'translate(-50%, 0)'; }
      e.lastElementChild.textContent = n > 1 ? n + ' new messages' : 'New message'; clearTimeout(off); off = setTimeout(hide, 7000);
    });
  }
  if (/\/(cards|karera|buo|tahanan|akin)\.html$/.test(location.pathname)) setTimeout(sign, 2500);
  return { open, watch, count, merge, same, ok, empty, page, days, put, pull };
})();
