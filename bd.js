// bd.js  the shared engine of the three board games (Akin!, Tamis!, Biyahe!): who holds this phone, the table on all phones, the line of moves, the buttons,
// computer players, the start, the end and the menu. A game hands in one object G (ak_game.js, tm_game.js, by_game.js): it knows its rules and words. bd_stage.js draws the board.
window.BD = G => {
const $ = id => document.getElementById(id), nap = ms => new Promise(r => setTimeout(r, ms)), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }, safe = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), mem = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const SOLO = /[?&]cpu=1/.test(location.search), V0 = '?' + (window.BD_V || 1), snd = n => { try { window.AKA && AKA.play(n); } catch (e) {} }, keep = k => `${G.id}.${k}`;
let secret = '', names = [], me = 0, V = null, here = false, READY = false, again = false, T = null, stage = null, extra = +(mem.get(keep('extra')) ?? 0), mind = mem.get(keep('mind')) || 'normal', len = +(mem.get(keep('len')) ?? 1);
// words: N(1) "You" / "Kim", M(1) "you" / "Kim", his(1) "your" / "Kim’s", does(1, 'pay', 'pays')
const N = p => p === me ? 'You' : safe(names[p]), M = p => p === me ? 'you' : safe(names[p]), his = p => p === me ? 'your' : safe(names[p]) + '’s', does = (p, a, b) => p === me ? a : b, over = S => !!S && !!G.done(S);

// ---- who we are (from the link), then the parts of the game one by one
function begin() {
  if (location.hash.length < 4 && mem.get('isa.link')) history.replaceState(null, '', '#' + mem.get('isa.link'));
  const q = new URLSearchParams(location.hash.slice(1)); secret = q.get('t') || ''; names = [q.get('a') || 'Player one', q.get('b') || 'Player two'].map(s => s.slice(0, 14)); if (secret.length < 12) return location.replace('./' + location.hash);
  mem.set('isa.link', location.hash.slice(1)); const s = mem.get('isa.seat.' + secret) ?? (q.get('ask') ? null : WHOSE); if (s === '0' || s === '1') return sit(+s);
  $('cover').classList.add('gone'); for (const i of [0, 1]) { const b = $('p' + i); b.textContent = names[i]; b.onclick = () => { $('who').hidden = true; $('cover').classList.remove('gone'); sit(i); }; } $('who').hidden = false;
}
const part = (f, tries = 3) => new Promise(done => { const go = n => { const s = document.createElement('script'); s.dataset.part = 1; s.async = false; s.src = f + V0 + (n ? '.' + n : ''); s.onload = () => done(true); s.onerror = () => { s.remove(); if (n + 1 < tries) setTimeout(() => go(n + 1), 350 * (n + 1)); else done(false); }; document.head.append(s); }; go(0); }), load = k => { document.querySelector('.bar u').style.transform = `scaleX(${k})`; if (k >= 1) $('cover').classList.add('gone'); };
async function sit(seat) {
  me = seat; mem.set('isa.seat.' + secret, String(me)); for (let p = 2; p < 4; p++) names[p] = 'PC ' + (SOLO ? p : p - 1); if (SOLO) names[1 - me] = 'Computer'; document.body.classList.toggle('seat1', me === 1); window.bell && bell.start(); load(.2);
  const got = await Promise.all([...G.parts.map(f => part(f, 6)), part('ak_sound.js', 2)]); if (got.slice(0, -1).includes(false)) { const n = +(sessionStorage.getItem('bd.again') || 0); sessionStorage.setItem('bd.again', n + 1); if (n < 4) location.reload(); else $('cover').classList.add('lost'); return; }
  $('game').hidden = false; load(.45); T = G.table(); stage = STAGE($('stage'), G, X); await Promise.race([stage.ready, nap(9000)]); load(.85); READY = true;
  await T.open({ secret, me, names, solo: SOLO, onTable, onPeer(h) { here = h; top(); idle(); lobby(); }, onLine() {}, onEvent() {}, onStale() { note('Getting the newest version of the game', 8000); }, onPicks: lobby, onReady: lobby });
  if (T.S && !V) onTable(T.S, null); if (!V) lobby(); load(1); newest(); sessionStorage.removeItem('bd.again');
}

// ---- playing a move: every new table waits in a line and its steps are shown one after the other, the same on all phones. A tap makes it quick
let line = [], running = 0, off = 0, quick = false, fast = 1, story = '';
const X = { get me() { return me; }, get V() { return V; }, get solo() { return SOLO; }, get here() { return here; }, get quick() { return quick; }, get speed() { return (quick ? 3.2 : 1) * fast; }, $, el, safe, nap, snd, N, M, his, does, names: p => names[p], rest: ms => nap((quick ? ms / 3.2 : ms) / fast), live: my => my === off, say(h) { story = h; cap(h); }, add(h) { X.say(story + h); }, banner, note, purse, plus, sheet, coins: (p, n) => { const b = $('purse' + p); if (b) b.querySelector('em').textContent = n; }, tap(i) { if (V && !running && G.place) G.place(V, i, X); }, get stage() { return stage; }, img: n => `art/bd/${n}.webp${V0}` };
const cap = h => { $('cap').innerHTML = h; };
function onTable(S, before) {
  if (!READY) return; const next = before && S.v === before.v + 1 && (S.g === before.g || (S.ev && S.ev.k === 'new')); again = false;
  if (!next || document.hidden || line.length > 3 || !V) { line = []; off++; running = 0; set(S); return; } line.push(S); if (!running) run();
}
async function run() {
  const my = ++off; running = my; quick = false; $('acts').innerHTML = ''; stage.reach([]);
  while (line.length && my === off) {
    const S = line.shift(); if (S.ev.k === 'new') { V = S; $('end').hidden = $('start').hidden = true; set(S, true); running = my; banner(S.turn === me ? 'You start' : `${names[S.turn]} starts`); snd('turn'); await X.rest(700); continue; }
    try { for (const e of S.ev.s) { if (my !== off) return; if (e.t === 'turn') await turn(e, S); else if (e.t === 'end') await X.rest(500); else await G.step(e, S, X, my); } } catch (e) { console.error(e); } if (my !== off) return; V = S; top(); stage.show(G.view(S, X));
  }
  if (my !== off) return; running = 0; quick = false; set(V, true);
}
async function turn(e, S) { const was = V ? V.turn : -1; top(e.p); if (e.p === me && was !== me) { snd('turn'); if (!document.body.classList.contains('table')) banner('Your turn'); } await X.rest(e.p === me ? 380 : 160); }
function set(S, kept) { V = S; if (SOLO) names[1 - me] = G.seats(S) > 2 ? 'PC 1' : 'Computer'; $('start').hidden = true; if (!kept) story = ''; top(); stage.show(G.view(S, X), !kept); if (window.AKA) AKA.music(!over(S)); if (!over(S)) { $('end').hidden = true; idle(); } else finish(S, kept); }

// ---- the top: whose turn, and what everybody has
function top(p = V ? V.turn : -1) {
  if (!V) return; const n = G.seats(V), end = over(V), t = $('turn'), away = !SOLO && !end && p === 1 - me && !here; t.textContent = end ? 'Game over' : p === me ? 'Your turn' : away ? `${names[p]} is away` : `${names[p]}’s turn`; t.className = p === me && !end ? 'mine' : ''; $('clock').textContent = end || !G.clock ? '' : G.clock(V, X); const st = $('strip'); st.hidden = !G.strip || end; if (G.strip && !end) { const h = G.strip(V, X); if (st.dataset.h !== h) { st.dataset.h = h; st.innerHTML = h; } } const box = $('purses'); box.className = n > 2 ? 'many' : '';
  if (box.children.length !== n) { box.innerHTML = ''; for (let k = 0; k < n; k++) { const q = (k + me) % n, b = el('button', 'purse s' + q, `<i></i><span>${q === me ? 'You' : safe(names[q])}</span><b></b><em></em>`); b.id = 'purse' + q; b.onclick = () => V && note(G.about(V, q, X), 4200); box.append(b); } }
  for (let q = 0; q < n; q++) { const b = $('purse' + q); b.querySelector('b').textContent = G.purse(V, q); b.querySelector('em').textContent = G.coins ? G.coins(V, q) : ''; b.classList.toggle('turn', !end && q === p); b.classList.toggle('me', q === me); b.classList.toggle('on', q === me || SOLO || q > 1 || here); }
}
function purse(p, n) { const b = $('purse' + p); if (stage && stage.coins) stage.coins(p, n); if (!b) return; const o = b.querySelector('b'); if (o.textContent !== String(n)) { o.textContent = n; b.classList.remove('beat'); void b.offsetWidth; b.classList.add('beat'); } }
function plus(p, t) { const b = $('purse' + p); if (!b) return; const r = b.getBoundingClientRect(), f = el('div', 'fly' + (/^[-−]/.test(t) ? ' less' : ''), t); f.style.left = r.left + r.width / 2 + 'px'; const up = new Set([...$('over').querySelectorAll(`.fly[data-p="${p}"]`)].map(x => +x.dataset.n)); let n = 0; while (up.has(n)) n++; f.dataset.p = p; f.dataset.n = n; f.style.top = r.bottom + 6 + n * 28 + 'px'; $('over').append(f); f.animate([{ opacity: 0, transform: 'translate(-50%, 18px) scale(.8)' }, { opacity: 1, transform: 'translate(-50%, 0)', offset: .2 }, { opacity: 1, transform: 'translate(-50%, 0)', offset: .75 }, { opacity: 0, transform: 'translate(-50%, -10px)' }], quick ? 700 : 1500).onfinish = () => f.remove(); }

// ---- what I can do now: buttons (or cards) below, and places on the board that can be tapped
let cpuT = 0; const mine = () => !!V && !running && !over(V) && G.legal(V, me).length > 0;
function send(m) { $('acts').innerHTML = ''; stage.reach([]); snd('tap'); if (!G.send(m)) idle(); }
function idle() {
  clearTimeout(cpuT); if (!V || running || over(V) || !READY) return; const p = V.turn, bot = SOLO ? p !== me : p > 1, A = $('acts'); A.innerHTML = ''; A.className = '';
  if (bot) cpuT = setTimeout(() => { if (!running && !document.hidden && V && V === T.S) G.cpu(V); }, (me === 0 || SOLO ? 700 : here ? 6000 : 3200) / fast);   // the phone of seat 0 plays the computer; the other one steps in when nothing comes
  if (!mine()) { stage.reach([]); cap(story || (bot || here || SOLO ? '' : 'The game waits until the other phone is back')); return; }
  const Q = G.ask(V, X); cap([story, Q.t].filter(Boolean).map(t => `<span>${t}</span>`).join('')); A.className = Q.cls || ''; const stops = [];
  for (const o of Q.o) { const b = el('button', 'act ' + (o.c || ''), o.h || `<b>${o.t}</b>${o.s ? `<small>${o.s}</small>` : ''}`); b.disabled = !!o.off; b.onclick = () => (o.f ? (snd('tap'), o.f()) : send(o.m)); if (o.stop !== undefined) stops.push({ i: o.stop, f: b.onclick, k: o.k, el: b }); A.append(b); }
  stage.reach(stops.concat((Q.stops || []).map(s => ({ ...s, f: () => send(s.m) }))), Q);
}

// ---- before a game
function seg(box, L, now, f) { box.innerHTML = ''; L.forEach(([t, s], i) => { const b = el('button', '', t + (s ? `<small>${s}</small>` : '')); b.setAttribute('role', 'radio'); b.ariaChecked = String(i === now); b.onclick = () => { snd('tap'); f(i); lobby(); }; box.append(b); }); }
function lobby() {
  if (!READY || !T || running || (V && !again)) return; const K = G.tokens(), th = T.picks[1 - me]; let my = T.picks[me]; if (!my) { my = K.find((k, i) => i >= me * 2 && k !== th); T.pick(my); }
  $('start').hidden = false; $('end').hidden = true; $('withT').textContent = SOLO ? 'Against the computer' : here ? `${names[1 - me]} is here` : `${names[1 - me]} is away. You can start, the game waits`; $('withT').parentElement.classList.toggle('on', SOLO || here); $('toks').innerHTML = '';
  for (const k of K) { const b = el('button', !SOLO && th === k && my !== k ? 'theirs' : '', G.piece(k, X)); b.setAttribute('role', 'radio'); b.ariaLabel = k; b.ariaChecked = String(my === k); b.onclick = () => { snd('tap'); T.pick(k); lobby(); }; $('toks').append(b); }
  $('manyH').hidden = $('many').hidden = !G.many; if (G.many) seg($('many'), SOLO ? [['1', 'computer'], ['2', 'computers'], ['3', 'computers']] : [['Just us', 'two players'], ['+1', 'computer'], ['+2', 'computers']], extra, i => { extra = i; mem.set(keep('extra'), i); });
  $('longH').hidden = $('long').hidden = !G.lengths; if (G.lengths) seg($('long'), G.lengths(), len, i => { len = i; mem.set(keep('len'), i); });
  const cp = G.minds && (SOLO || (G.many && extra > 0)), D = ['easy', 'normal', 'hard']; $('hardH').hidden = $('hard').hidden = !cp; if (cp) seg($('hard'), [['Easy'], ['Normal'], ['Hard']], D.indexOf(mind), i => { mind = D[i]; mem.set(keep('mind'), mind); });
  $('goB').disabled = !T.ready; $('goB').textContent = T.ready ? 'Start the game' : 'Looking for your game'; $('goB').onclick = () => { const n = G.many ? 2 + extra : 2; if (T.start({ length: len, seats: n, mind: [...Array(n).keys()].map(p => (SOLO ? p !== me : p > 1) ? mind : null) })) snd('buy'); };
}
// ---- and after it
function finish(S, moved) {
  if (again) return; $('acts').innerHTML = ''; stage.reach([]); cap(story); const D = G.done(S), w = D.win, won = w === me || (w < 0 && D.tie.includes(me)); if (moved) { snd(won ? 'win' : 'lose'); stage.party(w); }
  setTimeout(() => {
    if (V !== S || again) return; $('endT').textContent = w < 0 ? 'A tie' : w === me ? 'You win' : `${names[w]} wins`; $('endS').textContent = D.why === 'left' ? `${D.left === me ? 'You' : names[D.left]} left the game` : G.end(S, X); $('rank').innerHTML = '';
    for (const p of [...Array(G.seats(S)).keys()].sort((a, b) => (b === w) - (a === w) || G.score(S, b) - G.score(S, a))) $('rank').append(el('div', `r s${p}${p === w ? ' w' : ''}`, `<i></i><span>${N(p)}<small>${G.sum(S, p, X)}</small></span><b>${G.score(S, p)}</b>`));
    $('againB').onclick = () => { snd('tap'); again = true; lobby(); }; $('roomB').onclick = room; $('end').hidden = false;
  }, moved ? 2200 : 0);
}
const room = () => { location.href = './' + location.hash; };

// ---- the menu and the small things
let nt; function note(t, ms = 2600) { const n = $('note'); n.innerHTML = t; n.hidden = false; clearTimeout(nt); nt = setTimeout(() => { n.hidden = true; }, ms); } function banner(t) { const b = $('banner'); b.textContent = t; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }
function sheet(t, h) { $('infoT').textContent = t; $('infoB').innerHTML = h; $('info').hidden = false; }
$('strip').onclick = () => { if (V && G.info) { snd('tap'); G.info(V, X); } };
for (const id of ['menu', 'how', 'info']) { const v = $(id), o = () => { v.hidden = true; }; LOOK.sheet(v, o); v.querySelector('.x').onclick = o; }
$('menuB').onclick = () => { snd('tap'); $('sure').hidden = true; $('menu').querySelector('.list').hidden = false; $('leaveB').hidden = !V || over(V); const s = mem.get('isa.sound') !== '0'; $('soundB').ariaChecked = String(s); LOOK.draw($('soundB').querySelector('svg'), s ? 'sound' : 'mute'); $('menu').hidden = false; };
$('soundB').onclick = () => { const on = mem.get('isa.sound') === '0'; mem.set('isa.sound', on ? '1' : '0'); $('soundB').ariaChecked = String(on); LOOK.draw($('soundB').querySelector('svg'), on ? 'sound' : 'mute'); if (window.AKA) AKA.refresh(); snd('tap'); };
$('howB').onclick = () => { $('menu').hidden = true; const L = $('howL'); if (!L.children.length) for (const t of G.how()) L.append(el('li', '', t)); $('how').hidden = false; };
$('leaveB').onclick = () => { $('menu').querySelector('.list').hidden = true; $('sureT').textContent = SOLO ? 'End this game?' : 'End this game for both of you?'; $('sure').hidden = false; }; $('stayB').onclick = () => { $('menu').hidden = true; }; $('quitB').onclick = () => { $('menu').hidden = true; T.leave(); }; $('toRoomB').onclick = $('homeB').onclick = room;
$('game').addEventListener('pointerdown', () => { if (running) quick = true; }); let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { if (READY) { stage.fit(); if (V) { stage.show(G.view(V, X), true); if (!running) idle(); } } }, 120); });
const awake = async () => { try { if (!document.hidden && navigator.wakeLock) await navigator.wakeLock.request('screen'); } catch (e) {} }; awake();
document.addEventListener('visibilitychange', () => { if (document.hidden) return; awake(); newest(); if (READY && T && T.S && (running || V !== T.S)) { line = []; off++; running = 0; set(T.S); } else idle(); });
const BUILD = +(document.querySelector('meta[name="isa-build"]') || {}).content || 0; let askedAt = 0; function newest() { if (Date.now() - askedAt < 300000) return; askedAt = Date.now(); fetch('./?b=' + askedAt, { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => { const m = /name="isa-build" content="(\d+)"/.exec(t), n = m ? +m[1] : 0, have = +(/[?&]u=(\d+)/.exec(location.search) || [])[1] || 0; if (n > BUILD && n > have) location.replace(location.pathname + '?u=' + n + (SOLO ? '&cpu=1' : '') + location.hash); }).catch(() => {}); }
addEventListener('hashchange', () => location.reload()); $('retryB').onclick = () => { sessionStorage.removeItem('bd.again'); location.reload(); };
window.bdTest = { set fast(n) { fast = n; }, get V() { return V; }, get still() { return READY && !running && !!V && V === T.S; }, get me() { return me; }, get mine() { return mine(); }, G, get stage() { return stage; }, idle };
begin();
};
