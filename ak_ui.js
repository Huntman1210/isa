// ak_ui.js  the screens of Akin!: bars, sheets, the luck card, start and end. It knows no rules and no network; ak_app.js tells it what to show
const AKU = (() => {
  const $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
  const num = n => Math.round(n).toLocaleString('en-US'), safe = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), COIN = '<i class="coin"></i>', price = n => `<span class="price">${COIN}${num(n)}</span>`;
  const KINDS = ['boat', 'balloon', 'plane', 'duck'], TOKEN = { boat: 'Sailboat', balloon: 'Balloon', plane: 'Seaplane', duck: 'Duck' };
  // plain drawings that show until a painted picture has arrived
  const LINE = { boat: 'M12 3v13M12 4c4 2 6 6 6.500 10H12M12 7c-2.500 1.500-4.500 4-5 7h5M4 17h16l-2 3.500H6z', balloon: 'M12 3a6.500 6.500 0 0 1 6.500 6.500c0 3.500-3 5.500-4.500 8h-4c-1.500-2.500-4.500-4.500-4.500-8A6.500 6.500 0 0 1 12 3zM10 20.500h4', plane: 'M3 12c5-1.500 12-1.500 18 0-6 1.800-13 1.800-18 0zM11 11V6h3v5M5 11 4 8M8 14v3h8v-3', duck: 'M9 10a3.500 3.500 0 1 1 5.500-2.800H18l-3 2.300c-.3 1 .5 1.700 2 1.700h3c0 5-3.500 8-8.500 8S4 17 4 12c2 1.500 4 1 5-2z', hut: 'M4 12l8-7 8 7M6 11v8h12v-8M10.500 19v-5h3v5' };
  const line = k => `<svg class="ico" viewBox="0 0 24 24"><path d="${LINE[k] || ''}"/></svg>`, V = '?1';
  function pic(img, src) { img.onload = () => { img.hidden = false; if (img.nextElementSibling && img.nextElementSibling.classList.contains('ico')) img.nextElementSibling.remove(); }; img.hidden = true; img.src = src + V; if (img.complete && img.naturalWidth) img.onload(); }
  const drawn = (k, src, c = '') => { const i = el('img', c); i.alt = ''; const w = document.createDocumentFragment(); w.append(i); w.append(el('span', '', line(k)).firstChild); pic(i, src); return w; };
  const token = kind => drawn(kind, `art/ak/t_${kind}.webp`);
  for (const b of document.querySelectorAll('.bg')) { b.onerror = () => b.classList.add('none'); if (b.complete && !b.naturalWidth) b.classList.add('none'); b.addEventListener('load', () => b.classList.remove('none')); }

  // ---- the two chips on top. The player of this phone is always on the left
  const shown = {}; let chips = [];
  function players(me, names, tok) { chips = me === 0 ? ['chipA', 'chipB'] : ['chipB', 'chipA']; for (const p of [0, 1]) { const c = $(chips[p]); c.classList.remove('s0', 's1'); c.classList.add('s' + p); c.querySelector('.nm').textContent = names[p]; const t = c.querySelector('.tok'); if (t.dataset.k !== tok[p]) { t.dataset.k = tok[p]; t.innerHTML = ''; t.append(token(tok[p])); if (p !== me) t.append(el('i', 'live')); } } }
  const chip = p => $(chips[p]), purse = p => { const c = chip(p).querySelector('.coin').getBoundingClientRect(); return { x: c.left + c.width / 2, y: c.top + c.height / 2 }; };
  function cash(p, n, now) {
    const b = chip(p).querySelector('.cash b'), from = shown[p]; if (from === n && b.textContent) return; shown[p] = n; clearInterval(b.run); if (now || from === undefined || LOOK.calm.matches) { b.textContent = num(n); return; }
    const t0 = performance.now(); b.run = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / 550); b.textContent = num(from + (n - from) * (1 - (1 - k) ** 3)); if (k === 1) clearInterval(b.run); }, 30);
  }
  function plus(p, n) { if (!n) return; const r = chip(p).getBoundingClientRect(), f = el('span', 'fly ' + (n > 0 ? 'up' : 'down'), (n > 0 ? '+' : '−') + num(Math.abs(n))); f.style.left = r.left + r.width / 2 + 'px'; f.style.top = r.bottom + 7 + 'px'; $('game').append(f); f.animate([{ transform: 'translate(-50%,-14px) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,0) scale(1.08)', opacity: 1, offset: .16 }, { transform: 'translate(-50%,0)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-12px)', opacity: 0 }], { duration: 1500, easing: 'ease-out' }); setTimeout(() => f.remove(), 1500); }
  const turn = p => { for (const q of [0, 1]) chip(q).classList.toggle('turn', q === p); }, live = on => { for (const i of document.querySelectorAll('.tok .live')) i.classList.toggle('on', !!on); };
  const round = (a, b) => { $('roundA').textContent = a; $('roundN').textContent = b; };

  // ---- the bar at the bottom: one line that tells, one row of buttons
  const cap = h => { const c = $('cap'); if (c.dataset.h === h) return; c.dataset.h = h; c.innerHTML = /^<(span|em)/.test(h) ? h : `<p>${h}</p>`; };
  // list: [{ t: words, n: price, c: class, id, go: function, next: true = this is the thing to tap }]
  let sig = ''; function buttons(list) {
    const s = JSON.stringify(list.map(b => [b.t, b.n, b.c, b.id, b.next])), box = $('btns'); if (s === sig) { [...box.children].forEach((e, i) => { e.onclick = list[i].go; }); return; } sig = s; box.innerHTML = '';
    for (const b of list) { const e = el('button', 'b ' + (b.c || '') + (b.next ? ' next' : ''), `<span>${b.t}</span>${b.n === undefined ? '' : price(b.n)}`); if (b.id) e.id = b.id; e.onclick = b.go; box.append(e); }
  }
  let gone; const note = (t, ms = 2600) => { const n = $('note'); n.textContent = t; n.hidden = !t; clearTimeout(gone); if (t) gone = setTimeout(() => { n.hidden = true; }, ms); };
  const banner = t => { const b = $('banner'); b.textContent = t; b.classList.remove('go'); b.offsetWidth; b.classList.add('go'); };
  const halo = at => { $('over').querySelectorAll('.halo').forEach(h => h.remove()); for (const p of at || []) { const h = el('i', 'halo'); h.style.left = p.x + 'px'; h.style.top = p.y + 'px'; $('over').append(h); } };

  // ---- sheets
  const SH = ['place', 'own', 'menu', 'how']; for (const id of SH) { const v = $(id), off = () => { v.hidden = true; if (v.off) v.off(); }; LOOK.sheet(v, off); v.querySelector('.x').onclick = off; }
  const close = () => { for (const id of SH) $(id).hidden = true; };
  const HOUSE = ['', 'hut', 'villa', 'resort'], LEVEL = ['No house', 'Hut', 'Villa', 'Resort'];
  // d: { name, group, g, pic, price, owner: { p, name, kind } | null, rents: [4], level, text: [lines], acts: [buttons] }
  function place(d) {
    const v = $('place'); v.className = 'veil g' + (d.g === undefined ? 'x' : d.g); $('plN').textContent = d.name; $('plG').textContent = d.group; pic($('plP').querySelector('img'), `art/ak/p_${d.pic}.webp`); const o = $('plO'); o.innerHTML = ''; o.className = '';
    if (d.owner) { o.className = 's' + d.owner.p; const t = el('span', 'tok'); t.append(token(d.owner.kind)); o.append(t, d.owner.name); } else if (d.price) o.innerHTML = 'Free: ' + price(d.price); o.hidden = !d.owner && !d.price;
    const B = $('plB'); B.innerHTML = '';
    if (d.rents) { const r = el('div', 'rent'); d.rents.forEach((n, l) => { const c = el('div', l === d.level ? 'now' : ''); if (l) c.append(drawn('hut', `art/ak/h_${HOUSE[l]}.webp`)); else c.append(el('span', 'bare')); c.append(el('span', '', LEVEL[l]), el('b', '', num(n))); r.append(c); }); B.append(r); }
    for (const t of d.text || []) B.append(el('p', '', t)); acts($('plA'), d.acts || []); v.hidden = false;
  }
  function acts(box, list) { box.innerHTML = ''; for (const b of list) { const e = el('button', 'b ' + (b.c || ''), `<span>${b.t}</span>${b.n === undefined ? '' : price(b.n)}`); if (b.id) e.id = b.id; e.disabled = !!b.off; e.onclick = b.go; box.append(e); } }

  // ---- the luck card: comes up big and turns over; a tap goes on. The other player's card goes away by itself
  let luckOff = null; function luck(d, done, ms) { const L = $('luck'); luckOff && luckOff(); const i = L.querySelector('img'); pic(i, `art/ak/c_${d.pic}.webp`); L.querySelector('b').textContent = d.name; L.querySelector('.tx').textContent = d.text; L.querySelector('em').textContent = ms ? d.who : 'Tap to go on'; L.hidden = false; const t0 = performance.now(); let t; const off = luckOff = () => { if (!luckOff) return; luckOff = null; clearTimeout(t); L.hidden = true; done(); }; $('luckB').onclick = () => { if (performance.now() - t0 > 380) off(); }; if (ms) t = setTimeout(off, ms); }

  // ---- start and end
  let pickG = ''; function start(d) {   // d: { me, mine, theirs, len, lens: [[name, words]], here, you, pick(kind), long(i), go() }
    $('start').hidden = false; $('withT').textContent = d.you === 'Computer' ? 'Against the computer' : d.here ? `${d.you} is here` : `${d.you} is away. You can start, the game waits`; $('withT').parentElement.classList.toggle('on', !!d.here);
    const T = $('toks'); if (!T.children.length) for (const k of KINDS) { const b = el('button'); b.dataset.k = k; b.setAttribute('role', 'radio'); b.ariaLabel = TOKEN[k]; b.append(token(k)); b.append(el('em')); T.append(b); }
    for (const b of T.children) { const k = b.dataset.k, o = k === d.theirs; b.ariaChecked = String(k === d.mine); b.classList.toggle('theirs', o); b.querySelector('em').textContent = o ? d.you : ''; b.disabled = o; b.onclick = () => d.pick(k); }
    const L = $('lens'); if (pickG !== String(d.lens)) { pickG = String(d.lens); L.innerHTML = ''; d.lens.forEach(([n, s]) => { const b = el('button', '', `${n}<small>${s}</small>`); b.setAttribute('role', 'radio'); L.append(b); }); } [...L.children].forEach((b, i) => { b.ariaChecked = String(i === d.len); b.onclick = () => d.long(i); }); $('goB').onclick = d.go;
  }
  function end(d) {   // d: { win: 0, 1, 2, me, names, kind, why, sum: [[word, a, b], ...] the last line is the total, again(), room() }
    const E = $('end'); E.hidden = false; const t = $('endTok'); t.className = 'tok big s' + (d.win < 2 ? d.win : d.me); t.innerHTML = ''; t.append(token(d.kind)); $('endT').textContent = d.win === 2 ? 'A tie!' : d.win === d.me ? 'You win!' : `${d.names[d.win]} wins!`; $('endS').textContent = d.why; const S = $('sum'), a = d.me, b = 1 - d.me; S.innerHTML = `<span></span><span>You</span><span>${safe(d.names[b])}</span>`;
    d.sum.forEach((r, i) => { const c = i === d.sum.length - 1 ? 'tot' : ''; S.append(el('span', c, r[0]), el('span', c, num(r[1 + a])), el('span', c, num(r[1 + b]))); }); $('againB').onclick = d.again; $('roomB').onclick = d.room;
  }
  // ---- how to play: six lines
  function how(L) { const o = $('howL'); if (o.children.length) return; for (const [k, src, t, full] of L) { const li = el('li'), p = el('span', 'pc'); if (src) p.append(drawn(k, src, full ? 'full' : '')); else p.innerHTML = k; li.append(p, el('span', '', t)); o.append(li); } }
  const load = k => { $('cover').querySelector('u').style.transform = `scaleX(${Math.max(.08, k)})`; if (k >= 1) { $('cover').classList.add('gone'); setTimeout(() => $('cover').remove(), 500); } };
  return { $, el, num, safe, price, COIN, KINDS, TOKEN, LEVEL, pic, token, players, purse, cash, plus, turn, live, round, cap, buttons, note, banner, halo, place, close, luck, get luckOpen() { return !!luckOff; }, tapLuck: () => luckOff && luckOff(), start, end, how, load };
})();
