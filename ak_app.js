// ak_app.js  puts Akin! together: who we are (from the link), loading the parts, playing every move step by step on both phones, and what the buttons do.
// AK rules, AKT the table on two phones, AKS the 3D sea and islands, AKP tokens, dice, houses and coins, AKA sound, AKU the screens. A part that is missing or cannot run gets a simple stand-in (FLAT)
(() => {
const U = AKU, $ = U.$, nap = ms => new Promise(r => setTimeout(r, ms)), mem = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
let secret = '', names = ['', ''], me = 0, you = '', V = null, here = false, lineUp = false, again = false, len = +(mem.get('akin.len') ?? 0), stage = null, pieces = null, READY = false;
const N = p => p === me ? 'You' : names[p], M = p => p === me ? 'you' : U.safe(names[p]), his = n => n + '’s', snd = n => { try { window.AKA && AKA.play(n); } catch (e) {} };

// ---- who is holding this phone: the same link and the same memory as every game in the room
const SOLO = /[?&]cpu=1/.test(location.search); let cpuT = 0;
function begin() {
  if (location.hash.length < 4 && mem.get('isa.link')) history.replaceState(null, '', '#' + mem.get('isa.link'));
  const q = new URLSearchParams(location.hash.slice(1)); secret = q.get('t') || ''; names = [q.get('a') || 'Player one', q.get('b') || 'Player two'].map(s => s.slice(0, 14));
  if (secret.length < 12) return location.replace('./' + location.hash);
  mem.set('isa.link', location.hash.slice(1)); const s = mem.get('isa.seat.' + secret) ?? (q.get('ask') ? null : WHOSE); if (s === '0' || s === '1') return sit(+s);
  $('cover').classList.add('gone'); for (const i of [0, 1]) { const b = $('p' + i); b.innerHTML = `<span class="tok s${i}">${U.safe(names[i][0])}</span><span>${U.safe(names[i])}</span>`; b.onclick = () => { $('who').hidden = true; $('cover').classList.remove('gone'); sit(i); }; } $('who').hidden = false;
}

// ---- loading. Rules and table must come; everything else may be missing
const part = (f, tries = 3) => new Promise(done => { const go = n => { const s = document.createElement('script'); s.dataset.part = 1; s.async = false; s.src = f + '?' + (window.AK_V || 1) + (n ? '.' + n : ''); s.onload = () => done(true); s.onerror = () => { s.remove(); if (n + 1 < tries) setTimeout(() => go(n + 1), 350 * (n + 1)); else done(false); }; document.head.append(s); }; go(0); });
const n0 = () => { const n = +(sessionStorage.getItem('ak.again') || 0); sessionStorage.setItem('ak.again', n + 1); return n < 4; };   // weak internet: ask for the page again a few times, then say so
async function sit(seat) {
  me = seat; if (SOLO) names[1 - me] = 'Computer'; you = names[1 - me]; mem.set('isa.seat.' + secret, String(me)); document.body.classList.toggle('seat1', me === 1); window.bell && bell.start(); let k = .1; const step = x => U.load(k = Math.max(k, x)); step(.15);
  const must = [part('ak_rules.js', 6), part('ak_table.js', 6)], rest = [part('ak_board.js'), part('ak_sound.js', 2), part('ak_bot.js', 2)]; if ((await Promise.all(must)).includes(false)) { if (n0()) location.reload(); else $('cover').classList.add('lost'); return; }
  $('game').hidden = false; await Promise.all(rest); step(.45); await board(); step(.85); READY = true;
  await AKT.open({ secret, me, names, solo: SOLO, onTable, onPeer(h) { here = h; U.live(h); idle(); lobby(); }, onLine(u) { lineUp = u; }, onEvent() {}, onStale() { U.note('Getting the newest version of the game', 8000); }, onPicks: lobby, onReady: lobby });
  if (AKT.S && !V) onTable(AKT.S, null); if (!V) lobby(); step(1); newest(); sessionStorage.removeItem('ak.again');
}
const pads = () => { const c = getComputedStyle($('top')), d = getComputedStyle($('dock')); return { top: parseFloat(c.top) + 65, bottom: parseFloat(d.bottom) + $('dock').offsetHeight + 6, left: 0, right: 0 }; };
async function board() {
  try { if (!window.AKS) throw 0; AKS.size(innerWidth, innerHeight, pads()); } catch (e) {}
  try { if (!window.AKS || /[&#]flat=1/.test(location.hash)) throw new Error('no stage'); await AKS.init($('sea')); AKS.size(innerWidth, innerHeight, pads()); stage = AKS; } catch (e) { if (window.AKS) console.log('stage: ' + e.message); stage = FLAT; FLAT.show(); }
  try { if (!window.AKP || stage === FLAT) throw new Error('no pieces'); AKP.point = w => w.player === undefined ? { x: innerWidth / 2, y: -20 } : U.purse(w.player); AKP.purse = U.purse; AKP.on = n => snd(n); await AKP.init(AKS); pieces = AKP; AKS.onView = i => { if (V && V.win < 0 && !running) sheet(i); }; AKS.onList = p => { if (V && V.win < 0) owns(p); }; } catch (e) { if (window.AKP && stage !== FLAT) console.log('pieces: ' + e.message); pieces = FLAT; FLAT.show(); }
}

// ---- the stand-in: flat round islands and tokens in HTML, with the same calls as AKS and AKP
const FLAT = (() => {
  let R = null, w = 0, h = 0, P = pads, S = null, quick = false, tok = [], dice, ring = []; const box = () => $('flat'), cell = i => i < 5 ? [i, 0] : i < 13 ? [4, i - 4] : i < 17 ? [16 - i, 8] : [0, 24 - i], t = ms => nap(quick ? ms / 3 : ms);
  const at = i => { if (stage && stage !== FLAT) return stage.screen(i); const p = pads(), [c, r] = cell(i), H = innerHeight - p.top - p.bottom; return { x: innerWidth * (c + .5) / 5, y: p.top + H * (r + .5) / 9, r: 29 }; };
  const put = (e, i, p) => { const a = at(i); e.style.left = a.x + (p ? 11 : -11) + 'px'; e.style.top = a.y - 6 + 'px'; };
  return { flat: true, show() { box().hidden = false; dice = dice || box().appendChild(U.el('div', 'dice')); if (stage === FLAT && !ring.length) ring = AK.STOPS.map((s, i) => { const e = U.el('div', 'st g' + (s.g < 0 ? 'x' : s.g), s.n); box().append(e); return e; }); this.lay(); },
    lay() { ring.forEach((e, i) => { const a = at(i); e.style.left = a.x + 'px'; e.style.top = a.y + 'px'; }); if (S) tok.forEach((e, p) => put(e, S.pos[p], p)); }, size() { this.lay(); }, screen: at, hit: (x, y) => { for (let i = 0; i < 24; i++) { const a = at(i); if (Math.hypot(a.x - x, a.y - y) < 34) return i; } return -1; }, mark() {}, owner(i, p) { if (ring[i]) { ring[i].classList.toggle('own0', p === 0); ring[i].classList.toggle('own1', p === 1); } },
    token(p) { if (!tok[p]) box().append(tok[p] = U.el('i', 'pc s' + p)); }, sync(T) { S = { pos: [...T.pos] }; this.token(0); this.token(1); this.lay(); if (T.d) dice.textContent = T.d.join(' + '); T.b.forEach((b, i) => this.houses(i, b.length)); },
    houses(i, n) { if (ring[i]) { ring[i].querySelector('u')?.remove(); if (n) ring[i].append(U.el('u', '', '▲'.repeat(n))); } }, async roll(a, b) { snd('dice'); for (let k = 0; k < 6; k++) { dice.textContent = `${1 + k * 5 % 6} + ${1 + k * 3 % 6}`; await t(110); } dice.textContent = `${a} + ${b}`; await t(150); },
    async hop(p, path) { for (const i of path) { S.pos[p] = i; put(tok[p], i, p); await t(Math.min(170, 1400 / path.length)); snd('hop'); } }, async build(i, n) { this.houses(i, n); snd('build'); await t(300); }, async coins() { await t(350); snd('coin'); }, pot() {}, cheer() {}, fast(v) { quick = v; }, skip() {}, busy: () => false };
})();

// ---- playing a move. Every new table waits in a line; its steps are shown one after the other, the same on both phones
let line = [], running = 0, quick = false, story = '', off = 0;
const rest = ms => nap(quick ? ms / 3.5 : ms), limit = (p, ms) => Promise.race([Promise.resolve(p).catch(e => console.error(e)), nap(ms)]), call = (f, ...a) => { try { return pieces[f] ? pieces[f](...a) : null; } catch (e) { console.error(e); return null; } };
function onTable(S, before) {
  if (!READY) return; const next = before && S.v === before.v + 1 && (S.g === before.g || S.ev && S.ev.k === 'new'); again = false;
  if (!next || document.hidden || line.length > 2 || !V) { line = []; off++; running = 0; call('skip'); set(S); return; }
  line.push(S); if (!running) run();
}
async function run() {
  const my = ++off; running = my; U.close(); U.halo(); quick = false; call('fast', false);
  while (line.length && my === off) { const S = line.shift(); if (S.ev.k === 'new') { V = S; fresh(S); await rest(300); continue; } try { await show(S, my); } catch (e) { console.error(e); } if (my !== off) return; V = S; bars(S, true); }
  if (my !== off) return; running = 0; quick = false; call('fast', false); set(V, true);
}
// everything at once, without movement: after a reload, after being away, and as a check after every move
function set(S, kept) {
  V = S; $('start').hidden = true; U.players(me, names, S.tok); U.live(here); for (const p of [0, 1]) call('token', p, S.tok[p]); S.own.forEach((o, i) => stage.owner(i, o)); call('sync', S); bars(S, !kept); if (!kept) story = '';
  if (S.win >= 0) finish(S, kept); else { $('end').hidden = true; if (window.AKA) AKA.music(true); idle(); }
}
function fresh(S) { $('end').hidden = $('start').hidden = true; set(S); story = `${N(S.first)} ${S.first === me ? 'go' : 'goes'} first`; idle(); U.banner(S.turn === me ? 'You start!' : `${names[S.turn]} starts`); snd('turn'); }
function bars(S, now) { for (const p of [0, 1]) U.cash(p, S.cash[p], now); call('pot', S.pot); U.turn(S.win < 0 ? S.turn : -1); U.round('Round ' + AK.round(S), S.len === 2 ? 'no limit' : 'of ' + S.lim); }
const say = h => { story = h; U.cap(h); };

async function show(S, my) {
  const p = S.ev.p, I = p === me, live = () => my === off; U.buttons([]); $('deal').hidden = true; let cash = [...V.cash]; const add = h => say(story + h), gone = () => { if (!live()) throw 0; };
  const count = e => { if (!e.cash) return; for (const q of [0, 1]) { const d = e.cash[q] - cash[q]; if (d) { U.plus(q, d); U.cash(q, e.cash[q]); } } cash = [...e.cash]; if (e.pot !== undefined) call('pot', e.pot); };
  const stop = i => `<b>${AK.STOPS[i].n}</b>`, money = n => `<b>${U.num(n)}</b>`; if (S.ev.k !== 'roll') story = '';
  for (const e of S.ev.s) { if (!live()) return; const P = e.p;
    switch (e.t) {
      case 'dice': say(`${N(P)} rolled…`); await limit(call('roll', ...e.d), 2600); if (live()) say(`${N(P)} rolled <b>${e.d[0] + e.d[1]}</b>`); break;
      case 'go': stage.mark(e.from, 'off'); if (e.how === 'sail') { snd('ferry'); say(`${N(P)} sailed to ${stop(e.to)}`); } await limit(call('hop', P, e.path), 3400); if (live() && e.how !== 'sail') add(`, landed on ${stop(e.to)}`); break;
      case 'payday': limit(call('coins', { bank: 1 }, { player: P }, e.n), 1500); add(`, payday ${money(e.n)}`); await rest(420); count(e); await rest(160); break;
      case 'get': limit(call('coins', { bank: 1 }, { player: P }, e.n), 1500); await rest(420); count(e); add(`${story ? ', ' : ''}${story ? M(P) : N(P)} got ${money(e.n)}`); await rest(260); break;
      case 'pay': { const to = e.to === 0 || e.to === 1 ? { player: e.to } : e.to === 'pot' ? { pot: 1 } : e.i !== undefined && e.why !== 'mine' ? { stop: e.i } : { bank: 1 }, self = P === p && story, who = e.to === 0 || e.to === 1 ? ` ${M(e.to)}` : ''; limit(call('coins', { player: P }, to, e.n), 1500);
        if (e.why === 'buy') say(`${N(P)} bought ${stop(e.i)} for ${money(e.n)}`); else if (e.why === 'build') say(`${N(P)} built on ${stop(e.i)}`); else if (e.why === 'mine') say(`Mine! ${N(P)} took ${stop(e.i)}`); else if (e.why === 'sail') say(`${N(P)} paid the fare, ${money(e.n)}`); else add(`${story ? ', ' : ''}${self ? '' : story ? M(P) + ' ' : N(P) + ' '}paid${who} ${money(e.n)}${e.to === 'pot' ? ' into the pot' : ''}`); if (e.why === 'mine') { snd('mine'); U.banner('Mine!'); } await rest(460); count(e); await rest(e.why === 'rent' ? 340 : 100); break; }
      case 'pot': snd('pot'); limit(call('coins', { pot: 1 }, { player: P }, e.n), 1600); U.banner(`+${U.num(e.n)}`); add(`, took the pot: ${money(e.n)}`); await rest(600); count(e); await rest(300); break;
      case 'own': stage.owner(e.i, P); if (e.from < 0) snd('buy'); if (e.whole) { add(`. The whole group! Rent is three times as high`); call('cheer', P); await rest(500); } await rest(220); break;
      case 'built': await limit(call('build', e.i, e.level, P), 1600); say(`${N(P)} built a <b>${AK.LEVELS[e.level]}</b> on ${stop(e.i)}`); break;
      case 'sell': if (e.what === 'level') await limit(call('build', e.i, e.level, P), 1200); else stage.owner(e.i, -1); count(e); say(`${N(P)} had to sell ${e.what === 'level' ? 'a building on ' : ''}${stop(e.i)}`); await rest(450); break;
      case 'card': { const c = AK.CARDS[e.c]; snd('card'); say(`${N(P)} drew a luck card`); await new Promise(r => U.luck({ name: c.n, text: c.lines.join(' '), pic: c.pic, who: `${his(names[P])} card` }, r, I ? 0 : 2600)); story = `${N(P)} drew <b>${c.n}</b>`; U.cap(story); break; }
      case 'nothing': add(', nothing happened'); await rest(400); break;
      case 'half': add(', the next building costs half'); await rest(350); break;
      case 'cannot': add(`, not enough coins to ${e.what === 'sail' ? 'sail' : 'buy it'}`); await rest(500); break;
      case 'storm': snd('storm'); U.banner('Storm!'); add(`, ${M(P)} ${P === me ? 'miss' : 'misses'} the next turn`); await rest(900); break;
      case 'skip': say(`${N(P)} ${P === me ? 'wait' : 'waits'} out the storm`); await rest(700); break;
      case 'again': U.banner('Doubles!'); add('. Doubles, roll again'); await rest(500); break;
      case 'turn': U.turn(P); U.round('Round ' + e.round, S.len === 2 ? 'no limit' : 'of ' + S.lim); if (P !== p || S.ev.s.some(x => x.t === 'skip')) { U.banner(P === me ? 'Your turn' : `${his(names[P])} turn`); if (P === me) snd('turn'); } await rest(120); break;
      case 'broke': U.banner(P === me ? 'You are broke' : `${names[P]} is broke`); await rest(1100); break;
      case 'end': await rest(500); break;
    } } gone();
}

// ---- standing still: what may I do now, and which one thing is it
const mine = m => AKT.send(m) ? snd('tap') : idle(), CAN = () => V && V.win < 0 && !running ? AK.can(V, me) : [];
function idle() {
  if (SOLO) { clearTimeout(cpuT); if (V && !running && V.win < 0 && V.turn !== me) cpuT = setTimeout(() => { if (!running && document.visibilityState !== 'hidden') AKT.cpu(); else idle(); }, V.ph === 'roll' ? 700 : 1300); }
  if (!V || running || V.win >= 0) return; const C = CAN(), has = m => C.find(x => x.m === m), all = m => C.filter(x => x.m === m), i = V.pos[V.turn], s = AK.STOPS[i], B = [];
  for (let k = 0; k < 24; k++) stage.mark(k, 'off'); stage.mark(i, 'here'); U.halo(); deal();
  if (V.turn !== me) { const w = V.ph === 'roll' ? '' : V.ph === 'buy' ? ` is looking at ${s.n}` : V.ph === 'mine' ? ` thinks about taking ${s.n}` : ' picks a place to sail to'; U.buttons([]); U.cap(`${story ? `<span>${story}</span>` : ''}<em>${here ? U.safe(w ? you + w : `${his(you)} turn`) : `${U.safe(you)} is away. The game waits`}</em>`); return; }
  if (has('roll')) { B.push({ t: 'Roll', c: 'main', id: 'rollB', next: true, go: () => mine({ m: 'roll' }) }); const b = all('build'); if (b.length) B.push({ t: 'Build', n: b.length === 1 ? b[0].n : undefined, id: 'buildB', go: () => b.length === 1 ? sheet(b[0].i) : pick(b, 'Tap one of your places to build on it') }); U.cap(story || 'Your turn. Roll the dice'); }
  if (has('buy')) { B.push({ t: 'Buy', n: has('buy').n, c: 'main', id: 'buyB', next: true, go: () => mine(has('buy')) }, { t: 'Skip', id: 'passB', go: () => mine({ m: 'pass' }) }); U.cap(`<b>${s.n}</b> is free. Buy it and ${U.safe(you)} pays you rent here`); }
  if (has('mine')) { const n = has('mine').n, rich = V.cash[me] - n >= 250; B.push({ t: 'Mine!', n, c: 'mine', id: 'mineB', next: rich, go: () => mine(has('mine')) }, { t: 'Skip', id: 'noB', next: !rich, go: () => mine({ m: 'no' }) }); U.cap(`${story}. Shout Mine! to take it over`); }
  if (has('sail')) { const L = all('sail'); B.push({ t: 'Stay here', id: 'stayB2', go: () => mine({ m: 'stay' }) }); mark(L); U.cap(L[0].n ? `Tap a place to sail there. The ride costs ${U.num(L[0].n)}` : 'Tap any place. This ride is free'); }
  U.buttons(B);
}
const mark = L => { for (const m of L) stage.mark(m.i, 'can'); if (stage.flat) U.halo(L.map(m => stage.screen(m.i))); };
function pick(L, t) { mark(L); U.cap(t); }
// the small picture in the middle while somebody decides about a place
function deal() { const D = $('deal'), on = stage.flat && V && V.win < 0 && (V.ph === 'buy' || V.ph === 'mine'); if (!on) { D.hidden = true; return; } const i = V.pos[V.turn], s = AK.STOPS[i]; if (D.dataset.i !== String(i) || D.hidden) { D.dataset.i = i; D.className = 'g' + s.g; U.pic(D.querySelector('img'), `art/ak/p_${s.pic}.webp`); D.querySelector('b').textContent = s.n; D.querySelector('small').textContent = AK.GROUPS[s.g].n; D.querySelector('em').innerHTML = `Rent ${U.num(AK.rentAt(i, 0, false))} to ${U.num(AK.rentAt(i, 3, false))}`; D.onclick = () => sheet(i); D.hidden = false; } }

// ---- the sheet of one island
const TELL = { home: () => [`Everybody starts here. You collect ${U.num(AK.K.payday)} every time you pass.`], luck: () => ['Draw a luck card. Most of them are kind.'], market: () => [`Shopping day: put ${U.num(AK.K.market)} into the Treasure Pot.`], ferry: () => [`Pay ${U.num(AK.K.sail)} and sail to any place you like, or stay on the pier.`], pot: () => ['Land here and take all the coins in the pot.', `In it now: ${U.price(V.pot)}`], storm: () => ['The storm holds you here. You miss your next turn.'] };
function sheet(i) {
  if (!V) return; const s = AK.STOPS[i], C = CAN(), A = [], add = (m, t, c) => { const x = C.find(x => x.m === m && x.i === i); if (x) A.push({ t, n: x.n || undefined, c, id: 'sheet_' + m, go: () => { U.close(); mine(x); } }); }; snd('tap');
  if (s.k !== 'place') return U.place({ name: s.n, group: 'Special stop', pic: s.pic, text: TELL[s.k](), acts: [] });
  const o = V.own[i], l = AK.level(V, i), whole = AK.full(V, i); add('sail', 'Sail here', 'main'); add('build', `Build a ${AK.LEVELS[l + 1]}`, 'main'); add('buy', 'Buy', 'main'); add('mine', 'Mine!', 'main'); const text = [];
  if (whole) text.push(`${o === me ? 'You own' : U.safe(names[o]) + ' owns'} all of ${AK.GROUPS[s.g].n}, so the rent is three times as high.`); else text.push(`Own all three of ${AK.GROUPS[s.g].n} and the rent is three times as high.`);
  if (o === me && l < 3 && !A.length) text.push(`Building a ${AK.LEVELS[l + 1]} costs ${U.price(AK.cost(V, me, i))}, on your turn before you roll.`); else if (o === 1 - me && !AK.safe(V, i)) text.push(`Land here and Mine! takes it over for ${U.price(AK.minePrice(V, i))}.`);
  U.place({ name: s.n, group: AK.GROUPS[s.g].n, g: s.g, pic: s.pic, price: o < 0 ? s.price : 0, owner: o < 0 ? null : { p: o, name: o === me ? 'Yours' : names[o], kind: V.tok[o] }, rents: [0, 1, 2, 3].map(k => AK.rentAt(i, k, whole)), level: o < 0 ? -1 : l, text, acts: A });
}

// ---- everything one player owns: the five groups, so you also see what is still missing
function owns(p) {
  snd('tap'); const L = $('owL'), n = AK.places(V, p).length; L.innerHTML = ''; $('own').className = 'veil s' + p; $('owT').textContent = p === me ? 'Your places' : `${his(names[p])} places`; $('owS').textContent = `${n} of 15 · worth ${U.num(AK.worth(V, p))}`;
  AK.GROUPS.forEach((G, g) => { const I = AK.PLACES.filter(i => AK.STOPS[i].g === g), k = I.filter(i => V.own[i] === p).length, b = U.el('div', 'grp g' + g, `<h4><i></i>${G.n}<small>${k === 3 ? 'All 3! Rent ×3' : k + ' of 3'}</small></h4>`), r = U.el('div', 'row');
    for (const i of I) { const s = AK.STOPS[i], o = V.own[i], l = AK.level(V, i), e = U.el('button', o === p ? 'own' : '', `<img alt="" src="art/ak/b_${s.pic}.webp?3">${l ? `<img class="hs" alt="" src="art/ak/h_${['', 'hut', 'villa', 'resort'][l]}.webp?3">` : ''}<b>${s.n}</b><em>${o < 0 ? 'Free: ' + s.price : o === p ? 'Rent ' + U.num(AK.rent(V, i)) : o === me ? 'Yours' : U.safe(his(names[o]))}</em>`); e.onclick = () => { $('own').hidden = true; sheet(i); }; r.append(e); } b.append(r); L.append(b); });
  $('own').hidden = false;
}

// ---- before and after a game
const LENS = () => AK.LENGTHS.map((l, i) => [l.n, i === 2 ? 'until broke' : AK.K.rounds[i] + ' rounds']);
function lobby() {
  if (!READY || !window.AKT || !AKT.picks || running || (V && !again)) return; const T = U.KINDS, th = AKT.picks[1 - me]; let my = AKT.picks[me]; if (!my) { my = T.find((k, i) => i >= me * 2 && k !== th); AKT.pick(my); }
  U.start({ me, mine: my, theirs: th === my ? null : th, len, lens: LENS(), here, you, pick(k) { snd('tap'); AKT.pick(k); lobby(); }, long(i) { snd('tap'); len = i; mem.set('akin.len', i); lobby(); }, go() { if (AKT.ready === false) return; if (AKT.start({ length: len })) snd('buy'); } });
  $('end').hidden = true; $('goB').disabled = AKT.ready === false; $('goB').textContent = AKT.ready === false ? 'Looking for your game' : 'Start the game';
}
function finish(S, moved) {
  if (again) return; const own = p => AK.places(S, p).reduce((a, i) => a + AK.STOPS[i].price, 0), built = p => AK.worth(S, p) - S.cash[p] - own(p), w = [AK.worth(S, 0), AK.worth(S, 1)], lose = 1 - S.win; U.buttons([]); U.halo(); $('deal').hidden = true; if (window.AKA) AKA.music(false);
  if (moved) { snd(S.win === me || S.win === 2 ? 'win' : 'lose'); if (S.win < 2) call('cheer', S.win); }
  setTimeout(() => { if (V !== S || again) return; U.end({ win: S.win, me, names, kind: S.tok[S.win < 2 ? S.win : me], why: S.why === 'broke' ? `${N(lose)} ran out of coins` : S.why === 'left' ? `${N(lose)} left the game` : `After ${S.lim} rounds, the richer player wins`, sum: [['Coins', ...S.cash], ['Places', own(0), own(1)], ['Buildings', built(0), built(1)], ['Total', ...w]], again() { snd('tap'); again = true; lobby(); }, room }); }, moved ? 1300 : 0);
}
const room = () => { location.href = './' + location.hash; };

// ---- the menu and the small things
$('menuB').onclick = () => { snd('tap'); $('sure').hidden = true; $('menu').querySelector('.list').hidden = false; $('leaveB').hidden = !V || V.win >= 0; $('soundB').ariaChecked = String(mem.get('isa.sound') !== '0'); LOOK.draw($('soundB').querySelector('svg'), mem.get('isa.sound') !== '0' ? 'sound' : 'mute'); $('menu').hidden = false; };
$('soundB').onclick = () => { const on = mem.get('isa.sound') === '0'; mem.set('isa.sound', on ? '1' : '0'); $('soundB').ariaChecked = String(on); LOOK.draw($('soundB').querySelector('svg'), on ? 'sound' : 'mute'); if (window.AKA) AKA.refresh(); snd('tap'); };
$('howB').onclick = () => { $('menu').hidden = true; U.how([['boat', 'art/ak/t_boat.webp', 'Roll the dice and travel around the board.'], ['hut', 'art/ak/p_lemon.webp', 'Land on a free place? Buy it. It gets your color and says Yours. Visitors pay you rent.', 1], ['hut', 'art/ak/h_villa.webp', 'Before you roll, build on your places. The rent goes up a lot.'], ['hut', 'art/ak/p_pearl.webp', 'Own all three of a group and the rent is three times as high. Tap Your places to see what is missing.', 1], ['<b class="shout">Mine!</b>', '', 'On a place without a building, shout Mine! and take it over.'], ['<i class="coin" style="font-size:38px"></i>', '', 'Whoever is worth more at the end wins. Broke means out.']]); $('how').hidden = false; };
$('leaveB').onclick = () => { $('menu').querySelector('.list').hidden = true; $('sureT').textContent = SOLO ? 'End this game? The computer wins it.' : `End this game for both of you? ${you} wins it.`; $('sure').hidden = false; }; $('stayB').onclick = () => { $('menu').hidden = true; }; $('quitB').onclick = () => { $('menu').hidden = true; AKT.leave(); };
$('toRoomB').onclick = $('homeB').onclick = room;
$('roundB').onclick = () => { if (V) U.note(V.len === 2 ? 'The game goes on until one of you is broke' : `After ${V.lim} rounds the richer player wins`); };
for (const [id, f] of [['chipA', 0], ['chipB', 1]]) $(id).onclick = () => { if (V && V.win < 0) owns(f ? 1 - me : me); };
let down = null; const sea = $('game'); sea.addEventListener('pointerdown', e => { if (running) { quick = true; call('fast', true); } down = (($('board') && $('board').contains(e.target) && !e.target.closest('button, .view')) || e.target === $('sea') || $('flat').contains(e.target)) ? { x: e.clientX, y: e.clientY, b: !!running } : null; });
sea.addEventListener('pointerup', e => { const d = down; down = null; if (!d || d.b || running || !V || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14) return; const i = stage.hit(e.clientX, e.clientY); if (stage.touch) stage.touch(i); if (i >= 0) sheet(i); else idle(); });
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { if (!stage) return; stage.size(innerWidth, innerHeight, pads()); if (stage !== FLAT && pieces === FLAT) FLAT.lay(); idle(); }, 120); });
let wl; const awake = async () => { try { if (!document.hidden && navigator.wakeLock) wl = await navigator.wakeLock.request('screen'); } catch (e) {} }; awake();
document.addEventListener('visibilitychange', () => { if (document.hidden) return; awake(); newest(); if (READY && window.AKT && AKT.S && (running || V !== AKT.S)) { line = []; off++; running = 0; U.tapLuck(); call('skip'); set(AKT.S); } });
const BUILD = +(document.querySelector('meta[name="isa-build"]') || {}).content || 0; let askedAt = 0; function newest() { if (Date.now() - askedAt < 300000) return; askedAt = Date.now(); fetch('./?b=' + askedAt, { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => { const m = /name="isa-build" content="(\d+)"/.exec(t), n = m ? +m[1] : 0, have = +(/[?&]u=(\d+)/.exec(location.search) || [])[1] || 0; if (n > BUILD && n > have) location.replace(location.pathname + '?u=' + n + (SOLO ? '&cpu=1' : '') + location.hash); }).catch(() => {}); }
addEventListener('hashchange', () => location.reload());
window.akTest = { get V() { return V; }, get still() { return READY && !running && !!V && V === AKT.S; }, get me() { return me; }, get can() { return CAN(); }, get stage() { return stage && (stage.flat ? 'flat' : '3d'); }, get pieces() { return pieces && (pieces.flat ? 'flat' : '3d'); }, screen: i => stage.screen(i), sheet, FLAT };
$('retryB').onclick = () => { sessionStorage.removeItem('ak.again'); location.reload(); };
begin();
})();
