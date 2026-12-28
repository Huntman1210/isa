// table3d.js  the cards as real cards: light, gold edges, shadows, weight. The page keeps its own flat cards underneath as touch areas (and as the fallback); this file only draws and moves.
function TABLE3D(host, say = {}) {
  const cv = document.createElement('canvas'); cv.id = 'gl'; cv.setAttribute('aria-hidden', 'true'); let gl = null;
  try { gl = cv.getContext('webgl2', { alpha: true, antialias: false, depth: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); } catch (e) {} if (!gl) return null;
  const X = 0, Y = 1, Z = 2, A = 3, F = 4, TX = 5, TY = 6, S = 7, D = 8, G = 9, B = 10, N = 11, EYE = 1250, PI = Math.PI, clamp = (v, m) => Math.max(-m, Math.min(m, v)), ease = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3;
  const MODES = { c: { src: 'art/cards/faces_c.webp?1', from: 0, to: 108, cols: 8, rows: 7, cut: .042, rim: [1, .56, .17], base: .20, edge: .021 }, n: { src: 'art/cards/faces_n.webp?1', from: 200, to: 368, cols: 10, rows: 7, cut: .010, rim: [.62, .50, .40], base: .07, edge: .016 }, p: { src: 'art/cards/faces_p.webp?1', full: 1, from: 400, to: 512, cols: 4, rows: 3, cut: .010, rim: [1, .70, .36], base: .09, edge: .018 } };
  const RGB = { r: [1, .16, .14], y: [1, .66, .10], g: [.10, .92, .42], b: [.16, .50, 1], w: [1, .86, .62] }, WARM = [1, .70, .30];
  const cards = new Map(), fx = [], calm = matchMedia('(prefers-reduced-motion: reduce)'); let W = 1, H = 1, w = 100, now = 0, on = false, last = 0, ready = null, mode = null, quake = 0, dpr = 1, slow = 0, fast = 0, frames = 0, deck = null, riffle = -9, lamp = [0, 0], manual = false;

  // ---- the shaders: one mesh per card (first its shadow, then the card itself, slightly bowed), light from one big soft lamp at the top left
  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1; layout(location=3) in vec4 i2; layout(location=4) in vec4 i3; uniform vec4 view; uniform vec2 off; uniform float count; out vec2 q; out vec3 n; out vec3 P; flat out vec4 a2; flat out vec4 a3; flat out vec4 a4;
  void main() { float w = i0.w, ca = cos(i1.x), sa = sin(i1.x), cf = cos(i1.y), sf = sin(i1.y); a2 = i2; a3 = i3; a4 = vec4(p.z, w, ca, sa); vec3 o;
    if (p.z < .5) { float h = i3.x; vec2 half_ = vec2(w * .5 * max(.05, abs(cf)), w * .75), l = p.xy * 2. * (half_ + w * .16 + h * .95 + 8.); q = l; n = vec3(half_, h); o = i0.xyz + vec3(l.x * ca - l.y * sa, l.x * sa + l.y * ca, -h) + vec3(.34 * h, .66 * h + 1., 0.); }
    else { vec2 e = p.xy * RIM, l = e * vec2(w, w * 1.5); q = e + .5; float k = i2.w; vec3 v = vec3(l, (.05 * (.083 - e.x * e.x) + k * (.083 - e.y * e.y) * 1.5) * w), m = normalize(vec3(.1 * e.x, 2. * k * e.y, 1.));
      v = vec3(v.x * cf + v.z * sf, v.y, v.z * cf - v.x * sf); m = vec3(m.x * cf + m.z * sf, m.y, m.z * cf - m.x * sf); float c = cos(i1.z), s = sin(i1.z); v = vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c); m = vec3(m.x, m.y * c - m.z * s, m.y * s + m.z * c); c = cos(i1.w); s = sin(i1.w); v = vec3(v.x * c + v.z * s, v.y, v.z * c - v.x * s); m = vec3(m.x * c + m.z * s, m.y, m.z * c - m.x * s);
      n = vec3(m.x * ca - m.y * sa, m.x * sa + m.y * ca, m.z); o = i0.xyz + vec3(v.x * ca - v.y * sa, v.x * sa + v.y * ca, v.z); }
    P = o; float d = (view.z - o.z) / view.z; vec2 s = view.xy * .5 + (o.xy + off - view.xy * .5) / d; gl_Position = vec4((s.x / view.x * 2. - 1.) * d, (1. - s.y / view.y * 2.) * d, (1. - 2. * (float(gl_InstanceID) + (RIM < 1. ? 1. : 1.5)) / count) * d, d); if (RIM < 1. && p.z < .5) gl_Position = vec4(2., 2., 2., 1.); }`;
  const FS = `#version 300 es
  precision highp float; in vec2 q; in vec3 n; in vec3 P; flat in vec4 a2; flat in vec4 a3; flat in vec4 a4; out vec4 O; uniform sampler2D tex; uniform vec4 grid; uniform vec4 view; uniform vec2 lamp; uniform vec4 rim; uniform vec2 cut; uniform vec3 warm;
  float box(vec2 p, vec2 b, float r) { vec2 d = abs(p) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
  float room(vec2 r, float k) { r += lamp; vec2 a = vec2(r.x * .86 + r.y * .5, r.y * .86 - r.x * .5); float big = exp(-pow(abs((a.y + .21) / .085), 3.)) * (1. - smoothstep(.10, .5, abs(a.x + .02))), low = exp(-pow(abs((a.y - .36) / .05), 2.)) * .55, side = exp(-pow(abs((a.x - .40) / .06), 2.)) * .5; return big + (low + side) * k; }
  vec3 lin(vec3 c) { return c * c * (c * .3 + .7); }
  void main() { float w = a4.y;
    if (a4.x < .5) { float h = n.z, d = box(q, n.xy, w * .085), b = 3.5 + h * .72, s = (1. - smoothstep(-b, b, d)) * mix(.60, .30, min(1., h / 120.)), t = (1. - smoothstep(-1.5, 4.5, d)) * .42 * exp(-h * .10), k = (1. - (1. - s) * (1. - t)) * a3.w, g = a3.y * exp(-max(d, 0.) / (w * .045)) * exp(-max(0., h - 4.) * .22); O = vec4(warm * g * .62, clamp(k * (1. - g * .7), 0., 1.) + g * .18); return; }
    vec2 u = (q - .5) * vec2(1., 1.5); float sd = box(u, vec2(.5, .75), .085), aa = max(fwidth(sd), 1e-4), al = 1. - smoothstep(-aa, aa * .3, sd);
    vec3 V = normalize(vec3(view.xy * .5, view.z) - P), M = normalize(n); bool back = dot(M, V) < 0.; if (back) M = -M;
    vec2 e = back ? vec2(1. - q.x, q.y) : q, z = (vec2(1.) - 2. * cut.x * vec2(1., .6667)) / (vec2(1.) - 2. * rim.w * vec2(1., .6667)); e = clamp((e - .5) * z + .5, .003, .997); vec2 dv = abs(u) - vec2(.5, .75) + .085, g2 = (min(dv.x, dv.y) > 0. ? normalize(dv) : dv.x > dv.y ? vec2(1., 0.) : vec2(0., 1.)) * sign(u); float cn = max(0., box(u, vec2(.5 - rim.w, .75 - rim.w), .115) + .010); e = clamp(e - (back ? vec2(-g2.x, g2.y) : g2) * vec2(1., .6667) * cn * 1.25 * cut.y, .003, .997); float id = back ? grid.z : a2.x; vec2 cell = vec2(mod(id, grid.x), floor(id / grid.x + .001));
    vec3 t = texture(tex, (cell + e) / grid.xy, -.6).rgb, t2 = texture(tex, (cell + e - vec2(.011, .0075)) / grid.xy, -.6).rgb; float wh = smoothstep(.62, .92, min(t.r, min(t.g, t.b))), wh2 = smoothstep(.62, .92, min(t2.r, min(t2.g, t2.b))), lum = dot(t, vec3(.3, .59, .11)); vec3 c = lin(t);
    vec3 R = reflect(-V, M); float gloss = room(R.xy, back ? 1. : 0.), nl = dot(M, normalize(vec3(-.42, -.62, 1.))), dif = .52 + .66 * max(nl, 0.), face = max(dot(M, V), 0.), fr = .022 + .30 * pow(1. - face, 4.), gleam = .5 + .5 * sin(q.x * 4.2 + q.y * 3.1 + R.x * 26. + R.y * 22.);
    c *= dif * (1.06 - .16 * (q.y * .7 + q.x * .3)); c *= 1. + (wh - wh2) * .22; vec3 gold = rim.rgb;
    if (back) { float hi = max(t.r, max(t.g, t.b)), m = smoothstep(.17, .42, lum) * mix(1. - smoothstep(.70, .84, (hi - min(t.r, min(t.g, t.b))) / max(hi, .01)), 1., cut.y); c = mix(c * 1.12, gold * (.34 + 1.5 * gloss + .62 * gleam) * (.62 + lum), m); }
    if (!back && a2.y > .5) { float f = smoothstep(.16, .5, max(t.r, max(t.g, t.b))) * (1. - wh * .6); vec3 hue = .5 + .5 * cos(6.283 * (vec3(0., .33, .67) + R.x * 2.6 + R.y * 3.4 + q.x * .35 + q.y * .5)); c += f * (hue * .16 + gloss * .30) * (.35 + c); }
    c += (gloss * (fr * 2.1) + fr * .10) * (1. - .75 * a2.z);
    float r = smoothstep(-rim.w - aa * .6, -rim.w + aa * .6, sd); g2 = vec2(g2.x * a4.z - g2.y * a4.w, g2.x * a4.w + g2.y * a4.z); float bevel = .5 - .5 * dot(g2, vec2(.56, .83)); vec3 E = normalize(M + vec3(g2 * .10, 0.)), R2 = reflect(-V, E);
    c = mix(c, gold * ((grid.w + bevel * .62) * (.72 + .55 * gleam) + room(R2.xy, 1.) * 1.3 + a3.y * .55) + bevel * bevel * .10, r); c = mix(c, gold * (.28 + .5 * bevel), smoothstep(.22, .05, face)); c *= 1. - .55 * smoothstep(rim.w * 2.1, 0., -sd - rim.w) * (1. - r) * .6;
    float sw = a3.z > 0. ? exp(-pow(((q.x * .55 + q.y * .85) - mix(-.35, 1.75, a3.z)) * 6.5, 2.)) : 0.; c += sw * (.30 + c * .55); c = mix(c, c * .20 + vec3(.004, .006, .012), a2.z);
    c = c / (1. + max(vec3(0.), c - 1.) * .6); O = vec4(pow(max(c, 0.), vec3(.4762)), 1.) * al; }`;
  const VF = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1; uniform vec4 view; uniform vec2 off; out vec2 q; flat out vec4 a0; flat out vec4 a1; void main() { q = p.xy * 2.; a0 = i0; a1 = i1; vec2 s = i0.xy + off + p.xy * 2. * i0.z; gl_Position = vec4(s.x / view.x * 2. - 1., 1. - s.y / view.y * 2., 0., p.z < .5 ? 1. : 0.); }`;
  const FF = `#version 300 es
  precision highp float; in vec2 q; flat in vec4 a0; flat in vec4 a1; out vec4 O; void main() { float d = length(q), k = a0.w; float r = k < 0. ? pow(max(0., 1. - d), 2.2) : exp(-pow((d - .80) / max(.02, k), 2.)) + .35 * exp(-pow((d - .62) / .16, 2.)) * step(d, .82); O = vec4(a1.rgb * r * a1.a * (1. - smoothstep(.9, 1., d)), 0.); }`;
  let PC, PD, PF, U, UD, UF, vao, vaf, ibo, fbo, tex; const MAX = 140, data = new Float32Array(MAX * 16), fdat = new Float32Array(24 * 8);
  function make() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; }, pr = (v, f) => { const o = gl.createProgram(); gl.attachShader(o, sh(gl.VERTEX_SHADER, v)); gl.attachShader(o, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(o); if (!gl.getProgramParameter(o, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(o)); return o; }, un = (o, L) => Object.fromEntries(L.map(n => [n, gl.getUniformLocation(o, n)]));
    const vs = r => VS.replace('#version 300 es', '#version 300 es\n#define RIM ' + r); PC = pr(vs('1.03'), FS); PD = pr(vs('.95'), '#version 300 es\nprecision mediump float; out vec4 O; void main() { O = vec4(0.); }'); UD = un(PD, ['view', 'off', 'count']); PF = pr(VF, FF); U = un(PC, ['view', 'off', 'count', 'tex', 'grid', 'lamp', 'rim', 'cut', 'warm']); UF = un(PF, ['view', 'off']);
    const v = [-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], ix = [0, 1, 2, 0, 2, 3], nx = 6, ny = 10; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(i / nx - .5, j / ny - .5, 1); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = 4 + j * (nx + 1) + i; ix.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
    const vb = gl.createBuffer(), eb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); ibo = gl.createBuffer(); fbo = gl.createBuffer();
    const setup = (buf, size, n) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, size, gl.DYNAMIC_DRAW); for (let i = 0; i < n; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, n * 16, i * 16); gl.vertexAttribDivisor(1 + i, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); return a; };
    vao = setup(ibo, data.byteLength, 4); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); make.n = ix.length; vaf = setup(fbo, fdat.byteLength, 2); gl.bindVertexArray(null); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  try { make(); } catch (e) { console.warn('3D cards: ' + e.message); return null; }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = null; host.classList.remove('gl'); }); cv.addEventListener('webglcontextrestored', () => { try { make(); const m = mode; mode = null; load(m); } catch (e) {} });

  // ---- the faces of a mode: one big picture
  const cellOf = {}; for (const m in MODES) { const M = MODES[m], seen = new Map(); for (let k = M.from; k < M.to; k++) { const c = CARDS[k]; if (!c) continue; const s = c.c + c.v + (c.c + c.v === 'awild' ? k % 4 : ''); if (!seen.has(s)) seen.set(s, seen.size); cellOf[k] = seen.get(s); } M.back = seen.size; }
  async function load(m) {
    if (mode === m) return; mode = m; const i = new Image(); i.src = MODES[m].src; try { await i.decode(); } catch (e) { if (mode === m) mode = null; return; } if (mode !== m || gl.isContextLost()) return;
    if (tex) gl.deleteTexture(tex); tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    ready = m; draw(); host.classList.add('gl'); wake();
  }

  // ---- movement: every card hangs on springs; far from its place it rises, close to it it lands
  function spring(o, i, t, k, c, dt) { o.v[i] += ((t - o.p[i]) * k - o.v[i] * c) * dt; o.p[i] += o.v[i] * dt; }
  function step(o, dt) {
    const p = o.p, v = o.v, t = o.t; if (now < o.at) return true;
    if (o.free) { v[Y] += 2100 * dt; for (const i of [X, Y, Z, A, F, TX]) p[i] += v[i] * dt; if (p[Y] > H + 400) { cards.delete(o.key); return true; } return true; }
    let gx = t[X], gy = t[Y], k = 165, c = 23; if (o.via) { gx = o.via[0]; gy = o.via[1]; if (Math.hypot(gx - p[X], gy - p[Y]) < 24) { o.via = null; o.flat = true; gx = t[X]; gy = t[Y]; } } if (o.held) { gx = o.held[0]; gy = o.held[1]; k = 760; c = 44; } else if (o.zone === 'hand' && !o.via) { k = 230; c = 27; }
    const far = Math.hypot(gx - p[X], gy - p[Y]), up = o.held ? 74 : (o.flat || !o.fly ? 0 : Math.min(o.max, Math.max(0, far - 6) * .55)) + (o.press ? 26 : 0); if (far < 2 && !o.via && !o.air) o.flat = o.fly = false;
    spring(o, X, gx, k, c, dt); spring(o, Y, gy - (o.press && !o.held ? w * .16 : 0), k, c, dt); spring(o, Z, t[Z] + up, o.air && far < w * .5 ? 420 : 210, o.air && far < w * .5 ? 25 : 25, dt); spring(o, A, o.held ? clamp(v[X] * .0005, .35) : t[A], 120, 17, dt); spring(o, F, t[F], 105, 18, dt);
    spring(o, TX, t[TX] - clamp(v[Y] * .00042, .55), 170, 19, dt); spring(o, TY, clamp(v[X] * .00042, .55), 170, 19, dt); spring(o, S, t[S] * (o.held ? 1.14 : o.press ? 1.05 : 1), 190, 24, dt); spring(o, B, t[B] + clamp(Math.hypot(v[X], v[Y]) * .00011, .22), 150, 15, dt); spring(o, D, t[D], 90, 19, dt); spring(o, G, t[G], 90, 19, dt); if (o.sw > 0) { o.sw += dt / .62; if (o.sw > 1) o.sw = 0; }
    if (o.air && far < 7 && p[Z] < t[Z] + 5) { o.air = false; land(o); }
    let e = o.sw ? 9 : 0; for (const i of [X, Y, Z]) e += Math.abs(v[i]) * .02 + Math.abs(t[i] - p[i]); for (const i of [A, F, TX, TY, S, D, G, B]) e += Math.abs(v[i]) + Math.abs(o.held ? 1 : t[i] - p[i]) * 9; return e > .12;
  }
  function land(o) {   // it hits the pile: the others give way, a ring in its color runs over the table
    const h = o.heavy || 0; o.v[Z] = -30; for (const q of cards.values()) if (q !== o && q.zone === 'pile') { const dx = q.p[X] - o.p[X], dy = q.p[Y] - o.p[Y], l = Math.hypot(dx, dy) || 1; q.v[X] += dx / l * (50 + 190 * h); q.v[Y] += dy / l * (50 + 190 * h); q.v[A] += (Math.random() - .5) * (1.1 + 5 * h); q.v[Z] += 60 * h; }
    if (!calm.matches) { quake = Math.max(quake, h * 9); ring(o.p[X], o.p[Y], o.col || 'w', .55 + h * .6, w * (1.75 + h * 2.1)); if (h) for (const q of cards.values()) if (q.zone === 'hand' || q.zone === 'opp') { const l = Math.abs(q.p[Y] - o.p[Y]) / H; q.v[Z] += (240 + Math.random() * 160) * h * (1.1 - l); q.v[A] += (Math.random() - .5) * 2.4 * h; } }
    say.hit && say.hit(o);
  }
  function ring(x, y, c, a, r, t = .55) { fx.push({ x, y, c: RGB[c] || RGB.w, a, r, t0: now, t, k: .13 }); fx.push({ x, y, c: RGB[c] || RGB.w, a: a * .8, r: r * .8, t0: now, t: t * .55, k: -1 }); wake(); }
  function advance(dt) { let busy = false; const n = Math.max(1, Math.ceil(dt / .0042)), d = dt / n; for (let i = 0; i < n; i++) { now += d; busy = false; for (const o of cards.values()) if (step(o, d)) busy = true; } if (calm.matches) for (const o of cards.values()) if (!o.held) { for (let i = 0; i < N; i++) { o.p[i] = o.t[i]; o.v[i] = 0; } o.via = null; }
    quake *= Math.exp(-dt * 11); if (quake > .05) busy = true; else quake = 0; for (let i = fx.length; i--;) if (now - fx[i].t0 > fx[i].t) fx.splice(i, 1); if (fx.length || now - riffle < 1) busy = true; return busy; }

  // ---- drawing: from the back to the front, each card after its own shadow
  function draw() {
    if (!ready || !W) return; const M = MODES[ready]; if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); const ox = quake * Math.sin(now * 71), oy = quake * Math.cos(now * 57);
    if (fx.length) { let n = 0; for (const f of fx.slice(-24)) { const t = (now - f.t0) / f.t, e = ease(t); fdat.set([f.x, f.y, f.r * (f.k < 0 ? .6 + .4 * e : .22 + .78 * e), f.k < 0 ? -1 : f.k * (1.25 - e), f.c[0], f.c[1], f.c[2], f.a * (1 - t) ** 1.5], n++ * 8); } gl.useProgram(PF); gl.uniform4f(UF.view, W, H, EYE, now); gl.uniform2f(UF.off, ox, oy); gl.bindVertexArray(vaf); gl.bindBuffer(gl.ARRAY_BUFFER, fbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fdat, 0, n * 8); gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0, n); }
    let n = 0; const add = (x, y, z, s, a, f, tx, ty, cell, foil, dim, bow, h, glow, sw, sh) => { if (n < MAX) data.set([x, y, z, s, a, f, tx, ty, cell, foil, dim, bow, h, glow, sw, sh], n++ * 16); };
    const L = [...cards.values()].filter(o => now >= o.at || !o.hide).sort((a, b) => rank_(a) - rank_(b)), under = L.filter(o => rank_(o) < 15), over = L.filter(o => rank_(o) >= 15); const one = o => { const p = o.p, h = Math.max(3.2, p[Z] - o.t[Z] + 3.6); add(p[X], p[Y], p[Z], p[S] * w, p[A], p[F], p[TX], p[TY], o.cell, o.foil, p[D], p[B], h, p[G], o.sw, 1); };
    under.forEach(one);
    if (deck) { const m = deck.n <= 0 ? 0 : Math.max(1, Math.min(14, Math.ceil(deck.n / 8))), q = now - riffle; const mid = q < .95 ? ease(q / .16) * (1 - ease((q - .70) / .22)) : 0; for (let i = 0; i < m; i++) { let x = deck.x - i * .55, y = deck.y - i * .75, z = i * 1.6, a = ((i * 37) % 7 - 3) * .0035, h = i ? 1.2 : 4 + m * .5; if (q < .95) { const sd = i % 2 ? 1 : -1, back = ease((q - .22 - .34 * i / m) / .14), o = ease(q / .20) * (1 - back); x += (W / 2 - deck.x) * mid + sd * w * deck.s * .56 * o; a += sd * .13 * o; z += 26 * o + Math.sin(PI * back) * 16; h += 14 * o + (i < 2 ? 3 : 0); } add(x, y, z, deck.s * w, a, PI, 0, 0, 0, 0, 0, .012, h, 0, 0, i && q >= .95 ? .5 : 1); } }
    over.forEach(one); if (!n) return;
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, ibo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * 16); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.useProgram(PD); gl.uniform4f(UD.view, W, H, EYE, now); gl.uniform2f(UD.off, ox, oy); gl.uniform1f(UD.count, MAX + 2); gl.colorMask(false, false, false, false); gl.drawElementsInstanced(gl.TRIANGLES, make.n, gl.UNSIGNED_SHORT, 0, n); gl.colorMask(true, true, true, true); gl.depthMask(false);
    gl.useProgram(PC); gl.uniform1f(U.count, MAX + 2); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U.tex, 0); gl.uniform4f(U.view, W, H, EYE, now); gl.uniform2f(U.off, ox, oy); gl.uniform4f(U.grid, M.cols, M.rows, M.back, M.base); gl.uniform2f(U.lamp, lamp[0], lamp[1]); gl.uniform4f(U.rim, M.rim[0], M.rim[1], M.rim[2], M.edge); gl.uniform2f(U.cut, M.cut, M.full ? 0 : 1); gl.uniform3f(U.warm, WARM[0], WARM[1], WARM[2]);
    gl.drawElementsInstanced(gl.TRIANGLES, make.n, gl.UNSIGNED_SHORT, 0, n);
  }
  const rank_ = o => (o.free ? 3e4 : o.held ? 2e4 : (o.via || o.air || (o.fly && !o.flat)) ? 1e4 : 0) + (o.zone === 'opp' ? o.zi * .1 : o.zi);
  function frame(t) {
    if (!on) return; const ms = t - last; last = t; const busy = advance(Math.min(.045, Math.max(.001, ms / 1000))); draw();
    if (ms > 24 && ms < 200) slow++; if (++frames >= 40) { if (slow > 16 && dpr > 1.3) { dpr = Math.max(1.25, dpr * .8); } frames = slow = 0; }   // a phone that cannot keep up gets a slightly coarser picture instead of a slow one
    if (busy) requestAnimationFrame(frame); else { on = false; frames = slow = 0; }
  }
  const wake = () => { if (on || manual || !ready || document.hidden) return; on = true; last = performance.now(); requestAnimationFrame(frame); }; document.addEventListener('visibilitychange', () => { on = false; wake(); });

  host.append(cv);
  return {
    cv, load, wake, cards, draw, get ready() { return ready; }, get now() { return now; }, get dpr() { return dpr; }, set manual(v) { manual = v; on = false; }, tick(ms) { const b = advance(ms / 1000); draw(); return b; }, lamp(x, y) { if (Math.abs(x - lamp[0]) + Math.abs(y - lamp[1]) < .004) return; lamp = [x, y]; if (!on) draw(); },
    size(W_, H_, w_) { if (W_ === W && H_ === H && w_ === w) return; W = W_; H = H_; w = w_; dpr = Math.min(devicePixelRatio || 1, /Android/.test(navigator.userAgent) ? 2.25 : 3); draw(); wake(); },
    put(k, x, y, s, r, zi, up, zone, late) {   // where a card belongs now
      let o = cards.get(k); const a = r * PI / 180, z = zone === 'pile' ? (zi - 19) * 1.4 : zone === 'hand' ? 3 + (zi % 30) * .3 : zone === 'show' ? 40 + (zi % 100) * .5 : 4, tx = zone === 'hand' ? -.10 : zone === 'opp' ? .16 : 0;
      if (!o) { o = { key: k, p: new Float64Array(N), v: new Float64Array(N), t: new Float64Array(N), at: 0, max: 130, sw: 0, cell: cellOf[k] || 0, foil: CARDS[k].c === 'w' || CARDS[k].c === 'a' ? 1 : 0, col: CARDS[k].c === 'a' ? 'w' : CARDS[k].c, hide: false }; const v = CARDS[k].v; o.heavy = v[0] === '+' || v === 'r4' || v === 't2' ? Math.min(1, .45 + (parseInt(v.slice(1)) || 4) * .07) : v === 'roul' || v === 'all' || v === 'every' ? .4 : 0; cards.set(k, o); o.p.set([x, y, z, a, up ? 0 : PI, tx, 0, s, 0, 0, .02]); }
      const from = o.zone, moved = from !== zone; o.t.set([x, y, z, a, up ? 0 : PI, tx, 0, s, o.t[D], o.t[G], .02]); o.zi = zi; o.zone = zone; if (o.held) o.fly = true; o.held = null; if (late) o.at = now + late / 1000; else if (moved) o.at = 0; if (from === 'deck') o.hide = !!late;
      if (moved && from) { o.press = false; o.fly = true; o.flat = false; if (zone === 'pile') { o.air = true; o.max = 120 + 90 * o.heavy; if (from === 'hand' || from === 'opp') { o.p[A] -= from === 'hand' ? PI * 2 * (o.heavy ? 1 : 0) : 0; o.v[A] += from === 'hand' ? 5 : -5; } } else { o.max = 130; o.air = false; if (zone === 'hand' || zone === 'opp') o.via = [x, y + (zone === 'hand' ? -1 : 1) * s * w * .95]; } }
      wake();
    },
    mark(k, dim, hot, sweep) { const o = cards.get(k); if (!o) return; o.t[D] = dim; o.t[G] = hot; if (sweep && !o.sw) o.sw = .001; wake(); },
    drop(k) { cards.delete(k); wake(); }, clear() { cards.clear(); wake(); },
    deck(x, y, s, n) { if (deck && deck.x === x && deck.y === y && deck.s === s && deck.n === n) return; deck = { x, y, s, n }; wake(); }, riffle() { if (!calm.matches) riffle = now; wake(); return calm.matches ? 0 : 860; },
    press(k, v) { const o = cards.get(k); if (o) { o.press = v; wake(); } }, hold(k, x, y) { const o = cards.get(k); if (o) { o.held = [x, y]; o.via = null; o.flat = false; wake(); } }, let(k, vx, vy) { const o = cards.get(k); if (o) { if (o.held) o.fly = true; o.held = null; o.press = false; o.v[X] = clamp(vx, 2600); o.v[Y] = clamp(vy, 2600); wake(); } },
    shake(k) { const o = cards.get(k); if (o) { o.v[X] += 420; o.v[A] += 3; wake(); } }, ring: (x, y, c, a, r, t) => { if (!calm.matches) ring(x, y, c, a, r, t); },
    burst() { if (calm.matches) return; let i = 0; if (deck) { for (let j = 0; j < Math.min(16, deck.n); j++) { const o = { key: 'x' + j, p: new Float64Array(N), v: new Float64Array(N), t: new Float64Array(N), at: 0, max: 0, sw: 0, cell: 0, foil: 0, col: 'w', zi: 30 + j, zone: 'deck' }; o.p.set([deck.x - j * .5, deck.y - j * .7, j * 1.6, 0, PI, 0, 0, deck.s, 0, 0, .02]); cards.set(o.key, o); } deck = null; } for (const o of cards.values()) { o.free = true; o.at = now + (i++ % 9) * .02; o.v.set([(o.p[X] - W / 2) * 2.4 + (Math.random() - .5) * 420, -900 - Math.random() * 900, 120 + Math.random() * 260, (Math.random() - .5) * 9, (Math.random() - .5) * 13, (Math.random() - .5) * 8]); } wake(); },
  };
}
