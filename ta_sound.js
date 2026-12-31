// ta_sound.js  sounds, music and the light tap in the hand. Few sounds, all soft: wood, paper, porcelain, cloth, a small bell. Made by src/ta_make/ui/sounds.py and song.py
// sound.start() once: from then on every button sounds by itself. sound.play('put') for what happens in the home. Names: tap pick paper yes no coin put cloth ask door step grass
// When two things sound at the same moment, only the more important one is heard: a handler can simply call play('yes'), the tap of the button steps back.
// Everything runs through Web Audio: it mixes with a phone call or the player's own music, obeys the silent switch, loops without a gap, and no player shows up on the lock screen
import { MARKS } from './ta_ver.js';
const KEY = 'ta.set', D = { music: true, sound: true, buzz: true, still: false, song: 'auto' }; let P; try { P = { ...D, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { P = { ...D }; }
const file = n => './snd/' + n + (MARKS['snd/' + n] ? '?' + MARKS['snd/' + n] : '');
let C = null, out, songs, set = null, at = null, shift = 0, last = { t: -1, r: 0 }, box = null, hush = 1, want = null, now = null, rest = 0, stepN = 0;

// ---- settings: music, sound, buzz, still (less movement). They stay on this phone
export const prefs = { get: k => P[k], set(k, v) { P[k] = k === 'song' ? v : !!v; try { localStorage.setItem(KEY, JSON.stringify(P)); } catch {} if (k === 'still') calm(); if (v && (k === 'sound' || k === 'music')) wake(); if (k === 'music') { rest = 0; if (v) tune(want); else stop(.6); } if (k === 'song') { rest = 0; turn = 0; wake(); tune(want || 'day'); } if (k === 'sound' && v) play('tap'); if (k === 'buzz' && v) buzz('land'); } };
const calm = () => document.documentElement.classList.toggle('still', !!P.still); calm();

// ---- a light tap in the hand (Android; iPhones do not let web pages do this)
const BUZZ = { tap: 7, land: 13, yes: [9, 55, 16], no: 20 }; export function buzz(k = 'tap') { if (P.buzz && navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate(BUZZ[k] || k); } catch {} }

// ---- sounds: one small file, cut into pieces. A click at 0.1 s tells how far the mp3 decoder of this phone has moved everything
const fetched = () => box || (box = Promise.all([fetch(file('ta_set.json')).then(r => r.json()), fetch(file('ta_set.mp3')).then(r => r.arrayBuffer())]).catch(() => { box = null; }));   // the bytes come early, in a quiet moment
// the sound part of the phone is started in a quiet moment while the page loads (that can take a phone a moment), asleep. The first touch only has to wake it up: that is instant
let open = false, tried = 0; const make = () => { if (C) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; C = new A({ latencyHint: 'interactive' }); } catch { C = null; return; }
  const lim = C.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 5; lim.attack.value = .004; lim.release.value = .16; lim.connect(C.destination); out = C.createGain(); out.gain.value = .85; out.connect(lim); songs = C.createGain(); songs.gain.value = hush; songs.connect(lim); if (C.state === 'running' && !open) C.suspend().catch(() => 0); decoded(); };
const decoded = async () => { if (set || !C || Date.now() - tried < 15e3) return; tried = Date.now(); try { const [j, b] = await fetched(), a = await C.decodeAudioData(b.slice(0)), d = a.getChannelData(0); let i = 0, top = 0; const n = Math.min(d.length, .24 * a.sampleRate); for (let k = 0; k < n; k++) top = Math.max(top, Math.abs(d[k])); while (i < n && Math.abs(d[i]) < top * .5) i++; shift = i / a.sampleRate - j.mark; at = j; set = a; if (open && P.music && want) tune(want); } catch { box = null; } };
function wake() { if (open) { if (C.state !== 'running') C.resume().catch(() => 0); decoded(); return; } if (!P.sound && !P.music) return; make(); if (!C) return; open = true; C.resume().catch(() => 0); decoded(); if (P.music && want) setTimeout(() => tune(want), 900); }
const RANK = { tap: 0, pick: 0, step0: 0, step1: 0, step2: 0, grass0: 0, grass1: 0, cloth: 1, paper: 1, door: 1, put: 2, coin: 2, no: 3, ask: 3, yes: 4 };
export function play(name, o = {}) { if (!P.sound || !set || !open || document.hidden) return; if (C.state !== 'running') { if (o.again) return; const t0 = Date.now(); C.resume().then(() => { if (Date.now() - t0 < 250) play(name, { ...o, again: 1 }); }).catch(() => 0); return; } if (name === 'step') name = 'step' + (stepN++ % 3); if (name === 'grass') name = 'grass' + (stepN++ % 2); const q = at[name], t = C.currentTime, r = RANK[name] || 0; if (!q) return;
  if (t - last.t < .07 && !o.after) { if (r <= last.r) return; last.g.gain.setTargetAtTime(0, t, .004); }
  const s = C.createBufferSource(), g = C.createGain(); s.buffer = set; s.playbackRate.value = (o.pitch || 1) * (/yes|ask|door/.test(name) ? 1 : 1 + (Math.random() - .5) * .07); g.gain.value = (o.vol ?? 1) * (.9 + Math.random() * .16); s.connect(g).connect(out); s.start(t + (o.after || 0), Math.max(0, q[0] + shift - .004), q[1] + .02); if (!o.after) last = { t, r, g }; }

// ---- which song: the one chosen in the settings (prefs 'song': day, easy, eve, play), or 'auto': by the hour of this phone. 6 to 18: day, easy, play in turn, the bright one first; else the evening one
let turn = 0; const DAY = ['day', 'easy', 'play'], choose = () => { const h = new Date().getHours(); return at && at.songs && at.songs[P.song] ? P.song : h >= 18 || h < 6 ? 'eve' : DAY[turn % 3]; };
// ---- music: warm, light pieces (src/ta_make/sound). They fade in and out, rest after some minutes, and are quiet under everything else
const LOUD = .16, SONG = {}, PLAY = 330e3, PAUSE = 100e3;
async function load(n) { const m = at && at.songs && at.songs[n]; if (!m) return null; for (const k in SONG) if (k !== n && !(now && now.n === k)) delete SONG[k]; return SONG[n] ||= fetch(file(m.file)).then(r => r.arrayBuffer()).then(b => C.decodeAudioData(b)).then(b => ({ b, a: m.loop[0], z: m.loop[1] })).catch(() => { delete SONG[n]; return null; }); }
function stop(sec) { if (!now) return; const q = now; now = null; clearTimeout(q.end); const t = C.currentTime; q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, sec / 3); q.s.stop(t + sec * 2); }
export async function tune(n) { n = n && choose(); want = n; if (!open || !P.music || !n || document.hidden) return; if (now && now.n === n) return; if (Date.now() < rest && !now) { clearTimeout(tune.t); tune.t = setTimeout(() => tune(want), rest - Date.now() + 50); return; } const m = await load(n); if (!m || want !== n || !P.music || (now && now.n === n)) return; const wait = now ? 2.8 : .05; stop(2.6);   // one piece ends, a breath, then the other: two keys never sound together
  const s = C.createBufferSource(), g = C.createGain(), t = C.currentTime + wait; s.buffer = m.b; s.loop = true; s.loopStart = m.a; s.loopEnd = m.z; g.gain.value = 0; g.gain.setTargetAtTime(LOUD, t + .05, 1.8); s.connect(g).connect(songs); s.start(t, m.a); now = { n, s, g }; now.end = setTimeout(() => { rest = Date.now() + PAUSE; turn++; stop(6); tune(want); }, PLAY); }

// ---- quieter while the two are on a call or a film runs: sound.low(true)
const low = v => { hush = v ? .35 : 1; level(); }, level = () => { if (C) songs.gain.setTargetAtTime(grand && grand.s ? 0 : hush, C.currentTime, .5); };
// ---- the piano in the house (ta_piano.js): the music steps back while it plays. at() = the second in the piece where the hands are; pianoAt = where the sound is, null when none is heard
let grand = null; const KEYS = {}, pianoAt = n => grand && grand.n === n && grand.s && C.state === 'running' ? C.currentTime - grand.t : null;
async function piano(n, vol = 1, at = () => 0) {
  if (grand && grand.n === n) { if (n && grand.g && Math.abs(vol - grand.vol) > .02) { grand.vol = vol; grand.g.gain.setTargetAtTime(.62 * vol, C.currentTime, .3); } return; }
  const q = grand; grand = null; if (q && q.s) { const t = C.currentTime; q.g.gain.setTargetAtTime(0, t, .18); try { q.s.stop(t + 1.2); } catch {} level(); } if (!n || !P.sound || !open || document.hidden || !C) return;
  const m = grand = { n, vol }, b = await (KEYS[n] ||= fetch(file(`ta_piano${n}.mp3`)).then(r => r.arrayBuffer()).then(b => C.decodeAudioData(b)).catch(() => { delete KEYS[n]; return null; })); if (grand !== m) return; if (!b) { setTimeout(() => { if (grand === m) grand = null; }, 9000); return; }
  const s = C.createBufferSource(), g = C.createGain(), t = C.currentTime + .04, from = Math.max(0, at() + .04); if (from > b.duration - 1) return; s.buffer = b; g.gain.value = 0; g.gain.setTargetAtTime(.62 * m.vol, t, from > .3 ? .25 : .01); s.connect(g).connect(out); s.start(t, from); Object.assign(m, { s, g, t: t - from }); level(); s.onended = () => { if (grand === m) { grand = null; level(); } };
}
// ---- every button by itself. data-snd="paper" on an element (or around it) chooses another sound, data-snd="" keeps it silent
const which = e => { const o = e.closest('[data-snd]'); if (o) return [o.dataset.snd]; if (e.matches('.tile, .dot, .trait, .good, .petal, .love')) return ['pick']; if (e.matches('.btn.main')) return ['tap', { pitch: .84 }]; if (e.matches('.tab, .cat, .chip')) return ['tap', { pitch: 1.16, vol: .8 }]; return ['tap']; };
let on = false; function start(root = document) { if (on) return; on = true; for (const k of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, wake, { passive: true, capture: true }); const quiet = () => { if (P.sound || P.music) make(); }; if (window.requestIdleCallback) requestIdleCallback(quiet, { timeout: 6000 }); else setTimeout(quiet, 1500);
  root.addEventListener('click', e => { const b = e.target.closest?.('button, [role=switch]'); if (!b || b.disabled) return; const [n, o] = which(b); if (n) { play(n, o); buzz('tap'); } }, { capture: true });
  document.addEventListener('visibilitychange', () => { if (!open) return; if (document.hidden) { if (now) { clearTimeout(now.end); try { now.s.stop(); } catch {} now = null; } C.suspend().catch(() => 0); } else { C.resume().catch(() => 0); setTimeout(() => tune(want), 1200); } }); }
export const sound = { start, play, buzz, tune, low, piano, pianoAt, prefs, get ready() { return !!set; }, get state() { return { ctx: C && C.state, song: now && now.n, want, shift }; } };
