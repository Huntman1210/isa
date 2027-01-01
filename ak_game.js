// ak_game.js  Akin! for the shared engine bd.js: its words, its choices and what every step of a move looks like. The rules are in ak_rules.js
{ const name = i => `<b>${AK.STOPS[i].n}</b>`, coins = n => `${n} coin${n === 1 ? '' : 's'}`; let build = false;
// what waits on a stop, in a few letters: for the two buttons after the throw
const waits = (S, p, i) => { const w = AK.what(S, p, i); return w.k === 'buy' ? `buy for ${w.n}` : w.k === 'short' ? `${w.n}, too much now` : w.k === 'pay' ? (w.n ? `pay ${w.n}` : 'guest pass, pay nothing') : w.k === 'own' ? 'yours' : w.k === 'mid' ? (w.n ? `get ${w.n}` : 'a rest') : w.k === 'card' ? 'take a card' : 'go anywhere'; };
BD({
  id: 'akin', parts: ['ak_rules.js', 'ak_table.js', 'ak_bot.js'], many: false, minds: false, table: () => AKT, tokens: () => AK.TOKENS, lengths: () => AK.LENGTHS.map((l, i) => [l.n, `about ${[6, 10, 14][i]} minutes`]), piece: (k, X) => `<img src="${X.img('p_' + k)}" alt="">`,
  seats: () => 2, legal: (S, me) => AK.can(S, me), send(m) { build = false; return AKT.send(m); }, cpu: () => AKT.cpu(), score: (S, p) => AK.worth(S, p), purse: (S, p) => S.cash[p],
  done: S => S.win < 0 ? null : { win: S.win === 2 ? -1 : S.win, tie: S.win === 2 ? [0, 1] : [], why: S.why, left: S.why === 'left' ? 1 - S.win : -1 },
  about: (S, p, X) => { const a = AK.places(S, p), l = a.reduce((n, i) => n + AK.level(S, i), 0); return `${X.N(p)}: ${coins(S.cash[p])}, ${a.length} place${a.length === 1 ? '' : 's'}, ${l} level${l === 1 ? '' : 's'}. All together ${AK.worth(S, p)}`; },
  clock: S => `Round ${Math.min(AK.round(S), S.lim)} of ${S.lim}`,
  place(S, i, X) { const s = AK.STOPS[i], w = S.own[i]; if (s.k !== 'place') return X.note(s.k === 'mid' ? `The Middle pays ${AK.K.per} coins for every place you own` : s.k === 'card' ? 'Two cards lie open, you take one' : `A ride to any place for ${AK.K.ride} coins`, 3600); const r = AK.K.rent.map(x => Math.max(1, Math.round(s.price * x))); X.sheet(s.n, `<p>${w < 0 ? `Nobody owns it yet. It costs ${s.price} coins` : w === X.me ? 'Yours' : `${X.his(w)[0].toUpperCase() + X.his(w).slice(1)}`}${w >= 0 ? `, level ${AK.level(S, i)}. Rent now: <b>${AK.rent(S, i)}</b>` : ''}</p><table>${r.map((n, l) => `<tr><td>${l ? `Level ${l}` : 'No level'}</td><td>${n}</td></tr>`).join('')}</table><p>Two in a row: twice that. Three: three times.</p>`); },
  // everything the board shows, stop by stop
  view(S, X) {
    const p = S.turn, now = S.win < 0 && p === X.me && S.ph === 'roll' && !X.running; return { n: AK.N, turn: p, round: AK.round(S), of: S.lim, ph: S.ph, cash: [...S.cash], over: S.win >= 0, win: S.win === 2 ? -1 : S.win, two: S.two.map(c => AK.CARDS[c]), pos: S.pos, tok: S.tok, stops: AK.STOPS.map((s, i) => { const d = (i - S.pos[X.me] + AK.N) % AK.N; return { i, k: s.k, n: s.n, price: s.price, who: S.own[i], level: AK.level(S, i), rent: S.own[i] >= 0 ? AK.rent(S, i) : 0, row: S.own[i] >= 0 ? AK.times(S, i) : 0, what: AK.what(S, X.me, i), next: now && d >= 1 && d <= 6 ? d : 0 }; }) };
  },
  ask(S, X) {
    const me = X.me, L = AK.can(S, me), i = S.pos[me], yes = L[0]; switch (S.ph) {
      case 'roll': { const B = L.filter(m => m.m === 'build'); if (build && B.length) return { t: 'Tap a place of yours to build on it', stops: B.map(m => ({ i: m.i, m, k: 'build', n: m.n })), o: [{ t: 'Not now', c: 'plain', f() { build = false; window.bdTest.idle(); } }] };
        const d = (S.pos[1 - me] - i + AK.N) % AK.N, who = X.N(1 - me); return { t: `Throw the dice. ${d === 0 ? `${who} is here too.` : d <= AK.N / 2 ? `${who} is ${d} ahead of you.` : `${who} is ${AK.N - d} behind you.`}`, o: [{ t: 'Throw', c: 'main', m: L[0] }, ...(B.length ? [{ t: 'Build', s: `from ${Math.min(...B.map(m => m.n))} coins`, f() { build = true; window.bdTest.idle(); } }] : [])] }; }
      case 'walk': return { t: 'Which one do you walk?', cls: 'two', o: L.map(m => ({ h: `<em>${m.d}</em><b>${AK.STOPS[m.i].n}</b><small>${waits(S, me, m.i)}<br>other die pays ${m.n}</small>`, c: 'walk', m: { m: 'walk', c: m.c }, stop: m.i, k: 'walk' })) };
      case 'buy': return { t: `Nobody owns ${name(i)} yet`, o: [{ t: `Buy for ${yes.n}`, c: 'main', m: yes, s: `you have ${S.cash[me]}` }, { t: 'No', c: 'plain', m: L[1] }] };
      case 'mine': return { t: `${name(i)} has no level yet. You can take it`, o: [{ t: `Mine! for ${yes.n}`, c: 'main', m: yes, s: `you have ${S.cash[me]}` }, { t: 'No', c: 'plain', m: L[1] }] };
      case 'card': return { t: 'Take one of the two', cls: 'cards', o: L.map(m => { const c = AK.CARDS[S.two[m.c]]; return { h: `<b>${c.n}</b><small>${c.text}</small>`, c: 'card', m }; }) };
      case 'level': return { t: 'Tap a place of yours for the free level', stops: L.map(m => ({ i: m.i, m, k: 'build', n: 0 })), o: [] };
      default: return { t: S.ph === 'ride' ? `Ride for ${AK.K.ride} coins: tap a place` : 'Free ride: tap a place', stops: L.filter(m => m.m === 'ride').map(m => ({ i: m.i, m, k: 'ride' })), o: [{ t: 'Stay here', c: 'plain', m: L[L.length - 1] }] };
    }
  },
  async step(e, S, X, my) {
    const p = e.p, W = X.stage, money = () => e.cash && e.cash.forEach((c, q) => X.purse(q, c)), up = (q, n) => n && X.plus(q, (n > 0 ? '+' : '−') + Math.abs(n)); switch (e.t) {
      case 'dice': X.say(`${X.N(p)} threw ${e.pair ? `two ${['', 'ones', 'twos', 'threes', 'fours', 'fives', 'sixes'][e.d[0]]}` : `${e.d[0]} and ${e.d[1]}`}`); X.snd('dice'); await W.dice(e.d, p); break;
      case 'get': money(); up(p, e.n); X.snd('coin'); if (e.why === 'card') X.add(`: ${coins(e.n)}`); if (e.why === 'pair') X.add(`, both pay: ${coins(e.n)}`); await X.rest(e.why === 'die' ? 260 : 700); break;
      case 'go': await W.walk(p, e.path, e.how, () => X.snd('hop')); if (X.live(my)) X.add(e.how === 'ride' ? ` and ${X.does(p, 'ride', 'rides')} to ${name(e.to)}` : `, now at ${name(e.to)}`); break;
      case 'payday': money(); up(p, e.n); X.snd('coins'); X.add(`. The Middle pays ${coins(e.n)}`); await X.rest(500); break;
      case 'pay': money(); up(p, -e.n); if (e.to !== 'bank') up(e.to, e.n); if (e.why === 'rent') { X.snd('coins'); X.say(`${X.N(p)} ${X.does(p, 'pay', 'pays')} ${X.M(e.to)} <b>${e.n}</b> at ${name(e.i)}`); await W.rent(e.i, p, e.to, e.n); await X.rest(700); } else if (e.why === 'card') { X.add(`: ${X.M(p)} ${X.does(p, 'pay', 'pays')} ${e.n}`); await X.rest(700); } break;
      case 'own': X.say(e.from < 0 ? `${X.N(p)} bought ${name(e.i)}` : `Mine! ${X.N(p)} took ${name(e.i)}`); if (e.row > 1) X.add(`. ${e.row} in a row: rent times ${e.row}`); X.snd(e.from < 0 ? 'buy' : 'mine'); if (e.from >= 0) X.banner('Mine!'); await W.own(e.i, p, S); await X.rest(500); break;
      case 'built': X.say(`${X.N(p)} built on ${name(e.i)}, level ${e.level}`); X.snd('build'); await W.built(e.i, e.level, p, S); await X.rest(350); break;
      case 'card': X.say(`${X.N(p)} took <b>${AK.CARDS[e.card].n}</b>`); X.snd('card'); await W.card(e, p, AK.CARDS[e.card]); await X.rest(400); break;
      case 'keep': X.add(`. ${AK.CARDS.find(c => c.id === e.id).text}`); await X.rest(700); break;
      case 'guest': X.say(`${X.N(p)} ${X.does(p, 'use', 'uses')} the guest pass and ${X.does(p, 'pay', 'pays')} nothing`); X.snd('coin'); await X.rest(900); break;
      case 'sell': money(); up(p, e.n); X.say(`${X.N(p)} had to give up ${e.what === 'level' ? 'a level of ' : ''}${name(e.i)} for ${e.n}`); X.snd('coins'); await W.sold(e.i, S); await X.rest(700); break;
      case 'cannot': X.add(e.what === 'buy' ? `. It costs ${e.n}, too much right now` : '. No coins for the ride'); await X.rest(700); break;
      case 'nothing': X.add('. No place can take another level'); await X.rest(600); break;
      case 'again': X.add(`. ${X.N(p)} ${X.does(p, 'play', 'plays')} again`); X.banner('Once more'); await X.rest(500); break;
      case 'leave': X.say(`${X.N(p)} left the game`); await X.rest(500);
    }
  },
  end: () => 'Coins, places and levels together', sum: (S, p) => { const a = AK.places(S, p), land = a.reduce((n, i) => n + AK.STOPS[i].price, 0), up = a.reduce((n, i) => n + AK.paid(S, i), 0); return `${S.cash[p]} coins, places ${land}, levels ${up}`; },
  how: () => ['Throw two dice and walk <b>one</b> of them. The other one pays you its number. Two alike: walk one, both pay.', 'Land on a place nobody owns and buy it. Whoever stops there later pays you.', 'Places that follow each other are a row: rent times 2, then times 3.', 'Before you throw you can build, three levels on every place.', `No level on their place? After paying, you may take it: <b>Mine!</b>`, `The Middle pays ${AK.K.per} coins for every place you own, each time you pass.`, 'Cards: two lie open, you take one. A ride brings you to any place.', 'When the rounds are over, the richer one wins: coins, places and levels together. Nobody drops out.', 'Whoever starts second gets a few coins more.']
}); }
