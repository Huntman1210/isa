// tm_rules.js  the rules of Tamis!, nothing else: no screen, no clock, no network. One object: TM.
// How to use it: RULES_API.md. A table S is plain data (it travels between the phones as JSON).
// TM.play(S, move) gives {state, events, why}. A legal move returns a NEW table. An illegal move returns state null and a short reason.
// Chance comes only from S.seed, so a reload and the other phones replay the same move the same way.
var TM = (() => {
  const FORMAT = 1;
  const K = {
    one: 2, two: 4, rush: 3, bite: 4, miss: 2,   // steps a card walks; a spoon adds 1; big bite looks ahead `bite` stops, else walks `miss`
    spoonMax: 2, hand: 3,                        // spoons you can hold; cards in a hand
    arrive: 2, crown: 4, late: 1, pace: 2,       // points: reaching the palace, being first, a head-start treat (only with two players: measured fair), progress if the shop closes
    max: 36,                                     // walks and missed turns each player may spend; then the shop closes
    mid: 33,                                     // Half Bell. The leader there is remembered
    oneN: 7, twoN: 4, dabN: 7, rushN: 7, biteN: 7
  };
  const COLORS = [
    { id: 'cocoa', n: 'Cocoa', hex: '#6B3A2A' },
    { id: 'gold', n: 'Gold', hex: '#E0A106' },
    { id: 'pink', n: 'Pink', hex: '#E56B93' },
    { id: 'mint', n: 'Mint', hex: '#3CB99A' },
    { id: 'cream', n: 'Cream', hex: '#F3E2B3' },
    { id: 'cherry', n: 'Cherry', hex: '#C4233A' }
  ];
  const TOKENS = ['cup', 'macaron', 'eclair', 'tart'];
  const NAMES = [
    'Bell Door',
    'River Lip', 'Pebble Bar', 'Soft Bank', 'Crumb Nook', 'Foam Edge', 'Little Bend',
    'Fast Current', 'Spoon Fountain', 'Low Gate', 'Mud Pot', 'Tart Stone', 'Gate Landing',
    'Cliff Foot', 'Warm Ledge', 'Parade Cake', 'High Ledge', 'Drip Shelf', 'Wind Shelf',
    'Truffle Pocket', 'Amber Step', 'Ribbon Step', 'Ladle Nook', 'Cliff Rope', 'Rope Peg',
    'Narrow Peg', 'Tar Pot', 'Candy Pocket', 'High Peg', 'Rope Landing', 'Echo Shelf',
    'Terrace Lip', 'Round Terrace', 'Half Bell', 'Long Terrace', 'Whip Bowl', 'Macaron Cushion',
    'Rail Post', 'Glass Foot', 'Glass Line', 'Glass Bend', 'Glue Pot', 'Far Post',
    'Bright Post', 'Little Tart', 'Span Landing', 'Peak Foot', 'Peak Path', 'Tower Cake',
    'Peak Turn', 'Dipper Bowl', 'High Turn', 'Berry Pocket', 'Ice Arch', 'Arch Peg',
    'Frost Pot', 'Jewel Pocket', 'Cold Step', 'Near Step', 'Arch Landing', 'Cherry Cup',
    'Final Step', 'Stair Shine', 'Stair Soft', 'Stair Mint',
    'Cake Palace'
  ];
  // specials sit on the colored paving. A bridge `to` is the far side.
  const EXTRA = {
    4: { k: 'treat', treat: 1 }, 8: { k: 'sweet', sweet: 1 }, 9: { k: 'cut', to: 12 }, 10: { k: 'sticky', sticky: 1 },
    11: { k: 'treat', treat: 1 }, 15: { k: 'treat', treat: 2 }, 19: { k: 'treat', treat: 1 }, 22: { k: 'sweet', sweet: 1 },
    23: { k: 'cut', to: 29 }, 26: { k: 'sticky', sticky: 1 }, 27: { k: 'treat', treat: 1 }, 33: { k: 'treat', treat: 1 },
    35: { k: 'sweet', sweet: 1 }, 36: { k: 'treat', treat: 1 }, 38: { k: 'cut', to: 45 }, 41: { k: 'sticky', sticky: 1 },
    44: { k: 'treat', treat: 1 }, 48: { k: 'treat', treat: 2 }, 50: { k: 'sweet', sweet: 1 }, 52: { k: 'treat', treat: 1 },
    53: { k: 'cut', to: 59 }, 55: { k: 'sticky', sticky: 1 }, 56: { k: 'treat', treat: 1 }, 60: { k: 'treat', treat: 1 }
  };
  const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const STOPS = NAMES.map((n, i) => {
    if (i === 0) return { i: i, k: 'start', n: n, color: -1, treat: 0, sweet: 0, sticky: 0, to: -1, pic: 'bell-door', tip: 'Everyone starts here.' };
    if (i === NAMES.length - 1) return { i: i, k: 'palace', n: n, color: -1, treat: 0, sweet: 0, sticky: 0, to: -1, pic: 'cake-palace', tip: 'The end of the path.' };
    const ex = EXTRA[i] || {}, k = ex.k || 'color';
    let tip = '';
    if (k === 'treat') tip = 'Take ' + ex.treat + (ex.treat > 1 ? ' treats.' : ' treat.');
    if (k === 'sweet') tip = 'Take a spoon. If you hold two, take a treat.';
    if (k === 'sticky') tip = 'Miss your next turn.';
    if (k === 'cut') tip = 'A bridge. You may jump to the far side.';
    return { i: i, k: k, n: n, color: (i - 1) % 6, treat: ex.treat || 0, sweet: ex.sweet || 0, sticky: ex.sticky || 0, to: ex.to == null ? -1 : ex.to, pic: slug(n), tip: tip };
  });
  const PALACE = STOPS.length - 1;
  if (STOPS.length !== 66) throw new Error('Tamis board is ' + STOPS.length + ' stops');

  function card(kind, color) {
    if (kind === 'dab') return { id: 'dab', kind: 'dab', color: -1, n: 'Toffee dab' };
    if (kind === 'rush') return { id: 'rush', kind: 'rush', color: -1, n: 'Sugar rush' };
    if (kind === 'bite') return { id: 'bite', kind: 'bite', color: -1, n: 'Big bite' };
    const col = COLORS[color];
    if (kind === 'two') return { id: col.id, kind: 'two', color: color, n: 'Double ' + col.n.toLowerCase() };
    return { id: col.id, kind: 'one', color: color, n: col.n };
  }
  const SWEETS = [
    { id: 'dab', kind: 'dab', n: 'Toffee dab', text: 'One rival misses their next turn. They cannot be dabbed again until they play.' },
    { id: 'rush', kind: 'rush', n: 'Sugar rush', text: 'Walk ' + K.rush + ' stops.' },
    { id: 'bite', kind: 'bite', n: 'Big bite', text: 'Walk to the next treat within ' + K.bite + ' stops. If there is none, walk ' + K.miss + '.' }
  ];
  const CARDS = COLORS.map((c, color) => ({ id: c.id, kind: 'one', color: color, n: c.n, text: 'Walk ' + K.one + ' stops. If you touch ' + c.n.toLowerCase() + ', take a nibble.' }))
    .concat(COLORS.map((c, color) => ({ id: c.id, kind: 'two', color: color, n: 'Double ' + c.n.toLowerCase(), text: 'Walk ' + K.two + ' stops. If you touch ' + c.n.toLowerCase() + ', take a nibble.' })))
    .concat(SWEETS);

  const copy = S => JSON.parse(JSON.stringify(S));
  function rnd(box) {
    let seed = box.seed | 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    box.seed = seed;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function seeded(seed) { const box = { seed: seed | 0 }; return () => rnd(box); }
  function shuffle(a, box) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(box) * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function rand32() {
    try { return crypto.getRandomValues(new Uint32Array(1))[0] | 0; }
    catch (e) { return (Math.random() * 4294967296) | 0; }
  }
  function freshDeck() {
    const d = [];
    for (let c = 0; c < 6; c++) {
      for (let i = 0; i < K.oneN; i++) d.push(card('one', c));
      for (let i = 0; i < K.twoN; i++) d.push(card('two', c));
    }
    for (let i = 0; i < K.dabN; i++) d.push(card('dab'));
    for (let i = 0; i < K.rushN; i++) d.push(card('rush'));
    for (let i = 0; i < K.biteN; i++) d.push(card('bite'));
    return d;
  }
  function zeros(n, v) { const a = []; for (let i = 0; i < n; i++) a.push(v); return a; }
  function pathTo(from, to) { const p = []; for (let i = from + 1; i <= to; i++) p.push(i); return p; }
  function firstCut(path) { for (let k = 0; k < path.length; k++) if (STOPS[path[k]].k === 'cut') return path[k]; return -1; }
  function destOf(pos, kind, spoon) {
    if (kind === 'bite') {
      const last = Math.min(PALACE, pos + K.bite + spoon);
      for (let i = pos + 1; i <= last; i++) if (STOPS[i].treat) return i;
      return Math.min(PALACE, pos + K.miss + spoon);
    }
    const base = kind === 'one' ? K.one : kind === 'two' ? K.two : K.rush;
    return Math.min(PALACE, pos + base + spoon);
  }
  function buildWalk(pos, kind, spoon, cut) {
    const natural = kind === 'slip' ? Math.min(PALACE, pos + 1) : destOf(pos, kind, spoon);
    const naturalPath = pathTo(pos, natural);
    const gate = firstCut(naturalPath);
    if (cut >= 0) {
      if (cut !== gate) return null;
      const exit = STOPS[cut].to, path = pathTo(pos, cut);
      if (exit > cut) path.push(exit);
      return { from: pos, to: exit, path: path, cut: cut, how: 'cut' };
    }
    const how = kind === 'slip' ? 'slip' : kind === 'rush' ? 'rush' : kind === 'bite' ? 'bite' : 'walk';
    return { from: pos, to: natural, path: naturalPath, cut: -1, how: how };
  }
  // what the walk picks up, after a spoon has already been spent. treats on the path stay there for the next player
  function effects(path, kind, color, spoons) {
    let treat = 0, stickyAt = -1;
    const fx = [];
    for (let k = 0; k < path.length; k++) {
      const i = path[k], st = STOPS[i];
      if (st.treat) { treat += st.treat; fx.push({ t: 'treat', i: i, n: st.treat }); }
      if (st.sweet) {
        if (spoons < K.spoonMax) { spoons++; fx.push({ t: 'spoon', i: i, n: 1 }); }
        else { treat++; fx.push({ t: 'spoon', i: i, n: 0, got: 1 }); }
      }
      if (st.sticky && stickyAt < 0) stickyAt = i;
    }
    let nibble = 0;
    if ((kind === 'one' || kind === 'two') && color >= 0) {
      for (let k = 0; k < path.length; k++) if (STOPS[path[k]].color === color) { nibble = 1; break; }
    }
    return { treat: treat + nibble, spoons: spoons, stickyAt: stickyAt, nibble: nibble, fx: fx };
  }
  function norm(m) {
    return {
      m: m.m, h: m.h,
      spoon: m.spoon ? 1 : 0,
      cut: m.cut == null ? -1 : m.cut,
      to: m.to == null ? -1 : m.to
    };
  }
  function same(a, b) { return a.m === b.m && a.h === b.h && a.spoon === b.spoon && a.cut === b.cut && a.to === b.to; }
  function score(S, p) {
    let s = S.treat[p] + S.spoon[p];
    if (S.arrive[p] > 0) s += K.arrive; else s += Math.floor(S.pos[p] * K.pace / PALACE);
    if (S.crown === p) s += K.crown;
    return s;
  }
  function better(S, a, b) {
    const sa = score(S, a), sb = score(S, b);
    if (sa !== sb) return sa > sb;
    if (S.pos[a] !== S.pos[b]) return S.pos[a] > S.pos[b];
    return a < b;
  }
  function leader(S) { let lead = 0; for (let q = 1; q < S.n; q++) if (better(S, q, lead)) lead = q; return lead; }
  function cardCount(S) {
    let n = S.deck.length + S.pile.length;
    for (let p = 0; p < S.n; p++) n += S.hand[p].length;
    return n;
  }

  function legal(S, seat) {
    if (!S || S.ph !== 'play' || S.win !== -1 || seat !== S.turn || S.out[seat]) return [];
    const hand = S.hand[seat]; if (!hand) return [];
    const list = [];
    for (let h = 0; h < hand.length; h++) {
      const c = hand[h];
      if (c.kind === 'dab') {
        let any = false;
        for (let q = 0; q < S.n; q++) if (q !== seat && !S.out[q] && !S.skip[q] && !S.shy[q]) {
          any = true; list.push({ m: 'dab', by: seat, h: h, to: q });
        }
        if (!any) {
          list.push({ m: 'slip', by: seat, h: h });
          const gate = firstCut(buildWalk(S.pos[seat], 'slip', 0, -1).path);
          if (gate >= 0) list.push({ m: 'slip', by: seat, h: h, cut: gate });
        }
        continue;
      }
      const spoons = S.spoon[seat] > 0 ? [0, 1] : [0];
      for (let s = 0; s < spoons.length; s++) {
        const built = buildWalk(S.pos[seat], c.kind, spoons[s], -1);
        list.push({ m: 'card', by: seat, h: h, spoon: spoons[s] });
        const gate = firstCut(built.path);
        if (gate >= 0) list.push({ m: 'card', by: seat, h: h, spoon: spoons[s], cut: gate });
      }
    }
    return list;
  }
  function allowed(S, move) {
    const want = norm(move), list = legal(S, move.by);
    for (let i = 0; i < list.length; i++) if (same(norm(list[i]), want)) return true;
    return false;
  }
  function reason(S, move) {
    if (!S) return 'There is no game.';
    if (!move || typeof move !== 'object') return 'That is not a Tamis move.';
    if (move.m === 'leave') {
      if (S.win !== -1 || S.ph === 'end') return 'The game is over.';
      if (move.by !== 0 && move.by !== 1 && move.by !== 2 && move.by !== 3) return 'Say who is leaving.';
      if (move.by >= S.n) return 'That seat is not in this game.';
      return '';
    }
    if (S.win !== -1 || S.ph === 'end') return 'The game is over.';
    if (move.m !== 'card' && move.m !== 'dab' && move.m !== 'slip') return 'That is not a Tamis move.';
    if (move.by !== 0 && move.by !== 1 && move.by !== 2 && move.by !== 3) return 'Say who is moving.';
    if (move.by >= S.n) return 'That seat is not in this game.';
    if (S.turn !== move.by) return 'It is not your turn.';
    if (S.out[move.by]) return 'You have finished your walk.';
    const hand = S.hand[move.by];
    if (typeof move.h !== 'number' || move.h < 0 || move.h >= hand.length || !hand[move.h]) return 'That card is not in your hand.';
    const c = hand[move.h];
    if (move.spoon && c.kind === 'dab') return 'A spoon does not go on toffee.';
    if (move.spoon && S.spoon[move.by] < 1) return 'You have no spoon.';
    if (move.m === 'dab') {
      if (c.kind !== 'dab') return 'That card is not a toffee dab.';
      if (move.to === move.by) return 'You cannot dab yourself.';
      if (typeof move.to !== 'number' || move.to < 0 || move.to >= S.n || S.out[move.to]) return 'Pick a rival who is still walking.';
      if (S.skip[move.to]) return 'That rival already misses a turn.';
      if (S.shy[move.to]) return 'They just missed a turn.';
      return allowed(S, move) ? '' : 'That move is not allowed.';
    }
    if (move.m === 'slip') {
      if (c.kind !== 'dab') return 'That card is not a toffee dab.';
      for (let q = 0; q < S.n; q++) if (q !== move.by && !S.out[q] && !S.skip[q] && !S.shy[q]) return 'A rival is still walking.';
      if (move.cut != null && move.cut >= 0 && move.cut !== firstCut(buildWalk(S.pos[move.by], 'slip', 0, -1).path)) return 'You do not pass that bridge.';
      return allowed(S, move) ? '' : 'That move is not allowed.';
    }
    if (c.kind === 'dab') return 'Play toffee on a rival.';
    if (move.cut != null && move.cut >= 0) {
      const built = buildWalk(S.pos[move.by], c.kind, move.spoon ? 1 : 0, -1);
      if (!built || move.cut !== firstCut(built.path)) return 'You do not pass that bridge.';
    }
    return allowed(S, move) ? '' : 'That move is not allowed.';
  }

  function look(S, move) {
    if (!S || !move || (move.by !== 0 && move.by !== 1 && move.by !== 2 && move.by !== 3) || move.by >= S.n) return null;
    const p = move.by, hand = S.hand[p];
    if (!hand || typeof move.h !== 'number' || !hand[move.h]) return null;
    const c = hand[move.h], spoon = move.spoon ? 1 : 0;
    if (spoon && (S.spoon[p] < 1 || c.kind === 'dab')) return null;
    if (move.m === 'dab') {
      return { from: S.pos[p], to: S.pos[p], path: [], cut: -1, how: 'dab', treat: 0, spoon: S.spoon[p], stickyAt: -1, nibble: 0, arrive: 0, crown: 0, fx: [] };
    }
    if (move.m !== 'card' && move.m !== 'slip') return null;
    if (move.m === 'card' && c.kind === 'dab') return null;
    if (move.m === 'slip' && c.kind !== 'dab') return null;
    const built = buildWalk(S.pos[p], move.m === 'slip' ? 'slip' : c.kind, spoon, move.cut == null ? -1 : move.cut);
    if (!built) return null;
    const ef = effects(built.path, c.kind, c.color, S.spoon[p] - spoon);
    const arrive = built.to === PALACE ? 1 : 0;
    return {
      from: built.from, to: built.to, path: built.path, cut: built.cut, how: built.how,
      treat: ef.treat, spoon: ef.spoons, stickyAt: arrive ? -1 : ef.stickyAt, nibble: ef.nibble,
      arrive: arrive, crown: arrive && S.crown < 0 ? 1 : 0, fx: ef.fx
    };
  }

  function snap(S, e) { e.treat = S.treat.slice(); e.spoon = S.spoon.slice(); return e; }
  function allOut(S) { for (let p = 0; p < S.n; p++) if (!S.out[p]) return false; return true; }
  function whyEnd(S) { for (let p = 0; p < S.n; p++) if (!(S.arrive[p] > 0)) return 'close'; return 'palace'; }
  function conclude(S, why) {
    const scores = [];
    for (let p = 0; p < S.n; p++) scores.push(score(S, p));
    let best = -999999, who = [];
    for (let p = 0; p < S.n; p++) {
      if (p === S.left) continue;
      if (scores[p] > best) { best = scores[p]; who = [p]; }
      else if (scores[p] === best) who.push(p);
    }
    if (who.length === 1) { S.win = who[0]; S.tie = []; }
    else { S.win = -2; S.tie = who; }
    S.why = why; S.ph = 'end';
    S.ev.s.push({ t: 'end', win: S.win, why: why, score: scores, tie: S.tie.slice() });
  }
  // the next player who can act. A miss is spent here, so nobody sends a do-nothing move
  function advance(S) {
    if (allOut(S)) { conclude(S, whyEnd(S)); return; }
    let i = S.turn;
    for (let g = 0; g < S.n * 4; g++) {
      i = (i + 1) % S.n;
      if (S.out[i]) continue;
      if (S.spent[i] >= K.max) {
        S.out[i] = 1; S.ev.s.push({ t: 'close', p: i });
        if (allOut(S)) { conclude(S, whyEnd(S)); return; }
        continue;
      }
      if (S.skip[i]) {
        S.skip[i] = 0; S.shy[i] = 1; S.spent[i]++;
        S.ev.s.push({ t: 'skip', p: i, i: S.pos[i] });
        if (S.spent[i] >= K.max) { S.out[i] = 1; S.ev.s.push({ t: 'close', p: i }); }
        if (allOut(S)) { conclude(S, whyEnd(S)); return; }
        continue;
      }
      S.turn = i;
      S.ev.s.push({ t: 'turn', p: i, n: S.t });
      return;
    }
    conclude(S, whyEnd(S));
  }
  function draw(S, p, E) {
    if (!S.deck.length) {
      S.deck = S.pile; S.pile = [];
      if (S.deck.length > 1) shuffle(S.deck, S);
      E.push({ t: 'shuffle', p: p, n: S.deck.length });
    }
    if (!S.deck.length) return;
    const c = S.deck.pop();
    S.hand[p].push(c);
    E.push({ t: 'draw', p: p, id: c.id, kind: c.kind, color: c.color, n: c.n });
  }
  function markHalf(S, E, by) {
    if (S.half >= 0) return;
    let reached = false;
    for (let q = 0; q < S.n; q++) if (S.pos[q] >= K.mid) reached = true;
    if (!reached) return;
    const scores = [];
    for (let q = 0; q < S.n; q++) scores.push(score(S, q));
    const lead = leader(S);
    S.half = lead;
    E.push({ t: 'half', p: lead, by: by, score: scores });
  }

  function play(Sin, move) {
    const why = reason(Sin, move);
    if (why) return { state: null, events: [], why: why };
    const S = copy(Sin);
    S.v++;
    const by = move.by;
    S.ev = { k: move.m, p: by, s: [] };
    const E = S.ev.s;
    if (move.m === 'leave') {
      E.push({ t: 'leave', p: by });
      S.left = by;
      conclude(S, 'left');
      return { state: S, events: E, why: '' };
    }
    const p = by, c = S.hand[p][move.h];
    S.shy[p] = 0;
    const played = { t: 'card', p: p, h: move.h, id: c.id, kind: c.kind, color: c.color, n: c.n };
    if (move.spoon) played.spoon = 1;
    if (move.m === 'dab') played.to = move.to;
    E.push(played);
    const plan = look(S, move);
    if (move.spoon) { S.spoon[p]--; E.push(snap(S, { t: 'spend', p: p, n: 1 })); }
    if (move.m === 'dab') {
      S.skip[move.to] = 1; S.shy[move.to] = 1;
      E.push({ t: 'dab', p: p, to: move.to });
    } else {
      S.pos[p] = plan.to;
      E.push({ t: 'go', p: p, from: plan.from, to: plan.to, path: plan.path.slice(), how: plan.how });
      for (let k = 0; k < plan.fx.length; k++) {
        const fx = plan.fx[k];
        if (fx.t === 'treat') { S.treat[p] += fx.n; E.push(snap(S, { t: 'treat', p: p, i: fx.i, n: fx.n })); }
        else {
          if (fx.n) S.spoon[p] += fx.n;
          if (fx.got) S.treat[p] += fx.got;
          const e = { t: 'spoon', p: p, i: fx.i, n: fx.n }; if (fx.got) e.got = fx.got;
          E.push(snap(S, e));
        }
      }
      if (plan.cut >= 0) E.push({ t: 'cut', p: p, i: plan.cut, to: STOPS[plan.cut].to });
      if (plan.nibble) { S.treat[p]++; E.push(snap(S, { t: 'nibble', p: p, color: c.color, n: 1 })); }
      if (plan.stickyAt >= 0) { S.skip[p] = 1; S.shy[p] = 1; E.push({ t: 'sticky', p: p, i: plan.stickyAt }); }
      if (plan.arrive) {
        let order = 1;
        for (let q = 0; q < S.n; q++) if (S.arrive[q] > 0) order++;
        S.arrive[p] = order; S.out[p] = 1;
        const crown = S.crown < 0 ? 1 : 0;
        if (crown) S.crown = p;
        E.push({ t: 'arrive', p: p, order: order, crown: crown });
      }
      markHalf(S, E, p);
    }
    S.pile.push(S.hand[p].splice(move.h, 1)[0]);
    draw(S, p, E);
    S.spent[p]++; S.t++;
    if (!(S.arrive[p] > 0) && S.spent[p] >= K.max) { S.out[p] = 1; E.push({ t: 'close', p: p }); }
    if (allOut(S)) conclude(S, whyEnd(S)); else advance(S);
    return { state: S, events: E, why: '' };
  }

  function start(o) {
    o = o || {};
    const prev = o.prev || null;
    let n = o.seats;
    if (n !== 2 && n !== 3 && n !== 4) n = prev && (prev.n === 2 || prev.n === 3 || prev.n === 4) ? prev.n : 2;
    const box = { seed: o.seed === undefined ? rand32() : (o.seed | 0) };
    let first = (o.first === 0 || o.first === 1 || o.first === 2 || o.first === 3) && o.first < n ? o.first : undefined;
    if (first === undefined && prev && (prev.win === 0 || prev.win === 1 || prev.win === 2 || prev.win === 3) && prev.win < n) first = (prev.win + 1) % n;
    else if (first === undefined && prev) first = ((prev.first | 0) + 1) % n;
    else if (first === undefined) first = Math.floor(rnd(box) * n);
    const tok = [];
    for (let p = 0; p < n; p++) tok.push(o.tok && TOKENS.indexOf(o.tok[p]) >= 0 ? o.tok[p] : null);
    const keep = (o.by === 0 || o.by === 1 || o.by === 2 || o.by === 3) && o.by < n ? o.by : 0;
    const used = {};
    if (tok[keep]) used[tok[keep]] = 1;
    for (let p = 0; p < n; p++) {
      if (p === keep) continue;
      if (tok[p] && used[tok[p]]) tok[p] = null;
      else if (tok[p]) used[tok[p]] = 1;
    }
    for (let p = 0; p < n; p++) if (!tok[p]) tok[p] = TOKENS.filter(t => tok.indexOf(t) < 0)[0];
    const mind = [];
    for (let p = 0; p < n; p++) {
      const m = o.mind && o.mind[p];
      mind.push(m === 'easy' || m === 'normal' || m === 'hard' ? m : null);
    }
    const deck = shuffle(freshDeck(), box);
    const hand = [];
    for (let p = 0; p < n; p++) hand.push([]);
    for (let r = 0; r < K.hand; r++) for (let k = 0; k < n; k++) hand[(first + k) % n].push(deck.pop());
    const treat = [];
    for (let p = 0; p < n; p++) treat.push(p === first || n > 2 ? 0 : K.late);
    return {
      tm: 1, f: FORMAT, v: (prev && typeof prev.v === 'number' ? prev.v : 0) + 1, g: (prev && typeof prev.g === 'number' ? prev.g : 0) + 1,
      n: n, seed: box.seed, first: first, turn: first, ph: 'play', t: 0, tok: tok, mind: mind,
      pos: zeros(n, 0), treat: treat, spoon: zeros(n, 0), skip: zeros(n, 0), shy: zeros(n, 0),
      out: zeros(n, 0), spent: zeros(n, 0), arrive: zeros(n, 0), crown: -1, half: -1, left: -1,
      hand: hand, deck: deck, pile: [], win: -1, tie: [], why: '', ev: { k: 'new', p: first, s: [] }
    };
  }

  const ok = m => !!m && m.tm === 1 && typeof m.f === 'number' && m.f >= 1 && m.f <= FORMAT && typeof m.v === 'number' && typeof m.seed === 'number' && (m.n === 2 || m.n === 3 || m.n === 4) && Array.isArray(m.pos) && m.pos.length === m.n && Array.isArray(m.hand) && m.hand.length === m.n && Array.isArray(m.deck) && Array.isArray(m.pile) && m.ev && Array.isArray(m.shy) && Array.isArray(m.treat);
  const fix = m => { if (m && m.tm === 1 && m.f < FORMAT) m.f = FORMAT; return m; };

  return {
    FORMAT: FORMAT, K: K, COLORS: COLORS, STOPS: STOPS, CARDS: CARDS, SWEETS: SWEETS, TOKENS: TOKENS,
    N: STOPS.length, PALACE: PALACE, score: score, legal: legal, play: play, look: look, start: start,
    ok: ok, fix: fix, seeded: seeded, copy: copy, card: card, cardCount: cardCount
  };
})();
if (typeof module !== 'undefined') module.exports = TM;
