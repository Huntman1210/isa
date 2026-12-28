// ta_log.js  what happened in this home: open questions, who decided what, and small notes the two leave for each other
import { $, el, icon, card, tip, dollars } from './ta_kit.js'; import * as R from './ta_rules.js'; import { GOODS } from './ta_goods.js'; import { HOUSES, ROOM } from './ta_plans.js'; import { letter, wall, clockText } from './ta_ui.js'; import { sound } from './ta_sound.js'; import { JOBSIGN } from './ta_work.js';
const thing = g => GOODS[g] ? GOODS[g].name : 'thing', an = s => (/^[AEIOU]/.test(s) ? 'an ' : 'a ') + s, day = t => { const d = new Date(t); d.setHours(12, 0, 0, 0); return d.getTime(); };
export const dayName = (t, now) => { const n = Math.round((day(now) - day(t)) / 864e5), d = new Date(t); return n < 1 ? 'Today' : n < 2 ? 'Yesterday' : n < 7 ? d.toLocaleDateString('en-US', { weekday: 'long' }) : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }); };
// one line of the story: [picture, words, money]
export function told(q, who) {
  const w = who(q.s), house = q.h && HOUSES[q.h] ? HOUSES[q.h].name : 'a house', room = q.rm && ROOM[q.rm] ? `the ${ROOM[q.rm].toLowerCase()}` : 'a room', what = q.what === 'house' ? house : q.what === 'paint' ? `a new look for ${room}` : 'the ' + thing(q.g), no = q.note ? `: “${q.note}”` : '';
  switch (q.k) {
    case 'hello': return ['person', `${w} joined`]; case 'buy': return [q, `${w} bought the ${thing(q.g)}`, -q.c]; case 'sell': return [q, `${w} sold the ${thing(q.g)}`, q.c];
    case 'yes': return [q.what === 'house' ? 'home' : q.what === 'paint' ? 'paint' : q, q.what === 'sell' ? `${w} said yes to selling ${what}` : `${w} said yes to ${what}`, -q.c]; case 'no': return [q.what === 'house' ? 'home' : q.what === 'paint' ? 'paint' : q, `${w} said not yet to ${q.what === 'sell' ? 'selling ' : ''}${what}${no}`];
    case 'paint': return ['paint', `${w} gave ${room} a new look`, -q.c]; case 'work': return ['coin', `${w} worked ${q.h === 1 ? 'one hour' : q.h + ' hours'}`, q.c]; case 'gift': return ['gift', `${w} took the gift of the day`, q.c];
    case 'level': { const J = R.JOBS[q.j]; return J ? [JOBSIGN[q.j] || 'star', `${w} ${w === 'You' ? 'are' : 'is'} ${an(J.steps[q.l] || J.name)} now`] : null; } case 'note': return ['letter', `${w} wrote: “${q.text}”`]; default: return null;
  }
}
// o: { S() the state, me, you, act(result), seen: { has, add }, far, face(i) a picture or null, asks() the open questions as letters, changed() }
export function logbook(o) {
  const { me, you } = o, S = () => o.S(), now = () => Date.now(), who = i => i === me ? 'You' : you, X = {}; let box = null, sheet = null;
  X.open = () => { if (box) return; const p = el('section.panel.log', el('div.head', el('h2', 'What happened'), el('button.btn.small', { on: X.write }, icon('pencil', 21), 'Note'), el('button.btn.round', { 'aria-label': 'Close', on: X.close }, icon('close', 24))), sheet = el('div.sheet')); box = el('div.screen.over', { on: e => { if (e.target === box) X.close(); } }, p); $('#ui').append(box); X.fresh(); sound.play('paper'); };
  X.close = () => { if (!box) return; const b = box; box = null; b.classList.add('bye'); setTimeout(() => b.remove(), 260); }; X.shut = () => { if (box) { box.remove(); box = null; } }; X.back = () => { if (!box) return false; X.close(); return true; };
  X.fresh = () => { if (!box) return; const y = sheet.scrollTop, items = R.story(S()).map(q => { const t = told(q, who), h = new Date(q.at); return t && { q, words: t[1], sum: t[2], icon: typeof t[0] === 'string' ? t[0] : '', face: o.face(q.s), day: dayName(q.at, now()), when: clockText(h.getHours() + h.getMinutes() / 60) }; }).filter(Boolean); sheet.replaceChildren(...o.asks(), ...wall(items)); sheet.scrollTop = y; };
  X.write = async () => { const f = el('input', { maxlength: 140, placeholder: 'Write something nice', enterkeyhint: 'done', autocomplete: 'off', 'aria-label': 'Your note' }), p = card(`A note for ${you}`, f, [[1, 'Leave it', 'main'], [0, 'Cancel']]); setTimeout(() => f.focus(), 280); f.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); f.closest('.card').querySelector('.btn.main').click(); } }); if (!(await p) || !f.value.trim()) return; if (o.act(R.note(S(), me, now(), f.value))) { sound.play('paper'); tip(o.far.here ? `${you} can read it now.` : `${you} will find it when ${you} comes back.`, 4000); } };
  // a note that was left for me waits at the top of the home until I have read it
  X.letters = () => { const q = R.story(S()).find(q => q.k === 'note' && q.s !== me && now() - q.at < 21 * 864e5 && !o.seen.has(q.id)); if (!q) return []; const done = () => { o.seen.add(q.id); o.changed(); }; return [letter({ icon: 'letter', face: o.face(1 - me), text: [el('b', you), ` wrote: “${q.text}”`], row: [el('button.btn', { on: () => { done(); X.write(); } }, 'Write back'), el('button.btn.main', { on: done }, 'Lovely')] })]; };
  return X;
}
