// ak_board.js  the board of Akin!: a walnut table with 24 photo tiles around a map. Two globals with the calls ak_app.js needs: AKS (the tiles) and AKP (tokens, dice, houses, coins). No 3D: painted pictures, moved by the browser itself
// Who owns what is written on every tile: its whole frame and foot take the colour of the owner, with Yours or Pay and the rent on it
(() => {
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }, nap = ms => new Promise(r => setTimeout(r, ms)), A = 'art/ak/', V = '?3', N = 24, calm = matchMedia('(prefers-reduced-motion: reduce)');
const SHORT = { home: 'Home', luck: 'Luck', market: 'Market', ferry: 'Ferry', pot: 'Treasure', storm: 'Storm', tidepool: 'Cove', driftwood: 'Beach', kite: 'Kite Hill', lemon: 'Lemons', mill: 'Mill', honey: 'Honey', lantern: 'Quay', clock: 'Clock', light: 'Lighthouse', cloud: 'Terrace', pine: 'Lodge', waterfall: 'Falls', pearl: 'Lagoon', palace: 'Palace', star: 'Stars' };
// the way around: 5 tiles across, 9 down. Home is in the middle at the bottom, the way goes left and up, like a clock
const cell = i => { const k = (i + 2) % N; return k < 5 ? [4 - k, 8] : k < 13 ? [0, 12 - k] : k < 17 ? [k - 12, 0] : [4, k - 16]; };
let view, seen = -1, box, tiles = [], own = new Array(N).fill(-1), S = null, W = 0, H = 0, P = { top: 66, bottom: 116 }, cw = 80, ch = 70, pot, potN, tray, dice = [], lists = [], quick = 1, jobs = new Set(), tok = [null, null], lvl = new Array(N).fill(0);
const AKS = window.AKS = {}, AKP = window.AKP = { on() {}, purse: () => ({ x: 0, y: 0 }) }, say = n => { try { AKP.on(n); } catch (e) {} }, me = () => window.AKT ? AKT.me : 0, name = p => p === me() ? 'Yours' : (AKT.names[p] || '');
const mid = i => { const [c, r] = cell(i); return { x: (c + .5) * cw + 4, y: P.top + (r + .5) * ch }; }, foot = () => Math.max(30, Math.min(34, ch * .44));

function label(i) {
  const e = tiles[i], s = AK.STOPS[i], p = own[i]; if (!e || s.k !== 'place') return; const whole = p >= 0 && AK.PLACES.filter(j => AK.STOPS[j].g === s.g).every(j => own[j] === p);
  e.classList.toggle('s0', p === 0); e.classList.toggle('s1', p === 1); e.classList.toggle('own', p >= 0); e.classList.toggle('my', p === me()); e.querySelector('.x3').hidden = !whole;
  const n = p < 0 ? s.price : AK.rentAt(i, lvl[i], whole); e.querySelector('.low').innerHTML = p < 0 ? `<i class="coin"></i>${n}` : p === me() ? `Yours · ${n}` : `Pay ${n}`; e.ariaLabel = `${s.n}, ${p < 0 ? 'free, ' + n : name(p) + ', rent ' + n}`;
}
const count = () => lists.forEach((b, k) => { const p = k ? 1 - me() : me(), n = own.filter(o => o === p).length; b.className = 'mylist s' + p; b.innerHTML = `<b>${n}</b><span>${k ? AKU.safe(AKT.names[p] || '') : 'Your places'}</span>`; });
const labels = () => { for (let i = 0; i < N; i++) label(i); count(); };

// ---- AKS: the tiles
AKS.init = async () => {
  const sea = document.getElementById('sea'); sea.hidden = true; box = el('div'); box.id = 'board'; sea.after(box); box.append(el('div', 'map', '<i></i>')); view = el('div', 'view', '<img alt=""><img alt=""><b></b>'); view.onclick = () => seen >= 0 && AKS.onView && AKS.onView(seen); box.append(view);
  for (let i = 0; i < N; i++) { const s = AK.STOPS[i], e = el('div', 'tile ' + (s.k === 'place' ? 'g' + s.g : 'spec'), `<img alt="" src="${A}b_${s.pic}.webp${V}" draggable="false"><span class="x3" hidden>×3</span><span class="lots"></span><span class="ft"><b>${s.g < 0 ? '' : '<i></i>'}${SHORT[s.pic === 'shell' ? 'luck' : s.pic]}</b>${s.k === 'place' ? '<em class="low"></em>' : ''}</span>`); tiles.push(e); box.append(e); }
  pot = el('div', 'pot', `<img alt="" src="${A}chest.webp${V}"><span><i class="coin"></i><b>0</b></span>`); potN = pot.querySelector('b'); box.append(pot); tray = el('div', 'tray'); for (const k of [0, 1]) { const d = el('div', 'die', '<u></u><i></i>'); tray.append(d); dice.push(d); } tray.hidden = true; box.append(tray);
  for (const k of [0, 1]) { const b = el('button', 'mylist'); b.id = k ? 'listB' : 'listA'; b.onclick = () => AKS.onList && AKS.onList(k ? 1 - me() : me()); box.append(b); lists.push(b); }
  await Promise.race([Promise.all([...box.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => 0) : 0)), nap(6000)]); new Image().src = A + 'dice.webp' + V; AKS.ready = true; return AKS;
};
AKS.size = (w, h, p) => {
  W = w; H = h; P = p || P; const room = H - P.top - P.bottom; cw = (W - 8) / 5; ch = Math.min(room / 9, cw * 1.12); P = { ...P, top: P.top + (room - ch * 9) / 2 }; if (!box) return; const st = box.style; st.setProperty('--cw', cw + 'px'); st.setProperty('--ch', ch + 'px'); st.setProperty('--ft', foot() + 'px');
  tiles.forEach((e, i) => { const m = mid(i); e.style.left = m.x - cw / 2 + 'px'; e.style.top = m.y - ch / 2 + 'px'; }); st.setProperty('--ml', 4 + cw + 'px'); st.setProperty('--mt', P.top + ch + 'px'); st.setProperty('--mw', cw * 3 + 'px'); st.setProperty('--mh', ch * 7 + 'px'); rest(true);
};
AKS.screen = i => ({ ...mid(i), r: Math.min(cw, ch) / 2 }); AKS.hit = (x, y) => tiles.findIndex((e, i) => { const m = mid(i); return Math.abs(x - m.x) < cw / 2 && Math.abs(y - m.y) < ch / 2; });
AKS.mark = (i, k) => { const e = tiles[i]; if (!e) return; e.classList.toggle('here', k === 'here'); if (k === 'here') look(i); e.classList.toggle('can', k === 'can'); box.classList.toggle('pick', !!box.querySelector('.can')); };
// the big photo in the middle: where the player of this turn stands
function look(i) { if (i === seen || !view) return; seen = i; const [a, b] = view.querySelectorAll('img'), s = AK.STOPS[i], on = a.classList.contains('on') ? b : a, off = on === a ? b : a; on.onload = () => { if (seen !== i) return; on.classList.add('on'); off.classList.remove('on'); view.lastChild.textContent = s.n; }; on.src = `${A}p_${s.pic}.webp${V}`; }
AKS.touch = i => { if (i >= 0 && !calm.matches) tiles[i].animate([{ transform: 'scale(1)' }, { transform: 'scale(.93)' }, { transform: 'scale(1)' }], 200); };
AKS.owner = (i, p) => { if (own[i] === p) return; const old = own[i]; own[i] = p; if (!box) return; for (let j = 0; j < N; j++) if (AK.STOPS[j].g === AK.STOPS[i].g) label(j); count(); if (p >= 0 && S && old !== p && !calm.matches) tiles[i].animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)', offset: .35 }, { transform: 'scale(1)' }], { duration: 620, easing: 'cubic-bezier(.3,1.5,.5,1)' }); };

// ---- AKP: what moves. Every movement can be ended at once
function run(e, frames, o) { if (calm.matches) o = { ...o, duration: 60 }; const a = e.animate(frames, { fill: 'none', ...o, duration: o.duration / quick, delay: (o.delay || 0) / quick }); jobs.add(a); const off = () => jobs.delete(a); return a.finished.then(off, off); }
const size = () => Math.min(56, Math.max(40, ch * .74)), spot = (i, p) => { const m = mid(i), both = tok[0] && tok[1] && tok[0].pos === tok[1].pos; const half = size() / 2 + 2; return { x: Math.max(half, Math.min(W - half, m.x + (both ? (p ? .21 : -.21) * cw : -.12 * cw))), y: m.y - ch * .5 + (ch - foot()) * .86 }; };
const at = q => `translate(${q.x}px,${q.y}px)`;
function rest(now) { for (const p of [0, 1]) { const o = tok[p]; if (!o || o.busy) continue; const q = spot(o.pos, p), t = at(q); o.e.style.setProperty('--sz', size() + 'px'); if (o.e.style.transform === t) continue; const from = o.e.style.transform; o.e.style.transform = t; if (!now && from) run(o.e, [{ transform: from }, { transform: t }], { duration: 220, easing: 'ease-out' }); } }
AKP.init = async () => AKP; AKP.busy = () => jobs.size > 0; AKP.fast = on => { quick = on ? 3 : 1; for (const a of jobs) a.playbackRate = quick; }; let skipped = 0; AKP.skip = () => { skipped++; for (const a of [...jobs]) try { a.finish(); } catch (e) {} };
AKP.token = (p, kind) => { let o = tok[p]; if (o && o.kind === kind) return; if (!o) { o = tok[p] = { pos: 0, e: el('div', 'token s' + p, '<u></u><i></i><img alt="">') }; box.append(o.e); } o.kind = kind; o.e.querySelector('img').src = `${A}t_${kind}.webp${V}`; rest(true); };
AKP.hop = async (p, path) => {
  const o = tok[p], my = skipped; path = (Array.isArray(path) ? path : [path]).slice(); if (path[0] === o.pos && path.length > 1) path.shift(); o.busy = true; o.e.classList.add('up'); const pic = o.e.querySelector('img');
  for (const i of path) { if (my !== skipped) break; const a = o.e.style.transform; o.pos = i; const b = at(spot(i, p)), d = path.length > 8 ? 190 : 270; o.e.style.transform = b; run(pic, [{ transform: 'translateY(0) scale(1.04,.94)' }, { transform: `translateY(${-ch * .42}px) scale(1)`, offset: .45 }, { transform: 'translateY(0) scale(1)' }], { duration: d, easing: 'ease-in-out' }); await run(o.e, [{ transform: a }, { transform: b }], { duration: d, easing: 'cubic-bezier(.45,.1,.55,.9)' }); say('hop'); }
  o.pos = path[path.length - 1]; look(o.pos); o.busy = false; o.e.classList.remove('up'); rest();
};
// dice: real renders of an ivory die. While they fly the pictures change quickly, then the right side lies on top
const face = (d, n) => { d.lastChild.style.backgroundPosition = `${(n % 6) * 20}% ${Math.floor(n / 6) * 100 / 3}%`; }, FINAL = (v, k) => (k ? 6 : 0) + v - 1;
AKP.roll = async (a, b) => {
  const my = skipped; tray.hidden = false; say('dice'); const go = (d, v, k) => { let f = Math.floor(Math.random() * 12), n = 0; const T = 1000 + k * 170, t0 = performance.now(), tick = () => { const x = (performance.now() - t0) * quick / T; if (x >= .84 || my !== skipped) return face(d, FINAL(v, k)); if (++n) { f = (f + 5) % 12; face(d, 12 + f); } setTimeout(tick, (45 + 95 * x * x) / quick); }; tick();
    const s = k ? 1 : -1; run(d.firstChild, [{ transform: `translate(${120 * s}px,170px) scale(.5)`, opacity: 0 }, { transform: 'translate(0,0) scale(1)', opacity: 1, offset: .84 }, { transform: 'none', opacity: 1 }], { duration: T, easing: 'linear' });
    return run(d.lastChild, [{ transform: `translate(${130 * s}px,170px) scale(1.5)` }, { transform: `translate(${52 * s}px,-46px) scale(1.34)`, offset: .3 }, { transform: `translate(${28 * s}px,8px) scale(1)`, offset: .5 }, { transform: `translate(${10 * s}px,-20px) scale(1.12)`, offset: .66 }, { transform: 'translate(0,0) scale(1)', offset: .84 }, { transform: 'translate(0,-3px) scale(1.01)', offset: .9 }, { transform: 'none' }], { duration: T, easing: 'linear' }); };
  await Promise.all([go(dice[0], a, 0), go(dice[1], b, 1)]); face(dice[0], FINAL(a, 0)); face(dice[1], FINAL(b, 1));
};
const houses = i => { tiles[i].querySelector('.lots').innerHTML = lvl[i] ? `<img alt="" src="${A}h_${['', 'hut', 'villa', 'resort'][lvl[i]]}.webp${V}">` : ''; };
AKP.build = async (i, n) => { lvl[i] = n; houses(i); label(i); say('build'); const g = tiles[i].querySelector('.lots img'); if (g) await run(g, [{ transform: 'translateY(-46px) scale(1.7)', opacity: 0 }, { transform: 'translateY(0) scale(1.15,.85)', opacity: 1, offset: .55 }, { transform: 'none' }], { duration: 620, easing: 'ease-in' }); };
const point = w => { const c = { x: 4 + cw * 2.5, y: P.top + ch * 4.6 }; if (w.player !== undefined) return AKP.purse(w.player); if (w.pot) { const r = pot.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .4 }; } return w.stop !== undefined ? mid(w.stop) : c; };
AKP.coins = async (from, to, n) => { if (!(n > 0)) return; const a = point(from), b = point(to), m = Math.max(2, Math.min(12, Math.round(Math.sqrt(n) * .55))), all = [], my = skipped; if (m > 5) say('coins');
  for (let k = 0; k < m; k++) { const c = el('i', 'coin flycoin'); box.parentElement.append(c); const j = (Math.random() - .5) * 34, u = (Math.random() - .5) * 26, up = Math.min(a.y, b.y) - 40 - Math.random() * 40; all.push(run(c, [{ transform: `translate(${a.x + j}px,${a.y + u}px) scale(.4)`, opacity: 0 }, { transform: `translate(${a.x + j}px,${a.y + u}px) scale(1.15)`, opacity: 1, offset: .16 }, { transform: `translate(${(a.x + b.x) / 2 + j}px,${Math.max(P.top - 20, (a.y + b.y) / 2 - 40 + u)}px) scale(1.2)`, opacity: 1, offset: .55 }, { transform: `translate(${b.x}px,${b.y}px) scale(.7)`, opacity: 1 }], { duration: 640, delay: k * 45, easing: 'ease-in-out', fill: 'both' }).then(() => { c.remove(); if (m <= 5 && my === skipped) say('coin'); })); } await Promise.all(all); };
let was = -1; AKP.pot = n => { n = Math.max(0, n | 0); if (n === was) return; const up = n > was && was >= 0; was = n; potN.textContent = n.toLocaleString('en-US'); pot.classList.toggle('none', !n); if (up) run(pot, [{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 380 }); };
AKP.cheer = async p => { const o = tok[p]; if (!o) return; o.e.classList.add('up'); await run(o.e.querySelector('img'), [0, 1, 0, .8, 0, .5, 0].map(k => ({ transform: `translateY(${-k * 44}px) scale(${1 + k * .25})` })), { duration: 1300 }); o.e.classList.remove('up'); };
AKP.dice = d => { if (!d) return; tray.hidden = false; face(dice[0], FINAL(d[0], 0)); face(dice[1], FINAL(d[1], 1)); };
AKP.sync = T => { AKP.skip(); S = T; for (const p of [0, 1]) { AKP.token(p, T.tok[p]); tok[p].pos = T.pos[p]; tok[p].busy = false; } T.b.forEach((b, i) => { if (lvl[i] !== b.length) { lvl[i] = b.length; houses(i); } }); own = [...T.own]; labels(); if (T.d) AKP.dice(T.d); else tray.hidden = true; AKP.pot(T.pot); rest(true); };
})();
