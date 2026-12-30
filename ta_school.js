// ta_school.js  college: the rules. No page and no pictures in here, so the tests can play it by the thousand. The screens and what one sees at home are in ta_campus.js.
// Nothing in here ever waits for another day: a class takes a minute, and there is always a next step one can take now.
// Who writes what (each phone only its own entries, so nothing gets lost when both save at the same time):
//   edu.i  the student i: { id of the course, f field, n running term 1.., c classes, p study points, x good starts, g points of the finished terms, left, done }
//   edp.i  the other one, when saying yes: { id, f, c price }. This is what starts the course, so a yes counts even when the student is not there
//   edh.i  the other one, for the running term: { id, n, h study sessions helped with while the student was away, luck }
//   deg.i.<field>  the student: { avg, h honors, at }   gr.i  the student: { f, at } the celebration   w.i  the student: a class is a shift with school: 1 and no pay
import * as R from './ta_rules.js'; import { GOODS } from './ta_goods.js';
// ---- every number of college
export const C = {
  price: 1800,        // the whole degree, once
  terms: 3,           // terms in a degree
  classes: 5,         // classes in a term
  klass: R.K.shift,   // one class lasts as long as a shift at work: a real minute, the same clock and the same ring on the round picture
  study: 30e3,        // one study session, counted from the moment the person sits with the book
  perClass: 8,        // points for a class (5 x 8 = 40)
  alone: 8,           // points for studying alone
  both: 13,           // points for studying together
  studyTop: 40,       // more than this does not count
  good: 5,            // points for each good start: a bite to eat, a rest, a hug, and good luck from the other one (4 x 5 = 20)
  pass: 60,           // the exam opens from here on, so nobody can fail
  marks: [[90, 'A'], [75, 'B'], [0, 'C']],
  honors: 90,         // average for a degree with honors
  exam: 14e3,         // the exam itself
  away: 3,            // sessions in one term the other one can help with while the student is not online
  step: [2, 3],       // the lowest step in a fitting job: with a degree (third step), with honors (fourth step)
  pay: [.15, .25],    // more pay in a fitting job: with a degree, with honors
};
// ---- six fields: name, the jobs it fits, the picture, three terms with five classes each
export const FIELDS = {
  health: { name: 'Health', jobs: ['nurse'], pic: 'school_health', icon: 'heart', about: 'Looking after people', t: [['Hello to the clinic', 'Clean hands', 'Listening well', 'Bandages', 'A calm voice'], ['Heart and lungs', 'Bones and muscles', 'Healthy meals', 'Good sleep', 'First aid'], ['The night round', 'Working as a team', 'Care for children', 'Care for the elderly', 'A day at the clinic']] },
  teach: { name: 'Teaching', jobs: ['teach'], pic: 'school_teach', icon: 'book', about: 'Helping others learn', t: [['The first day', 'Learning names', 'Clear questions', 'Reading aloud', 'The blackboard'], ['Planning a lesson', 'Patience', 'Games that teach', 'Group work', 'Kind corrections'], ['A quiet class', 'Talking with parents', 'The school play', 'A trip outside', 'Your own lesson']] },
  build: { name: 'Building and computers', short: 'Building', jobs: ['build', 'tech'], pic: 'school_build', icon: 'ruler', about: 'Making things that work', t: [['Rulers and pencils', 'Strong corners', 'First lines of code', 'Reading a plan', 'Safe tools'], ['A small bridge', 'Finding the mistake', 'Wood and steel', 'A simple program', 'Light and windows'], ['A house on paper', 'Testing everything', 'The model house', 'Saving energy', 'Your own machine']] },
  art: { name: 'Art and music', jobs: ['art', 'music'], pic: 'school_art', icon: 'colors', about: 'Pictures and songs', t: [['Lines and shapes', 'Mixing colors', 'Keeping the beat', 'Drawing a hand', 'First chords'], ['Light and shadow', 'Singing together', 'A portrait', 'Writing a melody', 'Clay'], ['A big painting', 'The recording room', 'Stage lights', 'Finding your style', 'Your own show']] },
  nature: { name: 'Nature', jobs: ['farm'], pic: 'school_nature', icon: 'plant', about: 'Plants and animals', t: [['Good soil', 'Seeds', 'Names of trees', 'Watering right', 'Birds at the window'], ['The greenhouse', 'Bees and flowers', 'Caring for a horse', 'The vegetable garden', 'Weather'], ['A walk in the woods', 'Healthy animals', 'The orchard', 'Harvest', 'Your own garden']] },
  cook: { name: 'Cooking', jobs: ['chef'], pic: 'school_cook', icon: 'cook', about: 'Good food for everyone', t: [['A tidy kitchen', 'Knife skills', 'Soups', 'Eggs', 'Fresh bread'], ['Pasta by hand', 'Sauces', 'Fish', 'Spices', 'Cakes'], ['A full menu', 'Cooking for twenty', 'Beautiful plates', 'Running a kitchen', 'The big dinner']] },
};
export const GOOD = { eat: 'Something to eat', rest: 'A rest', hug: 'A hug', luck: 'Good luck' };
// the framed diploma: a thing for the wall that cannot be bought (it comes into the list after the shop has read it)
export const DIPLOMA = 'diploma'; GOODS[DIPLOMA] = { id: DIPLOMA, name: 'Framed diploma', cat: 'deco', price: 0, colors: [['#7a5236', '#b8955a', '#f6efdc', '#6f2c3b', '#33507c', '#3d3b40'], ['#35343a', '#b8955a', '#f6efdc', '#33507c', '#6f2c3b', '#3d3b40'], ['#e8dcc6', '#b8955a', '#f6efdc', '#3f6b5c', '#6f2c3b', '#3d3b40']], k: 'wall', at: 1.6, gift: 1, box: [-.27, -.205, 0, .27, .205, .034], w: .54, d: .034, h: .205 };
// ---- where somebody stands
export const markOf = p => C.marks.find(m => p >= m[0])[1];
export const course = (S, i) => {   // the running course of person i, or null
  const p = R.get(S, 'edp.' + i); if (!p || !FIELDS[p.f]) return null; const e = R.get(S, 'edu.' + i), m = e && e.id === p.id ? e : { id: p.id, f: p.f, n: 1, c: 0, p: 0, x: [], g: [] }; if (m.left || m.done) return null;
  const h = R.get(S, 'edh.' + i), q = h && h.id === m.id && h.n === m.n ? h : { h: 0, luck: 0 }, x = [...(m.x || []), ...(q.luck ? ['luck'] : [])], study = Math.min(C.studyTop, (m.p || 0) + (q.h || 0) * C.both), P = { classes: Math.min(C.classes, m.c) * C.perClass, study, good: Math.min(4, x.length) * C.good }, sum = P.classes + P.study + P.good;
  return { ...m, x, luck: !!q.luck, helped: q.h || 0, points: P, sum, mark: markOf(sum), field: FIELDS[p.f], ready: m.c >= C.classes && sum >= C.pass, next: m.c >= C.classes ? '' : FIELDS[p.f].t[m.n - 1][m.c] };
};
export const degrees = (S, i) => R.list(S, `deg.${i}.`).filter(d => FIELDS[d.id]).map(d => ({ f: d.id, h: d.h, avg: d.avg, at: d.at, field: FIELDS[d.id] }));
export const asked = (S, i) => R.open_(S).find(p => p.k === 'tuition' && p.by === i) || null;
export const inClass = (S, i) => { const w = R.work(S, i); return w && w.school ? w : null; };
export const party = (S, i) => { const g = R.get(S, 'gr.' + i); return degrees(S, i).find(d => !(g && (g.f || []).includes(d.f))) || null; };   // a degree that has not been celebrated yet
// what to do next, always one thing that can be done right now (or what we are waiting for)
export function step(S, i, now) { const c = course(S, i), w = inClass(S, i); if (w) return now < w.until ? 'class' : 'home'; if (!c) return party(S, i) ? 'party' : asked(S, i) ? 'wait' : 'pick'; if (c.ready) return 'exam'; if (c.c < C.classes && c.points.study >= Math.min(C.studyTop, c.c * C.alone)) return 'go'; return c.points.study < C.studyTop && (c.c > 0 || c.c >= C.classes) ? 'study' : 'go'; }
// ---- asking for it. The other one says yes or no in the same letter as for a big purchase
export function enroll(S, me, now, f) { if (!FIELDS[f]) return { why: 'There is no such field.' }; if (!R.homeOf(S)) return { why: 'First you two need a house.' }; if (course(S, me)) return { why: 'You are studying already.' }; if (R.get(S, `deg.${me}.${f}`)) return { why: 'You have this degree already.' }; if (asked(S, me)) return { why: 'You already asked. Take that wish back first.' }; if (C.price > R.money(S)) return { why: 'Not enough money yet: $' + (C.price - R.money(S)).toLocaleString('en-US') + ' missing.' }; return R.ask(S, me, now, { k: 'tuition', f }); }
R.MORE.cost.tuition = () => C.price;
R.MORE.yes.tuition = (D, S, p, me, c) => { if (!FIELDS[p.f]) return 'There is no such field.'; if (course(S, p.by)) return 'This course is running already.'; D.set('edp.' + p.by, { id: p.id, f: p.f, c }).spend(c); };
const mine = (S, me) => { const c = course(S, me); if (!c) return null; const { id, f, n, p, g } = c; return { id, f, n, c: c.c, p, x: c.x.filter(k => k !== 'luck'), g }; };
// ---- a class: like a shift at work, only that nobody is paid
export function goClass(S, me, now) { const c = course(S, me); if (!c) return { why: 'First choose what to study.' }; if (R.work(S, me)) return { why: inClass(S, me) ? 'You are in class already.' : 'You are at work right now.' }; if (c.c >= C.classes) return { why: 'All classes of this term are done.' }; const D = R.draft(S, me, now); D.set('w.' + me, { from: now, until: now + C.klass, h: 0, pay: 0, school: 1, id: c.id, n: c.n, c: c.c }); return { S: D.N, until: now + C.klass }; }
// home again. It counts when it was over, and only for the class it was
export function endClass(S, me, now) { const w = inClass(S, me); if (!w) return { why: 'Not in class.' }; const D = R.draft(S, me, now), m = mine(S, me), done = now >= w.until && !!m && m.id === w.id && m.n === w.n && m.c === w.c; D.set('w.' + me, null); if (done) D.set('edu.' + me, { ...m, c: m.c + 1 }); return { S: D.N, done, name: done ? FIELDS[m.f].t[m.n - 1][m.c] : '', n: done ? m.c + 1 : m ? m.c : 0 }; }
// ---- studying at home. both: the other one sat beside. The student's phone writes it down
export function study(S, me, now, both) { const m = mine(S, me); if (!m) return { why: 'First choose what to study.' }; const was = course(S, me), D = R.draft(S, me, now), add = both ? C.both : C.alone; D.set('edu.' + me, { ...m, p: Math.min(C.studyTop, (m.p || 0) + add) }); return { S: D.N, add: course(D.N, me).points.study - was.points.study, ready: !was.ready && course(D.N, me).ready }; }
// the other one helped while the student was not online: the helper's phone writes it down, in an entry of its own
export function help(S, me, now) { const i = 1 - me, c = course(S, i); if (!c) return { why: 'Nobody is studying right now.' }; if (c.helped >= C.away) return { why: 'That was a lot of help for this term already.' }; if (c.points.study >= C.studyTop) return { why: 'Everything for this term is learned.' }; const D = R.draft(S, me, now); D.set('edh.' + i, { id: c.id, n: c.n, h: c.helped + 1, luck: c.luck ? 1 : 0 }); return { S: D.N }; }
export function wishLuck(S, me, now) { const i = 1 - me, c = course(S, i); if (!c) return { why: 'Nobody is studying right now.' }; if (c.luck) return { why: 'You wished good luck already.' }; const D = R.draft(S, me, now); D.set('edh.' + i, { id: c.id, n: c.n, h: c.helped, luck: 1 }); return { S: D.N }; }
// good starts: k = eat, rest or hug. Once each in a term; says nothing when it counts already
export function good(S, me, now, k) { const m = mine(S, me); if (!m || k === 'luck' || !GOOD[k] || m.x.includes(k)) return null; const D = R.draft(S, me, now); D.set('edu.' + me, { ...m, x: [...m.x, k] }); return { S: D.N }; }
// ---- the exam. What it brings is known before: classes, studying and good starts. The last term gives the degree
export function exam(S, me, now) {
  const c = course(S, me), m = mine(S, me); if (!c) return { why: 'First choose what to study.' }; if (R.work(S, me)) return { why: 'You are not at home right now.' }; if (c.c < C.classes) return { why: 'First go to all classes of this term.' }; if (!c.ready) return { why: 'Study a little more first.' };
  const D = R.draft(S, me, now), g = [...m.g, c.sum], last = c.n >= C.terms, out = { sum: c.sum, mark: c.mark, points: c.points, n: c.n, f: c.f, last }; D.log({ k: 'exam', f: c.f, n: c.n, m: c.mark });
  if (!last) { D.set('edu.' + me, { id: m.id, f: m.f, n: m.n + 1, c: 0, p: 0, x: [], g }); return { S: D.N, ...out }; }
  const avg = Math.round(g.reduce((a, b) => a + b, 0) / g.length), h = avg >= C.honors ? 1 : 0; D.set('edu.' + me, { id: m.id, f: m.f, n: m.n, g, done: 1 }); D.set(`deg.${me}.${m.f}`, { avg, h, at: now }); D.log({ k: 'degree', f: c.f, h });
  const j = R.jobOf(S, me), up = j ? floor(D.N, me, j.id) : 0; if (j && (j.xp || 0) < up) { D.set('job.' + me, { ...j, xp: up }); out.up = R.JOBS[j.id].steps[R.level(up)]; } return { S: D.N, ...out, avg, h };
}
export function leave(S, me, now) { const m = mine(S, me); if (!m) return { why: 'You are not studying.' }; if (inClass(S, me)) return { why: 'Come home from class first.' }; const D = R.draft(S, me, now); D.set('edu.' + me, { ...m, left: 1 }); return { S: D.N }; }
// the celebration is over (or skipped): the framed diploma lies in the boxes
export function graduate(S, me, now, f) { if (!R.get(S, `deg.${me}.${f}`)) return { why: 'No degree yet.' }; const g = R.get(S, 'gr.' + me), l = (g && g.f) || []; if (l.includes(f)) return { why: 'You two celebrated this already.' }; const D = R.draft(S, me, now), id = R.uid(me, now); D.set('gr.' + me, { f: [...l, f], last: f, at: now }); D.set('i.' + id, { g: DIPLOMA, c: 0, p: 0, by: me, ed: f }); D.log({ k: 'grad', f }); return { S: D.N, id }; }
// ---- what a degree does in a job that fits
const best = (S, i, job) => degrees(S, i).filter(d => d.field.jobs.includes(job)).reduce((a, d) => Math.max(a, d.h ? 1 : 0), -1);
export const floor = (S, i, job) => { const b = best(S, i, job); return b < 0 ? 0 : R.K.xp[C.step[b]]; };
R.MORE.floor = floor; R.MORE.pay = (S, i) => { const j = R.jobOf(S, i), b = j ? best(S, i, j.id) : -1; return b < 0 ? 1 : 1 + C.pay[b]; };
// ---- lines for "What happened"
R.MORE.told = (q, w) => { const F = FIELDS[q.f]; if (q.what === 'tuition') return q.k === 'yes' ? ['cap', `${w} said yes to college`, -q.c] : ['cap', `${w} said not yet to college${q.note ? `: “${q.note}”` : ''}`]; if (!F) return null; if (q.k === 'exam') return ['cap', `${w} passed term ${q.n} of ${F.name} with ${q.m === 'A' ? 'an A' : 'a ' + q.m}`]; if (q.k === 'degree') return ['cap', `${w} ${w === 'You' ? 'have' : 'has'} a degree in ${F.name}${q.h ? ' with honors' : ''}`]; if (q.k === 'grad') return ['star', `${w} celebrated ${w === 'You' ? 'your' : 'the'} degree in ${F.name}`]; return null; };
