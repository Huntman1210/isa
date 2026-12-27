// hub.js  the game room. The link says who we are (#t=secret&a=name&b=name); this page sets that up once and then shows our games
{
const $ = id => document.getElementById(id), mem = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const READY = { buo: true, tahanan: false, akin: false, cards: true }, LABEL = { buo: 'Buo!', tahanan: 'Tahanan', akin: 'Akin!', cards: 'Isa!' };   // a game's tile opens once the game is online
let secret = '', names = ['', ''], me = 0;

function room() {
  const you = names[1 - me]; $('make').hidden = $('who').hidden = true; $('room').hidden = false; $('us').textContent = names[0] + ' & ' + names[1]; $('swapB').textContent = `This is ${you}'s phone`; $('whereT').textContent = `Looking for ${you}`;
  for (const a of document.querySelectorAll('.tile')) { const g = a.dataset.g; if (READY[g]) a.href = g + '.html' + location.hash; else { a.removeAttribute('href'); a.classList.add('soon'); a.setAttribute('aria-disabled', 'true'); } }
  for (const a of document.querySelectorAll('.tile.soon')) $('tiles').append(a);   /* the games we can play come first */
  const L = lobby(secret, me, at => {   // where the other phone is right now
    const g = ['buo', 'tahanan', 'akin', 'cards'].find(k => at[k]); $('where').classList.toggle('on', !!g || !!at.hub); $('whereT').textContent = g ? `${you} is playing ${LABEL[g]}` : at.hub ? `${you} is here in the game room` : `${you} is away`;
    for (const a of document.querySelectorAll('.tile')) { const e = a.querySelector('em'); e.hidden = !at[a.dataset.g]; e.textContent = `${you} is here`; }
  }, { cards: '', buo: 'buo', akin: 'akin', tahanan: 'tahanan' }, bell.note);
  ring(you, L);
  window.hubTest = { me, names, READY };
}
// the bell: a pop-up when the other one comes to the games
function ring(you, L) {
  bell.start(); const b = $('bellB'), t = $('bellT'), say = s => { t.textContent = s; t.hidden = !s; };
  const show = () => { const s = bell.state(); b.hidden = s === 'none' || s === 'blocked' || (s === 'cannot' && (!APPLE || INSTALLED)); $('bellS').textContent = s === 'on' ? 'Pop-ups are on' : `Tell me when ${you} is online`; b.classList.toggle('on', s === 'on'); if (s === 'blocked') say(APPLE ? 'Pop-ups are off for this app. To get them: Settings, Notifications, Laro Natin, Allow.' : 'Pop-ups are off for this app. To get them: hold its icon, tap the (i), Notifications, Allow.'); };
  bell.changed = () => { show(); L.then(l => l.leave()); }; show();
  b.onclick = async () => {
    const s = bell.state(); if (s === 'cannot') return say('Open Laro Natin from your Home Screen, then tap this again. The iPhone allows pop-ups only there.');
    if (s === 'on') { if (!b.dataset.sure) { b.dataset.sure = 1; $('bellS').textContent = 'Turn pop-ups off?'; setTimeout(() => { delete b.dataset.sure; show(); }, 3500); return; } delete b.dataset.sure; await bell.turnOff(); say(''); return bell.changed(); }
    b.disabled = true; say('One moment. The first time can take half a minute.'); try { const n = await bell.turnOn(); say(n !== 'on' ? '' : bell.theirs() ? `Done. You both get one when the other comes online.` : `Done. Now ${you} taps the same button, so you both get one.`); } catch (e) { say('That did not work. Please try again in a minute.'); } b.disabled = false; bell.changed();
  };
}
function sit(seat) { me = seat; mem.set('isa.seat.' + secret, String(seat)); room(); }
function start() {
  if (location.hash.length < 4 && mem.get('isa.link')) history.replaceState(null, '', '#' + mem.get('isa.link'));
  const q = new URLSearchParams(location.hash.slice(1)); secret = q.get('t') || ''; names = [q.get('a') || 'Player one', q.get('b') || 'Player two'].map(s => s.slice(0, 14));
  if (secret.length < 12) { $('make').hidden = false; return; }
  mem.set('isa.link', location.hash.slice(1)); const s = mem.get('isa.seat.' + secret); if (s === '0' || s === '1') return sit(+s);
  $('p0').textContent = names[0]; $('p1').textContent = names[1]; $('p0').onclick = () => sit(0); $('p1').onclick = () => sit(1); $('who').hidden = false;
}
$('makeform').onsubmit = e => { e.preventDefault(); const a = $('n0').value.trim(), b = $('n1').value.trim(); if (!a || !b) return; secret = [...crypto.getRandomValues(new Uint8Array(20))].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join(''); names = [a, b]; const h = new URLSearchParams({ t: secret, a, b }).toString(); history.replaceState(null, '', '#' + h); mem.set('isa.link', h); sit(0); };
$('haveB').onclick = () => { $('haveB').hidden = true; $('makeform').hidden = true; $('haveform').hidden = false; $('have').focus(); };
$('haveform').onsubmit = e => { e.preventDefault(); const h = $('have').value.split('#')[1]; if (h && new URLSearchParams(h).get('t')) { location.hash = h; } else $('have').value = ''; };
addEventListener('hashchange', () => location.reload());
$('linkB').onclick = async () => { const t = $('tip'); t.hidden = false; try { await navigator.clipboard.writeText(location.href); t.textContent = 'Copied. Send it only to each other: whoever has this link can sit at your tables.'; } catch (e) { t.textContent = 'Copy it from the address bar.'; } };
// on the Home Screen: Android installs it as an app (manifest), the iPhone keeps the page's own address, link included, so it gets no manifest
const APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), INSTALLED = matchMedia('(display-mode: standalone)').matches || navigator.standalone; let ask;
if (!APPLE) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'app.webmanifest'; document.head.append(l); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
$('homeB').hidden = !!INSTALLED;
$('homeB').onclick = () => { if (ask) { ask.prompt(); ask = null; return; } const t = $('tip'); t.hidden = false; t.textContent = APPLE ? 'In Safari, tap Share (the square with the arrow), then "Add to Home Screen", then Add.' : /SamsungBrowser/.test(navigator.userAgent) ? 'Tap the three lines at the bottom, then "Add to" or "Add page to", then "Home screen".' : 'In Chrome, tap the three dots at the top, then "Add to Home screen".'; };
$('swapB').onclick = () => { mem.set('isa.seat.' + secret, String(1 - me)); location.reload(); };
// the newest page: ask the site itself which build is online, and load it if this page is older (at most once per build)
const BUILD = +(document.querySelector('meta[name="isa-build"]') || {}).content || 0; let askedAt = 0;
function newest() { if (Date.now() - askedAt < 300000) return; askedAt = Date.now(); fetch('./?b=' + askedAt, { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => { const m = /name="isa-build" content="(\d+)"/.exec(t), n = m ? +m[1] : 0, have = +(/[?&]u=(\d+)/.exec(location.search) || [])[1] || 0; if (n > BUILD && n > have) location.replace(location.pathname + '?u=' + n + location.hash); }).catch(() => {}); }
newest(); document.addEventListener('visibilitychange', () => { if (!document.hidden) newest(); });
start();
}
