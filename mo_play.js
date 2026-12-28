// mo_play.js  playing: fingers, keys, running, jumping, the camera behind the hero, aiming with help, paint balls, the other one's moves from the line, and Robo's brain
'use strict';
const MoPlay = (() => {
  const T = THREE, S = MoStage, V = T.Vector3, { clamp, lerp, fx } = S, $ = id => document.getElementById(id), TAU = Math.PI * 2, wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI, soft = (k, dt) => 1 - Math.exp(-k * dt), snd = (n, o) => { try { window.MoSound && MoSound.play(n, o); } catch (e) {} };
  const BALL = 32, RUN = 6.2, UP = 7.4, G = 19, GAP = .25;
  const P = { me: null, you: null, help: 2, on: false, mode: 'none', pvp: false, lock: null, prey: () => [], hit: null, hurt: null, zone: null, auto: false, cam: null };

  // ---- fingers. Left thumb: a stick where it lands. Right thumb: look around. Big buttons: shoot, jump, go, brake
  const I = { x: 0, y: 0, fire: false, jump: false, go: false, brake: false, dx: 0, dy: 0, look: 0 }, F = new Map(), K = {};
  const STICK = 56, freeze = () => { F.clear(); Object.assign(I, { x: 0, y: 0, fire: false, jump: false, go: false, brake: false }); window.MoUI && MoUI.stick && MoUI.stick(null); for (const b of ['fire', 'jump', 'go', 'brake']) $(b) && $(b).classList.remove('on'); };
  function fingers() {
    const role = (el, e) => el.id !== 'zone' ? el.id : e.clientX < S.w * (S.tall ? .5 : .44) && ![...F.values()].some(f => f.r === 'stick') ? 'stick' : 'look';
    const down = e => { if (!P.on) return; e.preventDefault(); const el = e.currentTarget, r = role(el, e); F.set(e.pointerId, { r, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }); try { el.setPointerCapture(e.pointerId); } catch (q) {} if (r === 'fire' || r === 'go' || r === 'brake') I[r] = true; if (r === 'jump') I.jump = true; if (el.id !== 'zone') el.classList.add('on'); if (r === 'stick') MoUI.stick(e.clientX, e.clientY, 0, 0); };
    const move = e => { const f = F.get(e.pointerId); if (!f) return; e.preventDefault(); const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; if (f.r === 'stick') { let x = f.x - f.x0, y = f.y - f.y0; const d = Math.hypot(x, y); if (d > STICK * 1.25) { f.x0 = f.x - x / d * STICK * 1.25; f.y0 = f.y - y / d * STICK * 1.25; x = f.x - f.x0; y = f.y - f.y0; } const q = Math.min(1, d / STICK), l = d || 1, k = q < .14 ? 0 : (q - .14) / .86; I.x = x / l * k; I.y = -y / l * k; MoUI.stick(f.x0, f.y0, x / l * q, y / l * q); } else if (f.r === 'look' || f.r === 'fire') { I.dx += dx; I.dy += dy; I.look = .25; } };
    const up = e => { const f = F.get(e.pointerId); if (!f) return; F.delete(e.pointerId); if (f.r === 'stick') { I.x = I.y = 0; MoUI.stick(null); } if (['fire', 'go', 'brake'].includes(f.r)) I[f.r] = false; if ($(f.r)) $(f.r).classList.remove('on'); };
    for (const id of ['zone', 'fire', 'jump', 'go', 'brake']) { const el = $(id); if (!el) continue; el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, up); el.addEventListener('contextmenu', e => e.preventDefault()); }
    for (const n of ['touchstart', 'touchmove', 'gesturestart', 'dblclick']) document.addEventListener(n, e => { if (P.on && (!e.target.closest || !e.target.closest('button:not(.pad), .sheet'))) e.preventDefault(); }, { passive: false });
    const key = (e, v) => { K[e.code] = v; if (v && e.code === 'Space') I.jump = true; }; addEventListener('keydown', e => { if (P.on && /Arrow|Space/.test(e.code)) e.preventDefault(); key(e, true); }); addEventListener('keyup', e => key(e, false)); addEventListener('blur', () => { for (const k in K) K[k] = false; freeze(); }); document.addEventListener('visibilitychange', freeze);
  }
  function hands(dt) { let x = I.x, y = I.y; if (K.KeyA || K.ArrowLeft) x = -1; if (K.KeyD || K.ArrowRight) x = 1; if (K.KeyW || K.ArrowUp) y = 1; if (K.KeyS || K.ArrowDown) y = -1; const sens = 3 / Math.min(S.w, S.h), r = { x, y, fire: I.fire || !!K.KeyF || !!K.Enter, jump: I.jump, go: I.go || !!K.KeyW || !!K.ArrowUp, brake: I.brake || !!K.KeyS || !!K.ArrowDown, yaw: -I.dx * sens + ((K.KeyQ ? 1 : 0) - (K.KeyE ? 1 : 0)) * dt * 2.4, pitch: -I.dy * sens * .72, looking: I.look > 0 }; I.dx = I.dy = 0; I.look = Math.max(0, I.look - dt); I.jump = false; return r; }

  // ---- somebody in the game
  async function actor(o) { const a = { p: new V(), v: new V(), yaw: 0, pitch: 0, vy: 0, air: false, speed: 0, stun: 0, safe: 0, out: false, cheer: false, hold: false, next: 0, sent: [], sid: 0, seen: 0, buf: [], off: 1e12, drive: null, ...o }; a.h = await MoPeople.hero(o.hero, o.color); a.h.onStep = () => { if (a === P.me) snd('step', { vol: .35 }); if (a.speed > 5) fx.dust(a.p, 1); }; S.scene.add(a.h.g); if (o.name && !o.mine) { a.tag = MoPeople.tag(o.name, o.color); S.scene.add(a.tag); } return a; }
  const gone = a => { if (!a) return; S.scene.remove(a.h.g); if (a.tag) S.scene.remove(a.tag); if (a.car) S.scene.remove(a.car.g); };
  const stand = (a, x, z, yaw) => { a.p.set(x, 0, z); a.v.set(0, 0, 0); a.vy = 0; a.air = false; a.yaw = yaw; a.pitch = 0; a.stun = 0; a.safe = 0; a.out = false; a.cheer = false; a.hold = false; a.buf.length = 0; a.at = null; };

  function walk(a, dt, x, y, jump) {
    const c = Math.cos(a.yaw), s = Math.sin(a.yaw), stop = a.stun > 0 || a.out || a.hold ? 0 : 1, l = Math.hypot(x, y), q = l > 1 ? 1 / l : 1; x *= q * stop; y *= q * stop; const k = soft(a.air ? 4 : 13, dt); a.v.x += ((s * y - c * x) * RUN - a.v.x) * k; a.v.z += ((c * y + s * x) * RUN - a.v.z) * k;
    if (jump && !a.air && stop) { a.vy = UP; a.air = true; a.h.pop(); if (a === P.me) snd('jump', { vol: .6 }); } a.vy -= G * dt; a.p.x += a.v.x * dt; a.p.z += a.v.z * dt; a.p.y += a.vy * dt; if (S.bound) { const [mx, mz] = S.mid, x = a.p.x - mx, z = a.p.z - mz, d = Math.hypot(x, z); if (d > S.bound) { a.p.x = mx + x * S.bound / d; a.p.z = mz + z * S.bound / d; a.p.hit = true; } } if (P.zone) P.zone(a);
    const f = S.push(a.p, .42, a.p.y); if (a.p.y <= f && a.vy <= 0) { if (a.air && a.vy < -5) { fx.dust(a.p, 5); a.h.st.sqv -= 6; if (a === P.me) snd('land', { vol: .5 }); } a.p.y = f; a.vy = 0; a.air = false; } else if (a.p.y > f + .05) a.air = true; a.speed = Math.hypot(a.v.x, a.v.z);
  }
  function show(a, dt) {
    const h = a.h, c = Math.cos(a.yaw), s = Math.sin(a.yaw), v = Math.max(.01, a.speed); a.stun = Math.max(0, a.stun - dt); a.safe = Math.max(0, a.safe - dt);
    if (a.car && a.drive) { a.car.g.position.copy(a.p); a.car.g.rotation.y = a.yaw + (a.spin || 0); a.car.update(dt, a.drive.v, a.drive.w, a.drive.acc || 0); const q = a.car.seat.getWorldPosition(new V()); h.g.position.copy(q); h.g.rotation.y = a.yaw + (a.spin || 0); h.update(dt, { speed: 0, steer: a.drive.w, gunless: true, cheer: a.cheer }); }
    else { h.g.position.copy(a.p); h.g.rotation.y = a.yaw; h.update(dt, { speed: a.speed, fwd: (a.v.x * s + a.v.z * c) / v, side: (a.v.x * c - a.v.z * s) / v, air: a.air, pitch: a.pitch, stun: a.stun > 0, out: a.out, cheer: a.cheer, gunless: P.mode === 'show' }); h.g.visible = !(a.safe > 0 && Math.sin(S.t * 30) > .55) && !a.hide; if (a.stun > 0) fx.stars({ x: a.p.x, y: a.p.y + 1.75, z: a.p.z }, S.t); }
    if (a.tag) { a.tag.position.set(a.p.x, a.p.y + (a.drive ? 2.3 : 2.05), a.p.z); a.tag.visible = P.mode !== 'show' && !a.out; }
  }

  // ---- paint balls
  const shots = [], free = Array.from({ length: S.NB }, (_, i) => i), N = new V(), Q = new V(), W = new V();
  function launch(a, o, d, judge) { if (!free.length) { const x = shots.shift(); S.ball(x.i); free.push(x.i); } shots.push({ a, p: o.clone(), d: d.clone(), l: 1.7, i: free.pop(), judge, c: a.color }); fx.spark(o, a.color, 4, 1.6); a.h.kick(); const far = P.me ? o.distanceTo(P.me.p) : 0; snd('shoot', { vol: a === P.me ? .5 : clamp(.42 - far * .012, .08, .4), rate: .94 + Math.random() * .12 }); }
  function shoot(a, to) { const o = a.h.muzzle.getWorldPosition(new V()), d = to.clone().sub(o); if (d.lengthSq() < 1) d.set(Math.sin(a.yaw), 0, Math.cos(a.yaw)); d.normalize(); const b = new V(a.p.x, a.p.y + .85, a.p.z), e = o.clone().sub(b), l = e.length(); if (S.ray(b, e.normalize(), l) < l) o.copy(b); launch(a, o, d, true); a.sent.push([++a.sid, ...[o.x, o.y, o.z].map(v => Math.round(v * 100) / 100), ...[d.x, d.y, d.z].map(v => Math.round(v * 1000) / 1000)]); if (a.sent.length > 5) a.sent.shift(); }
  const ball = (o, d, c, r) => { const x = o.x - c.x, y = o.y - c.y, z = o.z - c.z, b = x * d.x + y * d.y + z * d.z, q = b * b - (x * x + y * y + z * z - r * r); if (q < 0) return -1; const t = -b - Math.sqrt(q); return t > 0 ? t : x * x + y * y + z * z < r * r ? 0 : -1; };
  function fly(dt) {
    for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i], go = BALL * dt; let t = S.ray(s.p, s.d, go, N), hit = t <= go ? 'wall' : null, who = null; if (!hit) t = go; W.copy(N);
      if (s.judge) for (const q of P.prey(s.a)) { const k = ball(s.p, s.d, q.p, q.r); if (k >= 0 && k <= t) { t = k; hit = 'prey'; who = q; } }
      for (const a of [P.me, P.you]) if (a && a !== s.a && !a.out && !a.drive) for (const y of [.45, 1.05]) { const k = ball(s.p, s.d, Q.set(a.p.x, a.p.y + y, a.p.z), .52); if (k >= 0 && k <= t) { t = k; hit = 'body'; who = a; } }
      s.p.addScaledVector(s.d, t); s.l -= dt; if (hit) { const far = P.me ? s.p.distanceTo(P.me.p) : 0, vol = clamp(.4 - far * .013, .05, .4); fx.paint(s.p, s.c, hit === 'wall' ? 7 : 12, 3); if (hit === 'wall') { S.splat(s.p, W, s.c, .9); snd('splat', { vol }); } else if (hit === 'body') { who.h.hurt(); snd('splat', { vol: vol + .1 }); if ((who === P.me || who.local) && P.pvp && who.safe <= 0 && P.hurt) P.hurt(who, s); } else if (P.hit) P.hit(who, s, s.p); }
      if (hit || s.l <= 0) { S.ball(s.i); free.push(s.i); shots.splice(i, 1); } else S.ball(s.i, s.p, s.d, s.c); }
  }
  const clear = () => { while (shots.length) { const s = shots.pop(); S.ball(s.i); free.push(s.i); } };

  // ---- my own hero: look, aim with help, run, shoot
  const D = new V(), PV = new V(), C = { d: 4 }, dir = (yaw, pitch, to = D) => to.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  function find(a, from, wide) { let best = null, m = wide; dir(a.yaw, a.pitch); for (const q of P.prey(a)) { if (q.skip) continue; Q.copy(q.p).sub(from); const l = Q.length(); if (l > 46 || l < .5) continue; Q.divideScalar(l); const g = Math.acos(clamp(Q.dot(D), -1, 1)) * (q.w || 1); if (g < m && S.ray(from, Q, l - q.r) > l - q.r) { m = g; best = q; } } return best; }
  function mine(dt) {
    const a = P.me, h = P.auto ? null : hands(dt); if (h) { if (!a.hold || P.free) { a.yaw = wrap(a.yaw + h.yaw); a.pitch = clamp(a.pitch + h.pitch, -.75, .8); } }
    const from = S.cam.position.clone(), help = P.help, can = !a.out && a.stun <= 0 && !a.hold, inp = h || think(a, P.you, dt, 2); P.lock = can ? find(a, from, help === 2 ? .2 : help ? .075 : .02) : null;
    if (h && can && help) { const t = P.lock || (help === 2 && inp.fire ? find(a, from, .75) : null); if (t && (inp.fire || (help === 2 && inp.looking === false && P.lock))) { Q.copy(t.p).sub(from); const y = wrap(Math.atan2(Q.x, Q.z) - a.yaw), p = Math.atan2(Q.y, Math.hypot(Q.x, Q.z)) - a.pitch, k = soft(help === 2 ? (inp.fire ? 7 : 1.4) : 2.4, dt) * (inp.looking ? .45 : 1), lim = 3.4 * dt; a.yaw = wrap(a.yaw + clamp(y * k, -lim, lim)); a.pitch = clamp(a.pitch + clamp(p * k, -lim, lim), -.75, .8); } }
    walk(a, dt, inp.x, inp.y, inp.jump); a.next -= dt; if (inp.fire && can && a.next <= 0) { a.next = GAP; shoot(a, P.auto && inp.at ? inp.at : target(a, from)); }
  }
  function target(a, from) { const t = P.lock; if (t) { const o = t.p.clone(); if (t.v) o.addScaledVector(t.v, o.distanceTo(a.p) / BALL); return o; } dir(a.yaw, a.pitch); const k = Math.min(60, S.ray(from.clone().addScaledVector(D, C.d * .9), D, 60) + C.d * .9); return from.clone().addScaledVector(D, k); }
  function camera(dt) {
    const a = P.me, c = S.cam; if (P.cam) { P.cam(dt, c); return; } if (!a) return; dir(a.yaw, a.pitch); const side = S.tall ? .3 : .62, want = S.tall ? 4.5 : 3.9, rx = -Math.cos(a.yaw), rz = Math.sin(a.yaw); PV.set(a.p.x, 0, a.p.z); C.y = lerp(C.y ?? a.p.y, a.p.y, soft(16, dt)); PV.y = C.y + 1.4; Q.set(rx, 0, rz); const w = Math.min(side, S.ray(PV, Q, side + .3) - .3); PV.addScaledVector(Q, Math.max(0, w)); Q.copy(D).negate(); const k = Math.max(.6, Math.min(want, S.ray(PV, Q, want + .3) - .3)); C.d = k < C.d ? lerp(C.d, k, soft(30, dt)) : lerp(C.d, k, soft(5, dt)); c.position.copy(PV).addScaledVector(D, -C.d); c.position.y = Math.max(.25, c.position.y + .18); c.up.set(0, 1, 0); c.lookAt(Q.copy(c.position).add(D)); a.hide = C.d < 1.15;
  }

  // ---- the other one: what came over the line, shown a moment later but smooth
  function feed(a, m) { const now = performance.now(), off = now - m.c; a.off = Math.min(a.off + 1.5, off); a.buf.push(m); if (a.buf.length > 14) a.buf.shift(); for (const s of m.s || []) if (s[0] > a.seen) { a.seen = s[0]; launch(a, new V(s[1], s[2], s[3]), new V(s[4], s[5], s[6]).normalize(), false); } }
  function follow(a, dt, lag) {
    const B = a.buf; if (!B.length) return; const t = performance.now() - a.off - lag; let i = B.length - 1; while (i > 0 && B[i].c > t) i--; const A = B[i], Z = B[Math.min(B.length - 1, i + 1)], k = Z.c > A.c ? clamp((t - A.c) / (Z.c - A.c), 0, 1.3) : 0, ox = a.p.x, oz = a.p.z; Q.set(lerp(A.p[0], Z.p[0], k), lerp(A.p[1], Z.p[1], Math.min(1, k)), lerp(A.p[2], Z.p[2], k));
    if (Q.distanceTo(a.p) > 4) a.p.copy(Q); else a.p.lerp(Q, soft(24, dt)); a.yaw = wrap(a.yaw + wrap(A.a + wrap(Z.a - A.a) * Math.min(1, k) - a.yaw) * soft(24, dt)); a.pitch = lerp(a.pitch, Z.b || 0, soft(16, dt)); const vx = (a.p.x - ox) / Math.max(dt, .001), vz = (a.p.z - oz) / Math.max(dt, .001); a.v.x = lerp(a.v.x, vx, soft(14, dt)); a.v.z = lerp(a.v.z, vz, soft(14, dt)); a.speed = Math.hypot(a.v.x, a.v.z); if (a.speed < .3) a.speed = 0;
    const f = Z.f | 0; a.air = !!(f & 1); if (f & 2) a.stun = Math.max(a.stun, .15); a.out = !!(f & 4); a.cheer = !!(f & 8); if (a.drive) { a.drive.v = lerp(a.drive.v, Z.v || 0, soft(10, dt)); a.drive.w = lerp(a.drive.w, Z.w || 0, soft(10, dt)); a.spin = Z.q || 0; }
  }
  const pack = a => { const q = v => Math.round(v * 100) / 100, m = { c: Math.round(performance.now()), p: [q(a.p.x), q(a.p.y), q(a.p.z)], a: Math.round(a.yaw * 1000) / 1000, b: q(a.pitch), f: (a.air ? 1 : 0) | (a.stun > 0 ? 2 : 0) | (a.out ? 4 : 0) | (a.cheer ? 8 : 0), s: a.sent }; if (a.drive) { m.v = q(a.drive.v); m.w = q(a.drive.w); if (a.spin) m.q = q(a.spin); } return m; };

  // ---- Robo. skill 0 (very easy) .. 2 (good). It walks, hides, aims a bit off, shoots in bursts. In my tests it also plays for me
  function think(a, foe, dt, skill) {
    const b = a.bot = a.bot || { t: 0, x: 0, y: 0, burst: 0, rest: 1, err: new V(), et: 0, see: 0, st: 0, seen: false }, out = { x: 0, y: 0, jump: false, fire: false, at: null }; if (a.out || a.hold) return out; const eye = Q.set(a.p.x, a.p.y + 1, a.p.z).clone(); let T0 = null, m = 1e9;
    for (const q of P.prey(a)) { if (q.skip) continue; const d = q.p.distanceTo(q.near || a.p) * (q === b.last ? .7 : 1); if (d < m) { m = d; T0 = q; } } b.last = T0; if ((b.t -= dt) <= 0) { b.t = .7 + Math.random() * 1.5; const l = P.pvp ? 1 : .55; b.x = (Math.random() * 2 - 1) * l; b.y = P.pvp ? (m > 15 ? .8 : m < 7 ? -.7 : Math.random() - .5) : (Math.random() - .5) * .6; if (Math.random() < .16) out.jump = true; if (P.where) { const w = P.where(a); if (w) { b.go = w; } else b.go = null; } }
    if (b.go) { const dx = b.go.x - a.p.x, dz = b.go.z - a.p.z, d = Math.hypot(dx, dz); if (d > 1.2) { const c = Math.cos(a.yaw), s = Math.sin(a.yaw); out.y = (dx * s + dz * c) / d; out.x = (-dx * c + dz * s) / d; } else b.go = null; } if (!b.go) { out.x = b.x; out.y = b.y; } if (a.p.hit) { a.p.hit = false; if (Math.random() < .1) out.jump = true; if (Math.random() < .05) b.t = 0; }
    if (!T0) return out; if ((b.et -= dt) <= 0) { b.et = .5 + Math.random() * .6; const e = [1.5, .8, .3][skill] ?? .3; b.err.set((Math.random() - .5) * 2 * e, (Math.random() - .5) * e, (Math.random() - .5) * 2 * e); b.dir = T0.p.clone().sub(eye); const l = b.dir.length(); b.seen = S.ray(eye, b.dir.normalize(), l - T0.r) > l - T0.r; }
    const at = T0.p.clone().add(P.pvp || skill < 2 ? b.err : Q.set(0, 0, 0)); if (T0.v) at.addScaledVector(T0.v, m / BALL * .8); const d = at.clone().sub(eye), y = wrap(Math.atan2(d.x, d.z) - a.yaw), p = Math.atan2(d.y, Math.hypot(d.x, d.z)) - a.pitch, lim = [2.6, 3.8, 6][skill] * dt; a.yaw = wrap(a.yaw + clamp(y, -lim, lim)); a.pitch += clamp(p, -lim, lim);
    if (!b.seen && !b.go && P.pvp) out.y = .9; if (b.burst > 0) b.burst -= dt; else if ((b.rest -= dt) <= 0) { b.burst = .3 + Math.random() * .6; b.rest = [1.8, 1.1, .45][skill] * (.7 + Math.random() * .6); } out.fire = b.seen && b.burst > 0 && Math.abs(y) < .12; out.at = at; return out;
  }
  function robo(a, dt) { const i = think(a, P.me, dt, a.skill); walk(a, dt, i.x, i.y, i.jump); a.next -= dt; if (i.fire && a.next <= 0 && a.stun <= 0) { a.next = GAP * 1.25; shoot(a, i.at); } }

  function step(dt, lag) {
    const { me, you } = P; if (P.mode === 'aim') { if (me) mine(dt); if (you) { if (you.local) robo(you, dt); else follow(you, dt, lag); } fly(dt); }
    else if (P.mode === 'drive') { if (you && !you.local) follow(you, dt, lag); fly(dt); } for (const a of [me, you]) if (a) show(a, dt);
  }
  Object.assign(P, { fingers, hands, actor, gone, stand, walk, step, camera, feed, pack, think, clear, freeze, shoot, dir, wrap, soft, snd, shots, I, C });
  return P;
})();
