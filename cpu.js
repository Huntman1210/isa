// cpu.js  the computer as the other player: cards.html?cpu=1 is a table on this phone alone (for the puzzles: buo_cpu.js). It never looks at your cards: when it thinks ahead it deals the hidden ones anew
{
const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, web = typeof window !== 'undefined';
// how fast it is with Isa!, how often it forgets, how long it thinks (ms), how often it does not see that you forgot, how often it challenges a +4
const LEVEL = [{ name: 'Easy', isa: [2300, 4600], forget: .4, catch: [5200, 8500], miss: .5, think: [1200, 2400], dare: .06 }, { name: 'Normal', isa: [1100, 2400], forget: .08, catch: [3000, 5000], miss: .1, think: [900, 1900], dare: .14 }, { name: 'Hard', isa: [650, 1250], forget: 0, catch: [1800, 2800], miss: 0, think: [700, 1400], dare: .2 }];
const level = () => { const n = +(get('isa.cpu.level') ?? 1); return n === 0 || n === 2 ? n : 1; };

// ---- the three games without powers: a sensible simple player
function plain(S, me, rnd = Math.random) {
  const C = CARDS, you = 1 - me, hand = S.hands[me], theirs = S.hands[you].length, m = S.m, few = theirs <= 3, n = { r: 0, y: 0, g: 0, b: 0 }; for (const k of hand) if (n[C[k].c] !== undefined) n[C[k].c]++;
  const best = Object.keys(n).sort((a, b) => n[b] - n[a])[0], own = hand.some(k => C[k].c === S.color); if (S.ask === me) return choose(S, me, best);
  const again = v => ['skip', 'rev', 'every'].includes(v) || (m === 2 && ['skip2', '+2', '+4'].includes(v)), goesOn = hand.filter(k => again(C[k].v)).length, gain = hand.length - 1 - theirs;   // cards after which it is my turn once more; how many cards a trade would take off me
  const value = k => {
    const { c, v } = C[k]; if (hand.length > 1 && trades(S, k)) return gain > 0 ? 3 + gain : (m === 2 ? -3 : n[c] * .5 - .5);
    if (m === 2) return again(v) ? (few || goesOn >= hand.length - 1 ? 4 : .8) + (v[0] === '+' ? .5 : 0) : v === 't2' ? (few ? 3 : .6) : 0;
    const wild = c === 'w', plus = v[0] === '+' || v === 'r4', sign = !/^\d$/.test(v); return (wild ? -6 : 0) + (wild && plus ? (few ? 9 : -2) : 0) + (!wild && sign ? (few ? 4 : .6) : 0) + (n[c] || 0) * .5;
  };
  let k = -1, top = -1e9; for (const x of hand) if (can(S, me, x) && !(C[x].v === '+4' && m === 0 && !S.pend && own)) { const y = value(x) + rnd(); if (y > top) { top = y; k = x; } }
  if (k >= 0) return play(S, me, k, C[k].c === 'w' ? best : undefined, false, gain > 0); return S.drew >= 0 ? pass(S, me) : draw(S, me);
}
const simple = (S, me, rnd) => S.pw ? PWBRAIN(S, me, rnd) : plain(S, me, rnd);
// everything it could do now: [what it leads to, given a table]
function options(S, me) {
  const C = CARDS, hand = S.hands[me], own = hand.some(k => C[k].c === S.color), n = { r: 0, y: 0, g: 0, b: 0 }; for (const k of hand) if (n[C[k].c] !== undefined) n[C[k].c]++; const cols = Object.keys(n).filter(c => n[c]).sort((a, b) => n[b] - n[a]).slice(0, 2); if (!cols.length) cols.push('r');
  if (S.ask === me) return cols.map(c => G => (G.pw ? PW.color : choose)(G, me, c)); const O = [], seen = new Set();
  for (const k of hand) {
    if (!(S.pw ? PW.canPlay(S, me, k) : can(S, me, k)) || (C[k].v === '+4' && S.m !== 1 && S.m !== 2 && !S.pend && own)) continue; const same = C[k].c + C[k].v; if (seen.has(same)) continue; seen.add(same);
    const wild = C[k].c === 'w' && C[k].v !== 'roul', tr = !S.pw && hand.length > 1 && trades(S, k); for (const c of wild ? cols : [undefined]) for (const t of tr ? [true, false] : [undefined]) O.push(G => S.pw ? PW.play(G, me, k, c) : play(G, me, k, c, false, t));
  }
  if (S.pw && PW.ready(S, me)) O.push(G => PW.use(G, me, PWBRAIN.args(G, me)));
  if (S.drew >= 0) { if (S.pw ? PW.pass(S, me) : pass(S, me)) O.push(G => (G.pw ? PW.pass : pass)(G, me)); } else if (!O.length || S.pend) O.push(G => (G.pw ? PW.draw : draw)(G, me)); return O;
}
function guess(S, me) {   // the same table with other hidden cards: what I cannot see is dealt anew
  S = copy(S); const q = 1 - me, n = S.hands[q].length, ice = S.pw ? S.pw.ice[q].map(k => S.hands[q].indexOf(k)) : [], all = shuffle([...S.hands[q], ...S.deck]); S.hands[q] = all.slice(0, n); S.deck = all.slice(n); if (S.pw) S.pw.ice[q] = ice.map(i => S.hands[q][i]); return S;
}
function finish_(S, me) { let i = 0; while (S.win < 0 && i++ < 160) { const N = simple(S, S.ask >= 0 ? S.ask : S.turn, Math.random); if (!N) break; S = N; } return S.win < 0 ? .5 + (S.hands[1 - me].length - S.hands[me].length) * .01 : S.win === me ? 1 : 0; }
// Hard: every possible move is played to the end in its head, over and over with other hidden cards, and the one that wins most often is taken. In small bites, so the table keeps moving
function deep(S, me, ms, bite = 7) {
  const O = options(S, me); if (O.length < 2) return Promise.resolve(O.length ? O[0](S) : null); const sum = O.map(() => 0); let n = 0, spent = 0;
  const one = () => { const G = guess(S, me); O.forEach((f, i) => { const N = f(copy(G)); sum[i] += N ? finish_(N, me) : -1; }); n++; };
  return new Promise(done => { const go = () => { const t = performance.now(); do one(); while (performance.now() - t < bite); spent += performance.now() - t; if (spent < ms && n < 90) return setTimeout(go, 0); const i = sum.indexOf(Math.max(...sum)); done(O[i](S)); }; go(); });
}
function easy(S, me) {   // plays any card that fits half of the time, and often forgets that it has a power
  if (S.pw && !S.pw.id[me]) return simple(S, me); if (Math.random() < .5) { const O = options(S, me); if (O.length) return O[Math.floor(Math.random() * O.length)](S); } return S.pw && Math.random() < .5 ? PWBRAIN.move(S, me) : simple(S, me);
}
async function move(S, me, l, ms = 260) {
  if (S.pw && !S.pw.id[me]) return simple(S, me); if (!S.pw && S.m === 0 && S.ask < 0 && canDare(S, me) && Math.random() < LEVEL[l].dare) return dare(S, me);
  const N = l === 0 ? easy(S, me) : l === 2 ? await deep(S, me, ms) : simple(S, me); return N || simple(S, me);
}

// ---- the table on this phone. The same handle as table() in net.js: S, put(N), say(m); and shown(ms): the screen shows the last change, ms until it has come to rest
function table_(me, on) {
  const key = 'isa.cpu.cards.' + me, bot = 1 - me, r = ([a, b]) => a + Math.random() * (b - a); let S = null, timer = 0; try { S = modern(JSON.parse(get(key))); if (!S || !Array.isArray(S.hands) || typeof S.v !== 'number') S = null; } catch (e) { S = null; }
  const put = (N, w = me) => { if (!N) return; N.w = w; N.x = VERSION; N.uid = Math.random().toString(36).slice(2, 10); const b = S; S = N; set(key, JSON.stringify(S)); clearTimeout(timer); on.state(S, b); };
  function shown(rest = 0) {
    clearTimeout(timer); if (!S || S.win >= 0) return; const L = LEVEL[level()], v = S.v, g = S.g, at = (ms, f) => { timer = setTimeout(() => { if (S.v === v && S.g === g) f(); }, rest + ms); };
    const go = ms => { if (S.pw && !S.pw.id[bot]) return at(ms + 500, () => put(simple(S, bot), bot)); if (S.pw && !S.pw.id[me]) return; if ((S.ask >= 0 ? S.ask : S.turn) !== bot) return; at(ms, async () => { const N = await move(S, bot, level()); if (S.v === v && S.g === g) put(N, bot); }); };
    if (S.risk[bot]) return at(r(L.isa), () => { if (Math.random() < L.forget) { S.risk[me] || go(700); } else put(sayIsa(S, bot), bot); });   // it has one card left and has to tap Isa! like everybody
    if (S.risk[me]) return at(r(L.catch), () => { if (Math.random() < L.miss) go(500); else put(caught(S, me), bot); });   // you have one card left: it waits a moment for your tap
    go(r(L.think));
  }
  return { get S() { return S; }, put, shown, say(m) { if (!S) return; if (m.t === 'isa' && S.risk[me]) put(sayIsa(S, me)); if (m.t === 'catch' && S.risk[bot]) put(caught(S, bot)); if (m.t === 'set' && m.what === 'stack' && S.stack !== !!m.on) put(change(S, 'stack', m.on)); if (m.t === 'pw' && S.pw && m.gid === S.gid) put(PW.choose(S, me, m.id)); } };
}
// ---- for every game: the switch Easy, Normal, Hard, and one line when the other player comes to the games. For the other phone I am online then, like in the game room
function levels(box, changed) { const show = () => [...box.children].forEach((b, i) => b.setAttribute('aria-pressed', i === level())); box.append(...LEVEL.map((l, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = l.name; b.onclick = () => { API.set(i); show(); if (changed) changed(); }; return b; })); show(); return show; }
function company(host, secret, me, who, page, row) {
  const e = document.createElement('a'), s = document.createElement('small'); if (row) row.append(s); let near = false, t; e.id = 'come'; e.className = 'btn over'; e.href = page + location.hash; e.innerHTML = '<i class="dot"></i><span></span>'; e.lastChild.textContent = `${who} is online. Play together`; host.append(e);
  lobby(secret, me, to => { const on = Object.values(to).some(Boolean); s.textContent = on ? 'is online now' : ''; clearTimeout(t); if (on && !near) e.classList.add('on'); if (on) t = setTimeout(() => e.classList.remove('on'), 9000); else e.classList.remove('on'); near = on; }, { cards: '', buo: 'buo', karera: 'karera', ...(KID ? { mo: 'mo' } : { tahanan: 'tahanan' }) }, bell.note);
}
const API = { on: web && /[?&]cpu=1/.test(location.search), name: 'Computer', LEVEL: LEVEL.map(l => l.name), level, set: n => set('isa.cpu.level', String(n)), levels, company, table: table_, move, simple, easy, deep, options, guess };
if (web) window.CPU = API; else module.exports = API;
}
