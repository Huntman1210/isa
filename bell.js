// bell.js  "... is online" as a pop-up on the other phone, also when the games are closed there. Needs net.js.
// Each phone that wants pop-ups makes its own push address (at Apple or Google) with its own key and leaves both for the other phone, locked like everything else.
// Whoever comes to the games rings the other phone: once for each visit, and not when the other one is here anyway.
// Apple and Google take no calls from a web page, so a tiny helper passes them on. It sees no names, and the message is locked for the other phone.
// Where the helper is stands here locked: only a phone with the right link can read it
const bell = (() => {
  const BOX = 'oKZWHcMP3muMpNi5J8TI-GSdjpJ7o2uRDDtPthqYdd5LaysoA7SEBeGQWZQwA2QFHUA9XXr_na0PyrFoBykCqV43ig2U4aq60MDAWyDoX_iEPsNP13W1j-sKpyH3j4JUxWYU7BTCekpy0W6iEi5HsNcRCeHwm-oTVoMJ6g', WHO = 'mailto:push@example.com', AWAY = 600000, GAME = (/(\w+)\.html/.exec(location.pathname) || [])[1] || 'hub', enc = new TextEncoder(), C = crypto.subtle;
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const join = (...a) => { const r = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { r.set(x, i); i += x.length; } return r; }, point = k => join([4], un64(k.x), un64(k.y));
  let HELPER = '', secret = '', seat = 0, you = '', on = false; const K = k => `isa.bell.${k}.${secret}.${seat}`;

  const can = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const state = () => { const m = get(K('mine')); return !HELPER ? 'none' : !can() ? 'cannot' : Notification.permission === 'denied' ? 'blocked' : Notification.permission === 'granted' && m && m.e ? 'on' : 'off'; };
  async function address(ask) {   // this phone's push address; the browser may have given it a new one since last time
    await navigator.serviceWorker.register('sw.js'); const reg = await navigator.serviceWorker.ready; let k = get('isa.bell.key');
    if (!k) { const j = await C.exportKey('jwk', (await C.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])).privateKey); set('isa.bell.key', k = { x: j.x, y: j.y, d: j.d }); }
    let s = await reg.pushManager.getSubscription(); if (s && s.options && s.options.applicationServerKey && b64(s.options.applicationServerKey) !== b64(point(k))) { await s.unsubscribe(); s = null; }
    if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: point(k) }); const j = s.toJSON(), m = get(K('mine'));
    if (ask || !m || m.e !== j.endpoint) set(K('mine'), { v: Date.now(), e: j.endpoint, p: j.keys.p256dh, a: j.keys.auth, k }); await (await caches.open('bell')).put('me', new Response(JSON.stringify({ you, link: location.hash.slice(1) }))); return reg;
  }
  async function turnOn() { if (await Notification.requestPermission() !== 'granted') return state(); const reg = await address(true); await reg.showNotification('Pop-ups are on', { body: `You will see one like this when ${you} comes online.`, icon: 'logo192.png?2', badge: 'badge.png?1', tag: 'online' }); return state(); }
  async function turnOff() { set(K('mine'), { v: Date.now() }); try { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (e) {} return state(); }

  async function seal(t, text) {   // locked for the other phone only (RFC 8291)
    const E = { name: 'ECDH', namedCurve: 'P-256' }, hk = async (salt, key, info, n) => new Uint8Array(await C.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await C.importKey('raw', key, 'HKDF', false, ['deriveBits']), n * 8));
    const ua = un64(t.p), salt = crypto.getRandomValues(new Uint8Array(16)), me = await C.generateKey(E, true, ['deriveBits']), as = new Uint8Array(await C.exportKey('raw', me.publicKey)), z = await C.deriveBits({ name: 'ECDH', public: await C.importKey('raw', ua, E, false, []) }, me.privateKey, 256);
    const key = await hk(un64(t.a), z, join(enc.encode('WebPush: info\0'), ua, as), 32), cek = await C.importKey('raw', await hk(salt, key, enc.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']), iv = await hk(salt, key, enc.encode('Content-Encoding: nonce\0'), 12);
    return join(salt, [0, 0, 16, 0, 65], as, new Uint8Array(await C.encrypt({ name: 'AES-GCM', iv }, cek, join(enc.encode(text), [2]))));
  }
  async function ring() {
    const t = get(K('theirs')), m = get(K('mine')); if (!HELPER || !t || !t.e || (m && m.e === t.e)) return 0;   // the same address on both sides: somebody tried both names on one phone, so do not ring ourselves
    const head = b64(enc.encode('{"typ":"JWT","alg":"ES256"}')) + '.' + b64(enc.encode(JSON.stringify({ aud: new URL(t.e).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: WHO }))), sig = await C.sign({ name: 'ECDSA', hash: 'SHA-256' }, await C.importKey('jwk', { kty: 'EC', crv: 'P-256', ...t.k }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), enc.encode(head));
    const r = await fetch(HELPER, { method: 'POST', body: JSON.stringify({ to: t.e, key: `vapid t=${head}.${b64(sig)}, k=${b64(point(t.k))}`, body: b64(await seal(t, JSON.stringify({ g: GAME }))) }) }).then(r => r.json()).catch(() => ({ status: 0 }));
    if (r.status === 404 || r.status === 410) set(K('theirs'), null); return r.status;   // that address is gone: the other phone leaves a new one
  }
  function watch() {
    const away = () => Date.now() - (get(K('here')) || 0) > AWAY; let fresh = away(), since = Date.now();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { since = Date.now(); fresh = fresh || away(); } });
    setInterval(() => { if (document.hidden) return; const t = Date.now(); if (fresh && PEER.here) fresh = false; if (fresh && PEER.line && t - Math.max(since, PEER.line) > 4000) { fresh = false; ring().then(s => api.last = s); } if (!fresh) set(K('here'), t); }, 1000);
  }
  async function find() { if (!HELPER) try { const b = un64(BOX); HELPER = new TextDecoder().decode(await C.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await keyOf(secret), b.slice(12))).trim(); } catch (e) {} }
  function start() {
    const q = new URLSearchParams(location.hash.slice(1)); secret = q.get('t') || ''; let s = null; try { s = localStorage.getItem('isa.seat.' + secret); } catch (e) {} if (on || secret.length < 12 || (s !== '0' && s !== '1')) return;
    on = true; seat = +s; you = (q.get(seat ? 'a' : 'b') || 'Your other player').slice(0, 14); if (GAME !== 'chat' && !/[?&]cpu=1/.test(location.search)) watch();   /* the chat rings only when something was written (chat_ui.js) */ find().then(() => { if (!HELPER) return; if (api.changed) api.changed(); if (state() === 'on') address().then(() => api.changed && api.changed()).catch(() => {}); });
  }
  // what the lobby leaves for the other phone, and what the other phone left
  const note = { get: () => get(K('mine')), got(d) { const t = get(K('theirs')); if (d && d.v && (!t || d.v > t.v)) set(K('theirs'), d); if (api.changed) api.changed(); } };
  const api = { start, state, turnOn, turnOff, ring, note, seal, theirs: () => { const t = get(K('theirs')); return !!(t && t.e); }, last: null, changed: null }; start(); return api;
})();
