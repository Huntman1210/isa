// app.js  what you see and what a tap does
{
const $ = id => document.getElementById(id), NAME = { r: 'Red', y: 'Yellow', g: 'Green', b: 'Blue' }, HEX = { r: '#c4161f', y: '#d58a04', g: '#0c8a4b', b: '#1268c4' }, HEARTS = ['❤️', '😘', '😂', '👏', '😭', '😡', '😱', '😏'];
const mem = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const SKIP = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.500"/><path d="M6 18 18 6"/></svg>', TURN = '<svg viewBox="0 0 24 24"><path d="M4 9h13l-4-4M20 15H7l4 4"/></svg>', WILD = '';
let T, me = 0, names = ['', ''], secret = '', first = true, pre = false, asking = -1, catchAt = 0, iSaid = '', peerHere = false, lineUp = false, lineAt = Date.now(), hint = '', hintT, els = new Map(), G = {}, sure = 0;

// ---- cards
const face = k => { const c = CARDS[k], s = c.v === 'skip' ? SKIP : c.v === 'rev' ? TURN : c.v === 'wild' ? WILD : c.v; const i = c.v === 'wild' ? '<u></u>' : s; return `<i>${i}</i><i class="end">${i}</i>` + (c.v === 'wild' ? '' : `<b class="${c.v[0] === '+' ? 'two' : ''}">${s}</b>`); };
const said = k => { const c = CARDS[k], v = { skip: 'Skip', rev: 'Turn around', wild: 'Wild', '+4': 'Wild +4' }[c.v] || c.v; return c.c === 'w' ? v : NAME[c.c] + ' ' + v; };
const ORDER = 'rygbw', RANK = ['skip', 'rev', '+2', 'wild', '+4'], rank = k => ORDER.indexOf(CARDS[k].c) * 100 + (/\d/.test(CARDS[k].v[0]) ? +CARDS[k].v : 20 + RANK.indexOf(CARDS[k].v));
function el(key, k) {
  let e = els.get(key); if (e) return e;
  e = document.createElement('div'); e.className = 'card back'; e.innerHTML = '<div class="in"><div class="f"></div><div class="k"></div></div>'; e.dataset.key = key; if (k >= 0) e.dataset.k = k;
  $('cards').append(e); els.set(key, e); e.fresh = true; return e;
}
const put = (e, x, y, s, r, z) => { e.style.transform = `translate3d(${x}px,${y}px,0) rotate(${r}deg) scale(${s})`; e.style.zIndex = z; };
function show(e, k, up) { if (up && !e.up) { const f = e.querySelector('.f'); f.className = 'f ' + CARDS[k].c; f.innerHTML = face(k); e.up = true; e.setAttribute('role', 'button'); e.setAttribute('aria-label', said(k)); } e.classList.toggle('back', !up); }
function size() {
  const W = innerWidth, H = innerHeight, cs = getComputedStyle(document.documentElement), st = parseFloat(cs.getPropertyValue('--stp')) || 0, sb = parseFloat(cs.getPropertyValue('--sbp')) || 0, w = Math.min(W * .32, H * .165, 170);
  G = { W, H, st, sb, w, h: w * 1.5, mid0: st + 66 + w * .62 + Math.max(0, (H - st - sb - 66 - w * .62 - 84) * .30), deckX: W / 2 - w * .64, pileX: W / 2 + w * .64 }; $('cards').style.setProperty('--w', w + 'px');
}
function draw_(S, before) {
  const you = other(me), mine = S && S.turn === me && S.win < 0, want = [], { W, H, w, h } = G, deckHot = !S || (mine && S.drew < 0 && (S.pend || !S.hands[me].some(k => can(S, me, k))));
  $('table').classList.toggle('mine', !!mine);
  const n = S ? S.hands[me].length : 7; let s = .80, room = Math.max(1, Math.floor((W - 26 - w * s) / 34) + 1); if (n > room * 2) { s = .66; room = Math.max(1, Math.floor((W - 26 - w * s) / 31) + 1); }
  const rows = Math.max(1, Math.ceil(n / room)), per = Math.ceil(n / rows), cw = w * s, ch = h * s, y0 = H - G.sb - 84 - ch / 2; G.handTop = y0 - (rows - 1) * ch * .5 - ch / 2;
  const free = G.handTop - (G.st + 66 + h * .40 + 6) - 94, ds = Math.max(.5, Math.min(1, free / h)), midY = Math.min(G.mid0, G.handTop - 94 - h * ds / 2); G.midY = midY;   // deck and pile make room for a big hand
  for (let i = 0; i < 3; i++) { const e = el('d' + i, -1); put(e, G.deckX - i * 2.5, midY - i * 3, ds, 0, 10 + i); e.classList.toggle('pulse', i === 2 && !!deckHot); e.classList.add('tap'); want.push('d' + i); e.setAttribute('role', 'button'); e.setAttribute('aria-label', S ? 'Draw a card' : 'Deal the cards'); }
  const deal = S && before !== undefined && (!before || before.g !== S.g); let step = 0;
  const go = (k, x, y, s, r, z, up) => { const e = el('c' + k, k); want.push('c' + k); if (e.fresh) { e.fresh = false; if (before !== undefined) { e.style.transition = 'none'; put(e, G.deckX - 5, midY - 6, ds, 0, 60); e.offsetWidth; e.style.transition = ''; } } e.style.transitionDelay = deal ? (step++ * 40) + 'ms' : ''; show(e, k, up); put(e, x, y, s, r, z); return e; };
  if (S) {
    if (deal) for (const [q, e] of els) if (q[0] === 'c') { e.remove(); els.delete(q); }
    const P = S.pile.slice(-5); P.forEach((k, i) => { const e = go(k, G.pileX + ((k * 37) % 9 - 4), midY + ((k * 53) % 9 - 4), ds, (k * 71) % 23 - 11, 20 + i, true); e.classList.remove('no', 'tap'); });
    const O = S.hands[you], os = .40, ow = w * os, ost = Math.min(ow * .62, (W * .84 - ow) / Math.max(1, O.length - 1)); O.forEach((k, i) => { const d = i - (O.length - 1) / 2, e = go(k, W / 2 + d * ost, G.st + 66 + h * os / 2 - d * d * .35, os, -d * Math.min(3, 26 / O.length), 5 + i * .001 + i, false); e.classList.remove('tap', 'no'); });
    const M = [...S.hands[me]].sort((a, b) => rank(a) - rank(b));
    M.forEach((k, i) => { const r = Math.floor(i / per), m = Math.min(per, n - r * per), j = i % per, d = j - (m - 1) / 2, st = Math.min(cw * .84, (W - 26 - cw) / Math.max(1, m - 1)), dx = d * st, ok = mine && can(S, me, k), e = go(k, W / 2 + dx, y0 - (rows - 1 - r) * ch * .5 + (dx / W) * (dx / W) * 60 - (ok ? ch * .10 : 0), s, d * Math.min(3, 20 / m), 100 + r * 30 + j, true); e.classList.toggle('no', !!mine && !ok); e.classList.add('tap'); });
  }
  for (const [q, e] of els) if (!want.includes(q)) { e.remove(); els.delete(q); }
  const tag = $('colorTag'), low = midY + h * ds / 2; tag.hidden = !S; if (S) { tag.textContent = NAME[S.color]; tag.style.background = HEX[S.color]; tag.style.left = G.pileX + 'px'; tag.style.top = low + 12 + 'px'; }
  const c = $('count'); c.hidden = !S; if (S) { c.textContent = S.deck.length + ' left'; c.style.left = G.deckX + 'px'; c.style.top = low + 16 + 'px'; }
  $('msg').style.top = Math.min((low + 44 + G.handTop) / 2, G.handTop - 34) + 'px'; words(S);
}
const list = n => n === 1 ? '1 card' : n + ' cards';
function words(S) {
  const m = $('msg'), you = names[other(me)]; let t;
  if (hint) t = hint;
  else if (!S) t = 'Tap the deck to deal';
  else if (S.win >= 0) t = '';
  else if (S.turn !== me) t = `${you}'s turn` + (S.pend ? `, ${S.pend} to take` : S.drew >= 0 ? ', drew a card' : '');
  else if (canDare(S, me)) t = 'Take 4, or challenge';
  else if (S.pend) t = `Take ${S.pend}` + (S.hands[me].some(k => can(S, me, k)) ? ', or answer it' : '');
  else if (S.drew >= 0) t = 'You can play it, or keep it';
  else t = S.hands[me].some(k => can(S, me, k)) ? 'Your turn' : 'No match. Tap the deck';
  m.textContent = t; m.classList.toggle('me', !S || (S.win < 0 && S.turn === me && !hint));
  $('score').textContent = S ? S.score[me] + ' : ' + S.score[other(me)] : ''; $('passB').hidden = !(S && S.win < 0 && S.turn === me && S.drew >= 0); $('dareB').hidden = !(S && canDare(S, me)); isa(S);
}
function isa(S) {
  const b = $('isaB'), you = other(me); let mode = '';
  if (S && S.win < 0) {
    if (S.risk === me && iSaid !== S.g + '.' + S.v) mode = 'say';
    else if (S.risk === you && Date.now() > catchAt) mode = 'catch';
    else if (S.turn === me && !pre && S.hands[me].length === 2 && S.hands[me].some(k => can(S, me, k))) mode = 'say';
  }
  b.hidden = !mode; b.classList.toggle('catch', mode === 'catch'); b.textContent = mode === 'catch' ? 'Caught!' : 'Isa!'; b.dataset.mode = mode;
}
function tell(t, ms = 1900) { hint = t; clearTimeout(hintT); hintT = setTimeout(() => { hint = ''; if (T) words(T.S); }, ms); words(T.S); }
function shout(t, side, color) { const e = document.createElement('div'); e.className = 'shout'; e.textContent = t; e.style.left = '50%'; e.style.top = (side === me ? G.handTop - 10 : side < 0 ? G.midY : G.st + 66 + G.h * .4) + 'px'; if (color) e.style.color = color; $('table').append(e); setTimeout(() => e.remove(), 1750); }
function shake(k) { const e = els.get('c' + k); if (!e) return; e.classList.remove('shake'); e.offsetWidth; e.classList.add('shake'); setTimeout(() => e.classList.remove('shake'), 350); }

// ---- taps
function tapCard(k) {
  const S = T.S; if (!S || S.win >= 0 || !S.hands[me].includes(k)) return;
  if (S.turn !== me) { shake(k); return tell(`Wait for ${names[other(me)]}`); }
  if (!can(S, me, k)) { shake(k); const t = CARDS[topCard(S)]; return tell(S.pend ? `Take ${S.pend} from the deck` : S.drew >= 0 ? 'Only the card you just drew' : `Needs ${NAME[S.color].toLowerCase()}` + (/\d/.test(t.v[0]) ? ` or a ${t.v}` : '')); }
  if (CARDS[k].c === 'w' && S.hands[me].length > 1) { asking = k; $('pick').hidden = false; return; }
  go(k, CARDS[k].c === 'w' ? S.color : undefined);
}
function go(k, color) { const N = play(T.S, me, k, color, pre); pre = false; if (N) T.put(N); }
function tapDeck() {
  const S = T.S; if (!S) return T.put(deal(null, Math.random() < .5 ? 0 : 1, mem.get('isa.stack') === '1'));
  if (S.win >= 0) return; if (S.turn !== me) return tell(`Wait for ${names[other(me)]}`); if (S.drew >= 0) return tell('You already drew one'); T.put(draw(S, me));
}
$('cards').addEventListener('click', e => { const c = e.target.closest('.card'); if (!c || !T) return; wake(); c.dataset.key[0] === 'd' ? tapDeck() : tapCard(+c.dataset.k); });
$('passB').onclick = () => { const N = pass(T.S, me); if (N) T.put(N); };
$('dareB').onclick = () => { const N = dare(T.S, me); if (N) T.put(N); };
$('isaB').onclick = () => {
  const S = T.S, m = $('isaB').dataset.mode, you = other(me);
  if (m === 'say') { if (S.risk === me) { iSaid = S.g + '.' + S.v; shout('Isa!', me); if (S.turn === me) T.put(sayIsa(S, me)); else T.say({ t: 'isa', g: S.g }); } else { pre = true; tell('Good. Now play your card'); } }
  if (m === 'catch') { catchAt = Date.now() + 4000; if (S.turn === me) { const N = caught(S, you); if (N) T.put(N); } else T.say({ t: 'catch', g: S.g }); }
  isa(T.S);
};
$('pick').onclick = e => { if (e.target === $('pick') || e.target === $('pickNo')) { $('pick').hidden = true; asking = -1; } };
$('swatches').append(...COLORS.map(c => { const b = document.createElement('button'); b.textContent = NAME[c]; b.style.background = HEX[c]; b.onclick = () => { $('pick').hidden = true; if (asking >= 0) go(asking, c); asking = -1; }; return b; }));
$('love').append(...HEARTS.map(h => { const b = document.createElement('button'); b.textContent = h; b.onclick = () => { $('love').hidden = true; T.say({ t: 're', e: h }); fly(h, true); }; return b; }));
$('loveB').onclick = () => { $('love').hidden = !$('love').hidden; wake(); };
function fly(h, mine) { const e = document.createElement('div'); e.className = 'fly'; e.textContent = h; e.style.left = mine ? '18%' : '50%'; e.style.top = (mine ? G.H * .72 : G.st + 150) + 'px'; $('table').append(e); setTimeout(() => e.remove(), 2600); }
$('againB').onclick = () => { $('end').hidden = true; const S = T.S; T.put(deal(S, S.win >= 0 ? other(S.win) : 0, S.stack)); };
$('menuB').onclick = () => { menu(); $('menu').hidden = false; }; $('menuX').onclick = () => { $('menu').hidden = true; }; $('menu').onclick = e => { if (e.target === $('menu')) $('menu').hidden = true; };
function menu() { const S = T.S; $('stackB').setAttribute('aria-pressed', S ? S.stack : mem.get('isa.stack') === '1'); $('soundB').setAttribute('aria-pressed', mem.get('isa.sound') !== '0'); $('swapT').textContent = `This is ${names[other(me)]}'s phone`; $('linkS').textContent = ''; $('newS').textContent = ''; sure = 0; }
const setStack = on => { const N = copy(T.S); N.v++; N.stack = on; N.ev = { k: 'rule', p: me }; T.put(N); };
$('stackB').onclick = () => { const S = T.S, on = !(S ? S.stack : mem.get('isa.stack') === '1'); mem.set('isa.stack', on ? '1' : '0'); if (S) { if (S.turn === me) setStack(on); else T.say({ t: 'stack', on }); } $('stackB').setAttribute('aria-pressed', on); };
$('soundB').onclick = () => { mem.set('isa.sound', mem.get('isa.sound') === '0' ? '1' : '0'); menu(); noise('place'); };
$('linkB').onclick = async () => { try { await navigator.clipboard.writeText(location.href); $('linkS').textContent = 'Copied'; } catch (e) { $('linkS').textContent = 'Copy it from the address bar'; } };
// on the Home Screen: Android installs it as an app (manifest), the iPhone keeps the page's own address, table included, so it gets no manifest
const APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), INSTALLED = matchMedia('(display-mode: standalone)').matches || navigator.standalone; let ask;
if (!APPLE) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'app.webmanifest'; document.head.append(l); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
$('homeB').hidden = !!INSTALLED;
$('homeB').onclick = async () => { if (ask) { ask.prompt(); ask = null; return; } const t = $('homeS'); t.hidden = !t.hidden; t.textContent = APPLE ? 'In Safari, tap Share (the square with the arrow), then "Add to Home Screen", then Add.' : /SamsungBrowser/.test(navigator.userAgent) ? 'Tap the three lines at the bottom, then "Add to" or "Add page to", then "Home screen".' : 'In Chrome, tap the three dots at the top, then "Add to Home screen".'; };
$('newB').onclick = () => { if (!T.S) return; if (!sure) { sure = 1; $('newS').textContent = 'Tap again to start over'; return; } $('menu').hidden = true; T.put(deal(T.S, T.S.g % 2, T.S.stack)); };
$('swapB').onclick = () => { mem.set('isa.seat.' + secret, String(other(me))); location.reload(); };

// ---- what comes from the table
function onState(S, B) {
  const you = other(me), ev = S.ev || {}, newer = B === undefined ? false : true; if (S.risk === you && (!B || B.risk !== you)) { catchAt = Date.now() + 1800; setTimeout(() => isa(T.S), 1850); }
  if (B && B.n !== S.n) { hint = ''; pre = pre && S.turn === me && S.hands[me].length === 2; } $('pick').hidden = true; asking = -1; draw_(S, first ? undefined : B);
  if (newer && !first && ev.k) {
    if (ev.k === 'play') { const v = CARDS[ev.c].v; noise('place'); if (v === 'skip') shout('Skip!', -1); if (v === 'rev') shout('Turn around!', -1); if (v[0] === '+') shout(v, -1); if (S.said[ev.p] && S.hands[ev.p].length === 1) setTimeout(() => shout('Isa!', ev.p), 420); if (ev.p !== me && CARDS[ev.c].c === 'w') tell(`${names[you]} picked ${NAME[S.color].toLowerCase()}`, 2200); }
    if (ev.k === 'draw' || ev.k === 'take') { noise('slide'); if (ev.p !== me) tell(`${names[you]} ` + (ev.n ? (ev.k === 'take' ? `took ${list(ev.n)}` : 'drew a card') : 'could not draw'), 1600); else if (S.turn !== me && ev.k === 'draw') tell('No luck. It stays in your hand', 1600); }
    if (ev.k === 'play' && ev.took) setTimeout(() => { noise('slide'); tell(ev.p === me ? `${names[you]} takes ${ev.took}. You go again` : `You take ${ev.took}. ${names[you]} goes again`, 2200); }, 350);
    if (ev.k === 'dare') { noise('slide'); shout(ev.right ? 'Busted!' : 'It was fair!', -1, ev.right ? '#ff7b88' : ''); const q = other(ev.p); tell(ev.right ? (q === me ? 'You bluffed: you draw 4' : `${names[you]} bluffed and draws 4. Your turn`) : (ev.p === me ? 'No bluff: you draw 6' : `No bluff: ${names[you]} draws 6. You go again`), 3200); }
    if (ev.k === 'pass' && ev.p !== me) tell(`${names[you]} kept the card`, 1500);
    if (ev.k === 'isa' && ev.p !== me) shout('Isa!', you);
    if (ev.k === 'catch') { noise('slide'); shout('Caught!', ev.p, '#ff7b88'); tell((ev.p === me ? 'You forgot to say Isa: +2 for you' : `${names[you]} forgot to say Isa: +2`), 2600); }
    if (ev.k === 'deal') noise('shuffle');
  }
  if (S.win >= 0) { const w = S.win === me, wait = first ? 0 : 1100; clearTimeout(G.endT); endT = setTimeout(() => { if (T.S.win < 0) return; const Z = T.S, big = Z.champ >= 0; $('endT').textContent = big ? (w ? 'You won the match!' : `${names[you]} won the match!`) : w ? 'You win!' : `${names[you]} wins!`; $('endS').textContent = `+${Z.gain} points. ${names[0]} ${Z.score[0]}, ${names[1]} ${Z.score[1]}. ` + (big ? `Matches won: ${Z.won[0]} to ${Z.won[1]}.` : `First to ${GOAL}.`); $('againB').textContent = big ? 'New match' : 'Deal again'; $('end').hidden = false; if (w) stars(); }, wait); } else $('end').hidden = true;
  first = false;
}
let endT;
function onEvent(m) {
  const S = T.S, you = other(me);
  if (m.t === 're' && HEARTS.includes(m.e)) fly(m.e, false);
  if (!S || S.turn !== me) return;
  if (m.t === 'isa' && S.risk === you) T.put(sayIsa(S, you));
  if (m.t === 'catch' && S.risk === me && iSaid !== S.g + '.' + S.v) T.put(caught(S, me));
  if (m.t === 'stack') setStack(!!m.on);
}
setInterval(() => { if (!T) return; const S = T.S; if (S && S.risk === me && S.turn !== me && iSaid === S.g + '.' + S.v) T.say({ t: 'isa', g: S.g }); status(); }, 1500);
function status() { const s = $('themS'); s.classList.toggle('on', peerHere && lineUp); s.textContent = lineUp || Date.now() - lineAt < 3000 ? (peerHere ? 'here' : 'away') : 'no connection, trying again'; }

// ---- small things: stars, sound, awake screen
function stars() {
  const c = $('fx'), g = c.getContext('2d'), d = Math.min(2, devicePixelRatio || 1); c.width = innerWidth * d; c.height = innerHeight * d; const P = Array.from({ length: 110 }, (_, i) => ({ x: Math.random() * c.width, y: -Math.random() * c.height * .7, v: (2 + Math.random() * 3) * d, r: (5 + Math.random() * 8) * d, a: Math.random() * 6, s: (Math.random() - .5) * .14, c: ['#f2b63c', '#e8475c', '#35b563', '#3d95ee'][i % 4] })); const end = performance.now() + 5200;
  (function f(t) { g.clearRect(0, 0, c.width, c.height); if (t > end) return; for (const p of P) { p.y += p.v; p.a += p.s; p.x += Math.sin(p.a) * d; g.fillStyle = p.c; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? p.r * .45 : p.r, a = p.a + i * Math.PI / 5; g.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); } g.fill(); } requestAnimationFrame(f); })(performance.now());
}
let ac, bufs = {}, lock;
async function wake() {
  try { if (!lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; } } catch (e) {}
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); for (const n of ['place', 'slide', 'shuffle']) fetch('snd/' + n + '.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { bufs[n] = b; }).catch(() => {}); } catch (e) {}
}
function noise(n) { if (!ac || !bufs[n] || mem.get('isa.sound') === '0' || document.hidden) return; const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = bufs[n]; s.playbackRate.value = .94 + Math.random() * .12; v.gain.value = n === 'shuffle' ? .5 : .7; s.connect(v).connect(ac.destination); s.start(); }

// ---- start
async function sit(seat) {
  me = seat; mem.set('isa.seat.' + secret, String(seat)); $('who').hidden = $('make').hidden = true; $('table').hidden = false; $('themN').textContent = names[other(me)]; size();
  T = await table(secret, me, { state: onState, event: onEvent, peer: h => { peerHere = h; status(); }, line: u => { if (u !== lineUp) { lineUp = u; lineAt = Date.now(); } status(); } });
  if (T.S) onState(T.S); else { draw_(null); first = false; } status(); window.isaTest = { T, play, draw, pass, can, dare, canDare, sayIsa, CARDS, COLORS, me };
}
function start() {
  const css = document.createElement('style'); css.textContent = ':root{--stp:0px;--sbp:0px}'; document.head.append(css); const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)'; document.body.append(probe); const safe = () => { const c = getComputedStyle(probe); css.textContent = `:root{--stp:${c.paddingTop};--sbp:${c.paddingBottom}}`; }; safe();
  addEventListener('resize', () => { safe(); if (T) { size(); draw_(T.S); } });
  if (location.hash.length < 4 && mem.get('isa.link')) history.replaceState(null, '', '#' + mem.get('isa.link'));
  const q = new URLSearchParams(location.hash.slice(1)); secret = q.get('t') || ''; names = [q.get('a') || 'Player one', q.get('b') || 'Player two'].map(s => s.slice(0, 14));
  if (secret.length < 12) { $('make').hidden = false; return; }
  mem.set('isa.link', location.hash.slice(1)); const s = mem.get('isa.seat.' + secret); if (s === '0' || s === '1') return sit(+s);
  $('p0').textContent = names[0]; $('p1').textContent = names[1]; $('p0').onclick = () => { wake(); sit(0); }; $('p1').onclick = () => { wake(); sit(1); }; $('who').hidden = false;
}
$('makeform').onsubmit = e => { e.preventDefault(); const a = $('n0').value.trim(), b = $('n1').value.trim(); if (!a || !b) return; secret = [...crypto.getRandomValues(new Uint8Array(20))].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join(''); names = [a, b]; const h = new URLSearchParams({ t: secret, a, b }).toString(); history.replaceState(null, '', '#' + h); mem.set('isa.link', h); wake(); sit(0); };
$('haveB').onclick = () => { $('haveB').hidden = true; $('makeform').hidden = true; $('haveform').hidden = false; $('have').focus(); };
$('haveform').onsubmit = e => { e.preventDefault(); const h = $('have').value.split('#')[1]; if (h && new URLSearchParams(h).get('t')) { location.hash = h; } else $('have').value = ''; };
addEventListener('hashchange', () => location.reload());
start();
}
