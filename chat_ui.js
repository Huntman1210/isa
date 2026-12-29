// chat_ui.js  the page of the private chat. The words come from chat.js. When the app is left the words go off the screen, only the sky stays, so the small picture among the open apps shows none of them
{
const $ = id => document.getElementById(id), mem = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
if (location.hash.length < 4 && mem.get('isa.link')) history.replaceState(null, '', '#' + mem.get('isa.link'));
const q = new URLSearchParams(location.hash.slice(1)), secret = q.get('t') || '', names = [q.get('a') || 'Player one', q.get('b') || 'Player two'].map(s => s.slice(0, 14)), sat = mem.get('isa.seat.' + secret), me = +(sat === '0' || sat === '1' ? sat : WHOSE), you = names[1 - me], list = $('list'), box = $('t'), FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
let C = null, shown = false, typed = 0, typing = 0, lit = false, held = null, asked = false;

function begin() {
  if (sat === null) mem.set('isa.seat.' + secret, String(me)); bell.start(); document.querySelector('#who b').textContent = you; $('backB').href = './' + location.hash; skies(); setInterval(() => { skies(); there(); }, 20000);
  const cover = on => document.body.classList.toggle('away', on); addEventListener('blur', () => cover(true)); for (const e of ['focus', 'pageshow', 'pointerdown', 'keydown']) addEventListener(e, () => cover(false), true); document.addEventListener('visibilitychange', () => { cover(document.hidden); if (!document.hidden && C) { draw(); there(); } });
  shown = true; $('talk').hidden = false; fit();
  CHAT.open(secret, me, { change() { there(); if (shown) draw(); }, event: heard, peer() { there(); ring(); }, line() { there(); if (shown) draw(); } }).then(c => { C = c; there(); if (shown) draw(true); });
}
// ---- the two skies: above the hour of the other one, below mine. off: minutes behind UTC, like getTimezoneOffset
const sky = (off = new Date().getTimezoneOffset()) => { const h = (((Date.now() / 6e4 - off) % 1440) + 1440) % 1440 / 60; return h < 5 ? 'night' : h < 6.75 ? 'dawn' : h < 9 ? 'morning' : h < 16 ? 'day' : h < 17.5 ? 'gold' : h < 18.75 ? 'dusk' : h < 22.5 ? 'late' : 'night'; }, picture = n => `url(art/chat/sky_${n}.webp?1)`, buzz = p => { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); };
function skies() { const o = C && C.clock(1 - me), a = o ? sky(o[0]) : '', b = sky(), S = $('skies'); if (S.dataset.is === a + b) return; S.dataset.is = a + b; S.classList.toggle('one', !o);   /* as long as their hour is not known the whole screen is mine */ S.children[0].style.backgroundImage = o ? picture(a) : ''; S.children[1].style.backgroundImage = picture(b); }
const clock = (t, off) => new Date(t - (off - new Date(t).getTimezoneOffset()) * 6e4).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), theirs = t => { const o = C && C.clock(1 - me); return o ? clock(t, o[0]) : ''; }, mine = t => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
function there() { const t = $('there'), h = !!(C && C.far), x = theirs(Date.now()); t.classList.toggle('here', h); const w = [h ? 'Here now' : C && !C.up ? 'No connection' : '', x && `${x} there`].filter(Boolean).join(', '); if (t.textContent !== w) t.textContent = w; }

// ---- the list. What is there stays there, only what changed is touched
const E = new Map(), day = t => new Date(t).toDateString(), dayName = t => { const n = Math.round((new Date(day(Date.now())) - new Date(day(t))) / 864e5); return n < 1 ? 'Today' : n === 1 ? 'Yesterday' : new Date(t).toLocaleDateString('en-US', n < 7 ? { weekday: 'long' } : { weekday: 'short', month: 'short', day: 'numeric', ...(new Date(t).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) }); };
const div = (c, t) => { const d = document.createElement('div'); d.className = c; if (t !== undefined) d.textContent = t; return d; }, EMOJI = /^(?:\p{Extended_Pictographic}|\p{Emoji_Component}|\s){1,16}$/u, big = x => EMOJI.test(x) && /\p{Extended_Pictographic}/u.test(x) && [...new Intl.Segmenter().segment(x.replace(/\s/g, ''))].length < 4;
function words(d, x) { d.replaceChildren(); let i = 0; for (const m of x.matchAll(/https?:\/\/[^\s<>"]+[^\s<>".,!?)\]]/g)) { d.append(x.slice(i, m.index)); const a = document.createElement('a'); a.href = m[0]; a.textContent = m[0]; a.target = '_blank'; a.rel = 'noopener noreferrer'; d.append(a); i = m.index + m[0].length; } d.append(x.slice(i)); }
const down = () => { list.scrollTop = list.scrollHeight; }, low = () => list.scrollHeight - list.scrollTop - list.clientHeight < 90;
function draw(first) {
  if (!C || !shown) return; const L = C.list, atEnd = first || low(), want = [], had = E.size, seen = C.seen(1 - me); let prev = null, lastMine = ''; for (const e of L) if (e.s === me && !e.k) lastMine = e.id;
  for (let i = 0; i < L.length; i++) {
    const e = L[i], n = L[i + 1], real = e.c || e.t, tight = prev && prev.s === e.s && day(prev.t) === day(e.t) && e.t - prev.t < 3e5, end = !n || n.s !== e.s || day(n.t) !== day(e.t) || n.t - e.t >= 3e5;
    if (!prev || day(prev.t) !== day(e.t)) want.push(['d' + day(e.t), () => div('day'), d => { const t = dayName(e.t); if (d.textContent !== t) d.textContent = t; }]);
    const hearts = [e.a, e.b].filter(x => x && x[0]).length, cls = ['m', e.s === me && 'me', tight && 'tight', end && 'end', e.k ? 'gone' : big(e.x) && 'big', hearts && !e.k && 'liked'].filter(Boolean).join(' '), sig = [e.x, e.k || 0, hearts, cls].join('\u0001');
    want.push([e.id, () => { const d = div(''); d.dataset.id = e.id; if (!first && had) d.classList.add('new'); d.isNew = !first && had > 0; return d; }, d => { if (d.sig === sig) return; const was = d.sig; d.sig = sig; d.className = cls + (d.isNew ? ' new' : ''); if (e.k) d.textContent = e.s === me ? 'You took this back' : `${you} took this back`; else words(d, e.x); if (hearts && !e.k) { const h = div('like' + (was ? ' pop' : '')); h.innerHTML = LOOK.ico('hearton', 15); if (hearts > 1) h.append('2'); d.append(h); } }]);
    const state = e.id === lastMine ? seen >= e.t ? 'Seen' : C.up ? 'Sent' : 'Goes out when you have internet' : ''; if (end || state) { const t = [mine(real), state].filter(Boolean).join(' \u00b7 '); want.push(['a' + e.id, () => div('at' + (e.s === me ? ' me' : '')), d => { if (d.textContent !== t) d.textContent = t; }]); } prev = e;
  }
  if (L.some(e => e.s !== me && !E.has(e.id)) && had) typing = 0; if (typing > Date.now()) want.push(['typing', () => { const d = div('m end typing'); d.innerHTML = '<i></i><i></i><i></i>'; return d; }, () => {}]);
  if (!asked && !mem.get('isa.chat.bell') && L.length && bell.state() === 'off') want.push(['bell', () => { const d = div('card'); d.innerHTML = '<div><b>Know when a message comes</b><span></span></div><div class="two"><button class="btn">Not now</button><button class="btn main">Turn on</button></div>'; d.querySelector('span').textContent = `A pop-up says "New message", never the words.`; const [n, y] = d.querySelectorAll('button'); n.onclick = () => { asked = true; mem.set('isa.chat.bell', Date.now()); draw(); }; y.onclick = pops; return d; }, () => {}]);
  const keep = new Set(want.map(w => w[0])); for (const [k, d] of E) if (!keep.has(k)) { d.remove(); E.delete(k); }
  const top = list.firstElementChild, y = top ? top.offsetTop - list.scrollTop : 0; let at = list.firstElementChild, arrived = false;
  for (const [k, make, dress] of want) { let d = E.get(k); if (!d) { d = make(); E.set(k, d); if (d.isNew && L.some(e => e.id === k && e.s !== me)) { arrived = true; typing = 0; } } dress(d); if (d === at) at = at.nextElementSibling; else list.insertBefore(d, at); }
  nothing(!L.length); if (atEnd || (want.length && L.length && L[L.length - 1].s === me && !first && !E.old)) down(); else if (top && top.isConnected) list.scrollTop = top.offsetTop - y;
  if (arrived) { const g = $('glow'); g.classList.remove('go'); g.offsetWidth; g.classList.add('go'); buzz(12); if (!low()) $('downB').hidden = false; } if (low()) $('downB').hidden = true; skies(); C.mark();
}
function nothing(on) { let n = $('none'); if (!on) { if (n) n.remove(); return; } if (!n) { n = div(''); n.id = 'none'; n.innerHTML = '<div><b></b><span></span></div><p></p><div><b></b><span></span></div>'; list.append(n); } const [a, p, b] = n.children, t = theirs(Date.now()); a.children[0].textContent = t; a.children[1].textContent = t ? `${you}\u2019s sky right now` : ''; p.textContent = 'Say something only you two can read'; b.children[0].textContent = mine(Date.now()); b.children[1].textContent = 'Your sky right now'; }
let older = false; list.addEventListener('scroll', async () => { if (low()) $('downB').hidden = true; if (list.scrollTop > 260 || older || !C || !shown) return; older = true; const any = await C.more(40); setTimeout(() => { older = false; }, any ? 250 : 15000); }, { passive: true }); $('downB').onclick = () => { down(); $('downB').hidden = true; };

// ---- writing
const grow = () => { box.style.height = '52px'; const h = Math.min(172, box.scrollHeight); if (h > 52) box.style.height = h + 'px'; $('sendB').disabled = !box.value.trim(); };
box.addEventListener('input', () => { const end = low(); grow(); if (end) down(); if (C && box.value.trim() && Date.now() - typed > 2500) { typed = Date.now(); C.say({ t: 'typing' }); } }); box.addEventListener('keydown', e => { if (e.key === 'Enter' && FINE && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
$('sendB').addEventListener('pointerdown', e => e.preventDefault());   // the keyboard stays open
$('write').onsubmit = e => { e.preventDefault(); send(); };
function send() { if (!C || !box.value.trim()) return; C.send(box.value); box.value = ''; typed = 0; grow(); down(); owe = true; ring(); }
function heard(m) { if (m.t !== 'typing') return; typing = Date.now() + 4500; if (shown) draw(); setTimeout(() => { if (shown && typing <= Date.now()) draw(); }, 4700); }
// a pop-up on the other phone, when the chat is not open there: at once, then at most every 25 seconds while more is written
let owe = false, rang = 0, wait = 0; function ring() { clearTimeout(wait); if (!owe || !C) return; if (C.far) { owe = false; return; } const w = Math.max(rang + 25000 - Date.now(), 900); wait = setTimeout(async () => { if (!owe || C.far) return ring(); if (!C.up) return ring(); owe = false; rang = Date.now(); try { await bell.ring(); } catch (e) {} }, w); }

// ---- a finger on a message: twice for a heart, long for more
let last = ['', 0], press = 0, from = null; const of = e => { const d = e.target.closest('.m[data-id]'); return d && C && C.list.find(m => m.id === d.dataset.id && !m.k); };
list.addEventListener('pointerdown', e => { const m = of(e); clearTimeout(press); from = null; if (!m || e.button) return; from = [e.clientX, e.clientY]; const d = e.target.closest('.m'); press = setTimeout(() => { d.classList.remove('held'); from = null; menu(m); }, 430); d.classList.add('held'); held = d; });
const let_ = () => { clearTimeout(press); if (held) held.classList.remove('held'); held = null; }; list.addEventListener('pointermove', e => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 9) { from = null; let_(); } }); list.addEventListener('pointercancel', let_); list.addEventListener('contextmenu', e => { const m = of(e); if (m) { e.preventDefault(); let_(); menu(m); } });
list.addEventListener('pointerup', e => { const m = from && of(e); let_(); if (!m || e.target.closest('a')) return; const n = Date.now(); if (last[0] === m.id && n - last[1] < 340) { last = ['', 0]; C.react(m.id, 'h'); buzz(10); } else last = [m.id, n]; });
let on = null; function menu(m) { on = m; const t = m.c || m.t, a = theirs(t), h = (m[me ? 'b' : 'a'] || [])[0]; buzz(14); $('popS').textContent = `${dayName(m.t)}, ${mine(t)}${a ? ` your time, ${a} for ${you}` : ''}`; LOOK.draw($('likeB').firstElementChild, h ? 'hearton' : 'heart'); $('likeB').lastElementChild.textContent = h ? 'Take the heart away' : 'Heart'; $('takeB').hidden = m.s !== me; $('pop').hidden = false; }
const shut = id => { $(id).hidden = true; }; LOOK.sheet($('pop'), () => shut('pop')); LOOK.sheet($('set'), () => shut('set')); $('popX').onclick = () => shut('pop'); $('setX').onclick = () => shut('set');
$('likeB').onclick = () => { C.react(on.id, 'h'); shut('pop'); }; $('copyB').onclick = async () => { await navigator.clipboard.writeText(on.x).catch(() => {}); shut('pop'); }; $('takeB').onclick = () => { C.back(on.id); shut('pop'); };
$('moreB').onclick = () => { const s = bell.state(); $('ringR').hidden = $('ringB').hidden = s === 'none' || s === 'cannot'; $('ringT').textContent = s === 'on' ? 'Pop-ups are on' : 'Tell me when a message comes'; $('ringS').textContent = s === 'on' ? 'They say "New message", never the words' : s === 'blocked' ? 'Pop-ups are off in the settings of this phone' : 'A pop-up, also when the app is closed'; $('set').hidden = false; };
$('ringB').onclick = () => { if (bell.state() === 'off') pops(); shut('set'); };
async function pops() { asked = true; try { await bell.turnOn(); } catch (e) {} draw(); }

// ---- the keyboard: the page is exactly as high as what is still to be seen of the screen
const V = window.visualViewport, talk = $('talk'); function fit() { if (!V) return; const up = innerHeight - V.height > 120 || (document.activeElement === box && screen.height - V.height > 330 && !FINE), end = low(); talk.style.height = V.height + 'px'; talk.style.transform = V.offsetTop ? `translateY(${V.offsetTop}px)` : ''; talk.classList.toggle('keys-up', up); if (end) down(); }
if (V) { V.addEventListener('resize', fit); V.addEventListener('scroll', fit); } addEventListener('resize', fit); box.addEventListener('focus', () => setTimeout(() => { fit(); down(); }, 260));
if (KID) ; else if (secret.length < 12) location.replace('./'); else begin();   // net.js already sends a friend room back to its own start page
window.chatTest = { get C() { return C; }, draw, get shown() { return shown; } };
}
