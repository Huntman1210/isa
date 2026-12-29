// buo.js  the jigsaw game's screen: one table, every piece on it, two people. Every move travels at once as a small message, and the whole table is saved a moment later
{
const $ = id => document.getElementById(id), mem = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const B = BUO, W = B.W, H = B.H, ART = 'art/buo/', COLOR = ['#7fe6ff', '#ffbd66'], now = () => Date.now();
const PICS = { balloons: ['Balloon village', 'balloon'], reef: ['Under the sea', 'bubble'], train: ['The blue train', 'butterfly'], lotus: ['Moonlight lake', 'glow'], aurora: ['Northern lights', 'snow'] };
const BOT = !!window.CPU && CPU.on; let touched = now();   // buo_cpu.js: the other one at the table is the computer, on this phone alone
let secret = '', names = ['', ''], me = 0, you = '', T = null, up = true, seq = Date.now();   // seq: the order of our messages, also after a reload
const Z = {}, far = { here: false, at: null, k: null, O: null, to: null, seen: 0, c: 0 };   // Z: every puzzle as this phone knows it   far: what the other one is doing
const copy = B.copy, say = m => { if (T) T.say(m); }, room = {}, boxes = (id, n) => room[id + n] = room[id + n] || B.boxes(B.cuts(n, B.num(id + n)), n);   // boxes: the room every piece of a picture takes up

// ---- the shared table
function join(S) {   // a table that came in and what this phone knows become one
  for (const id in S.z) { const b = S.z[id]; if (!b || !B.ok(b)) continue; const m = B.merge(Z[id], b.w === 3 ? b : B.move(b, boxes(id, b.n))); if (m !== Z[id]) Z[id] = copy(m); }
}
const lacks = () => !T || !T.S || Object.keys(Z).some(id => !T.S.z[id] || !B.same(Z[id], T.S.z[id]));   // the saved table does not have everything this phone knows
function take(S) { join(S); const more = lacks(); if (more) soon(600); show(); return more; }   // true: what we know and this table lacks comes in a moment
function older(S) { join(S); if (lacks()) save(); show(); }   // a table that is not newer than ours may still know something that ours does not
let due = 0, first = 0, late = 0;
function soon(ms = 900) { if (!first) first = now(); clearTimeout(due); due = setTimeout(save, Math.max(0, Math.min(ms, first + 2500 - now()))); }
function save() {
  clearTimeout(due); first = 0; if (!T || !Object.keys(Z).length || !lacks()) return;
  const z = T.S ? { ...T.S.z } : {}; for (const id in Z) z[id] = copy(Z[id]); T.put({ v: (T.S ? T.S.v : 0) + 1, buo: 1, z });   // a picture that only a newer page knows stays in the table
}
function event(m) {
  if (m.t === 'at') { far.at = PICS[m.q] ? m.q : null; if (far.at !== cur) farGone(); return where(); }
  const d = Z[m.q]; if (!d || d.g !== m.g || m.c < far.c) return; far.c = m.c;
  if (m.t === 'mv') {   // a part in the other one's hand
    if (far.at !== m.q) { far.at = m.q; where(); } if (m.q !== cur || !V || living || !V.of[m.k] || typeof m.x !== 'number' || typeof m.y !== 'number') return;
    if (held && V.of[held.k] === V.of[m.k]) { if (me === 0) return; letgo(); }
    if (far.k !== m.k) { farGone(); far.k = m.k; far.O = [...V.of[m.k].O]; fly = fly.filter(f => !f.m.includes(m.k)); } far.to = [m.x, m.y]; far.seen = now(); kick();
  } else if (m.t === 'dr') {   // and laid down
    const from = m.q === cur && V && far.k !== null ? { m: V.of[far.k].m, O: far.O } : null; far.k = null; $('tag').hidden = true;
    if (m.p && m.l) { Z[m.q] = copy(B.merge(d, { ...d, p: m.p, l: m.l })); clearTimeout(late); late = setTimeout(save, 5000); }
    if (m.q !== cur) return cur === null ? gallery() : 0; if (V && !living) { update(from, m.l ? Object.keys(m.l).map(Number) : [], .4); check(me ? 1200 : 450); }
  }
}
function farGone() { if (far.k === null) return; const k = far.k, O = far.O; far.k = null; $('tag').hidden = true; if (V) { const P = V.of[k]; glide(P.m, k, { O, r: P.r }, P, 180); } }
setInterval(() => { if (far.k !== null && now() - far.seen > 4000) farGone(); }, 1000);

// ---- all puzzles. Scrolling through them never opens one: that takes a short, still tap on a list that is not moving
let slid = 0, down = null; $('pics').addEventListener('scroll', () => { slid = now(); }, { passive: true }); $('pics').addEventListener('pointerdown', e => { down = now() - slid < 300 ? null : [e.clientX, e.clientY, now()]; }, true); $('pics').addEventListener('pointermove', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 9) down = null; if (!down && e.pointerType !== 'mouse') slid = now(); }, true); $('pics').addEventListener('pointercancel', () => { down = null; slid = now(); }, true);
const meant = e => e.detail === 0 || (down !== null && now() - down[2] < 800 && now() - slid > 300);
const cards = {}, ID = Object.keys(PICS);
for (const id in PICS) {
  const a = document.createElement('section'); a.className = 'pic poster'; a.innerHTML = '<div class="art"><img alt=""><video muted loop playsinline webkit-playsinline preload="none"></video></div><div class="txt"><em class="tag" hidden></em><b class="huge"></b><span class="line"></span><u class="prog" hidden><i></i></u></div>';
  const q = s => a.querySelector(s); q('img').src = ART + id + '_s.webp?2'; q('b').textContent = PICS[id][0]; const v = q('video'); v.muted = true; v.onplaying = () => v.classList.add('on'); a.onclick = e => { if (!meant(e)) return; wakeSound(); open(id); }; cards[id] = { a, em: q('em'), s: q('span'), u: q('u'), v }; $('pics').append(a);
}
const share = d => { const s = B.score(d); return `${names[0]} ${s[0]} snaps, ${names[1]} ${s[1]} snaps`; };
const reel = LOOK.reel($('pics'), $('thumbs'), i => { const c = cards[ID[i]]; ID.forEach((id, k) => cards[id].a.classList.toggle('now', k === i)); if (!c.full) { c.full = new Image(); c.full.className = 'full'; c.full.alt = ''; c.full.onload = () => c.full.classList.add('on'); c.full.src = ART + ID[i] + '.webp?2'; c.v.before(c.full); } gallery(); }); ID.forEach((id, i) => { reel.S[i].ariaLabel = PICS[id][0]; });   // the picture on the screen gets its sharp version
function gallery() {
  ID.forEach((id, i) => {
    const c = cards[id], d = Z[id], won = !!d && B.done(d), n = d ? B.parts(d) : 0, t = d ? B.total(d) : 1, there = far.here && far.at === id, b = reel.S[i]; c.a.classList.toggle('won', won); c.s.textContent = !d ? T ? 'Not started yet' : 'One moment' : won ? 'Finished. ' + share(d) : n === t ? `${t} pieces, just started` : `${n} parts left of ${t}`; c.u.hidden = !d || won; c.u.style.setProperty('--p', (t - n) / (t - 1 || 1)); c.em.hidden = !there; c.em.innerHTML = '<i class="dot"></i>'; c.em.append(`${you} is here`);
    const mark = (there ? 'there ' : '') + (won ? 'won' : ''); b.classList.toggle('going', !!d && !won); b.style.setProperty('--p', (t - n) / (t - 1 || 1) * 100 + '%'); if (b.dataset.m !== mark) { b.dataset.m = mark; for (const x of b.querySelectorAll('.dot, svg')) x.remove(); b.insertAdjacentHTML('beforeend', (there ? '<i class="dot"></i>' : '') + (won ? LOOK.ico('check', 20) : '')); }
    if (won && cur === null && i === reel.now) { if (!c.v.src) c.v.src = ART + id + '.mp4'; if (c.v.paused) c.v.play().catch(() => {}); } else if (!c.v.paused || (!won && c.v.src)) { c.v.pause(); if (!won) { c.v.removeAttribute('src'); c.v.classList.remove('on'); } }
    if (i === reel.now) { const w = !d ? T ? 'Start' : 'One moment' : won ? 'Watch it' : there ? 'Join' : 'Continue', g = $('goB'); if (g.dataset.w !== w) { g.dataset.w = w; g.innerHTML = LOOK.ico('play', 20) + `<span>${w}</span>`; } }
  });
}
$('goB').onclick = () => { wakeSound(); open(ID[reel.now]); };
function where() {
  if (BOT) { $('where').className = 'chip on'; $('whereT').textContent = 'You against the computer'; return cur ? count() : gallery(); }
  $('where').classList.toggle('wait', !up || (!T && !far.here)); $('where').classList.toggle('on', up && far.here); LOOK.roll($('whereT'), !T && !far.here ? `Looking for ${you}` : !up ? 'No connection' : far.here ? `${you} is here` : `${you} is away`);
  if (cur) count(); else { gallery(); if (far.here && far.at && !reel.touched) reel.glide(ID.indexOf(far.at)); }   // the other one is at a puzzle: that one comes to the front, as long as nobody has chosen another here
}
function count() { const d = Z[cur]; if (!d) return; const n = B.parts(d), t = B.total(d); const s = BOT && B.score(d); $('cnt').textContent = BOT ? (s[0] + s[1] ? `You ${s[me]} : ${s[1 - me]} Computer` : `${t} pieces. Who snaps more?`) : (n === t ? `${t} pieces` : n === 1 ? 'Done' : `${n} parts left`) + (!up ? ', no connection' : far.here ? (far.at === cur ? `, ${you} is at the table` : `, ${you} is here`) : `, ${you} is away`); $('ttl').classList.toggle('with', up && far.here && far.at === cur); const x = B.boxed(d); $('boxB').hidden = !x; $('edgeB').hidden = !!x; $('boxN').textContent = x; if (x && edgesOnly) $('edgeB').onclick(); $('fill').style.setProperty('--p', (t - n) / (t - 1)); if ((t - n) / t > .5 && !$('live').src) { $('live').src = ART + cur + '.mp4'; $('live').preload = 'auto'; $('live').load(); } }
function show() { if (cur === null) return gallery(); const d = Z[cur]; if (!d) return; if (d.g !== built) { if (living) calm(); return build(); } if (V && !living && !B.same(d, shown)) { update(null); check(me ? 1200 : 450); } }

// ---- opening a puzzle
let cur = null, living = false, wantId = null, wantNew = false;
function ask(id) { if (!T) return; wantId = id; const d = Z[id]; wantNew = !d; sample(id); $('sizeT').textContent = PICS[id][0]; const over = d && !B.done(d) && B.parts(d) < B.total(d); $('sizeP').textContent = over ? 'Start over?' : 'How many pieces?'; $('sizeS').hidden = !over; $('size').hidden = false; }
for (const b of document.querySelectorAll('#size [data-n]')) b.onclick = () => { $('size').hidden = true; const id = wantId; if (wantNew && Z[id]) return open(id); /* it came in while the question was open */ const o = Z[id], g = Math.max(now(), o ? o.g + 1 : 0); Z[id] = B.fresh(+b.dataset.n, g, turned ? 1 : 0); if (!o) Z[id].a = g; else if (o.a !== undefined) Z[id].a = o.a; B.feed(Z[id], boxes(id, +b.dataset.n), me, now()); save(); if (cur === id) { if (built !== g) { if (living) calm(); hello(id); build(); } } else open(id); };
LOOK.sheet($('size'), () => { $('size').hidden = true; });
function sample(id) {   // every choice shows the picture, really cut into that many pieces
  const m = cards[id].a.querySelector('img'), go = () => { for (const b of document.querySelectorAll('#size [data-n]')) { const c = b.firstElementChild, w = c.clientWidth, h = c.clientHeight, q = Math.min(3, devicePixelRatio || 1), n = +b.dataset.n, k = w / W * 1.03, E = B.cuts(n, B.num(id + n)); if (!w) continue; c.width = w * q; c.height = h * q; const x = c.getContext('2d'), p = new Path2D(); x.setTransform(k * q, 0, 0, k * q, -W * .0146 * k * q, -(H - h / k) * .44 * k * q); x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, W, H); for (let i = 0; i < B.SIZES[n][0] * B.SIZES[n][1]; i++) B.trace(p, B.outline(E, n, i)); x.lineJoin = 'round'; x.translate(0, 1.2 / k); x.lineWidth = 2.6 / k; x.strokeStyle = 'rgba(4,8,18,.42)'; x.stroke(p); x.translate(0, -1.2 / k); x.lineWidth = 1.25 / k; x.strokeStyle = `rgba(255,255,255,${[.85, .8, .62, .5][n]})`; x.stroke(p); } };
  requestAnimationFrame(() => m.complete && m.naturalWidth ? go() : m.addEventListener('load', go, { once: true }));
}
$('sizeX').onclick = () => { $('size').hidden = true; }; let turned = mem.get('buo.hard') === '1'; const turnT = () => $('turnS').setAttribute('aria-checked', turned); $('turnS').onclick = () => { turned = !turned; mem.set('buo.hard', turned ? '1' : '0'); turnT(); }; turnT();
function open(id) {
  if (!Z[id]) return ask(id); cur = id; mem.set('buo.last', id); $('gal').hidden = true; $('play').hidden = false; $('name').textContent = PICS[id][0]; history.pushState({ q: id }, '', location.href); say({ t: 'at', q: id }); gallery(); count(); awake();
  hello(id); build();
}
function close() { if (cur === null) return; const cur_ = cur; letgo(); save(); calm(); far.k = null; job++; cur = null; big = V = null; const was = ID.indexOf(cur_); $('play').hidden = true; $('gal').hidden = false; reel.glide(was, true); empty(); $('size').hidden = $('peek').hidden = true; say({ t: 'at', q: null }); where(); }
addEventListener('popstate', close); $('backB').onclick = () => history.back(); $('nextB').onclick = () => history.back(); $('againB').onclick = $('overB').onclick = () => ask(cur); $('roomB').onclick = () => { save(); location.href = './' + location.hash; };
// Android sometimes swallows the click of a quick tap right after a drag: then a button at the table gets it from us, once
{ let b = null, id = 0, t0 = 0, x0 = 0, y0 = 0, t = 0, own = null, ownT = 0; const over = e => { const q = document.elementFromPoint(e.clientX, e.clientY); return q && q.closest('button'); };
  addEventListener('pointerdown', e => { b = e.pointerType === 'mouse' ? null : e.target.closest('#play button'); id = e.pointerId; t0 = now(); x0 = e.clientX; y0 = e.clientY; }, true); addEventListener('pointercancel', () => { b = null; }, true);
  addEventListener('pointerup', e => { const c = b; b = null; if (!c || e.pointerId !== id || now() - t0 > 700 || Math.hypot(e.clientX - x0, e.clientY - y0) > 14 || over(e) !== c) return; clearTimeout(t); t = setTimeout(() => { own = c; ownT = now(); c.click(); }, 90); }, true);
  addEventListener('click', e => { if (!e.isTrusted) return; clearTimeout(t); if (own && now() - ownT < 600 && own.contains(e.target)) { e.stopImmediatePropagation(); e.preventDefault(); } own = null; }, true); }
function hello(id) { if (BOT && !Object.keys(Z[id].l).length) return tip('Whoever snaps more pieces wins. Computer: ' + CPU.LEVEL[CPU.level()], 4200); const d = Z[id], x = B.boxed(d) > 0, n = +mem.get('buo.seen5'); if (B.done(d) || (n > 1 && !(x && !mem.get('buo.seenB')))) return; mem.set('buo.seen5', n + 1); if (x) mem.set('buo.seenB', '1'); tip((d.r === 1 ? 'Tap a piece to turn it. ' : '') + 'The picture goes into the frame.' + (x ? ' New pieces come out of the box by themselves.' : ''), 6000); }   // a short word at the first times
let tipT; function tip(s, ms = 2600) { const t = $('tip'); t.textContent = s; t.hidden = false; clearTimeout(tipT); tipT = setTimeout(() => { t.hidden = true; }, ms); }

// ---- cutting the picture into pieces
let big = null, V = null, shown = null, built = 0, job = 0, SP = [], SH = [], HL = [], lit = [], tint = [], pSc = 1, pW = 1, sSc = 1, PT = [], homes = [], mids = [], mg = 0, bw = 0, bh = 0, M = 1, layers = [], TW = 2000, TH = 3300, BX = [];
async function build() {
  const id = cur, d = Z[id], my = ++job; letgo(); far.k = null; big = V = null; built = d.g; fly = []; sparks = []; [TW, TH] = B.table(d); measure(); $('table').classList.remove('on'); $('tag').hidden = true;
  const img = new Image(); img.src = ART + id + '.webp?2'; $('peekI').src = $('clean').src = img.src; try { await img.decode(); } catch (e) { if (my === job) { tip('The picture did not load. Check your connection.', 5000); setTimeout(() => { if (my === job && cur === id) build(); }, 4000); } return; } if (my !== job) return;
  const c = document.createElement('canvas'); c.width = 1248; c.height = 1632; c.getContext('2d').drawImage(img, 0, 0, 1248, 1632); const [cw, ch] = B.cell(d), t = B.total(d), edges = B.cuts(d.n, B.num(id + d.n)), v = B.look(d), [C, R] = B.SIZES[d.n]; BX = boxes(id, d.n);
  M = Math.min(cw, ch); mg = .3 * M + 16; bw = cw + 2 * mg; bh = ch + 2 * mg; homes = []; mids = []; PT = []; lit = []; empty(); pSc = Math.max(.7, Math.min(1.6, fit * dpr * 1.3)); sSc = pSc * .45; pW = Math.max(2.6, Math.min(6.5, M * .032)); 
  { const [s, x] = sheet(C, R); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, C, R); const q = x.getImageData(0, 0, C, R).data; tint = [...Array(t).keys()].map(k => `rgb(${q[k * 4]}, ${q[k * 4 + 1]}, ${q[k * 4 + 2]})`); }
  for (let k = 0; k < t; k++) { homes[k] = B.home(d, k); mids[k] = B.mid(d, k); PT[k] = B.trace(new Path2D(), B.outline(edges, d.n, k)); SP[k] = sprite(c, k, lit[k] = v.of[k].r); SH[k] = shade(k); if (k % 9 === 8) { await new Promise(r => setTimeout(r)); if (my !== job) return; } }
  big = c; V = B.look(Z[id]); shown = copy(Z[id]); dirty = true; count(); if (B.done(Z[id])) return alive(false); $('table').classList.add('on'); kick(); check(300);
}
const sheet = (w, h, s = document.createElement('canvas')) => { s.width = Math.ceil(w); s.height = Math.ceil(h); return [s, s.getContext('2d')]; };
function sprite(c, k, r, old) {   // one piece of cardboard: the picture, light on the edge towards the lamp and shade on the other side, however the piece is turned (r)
  const sc = pSc, w = pW, [s, x] = sheet(bw * sc, bh * sc, old), h = homes[k], line = (o, f, color) => { x.save(); x.translate(...B.rot(o, o, 4 - r)); x.lineWidth = f; x.strokeStyle = color; x.stroke(PT[k]); x.restore(); };
  x.setTransform(sc, 0, 0, sc, (mg - h[0]) * sc, (mg - h[1]) * sc); x.lineJoin = 'round'; x.clip(PT[k]); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, W, H);
  line(w * .42, w, '#ffffff4a'); line(w * .27, w * .5, '#ffffff66'); line(-w * .42, w, '#0000004a'); line(-w * .27, w * .5, '#00000066'); line(0, w * .3, '#00000059'); return s;
}
function shade(k, color = '#000', soft = 10) { const sc = sSc, [s, x] = sheet(bw * sc, bh * sc), h = homes[k], off = bw * 3; x.setTransform(sc, 0, 0, sc, (mg - h[0] - off) * sc, (mg - h[1]) * sc); x.shadowColor = color; x.shadowBlur = soft * sc; x.shadowOffsetX = off * sc; x.fill(PT[k]); if (soft > 10) { x.fill(PT[k]); x.fill(PT[k]); } return s; }
function empty() { for (const s of [...SP, ...SH, ...HL]) if (s) s.width = s.height = 0; SP = []; SH = []; HL = []; }   // give the memory back at once: phones do that late

// ---- the table on the screen: all of it, always. No zoom and nothing to slide
const cv = $('table'), cx = cv.getContext('2d'), base = document.createElement('canvas'), bx = base.getContext('2d'), probe = document.createElement('canvas').getContext('2d'), box = { w: 1, h: 1, l: 0, t: 0 };
let fit = 1, dpr = 1, dirty = true, running = false, last = 0, fly = [], sparks = [], busyKey = '';
function measure() { const r = $('area').getBoundingClientRect(); dpr = Math.min(3, devicePixelRatio || 1); box.w = r.width; box.h = r.height; box.l = r.left; box.t = r.top; cv.width = base.width = Math.round(r.width * dpr); cv.height = base.height = Math.round(r.height * dpr); fit = Math.min((r.width - 20) / TW, (r.height - 4) / TH); dirty = true; }
function place() { const r = $('area').getBoundingClientRect(); if (Math.abs(r.width - box.w) > 1 || Math.abs(r.height - box.h) > 1) { measure(); kick(); } else { box.l = r.left; box.t = r.top; } }   // where the table is right now, also after the browser's bars moved
const zs = () => fit, left = () => box.w / 2 - TW / 2 * fit, over = () => box.h / 2 - TH / 2 * fit, spot = (px, py) => [(px - box.l - left()) / zs(), (py - box.t - over()) / zs()];
function frame_() { const n = B.nest(Z[cur]), z = zs() * dpr, x = left() * dpr + n[0] * z, y = over() * dpr + n[1] * z, w = W * z, h = H * z; bx.save(); bx.beginPath(); if (bx.roundRect) bx.roundRect(x, y, w, h, 5 * dpr); else bx.rect(x, y, w, h); bx.fillStyle = '#0000002e'; bx.fill(); bx.lineWidth = 3 * dpr; bx.strokeStyle = '#00000040'; bx.stroke(); bx.lineWidth = 1.5 * dpr; bx.strokeStyle = '#ffffff73'; bx.stroke(); bx.restore(); }   // where the picture goes
const faint = P => edgesOnly && P.m.length === 1 && !B.isEdge(Z[cur], P.m[0]);
const way = a => Number.isInteger(a) ? [[1, 0], [0, 1], [-1, 0], [0, -1]][a & 3] : [Math.cos(a * Math.PI / 2), Math.sin(a * Math.PI / 2)];   // a = quarter turns, also in between
const center = (k, O, a) => { const [c, s] = way(a), [u, v] = mids[k]; return [O[0] + u * c - v * s, O[1] + u * s + v * c]; }, hang = (k, x, y, a) => { const [c, s] = way(a), [u, v] = mids[k]; return [x - u * c + v * s, y - u * s - v * c]; };   // where the middle of piece k is, and the other way round
function put(c, ks, O, a, lift, glow, dim, grow = 1, F = O) {   // pieces that lie together: first all their shadows, then all the pieces
  const z0 = zs() * dpr, z = z0 * grow, [co, si] = way(a), X = left() * dpr + (F[0] + (O[0] - F[0]) * grow) * z0, Y = over() * dpr + (F[1] + (O[1] - F[1]) * grow) * z0, r = Math.max(bw, bh) * .72 * z;
  const on = ks.filter(k => { const [u, v] = mids[k], x = X + (u * co - v * si) * z, y = Y + (u * si + v * co) * z; return x > -r && y > -r && x < c.canvas.width + r && y < c.canvas.height + r; }), all = (L, dx, dy) => { c.setTransform(co * z, si * z, -si * z, co * z, X + dx * z, Y + dy * z); for (const k of on) c.drawImage(L[k], homes[k][0] - mg, homes[k][1] - mg, bw, bh); };
  if (!dim) { c.globalAlpha = .62; all(SH, 1.5 + lift * 5, 5 + lift * 15); } if (glow) { c.globalAlpha = 1; for (const k of on) if (!HL[k]) HL[k] = shade(k, glow, 26); all(HL, 0, 0); }   // the glow is drawn once per piece and kept: blurring it anew all the time makes an iPhone slow
  c.globalAlpha = dim ? .13 : 1; all(SP, 0, 0); c.globalAlpha = 1; c.setTransform(1, 0, 0, 1, 0, 0);
}
function carry(o, P) {
  const g = 1 + o.l * o.big, z = zs() * dpr, F = center(o.k, o.O, P.r); if (P.m.length < 4) return put(cx, P.m, o.O, P.r, o.l, null, false, g, F);
  if (!o.img || o.img.z !== z) { const b = reach(P), w = (b[2] - b[0]) * z, h = (b[3] - b[1]) * z; if (w * h > 3.2e6) return put(cx, P.m, o.O, P.r, o.l, null, false, g, F); const one = L => { const [s, x] = sheet(w, h), [c, q] = way(P.r); x.setTransform(c * z, q * z, -q * z, c * z, (P.O[0] - b[0]) * z, (P.O[1] - b[1]) * z); for (const k of P.m) x.drawImage(L[k], homes[k][0] - mg, homes[k][1] - mg, bw, bh); return s; }; drop_(o); o.img = { z, x: b[0] - P.O[0], y: b[1] - P.O[1], s: one(SH), p: one(SP) }; }
  const X = left() * dpr + (F[0] + (o.O[0] + o.img.x - F[0]) * g) * z, Y = over() * dpr + (F[1] + (o.O[1] + o.img.y - F[1]) * g) * z, zz = z * g; cx.globalAlpha = .62; cx.drawImage(o.img.s, X + (1.5 + o.l * 5) * zz, Y + (5 + o.l * 15) * zz, o.img.s.width * g, o.img.s.height * g); cx.globalAlpha = 1; cx.drawImage(o.img.p, X, Y, o.img.p.width * g, o.img.p.height * g);
}
const drop_ = o => { if (o.img) { for (const s of [o.img.s, o.img.p]) s.width = s.height = 0; o.img = null; } };
const kick = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
function frame(ms) {
  running = false; if (!V || cur === null || living) return; const dt = Math.min(.05, Math.max(.001, (ms - last) / 1000)); last = ms; let more = false; const busy = new Set();
  if (held) {
    more = true; held.l = Math.min(1, held.l + dt / .07);
    if (held.moved || !held.tapTurns || now() - held.t > 260) held.u = Math.min(1, held.u + dt / .12); held.O = carried(held); for (const k of V.of[held.k].m) busy.add(k);
    if ((held.moved || now() - held.t > 110) && now() - sent > 60) { sent = now(); held.told = true; say({ t: 'mv', q: cur, g: Z[cur].g, k: held.k, x: Math.round(held.O[0]), y: Math.round(held.O[1]), c: ++seq }); }
  }
  if (far.k !== null) { more = true; const f = 1 - Math.exp(-dt * 20); far.O[0] += (far.to[0] - far.O[0]) * f; far.O[1] += (far.to[1] - far.O[1]) * f; for (const k of V.of[far.k].m) busy.add(k); }
  for (const f of fly) { const q = Math.min(1, Math.max(0, (ms - f.t0) / f.d)), e = 1 - (1 - q) ** 3; f.r = f.ra + (f.rb - f.ra) * e; f.O = hang(f.k, f.A[0] + (f.B[0] - f.A[0]) * e, f.A[1] + (f.B[1] - f.A[1]) * e, f.r); f.q = q; if (q < 1) { more = true; for (const k of f.m) busy.add(k); } } fly = fly.filter(f => f.q < 1);
  const key = [...busy].join(); if (key !== busyKey) { busyKey = key; dirty = true; }
  { let n = 0; for (let k = 0; k < SP.length && n < 6; k++) if (lit[k] !== V.of[k].r && !busy.has(k)) { sprite(big, k, lit[k] = V.of[k].r, SP[k]); n++; } if (n) dirty = more = true; }   // a turned piece gets its light from the lamp again
  if (dirty) { dirty = false; bx.clearRect(0, 0, base.width, base.height); frame_(); layers = V.parts.filter(P => !P.box).sort((a, b) => (b.home ? 1 : 0) - (a.home ? 1 : 0) || b.m.length - a.m.length || a.t - b.t || a.m[0] - b.m[0]); for (const P of layers) { const ks = busy.size ? P.m.filter(k => !busy.has(k)) : P.m; if (ks.length) put(bx, ks, P.O, P.r, 0, null, faint(P)); } }
  cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(base, 0, 0); for (const f of fly) put(cx, f.m, f.O, f.r, .5 * (1 - f.q));
  if (far.k !== null) { const P = V.of[far.k], t = $('tag'), c = center(far.k, far.O, P.r), hi = Math.min(...P.m.map(k => center(k, far.O, P.r)[1])) - M / 2; put(cx, P.m, far.O, P.r, .8, COLOR[1 - me]); t.hidden = false; t.style.transform = `translate(${Math.max(30, Math.min(box.w - 30, left() + c[0] * zs()))}px, ${Math.max(2, Math.min(box.h - 30, over() + hi * zs() - 28))}px) translateX(-50%)`; }
  if (held) carry(held, V.of[held.k]);
  if (ring) { const q = (ms - ring.t0) / 300; if (q < 1) { more = true; cx.globalAlpha = .55 * (1 - q); cx.strokeStyle = '#fff'; cx.lineWidth = 2 * dpr; cx.beginPath(); cx.arc(ring.x * dpr, ring.y * dpr, (12 + 16 * q) * dpr, 0, 6.3); cx.stroke(); cx.globalAlpha = 1; } else ring = null; }
  if (sparks.length) { more = true; const z = zs() * dpr; cx.save(); cx.globalCompositeOperation = 'lighter'; for (const s of sparks) { const q = (ms - s.t0) / 480; s.q = q; if (q < 0 || q > 1) continue; const P = V.of[s.k], [co, si] = way(P.r), x = left() * dpr + (P.O[0] + s.u * co - s.v * si) * z, y = over() * dpr + (P.O[1] + s.u * si + s.v * co) * z, r = Math.max(16 * dpr, M * .62 * z) * (.5 + .7 * q), g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#fffbe8'); g.addColorStop(.35, '#ffe29a88'); g.addColorStop(1, '#ffe29a00'); cx.globalAlpha = (1 - q) * .85; cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 6.3); cx.fill(); } cx.restore(); sparks = sparks.filter(s => s.q <= 1); }
  if (more) kick();
}
// flights: the pieces m go from one place (A = middle of piece k, ra = turned by) to another
function glide(m, k, a, b, d, t0 = performance.now()) { let q = ((b.r - a.r) % 4 + 4) % 4; if (q > 2.01) q -= 4; fly.push({ m: [...m], k, A: center(k, a.O, a.r), B: center(k, b.O, b.r), ra: a.r, rb: a.r + q, O: a.O, r: a.r, to: b, t0, d, q: 0 }); kick(); }
// the puzzle changed: every part glides and turns to where it lies now. from = pieces that came out of a hand and where they were, made = joints that were just closed
function update(from, made = [], vol = 0) {
  const d = Z[cur], old = V, t0 = performance.now(), here = new Map(); V = B.look(d); shown = copy(d); for (const f of fly) for (const k of f.m) here.set(k, { O: f.O, r: f.r }); if (from) for (const k of from.m) here.set(k, { O: from.O, r: old.of[k].r, hand: true });
  const same = (a, b) => Math.abs(a.O[0] - b.O[0]) + Math.abs(a.O[1] - b.O[1]) < 1.5 && ((a.r - b.r) % 4 + 4) % 4 < .001; for (const f of fly) f.m = f.m.filter(k => same(f.to, V.of[k]) && !(from && from.m.includes(k))); fly = fly.filter(f => f.m.length); const going = new Set(fly.flatMap(f => f.m)), grip = new Set([...(held ? V.of[held.k].m : []), ...(far.k !== null ? V.of[far.k].m : [])]), neu = new Map(); let out = 0;
  for (let k = 0; k < V.of.length; k++) { if (going.has(k) || grip.has(k)) continue; let a = here.get(k) || old.of[k], b = V.of[k]; if (same(a, b)) continue; if (b.box) { if (old.of[k].box) continue; b = { O: hang(k, ...chip(), b.r), r: b.r }; } else if (old.of[k].box && !here.has(k)) { a = { O: hang(k, ...chip(), b.r), r: b.r, out: true }; } const key = [a.O, a.r, b.O, b.r].join(); let f = neu.get(key); if (!f) neu.set(key, f = { m: [], a: { O: [...a.O], r: a.r }, b, w: a.out ? 90 * out++ : 0, d: a.out ? 420 : a.hand ? Math.min(280, 110 + Math.hypot(a.O[0] - b.O[0], a.O[1] - b.O[1]) * zs() * 1.2) : (a.r - b.r) % 4 ? 190 : 320 }); f.m.push(k); }
  for (const f of neu.values()) { let k0 = f.m[0], bd = 1e9; for (const k of f.m) { const a = center(k, f.a.O, f.a.r), b = center(k, f.b.O, f.b.r), q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (q < bd - .01) { bd = q; k0 = k; } } glide(f.m, k0, f.a, f.b, f.d, t0 + f.w); }   // k0: the piece that stays where it is while the part turns
  const [cw, ch] = B.cell(d); for (const e of made.slice(0, 12)) { const k = B.ends(d, e)[0], h = homes[k]; sparks.push({ k, u: h[0] + (e & 1 ? cw / 2 : cw), v: h[1] + (e & 1 ? ch : ch / 2), t0: t0 + 90 }); }
  if (made.home) { const k = from ? from.m[0] : 0, h = homes[k]; if (!made.length) sparks.push({ k, u: h[0] + cw / 2, v: h[1] + ch / 2, t0: t0 + 90 }); } if (made.length || made.home) setTimeout(() => noise('click', vol), 70); dirty = true; kick(); count(); if (B.done(d) && !living) alive(true);
}

// ---- moving and turning pieces
let held = null, ring = null, sent = 0, edgesOnly = false; const pts = new Map(), taken = P => far.k !== null && P.m.includes(far.k), grace = () => Math.min(.46 * M, Math.max(.34 * M, 18 / zs()));   // grace: how close is close enough to snap
// a finger is wide and never exact: a small part wins over a big one below it, and a near miss still picks up the closest piece
function hit(x, y, wide = 24) {
  const [cw, ch] = B.cell(Z[cur]), z = zs(); let best = null, bs = 1e9;
  for (let i = layers.length - 1; i >= 0; i--) {
    const P = layers[i], small = P.m.length < 4; if (faint(P) || P.home) continue; const [px, py] = B.rot(x - P.O[0], y - P.O[1], 4 - P.r);
    for (const k of P.m) { const h = homes[k], d = Math.hypot(Math.max(0, h[0] - px, px - h[0] - cw), Math.max(0, h[1] - py, py - h[1] - ch)) * z; if (d > (small ? wide : 12)) continue; const c = Math.hypot(px - h[0] - cw / 2, py - h[1] - ch / 2) / M, s = probe.isPointInPath(PT[k], px, py) ? (small ? 0 : 9) : d + 1 + 2 * c + (small ? 0 : 10); if (s < bs) { bs = s; best = k; } }
  }
  return best;
}
const LIFT = 50, carried = o => { const p = spot(o.px, o.py), u = 1 - (1 - o.u) ** 2; return [p[0] - o.gx, p[1] - o.gy - u * o.up / zs()]; };
function reach(P) { const X = [], Y = []; for (const k of P.m) { const c = center(k, P.O, P.r); X.push(c[0]); Y.push(c[1]); } return [Math.min(...X) - bw * .7, Math.min(...Y) - bw * .7, Math.max(...X) + bw * .7, Math.max(...Y) + bw * .7]; }   // the room a part takes on the table, with its shadow
const rise = P => { const b = reach(P), px = (Math.max(b[2] - b[0], b[3] - b[1]) - bw * 1.4 + M) * zs(); return LIFT * Math.max(0, Math.min(1, (150 - px) / 80)); };   // a carried part rises above the finger, so that you see where it goes, and lands where you see it
function grab(k, e, x, y) { const P = V.of[k]; if (taken(P)) return tip(`${you} has that one.`); wakeSound(); fly = fly.filter(f => !f.m.some(m => P.m.includes(m))); held = { k, id: e.pointerId, t: now(), px: e.clientX, py: e.clientY, sx: e.clientX, sy: e.clientY, gx: x - P.O[0], gy: y - P.O[1], up: e.pointerType === 'mouse' ? 0 : rise(P), u: 0, tapTurns: Z[cur].r === 1, img: null, big: P.m.length > 3 ? .015 : .05, far: e.pointerType === 'mouse' ? 3 : 7, l: 0, moved: false, O: [...P.O] }; kick(); }
// no part may cover another one: after every move the rules say what slides aside
const apart = made => B.settle(Z[cur], BX, me, now(), P => taken(P) || (held !== null && P.m.includes(held.k)), made), refill = (p, n) => Object.assign(p, B.feed(Z[cur], BX, me, now(), n)), chip = () => { const r = $('boxB').hidden ? { left: innerWidth / 2, top: innerHeight, width: 0, height: 0 } : $('boxB').getBoundingClientRect(); return spot(r.left + r.width / 2, r.top + r.height / 2); };   // refill: new pieces out of the box. chip: where the box is
let checkT; function check(ms) { clearTimeout(checkT); checkT = setTimeout(() => { if (!V || living || cur === null) return; if (held) return check(500); const made = []; send(refill(apart(made)), made); }, ms); }
function send(p, made = []) { if (!Object.keys(p).length) return false; const l = {}; for (const e of made) l[e] = me; say({ t: 'dr', q: cur, g: Z[cur].g, p, l, c: ++seq }); soon(400); update(null, made, .6); return true; }
function tell(k, made, p) { const l = {}; for (const e of made) l[e] = me; say({ t: 'dr', q: cur, g: Z[cur].g, p: { [k]: Z[cur].p[k], ...p }, l, c: ++seq }); soon(); if ((made.length || made.home) && navigator.vibrate) navigator.vibrate(14); }
function drop() { const o = held, d = Z[cur]; o.O = carried(o); held = null; drop_(o); const from = { m: V.of[o.k].m, O: o.O }, made = B.drop(d, o.k, o.O[0], o.O[1], me, now(), grace(), taken), p = apart(made); if (made.length || made.home) refill(p); tell(o.k, made, p); update(from, made, .8); }
function turn(k) { const d = Z[cur]; if (d.r !== 1) return; const made = B.turn(d, k, me, now(), grace() * 1.8, taken), p = apart(made); if (made.length || made.home) refill(p); tell(k, made, p); update(null, made, .8); }   // a tap: a quarter turn to the right. A piece that waited beside its place, turned wrong, now jumps in
function letgo() { if (!held) return; const o = held; held = null; drop_(o); if (!V || !Z[cur]) return; const P = V.of[o.k]; if (o.moved || o.told) { say({ t: 'dr', q: cur, g: Z[cur].g, c: ++seq }); check(200); } if (Math.hypot(o.O[0] - P.O[0], o.O[1] - P.O[1]) > 1.5) glide(P.m, o.k, { O: o.O, r: P.r }, P, 160); dirty = true; kick(); }
$('area').addEventListener('touchstart', e => { if (!living && e.cancelable) e.preventDefault(); }, { passive: false });   // no swipe back and no magnifier while playing
new ResizeObserver(() => { if (V && !living) place(); }).observe($('area'));
$('area').addEventListener('pointerdown', e => {
  if (!V || living) return; place(); if (e.isPrimary) { pts.clear(); letgo(); } pts.set(e.pointerId, [e.clientX, e.clientY]); ring = { x: e.clientX - box.l, y: e.clientY - box.t, t0: performance.now() }; kick();
  if (pts.size > 1 || held) return; const [x, y] = spot(e.clientX, e.clientY), k = hit(x, y, e.pointerType === 'mouse' ? 6 : 24); if (k !== null) grab(k, e, x, y);
});
addEventListener('pointermove', e => {
  if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (held && e.pointerId === held.id) { held.px = e.clientX; held.py = e.clientY; if (!held.moved && Math.hypot(e.clientX - held.sx, e.clientY - held.sy) > held.far) held.moved = true; kick(); }
});
function lift(e, gone) {
  pts.delete(e.pointerId); if (!held || held.id !== e.pointerId) return;
  if (gone) letgo(); else if (held.moved) { held.px = e.clientX; held.py = e.clientY; drop(); } else { const k = held.k, tap = now() - held.t < 450; letgo(); if (tap) turn(k); }
}
addEventListener('pointerup', e => lift(e, false)); addEventListener('pointercancel', e => lift(e, true)); document.addEventListener('gesturestart', e => e.preventDefault()); $('play').addEventListener('contextmenu', e => e.preventDefault());
$('edgeB').onclick = () => { edgesOnly = !edgesOnly; $('edgeB').setAttribute('aria-pressed', edgesOnly); dirty = true; kick(); }; $('hintB').onclick = () => { $('peek').hidden = false; }; $('peek').onclick = () => { $('peek').hidden = true; };
$('tidyB').onclick = () => { if (!V || living) return; letgo(); const made = []; send(refill({ ...B.tidy(Z[cur], me, now(), taken), ...apart(made) }), made); };
$('boxB').onclick = () => { if (!V || living) return; letgo(); if (!send(refill({}, 3))) tip('No room right now. Join a few pieces first, then new ones come out.', 3800); };   // a tap on the box: a few more pieces, if there is room

// ---- the last piece is in: the picture comes to life
let endT, wide = 1; const lay = (x, y, w, r = 0) => { $('board').style.transform = `translate(${x}px, ${y}px) rotate(${r === 3 ? -90 : r * 90}deg) scale(${w / wide})`; };
function stage(bare) {   // the finished picture: it fills the screen behind the words, or it is there as a whole, as large as the screen allows
  const st = parseFloat(getComputedStyle($('play')).paddingTop) || 0; wide = Math.max(innerWidth, innerHeight * .8 * W / H); $('board').style.width = wide + 'px'; $('board').style.height = wide * H / W + 'px'; const w = bare ? Math.min(innerWidth, (innerHeight - st) * W / H) : wide; return [(innerWidth - w) / 2 - box.l, (bare ? Math.max(st, (innerHeight - w * H / W) / 2) : 0) - box.t, w];
}
function alive(fresh) {
  living = true; letgo(); far.k = null; $('tag').hidden = true; const id = cur, v = $('live'), p = $('play'), d = Z[id]; $('size').hidden = $('peek').hidden = true; p.style.setProperty('--shot', `url("${ART + id}_s.webp?2")`);
  const go = () => { if (cur !== id || !living) return; $('board').offsetWidth; p.classList.add('alive'); $('clean').classList.add('on', 'drift'); lay(...stage($('end').classList.contains('bare') && !fresh)); if (!v.src) v.src = ART + id + '.mp4'; v.muted = true; v.currentTime = 0; v.onplaying = () => { if (living) v.classList.add('on'); $('wake').hidden = true; }; const t = v.play(); if (t) t.catch(() => { if (cur === id && living && !v.error) { $('end').hidden = false; $('wake').hidden = false; } }); air(PICS[id][1]); ambience(id); };
  const m = B.took(d) / 60000, len = m < 1.5 ? 'about a minute' : m < 90 ? Math.round(m) + ' minutes' : m < 2160 ? Math.round(m / 60) + ' hours' : Math.round(m / 1440) + ' days', s = B.score(d); $('endS').textContent = (s[0] && s[1] ? `You built it together in ${len}. ` : `Built in ${len}. `) + share(d) + '.'; $('end').classList.remove('bare'); if (BOT) { const a = s[me], b = s[1 - me]; $('endT').textContent = a > b ? 'You win!' : a < b ? 'The computer wins!' : 'A draw!'; $('endT').style.fontSize = a < b ? 'min(50px, 12.4vw)' : ''; $('endS').textContent = `${a} to ${b} snaps, in ${len}.`; }
  clearTimeout(endT); endT = setTimeout(() => { if (cur === id && living) $('end').hidden = false; }, fresh ? 5400 : 700); const at = stage(false); $('board').hidden = false; if (!fresh) { lay(...at); return go(); }
  setTimeout(() => { if (cur !== id || !living || !V) return; const { O, r } = V.parts[0], z = zs(); lay(left() + O[0] * z, over() + O[1] * z, W * z, r); $('board').offsetWidth; $('clean').classList.add('on'); $('sweep').classList.remove('go'); $('sweep').offsetWidth; $('sweep').classList.add('go'); noise('win', .8); }, 420); setTimeout(go, 1500);
}
function calm() { living = false; clearTimeout(endT); quietAir(); const v = $('live'); v.pause(); v.onplaying = null; v.classList.remove('on'); v.removeAttribute('src'); v.load(); $('clean').classList.remove('on', 'drift'); $('sweep').classList.remove('go'); $('play').classList.remove('alive'); $('end').hidden = $('wake').hidden = $('board').hidden = true; $('end').classList.remove('bare'); }
$('wake').onclick = () => { wakeSound(); $('live').play().catch(() => {}); $('wake').hidden = true; };
$('hideB').onclick = e => { e.stopPropagation(); $('end').classList.add('bare'); lay(...stage(true)); }; $('play').addEventListener('click', () => { if (living && $('end').classList.contains('bare')) { $('end').classList.remove('bare'); lay(...stage(false)); } });

// things that drift over the whole screen: balloons, bubbles, butterflies, fireflies, snow
function air(kind) {
  const c = $('air'), x = c.getContext('2d'), R = Math.random, k = Math.min(2, devicePixelRatio || 1), N = { balloon: 8, bubble: 24, butterfly: 9, glow: 30, snow: 80 }[kind]; let last = 0, w = 0, h = 0; const id = cur;
  const fit = () => { w = innerWidth; h = innerHeight; c.width = w * k; c.height = h * k; }; fit(); const L = Array.from({ length: N }, () => ({ x: R() * w, y: R() * h, r: R(), p: R() * 6.28, v: .6 + R() * .8, c: Math.floor(R() * 5) }));
  const orb = (px, py, r, col, a) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, col); g.addColorStop(1, col + '00'); x.globalAlpha = a; x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 6.3); x.fill(); };
  const DRAW = {
    bubble(o, t, dt) { const r = 3 + o.r * 11; o.y -= (24 + r * 4) * o.v * dt; o.x += Math.sin(t * 1.3 + o.p) * 13 * dt; x.globalAlpha = .75; x.fillStyle = '#bfeeff1f'; x.strokeStyle = '#ffffffa0'; x.lineWidth = 1.2; x.beginPath(); x.arc(o.x, o.y, r, 0, 6.3); x.fill(); x.stroke(); x.beginPath(); x.arc(o.x, o.y, r * .68, 3.5, 4.5); x.strokeStyle = '#ffffffe0'; x.stroke(); },
    balloon(o, t, dt) { const a = 11 + o.r * 15, C = [['#1d4fc4', '#fff4d6'], ['#16a3c4', '#ffffff'], ['#3f7ff0', '#ffd257'], ['#123a8f', '#7fd4ff'], ['#5fb4f5', '#ffffff']][o.c]; o.y -= (7 + a * .5) * dt; o.x += Math.sin(t * .4 + o.p) * 9 * dt; x.save(); x.translate(o.x, o.y); x.rotate(Math.sin(t * .6 + o.p) * .05); x.globalAlpha = .96; x.beginPath(); x.arc(0, 0, a, Math.PI * .92, Math.PI * .08); x.quadraticCurveTo(a * .8, a * .7, a * .24, a * 1.3); x.lineTo(-a * .24, a * 1.3); x.quadraticCurveTo(-a * .8, a * .7, -a * .97, a * .25); x.closePath(); x.fillStyle = C[0]; x.fill(); x.save(); x.clip(); x.fillStyle = C[1]; for (const f of [-.62, 0, .62]) { x.beginPath(); x.ellipse(f * a, a * .1, a * .15, a * 1.5, -f * .25, 0, 6.3); x.fill(); } const g = x.createLinearGradient(-a, -a, a, a); g.addColorStop(0, '#ffffff66'); g.addColorStop(.45, '#ffffff00'); g.addColorStop(1, '#2a104055'); x.fillStyle = g; x.fillRect(-a, -a, a * 2, a * 2.4); x.restore(); x.strokeStyle = '#4a3220'; x.lineWidth = .9; x.beginPath(); x.moveTo(-a * .2, a * 1.3); x.lineTo(-a * .15, a * 1.68); x.moveTo(a * .2, a * 1.3); x.lineTo(a * .15, a * 1.68); x.stroke(); x.fillStyle = '#8a5a2b'; x.fillRect(-a * .2, a * 1.66, a * .4, a * .3); x.restore(); },
    butterfly(o, t, dt) { const a = 9 + o.r * 8, dir = Math.cos(o.p + t * .37); o.x += dir * 36 * o.v * dt; o.y += (Math.sin(o.p * 2 + t * .9) * 26 - 5) * dt; const f = .18 + .82 * Math.abs(Math.sin(t * 9 * o.v + o.p)); x.save(); x.translate(o.x, o.y); x.rotate(dir * .5); x.globalAlpha = .96; for (const m of [-1, 1]) { x.save(); x.scale(m * f, 1); const g = x.createRadialGradient(0, 0, a * .1, 0, 0, a * 1.7); g.addColorStop(0, ['#9fe6ff', '#7fc4ff', '#b7c9ff', '#8ff0ff', '#a9d8ff'][o.c]); g.addColorStop(.6, ['#1e7bf0', '#2a5fe0', '#4b55e6', '#1398d8', '#2f8bf5'][o.c]); g.addColorStop(1, '#0a1a4a'); x.fillStyle = g; x.strokeStyle = '#081233'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(a * .4, -a * 1.5, a * 1.7, -a * 1.3, a * 1.3, -a * .1); x.bezierCurveTo(a * 1.5, a * .7, a * .7, a * 1.3, 0, a * .25); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#ffffffc0'; x.beginPath(); x.arc(a * 1.1, -a * .75, a * .1, 0, 6.3); x.arc(a * .95, a * .55, a * .09, 0, 6.3); x.fill(); x.restore(); } x.fillStyle = '#081233'; x.beginPath(); x.ellipse(0, 0, 1.4, a * .55, 0, 0, 6.3); x.fill(); x.restore(); },
    glow(o, t, dt) { o.x += Math.cos(t * .6 + o.p * 3) * 20 * dt; o.y += (Math.sin(t * .8 + o.p * 5) * 16 - 5) * dt; const a = .2 + .8 * Math.max(0, Math.sin(t * 1.5 * o.v + o.p)) ** 2; orb(o.x, o.y, 8 + o.r * 13, '#6fc8ff', a * .85); orb(o.x, o.y, 3, '#f0fbff', a); },
    snow(o, t, dt) { const r = 1 + o.r * o.r * 3.4; o.y += (18 + r * 13) * dt; o.x += Math.sin(t * .7 + o.p) * 12 * dt; x.globalAlpha = .45 + .5 * o.r; x.fillStyle = '#fff'; x.beginPath(); x.arc(o.x, o.y, r, 0, 6.3); x.fill(); }
  };
  c.classList.add('on'); requestAnimationFrame(function frame(ms) {
    if (!living || cur !== id) { x.clearRect(0, 0, c.width, c.height); return; } requestAnimationFrame(frame); const t = ms / 1000, dt = Math.min(.05, t - last); last = t; if (w !== innerWidth || h !== innerHeight) fit(); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h);
    for (const o of L) { DRAW[kind](o, t, dt); if (o.y < -50) { o.y = h + 40; o.x = R() * w; } if (o.y > h + 50) { o.y = -40; o.x = R() * w; } if (o.x < -50) o.x = w + 40; if (o.x > w + 50) o.x = -40; }
  });
}
function quietAir() { $('air').classList.remove('on'); hush(); }
// ---- small things: reactions, sound, awake screen, newest page
let ac = null, amb = null; const bufs = {}, get = n => fetch('snd/' + n + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => bufs[n] = b);
function wakeSound() { if (ac) { if (ac.state !== 'running') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); for (const n of ['click', 'win']) get(n).catch(() => {}); } catch (e) {} }
const soundOn = () => mem.get('isa.sound') !== '0';
function noise(n, vol) { if (!ac || !bufs[n] || !soundOn() || document.hidden) return; const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = bufs[n]; if (n === 'click') s.playbackRate.value = .93 + Math.random() * .14; v.gain.value = vol; s.connect(v).connect(ac.destination); s.start(); }
async function ambience(id) { hush(); if (!ac || !soundOn()) return; const n = 'buo_' + id, my = amb = {}; try { const b = bufs[n] || await get(n); if (amb !== my || !living) return; const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = b; s.loop = true; v.gain.value = 0; v.gain.linearRampToValueAtTime(.55, ac.currentTime + 2.5); s.connect(v).connect(ac.destination); s.start(); my.s = s; my.v = v; } catch (e) {} }
function hush() { const a = amb; amb = null; if (a && a.s) { a.v.gain.cancelScheduledValues(ac.currentTime); a.v.gain.setTargetAtTime(0, ac.currentTime, .3); a.s.stop(ac.currentTime + 1.5); } }
const soundT = () => { const b = $('soundB'), on = soundOn(); b.ariaLabel = on ? 'Sound is on' : 'Sound is off'; b.innerHTML = LOOK.ico(on ? 'sound' : 'mute', 23); }; $('soundB').onclick = () => { mem.set('isa.sound', soundOn() ? '0' : '1'); soundT(); wakeSound(); }; soundT();
let wl; async function awake() { try { if (cur && !document.hidden && navigator.wakeLock) wl = await navigator.wakeLock.request('screen'); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); if (held) letgo(); if (ac) ac.suspend(); } else { awake(); if (ac) ac.resume(); say({ t: 'at', q: cur }); if (living) $('live').play().catch(() => {}); else if (cur === null) gallery(); newest(); } }); addEventListener('pagehide', save);
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { if (cur === null) return; measure(); if (living) lay(...stage($('end').classList.contains('bare'))); else kick(); }, 200); });
const BUILD = +(document.querySelector('meta[name="isa-build"]') || {}).content || 0; let askedAt = 0;
function newest() { if (now() - askedAt < 300000) return; askedAt = now(); fetch('./?b=' + askedAt, { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => { const m = /name="isa-build" content="(\d+)"/.exec(t), n = m ? +m[1] : 0, have = +(/[?&]u=(\d+)/.exec(location.search) || [])[1] || 0; if (n > BUILD && n > have) { save(); location.replace(location.pathname + '?u=' + n + (BOT ? '&cpu=1' : '') + location.hash); } }).catch(() => {}); }

function alone() {   // against the computer: the table lies on this phone, and the other hand is buo_cpu.js
  T = BUOCPU.table(me, { state: take }); if (T.S) take(T.S); $('levelR').hidden = false; CPU.levels($('level')); where(); addEventListener('pointerdown', () => { touched = now(); }, true); addEventListener('pointermove', () => { if (held) touched = now(); }, true);
  BUOCPU.play({ Z, cur: () => cur, boxes, event, held: () => held ? held.k : null, touched: () => touched, quiet: () => !!V && !living && built === Z[cur].g && $('size').hidden && $('peek').hidden }, me);
}
(function start() {   // who we are comes from the link and from the game room
  if (location.hash.length < 4 && mem.get('isa.link')) history.replaceState(null, '', '#' + mem.get('isa.link'));
  const q = new URLSearchParams(location.hash.slice(1)); secret = q.get('t') || ''; names = [q.get('a') || 'Player one', q.get('b') || 'Player two'].map(s => s.slice(0, 14)); const seat = mem.get('isa.seat.' + secret) ?? WHOSE;
  if (secret.length < 12 || (seat !== '0' && seat !== '1')) return location.replace('./' + location.hash); me = +seat; if (BOT) CPU.company(document.body, secret, me, names[1 - me], 'buo.html'); if (BOT) names[1 - me] = CPU.name; you = names[1 - me]; reel.glide(Math.max(0, ID.indexOf(mem.get('buo.last'))), true); $('tag').textContent = you; $('tag').style.setProperty('--c', COLOR[1 - me]); where(); newest();
  if (BOT) alone(); else table(secret, me, { state: take, older, event, peer(h) { far.here = h; if (h) say({ t: 'at', q: cur }); else { far.at = null; farGone(); } where(); }, line(ok) { up = ok; where(); }, old() {}, stale() { tip('Getting the newest version of the game', 8000); } }, { space: 'buo', ok: m => m.buo === 1 && !!m.z && typeof m.z === 'object', fix: m => m }).then(t => { T = t; if (t.S) take(t.S); say({ t: 'at', q: cur }); where(); });
  setInterval(() => { if (!document.hidden) say({ t: 'at', q: cur }); }, 9000);
  window.buoTest = { Z, far, get cur() { return cur; }, get living() { return living; }, get ready() { return !!V; }, get V() { return V; }, get held() { return held; }, get LIFT() { return held ? held.up : LIFT; }, rise: k => rise(V.of[k]), get fit() { return fit; }, get T() { return T; }, me, names, get still() { return !running && !fly.length; }, refresh() { update(null); },
    at(k, O) { const c = center(k, O || V.of[k].O, V.of[k].r), z = zs(); return [box.l + left() + c[0] * z, box.t + over() + c[1] * z]; }, get px() { return zs(); }, hitAt(px, py) { return hit(...spot(px, py)); }, top(k) { return this.hitAt(...this.at(k)); } };
})();
}
