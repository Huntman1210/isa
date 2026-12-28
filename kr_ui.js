// kr_ui.js  the screens of Karera!: the panels above and below the board, start, end, menu, small messages. It knows no rules and no network; kr_app.js tells it what to show
const KRU = (() => {
  const $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
  const safe = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), COLOR = ['Gold', 'Green', 'Coral', 'Blue'];
  function pic(img, src) { img.onload = () => { img.hidden = false; }; img.hidden = true; img.src = src + '?1'; if (img.complete && img.naturalWidth) img.onload(); }
  for (const b of document.querySelectorAll('.bg')) { b.onerror = () => b.classList.add('none'); if (b.complete && !b.naturalWidth) b.classList.add('none'); b.addEventListener('load', () => b.classList.remove('none')); }

  // ---- the die in the button and in the small places. The real one is painted by the pieces part (KRP.face); until then a drawn one
  const PIPS = [0, [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]], real = {};
  function flat(c, n) {   // a die seen from above: also in the lists, where it has to be plain
    const x = c.getContext('2d'), s = c.width, r = s * .22, a = s * .06; x.clearRect(0, 0, s, s); const g = x.createLinearGradient(0, 0, s * .4, s); g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#eadfc6'); x.fillStyle = '#c6b691'; x.beginPath(); x.roundRect(a, a + s * .03, s - 2 * a, s - 2 * a, r); x.fill(); x.fillStyle = g; x.beginPath(); x.roundRect(a, a - s * .01, s - 2 * a, s - 2 * a, r); x.fill();
    x.fillStyle = '#16264a'; for (const [u, v] of PIPS[n]) { x.beginPath(); x.arc(s / 2 + u * s * .235, s * .49 + v * s * .235, s * .082, 0, 7); x.fill(); }
  }
  function die(c, n) { c.dataset.n = n; if (!window.KRP || !KRP.face) return flat(c, n); let f = real[n]; const put = i => { if (c.dataset.n !== String(n)) return; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); }; if (!f) { try { f = KRP.face(n); } catch (e) {} if (!f) return flat(c, n); if (typeof f === 'string') { const i = new Image(); i.src = f; f = i; } real[n] = f; } if (f instanceof HTMLImageElement && !f.complete) { flat(c, n); f.addEventListener('load', () => put(f)); } else put(f); }

  // ---- the seats. seats: which play, four: how many pieces each has
  const at = {}; let sig = '';
  function players(me, seats, names, four) {
    const s = [me, seats, names, four].join('|'); if (s === sig) return; sig = s; for (const k in at) delete at[k]; const opp = (me + 2) % 4, side = seats.filter(q => q !== me && q !== opp), put = (e, q, big) => { at[q] = e; e.className = `seat s${q}` + (big ? '' : ' mini'); e.innerHTML = `<span class="tok">${safe(names[q][0])}</span><span class="nm">${safe(names[q])}</span><canvas class="last" width="84" height="84" hidden></canvas><span class="dots">${'<i></i>'.repeat(four)}</span>`; };
    put($('mine'), me, 1); put($('them'), opp, 1); $('them').querySelector('.tok').append(el('i', 'live')); $('bots').hidden = !side.length; if (side.length) { const m = $('bots').children; put(m[0], (me + 1) % 4); put(m[1], (me + 3) % 4); }
  }
  const home = (q, n) => at[q] && at[q].querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('on', i < n)), turn = q => { for (const k in at) at[k].classList.toggle('turn', +k === q); }, live = on => { for (const i of document.querySelectorAll('.tok .live')) { i.hidden = on === null; i.classList.toggle('on', !!on); } };
  const last = (q, n) => { const c = at[q] && at[q].querySelector('.last'); if (!c) return; c.hidden = !n; if (n) flat(c, n); };
  const cap = h => { const c = $('cap'); if (c.dataset.h === h) return; c.dataset.h = h; c.innerHTML = h; };
  function roll(can, n) { const b = $('dieB'); b.classList.toggle('can', !!can); b.disabled = !can; if (!n && !$('dieC').dataset.n) n = 6; if (n && $('dieC').dataset.n !== String(n)) die($('dieC'), n); } const thrown = on => $('dieB').classList.toggle('thrown', on);
  let kn; const knock = (t, b, f) => { if (kn) kn.remove(); kn = null; if (!t) return; kn = el('div', '', `<span>${safe(t)}</span><button>${b}</button>`); kn.id = 'knock'; kn.setAttribute('role', 'alert'); kn.lastChild.onclick = f; document.body.append(kn); };
  let gone; const note = (t, ms = 2600) => { const n = $('note'); n.textContent = t; n.hidden = !t; clearTimeout(gone); if (t) gone = setTimeout(() => { n.hidden = true; }, ms); };
  const banner = (t, ms = 1150) => { const b = $('banner'); b.textContent = t; b.style.animationDuration = ms + 'ms'; b.style.top = ms > 2000 ? '30%' : '';   // a win: the words stand above the dancing pieces
    b.classList.remove('go'); b.offsetWidth; b.classList.add('go'); };
  function pop(x, y, t) { const e = el('span', 'fxn', t); e.style.top = y + 'px'; $('game').append(e); const w = e.offsetWidth * .59 + 12; e.style.left = Math.max(w, Math.min(innerWidth - w, x)) + 'px'; e.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.18)', opacity: 1, offset: .22 }, { transform: 'scale(1)', opacity: 1, offset: .65 }, { transform: 'translateY(-34px)', opacity: 0 }], { duration: 850, easing: 'ease-out' }); setTimeout(() => e.remove(), 850); }

  const SH = ['menu', 'how']; for (const id of SH) { const v = $(id), off = () => { v.hidden = true; }; LOOK.sheet(v, off); v.querySelector('.x').onclick = off; }
  const close = () => { for (const id of SH) $(id).hidden = true; };
  // a row of choices: list [[words, small words]]
  function seg(id, list, on, go) { const s = $(id), k = JSON.stringify(list); if (s.dataset.k !== k) { s.dataset.k = k; s.innerHTML = ''; for (const [a, b] of list) { const e = el('button', '', `${a}<small>${b}</small>`); e.setAttribute('role', 'radio'); s.append(e); } } [...s.children].forEach((e, i) => { e.ariaChecked = String(i === on); e.onclick = () => go(i); }); }
  { const b = el('button', 'round', '?'); b.id = 'ruleB'; b.setAttribute('aria-label', 'How to play'); $('homeB').after(b); $('otherB').textContent = 'Change settings'; }
  function start(d) { $('start').hidden = false; seg('modes', d.modes, d.mode, d.setMode); seg('lens', d.lens, d.len, d.setLen); for (const [id, v, f] of [['easyB', d.easy, d.setEasy], ['botsB', d.bots, d.setBots]]) { $(id).ariaChecked = String(!!v); $(id).onclick = f; } $('easyB').querySelector('small').textContent = d.easyT; $('botsB').querySelector('small').textContent = d.botsT; $('goB').disabled = !d.ready; $('goB').textContent = d.ready ? d.go || 'Start the race' : 'Looking for your game'; $('goB').onclick = d.start; }
  function end(d) { document.querySelector('#end .bg').src = `art/kr/${d.left ? 'start' : 'end'}.webp?2`;   // no confetti when somebody left
      // d: { win, me, names, why, seats, st: { seat: { rolls, bumps, bumped, run } }, again, other, room }
    $('end').hidden = false; const t = $('endTok'); t.className = 'tok big s' + d.win; t.textContent = d.names[d.win][0]; $('endT').textContent = d.win === d.me ? 'You win!' : `${d.names[d.win]} wins!`; $('endS').textContent = d.why;
    const R = $('sumR'), S = $('sumS'), who = q => el('span', 'who s' + q, `<i></i><span>${q === d.me ? 'You' : safe(d.names[q])}</span>`); R.innerHTML = S.innerHTML = ''; R.append(el('span', 'lead', 'Rolls')); for (let n = 1; n <= 6; n++) { const c = el('canvas'); c.width = c.height = 78; flat(c, n); R.append(c); } S.append(el('span'), el('small', '', 'Bumps'), el('small', '', 'Got bumped'), el('small', '', 'Best turn'));
    for (const q of d.seats) { const s = d.st[q]; R.append(who(q)); for (const n of s.rolls) R.append(el('span', '', n)); S.append(who(q), el('span', '', s.bumps), el('span', '', s.bumped), el('span', '', s.run)); } $('againB').onclick = d.again; $('otherB').onclick = d.other; $('roomB').onclick = d.room;
  }
  function how(L) { const o = $('howL'); if (o.children.length) { o.lastChild.lastChild.textContent = L[L.length - 1]; return; } L.forEach((t, i) => { const li = el('li'), p = el('span', 'pc'), m = el('img', 'full'); m.alt = ''; p.append(m); pic(m, `art/kr/how${i + 1}.webp`); li.append(p, el('span', '', t)); o.append(li); }); const f = el('p', '', 'A six, a bump or a piece home: roll again. Three sixes in a row end your turn. One fair die for everyone, the computers too.'); f.id = 'howF'; f.style.cssText = 'text-align:center;text-wrap:balance;font-size:15.5px;line-height:1.25;font-weight:600;color:var(--navy2)'; o.after(f); }
  const load = k => { const c = $('cover'); if (!c) return; c.querySelector('u').style.transform = `scaleX(${Math.max(.08, k)})`; if (k >= 1) { c.classList.add('gone'); setTimeout(() => c.remove(), 500); } };
  return { $, el, safe, COLOR, pic, die, flat, players, home, turn, live, last, cap, roll, thrown, note, knock, banner, pop, close, start, end, how, load };
})();
