// ta_grow.js  the child grows up: the rules, no pictures. The stage is the real time since birth, so it is never saved and both phones agree.
// A bottle, and later a meal. Each phone writes only its own line, so both can feed at the same moment and neither line is lost.
// Nobody has to feed. The child is always fine: never hungry, never sick, never lost, never taken away, never unhappy. A feed is only a small bonus.
// School is a real weekday during set hours, worked out from the clock, never saved. The note once a week is always kind.
// New lines an older game never reads: kf.<id>.<0|1> = { t: when this phone fed, k: bottle or meal }. The baby lines kid. and kidn. stay as they are.
import * as R from './ta_rules.js';
import * as Z from './ta_kids.js';

// every number for growing up. Change them here and nowhere else.
export const C = {
  day: 24 * 36e5,        // one real day
  stage: [0, 7, 21, 49], // real days after birth when baby, crawler, toddler, child begin
  bonus: 1,              // the whole bonus, once; it never stacks and it is never less than nothing
  warm: 6 * 36e5,        // how long that small bonus lasts, in real time
  school: [8, 15],       // real local hour school starts, and the hour it ends
  week: [1, 5],          // Monday through Friday; Sunday is 0
};
export const STAGES = ['baby', 'crawler', 'toddler', 'child']; // same order as C.stage
const LINES = [
  'loved story time this week.',
  'drew a bright picture this week.',
  'sang with the class this week.',
  'was kind at play time this week.',
  'smiled all the way through counting.',
  'made a friend smile this week.',
  'loved the morning songs this week.',
  'shared toys and laughed this week.',
];
const MIN = C.day / 24 / 60, quiet = () => ({ bonus: 0, t: 0, by: [], k: '', fine: 1, until: 0 }); // one minute, taken from the day above

// the shared clock, so both phones pick the same weekday. The first person's zone, or the second, or world time.
export function clock(S) {
  if (!S || !S.e) return 0;
  for (const i of [0, 1]) { const z = R.get(S, 'z.' + i); if (z && typeof z.off === 'number' && isFinite(z.off)) return z.off; }
  return 0;
}
// weekday 0 is Sunday. 1970-01-01 is Thursday. off is a timezone offset in minutes, the same way the rest of the home stores it.
function parts(now, off) {
  const o = typeof off === 'number' && isFinite(off) ? off : 0, n = typeof now === 'number' && isFinite(now) ? now : 0, ms = n - o * MIN;
  const day = Math.floor(ms / C.day), weekday = ((day + 4) % 7 + 7) % 7, mins = ((Math.floor(ms / MIN) % 1440) + 1440) % 1440, sinceMon = (weekday + 6) % 7;
  return { weekday, hour: mins / 60, week: Math.floor((day - sinceMon) / 7) };
}
export function stage(kid, now) {
  if (!kid || typeof kid.t !== 'number' || !isFinite(kid.t) || typeof now !== 'number' || !isFinite(now) || now < kid.t) return '';
  const days = (now - kid.t) / C.day;
  if (!(days >= C.stage[0])) return '';
  let s = 0;
  for (let i = 1; i < C.stage.length && i < STAGES.length; i++) if (days >= C.stage[i]) s = i;
  return STAGES[s] || '';
}
export const word = (kid, now) => { const s = stage(kid, now); return s === 'baby' ? 'Give a bottle' : s ? 'Give a meal' : ''; };
export function atSchool(S, kid, now) {
  if (stage(kid, now) !== 'child') return false;
  const p = parts(now, clock(S));
  return p.weekday >= C.week[0] && p.weekday <= C.week[1] && p.hour >= C.school[0] && p.hour < C.school[1];
}
export function report(S, kid, now) {
  if (stage(kid, now) !== 'child') return null;
  const p = parts(now, clock(S)), n = LINES.length, i = (((Number(kid.seed) || 0) + p.week) % n + n) % n;
  const name = (kid.name && String(kid.name).trim()) || 'Your child';
  return { week: p.week, text: name + ' ' + LINES[i] };
}
const line = (id, me) => 'kf.' + id + '.' + me;
function rows(S, id) {
  if (!S || !S.e) return [];
  const o = [];
  for (const by of [0, 1]) {
    const d = R.get(S, line(id, by));
    if (!d || typeof d.t !== 'number' || !isFinite(d.t)) continue;
    o.push({ by, t: d.t, k: d.k === 'meal' ? 'meal' : d.k === 'bottle' ? 'bottle' : '' });
  }
  return o;
}
// the bonus, while it lasts. When it does not, this is quiet on purpose: there is nothing to make up and nothing to worry about.
export function care(S, id, now) {
  if (typeof now !== 'number' || !isFinite(now)) return quiet();
  const have = rows(S, id).filter(r => r.t <= now);
  let t = -Infinity;
  for (const r of have) if (r.t > t) t = r.t;
  if (!have.length || !(now < t + C.warm)) return quiet();
  const top = have.filter(r => r.t === t);
  return { bonus: C.bonus, t, by: top.map(r => r.by), k: top[0].k, fine: 1, until: t + C.warm };
}
export function feed(S, me, now, id) {
  if ((me !== 0 && me !== 1) || !S || !S.e || typeof now !== 'number' || !isFinite(now)) return { why: 'This is gone.' };
  const k = Z.kids(S, now).find(q => q.id === id);
  if (!k) return { why: 'This is gone.' };
  if (!k.here) return { why: 'The baby is not here yet.' };
  if (atSchool(S, k, now)) return { why: (k.name || 'Your child') + ' is at school right now.' };
  const kind = stage(k, now) === 'baby' ? 'bottle' : 'meal';
  const D = R.draft(S, me, now);
  D.set(line(id, me), { t: now, k: kind });
  return { S: D.N, k: kind, bonus: C.bonus };
}
// one look at every child, for the screen. Nothing here is written.
export function grow(S, now) {
  if (!S || !S.e) return [];
  return Z.kids(S, now).map(k => ({
    ...k,
    stage: stage(k, now),
    school: !!(k.here && atSchool(S, k, now)),
    word: k.here ? word(k, now) : '',
    report: k.here ? report(S, k, now) : null,
    care: k.here ? care(S, k.id, now) : quiet(),
  }));
}
