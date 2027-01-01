// bd_stage.js  AKIN! on the long wooden table: fifteen small wooden shops, a brass way from door to door, light in the windows for whoever owns them. The plain test board with the same calls is bd_stage_grey.js:
// STAGE(box, G, X) -> { ready, fit(), show(view, now), reach(list, Q), walk(p, path, how, hop), dice(d, p), own(i, p, S), built(i, level, p, S), sold(i, S), rent(i, from, to, n), card(e, p, c), party(p), coins(p, n), spot(i) }
// The table, the light, cards, pieces, dice and coins are shared (bd_table.js); the shops are in ak_shops.js. Places are counted along the way; now.cam is the place where my eye is
window.STAGE = (box, G, X) => {
  const V = window.BD_V || 1, N = 24, ST = .30, { $, el } = X, nap = ms => X.rest(ms), mod = (a, n) => ((a % n) + n) % n, near = (a, b) => a + mod(b - a + N / 2, N) - N / 2;   // near: the same place of the ring, counted so that it lies closest to a
  let board = null, view = null, ask = { L: [] };
  document.body.classList.add('table'); box.innerHTML = ''; const spots = el('div', 'spots'), cells = Array.from({ length: N }, () => spots.appendChild(el('button', 'cell'))), tags = Array.from({ length: 6 }, () => spots.appendChild(el('button', 'tag')));
  const arrows = [['back', 'Back along the table', 'M5 9l7 7 7-7'], ['on', 'Further along the table', 'M5 15l7-7 7 7']].map(([c, t, d]) => { const b = el('button', 'far ' + c, `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`); b.ariaLabel = t; b.hidden = true; return $('low').appendChild(b); });
  box.prepend(spots); tags.forEach(b => { b.tabIndex = -1; b.hidden = true; });

  // ---- time. Everything that moves is an act; a tap makes it quick (X.speed). When nobody does anything for 40 seconds no new pictures are made: the battery rests
  const acts = new Set(); let raf = 0, past = 0, touched = 0, drawn = 0, dirty = true;
  const act = (ms, f) => new Promise(done => { const a = { t: 0, ms, f, end() { if (!acts.delete(a)) return; clearTimeout(a.late); f(1); stir(); done(); } }; f(0); acts.add(a); a.late = setTimeout(a.end, ms * 1.5 + 900); stir(); });
  const wake = () => { touched = performance.now(); if (!raf && board && !document.hidden) { past = touched; raf = requestAnimationFrame(frame); } }, stir = () => { dirty = true; wake(); };
  let slow = 0; function frame(t) {
    if (!board || document.hidden) { raf = 0; return; } let go_on = true; try { const dt = Math.min(.2, Math.max(0, t - past) / 1000); past = t; const busy = acts.size > 0;
    for (const a of [...acts]) { a.t += dt * 1000 * X.speed; if (a.t >= a.ms) a.end(); else a.f(a.t / a.ms); }
    const moves = board.step(dt * X.speed) || busy || dirty; dirty = false; if (moves || t - drawn > 30) { board.draw(t / 1000, moves); drawn = t; }
    if (moves) { touched = t; slow = dt > .034 ? slow + 1 : Math.max(0, slow - .5); if (slow > 30) { slow = 0; board.coarser(); } }   // a slow phone gets fewer dots, not fewer pictures
      go_on = t - touched < 40000; } finally { raf = go_on ? requestAnimationFrame(frame) : 0; }   // raf stays set while a picture is made, so that nothing starts a second row of pictures
  }
  for (const k of ['pointerdown', 'focus']) addEventListener(k, wake); document.addEventListener('visibilitychange', () => { if (!document.hidden) stir(); });

  // ---- the graphics chip can drop out: then everything is built once more
  const start = async () => { const [T, S] = await Promise.all([import('./bd_table.js'), import('./ak_shops.js')]); T.version(V); board = await build(T, S); if (view) board.show(view, true); board.reach(ask.L, ask.Q); stir(); };
  const ready = start(); ready.catch(e => console.error(e)); let gone = 0;
  const lost = e => { e.preventDefault(); clearTimeout(gone); gone = setTimeout(() => { board = null; start().catch(e => console.error(e)); }, 2500); }, found = () => { clearTimeout(gone); stir(); };

  async function build(T, S) {
    const { clamp, mix, ease, smooth, EYE, LIGHT, U, page, px } = T, TURN = 28 * Math.PI / 180; for (const s of [T.scene, T.lightScene, T.shadeScene]) s.clear();
    const old = box.querySelector('canvas'); if (old) old.remove(); const canvas = el('canvas', 'wood'); box.prepend(canvas); canvas.addEventListener('webglcontextlost', lost); canvas.addEventListener('webglcontextrestored', found);
    const font = new FontFace('Card', `url(art/table/card.woff2?${V})`), [J, raw, W, praw, dieI, dieB, fallI, fallB, tPlots, tGlass, tTab, tGrain, tWal, tRoom, tVen] = await Promise.all([T.json('akin/shops.json'), T.bin('akin/shops.bin'), T.json('table/table.json'), T.bin('table/pieces.bin'), T.json('table/die.json'), T.bin('table/die.bin'), T.json('table/falls.json'), T.bin('table/falls.bin'), T.picture('akin/plots', T.FLAT), T.picture('table/glass'), T.picture('table/table_c', { ...T.REPEAT, anisotropy: 8 }), T.greys(['table/table_r', 'table/table_h'], { ...T.REPEAT, anisotropy: 8 }), T.picture('table/walnut', T.REPEAT), T.picture('table/room', { ...T.FLAT, wrapS: T.T.RepeatWrapping }), T.picture('table/veneer', { ...T.REPEAT, anisotropy: 8 }), font.load().then(f => document.fonts.add(f)).catch(() => {})]);
    U.tRoom.value = tRoom; U.uRW.value = W.roomWhite; U.tVen.value = tVen;

    // ---- where everything stands: odd places on the left, even ones on the right; the way swings a little towards each
    const side = i => mod(i, 2) ? -1 : 1, WAY = Array.from({ length: N * 10 }, (_, k) => .020 * Math.cos(Math.PI * k / 10) + .010 * Math.sin(k / 80 * T.TAU)), lane = p => { const t = p * 10, i = Math.floor(t + 1e-6), f = Math.max(0, t - i), [a, b, c, d] = [-1, 0, 1, 2].map(j => WAY[mod(i + j, WAY.length)]); return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
    const REST = { place: .030, mid: .036, ride: .050, card: .030 }, kinds = Array(N).fill(''), X0 = Array(N).fill(.168), LEAN = Array(N).fill(0), xOf = i => side(i) * X0[mod(i, N)];   // X0: how far from the middle a thing stands; LEAN: how far I lean to its side to see it whole
    const cam = T.camera(canvas), text = T.letters(), light = T.tableLight(tPlots, J.tiles, J.span * S.SIZE), top = T.tableTop({ tTab, tGrain, tText: text.picture, woodScale: W.woodScale, step: ST, way: WAY, count: N, tags: text.tags }), room = T.darkRoom(), shop = S.shops({ J, raw }), card = T.placeCards(text.picture), loose = T.looseCard(), coin = T.coins(190), die = T.dice({ info: dieI, raw: dieB }), fall = T.falls(fallI, fallB), fire = T.candles(tGlass, W.glassWhite);
    const SHAPE = { ring: 'queen', knot: 'knight', cone: 'bishop', cube: 'rook' }, TALL = { queen: .113, knight: .094, bishop: .107, rook: .076 }, piece = Object.fromEntries(Object.entries(W.pieces).map(([n, shape]) => [n, T.pieces({ shape, raw: praw, tWal })]));
    const KIND = { mid: 'Middle', ride: 'Ride', card: 'Cards' }, kind = s => KIND[s.k] || s.n, seat = p => p === X.me ? 0 : p < 2 ? 1 : p;   // seat: the colour and the sign of a player: 0 mine, 1 the other one's, 2 and 3 for two more
    const places = Array.from({ length: N }, () => ({ who: -1, glow: 0, floors: 0, press: 0 })), men = [], purse = [0, 0, 0, 0];   // what the table shows right now: every place, every piece, everybody's coins
    const now = { cam: 0, lift: 0, liftTo: 0, dice: null, flow: null, loose: null, rain: null, cards: [] }; let goal = 0, speed = 0, waits = [], size = [393, 735], ratio = window.DPR || Math.min(devicePixelRatio || 1, 2), browse = null, turnOf = 0, last = [6, 5];
    const where = (at, c = now.cam) => { const r = near(c, at) - c; if (r > -.002) return { rel: r, x: lane(at), z: -r * ST, r: T.ROUND }; const [x, z, w] = T.behind(-r); return { rel: r, x: x + mix(lane(c), tail(c), smooth(0, 1, -r)), z, r: w }; }, tail = c => { const e = eyeX(c); return e * (e > 0 ? .9 : .25); };   // a round of the way: ahead of me as it is, behind me along the lower edge

    // ---- my eye glides along the table to whoever moves
    const eyeX = c => { const i = Math.floor(c + 1e-6); return mix(LEAN[mod(i, N)], LEAN[mod(i + 1, N)], ease(clamp(c - i))); };

    const there = () => Math.abs(goal - now.cam) < .01 && Math.abs(speed) < .1, aim = to => { goal = near(now.cam, to); stir(); }, arrive = () => there() ? Promise.resolve() : new Promise(done => { const w = () => { if (!waits.includes(w)) return; waits = waits.filter(x => x !== w); done(); }; waits.push(w); setTimeout(w, 2600); }), go = to => { aim(to); return arrive(); };
    const see = i => { const r = near(goal, i) - goal; return r > .35 && r < 3.3 ? arrive() : go(i - .8); };   // step back a little, so that the whole shop is in the picture
    function step(dt) {
      let moves = false; if (!there()) { const w = 5.6, d = clamp(now.cam - goal, -3.2, 3.2), off = now.cam - goal - d, e = Math.exp(-w * dt), c = speed + w * d; now.cam = goal + off + (d + c * dt) * e - (off ? Math.sign(off) * Math.min(Math.abs(off), dt * 9) : 0); speed = (speed - c * w * dt) * e; moves = true; if (there()) { now.cam = goal; speed = 0; } } if (there() && waits.length) for (const w of [...waits]) w();
      if (Math.abs(now.liftTo - now.lift) > .3) { now.lift += (now.liftTo - now.lift) * (1 - Math.exp(-7 * dt)); moves = true; } else now.lift = now.liftTo;
      for (const c of now.cards) { if (c.wait > 0) { c.wait -= dt; moves = true; } else if (c.up !== c.to) { c.up = clamp(c.up + clamp(c.to - c.up, -dt / .20, dt / .34)); moves = true; } } if (now.cards.some(c => !c.to && !c.up)) now.cards = now.cards.filter(c => c.to || c.up);
      for (const p of places) if (p.press) { p.press = Math.max(0, p.press - dt * 4); moves = true; } return moves;
    }
    function measure() {   // how much of the page the buttons below leave free: the picture goes up so that my name, and whoever comes after me, stay in sight
      const b = box.getBoundingClientRect(), low = $('low').getBoundingClientRect(); size = [b.width, b.height]; cam.fit(...size, ratio, now.lift); let z = .100; for (const [p, m] of men.entries()) { const w = where(m.at, goal); if (w.rel < -.05 && w.rel > -3.3) z = Math.max(z, nameSpot(w, .05, p)[1] + .018, w.z + w.r + .004); } if (now.dice && !now.dice.gone) z = Math.max(z, .192 + (now.dice.low || 0));
        now.liftTo = clamp(px([0, 0, z])[1] + page.lift - (low.top - b.top - 8), 0, 110 * page.k);
    }
    const settle = L => {
        if (L.every(s => kinds[s.i] === s.k)) return; for (const s of L) {
            const i = s.i, m = J.kinds[kind(s)].main, a = TURN * (s.k === 'place' ? 1 : .6), X = [0, 1].flatMap(p => [0, 1].map(q => ((m.lo[0] + p * m.size[0]) * Math.cos(a) + (m.lo[2] + q * m.size[2]) * Math.sin(a)) * S.SIZE)), in_ = Math.max(...X), out = -Math.min(...X);   // how far it reaches towards the way, and how far away from it
            kinds[i] = s.k; X0[i] = s.k === 'card' ? .122 : in_ + .078 + (s.k === 'place' ? 0 : s.k === 'ride' ? .024 : .014); LEAN[i] = side(i) * clamp(X0[i] + out - (s.k === 'ride' ? .238 : .226), .010, .058);
        } for (let i = 0; i < N; i++) top.arm(i, side(i) * (X0[i] - (kinds[i] === 'place' ? .056 : REST[kinds[i]])) - lane(i), .012);
    };
    const eyeOf = v => { const p = v.over ? (v.win < 0 ? X.me : v.win) : v.turn; return v.pos[p] - (v.over ? .8 : 0); };

    // ---- the things on the table, one function each
    function setPlace(s) {
      const i = s.i, P = places[i], rel = near(now.cam, i) - now.cam, seen = smooth(-.85, -.35, rel) * smooth(9.6, 8.8, rel); if (seen < .01) return; const x = xOf(i), z = -rel * ST, k = kind(s), sd = side(i), turn = -sd * TURN, win = P.who < 0 ? [0, 0, 0] : S.GLOW[seat(P.who)].map(v => v * P.glow);
      shop.put(k, x, z, s.k === 'place' ? turn : turn * .6, { seen, mirror: -sd, floors: P.floors, win, who: P.who < 0 ? -1 : seat(P.who), bright: 1 + .35 * P.press, rel }); if (s.k === 'mid') for (const c of rel < 3 ? PILE : PILE.slice(6, 19)) coin.put(x + c[0], c[1], z + c[2], { ...c[3], open: seen }); light.plot(x, z, turn, { tile: shop.tile(k), mirror: -sd, dark: seen, glow: win.map(v => v * (1 + .25 * P.floors)) });
    }
    const PILE = Array.from({ length: 24 }, (_, i) => { const row = i < 8 ? 0 : i < 15 ? 1 : i < 20 ? 2 : 3, r = [.0335, .0235, .0150, .0060][row] * (.86 + .22 * (i * .618 % 1)), a = i * 2.399 + row; return [r * Math.sin(a), [.0235, .0290, .0345, .0392][row] + .0022 * (i * .37 % 1), r * Math.cos(a), { tip: [.34, .26, .20, .10][row] * (.5 + (i * .73 % 1)) * (i % 5 ? 1 : -.4), turn: a - 1.57, silver: i % 3 === 1 ? 1 : 0 }]; });   // the coins in the bowl of the Middle, from below
    const candleX = i => -side(i) * Math.min(.165, .196 - Math.abs(LEAN[mod(i, N)])); function setCandle(t, moved) {   // a candle burns where I am, always across from the shop; as I go along the next one lights up and the last one goes out
      const k = Math.floor(now.cam + 1e-6), L = [k, k + 1].map(i => ({ x: candleX(i), z: -(i - now.cam) * ST + .012, on: smooth(1, .42, Math.abs(i - now.cam)) })).sort((a, b) => b.on - a.on), breath = 1 + .022 * Math.sin(t * 5.1) + .016 * Math.sin(t * 11.7);
      L.forEach((c, j) => { U.uFp.value[j].set(c.x, LIGHT.height, c.z, 0); U.uFc.value[j].set(...LIGHT.flame.map(v => v * LIGHT.power * c.on * breath)); if (c.on < .02) return top.streak(j, 9, 9, 1, 1); fire.put(c.x, c.z, t + j * 7, c.on); if (moved) light.ring(c.x, c.z, .018, .018, .020, .8); const q = px([c.x, -LIGHT.height, c.z]); top.streak(j, q[0] / page.w, 1 - q[1] / page.h, page.w / q[2], page.h / q[2]); }); fire.done();
    }
    const EM = .028; function setMen() {   // the pieces on the brass rounds, everybody's name in brass before his
      const L = men.map((m, p) => ({ m, p, w: where(m.at) })); for (const a of L) { a.same = L.filter(b => Math.abs(near(a.m.at, b.m.at) - a.m.at) < .01 && !a.m.y && !b.m.y); a.k = a.same.indexOf(a); }
      for (const { m, p, w, same, k } of L) {
        const s = seat(p), two = same.length, big = bigger(w, p) * (two > 1 && w.rel < .5 ? .8 : 1), sc = w.r / T.ROUND, a = two > 2 ? k / two * 6.283 + .6 : 0, ox = two < 2 ? 0 : (two === 2 ? (k ? .0265 : -.0265) - (m.y < .001 && view.stops[mod(Math.round(m.at), N)].k === 'card' ? .019 : 0) : .024 * Math.sin(a)) * Math.max(sc, .8), oz = two < 2 ? 0 : two === 2 ? 0 : .022 * Math.cos(a); if (w.rel > 9 || w.rel < -3.4) { top.word(s, 9, 9, 0, 0); m.box = null; continue; }
        piece[m.shape].put(w.x + ox, m.y, w.z + oz, { who: s }); piece[m.shape].near(w.rel < 1.6 && w.rel > -.5); light.ring(w.x + ox, w.z + oz, .016, .016, .016 + m.y * .3, .85 * clamp(1 - m.y * 9)); m.box = [w.x + ox, w.z + oz];
        const row = same.slice(k & 2, (k & 2) + 2), GAP = .022, wide = row.map(b => wideOf(b.p) * big), all = wide.reduce((a, b) => a + b + GAP, -GAP), q = nameSpot(w, all, p), j = k & 1; top.word(s, q[0] - all / 2 + (j ? wide[0] + GAP : 0) + wide[j] / 2, q[1] + (k & 2 ? .037 * big : 0), m.y > .004 ? .25 : 1, text.at(s), big);   // two names in a line
      } for (let s = men.length; s < 4; s++) top.word(s, 9, 9, 0, 0);
    }
    const nameOf = p => p === X.me ? 'You' : X.names(p), wideOf = p => Math.min(3.8, text.wide(nameOf(p))) * EM, bigger = (w, p) => w.rel < 0 ? mix(1, Math.min(1, (w.rel < -2.5 ? .125 : mix(.084, .090, smooth(1, 1.8, -w.rel))) / wideOf(p)), clamp(-w.rel)) : w.rel < .5 ? 1 : clamp(17 * page.k / (EM * px([0, 0, w.z])[2]), 1, 1.75);   // far away the letters are cut larger
    function nameSpot(w, all, p) {   // the middle of the name: before the round; for whoever is behind me to the right of it, where the wood is free
        const deck = view.stops[mod(Math.round(men[p].at), 24)].k === 'card', u = clamp(-w.rel), u_ = -w.rel, edge = page.w / 2 / px([0, 0, w.z + .05])[2] - .008, k = smooth(1, 1.8, -w.rel), x = mix(w.x, w.x + all / 2 + mix(-.020, w.r + .006, k), smooth(.1, .9, u)) - .6 * clamp(w.x - EYE.x - .006, 0, .026) * (1 - u) - (deck ? (all > .135 ? .046 : .019) * (1 - u) : 0), free = w.rel < .5 && all > .08 ? (tail(now.cam) - .049) * (1 - u) - (edge - EYE.x) * u : EYE.x - edge; return [clamp(Math.max(x, free + all / 2), EYE.x - edge + all / 2, EYE.x + edge - all / 2), w.z + w.r + .032 * bigger(w, p) + (deck && all > .07 ? all > .135 ? .023 : .015 : 0) - .010 * u - .036 * k + (men.length > 2 ? .022 * k * smooth(2.8, 2.2, u_) : 0)];
    }
    const hand = () => [eyeX(now.cam) + .184, .124];   // HAND: where the coins of the one lie whose turn it is
    function setMoney() {   // ten is brass, one is silver: his coins lie in two columns and a small one
      const HAND = hand(), n = view.over ? 0 : Math.max(0, purse[turnOf] || 0), ten = Math.min(28, Math.floor(n / 10)), a = Math.ceil(ten / 2), put = (x, z, n, silver) => { for (let k = 0; k < n; k++) coin.put(x + .0006 * Math.sin(k * 5.1), k * T.COIN.t, z + .0006 * Math.cos(k * 3.7), { turn: k * 1.3, silver }); if (n) light.ring(x, z, .0105, .0105, .007, .75); }; put(HAND[0] - .0130, HAND[1] - .0060, a, 0); put(HAND[0] + .0115, HAND[1] - .0140, ten - a, 0); put(HAND[0], HAND[1] + .0180, n % 10, 1);
      const f = now.flow; if (f) for (const c of f.L) { const k = clamp((f.k * f.ms - c.wait) / 720), e = 1 - (1 - k) ** 2.4; if (k <= 0 || k >= 1 && c.into) continue; const x = mix(c.a[0], c.b[0], e), z = mix(c.a[1], c.b[1], e) + (now.cam - f.cam) * ST; coin.put(x, c.y * e, z, { turn: c.turn + e * 3, silver: c.silver, open: c.into ? 1 - smooth(.75, 1, k) : 1 }); light.ring(x, z, .0105, .0105, .006, .7); }
      const r = now.rain; if (r) for (const c of r.L) { const t = r.k * r.ms / 1000 - c.wait; if (t < 0) continue; const fall = Math.sqrt(2 * c.h / 9.81), u = t - fall, hop = .14, y = t < fall ? c.h - 4.905 * t * t : u < hop ? 4.905 * u * (hop - u) : 0, k = clamp(u / .3); const w = where(r.at), x = w.x + c.x, z = w.z + c.z; coin.put(x, y + c.on, z, { tip: (1 - k) * c.tip * (t < fall ? 1 : 1 - k) + c.lean * k, turn: c.turn + t * 2 * (1 - k) * (1 - k), silver: c.silver }); light.ring(x, z, .0105, .0105, .006 + y * .2, .7 * clamp(1 - y * 5)); }
    }
    const pickUp = (ms = 240) => { const d = now.dice; return !d || d.gone ? Promise.resolve() : (d.gone = true, act(ms, k => { d.off = k * k; }).then(() => { if (now.dice === d) now.dice = null; })); };   // somebody takes the dice from the table
    function setDice() { const d = now.dice; if (!d) return; const dz = (now.cam - d.cam) * ST; if (dz > .3 || dz < -1.2) return; for (const [R, q] of d.f.at(d.t)) { const o = d.off || 0, p = [q[0] + .005 + d.x, q[1] + .14 * o * o, q[2] + .014 + (d.low || 0) + .36 * o], up = clamp((p[1] - T.DIE / 2) / .10); die.put(R, [p[0], p[1], p[2] + dz]); light.ring(p[0], p[2] + dz, .0165, .0165, .015 + .03 * up, 1.0 * (1 - up)); } }
    function setLoose() { const c = now.loose; if (!c) return; const z = (now.cam - c.cam) * ST, a = mix(0, Math.PI - .75, ease(clamp(c.k * 1.7 - .25))), up = ease(clamp(c.k * 2)), to = ease(clamp(c.k * 1.5 - .2)), off = ease(clamp(c.k * 4 - 3)); loose.put([mix(c.x, .02, to), .020 + .13 * up * (1 - off * .5), mix(c.z, .035, to) + off * .30 + z], [1, 0, 0], [0, Math.sin(a), Math.cos(a)], 1); }
    function setCards() { for (const c of now.cards) { if (c.up <= 0) continue; const z = -(c.at - now.cam) * ST; if (z > .4) continue; const u = ease(c.up); card.put(c.x, z, { wide: c.w, high: c.h, turn: c.turn, up: u, slot: c.slot, letter: c.f }); light.ring(c.x, z, c.w / 2, c.h * .40 + (1 - u) * .01, .016, .95 * clamp(c.up * 3), c.turn); } }
    function draw(t, moved) {
      if (!view) return; cam.fit(...size, ratio, now.lift); EYE.x = eyeX(now.cam); EYE.s = now.cam * ST; cam.look(); U.uTime.value = t; setCandle(t, moved);
      if (moved) { top.rear(now.cam, lane(now.cam), tail(now.cam)); shop.begin(); for (const s of view.stops) setPlace(s); setMen(); setMoney(); setDice(); setLoose(); setCards(); for (const m of [light, shop, card, loose, coin, die, ...Object.values(piece)]) m.done(); layout(); }
      cam.shoot([top.mesh, room], moved);
    }

    // ---- the buttons over the places: clear as glass, where each shop and each card stands in the picture
    function boxOf(s, c = now.cam) {   // left, top, right, foot
      const k = J.kinds[kind(s)], z0 = -(near(c, s.i) - c) * ST, tn = -side(s.i) * TURN * (s.k === 'place' ? 1 : .6), co = Math.cos(tn), si = Math.sin(tn), m = -side(s.i), lo = k.main.lo, hi = [lo[0] + k.main.size[0], shop.high(kind(s), places[s.i].floors) / S.SIZE, lo[2] + k.main.size[2]]; let b = [1e9, 1e9, -1e9, -1e9];
      for (const x of [lo[0], hi[0]]) for (const y of [0, hi[1]]) for (const z of [lo[2], hi[2]]) { const x_ = x * m * S.SIZE, z_ = z * S.SIZE, q = px([xOf(s.i) + x_ * co + z_ * si, y * S.SIZE, z0 - x_ * si + z_ * co]); b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])]; } return b;
    }
    const lay = (e, b, z) => { const w = Math.max(48, b[2] - b[0]), h = Math.max(48, b[3] - b[1]), s = `${Math.round((b[0] + b[2] - w) / 2)},${Math.round(b[3] - h)},${Math.round(w)},${Math.round(h)},${z}`; if (e.at === s) return; e.at = s; e.hidden = false; const [x, y, w_, h_] = s.split(','); e.style.cssText = `transform:translate(${x}px,${y}px);width:${w_}px;height:${h_}px;z-index:${z}`; };
    const hide = e => { if (e.at !== '') { e.at = ''; e.hidden = true; e.style.cssText = ''; } };
    function layout() { for (const s of view.stops) { const rel = near(now.cam, s.i) - now.cam; if (rel < -.25 || rel > 8.5) hide(cells[s.i]); else lay(cells[s.i], boxOf(s), 20 - Math.round(rel * 2)); } const L = now.cards.filter(c => c.to); tags.forEach((e, j) => { const c = L[j]; if (!c) return hide(e); e.onclick = () => cells[c.i].click(); lay(e, cardBox(c), 40); }); }
    const cardBox = c => { const q = px([c.x, 0, -(c.at - now.cam) * ST]), w = c.w * q[2], h = c.h * q[2]; return [q[0] - w / 2, q[1] - h, q[0] + w / 2, q[1]]; };

    // ---- the cards. What a place would do to me, in two or three words; the first one that has room is taken
    function deeds(s, k, n) { const w = s.what || {}; if (k === 'build') return n ? [`build ${n}`] : ['build free']; switch (w.k) { case 'own': return ['yours']; case 'buy': return [`buy ${w.n}`]; case 'short': return [`costs ${w.n}`]; case 'pay': return w.n ? [`${X.names(s.who)}’s, pay ${w.n}`, `pay ${w.n}`] : ['pay nothing']; case 'mid': return w.n ? [`you get ${w.n}`, `get ${w.n}`] : ['a rest']; case 'card': return ['take one']; default: return ['go anywhere', 'any place']; } }
    function plan(L, c0) {   // where the cards may stand: beside their shop, never over it, nor over another card, a piece, a name, the coins, the candle or the dice
      const keep = [EYE.x, page.cy, page.lift], K = page.k, area = (a, b, m = 0) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]) + 2 * m) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]) + 2 * m), size_ = a => (a[2] - a[0]) * (a[3] - a[1]), at = (x, z, w, y0, y1) => { const q = px([x, y0, z]), p = px([x, y1, z]); return [q[0] - w * q[2] / 2, p[1], q[0] + w * q[2] / 2, q[1]]; }; EYE.x = eyeX(c0); page.cy += page.lift - now.liftTo; page.lift = now.liftTo;
      const shops = []; for (let r = -0; r < 10; r++) { const s = view.stops[mod(c0 + r, N)], b = boxOf(s, c0), w = b[2] - b[0], h = b[3] - b[1]; shops.push({ r, all: b, b: [b[0] + w * .05, b[1] + h * .12, b[2] - w * .05, b[3]], full: [b[0] + w * .02, b[1] + h * .05, b[2] - w * .02, b[3]] }); }
      const hard = [at(candleX(Math.round(c0)), .020, .064, 0, .100), at(eyeX(c0) + .184, .140, .060, 0, .03)]; for (const m of men) { const w = where(m.at, c0); if (w.rel > -3.3 && w.rel < 9) { const p = men.indexOf(m), all = wideOf(p) * bigger(w, p), q = nameSpot(w, all, p); hard.push(at(w.x, w.z, .05, 0, TALL[m.shape]), at(q[0], q[1] + .02, all + .01, 0, .022)); } } if (now.dice && Math.abs(now.dice.cam - c0) < .1) for (const [, p] of now.dice.f.at(9)) hard.push(at(p[0] - .004 + now.dice.x, p[2] + .031, .042, 0, .040)); const out = [], rounds = [1, 2, 3, 4, 5, 6].map(r => { const q = px([lane(c0 + r), 0, -r * ST]), d = px([lane(c0 + r), 0, -r * ST + T.ROUND])[1] - q[1], w = T.ROUND * q[2]; return [q[0] - w, q[1] - d, q[0] + w, q[1] + d]; });
      for (const c of L) {
        const own = shops[c.row], f = [16.6, 19, 18, 17.2, 16.6, 16.6, 16.6][c.row] * K, sd = side(c.i); let best = null; for (const [v, deed] of (c.n ? [...c.deeds, null] : c.deeds).entries()) {   // no room: only the number, small, at its shop; the name is on the button

          const short = deed === null, em = short ? text.size(String(c.n), '', 0, .25) : text.size(c.name, deed, c.n, c.row > 3 ? .25 : .42), g_ = short ? f * 1.5 : f, w = em[0] * g_, h = em[1] * g_; for (let y = own.all[3] - (own.all[3] - own.all[1]) * .5; y < own.all[3] + (c.row < 2 ? 84 : 62) * K; y += 4 * K) for (let x = 6 * K + w / 2; x <= page.w - 6 * K - w / 2; x += 5 * K) {
            const r = [x - w / 2, y - h, x + w / 2, y], me = w * h; let cost = v * 3; if (r[1] < 62 * K) cost += 80; for (const o of out) cost += 400 * area(r, o.r, 3 * K) / me; if (cost > 60) continue; for (const q of hard) { const s = area(r, q, 2 * K); if (s) cost += 90 * s / size_(q) + (q[3] > y ? 300 : 60) * s / me; }   // what stands in front would hide words
            const gap = s => Math.hypot(Math.max(0, r[0] - s.all[2], s.all[0] - r[2]), Math.max(0, r[1] - s.all[3], s.all[1] - r[3])), mine = gap(own); let other = 1e9; for (const s of shops) { const behind = y < s.all[3] - 2, o = area(r, behind && s !== own ? s.full : s.b, 1); if (o) cost += behind ? 700 * o / me : (s === own ? (c.row > 3 ? 5 : 26) : s.r < 7 ? 60 : 14) * o / size_(s.b); if (s !== own && s.r) other = Math.min(other, gap(s)); } if (mine > 7 * K && other < mine) cost += 34 + clamp((mine - other) / K, 0, 40) * .8; rounds.forEach((q, k) => { cost += (k < 3 ? 40 : 24) * area(r, q) / size_(q); });   // it must stand nearer to its own shop than to any other
 const gx = Math.max(0, r[0] - own.all[2], own.all[0] - r[2]), gy = Math.max(0, r[1] - own.all[3], own.all[1] - r[3]), g = T.ground(x, y), q = px([g[0], 0, g[1]])[2], hw = w / q / 2, on = lane(c0 - g[1] / ST); cost += (.10 * gx + .12 * gy + .12 * Math.max(0, gx + gy - 44) + .02 * Math.abs(y - own.all[3]) + .012 * Math.abs(x - (own.all[0] + own.all[2]) / 2)) / K + (Math.sign(g[0] - on) !== sd ? 34 : 0) + (Math.abs(g[0] - on) < hw + .018 ? 14 : 0) + (Math.abs(g[0]) + hw > .487 ? 90 : 0);
            if (!best || cost < best.cost) best = { cost, r, x: g[0], z: g[1], f: g_ / q, w: w / q, h: h / q, em, deed, short };
          } if (best && best.cost < 9) break;
        } if (best && best.cost < 70) out.push({ ...c, ...best, turn: sd * (c.row < 3 ? .11 : .05) }); else if (window.bdTest) (window.noRoom = window.noRoom || []).push([c.name, c.row, best && Math.round(best.cost)]);
      } [EYE.x, page.cy, page.lift] = keep; return out;
    }
    let deal = 0; const down = () => { deal++; for (const c of now.cards) c.to = 0; stir(); };
    async function lay_(L, c0) {   // these cards shall stand, as seen from c0; what stands right already stays
      const my = ++deal, K = L.map(c => `${c.i}|${c.deeds}|${c.n}`), same = now.cards.filter(c => c.to).map(c => c.key); if (K.length === same.length && K.every(k => same.includes(k)) && there() && now.liftTo === now.laid) return; for (const c of now.cards) c.to = 0; stir(); await arrive(); if (my !== deal) return; now.laid = now.liftTo; const P = plan(L, Math.round(now.cam)), free = [...Array(12).keys()].filter(s => !now.cards.some(c => c.slot === s));
      P.forEach((c, j) => { const slot = free[j]; if (slot === undefined) return; const lines = c.short ? text.write(slot, String(c.n), '', 0, ...c.em) : text.write(slot, c.name, c.deed, c.n, ...c.em); now.cards.push({ key: `${c.i}|${c.deeds}|${c.n}`, i: c.i, slot, name: c.name, deed: c.deed, n: c.n, lines, x: c.x, at: now.cam - c.z / ST, w: c.w, h: c.h, f: c.f, turn: c.turn, up: 0, to: 1, wait: .05 * j }); }); stir();
    }
    const cards = (L, c0) => lay_(L.map(({ i, n = 0, k, cost }) => { const s = view.stops[i]; return { i, n, row: mod(i - c0, N), name: kind(s), deeds: deeds(s, k, cost) }; }).filter(c => c.row >= 1 && c.row <= 6).sort((a, b) => a.row - b.row), c0);

    // ---- looking along the table for a place: to build on, or to ride to
    function look(c0) { c0 = Math.round(c0); browse.at = c0; aim(c0); const rel = browse.L.map(s => mod(s.i - c0, N)); cards(browse.L.filter((s, j) => rel[j] >= 1 && rel[j] <= 6).map(s => ({ i: s.i, k: s.k, cost: s.n })), c0); const more = rel.some(r => r < 1 || r > 6); arrows.forEach(b => { b.hidden = !more; b.style.bottom = `${Math.round($('low').getBoundingClientRect().bottom - $('acts').getBoundingClientRect().bottom)}px`; }); }
    arrows[1].onclick = () => { if (!browse) return; X.snd('tap'); const c = browse.at, r = Math.min(...browse.L.map(s => mod(s.i - c - 7, N))); look(c + 7 + r - 1); }; arrows[0].onclick = () => { if (!browse) return; X.snd('tap'); const c = browse.at, r = Math.min(...browse.L.map(s => mod(c - s.i, N))); look(c - r - (browse.L.length > 8 ? 6 : 3)); };
    let grab = null, pulled = 0, home = 0; canvas.parentElement.onpointerdown = e => { grab = { id: e.pointerId, y: e.clientY, cam: now.cam, on: false }; const s = e.target.closest && e.target.closest('.cell'); if (s) { places[cells.indexOf(s)].press = 1; stir(); } };
    window.onpointermove = e => { if (!grab || e.pointerId !== grab.id || acts.size || !grab.on && Math.abs(e.clientY - grab.y) < 10) return; grab.on = true; clearTimeout(home); const y = v => T.ground(page.w / 2, Math.max(page.h * .27, v))[1]; now.cam = goal = grab.cam + clamp((y(e.clientY) - y(grab.y)) / ST, -9, 9); speed = 0; stir(); };   // I pull the table towards me
    window.onpointerup = window.onpointercancel = () => { if (grab && grab.on) { pulled = performance.now(); if (browse) look(now.cam); else home = setTimeout(() => { if (view && !acts.size) aim(eyeOf(view)); }, 2600); } grab = null; };
    canvas.parentElement.addEventListener('click', e => { if (performance.now() - pulled < 350) { e.stopPropagation(); e.preventDefault(); } }, true);

    // ---- coins slide over the wood from one to the other
    async function pay(from, to, i, n) {
      if (n <= 0) return; const HAND = hand(), spot = q => { const w = where(men[q].at); return w.rel > -3.3 && w.rel < 7 ? [w.x + .03, w.z + .012] : null; }, door = [xOf(i) - side(i) * .060, where(i).z + .030], a = from === turnOf ? HAND : spot(from) || [0, .32], b = to < 0 ? door : to === turnOf ? HAND : spot(to) || (to === X.me ? [0, .32] : door), L = [...Array(Math.min(5, Math.floor(n / 10))).fill(0), ...Array(n % 10).fill(1)].slice(0, 9);
      const f = { k: 0, ms: 720 + 70 * (L.length - 1), cam: now.cam, L: L.map((silver, j) => ({ a, b: [b[0] + .010 * Math.sin(j * 2.4), b[1] + .010 * Math.cos(j * 2.4)], y: to < 0 ? 0 : .002 * (j >> 1), wait: j * 70, silver, turn: j, into: to < 0 || b === door || b[1] > .3 })) }; now.flow = f; purse[from] -= n; await act(f.ms, k => { f.k = k; }); if (now.flow === f) now.flow = null; if (to >= 0) purse[to] += n; stir();
    }
    const bulb = k => k < .22 ? k / .22 * .7 : k < .34 ? .7 - (k - .22) / .12 * .45 : .25 + .75 * ease((k - .34) / .66);   // a lamp goes on: it flickers once

    return {
      now, step, draw, cam, S, T, boxOf, cardBox, where, lane, xOf, ST, page, px, places, men, text, plan, get view() { return view; }, get goal() { return goal; },
      coarser() { if (ratio > 1.1 && !window.DPR) { ratio = Math.max(1, ratio - .35); stir(); } },
      fit() { measure(); now.lift = now.liftTo; now.laid = -1; stir(); },
      show(v, at) {
        view = v; settle(v.stops); v.stops.forEach((s, i) => { Object.assign(places[i], { who: s.who, glow: s.who < 0 ? 0 : 1, floors: s.level }); cells[i].ariaLabel = `${kind(s)}, ${deeds(s)[0]}${s.level ? `, level ${s.level}` : ''}`; });
        const first = men.length !== v.pos.length; if (first) men.length = 0; v.pos.forEach((p, q) => { men[q] = { at: p, y: 0, shape: SHAPE[v.tok[q]] || Object.values(SHAPE)[q] }; }); v.cash.forEach((n, p) => { purse[p] = n; }); turnOf = v.over && v.win >= 0 ? v.win : v.turn; text.names([0, 1, 2, 3].map(s => { const p = v.pos.findIndex((_, q) => seat(q) === s); return p < 0 ? '' : nameOf(p); })); now.flow = now.loose = null; if (!v.over) now.rain = null; const mine = v.ph === 'roll' && v.turn === X.me && !v.over, d = now.dice; if (mine) { if (!d || d.gone || near(d.cam, v.pos[X.me]) !== d.cam) now.dice = { f: fall.play(v.round * 5 % fall.count, last), t: 9, cam: near(now.cam, v.pos[X.me]), x: eyeX(v.pos[X.me]), low: v.pos.some((q, k) => k !== X.me && q === v.pos[X.me]) ? v.stops[v.pos[X.me]].k === 'card' ? .041 : .026 : 0 }; } else if (v.ph !== 'walk') { if (at) now.dice = null; else pickUp(); }   // when it is my turn the dice lie ready before me
        measure(); if (at || first) { now.cam = goal = near(now.cam, eyeOf(v)); speed = 0; now.lift = now.liftTo; } else aim(eyeOf(v)); stir();
      },
      reach(L, Q) {
        ask = { L, Q }; const hot = new Map(L.map(s => [s.i, s])); cells.forEach((e, i) => { const s = hot.get(i); e.classList.toggle('hot', !!s); e.onclick = () => s ? s.f() : X.tap(i); }); browse = null; arrows.forEach(b => { b.hidden = true; }); if (!view) return; measure(); stir(); if (!Q) return down(); const me = view.pos[X.me], k = L[0] && L[0].k;
        if (k === 'walk') { aim(me); return cards(L.map(s => ({ i: s.i, n: mod(s.i - me, N) })), me); } if (k) { browse = { L }; const r = Math.min(...L.map(s => mod(s.i - me, N))); return look(r < 1 ? me - 1 : r > 6 ? me + r - 1 : me); }
        const six = view.stops.filter(s => s.next); if (six.length) cards(six.map(s => ({ i: s.i })), me); else down();
      },
      coins(p, n) { purse[p] = n; stir(); },
      async dice(d, p) { down(); turnOf = p; await Promise.all([go(men[p].at), pickUp()]); last = d; const f = fall.play(Math.floor(Math.random() * fall.count), d); now.dice = { f, t: 0, cam: now.cam, x: eyeX(now.cam) }; await act(f.T * 1150, k => { now.dice.t = k * f.T; }); await nap(200); },
      async walk(p, path, how, hop) {
        down(); pickUp(); turnOf = p; const m = men[p], a = m.at, to = path[path.length - 1]; let d = mod(to - a, N); if (Math.abs(near(now.cam, a) - now.cam) > 1.4) await go(a); if (how !== 'walk' && d > N / 2) d -= N; const follow = k => aim(m.at - .8 * ease(k));
        if (how === 'walk') for (let n = 0; n < d; n++) { await act(235, k => { m.at = a + n + ease(k); m.y = .20 * k * (1 - k); follow((n + k) / d); }); hop && hop(); } else { await act(560 + 60 * Math.abs(d), k => { m.at = a + d * ease(k); m.y = .034 * Math.sin(Math.PI * k); follow(k); }); hop && hop(); }
        m.at = to; m.y = 0; aim(to - .8); await arrive();
      },
      async own(i, p, S_) { const P = places[i]; await see(i); await pay(p, P.who >= 0 && P.who !== p ? P.who : -1, i, purse[p] - S_.cash[p]); if (P.who >= 0) await act(220, k => { P.glow = 1 - k; }); P.who = p; P.glow = 0; S_.cash.forEach((n, q) => { purse[q] = n; }); await act(620, k => { P.glow = bulb(k); }); },
      async built(i, level, p, S_) { const P = places[i]; down(); await see(i); S_.cash.forEach((n, q) => { purse[q] = n; }); const a = Math.min(P.floors, level - 1); await act(820, k => { P.floors = mix(a, level, ease(k)); }); },
      async sold(i, S_) { const P = places[i], s = G.view(S_, X).stops[i], a = P.floors; await see(i); if (s.who !== P.who) { await act(420, k => { P.glow = 1 - k; P.floors = mix(a, s.level, k); }); P.who = s.who; P.glow = s.who < 0 ? 0 : 1; } else await act(520, k => { P.floors = mix(a, s.level, ease(k)); }); },
      async rent(i, from, to, n) { await see(i); await pay(from, to, i, n); },
      async card(e, p) { const i = men[p].at; await see(i); const w = where(i); now.loose = { x: xOf(i), z: w.z, cam: now.cam, k: 0 }; await act(900, k => { if (now.loose) now.loose.k = k; }); now.loose = null; stir(); },
      party(p) { const at = men[p < 0 ? X.me : p].at; aim(at - .8); const L = Array.from({ length: 26 }, (_, j) => { const a = j * 2.4, r = .055 + .0135 * Math.sqrt(j) * 1.6, x = r * Math.sin(a) + .007 * Math.sin(j * 5.3), z = r * Math.cos(a) * .8 + .03 + .007 * Math.cos(j * 3.7); return { x, z: z > .03 && z < .108 && Math.abs(x) < .098 ? z + .078 : z,   /* his name stays free */ on: 0, lean: 0, h: .34 + .12 * (j * .37 % 1), wait: .35 + j * .045, tip: 1.2 * Math.sin(j * 1.7), turn: j, silver: j % 3 === 1 ? 1 : 0 }; }); for (let j = 8; j < 26; j += 3) { const a = L[j - 7], c = L[j]; const q = j * 2.1, d = .009 + .006 * (j * .31 % 1); c.x = a.x + d * Math.sin(q); c.z = a.z + d * Math.cos(q); c.on = .0016; c.lean = .15; c.turn = -q; }   /* some come to lie half on another one */ act(2400, k => { now.rain = { L, k, ms: 2400, at }; }); },
      spot(i) { const b = boxOf(view.stops[i]); return { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 }; }
    };
  }
  const B = n => async (...a) => board && board.view ? board[n](...a) : nap(200);
  return { ready, get board() { return board; }, fit() { board && board.fit(); }, show(v, at) { view = v; board && board.show(v, at); }, reach(L, Q) { ask = { L, Q }; board && board.reach(L, Q); }, coins(p, n) { board && board.coins(p, n); }, spot: i => board && view ? board.spot(i) : { x: 0, y: 0 }, party(p) { board && board.party(p); }, ...Object.fromEntries(['walk', 'dice', 'own', 'built', 'sold', 'rent', 'card'].map(n => [n, B(n)])), ...Object.fromEntries(['take', 'cake', 'dial', 'memory', 'way'].map(n => [n, () => nap(200)])) };
};
