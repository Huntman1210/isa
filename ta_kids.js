// ta_kids.js  children: the rules, no pictures. One question to the other one (try for a baby, or adopt), then the child comes, both can name it. A child is always safe and never goes away
// kept in the home: kid.<id> { by, ok, t: when it comes, seed, how } and kidn.<id> { n: name }. Older versions of the game keep what they do not know
import * as R from './ta_rules.js';
export const C = { wait: 24 * 36e5, most: 4, name: 16 };
export const kids = (S, now) => R.list(S, 'kid.').map(q => ({ ...q, here: now >= q.t, name: (R.get(S, 'kidn.' + q.id) || {}).n || '' })).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
export const coming = (S, now) => kids(S, now).find(k => !k.here) || null;
export const why = (S, now) => { const l = kids(S, now); return !R.homeOf(S) ? 'First you two need a house.' : l.some(k => !k.here) ? 'A baby is on the way already.' : l.length >= C.most ? 'Your family is complete.' : ''; };
export const asked = S => R.open_(S).find(p => p.k === 'baby') || null;
export function wish(S, me, now, how) { const w = why(S, now); if (w) return { why: w }; if (asked(S)) return { why: 'This question is already open.' }; return R.ask(S, me, now, { k: 'baby', how: how === 'adopt' ? 'adopt' : 'try' }); }
const seedOf = id => { let h = 2166136261; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
const beds = S => R.things(S).filter(q => q.g === 'crib');
R.MORE.cost.baby = () => 0;
R.MORE.yes.baby = (D, S, p, me) => { const w = why(S, D.now); if (w) return w; D.set('kid.' + p.id, { by: p.by, ok: me, t: D.now + (p.how === 'adopt' ? 0 : C.wait), seed: seedOf(p.id), how: p.how }); if (beds(S).length <= kids(S, D.now).length) D.set('i.' + p.id + 'b', { g: 'crib', c: seedOf(p.id) % 4, p: 0, by: p.by, ok: me }); };
// going back to before a child: while it is only on the way either of the two can do it, later both have to want it. The child and its gift bed leave the home, nothing else. Its data stays under kido.<id>
const back = (D, S, id, me) => { const k = R.get(S, 'kid.' + id), b = R.get(S, 'i.' + id + 'b'); if (!k) return 'This is gone already.'; D.set('kido.' + id, k); D.set('kid.' + id, null); if (b && b.g === 'crib' && !b.p) D.set('i.' + id + 'b', null); D.log({ k: 'undone', what: 'baby', kid: id }); };
export const undoing = S => R.open_(S).find(p => p.k === 'nobaby') || null;
export function undo(S, me, now, id) { const k = kids(S, now).find(k => k.id === id); if (!k) return { why: 'This is gone already.' }; if (!k.here) { const D = R.draft(S, me, now); back(D, S, id, me); return { S: D.N }; } if (undoing(S)) return { why: 'This question is already open.' }; return R.ask(S, me, now, { k: 'nobaby', kid: id }); }
R.MORE.cost.nobaby = () => 0; R.MORE.yes.nobaby = (D, S, p, me) => back(D, S, p.kid, me);
export const clean = n => String(n || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, C.name);
export function name(S, me, now, id, n) { n = clean(n); if (!n) return { why: 'Write a name first.' }; if (!R.get(S, 'kid.' + id)) return { why: 'This is gone.' }; const D = R.draft(S, me, now); D.set('kidn.' + id, { n }); D.log({ k: 'named', what: 'baby', kid: id, nm: n }); return { S: D.N }; }
// which child sleeps in which bed: the first bed for the first child. A bed counts when it stands in the house
export const inBed = (S, now) => { const b = R.placed(S).filter(q => q.g === 'crib').sort((a, c) => a.id < c.id ? -1 : 1), o = {}; kids(S, now).filter(k => k.here).forEach((k, i) => { if (b[i]) o[b[i].id] = k; }); return o; };
export const homeless = (S, now) => { const l = kids(S, now).filter(k => k.here); return Math.max(0, l.length - R.placed(S).filter(q => q.g === 'crib').length); };
// ---- how it looks: skin somewhere between the two, hair from one of them. One number decides, so both phones see the same child
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''), good = c => /^#[0-9a-f]{6}$/i.test(c || '');
export function looks(kid, a, b) { const s = kid.seed || 0, u = (s % 997) / 997, k = .25 + .5 * u, t = q => good(q && q.tone) ? q.tone : '#dba585', h = q => good(q && q.hairColor) ? q.hairColor : '#2b1c14', A = rgb(t(a)), B = rgb(t(b)); return { skin: hex(A.map((v, i) => v + (B[i] - v) * k)), hair: h((s >>> 10) & 1 ? a : b), blanket: ['#f3ead8', '#cfe0ea', '#d8e6cf', '#f3dccb', '#e4dcef'][(s >>> 12) % 5] }; }
const old = R.MORE.told; R.MORE.told = (q, w) => q.what === 'nobaby' ? ['heart', q.k === 'yes' ? `${w} said yes: back to before the baby` : `${w} wants to keep the baby`] : q.what === 'baby' ? q.k === 'undone' ? ['heart', `${w} went back to before the baby`] : q.k === 'named' ? ['heart', `${w} named your baby ${q.nm}`] : q.k === 'yes' ? ['heart', `${w} said yes to a baby`] : ['heart', `${w} said not yet to a baby`] : old ? old(q, w) : null;
