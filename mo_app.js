// mo_app.js  puts "Mo or Toad" together: who we are (from the link), the start screen, and the way through a game: world, challenge, card, battle, portal, next world.
// Each device decides only about itself (its facts F: round, step, hearts, card, lost battles) and tells the other one (Y). Both read the same rules from MOR
'use strict';
(() => {
const R = MOR, U = MoUI, P = MoPlay, S = MoStage, G = MoGames, V = THREE.Vector3, $ = id => document.getElementById(id), nap = ms => new Promise(r => setTimeout(r, ms)), mem = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const COLOR = ['#2FA8FF', '#FF9A1F'], ROBO = '#35D6A0', snd = P.snd, say = t => { try { MoSound.say(t); } catch (e) {} }, music = n => { try { MoSound.music(n); } catch (e) {} }, STOP = { stop: true };
let secret = '', pair = ['', ''], seat = 0, link = null, here = false, solo = false, F = null, Y = null, run = 0, ready = false, waiting = false, lag = 200, lastFast = 0, saveKey = '', hero = 0, back = null, waitOn = false;
const name = () => pair[seat], other = () => solo ? 'Robo' : pair[1 - seat], colorOf = s => s === seat ? COLOR[seat] : solo ? ROBO : COLOR[1 - seat], crowns = f => f ? Array.from({ length: f.over || 0 }, (_, i) => i).filter(i => !f.lost.includes(i)).length : 0, fresh = w => !!w && !((F && F.g) || '').includes(w);

// ---- who is holding this device: the same link and the same memory as every game in the room
function begin() {
  if (location.hash.length < 4 && mem.get('isa.link')) history.replaceState(null, '', '#' + mem.get('isa.link'));
  const q = new URLSearchParams(location.hash.slice(1)); secret = q.get('t') || ''; const clean = s => (s || '').replace(/[^\p{L}\p{N} .'-]/gu, '').slice(0, 14); pair = [clean(q.get('a')) || 'Player 1', clean(q.get('b')) || 'Player 2'];
  if (secret.length < 12) return location.replace('./' + location.hash); if (!KID || !mem.get('isa.link')) mem.set('isa.link', location.hash.slice(1)); const s = mem.get('isa.seat.' + secret) ?? WHOSE; seat = +s === 1 ? 1 : 0; mem.set('isa.seat.' + secret, String(seat)); saveKey = 'isa.mo.' + secret.slice(0, 8) + '.' + seat; try { const o = JSON.parse(mem.get(saveKey) || 'null'); if (o && o.F && o.F.st !== 9 && Date.now() - o.at < 9e5) back = o.F; } catch (e) {}
  hero = Math.max(0, MoPeople.HEROES.findIndex(h => h.id === mem.get('isa.mo.hero'))); if (mem.get('isa.mo.hero') === null) hero = seat; P.help = +(mem.get('isa.mo.aim') ?? (KID && seat === 0 ? 1 : 2)); F = { want: '', hero: heroId(), g: '', r: 0, st: 0, lost: [], over: 0, mos: 0, h: 5, have: 0 };
  open();
}
const heroId = () => MoPeople.HEROES[hero].id;
async function open() {
  U.load(.08); S.init($('c')); P.fingers(); let k = .1; const up = v => U.load(k = Math.max(k, v)); const w = S.world('gate').then(() => up(.5)), c = G.load().then(() => up(.7)); await Promise.all([w, c]);
  P.me = await P.actor({ seat, color: COLOR[seat], name: name(), hero: heroId(), mine: true }); up(.9); link = MoNet.open({ secret, seat, onMsg: heard, onPeer(h, f) { const was = here; here = h; if (h && (f || !was)) tell(); start(); }, onLine(l) { lag = l.way === 'direct' ? 115 : 210; } }); requestAnimationFrame(frame); ready = true; home(); up(1);
  const u = () => { try { MoSound.unlock(); } catch (e) {} }; for (const n of ['pointerdown', 'touchend', 'keydown']) addEventListener(n, u, { passive: true }); awake();
}
let wl; const awake = async () => { try { if (!document.hidden && navigator.wakeLock) wl = await navigator.wakeLock.request('screen'); } catch (e) {} }; document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = 0; awake(); } });

// ---- the line. facts travel safely and in order, moves travel fast
const tell = () => { if (link && F && !solo) link.sure({ t: 'f', f: F }); }, save = () => { if (F && F.g && !solo) mem.set(saveKey, JSON.stringify({ F, at: Date.now() })); };
const set = (st, o = {}) => { Object.assign(F, o, { st }); save(); tell(); };
function heard(m) {
  if (m.t === 'f') { const was = Y; Y = m.f; if (P.you && !P.you.local && was && was.h > Y.h && F.st === R.FIGHT && Y.st === R.FIGHT) struck(); if (P.mode === 'show') { if (back && ready && Y.g === back.g && Y.st !== 9) return rejoin(); if (Y.hero && (!P.you || P.you.hero !== Y.hero)) guest(); start(); meet(); } hud(); return; }
  if (m.p) { if (P.you && !P.you.local) P.feed(P.you, m); if (Y && m.k >= (Y.r || 0) * 10 + Y.st) { const h = Y.h; Y.have = m.n; Y.h = m.h; if (m.h < h && F.st === R.FIGHT) struck(); if (h !== m.h || Y.shown !== m.n) { Y.shown = m.n; hud(); } } return; }
  if (m.e && !solo && F && m.r === F.r) G.event(m);
}
const struck = () => { snd('hit_you', { vol: .6 }); U.shout('HIT!', { color: COLOR[seat], ms: 500, small: true }); };

// ---- the start screen over the living castle
function home() {
  run++; waiting = false; solo = false; F.want = ''; P.on = false; P.freeze(); G.close(); P.mode = 'show'; P.pvp = false; U.wait(null); U.clock(null); U.cross({ on: false }); U.mission(null); U.heat(0); U.hud({ mode: 'none' }); if (S.world_ !== 'gate') { S.world_ = 'gate'; S.world('gate'); } S.portal(false); pose(); MoPeople.lift(.03); P.cam = view; if (P.you) { P.gone(P.you); P.you = null; } if (here) guest(); tell(); music('menu');
  U.start({ me: name(), you: pair[1 - seat], here, invented: KID ? pair[1] : '', heroes: MoPeople.HEROES, hero, onHero, onFriend, onRobot }); start();
}
const pose = () => { P.stand(P.me, P.you ? (S.tall ? .55 : .75) : 0, 9.2, P.you ? -.12 : 0); P.me.hide = false; const c = G.crew; if (c.mo) { c.mo.g.visible = true; c.mo.g.position.set(S.tall ? 1.05 : 1.75, 0, S.tall ? 7.6 : 8.3); c.mo.g.scale.setScalar(1.15); c.mo.g.rotation.y = -.2; } if (P.you) P.stand(P.you, S.tall ? -.55 : -.75, 9.2, .12); };
function view(dt, c) { const t = S.t * .12, d = S.tall ? 5.6 : 4.7; c.position.set(Math.sin(t) * .8, 1.55 + Math.sin(t * 1.7) * .12, 9.3 + d); c.up.set(0, 1, 0); c.lookAt(0, S.tall ? 1.05 : 1, 9); }
let gNo = 0; async function guest() { if (!Y || !Y.hero) return; const n = ++gNo, a = await P.actor({ seat: 1 - seat, color: COLOR[1 - seat], name: pair[1 - seat], hero: Y.hero }); if (n !== gNo || P.mode !== 'show') return P.gone(a); if (P.you) P.gone(P.you); P.you = a; pose(); a.cheer = true; setTimeout(() => { a.cheer = false; }, 1800); }
const start = () => { if (P.mode === 'show' && ready) { if (!here && P.you) { P.gone(P.you); P.you = null; } U.startUpdate({ here, waiting, youReady: here && !!Y && fresh(Y.want) }); } };
async function onHero(i) { hero = (i + MoPeople.HEROES.length) % MoPeople.HEROES.length; mem.set('isa.mo.hero', heroId()); F.hero = heroId(); snd('boing', { vol: .4 }); const n = ++hNo, a = await P.actor({ seat, color: COLOR[seat], name: name(), hero: heroId(), mine: true }); if (n !== hNo) return P.gone(a); P.gone(P.me); P.me = a; pose(); a.h.pop(); a.cheer = true; setTimeout(() => { a.cheer = false; }, 900); tell(); } let hNo = 0;
function onFriend() { snd('tap'); if (!fresh(F.want)) F.want = Math.random().toString(36).slice(2, 8); waiting = true; tell(); start(); meet(); }
function onRobot() { snd('tap'); solo = true; waiting = false; game('solo' + Math.random().toString(36).slice(2, 8)); }
// both have pressed: the same game on both devices
function meet() { if (P.mode !== 'show' && F.st !== 9) return; if (F.want && Y && here && fresh(F.want) && fresh(Y.want)) { solo = false; waiting = false; game(seat ? Y.want + '-' + F.want : F.want + '-' + Y.want); } }

async function game(g) {
  const tok = ++run; U.start(null); U.end(null); Object.assign(F, R.fresh(g, heroId()), { over: 0 }); if (solo) Y = { ...R.fresh(g, 'bolt'), over: 0, hero: MoPeople.HEROES[(hero + 1) % MoPeople.HEROES.length].id }; else tell(); gNo++; if (P.you) { P.gone(P.you); P.you = null; }
  const you = await P.actor({ seat: 1 - seat, color: colorOf(1 - seat), name: other(), hero: (Y && Y.hero) || 'nova', local: solo, skill: 0 }); if (tok !== run) return P.gone(you); P.you = you; play(0, R.LOAD);
}

// this page was closed or loaded again in the middle of a game, and the other one is still in it: go on at the same place
async function rejoin() { const o = back; back = null; const tok = ++run; U.start(null); Object.assign(F, o); solo = waiting = false; gNo++; if (P.you) { P.gone(P.you); P.you = null; } const you = await P.actor({ seat: 1 - seat, color: colorOf(1 - seat), name: other(), hero: Y.hero || 'nova' }); if (tok !== run) return P.gone(you); P.you = you; if (F.st >= R.OVER && F.r + 1 < R.ROUNDS.length) play(F.r + 1, R.LOAD); else play(F.r, F.st); }

// ---- the way through a game, written like a story. until() waits for something; when somebody leaves, run changes and the story ends
const frames = []; const tick = () => new Promise(r => frames.push(r));
async function play(r0, from) {
  const tok = ++run, live = () => { if (tok !== run) throw STOP; }, until = async (f, wait) => { const t = performance.now(); while (!f()) { await tick(); live(); if (wait) { const s = (performance.now() - t) / 1000; if (s > 2.5) hold(wait, s > 9 || !here ? robo : null); } } hold(null); }, sleep = async ms => { await nap(ms); live(); }, yk = () => Y ? Y.r * 10 + Y.st : -1;
  const robo = () => { solo = true; Y = { ...(Y || {}), ...R.fresh(F.g, 'nova'), r: F.r, st: F.st, lost: (Y && Y.lost) || [], over: (Y && Y.over) || 0, mos: (Y && Y.mos) || 0, h: Math.max(1, (Y && Y.h) || 5) }; P.you.local = true; P.you.skill = 1; hold(null); };
  try {
    for (let r = r0; r < R.ROUNDS.length; r++, from = R.LOAD) {
      const Q = R.ROUNDS[r], base = r * 10, bot = (st, o) => { if (solo) { Object.assign(Y, o, { r, st }); hud(); } };
      if (from < R.DONE) {
        set(R.LOAD, { r, have: from ? F.have : 0, ok: 0, pick: -1, card: '', h: R.hearts(F.mos, '') }); if (solo) Object.assign(Y, { r, st: R.LOAD, have: 0, ok: 0, pick: -1, card: '', h: R.hearts(Y.mos, '') });
        P.on = false; P.freeze(); snd('portal', { vol: .6 }); S.portal(true); for (let i = 0; i < 60 && !S.swirlFull; i++) { await tick(); live(); } G.close(); P.me.hide = false; U.cross({ on: false }); U.hud({ mode: 'none' }); S.world_ = Q.w; await S.world(Q.w); live();
        await G.open(Q.c, ctx(r, Q)); live(); wear(); swoop(3.6); S.portal(false); music('challenge'); U.world({ nr: r + 1, name: Q.name, heat: Math.min(3, r + 1), icon: Q.c === 'bull' ? 'bull' : Q.c === 'drive' ? 'car' : 'mo', task: Q.task, ms: 3400 }); say(Q.name + '! ' + (r ? 'It gets hotter! ' : '') + Q.task); U.heat([.12, .3, .5][Math.min(2, r)]); hud(); await sleep(3500);
        set(R.IN); bot(R.IN); await until(() => yk() >= base + R.IN, 'Waiting for ' + other()); await count(live); P.on = true; mode(Q.c === 'drive' ? 'drive' : 'aim'); hud(); set(R.GO); bot(R.GO); G.go();
        let t0 = 0; const lim = Q.c === 'drive' ? 60 : 45; await until(() => { if (F.have >= need()) return true; if (yk() >= base + R.DONE && Q.c !== 'mo') { t0 = t0 || performance.now(); const l = (solo ? lim + 30 : lim) - (performance.now() - t0) / 1000; U.clock(Math.max(0, Math.ceil(l))); if (l <= 0) return true; } if (solo && Y.st === R.GO && Y.have >= need()) bot(R.DONE, { ok: 1 }); return false; });
        U.clock(null); G.finish(); const ok = F.have >= need() ? 1 : 0; if (ok) { snd('win', { vol: .7 }); U.shout(Q.c === 'drive' ? 'PASSED!' : Q.c === 'mo' ? 'MO IS SAFE!' : 'YOU DID IT!', { color: '#ffd83b', ms: 1500 }); say(Q.c === 'mo' ? 'Mo is safe!' : 'You did it!'); P.me.cheer = true; S.fx.confetti({ x: P.me.p.x, y: 1.6, z: P.me.p.z }, 90, 7); } else { snd('lose', { vol: .5 }); U.shout('TIME IS UP!', { color: '#ff7ab8', ms: 1500 }); } set(R.DONE, { ok }); if (solo) nap(900).then(() => { if (tok === run && Y.st < R.DONE) bot(R.DONE, { ok: Y.have >= need() - 1 ? 1 : 0 }); }); await sleep(1700); P.me.cheer = false;
        await until(() => yk() >= base + R.DONE, other() + ' is still at it');
      } else if (from < R.OVER) { S.world_ = Q.w; await S.world(Q.w); live(); }
      if (from < R.PICK) {   // the card
        P.on = false; P.freeze(); mode('none'); if (F.ok) { say('Pick a card!'); const D = R.deck(F.g, r, seat); let got = -1; U.cards({ secs: 12, onPick: i => { if (got < 0) got = i; } }); const t = performance.now(); await until(() => { if (got < 0 && performance.now() - t > 12500) got = Math.floor(Math.random() * 3); return got >= 0; }); snd('flip', { vol: .6 }); const card = D[got]; set(R.PICK, { pick: got, card, mos: F.mos + (card === 'mo' ? 1 : 0) }); } else { U.noCard(name()); set(R.PICK, { pick: -1, card: '' }); }
        if (solo) { const c = Y.ok ? R.deck(F.g, r, 1 - seat)[Math.floor(Math.random() * 3)] : ''; bot(R.PICK, { card: c, mos: Y.mos + (c === 'mo' ? 1 : 0) }); } await until(() => yk() >= base + R.PICK, 'Waiting for ' + other());
        if (F.card) { nap(420).then(() => { if (tok !== run) return; snd(F.card === 'mo' ? 'mo' : 'toad_card', { vol: .75 }); say(F.card === 'mo' ? 'Mo! One more heart!' : 'Toad! Two hearts less!'); }); await U.reveal(F.pick, F.card, { youName: other(), you: Y.card || null }); live(); } else await sleep(1800); U.cards(null);
      }
      if (from < R.OVER) {   // the battle
        const back = from >= R.READY; await G.open('duel', ctx(r, Q)); live(); F.h = back ? F.h : R.hearts(F.mos, F.card); if (solo) Y.h = R.hearts(Y.mos, Y.card); if (solo) P.you.skill = Math.max(0, Math.min(2, r - (F.lost.length ? 1 : 0))); swoop(1.6); music('battle'); U.mission({ icon: 'duel' }); U.world({ icon: 'duel', name: '1 V 1!', task: 'Get ' + other() + '!', heat: 0, ms: 1900 }); say('One versus one! Get ' + other() + '!'); await sleep(1900);
        set(R.READY); bot(R.READY); await until(() => yk() >= base + R.READY, 'Waiting for ' + other()); await count(live); P.on = true; mode('aim'); hud(); set(R.FIGHT); bot(R.FIGHT); G.go(); const t1 = performance.now(); P.hurt = hurt;
        await until(() => { const l = R.BATTLE - (performance.now() - t1) / 1000; if (l < 21) U.clock(Math.max(0, Math.ceil(l))); if (!solo && !here && l < R.BATTLE - 4) hold('Waiting for ' + other(), robo); else if (waitOn && (solo || here)) hold(null); return F.h <= 0 || (solo ? Y.h <= 0 : Y && (Y.lost.includes(r) || yk() >= base + R.OVER)) || l <= 0; }); U.clock(null); P.hurt = null; G.finish();
        const lost = F.h <= 0 || (!(Y.lost.includes(r) || Y.h <= 0) && F.h < Y.h); if (solo && !lost && Y.h < F.h) Y.lost.push(r); if (lost && !F.lost.includes(r)) F.lost.push(r); set(R.OVER, { over: r + 1 }); bot(R.OVER, { over: r + 1 }); if (Y.over <= r) await Promise.race([until(() => yk() >= base + R.OVER), nap(2500)]); live(); Y.over = Math.max(Y.over || 0, r + 1); const yl = Y.lost.includes(r); P.on = false; P.freeze(); mode('none'); P.me.out = lost; P.you.out = yl; P.me.cheer = !lost; P.you.cheer = !yl; P.me.hold = P.you.hold = true; P.me.h.crown(!lost); P.you.h.crown(!yl); P.cam = party(lost && !yl ? P.you : P.me);
        S.fx.confetti({ x: (lost && !yl ? P.you : P.me).p.x, y: 2, z: (lost && !yl ? P.you : P.me).p.z }, 120, 7); snd(lost ? 'lose' : 'crown', { vol: .7 }); U.round({ winner: lost === yl ? 'both' : lost ? 'you' : 'me', me: side(F, name(), COLOR[seat]), you: side(Y, other(), colorOf(1 - seat)) }); say(lost === yl ? 'Both win!' : lost ? other() + ' wins this one!' : 'You win!'); hud(); await sleep(4300); U.round(null); P.cam = null;
      }
    }
    const a = crowns(F), b = crowns(Y); music('menu'); snd('cheer', { vol: .7 }); P.me.out = P.you.out = false; P.me.cheer = a >= b; P.you.cheer = b >= a; wear(); P.cam = party(a >= b ? P.me : P.you); F.st = 9; tell(); mem.set(saveKey, ''); say(a > b ? 'You are the winner!' : a < b ? other() + ' is the winner!' : 'You both win!');
    U.end({ winner: a > b ? 'me' : a < b ? 'you' : 'both', me: side(F, name(), COLOR[seat]), you: side(Y, other(), colorOf(1 - seat)), onAgain() { U.end(null); if (solo) onRobot(); else { F.want = Math.random().toString(36).slice(2, 8); waiting = true; tell(); if (Y && fresh(Y.want)) meet(); else home2(); } }, onLeave() { U.end(null); home(); } });
  } catch (e) { if (e !== STOP) { console.error(e); if (tok === run) home(); } }
}
// who has more crowns wears one
const wear = () => { const a = crowns(F), b = crowns(Y); P.me.h.crown(a > b || (a === b && a > 0 && F.st === 9)); P.you.h.crown(b > a || (a === b && a > 0 && F.st === 9)); };
const home2 = () => { const w = F.want; home(); F.want = w; waiting = true; tell(); start(); meet(); };
const need = () => (G.G && G.G.need) || 5, side = (f, n, color) => ({ name: n, hearts: Math.max(0, f ? f.h : 5), max: 5 + (f ? f.mos : 0), crowns: crowns(f), color, mos: f ? f.mos : 0 });
function hud() { if (!F || P.mode === 'show' || !Y) return; U.hud({ mode: hudMode, me: side(F, name(), COLOR[seat]), you: side(Y, other(), colorOf(1 - seat)) }); const g = G.G; if (g && !g.idle && g.kind !== 'duel') U.mission({ icon: g.kind === 'drive' ? 'car' : g.kind, have: F.have, need: g.need, youHave: Y.have || 0, youName: other() }); }
let hudMode = 'none'; const mode = m => { hudMode = m; U.cross({ on: m === 'aim', hot: false }); if (m === 'none') { try { MoSound.loop('engine', false); } catch (e) {} } hud(); };
const hold = (text, robo) => { if (!text) { if (waitOn) { waitOn = false; U.wait(null); } return; } const k = text + !!robo; if (waitOn === k) return; waitOn = k; U.wait({ text, onRobot: robo || null }); };
async function count(live) { for (const n of ['3', '2', '1']) { U.shout(n, { color: '#ffffff', ms: 640, big: true }); snd('count', { vol: .55 }); await nap(660); live(); } U.shout('GO!', { color: '#ffd83b', ms: 750, big: true }); snd('go', { vol: .65 }); }
const ctx = (r, Q) => ({ g: F.g, r, lv: Q.lv, me: seat, solo, send: m => { if (!solo && link) link.sure({ ...m, r }); }, got: s => s === undefined || s === seat ? F.have : (Y ? Y.have || 0 : 0), have(s) { if (s === seat) { if (F.st !== R.GO) return; F.have++; save(); tell(); } else if (Y) { if (solo) Y.have = (Y.have || 0) + 1; } hud(); } });
function hurt(who, s) { if (F.st !== R.FIGHT) return; if (who === P.me) { F.h--; P.me.safe = 1.35; snd('hit_me', { vol: .7 }); snd('heart_lose', { vol: .5 }); U.hit(s.a.color); S.bump(.55); save(); tell(); } else { Y.h--; who.safe = 1.35; struck(); } hud(); }
// the camera: down from the sky to the hero, and around the winner
function swoop(sec) { const base = (G.G && G.G.K.cam) || null; let t = 0; const A = new V(), q = new THREE.Quaternion(), a = P.me, from = new V(a.p.x + Math.sin(a.yaw + .9) * -26, 15, a.p.z + Math.cos(a.yaw + .9) * -26), q0 = new THREE.Quaternion(); { const c = S.cam; c.position.copy(from); c.up.set(0, 1, 0); c.lookAt(S.mid[0], 3, S.mid[1]); q0.copy(c.quaternion); }
  const f = (dt, c) => { t += dt; P.cam = base; P.camera(dt); const k = S.ease(Math.min(1, t / sec)); if (k >= 1) { a.hide = false; return; } P.cam = f; A.copy(c.position); q.copy(c.quaternion); c.position.lerpVectors(from, A, k); c.quaternion.slerpQuaternions(q0, q, S.ease(k)); }; P.cam = f; }
const party = a => { let t = 0; return (dt, c) => { t += dt * .5; const d = S.tall ? 6 : 4.8; c.position.set(a.p.x + Math.sin(a.yaw + t - .4) * d, 2.1, a.p.z + Math.cos(a.yaw + t - .4) * d); c.up.set(0, 1, 0); c.lookAt(a.p.x, 1.15, a.p.z); }; };

// ---- every picture
let last = 0; function frame(now) {
  requestAnimationFrame(frame); const ms = last ? now - last : 16; last = now; const dt = Math.min(.05, Math.max(.001, ms / 1000)); for (const f of frames.splice(0)) f(); if (document.hidden) return;
  if (P.mode === 'show') { G.dragon(dt); const c = G.crew; if (c.mo) c.mo.wob(dt, .9, 6); P.me.hold = true; }
  G.step(dt); P.step(dt, lag); P.camera(dt); if (hudMode === 'aim') { const hot = !!P.lock; if (hot !== frame.hot) U.cross({ on: true, hot }); frame.hot = hot; } S.draw(dt, P.mode === 'drive' ? P.me.p : P.me ? FOCUS.set(P.me.p.x + Math.sin(P.me.yaw) * 9, 0, P.me.p.z + Math.cos(P.me.yaw) * 9) : null); S.pace(ms); guide(dt);
  if (link && here && !solo && P.mode !== 'show' && now - lastFast > 62) { lastFast = now; link.fast({ ...P.pack(P.me), k: F.r * 10 + F.st, n: F.have, h: F.h }); }
}
const FOCUS = new V();
// an arrow at the edge of the screen: there is something to hit, turn this way
const way = document.createElement('i'); way.id = 'way'; way.innerHTML = '<svg viewBox="0 0 64 64"><path d="M22 8 48 32 22 56Z" fill="#ffd83b" stroke="#3a1270" stroke-width="8" stroke-linejoin="round"/></svg>'; { const st = document.createElement('style'); st.textContent = '#way{position:fixed;z-index:3;top:43%;width:clamp(58px,9vmin,92px);aspect-ratio:1;pointer-events:none;opacity:0;transition:opacity .18s}#way.r{right:max(6px,env(safe-area-inset-right));opacity:1}#way.l{left:max(6px,env(safe-area-inset-left));opacity:1;rotate:180deg}#way svg{display:block;width:100%;filter:drop-shadow(0 3px 0 rgba(40,10,80,.5));animation:way .55s ease-in-out infinite alternate}@keyframes way{to{transform:translateX(9px) scale(1.08)}}'; document.head.append(st); document.body.append(way); }
let wayT = 0, wayC = ''; function guide(dt) { if ((wayT -= dt) > 0) return; wayT = .12; let c = ''; if (hudMode === 'aim' && P.on && P.me && !P.me.out) { const a = P.me; let best = null, m = 1e9, seen = false; for (const q of P.prey(a)) { if (q.skip) continue; const y = P.wrap(Math.atan2(q.p.x - a.p.x, q.p.z - a.p.z) - a.yaw), far = q.p.distanceTo(q.near || a.p); if (Math.abs(y) < (S.tall ? .3 : .55)) seen = true; if (far < m) { m = far; best = y; } } if (best !== null && !seen) c = best > 0 ? 'l' : 'r'; } if (c !== wayC) way.className = wayC = c; }

function menu(on) { snd('tap'); if (!on) return U.menu(null); const show = () => U.menu({ sound: window.MoSound ? MoSound.on : false, voice: window.MoSound ? MoSound.voice : false, aim: P.help, onSound(v) { MoSound.on = v; show(); }, onVoice(v) { MoSound.voice = v; show(); }, onAim(v) { P.help = v === true ? 2 : v === false ? 1 : v; mem.set('isa.mo.aim', P.help); show(); }, swapText: `This is ${name()}. Tap if you are ${pair[1 - seat]}`, onSwap() { mem.set('isa.seat.' + secret, String(1 - seat)); location.reload(); }, onLeave() { U.menu(null); if (P.mode === 'show') location.href = './' + location.hash; else home(); }, onClose() { U.menu(null); } }); show(); }
window.moTest = { get F() { return F; }, get Y() { return Y; }, P, S, G, R, get here() { return here; }, get solo() { return solo; }, auto(v = true) { P.auto = v; }, friend: onFriend, robot: onRobot, hero: onHero, menu, home, get lag() { return lag; }, link: () => link, jump(r) { solo = true; Object.assign(F, R.fresh('test' + r, heroId()), { over: 0 }); Y = { ...R.fresh('test' + r, 'nova'), over: 0, hero: 'nova' }; U.start(null); (P.you ? Promise.resolve() : P.actor({ seat: 1 - seat, color: ROBO, name: 'Robo', hero: 'nova', local: true, skill: 0 }).then(a => { P.you = a; })).then(() => { P.you.local = true; P.you.skill = 0; play(r, R.LOAD); }); } };
if ($('menuB')) $('menuB').addEventListener('click', () => menu(true)); if ($('backB')) $('backB').addEventListener('click', () => { location.href = './' + location.hash; });
begin();
})();
