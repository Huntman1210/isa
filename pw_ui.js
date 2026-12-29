// pw_ui.js  everything you see and touch in Superpowers beside the cards: picking a power, the button with its lights, the other one's sign, aiming, ice and shield signs, words. app.js makes it with POWERUI(host) and asks it at a few places; the rules are pw_rules.js, the big moments pw_fx.js
window.POWERUI = H => {
  const { $ } = H, PW = window.PW, BY = Object.fromEntries(PW.LIST.map(x => [x.id, x])), PIC = (id, lv = 1) => `art/power/${id}_${lv}.webp?4`, NAME = (id, lv = 1) => BY[id].name + ['', ' II', ' III'][lv - 1], make = (tag, id, cls, html = '') => { const e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; e.innerHTML = html; return e; };
  const HUE = { fire: ['#ffc58a', '#ff6417'], ice: ['#dcf6ff', '#45b4ff'], lightning: ['#d8ccff', '#8257ff'], time: ['#a2f8ea', '#0fb3a4'], mind: ['#ffbdf3', '#dd2f9d'], shield: ['#fff0b8', '#e9a51b'], magnet: ['#ffc1b8', '#d9322d'], portal: ['#abffc9', '#7f52ff'] }, tone = (e, id) => { e.style.setProperty('--a', HUE[id][0]); e.style.setProperty('--b', HUE[id][1]); }, rgb = id => HUE[id][1].match(/\w\w/g).map(x => (parseInt(x, 16) / 255) ** 1.4), $me = () => H.me(), $you = () => 1 - H.me(), S_ = () => H.T() && H.T().S;
  // how a power grows, in words: the three numbers are what it does the first, the second and the third time
  const G3 = id => `<q>${BY[id].n.join(' › ')}</q>`, GROWS = { fire: `Burn ${G3('fire')} of your cards`, ice: `Freeze ${G3('ice')} of their cards, and their power`, lightning: `Strike ${G3('lightning')} of your cards into their hand`, time: `Play ${G3('time')} more cards before they move`, mind: `See their hand and swap ${G3('mind')} cards`, shield: `The next attack bounces back, and they draw ${G3('shield')} more`, magnet: `Throw off every card of ${G3('magnet')} colors`, portal: `Trade hands, then play ${G3('portal')} more` };
  const MORE = { fire: 'You choose which.', ice: 'One card thaws in each of their turns. Until the last one is free, their power gets no lights and cannot be used.', lightning: 'You choose which.', time: '', mind: 'You give back as many as you take.', shield: 'It stays up until something hits it.', magnet: 'One card always stays in your hand.', portal: '' };
  const lvl = (S, p) => S.pw.id[p] ? PW.level(S, p) : 1, needs = (S, p, id) => S.pw.id[p] ? PW.need(S, p) : BY[id].need[0], amount = (id, lv) => BY[id].n[lv - 1], line = (id, lv) => PW.says(id, lv), cards_ = n => n === 1 ? 'one card' : n + ' cards';
  const THEIRS = (id, lv) => { const n = amount(id, lv); return { fire: `burns ${n} of their cards`, ice: `freezes ${n} of your cards and your power`, lightning: `strikes ${cards_(n)} into your hand`, time: `plays ${n} more cards before you move`, mind: `sees your hand and swaps ${n === 1 ? 'one card' : `up to ${n} cards`}`, shield: `your next attack bounces back and you draw ${n} more`, magnet: `throws off every card of ${n === 1 ? 'one color' : n + ' colors'}`, portal: 'trades hands with you' + (n ? `, then plays ${n} more` : '') }[id]; };
  const list = n => n === 1 ? '1 card' : n + ' cards', you = () => H.names()[$you()];
  setTimeout(() => { for (const x of PW.LIST) for (const l of [1, 2, 3]) new Image().src = PIC(x.id, l); }, 1500);
  for (const e of document.querySelectorAll('.by')) e.textContent = 'Made up by ' + H.names()[0];
  { const u = $('rulesU'); u.querySelector('.fan').innerHTML = `<img src="${PIC('lightning', 2)}" alt="" width="62" height="62">`; const g = make('li', '', '', `<span class="fan"><img src="${PIC('fire', 3)}" alt="" width="62" height="62"></span><div><b>It grows</b><p>Every time you use it, your power comes back stronger: the second time big, the third time huge. After that it starts small again. The ground in front of you shows it: when it reaches the middle, the huge one is next.</p></div>`);
    u.after(g, ...PW.LIST.map(x => { const e = make('li', '', 'pwr', `<span class="fan"><img src="${PIC(x.id, 3)}" alt="" width="62" height="62" loading="lazy"></span><div><b>${x.name}</b><p>${GROWS[x.id]}. ${MORE[x.id]}</p><small>${'<i></i>'.repeat(x.need[0])}<em>${x.need.join(' › ')} lights</em></small></div>`); tone(e, x.id); return e; })); }

  // ---- the lights around a power: small glass tubes in a dark ring, one after the other from the top
  const lamps = (n, R, r) => `<svg class="ring" viewBox="-44 -44 88 88" aria-hidden="true"><circle class="trk" r="${R}"/>${Array.from({ length: n }, (_, i) => { const g = (r + 3.4) / R / 2, at = (a, q = R) => `${(q * Math.sin(a)).toFixed(2)} ${(-q * Math.cos(a)).toFixed(2)}`, a = i / n * 2 * Math.PI + g, b = (i + 1) / n * 2 * Math.PI - g, d = q => `M${at(a, q)}A${q} ${q} 0 0 1 ${at(b, q)}`; return `<g style="--w:${r}px"><path class="hal" d="${d(R)}"/><path class="soc" d="${d(R)}"/><path class="gem" d="${d(R)}"/><path class="shi" d="${d(R + r * .16)}"/></g>`; }).join('')}</svg>`;
  function dress(e, id, lv, n, lit, R, r) {   // a medallion with its lights; only what changed moves. When the level changes the sign turns into the next one
    const key = id && id + lv; if (e.dataset.id !== key) { const grew = id && e.dataset.id && e.dataset.id.slice(0, -1) === id; e.dataset.id = key; const old = grew && e.querySelector('img'); e.innerHTML = id ? lamps(n, R, r) + `<img src="${PIC(id, lv)}" alt="" width="512" height="512">` : '<i>?</i>'; if (id) tone(e, id); if (old && !H.calm()) { old.className = 'was'; e.append(old); setTimeout(() => old.remove(), 900); e.classList.remove('grew'); e.offsetWidth; e.classList.add('grew'); } }
    e.querySelectorAll('.ring g').forEach((g, i) => { const on = i < lit; if (on !== g.classList.contains('on')) { g.classList.toggle('on', on); g.style.transitionDelay = (on ? i : n - i) * 40 + 'ms'; } });
  }
  const btn = make('button', 'pwB'), lab = make('div', 'pwL', '', '<p><b></b><em></em></p><span></span>'), his = make('button', 'pwY'), tip = make('div', 'pwTip', 'tip'), cold = make('div', 'pwIce'), no = make('button', 'pwNo', 'btn over', 'Not now'), yes = make('button', 'pwGo', 'btn main');
  tip.hidden = true; $('bar').prepend(btn, lab, no); $('bar').append(yes); $('ttl').prepend(his); $('table').append(cold, tip);

  // ---- at the start of a round: one of three
  const box = make('div', 'pwPick', '', '<h2>Pick your power</h2><p>Every card you play lights it up. Each time you use it, it comes back stronger.</p><div></div>'), row = box.lastChild; box.hidden = true; $('table').append(box); let wish = null;
  function offer(S) {
    const w = S && S.pw, open = !!w && S.win < 0 && !w.id[$me()] && !picked(S); if (!open) { box.hidden = true; return; } const G = H.G(), key = S.gid + '.' + $me(); box.style.top = G.st + 60 + 'px'; box.style.height = (G.H < 500 ? G.H - G.st - 68 : Math.max(250, G.handTop - G.st - 68)) + 'px';
    if (box.dataset.key !== key) { box.dataset.key = key; row.replaceChildren(...w.offer[$me()].map((id, i) => { const b = make('button', '', 'pwc', `<u style="background-image:url(art/power/t_${id}.webp?3)"></u><s>${[1, 2, 3].map(l => `<img src="${PIC(id, l)}" alt="" width="512" height="512">`).join('')}</s><b>${BY[id].name}</b><span>${GROWS[id]}</span><small>${'<i></i>'.repeat(BY[id].need[0])}<em>${BY[id].need[0]} lights</em></small>`); tone(b, id); b.style.setProperty('--i', i); b.dataset.id = id; b.onclick = () => take(id, b); return b; })); } box.hidden = false;
  }
  const picked = S => wish && S && wish.gid === S.gid ? wish.id : '', chosen = S => S.pw.id[$me()] || picked(S);
  try { wish = JSON.parse(H.mem.get('isa.pick')); } catch (e) {}
  function take(id, b) {
    const S = S_(); if (!S || !S.pw || chosen(S)) return; H.wake(); H.noise('toss'); H.buzz(18); wish = { gid: S.gid, id }; H.mem.set('isa.pick', JSON.stringify(wish)); fly(b, id); settle(); if (S_() === S) H.redraw();
  }
  function fly(b, id) {   // the chosen medallion goes to its place beside the hand
    if (H.calm()) return; const img = b.querySelector('s'), a = img.getBoundingClientRect(), G = H.G(), f = make('img', '', 'pwFly'); f.src = PIC(id); f.style.width = f.style.height = a.width + 'px'; $('table').append(f); btn.classList.add('late');
    requestAnimationFrame(() => { const c = btn.getBoundingClientRect(), x1 = c.left + c.width / 2 - a.width / 2, y1 = c.top + c.height / 2 - a.width / 2, k = c.width / a.width || .5; f.animate([{ transform: `translate(${a.left}px,${a.top}px) scale(1)` }, { transform: `translate(${a.left}px,${a.top - 16}px) scale(1.16)`, offset: .28, easing: 'cubic-bezier(.5,0,.3,1)' }, { transform: `translate(${x1}px,${y1}px) scale(${k})` }], { duration: 640, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' }).onfinish = () => { f.remove(); btn.classList.remove('late'); btn.classList.add('land'); setTimeout(() => btn.classList.remove('land'), 700); H.noise('place', .7); }; });
  }
  function settle() {   // only the phone whose turn it is changes the table: the other one asks for it until it is done
    const S = S_(); if (!S || !S.pw || S.win >= 0 || S.pw.id[$me()] || !picked(S)) return; if (S.turn === $me()) H.put(PW.choose(S, $me(), wish.id)); else H.T().say({ t: 'pw', gid: S.gid, id: wish.id });
  }

  // ---- my button, the words beside it, the other one's sign
  let aim = null, said = '';
  function paint(S) {
    const w = S && S.pw, on = !!w, tb = $('table'); tb.classList.toggle('power', on); if (!on || (aim && (S.n !== aim.n || S.turn !== $me()))) { aim = null; } tb.classList.toggle('aim', !!aim); offer(S); const id = on && S.win < 0 ? chosen(S) : ''; btn.hidden = lab.hidden = !id || !!aim; his.hidden = !on; no.hidden = yes.hidden = !aim; if (!on) { cold.replaceChildren(); tip.hidden = true; if (H.D3()) { H.D3().back(false); H.D3().tone(null); } return; }
    if (H.D3()) { H.D3().back(!!aim && aim.id === 'mind'); H.D3().tone(aim ? rgb(aim.id) : null); }
    if (id) {
      const lv = lvl(S, $me()), n = needs(S, $me(), id), lit = w.lit[$me()], why = PW.why(S, $me()), full = lit >= n, up = !!w.up[$me()], fro = w.ice[$me()].length, show = up ? +w.up[$me()] || 1 : lv; dress(btn, id, show, n, up ? n : lit, 38, 6.4); tone(lab, id); btn.classList.toggle('full', full && !fro); btn.classList.toggle('go', !why); btn.classList.toggle('up', up); btn.classList.toggle('iced', !!fro); lab.classList.toggle('full', (full || up) && !fro); lab.classList.toggle('iced', !!fro);
      const left = n - lit, t = fro ? 'is frozen' : up ? 'is up' : !w.id[$me()] ? 'is yours' : left > 0 ? (left === 1 ? '1 more light' : left + ' more lights') : why ? (S.turn === $me() ? why.toLowerCase() : 'ready') : 'ready, tap it!', does = fro ? (fro === 1 ? 'Free again after your next turn' : `Free again after ${fro} of your turns`) : up ? `The next attack bounces back, ${you()} draws ${amount('shield', show)} more` : line(id, lv); lab.querySelector('b').textContent = NAME(id, show); lab.querySelector('em').textContent = t; lab.lastChild.textContent = does; btn.setAttribute('aria-label', `${NAME(id, show)}, ${t}. ${does}`);
      const told = S.gid + '.' + ((w.k || [])[$me()] || 0); if (full && !why && said !== told) { const first = said.split('.')[0] !== String(S.gid); said = told; H.noise('fan', .5); H.buzz(30); if (first && !lab.offsetWidth) note(3600); }
    }
    { const y = $you(), q = w.id[y], lv = q ? lvl(S, y) : 1, n = q ? PW.need(S, y) : 0, up = !!w.up[y]; dress(his, q, up ? +w.up[y] || 1 : lv, n, q ? (up ? 9 : w.lit[y]) : 0, 37.5, 8); his.classList.toggle('full', !!q && w.lit[y] >= n && !w.ice[y].length); his.classList.toggle('up', up); his.classList.toggle('iced', !!w.ice[y].length); his.setAttribute('aria-label', q ? `${you()} has ${NAME(q, lv)}, ${w.lit[y]} of ${n} lights` : `${you()} has no power yet`); }
    if (aim) { const a = aim, m = a.mine.length, ok = a.id === 'magnet' ? m > 0 : a.id === 'mind' ? m > 0 && m === a.takes.length : m === a.want; tone(yes, a.id); yes.textContent = a.id === 'fire' ? 'Burn ' + (a.want === 1 ? 'it' : a.want) : a.id === 'lightning' ? 'Strike' : a.id === 'magnet' ? (m ? 'Throw off ' + m : 'Throw off') : m > 1 ? 'Swap ' + m : 'Swap'; yes.classList.toggle('off', !ok); }
    ice(S);
  }
  function ice(S) {   // frozen cards: the ice itself comes from pw_fx.js (without it from table3d.js), here only the small sign with the turns until this card is free
    const w = S.pw, D3 = H.D3(), want = []; for (const p of [0, 1]) for (const k of S.hands[p]) { const f = S.win < 0 && w.ice[p].includes(k), e = H.card(k); if (D3) D3.ice(k, f && !FX ? 1 : 0); if (e) e.classList.toggle('ice', f); if (f && e && e.at) want.push([k, p, e]); }
    for (const b of [...cold.children]) if (!want.some(x => String(x[0]) === b.dataset.k)) b.remove();
    for (const [k, p, e] of want) { let b = [...cold.children].find(x => x.dataset.k === String(k)); const [x, y, s, r] = e.at, G = H.G(), a = r * Math.PI / 180, mine = p === $me(), dx = -G.w * s / 2 + 17, dy = G.h * s / 2 - 17, X = mine ? x + dx * Math.cos(a) - dy * Math.sin(a) : x, Y = mine ? y + dx * Math.sin(a) + dy * Math.cos(a) : y + G.h * s * .5 - 3; if (!b) { b = make('b', '', mine ? '' : 'his'); b.dataset.k = k; cold.append(b); } b.textContent = w.ice[p].indexOf(k) + 1; b.style.transform = `translate(${X}px,${Y}px) translate(-50%,-50%)`; b.style.zIndex = Math.round(x); }
  }
  let tipT; function note(ms, id, more) { const S = S_(), mine = !id; id = id || chosen(S); const lv = lvl(S, mine ? $me() : $you()); tone(tip, id); tip.innerHTML = '<b></b><span></span>'; tip.firstChild.textContent = NAME(id, lv); tip.lastChild.textContent = more || (lv < 3 ? `${line(id, lv)}. The time after that it is even stronger.` : `${line(id, lv)}. After this it starts small again.`); tip.className = 'tip ' + (mine ? 'pwDn' : 'pwUp'); tip.hidden = false; clearTimeout(tipT); if (ms) tipT = setTimeout(() => { tip.hidden = true; }, ms); }
  his.onclick = () => { const S = S_(); if (!S || !S.pw) return; const y = $you(), w = S.pw, q = w.id[y], l = w.lit[y]; if (!q) return H.tell(`${you()} has not picked yet`); const lv = lvl(S, y), n = PW.need(S, y), t = THEIRS(q, lv); note(3200, q, (q === 'shield' ? t[0].toUpperCase() + t.slice(1) : `${you()} ${t}`) + '. ' + (w.ice[y].length ? 'It is frozen.' : w.up[y] ? 'The shield is up.' : l >= n ? 'Ready!' : `${l} of ${n} lights.`)); };

  // ---- using it. A tap does it, holding the button says what it does
  let held = 0, holdT; btn.addEventListener('pointerdown', () => { held = 0; clearTimeout(holdT); holdT = setTimeout(() => { held = 1; note(0); }, 330); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) btn.addEventListener(t, () => { clearTimeout(holdT); if (held === 1) { held = 2; clearTimeout(tipT); tipT = setTimeout(() => { tip.hidden = true; }, 1300); } }); btn.addEventListener('contextmenu', e => e.preventDefault());
  btn.onclick = () => {
    if (held) { held = 0; return; } H.wake(); const S = S_(); if (!S || !S.pw) return; const why = PW.why(S, $me()), id = S.pw.id[$me()];
    if (why) { btn.classList.remove('nope'); btn.offsetWidth; btn.classList.add('nope'); note(2300, '', `${line(chosen(S), lvl(S, $me()))}. ${why}.`); return; } tip.hidden = true;
    if (['fire', 'magnet'].includes(id) || (['mind', 'lightning'].includes(id) && !PW.stopped(S, $me()))) { aim = { id, n: S.n, mine: [], takes: [], cols: [], want: ['fire', 'lightning'].includes(id) ? PW.burn(S, $me()) : PW.much(S, $me()) }; H.quiet(); H.noise('fan', .7); return H.redraw(); }
    H.put(PW.use(S, $me(), {}));
  };
  function tapCard(k) {   // true = the tap was for me
    const S = S_(); if (!S || !S.pw || S.win >= 0) return false; const mine = S.hands[$me()].includes(k);
    if (aim) {
      const flip = (L, x, max) => { const i = L.indexOf(x); if (i >= 0) L.splice(i, 1); else { while (L.length >= max) L.shift(); L.push(x); } };
      if (aim.id === 'magnet') { if (!mine) return true; const c = CARDS[k].c; if (c === 'w') { H.shake(k); H.tell('This one has no color'); return true; } flip(aim.cols, c, aim.want); const N = aim.cols.length && PW.use(S, $me(), { colors: aim.cols }); aim.mine = N ? N.ev.cards : []; }
      else if (mine) flip(aim.mine, k, aim.id === 'mind' ? Math.max(1, aim.takes.length) : aim.want); else if (aim.id === 'mind' && S.hands[$you()].includes(k)) { flip(aim.takes, k, Math.min(aim.want, S.hands[$me()].length)); aim.mine.length = Math.min(aim.mine.length, Math.max(1, aim.takes.length)); } else return true;
      H.noise('slide', .6); H.redraw(); return true;
    }
    if (mine && !S.pw.id[$me()]) { H.shake(k); return true; } if (mine && PW.frozen(S, $me(), k) && S.turn === $me()) { const c = S.pw.ice[$me()].indexOf(k) + 1; H.shake(k); H.tell(c === 1 ? 'Frozen until your next turn' : `Frozen for ${c} of your turns`); return true; } return false;
  }
  const leave = () => { if (!aim) return; aim = null; H.redraw(); }; no.onclick = leave;
  yes.onclick = () => { const S = S_(), a = aim; if (!a) return; if (yes.classList.contains('off')) return H.redraw(); aim = null; const N = PW.use(S, $me(), a.id === 'mind' ? { give: a.mine, take: a.takes } : a.id === 'magnet' ? { colors: a.cols } : { cards: a.mine }); if (N) H.put(N); else H.redraw(); };

  // ---- the words in the middle
  function words(S) {
    if (!S || !S.pw || S.win >= 0) return ''; if (aim) {
      const a = aim, m = a.mine.length, t = a.takes.length; if (a.id === 'fire') return m === a.want ? (m === 1 ? 'Burn it?' : 'Burn them?') : a.want === 1 ? 'Tap the card to burn' : m ? `${a.want - m} more to burn` : `Tap ${a.want} cards to burn`;
      if (a.id === 'lightning') return m === a.want ? `Into ${you()}'s hand?` : m ? `${a.want - m} more` : `Tap ${a.want === 1 ? 'the card' : a.want + ' cards'} for ${you()}`; if (a.id === 'magnet') return !m ? (a.want === 1 ? 'Tap a color to throw off' : `Tap up to ${a.want} colors to throw off`) : a.cols.length < a.want && S.hands[$me()].some(k => CARDS[k].c !== 'w' && !a.cols.includes(CARDS[k].c)) ? 'Another color, or go' : 'Throw them off?';
      return !t ? (a.want === 1 ? `Take one of ${you()}'s cards` : `Take up to ${a.want} of ${you()}'s cards`) : m === t ? (t === 1 ? 'Swap these two?' : 'Swap them?') : m ? `Give ${t - m} more` : `Now tap ${t === 1 ? 'one' : t} of yours to give`; }
    const w = S.pw; if (S.ask >= 0 || S.pend || S.drew >= 0 || S.risk[0] || S.risk[1]) return ''; if (w.time[$me()] && S.turn === $me()) return `${w.id[$me()] === 'time' ? 'Time stands still' : 'Your move'}: ${w.time[$me()] + 1} cards in a row`; if (w.time[$you()] && S.turn !== $me()) return w.id[$you()] === 'time' ? `${you()} stopped time` : `${you()} plays ${w.time[$you()] + 1} in a row`;
    if (S.turn === $me() && !PW.some(S, $me()) && S.hands[$me()].some(k => PW.frozen(S, $me(), k) && H.can(S, $me(), k))) return 'The card that fits is frozen. Tap the deck'; return '';
  }
  // what a step means, in words. Gives [text, how long] or nothing
  function tale(S, ev) {
    const me = $me(), p = ev.p, mine = p === me, who = you(), n = (ev.cards || []).length, again = S.turn === me ? '' : '';
    if (ev.k === 'pick') return mine ? null : [`${who} picked ${BY[ev.id].name}`, 1900];
    if (ev.k === 'power') {
      const lv = ev.lv || 1, plus = ev.plus || 0, both = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]; if (ev.stop === 'block') return [mine ? `${who}'s shield blocked it` + (plus ? `. You draw ${plus}` : '') : 'Your shield blocked it' + (plus ? `. ${who} draws ${plus}` : ''), 2900];
      if (ev.id === 'fire') return [mine ? `You burned ${list(n)}` : `${who} burned ${list(n)}`, 2200]; if (ev.id === 'lightning') return [ev.stop ? (mine ? `${who}'s shield threw it back: you take ${n + plus}` : `Your shield threw it back: ${who} takes ${n + plus}`) : mine ? `${n === 1 ? 'Your card struck' : n + ' of your cards struck'} into ${who}'s hand` : `${who} struck ${list(n)} into your hand`, 2900];
      if (ev.id === 'ice') return [ev.stop ? (mine ? `${who}'s shield threw it back: ${n === 1 ? 'a card' : n + ' cards'} and your power are frozen` : `Your shield threw it back: ${who} is frozen`) : mine ? `${who}: ${n === 1 ? '1 card' : n + ' cards'} and the power frozen` : `${n === 1 ? 'A card' : n + ' cards'} and your power are frozen`, 3200]; if (ev.id === 'time') return [mine ? `Time stands still. Play ${ev.n || amount('time', lv)} more` : `${who} stopped time`, 2300];
      if (ev.id === 'mind') { const g = ev.cards.filter((_, i) => i % 2 === 0).map(H.said), t = ev.cards.filter((_, i) => i % 2).map(H.said); return [mine ? `You took ${both(t)}` : `${who} took your ${both(t)}` + (t.length < 3 ? ` and gave you ${both(g)}` : ''), 3400]; } if (ev.id === 'shield') return [mine ? 'Your shield is up' : `${who}'s shield is up`, 2000];
      if (ev.id === 'magnet') { const c = (ev.colors || [ev.color]).map(H.color); return [`${mine ? 'You' : who} threw off ${n === 1 ? 'a' : n} ${both(c)} card${n === 1 ? '' : 's'}`, 2600]; } if (ev.id === 'portal') return ['You two traded hands' + (ev.more ? (mine ? `. Play ${ev.more} more` : `. ${who} plays ${ev.more} more`) : ''), 2600];
    }
    if (ev.shield >= 0) { const m = ev.shield === me, x = ev.took; return [x ? (m ? `Your shield threw it back: ${who} takes ${x}` : `${who}'s shield threw it back: you take ${x}`) : m ? 'Your shield threw it back. Your turn' : `${who}'s shield threw it back`, 2900]; }
    if (ev.thaw && mine && !S.pw.ice[p].length) return ['Your cards and your power are free again', 2200]; return null;
  }

  // ---- the big moment. The table shows the new cards in the middle of it, a tap skips the rest
  let hush = null; const loud = n => { if (hush) hush(); hush = H.noise('power/' + n, .9); };
  const CUT = { fire: 1050, ice: 950, lightning: 1000, time: 900, mind: 1000, shield: 800, magnet: 950, portal: 1050 }; let run = null, eat = 0; const FX = window.PWFX && PWFX.init($('table'), { table: H.D3(), art: PIC }) ? PWFX : null;
  function moment(S, B, go) {   // true = I show it and call go() when the table may change
    if (run) run(); const ev = S.ev || {}; if (!B || !S.pw || ev.k !== 'power' || B.n === S.n || B.g !== S.g || document.hidden) return false; aim = null; const b = btn.getBoundingClientRect(), home = [b.left + b.width / 2, b.top + b.height / 2]; paint(B);
    const mine = ev.p === $me(); let t; const once = () => { if (run !== once) return; run = null; clearTimeout(t); if (ev.id === 'fire') H.ash(ev.cards); go(); }; run = once; t = setTimeout(once, FX ? (ev.stop ? 5200 : 3800) : H.calm() ? 350 : CUT[ev.id]); const lv = ev.lv || 1;
    const end = () => { once(); dome(S_()); }, from = mine ? home : null;
    if (!FX) slam(ev, S, B); else if (!ev.stop) loud(ev.id + '_' + lv), FX.play(ev.id, { lv, mine, cards: ev.cards, color: (ev.colors || [ev.color]).join(''), from, hit: once }).then(end);
    else loud(ev.id + '_' + lv), FX.play(ev.id, { lv, mine, cards: [], from, hit: () => setTimeout(() => { if (run === once) loud('shield_hit_' + (+B.pw.up[ev.shield] || 1)), FX.play('shield', { struck: true, lv: +B.pw.up[ev.shield] || 1, mine: ev.shield === $me(), color: rgb(ev.id), hit: once }).then(end); }, 0) });   // the attack breaks off where the shield stands, and the shield goes to pieces
    return true;
  }
  function slam(ev, S, B) { const e = make('div', '', 'pwSlam' + (ev.p === $me() ? '' : ' his'), `<img src="${PIC(ev.id, ev.lv)}" alt="" width="512" height="512"><b>${NAME(ev.id, ev.lv)}</b>`); tone(e, ev.id); $('table').append(e); setTimeout(() => e.remove(), 1700); }
  const busy = () => !!run || !!(FX && FX.busy); $('table').addEventListener('pointerdown', e => { if (!busy()) return; eat = e.timeStamp + 450; if (hush) hush(); hush = null; if (FX) FX.skip(); if (run) run(); for (const x of document.querySelectorAll('.pwSlam')) x.remove(); e.stopPropagation(); }, true); $('table').addEventListener('click', e => { if (e.timeStamp < eat) { e.stopPropagation(); e.preventDefault(); } }, true);

  const stay = {}; let hot = false; function dome(S) {   // what stays on the table: the ice, a shield, the dial of stopped time, and the ground of both powers
    if (FX && S && S.pw && !hot) { hot = true; setTimeout(() => FX.warm(), 600); }
    if (FX && S && S.pw) for (const id of S.pw.id) if (id) for (const l of [1, 2, 3]) H.load(`power/${id}_${l}`, ...(id === 'shield' ? [`power/shield_hit_${l}`] : []));
    if (!FX || FX.busy || $('table').classList.contains('deal') || (H.D3() && !$('table').classList.contains('gl'))) return; const w = S && S.win < 0 && S.pw, L = w ? [0, 1].flatMap(p => w.ice[p].filter(k => S.hands[p].includes(k))) : [], up = w ? (w.up[$me()] ? 'me' : w.up[$you()] ? 'you' : '') : '', lv = up && (+w.up[up === 'me' ? $me() : $you()] || 1), want = { ice: L.join(), shield: up + lv, time: w && [0, 1].some(p => w.time[p] && w.id[p] === 'time') ? '1' : '' };
    for (const id in want) if (stay[id] !== want[id]) { stay[id] = want[id]; FX.hold(id, !!want[id], L, { mine: up === 'me', lv }); }
    for (const i of [0, 1]) { const p = i ? $you() : $me(), id = S && S.pw && (i ? S.pw.id[p] : chosen(S)); FX.land(i, id || '', !id ? 0 : S.win >= 0 ? (S.win === p ? 2.3 : 0) : front(S, p, id), id && lvl(S, p)); }
  }
  // how far the ground of a power has come: a third of the way at every level, and a little further with every light. When a round is over the winner's ground takes the whole table
  const front = (S, p, id) => { const lv = lvl(S, p); return [.10, .43, .80][lv - 1] + [.24, .26, .20][lv - 1] * Math.min(1, S.pw.lit[p] / needs(S, p, id)); };
  function crown(S) {   // the end of a round: the winner's ground lies over the whole table, and the sign of the winner's power stands above the words
    const id = S && S.pw && S.win >= 0 && S.pw.id[S.win], ok = !!(id && FX && $('table').classList.contains('gl')); $('end').classList.toggle('pwEnd', ok); let c = $('endW'); if (c) c.remove(); if (!ok) return null;
    c = make('div', 'endW', '', `<i></i><img src="${PIC(id, lvl(S, S.win))}" width="512" height="512" alt="">`); tone(c, id); $('endBox').prepend(c); return HUE[id];
  }
  return { crown, paint, words, tapCard, moment, tale, settle() { settle(); dome(S_()); }, leave, chosen: S => !S || !S.pw || !!S.pw.id[$me()], aim: () => aim, shown: S => aim && aim.id === 'mind' ? S.hands[$you()] : null, PIC, HUE, front, bounce: S => { if (FX) loud('shield_hit_1'), FX.hit('shield', { mine: S.ev.shield === $me() }).then(() => dome(S_())); else H.shout('Shield!'); }, dome,
    event(m) { const S = S_(); if (m.t === 'pw' && S && S.pw && m.gid === S.gid) { const N = PW.choose(S, $you(), m.id); if (N) H.put(N); } } };
};
