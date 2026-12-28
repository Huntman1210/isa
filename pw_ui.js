// pw_ui.js  everything you see and touch in Superpowers beside the cards: picking a power, the button with its lights, the other one's sign, aiming, ice and shield signs, words. app.js makes it with POWERUI(host) and asks it at a few places; the rules are pw_rules.js, the big moments pw_fx.js
window.POWERUI = H => {
  const { $ } = H, PW = window.PW, BY = Object.fromEntries(PW.LIST.map(x => [x.id, x])), PIC = id => `art/power/${id}.webp?1`, make = (tag, id, cls, html = '') => { const e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; e.innerHTML = html; return e; };
  const HUE = { fire: ['#ffc58a', '#ff6417'], ice: ['#dcf6ff', '#45b4ff'], lightning: ['#fff3a0', '#9a68ff'], time: ['#a2f8ea', '#0fb3a4'], mind: ['#ffbdf3', '#dd2f9d'], shield: ['#fff0b8', '#e9a51b'], magnet: ['#ffc1b8', '#d9322d'], portal: ['#abffc9', '#7f52ff'] }, tone = (e, id) => { e.style.setProperty('--a', HUE[id][0]); e.style.setProperty('--b', HUE[id][1]); }, rgb = id => HUE[id][1].match(/\w\w/g).map(x => (parseInt(x, 16) / 255) ** 1.4), $me = () => H.me(), $you = () => 1 - H.me(), S_ = () => H.T() && H.T().S;
  const MORE = { fire: 'You choose which.', ice: 'A frozen card cannot be played.', lightning: '', time: 'So you play three in a row.', mind: 'Take one of theirs, give one of yours.', shield: 'It stays up until something hits it.', magnet: 'One card always stays in your hand.', portal: '' };
  const list = n => n === 1 ? '1 card' : n + ' cards', you = () => H.names()[$you()];
  for (const x of PW.LIST) new Image().src = PIC(x.id);
  for (const e of document.querySelectorAll('.by')) e.textContent = 'Made up by ' + H.names()[0];
  { const u = $('rulesU'); u.querySelector('.fan').innerHTML = `<img src="${PIC('lightning')}" alt="" width="62" height="62">`; u.after(...PW.LIST.map(x => { const e = make('li', '', 'pwr', `<span class="fan"><img src="${PIC(x.id)}" alt="" width="62" height="62" loading="lazy"></span><div><b>${x.name}</b><p>${x.line}. ${MORE[x.id] || ''}</p><small>${'<i></i>'.repeat(x.need)}<em>${x.need} lights</em></small></div>`); tone(e, x.id); return e; })); }

  // ---- the lights around a power: small glass tubes in a dark ring, one after the other from the top
  const lamps = (n, R, r) => `<svg class="ring" viewBox="-44 -44 88 88" aria-hidden="true"><circle class="trk" r="${R}"/>${Array.from({ length: n }, (_, i) => { const g = (r + 3.4) / R / 2, at = (a, q = R) => `${(q * Math.sin(a)).toFixed(2)} ${(-q * Math.cos(a)).toFixed(2)}`, a = i / n * 2 * Math.PI + g, b = (i + 1) / n * 2 * Math.PI - g, d = q => `M${at(a, q)}A${q} ${q} 0 0 1 ${at(b, q)}`; return `<g style="--w:${r}px"><path class="hal" d="${d(R)}"/><path class="soc" d="${d(R)}"/><path class="gem" d="${d(R)}"/><path class="shi" d="${d(R + r * .16)}"/></g>`; }).join('')}</svg>`;
  function dress(e, id, lit, R, r) {   // a medallion with its lights; only what changed moves
    const n = id ? BY[id].need : 0; if (e.dataset.id !== id) { e.dataset.id = id; e.innerHTML = id ? lamps(n, R, r) + `<img src="${PIC(id)}" alt="" width="512" height="512">` : '<i>?</i>'; if (id) tone(e, id); }
    e.querySelectorAll('.ring g').forEach((g, i) => { const on = i < lit; if (on !== g.classList.contains('on')) { g.classList.toggle('on', on); g.style.transitionDelay = (on ? i : n - i) * 40 + 'ms'; } });
  }
  const btn = make('button', 'pwB'), lab = make('div', 'pwL', '', '<p><b></b><em></em></p><span></span>'), his = make('button', 'pwY'), tip = make('div', 'pwTip', 'tip'), cold = make('div', 'pwIce'), no = make('button', 'pwNo', 'btn over', 'Not now'), yes = make('button', 'pwGo', 'btn main');
  tip.hidden = true; $('bar').prepend(btn, lab, no); $('bar').append(yes); $('ttl').prepend(his); $('table').append(cold, tip);

  // ---- at the start of a round: one of three
  const box = make('div', 'pwPick', '', '<h2>Pick your power</h2><p>Every card you play lights it up. When it glows, tap it.</p><div></div>'), row = box.lastChild; box.hidden = true; $('table').append(box); let wish = null;
  function offer(S) {
    const w = S && S.pw, open = !!w && S.win < 0 && !w.id[$me()] && !picked(S); if (!open) { box.hidden = true; return; } const G = H.G(), key = S.gid + '.' + $me(); box.style.top = G.st + 60 + 'px'; box.style.height = (G.H < 500 ? G.H - G.st - 68 : Math.max(250, G.handTop - G.st - 68)) + 'px';
    if (box.dataset.key !== key) { box.dataset.key = key; row.replaceChildren(...w.offer[$me()].map((id, i) => { const b = make('button', '', 'pwc', `<u></u><img src="${PIC(id)}" alt="" width="512" height="512"><b>${BY[id].name}</b><span>${BY[id].line}</span><small><i></i><i></i><i></i><i></i><i></i><i></i><i></i><em>${BY[id].need} lights</em></small>`); b.querySelectorAll('small > i').forEach((x, n) => { x.hidden = n >= BY[id].need; }); tone(b, id); b.style.setProperty('--i', i); b.dataset.id = id; b.onclick = () => take(id, b); return b; })); } box.hidden = false;
  }
  const picked = S => wish && S && wish.gid === S.gid ? wish.id : '', chosen = S => S.pw.id[$me()] || picked(S);
  try { wish = JSON.parse(H.mem.get('isa.pick')); } catch (e) {}
  function take(id, b) {
    const S = S_(); if (!S || !S.pw || chosen(S)) return; H.wake(); H.noise('toss'); H.buzz(18); wish = { gid: S.gid, id }; H.mem.set('isa.pick', JSON.stringify(wish)); fly(b, id); settle(); if (S_() === S) H.redraw();
  }
  function fly(b, id) {   // the chosen medallion goes to its place beside the hand
    if (H.calm()) return; const img = b.querySelector('img'), a = img.getBoundingClientRect(), G = H.G(), f = make('img', '', 'pwFly'); f.src = PIC(id); f.style.width = f.style.height = a.width + 'px'; $('table').append(f); btn.classList.add('late');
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
      const x = BY[id], lit = w.lit[$me()], why = PW.why(S, $me()), full = lit >= x.need, up = w.up[$me()]; dress(btn, id, up ? x.need : lit, 38, 6.4); tone(lab, id); btn.classList.toggle('full', full); btn.classList.toggle('go', !why); btn.classList.toggle('up', up); lab.classList.toggle('full', full || up);
      const left = x.need - lit, t = up ? 'is up' : !w.id[$me()] ? 'is yours' : left > 0 ? (left === 1 ? '1 more light' : left + ' more lights') : why ? (S.turn === $me() ? why.toLowerCase() : 'ready') : 'ready, tap it!'; lab.querySelector('b').textContent = x.name; lab.querySelector('em').textContent = t; lab.lastChild.textContent = up ? 'The next attack bounces back' : x.line; btn.setAttribute('aria-label', `${x.name}, ${t}. ${x.line}`);
      if (full && !why && said !== S.gid) { said = S.gid; H.noise('fan', .5); H.buzz(30); if (!lab.offsetWidth) note(3600); }
    }
    { const q = w.id[$you()]; dress(his, q, q ? (w.up[$you()] ? 9 : w.lit[$you()]) : 0, 37.5, 8); his.classList.toggle('full', !!q && w.lit[$you()] >= BY[q].need); his.classList.toggle('up', w.up[$you()]); his.setAttribute('aria-label', q ? `${you()} has ${BY[q].name}, ${w.lit[$you()]} of ${BY[q].need} lights` : `${you()} has no power yet`); }
    if (aim) { const ok = aim.id === 'fire' ? aim.mine.length === aim.want : aim.mine.length && aim.take >= 0; tone(yes, aim.id); yes.textContent = aim.id === 'fire' ? 'Burn ' + (aim.want === 1 ? 'it' : aim.want) : 'Swap'; yes.classList.toggle('off', !ok); }
    ice(S);
  }
  function ice(S) {   // frozen cards: the ice itself comes from pw_fx.js (without it from table3d.js), here only the small sign with the turns that are left
    const w = S.pw, D3 = H.D3(), want = []; for (const p of [0, 1]) for (const k of S.hands[p]) { const f = S.win < 0 && w.ice[p].includes(k), e = H.card(k); if (D3) D3.ice(k, f && !FX ? 1 : 0); if (e) e.classList.toggle('ice', f); if (f && e && e.at) want.push([k, p, e]); }
    for (const b of [...cold.children]) if (!want.some(x => String(x[0]) === b.dataset.k)) b.remove();
    for (const [k, p, e] of want) { let b = [...cold.children].find(x => x.dataset.k === String(k)); const [x, y, s, r] = e.at, G = H.G(), a = r * Math.PI / 180, mine = p === $me(), dx = -G.w * s / 2 + 17, dy = G.h * s / 2 - 17, X = mine ? x + dx * Math.cos(a) - dy * Math.sin(a) : x, Y = mine ? y + dx * Math.sin(a) + dy * Math.cos(a) : y + G.h * s * .5 - 3; if (!b) { b = make('b', '', mine ? '' : 'his'); b.dataset.k = k; cold.append(b); } b.textContent = w.cold[p]; b.style.transform = `translate(${X}px,${Y}px) translate(-50%,-50%)`; b.style.zIndex = Math.round(x); }
  }
  let tipT; function note(ms, id, more) { const S = S_(), mine = !id; id = id || chosen(S); const x = BY[id]; tone(tip, id); tip.innerHTML = '<b></b><span></span>'; tip.firstChild.textContent = x.name; tip.lastChild.textContent = more || x.line; tip.className = 'tip ' + (mine ? 'pwDn' : 'pwUp'); tip.hidden = false; clearTimeout(tipT); if (ms) tipT = setTimeout(() => { tip.hidden = true; }, ms); }
  his.onclick = () => { const S = S_(); if (!S || !S.pw) return; const q = S.pw.id[$you()], l = S.pw.lit[$you()]; if (!q) return H.tell(`${you()} has not picked yet`); const LINE = { fire: 'burns 2 cards', ice: 'freezes 3 of your cards', lightning: 'you draw 3', time: 'plays 2 more cards', mind: 'sees your hand, swaps a card', shield: 'the next attack bounces back', magnet: 'throws off a whole color', portal: 'you two trade hands' }; note(2600, q, `${you()}: ${LINE[q]}. ` + (S.pw.up[$you()] ? 'The shield is up.' : l >= BY[q].need ? 'Ready!' : `${l} of ${BY[q].need} lights.`)); };

  // ---- using it. A tap does it, holding the button says what it does
  let held = 0, holdT; btn.addEventListener('pointerdown', () => { held = 0; clearTimeout(holdT); holdT = setTimeout(() => { held = 1; note(0); }, 330); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) btn.addEventListener(t, () => { clearTimeout(holdT); if (held === 1) { held = 2; clearTimeout(tipT); tipT = setTimeout(() => { tip.hidden = true; }, 1300); } }); btn.addEventListener('contextmenu', e => e.preventDefault());
  btn.onclick = () => {
    if (held) { held = 0; return; } H.wake(); const S = S_(); if (!S || !S.pw) return; const why = PW.why(S, $me()), id = S.pw.id[$me()];
    if (why) { btn.classList.remove('nope'); btn.offsetWidth; btn.classList.add('nope'); note(2300, '', `${BY[chosen(S)].line}. ${why}.`); return; } tip.hidden = true;
    if (id === 'magnet') return H.pickColor(); if (id === 'fire' || (id === 'mind' && !PW.stopped(S, $me()))) { aim = { id, n: S.n, mine: [], take: -1, want: id === 'fire' ? PW.burn(S, $me()) : 1 }; H.quiet(); H.noise('fan', .7); return H.redraw(); }
    H.put(PW.use(S, $me(), {}));
  };
  function tapCard(k) {   // true = the tap was for me
    const S = S_(); if (!S || !S.pw || S.win >= 0) return false; const mine = S.hands[$me()].includes(k);
    if (aim) { if (mine) { const i = aim.mine.indexOf(k); if (i >= 0) aim.mine.splice(i, 1); else { if (aim.mine.length >= aim.want) aim.mine.shift(); aim.mine.push(k); } } else if (aim.id === 'mind' && S.hands[$you()].includes(k)) aim.take = aim.take === k ? -1 : k; else return true; H.noise('slide', .6); H.redraw(); return true; }
    if (mine && !S.pw.id[$me()]) { H.shake(k); return true; } if (mine && PW.frozen(S, $me(), k) && S.turn === $me()) { const c = S.pw.cold[$me()]; H.shake(k); H.tell(c === 1 ? 'Frozen until your next turn' : `Frozen for ${c} of your turns`); return true; } return false;
  }
  const leave = () => { if (!aim) return; aim = null; H.redraw(); }; no.onclick = leave;
  yes.onclick = () => { const S = S_(), a = aim; if (!a) return; if (yes.classList.contains('off')) return H.redraw(); aim = null; const N = PW.use(S, $me(), a.id === 'fire' ? { cards: a.mine } : { give: a.mine[0], take: a.take }); if (N) H.put(N); else H.redraw(); };
  const magnet = c => { const N = PW.use(S_(), $me(), { color: c }); if (N) H.put(N); };

  // ---- the words in the middle
  function words(S) {
    if (!S || !S.pw || S.win >= 0) return ''; if (aim) return aim.id === 'fire' ? (aim.want === 1 ? 'Tap the card to burn' : aim.mine.length === aim.want ? 'Burn them?' : `Tap ${aim.want} cards to burn`) : aim.take < 0 ? `Take one of ${you()}'s cards` : aim.mine.length ? 'Swap these two?' : 'Now tap one of yours to give';
    const w = S.pw; if (S.ask >= 0 || S.pend || S.drew >= 0 || S.risk[0] || S.risk[1]) return ''; if (w.time[$me()] && S.turn === $me()) return `Time stands still: ${w.time[$me()] + 1} cards`; if (w.time[$you()] && S.turn !== $me()) return `${you()} stopped time`;
    if (S.turn === $me() && !PW.some(S, $me()) && S.hands[$me()].some(k => PW.frozen(S, $me(), k) && H.can(S, $me(), k))) return 'The card that fits is frozen. Tap the deck'; return '';
  }
  // what a step means, in words. Gives [text, how long] or nothing
  function tale(S, ev) {
    const me = $me(), p = ev.p, mine = p === me, who = you(), n = (ev.cards || []).length, again = S.turn === me ? '' : '';
    if (ev.k === 'pick') return mine ? null : [`${who} picked ${BY[ev.id].name}`, 1900];
    if (ev.k === 'power') {
      if (ev.stop === 'block') return [mine ? `${who}'s shield blocked it` : 'Your shield blocked it', 2600];
      if (ev.id === 'fire') return [mine ? `You burned ${list(n)}` : `${who} burned ${list(n)}`, 2200]; if (ev.id === 'lightning') return [(ev.stop ? 'The shield threw it back: ' : '') + (ev.to === me ? `you draw ${n}` : `${who} draws ${n}`).replace(/^./, c => ev.stop ? c : c.toUpperCase()), 2600];
      if (ev.id === 'ice') return [(ev.stop ? 'The shield threw it back: ' : '') + (ev.to === me ? (ev.stop ? 'y' : 'Y') + `our ${n === 1 ? 'card is' : n + ' cards are'} frozen` : `${who} has ${n === 1 ? '1 frozen card' : n + ' frozen cards'}`), 2800]; if (ev.id === 'time') return [mine ? 'Time stands still for you' : `${who} stopped time`, 2000];
      if (ev.id === 'mind') { const [g, t] = ev.cards; return [mine ? `You took ${H.said(t)}` : `${who} took your ${H.said(t)} and gave you ${H.said(g)}`, 3200]; } if (ev.id === 'shield') return [mine ? 'Your shield is up' : `${who}'s shield is up`, 2000];
      if (ev.id === 'magnet') return [`${mine ? 'You' : who} threw off ${n === 1 ? 'a' : n} ${H.color(ev.color)} card${n === 1 ? '' : 's'}`, 2600]; if (ev.id === 'portal') return ['You two traded hands', 2400];
    }
    if (ev.shield >= 0) { const m = ev.shield === me, x = ev.took; return [x ? (m ? `Your shield threw it back: ${who} takes ${x}` : `${who}'s shield threw it back: you take ${x}`) : m ? 'Your shield threw it back. Your turn' : `${who}'s shield threw it back`, 2900]; }
    if (ev.thaw && mine) return ['Your cards are free again', 1900]; return null;
  }

  // ---- the big moment. The table shows the new cards in the middle of it, a tap skips the rest
  let hush = null; const loud = n => { if (hush) hush(); hush = H.noise('power/' + n, .9); };
  const CUT = { fire: 1050, ice: 950, lightning: 1000, time: 900, mind: 1000, shield: 800, magnet: 950, portal: 1050 }; let run = null, eat = 0; const FX = window.PWFX && PWFX.init($('table'), { table: H.D3(), art: PIC }) ? PWFX : null; if (FX) setTimeout(() => FX.warm(), 2500);
  function moment(S, B, go) {   // true = I show it and call go() when the table may change
    if (run) run(); const ev = S.ev || {}; if (!B || !S.pw || ev.k !== 'power' || B.n === S.n || B.g !== S.g || document.hidden) return false; aim = null; const b = btn.getBoundingClientRect(), home = [b.left + b.width / 2, b.top + b.height / 2]; paint(B);
    const mine = ev.p === $me(); let t; const once = () => { if (run !== once) return; run = null; clearTimeout(t); if (ev.id === 'fire') H.ash(ev.cards); go(); }; run = once; t = setTimeout(once, FX ? (ev.stop ? 4200 : 2600) : H.calm() ? 350 : CUT[ev.id]);
    const end = () => { once(); dome(S_()); }, from = mine ? home : null;
    if (!FX) slam(ev, S, B); else if (!ev.stop) loud(ev.id), FX.play(ev.id, { mine, cards: ev.id === 'lightning' ? [] : ev.cards, color: ev.color, from, hit: once }).then(end);
    else loud(ev.id), FX.play(ev.id, { mine, cards: [], from, hit: () => setTimeout(() => { if (run === once) loud('shield_hit'), FX.play('shield', { struck: true, mine: ev.shield === $me(), color: rgb(ev.id), hit: once }).then(end); }, 0) });   // the attack breaks off where the shield stands, and the shield goes to pieces
    return true;
  }
  function slam(ev, S, B) { const e = make('div', '', 'pwSlam' + (ev.p === $me() ? '' : ' his'), `<img src="${PIC(ev.id)}" alt="" width="512" height="512"><b>${BY[ev.id].name}</b>`); tone(e, ev.id); $('table').append(e); setTimeout(() => e.remove(), 1700); }
  const busy = () => !!run || !!(FX && FX.busy); $('table').addEventListener('pointerdown', e => { if (!busy()) return; eat = e.timeStamp + 450; if (hush) hush(); hush = null; if (FX) FX.skip(); if (run) run(); for (const x of document.querySelectorAll('.pwSlam')) x.remove(); e.stopPropagation(); }, true); $('table').addEventListener('click', e => { if (e.timeStamp < eat) { e.stopPropagation(); e.preventDefault(); } }, true);

  const stay = {}; function dome(S) {   // what stays on the table: the ice, a shield, the dial of stopped time
    if (!FX || FX.busy || $('table').classList.contains('deal') || (H.D3() && !$('table').classList.contains('gl'))) return; const w = S && S.win < 0 && S.pw, L = w ? [0, 1].flatMap(p => w.ice[p].filter(k => S.hands[p].includes(k))) : [], up = w ? (w.up[$me()] ? 'me' : w.up[$you()] ? 'you' : '') : '', want = { ice: L.join(), shield: up, time: w && (w.time[0] || w.time[1]) ? '1' : '' };
    for (const id in want) if (stay[id] !== want[id]) { stay[id] = want[id]; FX.hold(id, !!want[id], L, { mine: up === 'me' }); }
    if (want.ice || want.shield) for (const t of [300, 700, 1200, 1800]) setTimeout(() => FX.follow && FX.follow(), t);   // cards that start late
  }
  return { paint, words, tapCard, moment, tale, magnet, settle() { settle(); dome(S_()); }, leave, chosen: S => !S || !S.pw || !!S.pw.id[$me()], aim: () => aim, shown: S => aim && aim.id === 'mind' ? S.hands[$you()] : null, PIC, HUE, bounce: S => { if (FX) loud('shield_hit'), FX.hit('shield', { mine: S.ev.shield === $me() }).then(() => dome(S_())); else H.shout('Shield!'); }, dome,
    event(m) { const S = S_(); if (m.t === 'pw' && S && S.pw && m.gid === S.gid) { const N = PW.choose(S, $you(), m.id); if (N) H.put(N); } } };
};
