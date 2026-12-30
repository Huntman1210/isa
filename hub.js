// hub.js  the game room. The link says who we are (#t=secret&a=name&b=name); this page sets that up once and then shows our games
{
const $ = id => document.getElementById(id), mem = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const READY = { buo: true, tahanan: true, akin: true, tamis: true, biyahe: true, cards: true, karera: true }, LABEL = { buo: 'Buo!', tahanan: 'Tahanan', akin: 'Akin!', tamis: 'Tamis!', biyahe: 'Biyahe!', cards: 'Isa!', karera: 'Karera!' }, SOLO = { akin: true, tamis: true, biyahe: true, cards: true, karera: true, buo: true };   // a game's tile opens once the game is online
let secret = '', names = ['', ''], me = 0;

function room() {
  if (KID) {   // a friend room: without the life game, and with "Mo or Toad!" as its first game
    document.querySelectorAll('.tile[data-g="tahanan"]').forEach(t => t.remove()); READY.mo = true; LABEL.mo = 'Mo or Toad!';
    $('reel').insertAdjacentHTML('afterbegin', '<section class="tile" data-g="mo"><div class="pic"><img src="art/hub/p_mo.webp?57" width="860" height="1864" alt=""></div><div class="txt"><em class="tag" hidden></em><h2>Mo or Toad!</h2><p>Shoot, drive, pick a card. Is it Mo?</p></div></section>');
  }
  const you = names[1 - me], T = [...document.querySelectorAll('.tile')], reel = $('reel'), at = {}; let now = -1, touched = false; const nr = g => T.findIndex(t => t.dataset.g === g);
  $('make').hidden = $('who').hidden = true; $('room').hidden = false; $('us').textContent = names[0] + ' & ' + names[1]; $('swapT').textContent = `This is ${names[me]}'s phone`; $('swapS').textContent = `Tap here if ${you} is holding this phone`; $('whereT').textContent = KID ? `Looking for ${you}` : 'Connecting';
  for (const t of T) { const b = document.createElement('button'), i = new Image(); i.src = t.querySelector('img').src; i.alt = ''; b.ariaLabel = LABEL[t.dataset.g]; b.append(i); b.onclick = () => { touched = true; glide(T.indexOf(t)); }; $('strip').append(b); t.classList.toggle('soon', !READY[t.dataset.g]); }
  const S = [...$('strip').children], glide = (i, jump) => reel.scrollTo({ left: i * reel.clientWidth, behavior: jump || LOOK.calm.matches ? 'instant' : 'smooth' });
  // the one button belongs to the game on the screen
  const show = () => { const o = $('strip'), b = S[now]; if (o.scrollWidth > o.clientWidth) o.scrollTo({ left: b.offsetLeft - o.offsetLeft - (o.clientWidth - 62) / 2, behavior: LOOK.calm.matches ? 'instant' : 'smooth' }); };
  const button = () => { const g = T[now].dataset.g, p = $('play'), open = READY[g], word = !open ? 'We are building it' : at[g] ? 'Join' : 'Play'; document.body.dataset.mood = g; show(); p.classList.toggle('off', !open); if (open) p.href = g + '.html' + location.hash; else p.removeAttribute('href'); p.ariaDisabled = String(!open); $('cpu').hidden = !open || !SOLO[g]; $('cpu').href = g + '.html?cpu=1' + location.hash; if (p.dataset.w !== word) { p.dataset.w = word; p.innerHTML = (open ? LOOK.ico('play', 20) : '') + `<span>${word}</span>`; } };
  const move = () => { const w = reel.clientWidth || 1, x = reel.scrollLeft; T.forEach((t, i) => { const d = Math.max(-1, Math.min(1, x / w - i)); t.firstElementChild.style.transform = `translate3d(${d * w * .42}px,0,0)`; const k = t.querySelector('.txt').style; k.transform = `translate3d(${-d * 70}px,0,0)`; k.opacity = 1 - Math.min(1, Math.abs(d) * 1.7); }); const n = Math.max(0, Math.min(T.length - 1, Math.round(x / w))); if (n !== now) { now = n; S.forEach((b, i) => { b.classList.toggle('on', i === n); b.ariaCurrent = i === n ? 'true' : 'false'; }); mem.set('hub.last', T[n].dataset.g); button(); film(); } };
  // the pictures that are films: only the one on the screen is loaded and runs; the still picture stays below it, so a slow line or a phone in low power mode just shows that
  const film = () => T.forEach((t, k) => { let v = t.querySelector('video'); if (k === now && t.dataset.film && !document.hidden && !LOOK.calm.matches && !(navigator.connection || {}).saveData) { if (!v) { v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.onplaying = () => v.classList.add('on'); v.src = t.dataset.film; t.querySelector('.pic').append(v); } v.play().catch(() => {}); } else if (v) v.pause(); }); document.addEventListener('visibilitychange', film);
  let wait = 0; reel.addEventListener('scroll', () => { if (!wait) wait = requestAnimationFrame(() => { wait = 0; move(); }); }, { passive: true }); reel.addEventListener('pointerdown', () => { touched = true; }, { passive: true }); addEventListener('resize', () => { glide(now, true); move(); });
  glide(Math.max(0, KID && !mem.get('hub.mo') ? 0 : nr(mem.get('hub.last'))), true); move(); if (KID) mem.set('hub.mo', '1');   // a friend room shows its new game once, then the game that was open last
  const seen = to => {   // where the other phone is right now
    for (const k of ['hub', ...Object.keys(LABEL)]) at[k] = to[k]; const g = Object.keys(LABEL).find(k => at[k]), here = !!g || !!at.hub || !!to.chat; $('where').classList.remove('wait'); $('where').classList.toggle('on', here); LOOK.roll($('whereT'), g ? (KID ? `${you} is playing ${LABEL[g]}` : `Playing ${LABEL[g]}`) : to.chat ? 'In the chat' : here ? `${you} is online` : `${you} is away`);
    T.forEach((t, i) => { const e = t.querySelector('em'), k = t.dataset.g; e.hidden = !at[k] && READY[k]; e.innerHTML = at[k] ? '<i class="dot"></i>' : ''; e.append(at[k] ? `${you} is here` : 'Coming soon'); S[i].querySelector('.dot')?.remove(); if (at[k]) S[i].insertAdjacentHTML('beforeend', '<i class="dot"></i>'); }); button();
    if (g && !touched) glide(nr(g));   /* they are in a game: that one comes to the front, as long as nobody has chosen another here */
  }, L = lobby(secret, me, seen, { cards: '', buo: 'buo', akin: 'akin2', tamis: 'tamis', biyahe: 'biyahe', tahanan: 'tahanan', karera: 'karera', ...(KID ? { mo: 'mo' } : { chat: CHAT.page(Date.now()) }) }, bell.note);
  T.forEach(t => { const e = t.querySelector('em'); e.hidden = READY[t.dataset.g]; e.textContent = 'Coming soon'; }); ring(you, L); vault(); chat();
  const fresh = (document.querySelector('meta[name="isa-new"]') || {}).content; if (fresh && !(KID ? /chat|note|message|tahanan/i : /Mo or Toad/).test(fresh) && +mem.get('isa.saw') < BUILD) { mem.set('isa.saw', BUILD); const p = document.createElement('p'); p.id = 'news'; p.textContent = 'New: ' + fresh; $('room').append(p); setTimeout(() => p.remove(), 6500); }
  window.hubTest = { me, names, READY, seen, glide: i => { touched = true; glide(i, true); move(); } };
}
// the private chat: only the number of new messages is shown here, never who wrote what. A friend room has no chat
function chat() {
  try { sessionStorage.removeItem('chat.from'); } catch (e) {} if (KID) return; const b = $('chatB'), n = b.querySelector('b'); b.hidden = false; b.href = 'chat.html' + location.hash; $('top').classList.add('talk'); b.ariaLabel = 'Chat';
  CHAT.watch(secret, me, (k, more) => { n.hidden = !k; n.textContent = k > 99 ? '99+' : k; b.classList.toggle('fresh', k > 0); b.ariaLabel = k ? `Chat, ${k} new` : 'Chat'; });
}
// the copy outside our phones: what this phone has saved goes there on every visit, and the menu says when the last copy was made
let copied = 0, safe = false, again = 0, miss = 0;   // the line comes and goes only while the menu is closed, so no row moves under a finger
async function vault() {
  if (document.hidden || Date.now() - copied < 60000) return; clearTimeout(again); copied = Date.now(); const t = await VAULT.all(secret, me, ['', 'buo', 'tahanan', 'karera', 'akin2', 'tamis', 'biyahe', ...(KID ? [] : CHAT.days(secret, me).slice(-8))]), d = new Date(t), day = n => new Date(Date.now() - n * 864e5).toDateString(); if (t === undefined) { copied = 0; again = setTimeout(vault, Math.min(6e5, 30000 * 2 ** miss++)); } else miss = 0;
  safe = t !== null && t !== 0; if ($('set').hidden) $('safeB').hidden = !safe; $('safeT').textContent = t ? 'Our notes and saves are backed up' : 'The backup is out of reach right now';
  $('safeS').textContent = t ? `Last copy: ${d.toDateString() === day(0) ? 'today' : d.toDateString() === day(1) ? 'yesterday' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}` : 'Nothing is lost. It tries again by itself';
}
document.addEventListener('visibilitychange', () => { if (!$('room').hidden) vault(); });
// the bell: a pop-up when the other one comes to the games
function ring(you, L) { if (KID) return;
  bell.start(); const b = $('bellB'), t = $('bellT'), s = $('bellS'), tip = $('bellTip'); let gone = 0;
  const say = (x, ms) => { clearTimeout(gone); t.textContent = x; s.textContent = ''; tip.hidden = !x; if (ms) gone = setTimeout(() => { tip.hidden = true; }, ms); };
  const show = () => { const k = bell.state(); b.hidden = k === 'none' || (k === 'cannot' && (!APPLE || INSTALLED)); b.ariaChecked = String(k === 'on'); b.ariaLabel = k === 'on' ? `Pop-ups are on` : `Tell me when ${you} is online`; if (!b.classList.contains('busy')) LOOK.draw(b.firstElementChild, k === 'on' ? 'bellon' : k === 'blocked' ? 'belloff' : 'bell'); };
  let asked = false; const ask = () => { if (asked || b.hidden || !['off', 'cannot'].includes(bell.state())) return; asked = true; s.textContent = `Tell me when ${you} is online`; t.textContent = ''; tip.hidden = false; gone = setTimeout(() => { tip.hidden = true; }, 9000); };   // once at the start it says what the bell is for
  bell.changed = () => { show(); setTimeout(ask, 900); L.then(l => l.leave()); }; show(); tip.onclick = () => { if (s.textContent) b.click(); else tip.hidden = true; };
  b.onclick = async () => {
    const k = bell.state(); if (k === 'cannot') return say('Open Laro Natin from your Home Screen, then tap this again. The iPhone allows pop-ups only there.', 9000);
    if (k === 'blocked') return say(APPLE ? 'Pop-ups are off for this app. To get them: Settings, Notifications, Laro Natin, Allow.' : 'Pop-ups are off for this app. To get them: hold its icon, tap the (i), Notifications, Allow.', 12000);
    if (k === 'on') { if (!b.dataset.sure) { b.dataset.sure = 1; say(`You get a pop-up when ${you} is online. Tap the bell again to turn it off.`); setTimeout(() => { if (!b.dataset.sure) return; delete b.dataset.sure; say(''); }, 4500); return; } delete b.dataset.sure; await bell.turnOff(); say('Pop-ups are off', 2500); return bell.changed(); }
    b.disabled = true; b.classList.add('busy'); say('One moment. The first time can take half a minute.'); try { const n = await bell.turnOn(); n !== 'on' ? say('') : say(bell.theirs() ? `Done. You both get a pop-up when the other comes online.` : `Done. Now ${you} taps the same bell, so you both get one.`, 8000); } catch (e) { say('That did not work. Please try again in a minute.', 6000); } b.disabled = false; b.classList.remove('busy'); bell.changed();
  };
}
function sit(seat) { me = seat; mem.set('isa.seat.' + secret, String(seat)); room(); }
function start() {
  if (location.hash.length < 4 && mem.get('isa.link')) history.replaceState(null, '', '#' + mem.get('isa.link'));
  const q = new URLSearchParams(location.hash.slice(1)); secret = q.get('t') || ''; names = [q.get('a') || 'Player one', q.get('b') || 'Player two'].map(s => s.slice(0, 14));
  if (secret.length < 12) { $('make').hidden = false; return; }
  if (!KID || !mem.get('isa.link')) mem.set('isa.link', location.hash.slice(1)); const s = mem.get('isa.seat.' + secret) ?? (q.get('ask') ? null : WHOSE); if (s === '0' || s === '1') return sit(+s);
  for (const i of [0, 1]) { const b = $('p' + i); b.innerHTML = `<i aria-hidden="true"></i><span></span>` + LOOK.ico('next', 22); b.children[0].dataset.c = names[i][0]; b.children[1].textContent = names[i]; b.dataset.mood = i ? 'cards' : 'buo'; b.onclick = () => sit(i); } $('who').hidden = false;
}
$('makeform').onsubmit = e => { e.preventDefault(); const a = $('n0').value.trim(), b = $('n1').value.trim(); if (!a || !b) return; secret = [...crypto.getRandomValues(new Uint8Array(20))].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join(''); names = [a, b]; const h = new URLSearchParams({ t: secret, a, b }).toString(); history.replaceState(null, '', '#' + h); mem.set('isa.link', h); sit(0); };
$('haveB').onclick = () => { $('haveB').hidden = true; $('makeform').hidden = true; $('haveform').hidden = false; $('have').focus(); };
$('haveform').onsubmit = e => { e.preventDefault(); const h = $('have').value.split('#')[1]; if (h && new URLSearchParams(h).get('t')) { location.hash = h; } else $('have').value = ''; };
addEventListener('hashchange', () => location.reload());
$('setB').onclick = () => { $('safeB').hidden = !safe; $('set').hidden = false; }; $('setX').onclick = () => { $('set').hidden = true; }; LOOK.sheet($('set'), () => { $('set').hidden = true; });
$('linkB').onclick = async () => { const ok = await navigator.clipboard.writeText(LINK()).then(() => 1, () => 0); $('linkS').textContent = ok ? 'Copied. Keep it private: whoever has it can play in your room' : 'Copy it from the address bar'; if (ok) LOOK.draw($('linkB').firstElementChild, 'check'); };
// on the Home Screen: Android installs it as an app (manifest), the iPhone keeps the page's own address, link included, so it gets no manifest
const APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), INSTALLED = matchMedia('(display-mode: standalone)').matches || navigator.standalone; let ask;
if (!APPLE) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'app.webmanifest'; document.head.append(l); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
$('homeB').hidden = !!INSTALLED;
$('homeB').onclick = () => { if (ask) { ask.prompt(); ask = null; return; } $('homeS').textContent = APPLE ? 'In Safari, tap Share (the square with the arrow), then "Add to Home Screen", then Add.' : /SamsungBrowser/.test(navigator.userAgent) ? 'Tap the three lines at the bottom, then "Add to" or "Add page to", then "Home screen".' : 'In Chrome, tap the three dots at the top, then "Add to Home screen".'; };
$('swapB').hidden = KID; $('swapB').onclick = () => { mem.set('isa.seat.' + secret, String(1 - me)); location.reload(); };
// the newest page: ask the site itself which build is online, and load it if this page is older (at most once per build)
const BUILD = +(document.querySelector('meta[name="isa-build"]') || {}).content || 0; let askedAt = 0; const born = Date.now();
function newest() { if (Date.now() - askedAt < (Date.now() - born < 3600000 ? 18000 : 300000)) return; askedAt = Date.now(); fetch('./?b=' + askedAt, { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => { const m = /name="isa-build" content="(\d+)"/.exec(t), n = m ? +m[1] : 0, have = +(/[?&]u=(\d+)/.exec(location.search) || [])[1] || 0; if (n > BUILD && n > have) location.replace(location.pathname + '?u=' + n + location.hash); }).catch(() => {}); }
newest(); document.addEventListener('visibilitychange', () => { if (!document.hidden) newest(); }); setInterval(() => { if (!document.hidden && $('set').hidden && !document.querySelector('#bellB.busy') && !document.querySelector('input:focus')) newest(); }, 20000);   // an open start page follows our updates by itself
start();
}
