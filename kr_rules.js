// kr_rules.js  the rules of Karera!, nothing else: no screen, no clock, no network. One object: KR. How to use it: src/karera/RULES_API.md
// Seats are the four corners, clockwise: 0 bottom left, 1 top left, 2 top right, 3 bottom right. The two players sit at 0 and 2, computer players at 1 and 3.
// A table S is plain data. KR.play(S, seat, move) gives back a NEW table with v + 1 and S.ev = what happened, step by step. A move that is not allowed gives null.
var KR = (() => {
  const FORMAT = 1;   // raise it when the fields of a table change, and teach fix() to bring an older table up to date
  const K = { track: 52, start: 13, lane: 5, last: 50, home: 56, star: 8, sixes: 3 };   // squares around, from one start to the next, in a lane; a piece's way: 0..50 on the track, 51..55 in its lane, 56 home; the star lies 8 after each start; the third six in a row ends the turn
  const COLORS = ['gold', 'green', 'coral', 'blue'], SEATS = [0, 1, 2, 3], other = s => (s + 2) % 4;
  const SAFE = new Set(SEATS.flatMap(s => ['t' + s * K.start, 't' + (s * K.start + K.star)]));   // starts and stars: nobody is bumped there

  // ---- the board as squares with names. way = how far a piece has come: -1 yard, 0..50 track, 51..55 lane, 56 home
  const idAt = (seat, way, piece = 0) => way < 0 ? `y${seat}_${piece}` : way <= K.last ? 't' + (seat * K.start + way) % K.track : way < K.home ? `l${seat}_${way - K.last - 1}` : 'h' + seat;
  const wayOf = (seat, id) => { if (typeof id === 'number') return id; const n = +id.slice(1).split('_').pop(); return id[0] === 'y' ? -1 : id[0] === 't' ? (n - seat * K.start + K.track) % K.track : id[0] === 'l' ? K.last + 1 + n : K.home; };
  const path = (seat, from, n) => { const w = wayOf(seat, from); return w < 0 ? [idAt(seat, 0)] : w + n > K.home ? [] : Array.from({ length: n }, (_, i) => idAt(seat, w + i + 1)); };   // from = a square id or a way; the ids it lands on one after the other
  const where = (S, seat, piece) => idAt(seat, S.pos[seat][piece], piece);
  // where every square lies on a 15 x 15 grid, [column, row] of its middle, [0, 0] = top left, seat 0's yard at the bottom left. The other three corners are the same, turned by 90 degrees each
  const GRID = {}, turn90 = ([c, r]) => [14 - r, c]; {
    const part = {}; [[6, 13], [6, 12], [6, 11], [6, 10], [6, 9], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8], [0, 7], [0, 6]].forEach((p, i) => part['t' + i] = p);
    for (let i = 0; i < 5; i++) part['l_' + i] = [7, 13 - i]; [[1.5, 10.5], [3.5, 10.5], [1.5, 12.5], [3.5, 12.5]].forEach((p, i) => part['y_' + i] = p); part.h = [7, 8];
    for (const s of SEATS) for (const k in part) { let p = part[k]; for (let i = 0; i < s; i++) p = turn90(p); GRID[k[0] === 't' ? 't' + (+k.slice(1) + s * K.start) : k === 'h' ? 'h' + s : k[0] + s + k.slice(1)] = p; }
  }

  // ---- chance. die(): a fair 1..6 from the phone's own random generator; numbers that would make some faces likelier are thrown away
  const word = () => crypto.getRandomValues(new Uint32Array(1))[0], bytes = new Uint8Array(1), die = () => { do crypto.getRandomValues(bytes); while (bytes[0] >= 252); return bytes[0] % 6 + 1; };
  const seeded = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cpuRnd = S => seeded(S.r ^ Math.imul(S.v, 0x9E3779B1));   // computer seats draw from a number that the last player's phone rolled and left in the table: if ever both phones play the same computer turn, they play it the same way

  // ---- a new game. seats: who plays (default [0, 2]); cpu: which of them are computers (default 1 and 3); keep: a computer that is home first does not end the race, it goes on until one of the two players is home
  function start(o = {}) {
    const prev = o.prev || null, rnd = o.seed === undefined ? null : seeded(o.seed), pieces = o.pieces === 2 ? 2 : 4, seats = (Array.isArray(o.seats) ? SEATS.filter(s => o.seats.includes(s)) : [0, 2]), cpu = SEATS.map(s => seats.includes(s) && (o.cpu ? o.cpu.includes(s) : s % 2 === 1) ? 1 : 0), easy = !!o.easy;
    const men = seats.filter(s => !cpu[s]), first = seats.includes(o.first) ? o.first : prev && seats.includes(other(prev.first)) ? other(prev.first) : (men.length ? men : seats)[Math.floor((rnd ? rnd() : word() / 4294967296) * (men.length || seats.length))];   // a new game swaps who starts
    const pos = SEATS.map(s => seats.includes(s) ? Array.from({ length: pieces }, (_, i) => easy && !i ? 0 : -1) : []);
    return { kr: 1, f: FORMAT, v: (prev ? prev.v : 0) + 1, g: (prev ? prev.g : 0) + 1, pieces, easy, keep: !!o.keep, seats, cpu, first, turn: first, ph: 'roll', die: 0, six: 0, t: 0, run: 0, pos,
      st: SEATS.map(() => ({ n: [0, 0, 0, 0, 0, 0], bump: 0, lost: 0, run: 0, idle: 0 })), r: rnd ? Math.floor(rnd() * 4294967296) : word(), win: -1, why: '', ev: { k: 'new', seat: first, s: [] } };
  }
  const copy = S => JSON.parse(JSON.stringify(S)), homes = (S, seat) => S.pos[seat].filter(w => w === K.home).length, next = S => { let q = S.turn; do q = S.seats[(S.seats.indexOf(q) + 1) % S.seats.length]; while (homes(S, q) === S.pieces); return q; };
  const victims = (S, seat, id) => SAFE.has(id) || id[0] !== 't' ? [] : S.seats.filter(q => q !== seat).flatMap(q => S.pos[q].map((w, i) => ({ seat: q, piece: i })).filter(x => S.pos[q][x.piece] >= 0 && where(S, q, x.piece) === id));   // the pieces that get bumped when seat lands there

  // ---- the moves this seat may make now. A move also says what it will do, for the marks on the board
  function can(S, seat) {
    if (!S || S.win >= 0 || S.turn !== seat) return []; if (S.ph === 'roll') return [{ t: 'roll' }];
    const n = S.die, list = []; S.pos[seat].forEach((w, piece) => {
      if (w === K.home || (w < 0 ? n !== 6 && !(S.easy && n === 1) : w + n > K.home)) return;
      const ids = path(seat, w, n), to = ids[ids.length - 1]; list.push({ t: 'move', piece, from: idAt(seat, w, piece), to, ids, out: w < 0, bump: victims(S, seat, to), home: to[0] === 'h', safe: SAFE.has(to) });
    });
    return list;
  }
  // is there really something to choose? Pieces on one square (or in the yard) are the same move. Gives that move, or null
  const only = (S, seat) => { const c = can(S, seat); return c.length && c[0].t === 'move' && c.every(m => m.out === c[0].out && (m.out || m.from === c[0].from)) ? c[0] : null; };

  const over = (S, win, why) => { S.win = win; S.why = why; S.ph = 'end'; S.die = 0; S.ev.s.push({ t: 'over', win, why }); return S; };
  function hand(S) { S.t++; S.turn = next(S); S.ph = 'roll'; S.die = 0; S.six = 0; S.run = 0; S.ev.s.push({ t: 'turn', seat: S.turn }); return S; }
  function again(S, why) { S.ph = 'roll'; S.die = 0; S.ev.s.push({ t: 'again', seat: S.turn, why }); return S; }
  function play(S, seat, move, rnd) {
    if (!S || !move || S.win >= 0 || !S.seats.includes(seat)) return null;
    const x = move.t === 'leave' ? move : can(S, seat).find(m => m.t === move.t && m.piece === move.piece); if (!x) return null;
    rnd = rnd || (S.cpu[seat] ? cpuRnd(S) : null); S = copy(S); S.v++; S.ev = { k: move.t, seat, s: [] }; const E = S.ev.s, st = S.st[seat];
    if (!S.cpu[seat]) S.r = rnd ? Math.floor(rnd() * 4294967296) : word();
    if (move.t === 'leave') { E.push({ t: 'leave', seat }); return over(S, S.seats.includes(other(seat)) ? other(seat) : S.seats.find(q => q !== seat), 'left'); }
    if (move.t === 'roll') {
      const n = rnd ? 1 + Math.floor(rnd() * 6) : die(); S.die = n; st.n[n - 1]++; S.six = n === 6 ? S.six + 1 : 0; S.ph = 'move'; E.push({ t: 'roll', seat, n, six: S.six });
      if (S.six === K.sixes) { E.push({ t: 'three', seat }); return hand(S); }
      if (can(S, seat).length) return S;
      E.push({ t: 'pass', seat, n }); if (n === 6) return again(S, 'six'); if (!S.run) st.idle++; return hand(S);
    }
    const n = S.die, p = x.piece; S.pos[seat][p] = x.out ? 0 : S.pos[seat][p] + n; S.run += x.out ? 1 : n; st.run = Math.max(st.run, S.run);
    E.push({ t: x.out ? 'out' : 'hop', seat, piece: p, from: x.from, to: x.to, ids: x.ids });
    for (const b of x.bump) { S.pos[b.seat][b.piece] = -1; S.st[b.seat].lost++; st.bump++; E.push({ t: 'bump', by: seat, seat: b.seat, piece: b.piece, at: x.to, to: idAt(b.seat, -1, b.piece) }); }
    if (x.safe) E.push({ t: 'safe', seat, piece: p, at: x.to });
    if (x.home) { E.push({ t: 'home', seat, piece: p, count: homes(S, seat) }); if (homes(S, seat) === S.pieces) { if (!S.keep || !S.cpu[seat] || S.seats.every(q => S.cpu[q])) return over(S, seat, 'home'); E.push({ t: 'done', seat }); return hand(S); } }
    return n === 6 ? again(S, 'six') : x.bump.length ? again(S, 'bump') : x.home ? again(S, 'home') : hand(S);
  }

  // ---- saved and sent tables: is this one of ours, and bring an older one up to date (changes m itself)
  const ok = m => !!m && m.kr === 1 && m.f >= 1 && m.f <= FORMAT && typeof m.v === 'number' && Array.isArray(m.pos) && m.pos.length === 4 && Array.isArray(m.seats) && Array.isArray(m.st) && !!m.ev;
  const fix = m => { if (m && m.kr === 1 && m.f < FORMAT) { /* format 1 -> 2 goes here */ m.f = FORMAT; } return m; };
  return { FORMAT, K, COLORS, SAFE, GRID, other, idAt, wayOf, path, where, die, seeded, cpuRnd, start, homes, victims, can, only, play, ok, fix, copy };
})();
if (typeof module !== 'undefined') module.exports = KR;
