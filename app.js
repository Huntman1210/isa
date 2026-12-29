// app.js  what you see and what a tap does
{
const $ = id => document.getElementById(id), NAME = { r: 'Red', y: 'Yellow', g: 'Green', b: 'Blue' }, HEX = { r: '#cf1c27', y: '#f0ac14', g: '#0c8a4b', b: '#1568d8' }, GLOW = { r: '#ff2f3c', y: '#ffb514', g: '#16c56c', b: '#2a86ff' };
const mem = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const SKIP = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.500"/><path d="M6 18 18 6"/></svg>', TURN = '<svg viewBox="0 0 24 24"><path d="M4 9h13l-4-4M20 15H7l4 4"/></svg>', EVERY = '<svg viewBox="0 0 33 24"><circle cx="12" cy="12" r="8.500"/><path d="M6 18 18 6M20.800 4.200a8.500 8.500 0 1 1-2.600 14.900M20.500 18 28 6.700"/></svg>', ALL = '<svg viewBox="0 0 24 24"><rect x="2.800" y="8.800" width="9.800" height="12.600" rx="1.900"/><path d="M7.600 5.600h7a2 2 0 0 1 2 2v9.800M12.300 2.400h7a2 2 0 0 1 2 2v9.800"/></svg>', WHEEL = '<u></u>', AIM = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.700"/><path d="M12 .9v1.700M12 21.400v1.700M.9 12h1.700M21.400 12h1.700"/></svg>', TRADE = '<svg viewBox="0 0 24 24"><rect x="2.600" y="9" width="7.600" height="11.600" rx="1.700"/><rect x="13.800" y="3.400" width="7.600" height="11.600" rx="1.700"/><path d="M5.200 6.300C5.600 4 7.400 2.900 10.500 3M8.900 1l2.100 2-2 2.100M18.800 17.700c-.4 2.300-2.200 3.400-5.300 3.300M15.100 23l-2.100-2 2-2.100"/></svg>', SIGN = { skip: SKIP, rev: TURN, every: EVERY, all: ALL, wild: WHEEL, roul: WHEEL, r4: TURN + '<span>+4</span>', skip2: EVERY, t2: '+2', swap: TRADE };
const GAMES = ['Classic', 'Walang Awa', 'Puro Wild', 'Superpowers'], FLAT = { canPlay: can, some, play, draw, pass, dare, color: choose }, by = S => S && S.pw ? PW : FLAT,   /* the moves of a table: Superpowers has its own (pw_rules.js) */ skin = k => { const c = CARDS[k]; return c.c + (c.awa ? ' n' : c.c === 'a' ? ' p' + (c.v === 'wild' ? k % 4 : 1 + 'skip skip2 t2 swap'.split(' ').includes(c.v)) : ''); };   // the paint of a card: a plain wild of Puro Wild has one of four, the signs lie in the two with the widest window
const BOT = !!window.CPU && CPU.on;   // cpu.js: the other player is the computer, on a table of this phone alone
let T, me = 0, names = ['', ''], secret = '', first = true, asking = -1, catchAt = 0, iSaid = '', iCaught = '', peerHere = false, lineUp = false, lineAt = Date.now(), hint = '', hintT, els = new Map(), G = {}, sure = 0, sureDraw = 0, wish = null, reveal = null, revealT, peerOld = false, stale = false;

// ---- cards
const face = k => { const c = CARDS[k], i = SIGN[c.v] || c.v, big = c.v === 'wild' ? (c.c === 'a' ? '<b class="roul"><u></u></b>' : '') : c.v === 't2' ? `<b class="two aim">${AIM}<span>+2</span></b>` : c.v === 'r4' ? `<b class="two r4">${TURN}<span>+4</span></b>` : `<b class="${c.v === '+10' ? 'ten' : c.v[0] === '+' ? 'two' : c.v}">${i}</b>`; const m = c.v === '+10' ? 'ten' : c.v === 't2' ? 'aim' : c.v[0] === '+' ? 'two' : c.v, s = c.v === 't2' ? AIM + '<span>+2</span>' : i; return `<i class="${m}">${s}</i><i class="end ${m}">${s}</i>${big}` + (c.awa && (c.v === '7' || c.v === '0') ? `<em>${c.v === '7' ? 'swap' : 'pass on'}</em>` : c.v === 't2' ? '<em>no skip</em>' : c.v === 'swap' ? '<em>trade</em>' : ''); };
const LONG = { skip: 'Skip', rev: 'Turn around', wild: 'Wild', every: 'Skip everyone', all: 'Discard all', r4: 'Wild turn around +4', '+6': 'Wild +6', '+10': 'Wild +10', roul: 'Color roulette', skip2: 'Skip two', t2: '+2, no skip', swap: 'Trade hands' };
const said = k => { const c = CARDS[k], v = LONG[c.v] || (c.c === 'w' ? 'Wild ' : '') + c.v; return c.c === 'a' ? (c.v === 'wild' ? v : 'Wild, ' + v.toLowerCase()) : c.c === 'w' ? v : NAME[c.c] + ' ' + v; };
const ORDER = 'rygbw', RANK = ['skip', 'rev', 'every', 'all', '+2', '+4', 'wild', 'r4', '+6', '+10', 'roul'], rank = k => ORDER.indexOf(CARDS[k].c) * 100 + (/\d/.test(CARDS[k].v[0]) ? +CARDS[k].v : 20 + RANK.indexOf(CARDS[k].v));
function el(key, k) {
  let e = els.get(key); if (e) return e;
  e = document.createElement('div'); e.className = 'card back'; e.innerHTML = '<div class="in"><div class="f"></div><div class="k"></div></div>'; e.dataset.key = key; if (k >= 0) e.dataset.k = k;
  $('cards').append(e); els.set(key, e); e.fresh = true; return e;
}
let PU = null;   // pw_ui.js: what only Superpowers shows
const put = (e, x, y, s, r, z) => { e.at = [x, y, s, r]; e.style.transform = `translate3d(${x}px,${y}px,0) rotate(${r}deg) scale(${s})`; e.style.zIndex = z; if (D3 && e.dataset.k) D3.put(+e.dataset.k, x, y, s, r, z, !e.classList.contains('back'), e.zone, e.late); };
let D3 = null;   // table3d.js: the same cards as real 3D cards, drawn over the flat ones; without it the flat ones stay
function show(e, k, up) { if (up && !e.up) { const f = e.querySelector('.f'); f.className = 'f ' + skin(k); f.innerHTML = face(k); e.up = true; e.setAttribute('role', 'button'); e.setAttribute('aria-label', said(k)); } e.classList.toggle('back', !up); }
function size() {
  const W = innerWidth, H = innerHeight, cs = getComputedStyle(document.documentElement), st = parseFloat(cs.getPropertyValue('--stp')) || 0, sb = parseFloat(cs.getPropertyValue('--sbp')) || 0, w = Math.min(W * .32, H * .165, 170);
  G = { W, H, st, sb, w, h: w * 1.5, mid0: st + 66 + w * .62 + Math.max(0, (H - st - sb - 66 - w * .62 - 84) * .30), deckX: W / 2 - w * .64, pileX: W / 2 + w * .64 }; $('table').style.setProperty('--w', w + 'px'); $('cards').style.setProperty('--w', w + 'px'); if (D3) D3.size(W, H, w);
}
let dealT, hot0 = false;   // was it already my turn: the cards that fit flash once when my turn begins
function draw_(S, before) {
  const you = other(me), mine = S && S.turn === me && S.win < 0, want = [], { W, H, w, h } = G, deckHot = !S || (mine && S.ask < 0 && S.drew < 0 && (S.pend || !by(S).some(S, me)));
  $('table').classList.toggle('mine', !!mine); $('table').classList.toggle('awa', !!S && S.awa); $('table').classList.toggle('puro', modeOf(S) === 2); if ($('modes').hidden === !S) { $('modes').hidden = !!S; if (!S) reel().move(); film(); }
  const n = S ? S.hands[me].length : 7; let s = .80, room = Math.max(1, Math.floor((W - 26 - w * s) / 34) + 1); if (n > room * 2) { s = .66; room = Math.max(1, Math.floor((W - 26 - w * s) / 31) + 1); }
  const rows = Math.max(1, Math.ceil(n / room)), per = Math.ceil(n / rows), cw = w * s, ch = h * s, y0 = H - G.sb - (S && S.pw ? 106 : 84) - ch / 2; G.handTop = y0 - (rows - 1) * ch * .5 - ch / 2;
  const free = G.handTop - (G.st + 66 + h * .40 + 6) - 94, ds = Math.max(.5, Math.min(1, free / h)), mid1 = Math.min(G.mid0, G.handTop - 94 - h * ds / 2), midY = mid1; G.midY = midY;   // deck and pile make room for a big hand
  for (let i = 0; i < 3; i++) { const e = el('d' + i, -1); put(e, (S ? G.deckX : W / 2) - i * 2.5, midY - i * 3, ds, 0, 10 + i); e.classList.toggle('pulse', i === 2 && !!deckHot); e.classList.add('tap'); want.push('d' + i); e.setAttribute('role', 'button'); e.setAttribute('aria-label', S ? 'Draw a card' : 'Deal the cards'); }
  const deal = S && before !== undefined && (!before || before.g !== S.g); let step = 0, fresh = 0, lead = 0; if (D3) { D3.load('cnpc'[modeOf(S)]); D3.deck(S ? G.deckX : W / 2, midY, ds, S ? S.deck.length : 108); if (deal) { D3.clear(); lead = D3.riffle(); $('table').classList.add('deal'); clearTimeout(dealT); dealT = setTimeout(() => { $('table').classList.remove('deal'); if (PU) PU.settle(); }, lead + 1000); } } const seen = PU && S && S.pw && PU.shown(S), aim = PU && S && S.pw && PU.aim(), show_ = seen || (reveal && S && reveal.g === S.g ? reveal.cards : []);
  const go = (k, x, y, s, r, z, up, zone, nth = 0) => { const e = el('c' + k, k); want.push('c' + k); let late = 0; if (e.fresh) { e.fresh = false; if (before !== undefined) { late = Math.min(fresh++, 14); e.style.transition = 'none'; e.zone = 'deck'; e.late = 0; put(e, G.deckX - 5, midY - 6, ds, 0, 60); e.offsetWidth; e.style.transition = ''; } } const n_ = show_.indexOf(k); const wait = deal ? D3 ? lead + (zone === 'pile' ? 14.6 : 2 * nth + (zone === 'hand' ? 1 : 0)) * 58 : step++ * 40 : n_ >= 0 ? (seen ? (e.zone === 'show' ? 0 : n_ * 45) : n_ * 330) : late * 110; e.late = wait; e.style.transitionDelay = wait ? wait + 'ms' : '';
    if (n_ >= 0) { const m = Math.min(7, show_.length), row = Math.floor(n_ / 7), j = n_ % 7, c = Math.min(m, show_.length - row * 7); e.zone = 'show'; show(e, k, true); put(e, W / 2 + (j - (c - 1) / 2) * Math.min(w * .56, (W - 40 - w * .6) / 6), midY - h * .06 - (seen && aim.takes.includes(k) ? h * .13 : 0) + (row - (Math.ceil(show_.length / 7) - 1) / 2) * h * .42, .6, (j - (c - 1) / 2) * 2, 400 + n_); if (D3 && seen) D3.mark(k, 0, aim.takes.includes(k) ? 1 : 0); return e; }
    e.zone = zone; show(e, k, up); put(e, x, y, s, r, z); return e; };
  if (S) {
    if (deal) for (const [q, e] of els) if (q[0] === 'c') { e.remove(); els.delete(q); }
    const P = S.pile.slice(-5); P.forEach((k, i) => { const e = go(k, G.pileX + ((k * 37) % 9 - 4), midY + ((k * 53) % 9 - 4), ds, (k * 71) % 23 - 11, 20 + i, true, 'pile'); e.classList.remove('no', 'tap'); if (D3) D3.mark(k, 0, 0); });
    const O = S.hands[you], os = .40, ow = w * os, ost = Math.min(ow * .62, (W * .84 - ow) / Math.max(1, O.length - 1)); O.forEach((k, i) => { const d = i - (O.length - 1) / 2, e = go(k, W / 2 + d * ost, G.st + 70 + h * os / 2 - (2 * d / O.length) ** 2 * 7, os, -d * Math.min(3, 26 / O.length), 5 + i * .001 + i, false, 'opp', i); e.classList.remove('tap', 'no'); if (D3 && !seen) D3.mark(k, 0, 0); });
    const M = [...S.hands[me]].sort((a, b) => rank(a) - rank(b));
    M.forEach((k, i) => { const r = Math.floor(i / per), m = Math.min(per, n - r * per), j = i % per, d = j - (m - 1) / 2, st = Math.min(cw * .84, (W - (D3 ? 40 : 26) - cw) / Math.max(1, m - 1)), dx = d * st, ok = aim ? aim.mine.includes(k) : mine && by(S).canPlay(S, me, k), e = go(k, W / 2 + dx, y0 - (rows - 1 - r) * ch * .5 + (dx / W) * (dx / W) * 60 - (ok ? ch * (rows > 1 ? .11 : .16) : 0), s, d * Math.min(3, 20 / m), 100 + r * 30 + j, true, 'hand', i); e.classList.toggle('no', !!mine && !ok && !aim); e.classList.add('tap'); if (D3) D3.mark(k, mine && !ok && !aim ? 1 : 0, ok ? 1 : 0, ok && !hot0); }); hot0 = !!mine;
  }
  for (const [q, e] of els) if (!want.includes(q)) { e.remove(); els.delete(q); if (D3 && q[0] === 'c') D3.drop(+q.slice(1)); }
  const tag = $('colorTag'), low = midY + h * ds / 2; tag.hidden = !S || !S.color; if (S && S.color) { tag.textContent = NAME[S.color]; tag.style.setProperty('--c', HEX[S.color]); tag.style.color = S.color === 'y' ? '#2e1c00' : ''; tag.style.left = G.pileX + 'px'; tag.style.top = low + 14 + 'px'; }
  const au = $('aura'); au.classList.toggle('on', !!S && !!S.color); if (S && S.color) { au.style.setProperty('--c', GLOW[S.color] + 'b0'); au.style.transform = `translate(${G.pileX}px,${midY}px) scale(${ds})`; }
  const c = $('count'); c.hidden = !S; if (S) { c.textContent = S.deck.length + ' left'; c.style.left = G.deckX + 'px'; c.style.top = low + 14 + 'px'; }
  for (const [id, p] of [['cntYou', you], ['cntMe', me]]) { const e = $(id), n = S ? S.hands[p].length : 0; e.hidden = !S || !S.awa; e.innerHTML = `<b>${n}</b> / ${LIMIT}`; e.className = 'cnt' + (n >= 21 ? ' hot now' : n >= 16 ? ' hot' : ''); } $('cntYou').style.top = Math.min(G.st + 62 + h * .40, midY - h * ds / 2 - 21) + 'px';   // on their fan, never on the deck below it
  const mt = Math.min((low + 44 + G.handTop) / 2, G.handTop - 34); $('msg').style.top = mt - (D3 ? Math.min(ch * .07, Math.max(0, mt - low - 64)) : 0) + 'px'; if (PU) { PU.paint(S); if (S) PU.dome(S); } words(S);
}
const list = n => n === 1 ? '1 card' : n + ' cards';
function words(S) {
  const m = $('msg'), you = names[other(me)]; let t;
  const pu = PU ? PU.words(S) : ''; if (pu && PU.aim()) t = pu; else if (hint) t = hint;
  else if (!S) t = '';
  else if (S.win >= 0) t = '';
  else if (S.ask >= 0) t = S.ask === me ? 'Pick a color' : `${you} picks a color`;
  else if (S.risk[me] && !onCall(S) && iSaid !== S.g + '.' + S.v) t = 'One card left: tap Isa!';
  else if (S.risk[other(me)] && !onCall(S) && iCaught !== S.g + '.' + S.v) t = `${you} is down to one: tap Isa!`;
  else if (pu) t = pu;
  else if (S.turn !== me) t = `${you}'s turn` + (S.pend ? `, ${S.pend} to take` : S.drew >= 0 ? ', drew a card' : '');
  else if (canDare(S, me)) t = 'Take 4, or challenge';
  else if (S.pend) t = `Take ${S.pend}` + (by(S).some(S, me) ? (S.awa ? `, or stack ${CARDS[topCard(S)].d < 10 ? `a +${CARDS[topCard(S)].d} or higher` : 'another +10'}` : ', or answer it') : '');
  else if (S.drew >= 0) t = S.awa ? 'This one fits. Play it' : 'You can play it, or keep it';
  else t = by(S).some(S, me) ? 'Your turn' : S.awa ? 'No match. Draw until one fits' : 'No match. Tap the deck';
  m.textContent = t; const mine = S && S.win < 0 && S.turn === me && !hint; m.classList.toggle('me', !!mine); m.classList.toggle('long', t.length > 26);
  $('score').textContent = S ? S.score[me] + ' : ' + S.score[other(me)] : ''; $('passB').hidden = !(S && canKeep(S, me)); $('dareB').hidden = !(S && canDare(S, me)); isa(S);
}
const onCall = S => BOT ? false : S ? S.call : mem.get('isa.call') === '1';
function isa(S) {   // the Isa! button. The moment someone is down to one card it shows on BOTH phones and the first tap wins. On a call you say it out loud, so there is only the button for "you forgot it"
  const b = $('isaB'), you = other(me), call = onCall(S), now = S ? S.g + '.' + S.v : ''; let mode = '';
  if (S && S.win < 0) {
    if (S.risk[you] && iCaught !== now && (!call || Date.now() > catchAt)) mode = 'catch';
    if (!call && S.risk[me] && iSaid !== now) mode = 'say';
  }
  b.hidden = !mode; b.className = 'btn main' + (mode === 'catch' && call ? ' bad call' : ''); b.textContent = mode === 'catch' && call ? 'Forgot Isa? +2' : 'Isa!'; b.dataset.mode = mode;
  const c = $('callB'), lock = !callOpen(S); c.setAttribute('aria-pressed', !!call); c.classList.toggle('lock', lock); c.setAttribute('aria-label', (call ? 'We are on a call' : 'We are not on a call') + (lock ? '. Locked for this round' : '')); $('callS').setAttribute('aria-pressed', !!call); $('callE').setAttribute('aria-pressed', !!call); $('callN').textContent = call ? 'You say Isa out loud' : 'The first tap on Isa! wins';
}
function tell(t, ms = 1900) { hint = t; clearTimeout(hintT); hintT = setTimeout(() => { hint = ''; if (T) words(T.S); }, ms); words(T.S); }
const shout = (...a) => shoutNow(...a);
function shoutNow(t, side, color) { const e = document.createElement('div'); e.className = 'shout'; e.textContent = t; e.style.left = '50%'; e.style.top = (side === me ? G.handTop - 10 : side < 0 ? G.midY : G.st + 66 + G.h * .4) + 'px'; if (color) e.style.color = color; $('table').append(e); const w = e.offsetWidth, most = $('table').clientWidth - 52; if (w > most) e.style.fontSize = parseFloat(getComputedStyle(e).fontSize) * most / w + 'px'; setTimeout(() => e.remove(), 1750); }
function shake(k) { const e = els.get('c' + k); if (!e) return; if (D3) D3.shake(k); e.classList.remove('shake'); e.offsetWidth; e.classList.add('shake'); setTimeout(() => e.classList.remove('shake'), 350); }

// ---- taps
function tapCard(k) {
  const S = T.S; if (PU && PU.tapCard(k)) return; if (!S || S.win >= 0 || !S.hands[me].includes(k)) return;
  if (S.turn !== me) { shake(k); return tell(`Wait for ${names[other(me)]}`); }
  if (!can(S, me, k)) { shake(k); const t = CARDS[topCard(S)]; return tell(S.ask >= 0 ? 'Pick a color first' : S.pend ? `Take ${S.pend}` + (S.awa && some(S, me) ? ', or stack a draw card as high' : ' from the deck') : S.drew >= 0 ? (S.awa ? 'You have to play the one that fits' : 'Only the card you just drew') : `Needs ${NAME[S.color].toLowerCase()}` + (/\d/.test(t.v[0]) ? ` or a ${t.v}` : '')); }
  const v = CARDS[k].v; if (S.hands[me].length > 1 && ((CARDS[k].c === 'w' && v !== 'roul') || trades(S, k))) return pick(k);
  go(k, CARDS[k].c === 'w' ? S.color : undefined);
}
function pick(k) {   // k = the wild card I want to play, or a card that may trade the hands, or -1 when the table asks me for a color
  const S = T.S, you = names[other(me)], r4 = k >= 0 && CARDS[k].v === 'r4', tr = k >= 0 && trades(S, k); $('swatches').hidden = tr; $('trade').hidden = !tr; asking = k; if (D3 && k >= 0) D3.hold(k, G.W / 2, G.midY - G.h * .1); $('swatches').className = S.awa ? 'n' : ''; $('pick').hidden = false; $('pickNo').hidden = k < 0;
  $('pickT').textContent = tr ? 'Trade hands?' : k < 0 && S.why === 'roul' ? 'Color roulette!' : 'Pick a color'; $('pickS').textContent = tr ? `Keep your ${list(S.hands[me].length - 1)}, or take ${you}'s ${S.hands[other(me)].length}.` : k < 0 ? (S.why === 'roul' ? 'You take cards from the deck until your color comes up.' : 'The first card is a wild, so you choose.') : r4 ? `${you} has to take ${S.pend + 4}, or stack a +4 or higher on it.` : ''; $('pickS').hidden = !$('pickS').textContent;
  [...$('swatches').children].forEach((b, i) => { const n = S.hands[me].filter(x => x !== k && CARDS[x].c === COLORS[i]).length; b.lastChild.textContent = n ? `you have ${n}` : 'you have none'; });
}
function go(k, color, trade) { const N = by(T.S).play(T.S, me, k, color, false, trade); if (N) T.put(N); }
function start_(m) { m = +m; T.put((m === 3 ? PW.start : deal)(T.S, T.S ? (T.S.win >= 0 ? other(T.S.win) : T.S.g % 2) : Math.random() < .5 ? 0 : 1, T.S ? { m } : { m, call: onCall(null) })); }
function tapDeck() {
  const S = T.S; if (!S) return start_(false);
  if (S.win >= 0) return; if (S.turn !== me) return tell(`Wait for ${names[other(me)]}`); if (S.ask >= 0) return pick(-1); if (S.drew >= 0) return tell(S.awa ? 'You have to play the one that fits' : 'You already drew one');
  if (PU && PU.aim()) return; if (by(S).some(S, me) && !canDare(S, me) && sureDraw !== S.v) { sureDraw = S.v; return tell(S.pend ? `You can stack. Tap again to take ${S.pend}` : 'You have a card that fits. Tap again to draw anyway', 2600); }
  T.put(by(S).draw(S, me));
}
$('cards').addEventListener('click', e => { const c = e.target.closest('.card'); if (!c || !T || e.timeStamp < noTap) return; wake(); c.dataset.key[0] === 'd' ? tapDeck() : tapCard(+c.dataset.k); });
// ---- fingers on the 3D cards: a tap plays; sliding sideways looks through the hand; pulling a card up takes it along, and letting it go over the table (or a flick) throws it
let grab = null, over = -1, noTap = 0; const mineAt = (x, y) => { const c = document.elementFromPoint(x, y), q = c && c.closest('#cards .card'), k = q && q.dataset.key[0] === 'c' ? +q.dataset.k : -1; return k >= 0 && T && T.S && T.S.win < 0 && T.S.hands[me].includes(k) ? k : -1; }, raise = k => { if (k === over) return; if (over >= 0) D3.press(over, false); over = k; if (k >= 0) D3.press(k, true); };
$('cards').addEventListener('pointerdown', e => { if (!D3 || grab || e.button) return; const k = mineAt(e.clientX, e.clientY); if (k < 0) return; grab = { k, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: e.timeStamp, vx: 0, vy: 0 }; raise(k); });
addEventListener('pointermove', e => {
  if (!D3) return; const g = grab; if (!g) { if (e.pointerType === 'mouse') raise(mineAt(e.clientX, e.clientY)); return; } if (e.pointerId !== g.id) return;
  const dt = Math.max(1, e.timeStamp - g.t), a = Math.min(1, dt / 45); g.vx += ((e.clientX - g.x) / dt * 1000 - g.vx) * a; g.vy += ((e.clientY - g.y) / dt * 1000 - g.vy) * a; g.x = e.clientX; g.y = e.clientY; g.t = e.timeStamp;
  if (!g.up) { const dx = Math.abs(g.x - g.x0), dy = g.y0 - g.y; if (dy > 16 && dy > dx * .7) { g.up = true; raise(-1); } else if (dx > 14 || g.slid) { g.slid = true; const k = mineAt(g.x, g.y0); if (k >= 0 && k !== g.k) { g.k = k; g.x0 = g.x; raise(k); } } }
  if (g.up) D3.hold(g.k, g.x, g.y - G.h * .42);
});
const letGo = e => {
  const g = grab; if (!g || e.pointerId !== g.id) return; grab = null; raise(-1); const still = e.timeStamp - g.t > 90, no = e.type === 'pointercancel';
  if (g.up) { noTap = e.timeStamp + 400; D3.let(g.k, still || no ? 0 : g.vx, still || no ? 0 : g.vy); if (!still && !no && Math.hypot(g.vx, g.vy) > 500) noise('toss'); if (!no && (g.y < G.handTop + 6 || (!still && g.vy < -520))) { wake(); tapCard(g.k); } } else if (g.slid) noTap = e.timeStamp + 400;
}; addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo);
$('passB').onclick = () => { const N = by(T.S).pass(T.S, me); if (N) T.put(N); };
$('dareB').onclick = () => { const N = by(T.S).dare(T.S, me); if (N) T.put(N); };
$('isaB').onclick = () => {
  const S = T.S, m = $('isaB').dataset.mode, you = other(me);
  if (m === 'say' && S.risk[me]) { iSaid = S.g + '.' + S.v; shout('Isa!', me); if (S.turn === me) T.put(sayIsa(S, me)); else T.say({ t: 'isa', g: S.g }); }
  if (m === 'catch') { catchAt = Date.now() + 4000; iCaught = S.g + '.' + S.v; if (!onCall(S)) shout('Isa!', me); if (S.turn === me) { const N = caught(S, you); if (N) T.put(N); } else T.say({ t: 'catch', g: S.g }); }
  isa(T.S);
};
const unpick = () => { if (asking >= 0) { $('pick').hidden = true; if (D3) D3.let(asking, 0, 0); asking = -1; } }; LOOK.sheet($('pick'), unpick); $('pickNo').onclick = unpick;
$('swatches').append(...COLORS.map(c => { const b = document.createElement('button'); b.innerHTML = NAME[c] + '<small></small>'; b.className = c; b.onclick = () => { $('pick').hidden = true; if (asking >= 0) go(asking, c); else if (T.S.ask === me) T.put(by(T.S).color(T.S, me, c)); asking = -1; }; return b; }));
for (const [id, yes] of [['tradeY', true], ['tradeN', false]]) $(id).onclick = () => { const k = asking; $('pick').hidden = true; asking = -1; if (k >= 0) go(k, undefined, yes); };
$('againB').onclick = () => { $('end').hidden = true; start_(modeOf(T.S)); }; $('otherB').onclick = () => { $('end').hidden = true; start_((modeOf(T.S) + 1) % GAMES.length); };
$('menuB').onclick = $('menuT').onclick = () => { menu(); how(false); $('menu').hidden = false; }; const unmenu = () => { $('menu').hidden = true; }; $('menuX').onclick = unmenu; LOOK.sheet($('menu'), unmenu); $('howB').onclick = () => how(true); $('howX').onclick = () => how(false);
function how(on) {   // the rules take the place of the menu, in a sheet of the same height, and the arrow brings the menu back
  const s = $('menu').firstElementChild, open = !$('menu').hidden; s.style.height = on ? s.offsetHeight + 'px' : ''; s.classList.toggle('read', on); $('rules').hidden = $('howX').hidden = !on; $('menuT_').textContent = on ? 'How to play' : 'Isa!'; s.scrollTop = 0;
  if (open && !LOOK.calm.matches) for (const e of s.children) if (e.tagName !== 'HEADER') e.animate([{ opacity: 0, transform: `translateX(${on ? 32 : -32}px)` }, {}], { duration: 280, easing: 'cubic-bezier(.22, 1, .36, 1)' });
}
function menu() {
  const S = T.S, awa = !!S && S.awa; $('stackB').hidden = modeOf(S) > 0; $('stackB').setAttribute('aria-pressed', !!S && S.stack); $('soundB').setAttribute('aria-pressed', mem.get('isa.sound') !== '0'); levels(); $('swapT').textContent = `This is ${names[other(me)]}'s phone`; $('linkS').textContent = ''; $('newS').textContent = ''; sure = 0;
  const seen = S ? modeOf(S) : Math.max(0, GAMES.findIndex((g, i) => !$('m' + i).classList.contains('away')));   // on the start page: the rules of the game in the picture
  ['C', 'A', 'P', 'W'].forEach((x, i) => { $('rules' + x).hidden = seen !== i; $('go' + x).setAttribute('aria-pressed', !!S && modeOf(S) === i); }); $('goS').textContent = ''; sureMode = '';
}
let sureMode = '';
for (const l of document.querySelectorAll('#rules li[data-c]')) { const awa = l.parentNode.id === 'rulesA', f = document.createElement('span'); f.className = 'fan'; f.setAttribute('aria-hidden', 'true'); f.innerHTML = l.dataset.c.split(' ').map(n => { if (n === 'back') return '<span class="f k0"></span>'; const k = CARDS.findIndex(c => c && c.c + c.v === n && !!c.awa === awa); return `<span class="f ${skin(k)}">${face(k)}</span>`; }).join(''); l.prepend(f); }   // the rules show the real cards, small
for (const [id, m] of [['goC', 0], ['goA', 1], ['goP', 2], ['goW', 3], ['m0', 0], ['m1', 1], ['m2', 2], ['m3', 3]]) $(id).onclick = () => {
  const S = T.S; wake(); if (S && modeOf(S) === m) { $('menu').hidden = true; return; }
  if (S && S.win < 0 && S.n > 0 && sureMode !== id) { sureMode = id; $('goS').textContent = 'Tap again: this match ends'; $(id).append($('goS')); return; }
  sureMode = ''; $('menu').hidden = $('end').hidden = true; start_(m);
};
// a switch for both phones: only the phone whose turn it is may change the table, so the other one asks for it until it is done
function set_(what, on) { const S = T.S; wish = { what, on }; if (!S) return; if (what === 'call' && !callOpen(S)) { wish = null; return; } if (S.win >= 0 || S.turn === me) { T.put(change(S, what, on)); wish = null; } else T.say({ t: 'set', what, on }); }
$('stackB').onclick = () => { if (!T.S) return; const on = !T.S.stack; set_('stack', on); $('stackB').setAttribute('aria-pressed', on); };
$('callB').onclick = $('callS').onclick = $('callE').onclick = () => { wake(); const S = T.S; if (!callOpen(S)) return tell('Locked for this round', 2400); const on = !onCall(S); mem.set('isa.call', on ? '1' : '0'); if (S) set_('call', on); else isa(null); };
$('soundB').onclick = () => { mem.set('isa.sound', mem.get('isa.sound') === '0' ? '1' : '0'); menu(); noise('place'); };
$('linkB').onclick = async () => { try { await navigator.clipboard.writeText(LINK()); $('linkS').textContent = 'Copied'; } catch (e) { $('linkS').textContent = 'Copy it from the address bar'; } };
// on the Home Screen: Android installs it as an app (manifest), the iPhone keeps the page's own address, table included, so it gets no manifest
const APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), INSTALLED = matchMedia('(display-mode: standalone)').matches || navigator.standalone; let ask;
if (!APPLE) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'app.webmanifest'; document.head.append(l); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
$('homeB').hidden = !!INSTALLED || BOT;
let R; const reel = () => R || (R = LOOK.reel($('reel'), $('thumbs'), n => { GAMES.forEach((g, i) => { $('m' + i).classList.toggle('away', n !== i); $('thumbs').children[i].setAttribute('aria-label', g); }); if (R) film(); }));   // the games, side by side
// the start screen moves: the film of the game you look at plays over its own first picture, only while it can be seen (the same file as on the start page, so it is loaded once)
const film = () => [...$('reel').children].forEach((p, n) => { let v = p.querySelector('video'); const go = p.dataset.film && !$('modes').hidden && n === reel().now && !document.hidden && !LOOK.calm.matches && !(navigator.connection || {}).saveData;
  if (go && !v) { v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.onplaying = () => v.classList.add('on'); v.src = p.dataset.film; p.firstElementChild.append(v); }
  if (go) v.play().catch(() => {}); else if (v) { v.pause(); if ($('modes').hidden) setTimeout(() => { if ($('modes').hidden) { v.removeAttribute('src'); v.load(); v.remove(); } }, 700); } });
$('homeB').onclick = async () => { if (ask) { ask.prompt(); ask = null; return; } const t = $('homeS'); t.hidden = !t.hidden; t.textContent = APPLE ? 'In Safari, tap Share (the square with the arrow), then "Add to Home Screen", then Add.' : /SamsungBrowser/.test(navigator.userAgent) ? 'Tap the three lines at the bottom, then "Add to" or "Add page to", then "Home screen".' : 'In Chrome, tap the three dots at the top, then "Add to Home screen".'; };
$('newB').onclick = () => { if (!T.S) return; if (!sure) { sure = 1; $('newS').textContent = 'Tap again to start over'; return; } $('menu').hidden = true; start_(modeOf(T.S)); };
$('roomB').onclick = $('roomT').onclick = () => { location.href = './' + location.hash; };
$('swapB').hidden = KID || BOT; $('swapB').onclick = () => { mem.set('isa.seat.' + secret, String(other(me))); location.reload(); };

// ---- against the computer: how good it is, and the way there and back
let levels = () => {};
if (window.CPU) { levels = CPU.levels($('level'), () => status()); $('levelR').hidden = !BOT; if (BOT) for (const id of ['callB', 'callS', 'callE', 'linkB']) $(id).hidden = true; $('cpuB').hidden = false; $('cpuB').onclick = () => { location.href = 'cards.html' + (BOT ? '' : '?cpu=1') + location.hash; }; }

// ---- the list of our wins (wins.js): kept on both phones, joined when they meet
let log = [], stamp = '', agreed = '', toldAt = 0, gap = 4000, allAt = 0, shown = 0, tab = 'D'; const TILE = ['art/cards/kC.webp', 'art/cards/kA.webp?3', 'art/cards/kP.webp?2', 'art/power/k.webp?3'];
const stored = () => { try { return JSON.parse(mem.get('isa.wins.' + (BOT ? 'cpu' : secret))) || []; } catch (e) { return []; } }, zone = () => T && T.S && Number.isFinite(T.S.tz) ? T.S.tz : -new Date().getTimezoneOffset(), today = () => { const z = zone(), d = WINS.day(Date.now(), z); return log.filter(e => WINS.day(e[1], z) === d); };
function keep(more) { const L = WINS.join(log, stored(), more), s = WINS.stamp(L); if (s === stamp) return; log = L; stamp = s; gap = 4000; toldAt = 0; mem.set('isa.wins.' + (BOT ? 'cpu' : secret), JSON.stringify(L)); paintWins(); }
function tellWins(ack) { if (document.hidden) return; toldAt = Date.now(); T.say({ t: 'wins', h: stamp, L: log.slice(-12), ack }); }   // the last few games and the stamp of the whole list; only when the stamps differ the whole list goes over
function gotWins(m) {
  if (Array.isArray(m.L)) keep(m.L); if (m.h === stamp) { agreed = stamp; if (!m.ack) tellWins(true); return; }
  if (Date.now() - allAt < 5000 || document.hidden) return; allAt = Date.now(); if (!log.length) return tellWins(); for (let i = 0; i < log.length; i += 250) T.say({ t: 'wins', h: stamp, L: log.slice(i, i + 250) });
}
setInterval(() => { if (!T) return; const now = Date.now(); if (!BOT && peerHere && agreed !== stamp && now - toldAt > gap) { if (toldAt) gap = Math.min(gap * 1.6, 60000); tellWins(); } if (shown !== WINS.day(now, zone())) paintWins(); }, 1500);
const node = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const both = n => names.map((x, i) => node('span', n[i] > n[1 - i] ? 'who top' : 'who', node('i', '', x), node('b', '', String(n[i]))));
function paintWins() {
  const z = zone(), D = today(), d = shown = WINS.day(Date.now(), z), clock = t => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), date = x => new Date(x * 864e5).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' }), pic = m => { const i = new Image(); i.src = TILE[m]; i.alt = ''; return i; };
  $('todayB').hidden = !D.length; $('todayB').replaceChildren(node('em', '', 'Today'), ...both(WINS.count(D)), node('u')); $('todayB').lastChild.innerHTML = LOOK.ico('next', 20);
  if ($('scores').hidden) return; for (const [id, name, L] of [['tabD', 'Today', D], ['tabA', 'All time', log]]) { $(id).replaceChildren(node('em', '', name), ...both(WINS.count(L))); $(id).setAttribute('aria-pressed', id === 'tab' + tab); }
  const box = $('wins'), line = (n, ...first) => node('li', '', ...first, ...n.map((x, i) => node('b', x > n[1 - i] ? 'top' : '', String(x)))), head = t => node('li', 'head', node('span', '', t), ...names.map(x => node('i', '', x)));
  $('flipS').textContent = log.length ? `A new day starts at ${clock(WINS.flip(d, z))} on this phone's clock.` : '';
  if (!log.length) return box.replaceChildren(node('p', 'none', 'Nothing here yet. The list starts with the next game you deal, and the first win lands right here.'));
  if (tab === 'D') return box.replaceChildren(D.length ? node('ul', 'games', ...[...D].reverse().map(e => node('li', '', pic(e[2]), node('span', '', `${names[e[3]]} won`, node('small', '', GAMES[e[2]])), node('time', '', clock(e[1]))))) : node('p', 'none', 'No games yet today. Who takes the first one?'));
  const by = new Map(); for (const e of log) { const k = WINS.day(e[1], z); by.has(k) ? by.get(k).push(e) : by.set(k, [e]); }
  box.replaceChildren(node('ul', 'sums', head('Games won'), ...GAMES.map((g, m) => line(WINS.count(log.filter(e => e[2] === m)), pic(m), node('span', '', g))), line(WINS.streak(log), node('span', 'wide', 'Most wins in a row'))), node('ul', 'sums', head('Every day'), ...[...by].reverse().map(([k, L]) => line(WINS.count(L), node('span', 'wide', k === d ? 'Today' : date(k))))));
}
const scores = () => { $('menu').hidden = true; $('scores').hidden = false; tab = 'D'; paintWins(); $('scores').firstElementChild.scrollTop = 0; }, unscore = () => { $('scores').hidden = true; }; $('scoreT').onclick = $('scoreB').onclick = $('todayB').onclick = scores; $('scoresX').onclick = unscore; LOOK.sheet($('scores'), unscore);
for (const x of ['D', 'A']) $('tab' + x).onclick = () => { tab = x; paintWins(); };

// ---- what comes from the table
function onState(S, B) { if (PU && !first && PU.moment(S, B, () => shown_(S, B))) return; shown_(S, B); }   // a power first has its big moment, then the table changes
function shown_(S, B) {
  if (S.win >= 0 && S.gid) keep([[S.gid, S.at, modeOf(S), S.win]]);
  const you = other(me), ev = S.ev || {}, who = p => p === me ? 'You' : names[you], tellT = (t, ms) => tell(t, ms); if (S.risk[you] && (!B || !B.risk[you] || B.n !== S.n)) { /* the one with one card gets three seconds before the other one can catch */ catchAt = Date.now() + 3000; setTimeout(() => isa(T.S), 3050); }
  if (B && B.n !== S.n) hint = ''; if (!B || B.n !== S.n || B.g !== S.g || S.win >= 0) { $('pick').hidden = true; asking = -1; } if (wish && S[wish.what] === wish.on) wish = null;
  clearTimeout(revealT); reveal = null; let wait = first ? 0 : 1100;
  if (!first && ev.k === 'roul' && B && B.n !== S.n) { reveal = { g: S.g, cards: ev.cards }; const ms = ev.cards.length * 330 + 1300; wait = ms + 500; revealT = setTimeout(() => { reveal = null; draw_(T.S, T.S); }, ms); }
  draw_(S, first ? undefined : B);
  if (!first && ev.k && (!B || B.v !== S.v)) {
    const again = S.turn === me ? 'Your turn' : `${names[you]}'s turn`;
    const tale = PU && S.pw && PU.tale(S, ev); if (tale && ev.k === 'play' && ev.shield >= 0) setTimeout(() => PU.bounce(S), 360); if (tale) (ev.k === 'play' ? (f => setTimeout(f, 380)) : f => f())(() => { if (T.S.n === S.n) tellT(...tale); });
    if (ev.k === 'power' && ['lightning', 'mind', 'portal'].includes(ev.id)) slides(ev.id === 'portal' ? 5 : ev.cards.length);
    if (ev.k === 'play') {
      const v = CARDS[ev.c].v; if (!D3) noise('place'); const shout = (...a) => D3 ? setTimeout(() => shoutNow(...a), 330) : shoutNow(...a);   /* the word comes when the card hits the table */ if (v === 'skip' || v === 'every') shout(v === 'skip' ? 'Skip!' : 'Skip everyone!', -1); if (v === 'skip2') shout('Skip two!', -1); if (v === 'rev') shout('Turn around!', -1); if (v[0] === '+' || v === 'r4' || v === 't2') shout(v === 'r4' ? '+4' : v === 't2' ? '+2' : v, -1); if (v === 'roul') shout('Roulette!', -1);
      if (S.said[ev.p] && S.hands[ev.p].length === 1 && !S.call) setTimeout(() => shout('Isa!', ev.p), 420);
      if (v === 'all') { shout('Discard all!', -1); if (ev.drop) tellT(`${who(ev.p)} dropped ${ev.drop} more ${NAME[CARDS[ev.c].c].toLowerCase()}`, 2400); }
      if (ev.swap) { shout(v === '7' || v === 'swap' ? 'Swap!' : 'Pass on!', -1); noise('shuffle'); tellT('You two traded hands', 2400); }
      if (ev.kept) tellT(ev.p === me ? 'You kept your hand' : `${names[you]} kept the hands as they are. ${again}`, 2400);
      if (ev.p !== me && CARDS[ev.c].c === 'w' && v !== 'roul' && S.win < 0) tellT(`${names[you]} picked ${NAME[S.color].toLowerCase()}`, 2200);
      if (ev.took && S.win < 0) setTimeout(() => { slides(ev.took); if (ev.shield === undefined) tellT(ev.who === me ? `You take ${ev.took}. ${again}` : `${names[you]} takes ${ev.took}. ` + (S.turn === me ? (ev.p === me ? 'You go again' : 'Your turn') : again), 2600); }, 350);
    }
    if (ev.k === 'draw' || ev.k === 'take') { slides(ev.n); if (ev.p !== me) tellT(`${names[you]} ` + (ev.n ? (ev.k === 'take' ? `took ${list(ev.n)}` : ev.n > 1 ? `drew ${ev.n} cards` : 'drew a card') : 'could not draw'), 1800); else if (S.turn !== me && ev.k === 'draw' && S.win < 0) tellT('No luck. It stays in your hand', 1600); else if (S.awa && ev.k === 'draw' && ev.n > 1) tellT(`You drew ${ev.n}. The last one fits, play it`, 2600); }
    if (ev.k === 'dare') { slides(4); shout(ev.right ? 'Busted!' : 'It was fair!', -1, ev.right ? '#ff7b88' : ''); const q = other(ev.p); tellT(ev.right ? (q === me ? 'You bluffed: you draw 4' : `${names[you]} bluffed and draws 4. Your turn`) : (ev.p === me ? 'No bluff: you draw 6' : `No bluff: ${names[you]} draws 6. You go again`), 3200); }
    if (ev.k === 'roul') { slides(Math.min(6, ev.cards.length), 330); shout(NAME[ev.color] + '!', -1, HEX[ev.color]); setTimeout(() => { if (T.S.v === S.v && S.win < 0) tellT(`${who(ev.p)} ${ev.p === me ? 'take' : 'takes'} ${list(ev.cards.length)}. ${again}`, 2600); }, wait - 700); }
    if (ev.k === 'color' && ev.p !== me) tellT(`${names[you]} picked ${NAME[ev.color].toLowerCase()}`, 2000);
    if (ev.k === 'set' && ev.what === 'call') tellT(ev.on ? 'On a call: say Isa out loud' : 'Not on a call: use the Isa button', 3000); if (ev.k === 'set' && ev.what === 'stack') tellT(ev.on ? 'You can now answer a +2 or +4 with another' : 'No more answering a +2 or +4', 2600);
    if (ev.k === 'pass' && ev.p !== me) tellT(`${names[you]} kept the card`, 1500);
    if (ev.k === 'isa' && ev.p !== me) { shout('Isa!', you); if (!S.call) tellT(`${names[you]} was first: safe`, 1800); }
    if (ev.k === 'catch') { slides(2); shout('Caught!', ev.p, '#ff7b88'); tellT(S.call ? (ev.p === me ? 'You forgot to say Isa: +2 for you' : `${names[you]} forgot to say Isa: +2`) : (ev.p === me ? `${names[you]} tapped Isa! first: +2 for you` : `You were first: ${names[you]} draws 2`), 2600); }
    if (ev.k === 'deal') { noise('shuffle'); if (D3) { for (let i = 0; i < 5; i++) setTimeout(() => noise('slide', .55), 900 + i * 165); setTimeout(() => noise('fan', .8), 1780); } if (S.awa && (!B || !B.awa)) shout('Walang awa!', -1, '#ff4b3a'); if (modeOf(S) === 2 && modeOf(B) !== 2) shout('Puro wild!', -1, '#8fdcff'); if (modeOf(S) === 3 && modeOf(B) !== 3) shout('Superpowers!', -1, '#ffd98a'); const p = ev.p, d = other(p); if (ev.start) setTimeout(() => { if (T.S.v === S.v) tellT({ '+2': `First card is a +2: ${who(p)} take${p === me ? '' : 's'} 2 and miss${p === me ? '' : 'es'} a turn`, skip: `First card is a skip: ${who(d)} start${d === me ? '' : 's'}`, rev: `First card turns it around: ${who(d)} start${d === me ? '' : 's'}`, wild: `First card is a wild: ${who(p)} pick${p === me ? '' : 's'} the color` }[ev.start], 3600); }, 700); }
  }
  if (S.ask === me && S.win < 0) setTimeout(() => { if (T.S.v === S.v && T.S.ask === me && asking < 0 && (!PU || PU.chosen(T.S))) pick(-1); }, first ? 0 : 900);
  if (S.win >= 0 && ev.k === 'set' && B && B.win >= 0 && B.g === S.g) {} else if (S.win >= 0) {
    const w = S.win === me; if (S.out >= 0 && !first) setTimeout(() => { if (T.S.v === S.v) { shout('Walang awa!', -1, '#ff4b3a'); } }, wait - 900); if (S.out >= 0) wait += 900; clearTimeout(endT); if (D3 && !first) setTimeout(() => { if (T.S.v === S.v) { D3.burst(); noise('fan'); } }, wait - 420);   /* all cards fly off the table, then the end screen */
    endT = setTimeout(() => {
      const Z = T.S; if (Z.win < 0) return; const big = Z.champ >= 0; $('endT').textContent = big ? (w ? 'You won the match!' : `${names[you]} won the match!`) : w ? 'You win!' : `${names[you]} wins!`; $('endT').classList.toggle('long', $('endT').textContent.length > 15);
      const line = (p, end) => `<b></b><s> </s><span class="prog" style="--p:${Math.min(1, Z.score[p] / goal(Z))}"><i></i></span><em>${Z.score[p]}</em><s>${end}</s>`, box = $('endS'), tip = (Z.out >= 0 ? `${who(Z.out)} hit ${LIMIT} cards. ` : '') + (Z.awa ? '' : `+${Z.gain} points. `);
      box.innerHTML = `<span></span>${line(0, ', ')}${line(1, '. ')}<span></span>`; box.firstChild.textContent = tip; box.lastChild.textContent = big ? `Matches won: ${Z.won[0]} to ${Z.won[1]}.` : `First to ${goal(Z).toLocaleString('en-US')}.`; box.querySelectorAll('b').forEach((e, i) => { e.textContent = names[i]; });
      $('againB').textContent = big ? 'New match' : 'Deal again'; $('otherB').textContent = 'Switch to ' + GAMES[(modeOf(Z) + 1) % GAMES.length]; $('end').classList.toggle('awa', Z.awa); $('endP').hidden = !Z.awa; $('endP').textContent = '+' + Z.gain; const crown = PU ? PU.crown(Z) : null; $('endI').hidden = !!crown; if (!crown) $('endI').src = PIC(Z.awa, w); $('end').hidden = false; if (w) crown ? sparks(crown) : party();
    }, wait);
  } else { clearTimeout(endT); $('end').hidden = true; }
  if (BOT && T) T.shown(ev.k === 'deal' && !first ? 2700 : ev.k === 'roul' ? wait : ev.k === 'power' ? 1000 : 450);
  first = false;
}
const slides = (n, gap = 110) => { for (let i = 0; i < Math.min(6, n || 1); i++) setTimeout(() => noise('slide'), i * gap); };
let endT; const PIC = (awa, won) => `art/cards/${won ? 'win' : 'lose'}${awa ? 'A' : ''}.webp`;
function onEvent(m) {
  const S = T.S, you = other(me);
  if (m.t === 'wins') return gotWins(m);
  if (!S || S.turn !== me) return; if (PU) PU.event(m);
  if (m.t === 'isa' && S.risk[you]) T.put(sayIsa(S, you));
  if (m.t === 'catch' && S.risk[me] && iSaid !== S.g + '.' + S.v) T.put(caught(S, me));
  if (m.t === 'set' && (m.what === 'stack' || m.what === 'call') && S[m.what] !== !!m.on && (m.what !== 'call' || callOpen(S))) T.put(change(S, m.what, m.on));
}
setInterval(() => { if (!T) return; const S = T.S; if (S && S.risk[me] && S.turn !== me && iSaid === S.g + '.' + S.v) T.say({ t: 'isa', g: S.g }); if (S && S.risk[1 - me] && S.turn !== me && iCaught === S.g + '.' + S.v) T.say({ t: 'catch', g: S.g }); if (S && wish) set_(wish.what, wish.on); if (PU) PU.settle(); status(); }, 1500);
function status() { if (BOT) { $('themS').textContent = CPU.LEVEL[CPU.level()]; $('themS').classList.add('on'); $('where').className = 'chip on'; $('whereT').textContent = 'You against the computer'; return; } const s = $('themS'), on = peerHere && lineUp; s.classList.toggle('on', on); $('where').className = 'chip ' + (on ? 'on' : lineUp || Date.now() - lineAt < 3000 ? '' : 'wait'); s.textContent = stale ? 'updating' : lineUp || Date.now() - lineAt < 3000 ? (peerHere ? (peerOld ? 'old page' : 'here') : 'away') : 'reconnecting'; $('whereT').textContent = (stale || s.textContent === 'reconnecting' ? '' : names[other(me)] + ' is ') + (s.textContent === 'old page' ? 'on the old page' : s.textContent); }

// ---- small things: paper for the winner, sound, awake screen
function sparks(hue) {   // Superpowers: glowing sparks in the colors of the winner's power rise over the end screen
  if (LOOK.calm.matches) return; const c = $('fx'), g = c.getContext('2d'), d = Math.min(2, devicePixelRatio || 1), W = c.width = innerWidth * d, H = c.height = innerHeight * d, S = hue.map(h => { const e = document.createElement('canvas'), x = e.getContext('2d'); e.width = e.height = 32; const r = x.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(.16, h); r.addColorStop(.42, h + '55'); r.addColorStop(1, h + '00'); x.fillStyle = r; x.fillRect(0, 0, 32, 32); return e; });
  const born = (p, t, i) => Object.assign(p, { x: Math.random() * W, y: H * (.42 + Math.random() * .62), v: (.7 + Math.random() * 2.2) * d, z: (2.5 + Math.random() * Math.random() * 11) * d, f: Math.random() * 6.3, q: .03 + Math.random() * .05, t: t + (i || 0), l: 1500 + Math.random() * 2300, s: S[Math.random() < .55 ? 1 : 0] }), t0 = performance.now(), P = Array.from({ length: 74 }, () => born({}, t0, Math.random() * 900)); let last = t0;
  (function f(t) { const k = Math.min(3, (t - last) / 16.7), left = 7000 - (t - t0); last = t; g.clearRect(0, 0, W, H); if (left < 0 || $('end').hidden) return; g.globalCompositeOperation = 'lighter'; for (const p of P) { const a = (t - p.t) / p.l; if (a < 0) continue; if (a > 1) { if (left > 2600) born(p, t); else p.t = Infinity; continue; } p.y -= p.v * k; p.f += p.q * k; p.x += Math.sin(p.f) * .8 * d * k; g.globalAlpha = Math.min(1, a * 6, (1 - a) * 2.2) * (.72 + .28 * Math.sin(p.f * 7)); g.drawImage(p.s, p.x - p.z, p.y - p.z * 1.25, p.z * 2, p.z * 2.5); } g.globalAlpha = 1; requestAnimationFrame(f); })(t0);
}
function party() {
  if (LOOK.calm.matches) return; const c = $('fx'), g = c.getContext('2d'), d = Math.min(2, devicePixelRatio || 1), W = c.width = innerWidth * d, H = c.height = innerHeight * d, C = [['#ff4a4f', '#9c0f1c'], ['#ffc83c', '#a86400'], ['#2bd47e', '#04693a'], ['#4a9bff', '#0b3f9e']], P = Array.from({ length: 96 }, (_, i) => ({ x: Math.random() * W, y: -Math.random() * H * .9 - 20 * d, v: (1.6 + Math.random() * 2.2) * d, w: (4 + Math.random() * 4.5) * d, a: Math.random() * 6.3, s: (Math.random() - .5) * .07, f: Math.random() * 6.3, q: .05 + Math.random() * .09, c: C[i % 4] })), t0 = performance.now(); let last = t0;
  (function f(t) { const k = Math.min(3, (t - last) / 16.7), left = 6400 - (t - t0); last = t; g.clearRect(0, 0, W, H); if (left < 0 || $('end').hidden) return; g.globalAlpha = Math.min(1, left / 900); for (const p of P) { p.y += p.v * k; p.a += p.s * k; p.f += p.q * k; p.x += Math.sin(p.f * .6) * .7 * d * k; if (p.y < -30 * d || p.y > H + 30 * d) continue; const z = Math.cos(p.f), co = Math.cos(p.a), si = Math.sin(p.a); g.setTransform(co, si, -si * z, co * z, p.x, p.y); g.fillStyle = p.c[z > 0 ? 0 : 1]; g.beginPath(); g.roundRect(-p.w / 2, -p.w * .75, p.w, p.w * 1.5, p.w * .16); g.fill(); } g.setTransform(1, 0, 0, 1, 0, 0); requestAnimationFrame(f); })(t0);
}
let ac, bufs = {}, lock; const wanted = ['place1', 'place2', 'place3', 'slide1', 'slide2', 'slide3', 'slam1', 'slam2', 'fan', 'toss', 'shuffle'], bring = n => fetch('snd/' + n + '.mp3?2').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { bufs[n] = b; }).catch(() => {});
function load(...L) { for (const n of L) if (!wanted.includes(n)) { wanted.push(n); if (ac) bring(n); } }   // sounds that only some rounds need
async function wake() {
  try { if (!lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; } } catch (e) {}
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); wanted.forEach(bring); } catch (e) {}
}
const TAKES = { place: 3, slide: 3, slam: 2 }, lastTake = {};   // several takes of the same sound, never the same one twice in a row
function noise(n, vol = 1) { if (TAKES[n]) { let i; do i = 1 + Math.floor(Math.random() * TAKES[n]); while (i === lastTake[n]); lastTake[n] = i; n += i; } if (!ac || !bufs[n] || mem.get('isa.sound') === '0' || document.hidden) return; const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = bufs[n]; s.playbackRate.value = n.startsWith('power/') ? 1 : .95 + Math.random() * .1;   /* a power's sound lies exactly on its picture */ v.gain.value = vol; s.connect(v).connect(ac.destination); s.start(); return () => v.gain.setTargetAtTime(0, ac.currentTime, .06); }
const buzz = ms => { try { if (navigator.vibrate && mem.get('isa.sound') !== '0') navigator.vibrate(ms); } catch (e) {} };

// ---- start
async function sit(seat) {
  keep([]);
  me = seat; mem.set('isa.seat.' + secret, String(seat)); $('cpuT').textContent = BOT ? 'Play with ' + names[other(me)] : 'Play the computer'; const partner = names[other(me)]; if (BOT) names[other(me)] = CPU.name; $('who').hidden = $('make').hidden = true; $('table').hidden = false; $('themN').textContent = names[other(me)]; $('themN').classList.toggle('long', names[other(me)].length > 9); if (!D3 && window.TABLE3D && !/[&#]flat=1/.test(location.hash)) D3 = TABLE3D($('table'), { hit: o => { noise(o.heavy ? 'slam' : 'place'); buzz(o.heavy ? 28 : 9); } }); size();
  if (window.POWERUI && window.PW) PU = POWERUI({ $, me: () => me, T: () => T, names: () => names, G: () => G, D3: () => D3, mem, tell, noise, load, buzz, wake, shake, can, said, card: k => els.get('c' + k), shout: t => shout(t, -1, '#ffe08a'), ash: L => { for (const k of L) { const e = els.get('c' + k); if (e) e.remove(); els.delete('c' + k); if (D3) D3.drop(k); el('c' + k, k).fresh = false; } },   /* burned cards do not fly to the pile, they are gone: they come back lying in it */ color: c => NAME[c].toLowerCase(), put: N => T.put(N), redraw: () => draw_(T.S, T.S), quiet: () => { hint = ''; }, calm: () => LOOK.calm.matches });
  $('table').classList.add('wait'); T = BOT ? CPU.table(me, { state: onState }) : await table(secret, me, { state: onState, event: onEvent, peer: h => { peerHere = h; if (h) { agreed = ''; gap = 4000; toldAt = 0; } status(); }, old: o => { if (o !== peerOld) { peerOld = o; status(); } }, stale: () => { stale = true; status(); }, line: u => { if (u !== lineUp) { lineUp = u; lineAt = Date.now(); } status(); } });
  if (BOT) CPU.company($('table'), secret, me, partner, 'cards.html', $('cpuT'));
  $('table').classList.remove('wait'); if (T.S) onState(T.S); else { draw_(null); first = false; } setTimeout(() => { for (const n of ['cards/win.webp', 'cards/lose.webp', 'cards/winA.webp', 'cards/loseA.webp', 'cards/matN.webp', 'nr.jpg', 'ny.jpg', 'ng.jpg', 'nb.jpg', 'nw.jpg', 'nk.jpg', 'cards/matP.webp', 'pk.jpg']) new Image().src = 'art/' + n; }, 3000); status(); window.isaTest = { T, D3, play, trades, draw, pass, can, some, dare, canDare, canKeep, choose, deal, caught, sayIsa, callOpen, copy, CARDS, COLORS, me, keep, wins: () => log };
}
function start() {
  const css = document.createElement('style'); css.textContent = ':root{--stp:0px;--sbp:0px}'; document.head.append(css); const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)'; document.body.append(probe); const safe = () => { const c = getComputedStyle(probe); css.textContent = `:root{--stp:${c.paddingTop};--sbp:${c.paddingBottom}}`; }; safe();
  addEventListener('resize', () => { safe(); if (T) { size(); draw_(T.S); } });
  if (location.hash.length < 4 && mem.get('isa.link')) history.replaceState(null, '', '#' + mem.get('isa.link'));
  const q = new URLSearchParams(location.hash.slice(1)); secret = q.get('t') || ''; names = [q.get('a') || 'Player one', q.get('b') || 'Player two'].map(s => s.slice(0, 14));
  if (secret.length < 12) { $('make').hidden = false; return; }
  if (!KID || !mem.get('isa.link')) mem.set('isa.link', location.hash.slice(1)); const s = mem.get('isa.seat.' + secret) ?? (q.get('ask') ? null : WHOSE); if (s === '0' || s === '1') return sit(+s);
  $('p0').textContent = names[0]; $('p1').textContent = names[1]; $('p0').onclick = () => { wake(); sit(0); }; $('p1').onclick = () => { wake(); sit(1); }; $('who').hidden = false;
}
$('makeform').onsubmit = e => { e.preventDefault(); const a = $('n0').value.trim(), b = $('n1').value.trim(); if (!a || !b) return; secret = [...crypto.getRandomValues(new Uint8Array(20))].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join(''); names = [a, b]; const h = new URLSearchParams({ t: secret, a, b }).toString(); history.replaceState(null, '', '#' + h); mem.set('isa.link', h); wake(); sit(0); };
$('haveB').onclick = () => { $('haveB').hidden = true; $('makeform').hidden = true; $('haveform').hidden = false; $('have').focus(); };
$('haveform').onsubmit = e => { e.preventDefault(); const h = $('have').value.split('#')[1]; if (h && new URLSearchParams(h).get('t')) { location.hash = h; } else $('have').value = ''; };
addEventListener('hashchange', () => location.reload());
// the newest page: ask the site itself (not a stored copy) which build is live, and load it if this page is older. At most once per build, so it can never loop
const BUILD = +(document.querySelector('meta[name="isa-build"]') || {}).content || 0; let askedAt = 0;
function newest() { if (Date.now() - askedAt < 300000) return; askedAt = Date.now(); fetch('./?b=' + askedAt, { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => { const m = /name="isa-build" content="(\d+)"/.exec(t), n = m ? +m[1] : 0, have = +(/[?&]u=(\d+)/.exec(location.search) || [])[1] || 0; if (n > BUILD && n > have) location.replace(location.pathname + '?u=' + n + (BOT ? '&cpu=1' : '') + location.hash); }).catch(() => {}); }
newest(); document.addEventListener('visibilitychange', () => { if (!document.hidden) newest(); if (R) film(); });
start();
}
