// kr_app.js  puts Karera! together: who we are (from the link), loading the parts, playing every move step by step on both phones, and what a finger does.
// KR rules, KRT the table on two phones, KRS the 3D board, KRP pawns and die, KRA sound, KRU the screens. A part that is missing or cannot run gets a simple stand-in (FLAT)
(() => {
const U = KRU, $ = U.$, nap = ms => new Promise(r => setTimeout(r, ms)), mem = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
let secret = '', pair = ['', ''], me = 0, you = '', V = null, here = false, again = false, stage = null, pieces = null, READY = false, O = { mode: 0, len: 0, easy: true, bots: true, team: 0 }; try { Object.assign(O, JSON.parse(mem.get('karera.o'))); } catch (e) {} O.mode = +/[?&]cpu=1/.test(location.search);   // "vs computer" in the game room opens the race on this phone alone
const snd = (n, x) => { try { window.KRA && KRA.play(n, x); } catch (e) {} }, buzz = ms => { try { if (navigator.vibrate && mem.get('isa.sound') !== '0') navigator.vibrate(ms); } catch (e) {} }, names = () => KRT.names.map((n, q) => alone() && q === opp() ? 'Computer' : n), NAME = q => names()[q], N = q => q === me ? 'You' : U.safe(NAME(q)), M = q => q === me ? 'you' : U.safe(NAME(q)), alone = () => !!KRT.isSolo, opp = () => (me + 2) % 4,
  TEAMS = () => !!window.KR && !!KR.mates, own = m => m.owner ?? me, won = (S, q) => KR.won ? KR.won(S, q) : S.win === q, whose = q => q === me ? 'your' : U.safe(NAME(q)) + '’s', both = (S, q) => KR.homes(S, q) + KR.homes(S, (q + 2) % 4);   // teams only when the loaded rules know them

// ---- who is holding this phone: the same link and the same memory as every game in the room
function begin() {
  if (location.hash.length < 4 && mem.get('isa.link')) history.replaceState(null, '', '#' + mem.get('isa.link'));
  const q = new URLSearchParams(location.hash.slice(1)); secret = q.get('t') || ''; pair = [q.get('a') || 'Player one', q.get('b') || 'Player two'].map(s => s.slice(0, 14));
  if (secret.length < 12) return location.replace('./' + location.hash);
  if (!KID || !mem.get('isa.link')) mem.set('isa.link', location.hash.slice(1)); const s = mem.get('isa.seat.' + secret) ?? (q.get('ask') ? null : WHOSE); if (s === '0' || s === '1') return sit(+s);
  $('cover').classList.add('gone'); for (const i of [0, 1]) { const b = $('p' + i); b.innerHTML = `<span class="tok s${i * 2}">${U.safe(pair[i][0])}</span><span>${U.safe(pair[i])}</span>`; b.onclick = () => { $('who').hidden = true; $('cover').classList.remove('gone'); sit(i); }; } $('who').hidden = false;
}

// ---- loading. Rules and table must come; everything else may be missing. Asked for with the page's build number, so a phone never plays with parts of an older build
const part = (f, tries = 3) => new Promise(done => { const go = n => { const s = document.createElement('script'); s.dataset.part = 1; s.async = false; s.src = f + '?' + BUILD + (n ? '.' + n : ''); s.onload = () => done(true); s.onerror = () => { s.remove(); if (n + 1 < tries) setTimeout(() => go(n + 1), 350 * (n + 1)); else done(false); }; document.head.append(s); }; go(0); });
const tries = () => { const n = +(sessionStorage.getItem('kr.again') || 0); sessionStorage.setItem('kr.again', n + 1); return n < 4; };   // weak internet: ask for the page again a few times, then say so
async function sit(i) {
  me = i * 2; you = pair[1 - i]; mem.set('isa.seat.' + secret, String(i)); document.body.classList.toggle('seat1', i === 1); window.bell && bell.start(); let k = .1; const step = x => U.load(k = Math.max(k, x)); step(.15);
  const must = [part('kr_rules.js', 6), part('kr_table.js', 6)], rest = [part('kr_bot.js', 4), part('kr_stage.js'), part('kr_pieces.js'), part('kr_sound.js', 2)]; if ((await Promise.all(must)).includes(false)) { if (tries()) location.reload(); else $('cover').classList.add('lost'); return; }
  $('game').hidden = false; await Promise.all(rest); step(.45); await board(); step(.85); READY = true;
  await KRT.open({ secret, me: i, names: pair, onTable, onPeer(h) { here = h; if (h) { ask(); share(); tell(); } else { setBusy(false); clearTimeout(askT); older = false; } far(); idle(); lobby(); }, onLine() {}, onEvent(m) { if (m.t === 'build') { clearTimeout(askT); if (m.q) KRT.say({ t: 'build', n: BUILD }); if (older) { older = false; idle(); lobby(); } wants(+m.n || 0); if (want && +m.n >= want) urgent = true; renew(); } else heard(m); }, onStale() { urgent = true; newest(true); }, onReady: lobby });
  if (O.mode === 1) KRT.solo(true); if (here) tell(); if (KRT.S && !V) onTable(KRT.S, null); if (!V) lobby(); step(1); backAt = Date.now(); newest(); sessionStorage.removeItem('kr.again');
}
const SIDEWAYS = matchMedia('(min-width: 700px) and (min-height: 600px) and (orientation: landscape)');   // a tablet or a computer: the board takes the whole height, the players stand beside it (wide.css)
const far = () => U.live(alone() ? null : here), pads = () => { const c = getComputedStyle($('top')), d = getComputedStyle($('dock')); const up = parseFloat(c.top) + 66; return SIDEWAYS.matches ? { top: 12, bottom: 12, left: 12, right: innerWidth - $('top').offsetLeft + 12, seats: up } : { top: up, bottom: parseFloat(d.bottom) + $('dock').offsetHeight + 46, left: 0, right: 0, seats: up }; };
const fit = () => { const r = $('dieB').getBoundingClientRect(); if (window.KRS) KRS.dieAt = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; stage && stage.size(innerWidth, innerHeight, pads()); const a = stage && stage.screen('y' + (me + 1) % 4 + '_0'); $('bots').style.top = pads().seats + 'px'; };
async function board() {
  try { if (!window.KRS || /[&#]flat=1/.test(location.hash)) throw new Error('no stage'); KRS.PV = BUILD; try { KRS.size(innerWidth, innerHeight, pads()); } catch (e) {} await KRS.init($('sea')); stage = KRS; } catch (e) { if (window.KRS) console.log('stage: ' + e.message); stage = FLAT; FLAT.show(); }
  fit(); stage.view(me); try { if (!window.KRP || stage === FLAT) throw new Error('no pieces'); KRP.on = moment; await KRP.init(KRS); pieces = KRP; } catch (e) { if (window.KRP && stage !== FLAT) console.log('pieces: ' + e.message); pieces = FLAT; FLAT.show(); }
}
let final = false; const moment = (n, x) => { if (n !== 'home' || !final) snd(n, x); if (n === 'bump') buzz([14, 30, 22]); else if (n === 'home') buzz(18); };

// ---- the stand-in: a flat board and round pawns in HTML, with the same calls as KRS and KRP
const FLAT = (() => {
  let S = null, side = 0, quick = false, own = {}; const E = {}, P = {}, yd = [], t = ms => nap(quick ? ms / 3 : ms), box = () => $('flat'), rot = ([c, r]) => side === 2 ? [14 - c, 14 - r] : [c, r];
  const at = id => { if (stage && stage !== FLAT) return stage.screen(id); const p = pads(), w = Math.min(innerWidth - p.left - p.right - 8, innerHeight - p.top - p.bottom), u = w / 15, [c, r] = rot(KR.GRID[id]), top = p.top + (innerHeight - p.top - p.bottom - w) / 2; return { x: p.left + (innerWidth - p.left - p.right - w) / 2 + (c + .5) * u, y: top + (r + .5) * u, r: u / 2 }; };
  const put = (q, i, id) => { const a = at(id), e = P[q + '_' + i], z = a.r * 1.7, k = (i - 1.5) * 3 * (/^[yh]/.test(id) ? id[0] === 'h' ? 3 : 0 : 1); e.style.cssText = `left:${a.x - z / 2 + k}px;top:${a.y - z / 2}px;width:${z}px;height:${z}px`; };
  const F = { flat: true, show() { box().hidden = false; if (stage === FLAT && !yd.length) { for (const q of [0, 1, 2, 3]) { yd[q] = U.el('div', 'yd s' + q); box().append(yd[q]); } for (const id in KR.GRID) { if (id[0] === 'y') continue; E[id] = U.el('div', 'q' + (id[0] !== 't' ? ' col s' + id[1] : KR.SAFE.has(id) ? +id.slice(1) % 13 ? ' star' : ' col s' + +id.slice(1) / 13 : '')); box().append(E[id]); } } this.lay(); },
    lay() { for (const id in E) { const a = at(id); E[id].style.cssText = `left:${a.x - a.r}px;top:${a.y - a.r}px;width:${a.r * 2}px;height:${a.r * 2}px`; } yd.forEach((e, q) => { const a = at(`y${q}_0`), b = at(`y${q}_3`), r = a.r * 6; e.style.cssText = `left:${(a.x + b.x) / 2 - r}px;top:${(a.y + b.y) / 2 - r}px;width:${r * 2}px;height:${r * 2}px`; }); if (S) this.sync(S); }, size() { this.lay(); }, view(q) { side = q; }, screen: at,
    mark(ids, kind) { if (kind === 'off') { for (const id in E) E[id].classList.remove('path', 'land', 'bump'); return; } for (const id of ids) E[id] && E[id].classList.add(kind); }, turn(q) { yd.forEach((e, i) => e.classList.toggle('glow', i === q)); }, shake() { box().animate([{ transform: 'translate(3px,2px)' }, { transform: 'translate(-3px,-1px)' }, { transform: 'none' }], 160); },
    sync(T) { S = T; for (const k in P) { const [q, i] = k.split('_'); if (T.pos[q][i] === undefined) { P[k].remove(); delete P[k]; } } T.pos.forEach((L, q) => L.forEach((w, i) => { if (!P[q + '_' + i]) box().append(P[q + '_' + i] = U.el('i', 'pn s' + q)); put(q, i, KR.where(T, q, i)); })); },
    async roll() { snd('dice'); await t(700); }, can(L) { for (const k in P) P[k].classList.remove('can'); for (const x of L || []) P[x.seat + '_' + x.piece]?.classList.add('can'); }, pick(x, y) { let best = null, d = 30; for (const k in P) { const r = P[k].getBoundingClientRect(), m = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y) - (P[k].classList.contains('can') ? 6 : 0); if (m < d) { d = m; best = { seat: +k[0], piece: +k[2] }; } } return best; }, lift() {},
    async hop(q, i, ids) { for (const id of ids) { put(q, i, id); await t(130); snd('hop'); } }, async bump(q, i) { put(q, i, `y${q}_${i}`); snd('bump'); F.shake(); await t(500); }, async home() { snd('home'); await t(300); }, cheer() {}, fast(v) { quick = v; }, skip() {} }; return F;
})();

// ---- playing a move. Every new table waits in a line; its steps are shown one after the other, the same on both phones
let line = [], running = 0, quick = false, story = '', off = 0, sent = 0;
const rest = ms => nap(quick ? ms / 3.5 : ms), limit = (p, ms) => Promise.race([Promise.resolve(p).catch(e => console.error(e)), nap(ms)]), call = (f, ...a) => { try { return pieces[f] ? pieces[f](...a) : null; } catch (e) { console.error(e); return null; } }, clear = () => { stage.mark([], 'off'); call('can', []); call('lift', null); };
function onTable(S, before) {
  if (!READY) return; if (!S) { V = null; line = []; off++; running = 0; call('skip'); return lobby(); } const next = before && S.v === before.v + 1 && (S.g === before.g || S.ev.k === 'new');
  if (!next || document.hidden || line.length > 4 || !V) { if (!before || S.g !== before.g || S.win < 0) again = false; return jump(S); }
  again = false; line.push(S); if (!running) run(); else if (line.length > 1) hurry();
}
const jump = S => { line = []; off++; running = 0; call('skip'); set(S); }, hurry = () => { quick = true; call('fast', true); };
async function run() {
  const my = ++off; running = my; clear(); clearTimeout(auto); quick = false; call('fast', false);
  while (line.length && my === off) { const S = line.shift(); if (S.ev.k === 'new') { fresh(S); await rest(500); if (my !== off) return; continue; } try { await show(S, my); } catch (e) { console.error(e); } if (my !== off) return; V = S; bars(S); }
  if (my !== off) return; running = 0; quick = false; call('fast', false); if (V.ev.s.some(e => e.t === 'turn') && renew(true)) return; set(V, true);
}
// everything at once, without movement: after a reload, after being away, and as a check after every move
function set(S, kept) {
  V = S; $('start').hidden = true; U.players(me, S.seats, names(), S.pieces, S.teams); far(); call('sync', S); bars(S); if (!kept) { story = ''; U.thrown(false); if (S.die) U.die($('dieC'), S.die); }
  if (S.win >= 0) finish(S, kept); else { $('end').hidden = true; if (window.KRA) KRA.music(true); idle(); }
}
function fresh(S) { story = ''; if (busy && !alone()) KRT.say({ t: 'wait', g: S.g }); set(S); U.banner(S.turn === me ? 'You start!' : `${NAME(S.turn)} starts`); snd('turn'); }
function bars(S) { for (const q of S.seats) U.home(q, KR.homes(S, q), S.teams && `${both(S, q)}/${2 * S.pieces}`); const t = S.win < 0 ? S.turn : -1; U.turn(t); stage.turn(t); }
const say = h => { story = h; U.cap(h); }, add = h => say(story + h);

async function show(S, my) {
  const live = () => my === off, P = S.ev.seat; U.roll(false);   // P = who rolled; a step's seat is whose piece it is
  for (const e of S.ev.s) { if (!live()) return; const q = e.seat, I = q === me;
    switch (e.t) {
      case 'roll': { if (I) U.thrown(true); say(`${N(q)} rolled…`); await limit(call('roll', q, e.n), 2200); if (!live()) return; if (I) { U.die($('dieC'), e.n); U.thrown(false); } else U.last(q, e.n); if (e.n === 6 && pieces.flat) snd('six'); const c = middle(); U.pop(c.x, c.y, e.n); say(`${N(q)} rolled <b>${e.n}</b>`); await rest(e.n === 6 ? 200 : 90); break; }
      case 'three': add('. Three sixes in a row, the turn passes'); await rest(1000); break;
      case 'pass': add(I ? V.pos[S.teams && KR.homes(V, me) === V.pieces ? opp() : me].every(w => w < 0 || w === KR.K.home) ? `. No move, you need a six${S.easy ? ' or a one' : ''}` : '. No move with that' : ', no move'); snd('pass'); await rest(I ? 1100 : 620); break;
      case 'out': await limit(call('hop', q, e.piece, e.ids), 1500); if (pieces.flat) snd('out'); add(`${story ? ',' : N(P)} brought ${e.by === undefined ? 'a' : whose(q)} piece out`); break;
      case 'hop': if (!story) say(`${N(P)} rolled <b>${e.ids.length}</b>`); if (e.by !== undefined) add(`, moved ${whose(q)} piece`); await limit(call('hop', q, e.piece, e.ids), 2600); break;
      case 'bump': { const L = S.ev.s.filter(b => b.t === 'bump'); if (L[0] !== e) break; const c = stage.screen(e.at); U.pop(c.x, c.y - 30, 'Bump!'); add(', bumped ' + [...new Set(L.map(b => b.seat))].map(s => { const n = L.filter(b => b.seat === s).length; return n < 2 ? M(s) : `${['two', 'three', 'four'][n - 2]} of ${s === me ? 'your' : M(s) + '’s'} pieces`; }).join(' and ')); if (!pieces.flat) stage.shake(1); await limit(Promise.all(L.map(b => call('bump', b.seat, b.piece, b.at))), 1500); break; }
      case 'safe': snd('safe'); break;
      case 'home': final = S.win >= 0; call('home', q, e.piece); U.home(q, e.count); if (S.teams) for (const x of [q, (q + 2) % 4]) U.home(x, KR.homes(S, x), `${both(S, x)}/${2 * S.pieces}`); if (S.teams) add(`, ${both(S, q)} of ${2 * S.pieces} are home`); else add(`, ${e.count === S.pieces ? 'all pieces are' : e.count === 1 ? 'one piece is' : e.count + ' pieces are'} home`); await rest(650); break;
      case 'done': add('. The race goes on'); await rest(700); break;
      case 'again': add(`. ${I ? 'Roll' : 'Rolls'} again`); await rest(120); break;
      case 'turn': U.turn(q); stage.turn(q); if (I) { snd('turn'); buzz(10); } await rest(P === me && !I ? 420 : 60); break;
      case 'leave': say(`${N(q)} left the race`); await rest(600); break;
      case 'over': if (e.win >= 0 && e.why !== 'left') { snd(won(S, me) ? 'win' : 'lose'); U.banner(title(S), 2600); await limit(Promise.all((e.team || [e.win]).map(w => call('cheer', w))), 2600); } break;
    } }
}
const middle = () => { const a = stage.screen('h0'), b = stage.screen('h2'); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };

// ---- standing still: what may I do now
let auto = 0; const CAN = () => V && V.win < 0 && !running && V === KRT.S ? KR.can(V, me) : [], send = m => { if (running) return; clearTimeout(auto); clear(); KRT.send(m); };
function idle() {
  if (!V || running || V.win >= 0 || again) return; clearTimeout(auto); clear(); const C = CAN(), t = V.turn; U.turn(t); stage.turn(t);
  if (t !== me) { U.roll(false); const cpu = V.cpu[t], w = cpu || alone() || (here && !busy && !older) ? '' : here && older ? `${U.safe(you)}’s phone is getting the new version. The race waits` : `${U.safe(you)} is ${here ? 'playing the computer' : 'away now'}. The race waits`; U.cap(w || (V.ev.seat === t && story) || (V.ev.seat === me && story ? `${story}. ` : '') + `${U.safe(NAME(t))}’s turn`); if (V.cpu[t]) KRT.cpu(); return; }
  if (!C.length) return; if (C[0].t === 'roll') { U.roll(true, V.die || undefined); const mine = V.ev.seat === me && V.ev.s.some(e => e.t === 'again'); const help = V.teams && KR.homes(V, me) === V.pieces ? `, roll for ${M(opp())}` : ', tap the die'; U.cap(mine ? story || '<b>Roll again</b>, tap the die' : (story && V.ev.seat !== me ? story + '. ' : '') + '<b>Your turn</b>' + help); return; }
  U.roll(false, V.die); const one = KR.only(V, me); trail(one); if (one) { call('can', [{ seat: own(one), piece: one.piece }]); auto = setTimeout(() => send(one), 420); return; }
  call('can', C.map(m => ({ seat: own(m), piece: m.piece }))); U.cap(`You rolled <b>${V.die}</b>. Tap ${own(C[0]) === me ? 'a piece to move it' : 'one of ' + whose(own(C[0])) + ' pieces'}`);
}
function trail(m) { stage.mark([], 'off'); if (!m) return; stage.mark(m.ids.slice(0, -1), 'path'); stage.mark([m.to], m.bump.length ? 'bump' : 'land'); }
// a finger on a piece: it rises and its way lights up; let go and it runs. Slide away to change your mind
const near = (x, y, q) => { let b = null, d = 26; V.pos[q].forEach((w, i) => { const a = stage.screen(KR.where(V, q, i)), k = Math.hypot(a.x - x, a.y - y); if (k < d) { d = k; b = { seat: q, piece: i }; } }); return b; };   // a piece of mine that cannot move now: a word why
let held = null, hintT = 0; const game = $('game'), hint = t => { U.cap(t); clearTimeout(hintT); hintT = setTimeout(() => { if (!running && !held) idle(); }, 2600); };
game.addEventListener('pointerdown', e => {
  if (running) return hurry(); if (e.target.closest('button, .sheet')) return; const C = CAN(); if (!C.length || C[0].t !== 'move' || !pieces.pick) return; const mine = own(C[0]), p = pieces.pick(e.clientX, e.clientY) || near(e.clientX, e.clientY, mine); if (p && p.seat === me && mine !== me) return hint(`Yours are all home. Now move ${whose(mine)}`); if (!p || p.seat !== mine) return; const from = KR.where(V, mine, p.piece), m = C.find(m => m.piece === p.piece) || C.find(m => m.from === from); if (!m) { const w = V.pos[mine][p.piece]; hint(w < 0 ? `Only a six${V.easy ? ' or a one' : ''} brings a piece out` : w === KR.K.home ? 'This one is home already' : `Too far, this piece has only ${KR.K.home - w} to go`); return; }
  clearTimeout(auto); held = { m, x: e.clientX, y: e.clientY }; snd('tap'); trail(m); call('lift', { seat: mine, piece: m.piece });
});
addEventListener('pointermove', e => { if (held && Math.hypot(e.clientX - held.x, e.clientY - held.y) > 46) { held = null; idle(); } });
addEventListener('pointerup', () => { const h = held; held = null; if (h) send(h.m); }); addEventListener('pointercancel', () => { if (held) { held = null; idle(); } });
// the die: a tap, or a flick towards the board
let flick = null; const throwIt = () => { const C = CAN(); if (C.length && C[0].t === 'roll') { U.roll(false); send(C[0]); } }; $('dieB').addEventListener('pointerdown', e => { flick = { x: e.clientX, y: e.clientY }; $('dieB').setPointerCapture(e.pointerId); }); $('dieB').addEventListener('pointerup', () => { if (flick) throwIt(); flick = null; }); $('dieB').addEventListener('pointercancel', () => { flick = null; }); $('dieB').onclick = e => { if (!e.detail) throwIt(); };

// ---- before and after a race
const keep = () => { mem.set('karera.o', JSON.stringify(O)); const a = new URLSearchParams(location.search); if (O.mode) a.set('cpu', 1); else a.delete('cpu'); history.replaceState(null, '', location.pathname + (String(a) && '?' + a) + location.hash); };   // the address says who plays, so a page that loads again stays there
// what one of you picks on the Start screen shows on both phones: the newest tap counts. Who plays (the other one or the computer) stays each phone's own
const share = () => KRT.say({ t: 'pick', at: O.at || 0, len: O.len, easy: O.easy, bots: O.bots, team: O.team || 0 });
// one of you is busy with the computer: the other phone says so, and a new race of you two knocks on this one. Said again and again, so a lost word does no harm
let busy = false, busyT = 0, left = 0, knocked = 0; const tell = () => KRT.say({ t: 'solo', on: alone() });
let older = false, askT = 0; const ask = (n = 0) => { clearTimeout(askT); KRT.say({ t: 'build', n: BUILD, q: 1 }); askT = setTimeout(() => { if (!here) return; if (n > 1 && !older) { older = true; if (READY) { idle(); lobby(); } } ask(n + 1); }, n > 2 ? 9000 : 3000); };
const setBusy = x => { clearTimeout(busyT); if (x) busyT = setTimeout(setBusy, 22000, false); if (x === busy) return; busy = x; if (READY) { idle(); lobby(); } };
setInterval(() => { if (READY && window.KRT && here && alone() && !document.hidden) tell(); }, 8000);
function heard(m) {
  if (m.t === 'pick') { const at = +m.at || 0, mineAt = O.at || 0; if (at > mineAt || (at === mineAt && me === 2)) { Object.assign(O, { at, len: m.len ? 1 : 0, easy: !!m.easy, bots: !!m.bots, team: m.team ? 1 : 0 }); keep(); lobby(); } }
  else if (m.t === 'solo') { setBusy(!!m.on); if (m.on && !alone() && KRT.S && KRT.S.win < 0) KRT.say({ t: 'wait', g: KRT.S.g }); }
  else if (m.t === 'wait' && alone() && m.g !== left && m.g !== knocked) { knocked = m.g; snd('turn'); U.knock(`${you} started a race with you`, 'Join', () => { snd('tap'); swap(0); }); }
}
function swap(mode) { if (!alone()) left = KRT.S && KRT.S.win < 0 ? KRT.S.g : 0; U.knock(); $('menu').hidden = true; O.mode = mode; keep(); V = null; again = false; KRT.solo(mode === 1); tell(); if (!V) lobby(); }
function lobby() {
  if (!READY || !window.KRT || running || (V && !again)) return; const go = f => v => { snd('tap'); f(v); keep(); lobby(); }, both2 = f => go(v => { f(v); O.at = Date.now(); if (O.mode === 0) share(); });
  U.start({ modes: [[`With ${U.safe(you)}`, here ? older ? 'gets the new version' : busy ? 'plays the computer now' : 'is here now' : 'is away now'], ['The computer', 'just you']], mode: O.mode, setMode: go(i => { O.mode = i; }), lens: [['Quick', 'two pieces each'], ['Normal', 'four pieces each']], len: O.len, setLen: both2(i => { O.len = i; }), easy: O.easy, easyT: 'One piece is already on its way', setEasy: both2(() => { O.easy = !O.easy; }), bots: O.bots, botsT: O.mode ? 'All four colours race' : 'More bumps. Only you two can win', setBots: both2(() => { O.bots = !O.bots; }), team: TEAMS() && O.mode === 0 ? +!!O.team : -1, setTeam: both2(i => { O.team = i; }), go: O.mode ? 'Start the race' : 'Start for both of you', ready: O.mode === 1 || KRT.ready !== false,
    start() { snd('tap'); begin2(); } }); $('end').hidden = true;
}
const opts = () => TEAMS() && O.team && O.mode === 0 ? { pieces: O.len ? 4 : 2, easy: O.easy, teams: true } : ({ pieces: O.len ? 4 : 2, easy: O.easy, computers: O.bots, keep: O.bots && O.mode === 0 });
function begin2() { again = false; U.knock(); if (alone() !== (O.mode === 1)) { if (!alone()) left = 0; V = null; KRT.solo(O.mode === 1); tell(); if (V && V.win < 0) return; again = false; } if (!KRT.start(opts())) { again = !!V; lobby(); } }
const title = S => S.teams ? won(S, me) ? 'You two win!' : 'The computers win!' : S.win === me ? 'You win!' : `${NAME(S.win)} wins!`;
function finish(S, moved) {
  if (again) return; U.roll(false); clear(); U.cap(''); if (window.KRA) KRA.music(false); if (moved && S.why === 'left') { snd(won(S, me) ? 'win' : 'lose'); U.banner(title(S)); }
  const loser = S.teams ? S.ev.seat : S.win === me ? opp() : me, all = S.pieces === 2 ? 'four' : 'eight'; setTimeout(() => { if (V !== S || again) return; newest(); setTimeout(renew, 1500); U.end({ left: S.why === 'left', win: S.win, me, names: names(), title: title(S), team: S.teams ? [S.win % 2, S.win % 2 + 2] : null, seats: S.teams ? [me, opp(), 1, 3] : S.seats, why: S.why === 'left' ? `${loser === me ? 'You' : NAME(loser)} left the race` : S.teams ? won(S, me) ? `All ${all} pieces home, together` : `They brought all ${all} pieces home first` : `${S.win === me ? 'You brought' : NAME(S.win) + ' brought'} all ${S.pieces === 2 ? 'two' : 'four'} pieces home ${S.keep ? 'before ' + (loser === me ? 'you' : NAME(loser)) : 'first'}`.replace('all two', 'both'), st: S.st.map(s => ({ rolls: s.n, bumps: s.bump, bumped: s.lost, run: s.run })), again() { snd('tap'); KRT.start({ pieces: S.pieces, easy: S.easy, ...(S.teams ? { teams: true } : { keep: S.keep, computers: S.seats.length > 2 }) }); }, other() { snd('tap'); O.mode = alone() ? 1 : 0; again = true; lobby(); }, room }); }, moved ? S.why === 'left' ? 1600 : 300 : 0);
}
const room = () => { location.href = './' + location.hash; };

// ---- the menu and the small things
const WIN = 'The first with all pieces home wins.', RUN = 'The first of you two with all pieces home wins. The computers cannot win your race.';
$('menuB').onclick = () => { snd('tap'); $('sure').hidden = true; $('menu').querySelector('.list').hidden = false; $('leaveB').hidden = !V || V.win >= 0; $('leaveS').textContent = window.KRT && alone() ? 'Ends this race' : 'Ends it for both of you'; const on = mem.get('isa.sound') !== '0'; $('soundB').ariaChecked = String(on); LOOK.draw($('soundB').querySelector('svg'), on ? 'sound' : 'mute'); $('modeT').textContent = window.KRT && alone() ? `Race with ${you}` : 'Play the computer'; $('modeS').textContent = window.KRT && alone() ? (here ? `${you} is here now` : `${you} is away now`) : `The race with ${you} waits`; $('menu').hidden = false; };
$('soundB').onclick = () => { const on = mem.get('isa.sound') === '0'; mem.set('isa.sound', on ? '1' : '0'); $('soundB').ariaChecked = String(on); LOOK.draw($('soundB').querySelector('svg'), on ? 'sound' : 'mute'); if (window.KRA) KRA.refresh(); snd('tap'); };
const rules = () => { $('menu').hidden = true; U.how(['Roll a six to bring a piece out. With Easy start a one works too.', 'Run once around the board, clockwise.', 'Land on another colour and bump it back to its yard.', 'On a star or a start square nobody can bump you.', 'Turn into your own lane. The last step needs the exact number.', (!$('start').hidden ? opts() : V || {}).teams ? 'You two win together and never bump each other. Yours all home? Move your partner’s.' : !$('start').hidden ? O.mode === 0 && O.bots ? RUN : WIN : V && V.keep ? RUN : WIN]); $('how').hidden = false; }; $('howB').onclick = rules; $('ruleB').onclick = () => { snd('tap'); rules(); };
$('leaveB').onclick = () => { $('menu').querySelector('.list').hidden = true; $('sureT').textContent = V.teams ? 'Give up this race for both of you? The computers win it.' : alone() ? 'End this race?' : `End this race for both of you? ${you} wins it.`; $('sure').hidden = false; }; $('stayB').onclick = () => { $('menu').hidden = true; }; $('quitB').onclick = () => { $('menu').hidden = true; KRT.leave(); };
$('modeB').onclick = () => { snd('tap'); swap(alone() ? 0 : 1); };
$('toRoomB').onclick = $('homeB').onclick = room;
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { if (!stage) return; fit(); if (stage !== FLAT && pieces === FLAT) FLAT.lay(); idle(); }, 120); });
let wl; const awake = async () => { try { if (!document.hidden && navigator.wakeLock) wl = await navigator.wakeLock.request('screen'); } catch (e) {} }; awake();
document.addEventListener('visibilitychange', () => { if (document.hidden) return; backAt = Date.now(); awake(); newest(); renew(); if (READY && window.KRT && KRT.S && (running || V !== KRT.S)) jump(KRT.S); });
const BUILD = +(document.querySelector('meta[name="isa-build"]') || {}).content || 0;
// ---- a newer build. Never in the middle of a race: only on the Start and end screens, right after opening the page or coming back to it (nothing touched yet), or, when the other phone already has it, at the moment a turn passes
let askedAt = 0, want = 0, urgent = false, backAt = 0, leaving = false; const wants = n => { const have = +(/[?&]u=(\d+)(?:[&#]|$)/.exec(location.search) || [])[1] || 0; if (n > BUILD && n > have && n > want) want = n; };
function newest(now) { if (!now && Date.now() - askedAt < 300000) return; askedAt = Date.now(); fetch('./?b=' + askedAt, { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => { const m = /name="isa-build" content="(\d+)"/.exec(t); wants(m ? +m[1] : 0); renew(); }).catch(() => {}); }
function renew(passed) {
  if (!want || leaving || !READY || document.hidden || running || held) return false; const quiet = !$('start').hidden || !$('end').hidden; if (!quiet && !(backAt && Date.now() - backAt < 3000) && !(passed && urgent)) return false;
  leaving = true; READY = false; clearTimeout(auto); const e = U.el('div', '', 'Updating…'); e.id = 'upd'; e.style.cssText = 'position:absolute;z-index:95;inset:0;display:grid;place-items:center;font-size:24px;font-weight:700;color:#fff;background:rgba(4,26,31,.78)'; document.body.append(e); e.animate([{ opacity: 0 }, { opacity: 1 }], 250); setTimeout(() => location.replace(location.pathname + '?u=' + want + (O.mode ? '&cpu=1' : '') + location.hash), 1000); return true;
}
addEventListener('pointerdown', () => { backAt = 0; }, true);
addEventListener('hashchange', () => location.reload());
window.krTest = { get V() { return V; }, get still() { return READY && !running && !!V && V === KRT.S; }, get me() { return me; }, get can() { return CAN(); }, get stage() { return stage && (stage.flat ? 'flat' : '3d'); }, get pieces() { return pieces && (pieces.flat ? 'flat' : '3d'); }, newest, get want() { return want; }, at: (i, q = me) => stage.screen(KR.where(V, q, i)), pick: (x, y) => pieces.pick(x, y), FLAT };
$('retryB').onclick = () => { sessionStorage.removeItem('kr.again'); location.reload(); };
begin();
})();
