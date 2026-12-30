// ak_stage.js  the board in 3D: the sea, 24 round islands, the light, the camera, the fit on every phone. Sets one global: AKS
// World: x to the right, y up, z towards the player. An island has the radius AKS.R = 1. The ring is laid out anew for every screen size, so it always fills the phone
(() => {
  const N = 24, GAP = 2.22, TOP = .40, TILT = 25 * Math.PI / 180, FOCAL = 2900, SUN = [-.60, 1.05, -.52], HERE = document.currentScript ? document.currentScript.src : location.href;
  const GROUPS = ['#55627A', '#5DB24A', '#17A398', '#2F5FD0', '#8E6BD9'], SEAT = ['#F2B632', '#E8475B'], CREAM = '#F0B56C';
  const STAND = 'home tidepool driftwood shell kite market lemon mill ferry honey lantern shell clock pot light cloud storm pine waterfall ferry pearl shell palace star'.split(' '), STANDG = [-1, 0, 0, -1, 0, -1, 1, 1, -1, 1, 2, -1, 2, -1, 2, 3, -1, 3, 3, -1, 4, -1, 4, 4];
  const NAMES = 'tidepool driftwood kite lemon mill honey lantern clock light cloud pine waterfall pearl palace star home shell market ferry pot storm'.split(' ');
  let T, r, scene, cam, canvas, W = 0, H = 0, pads = { top: 66, bottom: 116, left: 0, right: 0 }, dpr = 1, water, isles, marks, flags, sun, bake, tile, ground = null, ctr = [], until = 0, dirty = true, last = 0;
  const fns = [], sized = [], own = new Array(N).fill(-1), state = new Array(N).fill('off'), born = new Array(N).fill(0), ripples = [], uni = { uT: { value: 0 }, uMap: { value: null }, uTile: { value: null }, uAt: { value: null }, uAtlas: { value: null } };
  const AKS = window.AKS = { R: 1, TOP, shadows: true, frames: 0, ms: 0, ring: ctr, get w() { return W; }, get h() { return H; }, get dpr() { return dpr; } };
  const v = (x, y, z) => new T.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  // ---- where everything lies
  let P = 30, D = 70, cx = 0, cy = 0; const co = Math.cos(TILT), si = Math.sin(TILT);
  // the camera looks at (0, 0, 0) from the front and above; the point 0 appears in the middle of what the bars leave free
  const toScreen = (x, y, z) => { const depth = D - y * co - z * si, up = y * si - z * co, k = FOCAL / depth; return [cx + x * k, cy - up * k, k]; };
  const toGround = (sx, sy, y = 0) => { const a = (sx - cx) / FOCAL, b = (cy - sy) / FOCAL, c = b; // up = b * depth: y*si - z*co = b * (D - y*co - z*si)
    const z = (y * si - c * (D - y * co)) / (co - c * si), depth = D - y * co - z * si; return [a * depth, z]; };
  const layout = () => {
    const x0 = pads.left + 3, x1 = W - pads.right - 3, y0 = pads.top + 8, y1 = H - pads.bottom - 3; cx = (x0 + x1) / 2; cy = (y0 + y1) / 2;
    // a rounded loop along the edge of the free place; every second island sits a little further in, so it reads as a chain; then they are pushed along the loop until all neighbours are equally far apart
    const make = (p, zig) => {
      D = FOCAL / p; const pts = [], M = 240, e = 2 / 4.2, near = [0, 0];
      const rowAt = w => { let sy = cy; for (let k = 0; k < 4; k++) { const s2 = toScreen(0, TOP, toGround(cx, sy, TOP)[1])[2]; sy = w < 0 ? cy + w * (cy - y0 - s2 * co * 1.02) : cy + w * (y1 - cy - s2 * (co * .97 + TOP * si + .06)); } return sy; };
      for (let i = 0; i < M; i++) { const a = i / M * Math.PI * 2 + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), u = Math.sign(c) * Math.abs(c) ** e, w = Math.sign(s) * Math.abs(s) ** e, sy = rowAt(w), s2 = toScreen(0, TOP, toGround(cx, sy, TOP)[1])[2]; pts.push(toGround(cx + u * ((x1 - x0) / 2 - s2 * 1.05), sy, TOP)); }
      const len = [0]; for (let i = 0; i < M; i++) { const a = pts[i], b = pts[(i + 1) % M]; len.push(len[i] + Math.hypot(a[0] - b[0], a[1] - b[1])); } const all = len[M], inn = i => (i % 2 ? zig * (1 + .16 * Math.sin(i * 1.7)) : .10 * (1 + Math.sin(i * 3.1)) * Math.min(1, zig)), t = [...Array(N).keys()].map(i => i / N * all);
      const put = i => { let q = (t[i] % all + all) % all, lo = 0, hi = M; while (hi - lo > 1) { const m = lo + hi >> 1; if (len[m] <= q) lo = m; else hi = m; } const f = (q - len[lo]) / (len[lo + 1] - len[lo]), a = pts[lo], b = pts[(lo + 1) % M], tx = b[0] - a[0], tz = b[1] - a[1], tl = Math.hypot(tx, tz), x = a[0] + tx * f, z = a[1] + tz * f, o = inn(i); let nx = -tz / tl, nz = tx / tl; if (nx * x + nz * z > 0) { nx = -nx; nz = -nz; } return [x + nx * o, z + nz * o]; };
      const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); let out = t.map((_, i) => put(i)); for (let k = 0; k < 60; k++) { const d = out.map((a, i) => dist(a, out[(i + 1) % N])); for (let i = 1; i < N; i++) t[i] += (d[i] - d[i - 1]) * .24; out = t.map((_, i) => put(i)); }
      let m = 9; for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) m = Math.min(m, dist(out[i], out[j])); return { out, m, far: Math.min(...out.map(q => toScreen(q[0], TOP, q[1])[2])) };
    };
    const best = zig => { let lo = 14, hi = 70; for (let i = 0; i < 14; i++) { const p = (lo + hi) / 2; if (make(p, zig).m >= GAP) lo = p; else hi = p; } return lo; }; let L, zig = .45; for (; ; zig += .15) { P = best(zig); L = make(P, zig); if (L.far >= 28.4 || zig > 1.15) break; } ctr.length = 0; for (const q of L.out) ctr.push({ x: q[0], z: q[1] }); AKS.gap = L.m - 2; AKS.zig = zig;
    // the middle: a round raft for the dice, a sand islet each for the pot and the deck
    const inTop = Math.max(...ctr.filter(c => Math.abs(c.x) < 3 && c.z < 0).map(c => c.z)) + 1, inBot = Math.min(...ctr.filter(c => Math.abs(c.x) < 3 && c.z > 0).map(c => c.z)) - 1, h = inBot - inTop, rest = (h - 4.7 - 2.5 - 2.5) / 4;
    mid.dice = { x: 0, z: inTop + 2 * rest + 2.5 + 2.35 + .1, r: 2.35, y: .2 }; mid.pot = { x: -.25, z: inTop + rest + 1.25, r: 1.25, y: .2 }; mid.deck = { x: .25, z: inBot - rest - 1.25, r: 1.25, y: .2 };
  };
  const mid = { dice: {}, pot: {}, deck: {} };

  // ---- pictures made here: moving light on the sea floor, ripples, soft noise (one tile that repeats), and the map of the shores
  const makeTile = () => {
    const S = 256, out = new Uint8Array(S * S * 4); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, C = 7, pt = []; for (let i = 0; i < C * C; i++) pt.push([rnd(), rnd()]);
    const waves = []; for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, f = 2 + rnd() * 9; waves.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), rnd() * 6.283, 1 / (1.5 + f)]); }
    const low = []; for (let i = 0; i < 14; i++) low.push([Math.round(rnd() * 6 - 3), Math.round(rnd() * 6 - 3), rnd() * 6.283]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const U = x / S, V = y / S, wx = U + .018 * Math.sin(6.283 * (V * 2 + .3)) + .012 * Math.sin(6.283 * (V * 3 + U)), wy = V + .018 * Math.sin(6.283 * (U * 2)) + .012 * Math.cos(6.283 * (U * 3 - V)), gx = Math.floor(wx * C), gy = Math.floor(wy * C); let a = 9, b = 9;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = pt[((gy + j) % C + C) % C * C + ((gx + i) % C + C) % C], d = Math.hypot(gx + i + q[0] - wx * C, gy + j + q[1] - wy * C); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
      let nx = 0, ny = 0, n = 0; for (const w of waves) { const c = Math.cos(6.283 * (w[0] * U + w[1] * V) + w[2]) * w[3]; nx += c * w[0]; ny += c * w[1]; } for (const w of low) n += Math.sin(6.283 * (w[0] * U + w[1] * V) + w[2]);
      const k = (y * S + x) * 4, line = Math.exp(-(b - a) * 7.5); out[k] = 255 * line; out[k + 1] = clamp(128 + n * 22, 0, 255); out[k + 2] = clamp(128 + nx * 26, 0, 255); out[k + 3] = clamp(128 + ny * 26, 0, 255);
    }
    const t = new T.DataTexture(out, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  };
  const BW = 192, BH = 384, shoreMap = () => {   // red: how far to the next shore (0..2), green: the soft shadow of the islands on the water, blue: how shallow, alpha: how far from the raft
    const g = ground, a = bake.image.data, all = [...ctr.map(c => [c.x, c.z, 1, TOP]), [mid.pot.x, mid.pot.z, mid.pot.r, .2], [mid.deck.x, mid.deck.z, mid.deck.r, .2], [mid.dice.x, mid.dice.z, mid.dice.r, .2]], sx = -SUN[0] / SUN[1], sz = -SUN[2] / SUN[1]; let k = 0;
    for (let j = 0; j < BH; j++) { const z = g.z0 + (j + .5) / BH * (g.z1 - g.z0); for (let i = 0; i < BW; i++) { const x = g.x0 + (i + .5) / BW * (g.x1 - g.x0); let d = 9, sh = 9, deep = 1;
      for (let q = 0; q < all.length; q++) { const c = all[q], dx = x - c[0], dz = z - c[1], m = c[2] + 2.3; if (dx > m || dx < -m || dz > m || dz < -m) continue; const e = Math.sqrt(dx * dx + dz * dz) - c[2]; if (e < d) d = e; const hh = c[3] * 2.1, e2 = Math.hypot(dx - sx * hh, dz - sz * hh) - c[2] * .985; if (e2 < sh) sh = e2; const f = Math.max(0, e) / .95; deep *= 1 - .80 * Math.exp(-f * f * .9 - f * .55); }
      a[k++] = clamp(d / 2 + .1, 0, 1) * 255; a[k++] = (1 - smooth(-.20, .24, sh)) * 255; a[k++] = (1 - deep) * 255; const dr = Math.hypot((x - 0) / 3.6, (z - mid.dice.z) / 7.2); a[k++] = clamp(1.25 - dr, 0, 1) * 200; } }
    bake.needsUpdate = true;
  };

  // ---- the sea
  const SEA = {
    vs: `varying vec3 vW;
#include <common>
#include <shadowmap_pars_vertex>
void main(){
#include <beginnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <project_vertex>
#include <worldpos_vertex>
#include <shadowmap_vertex>
vW = position; }`,
    fs: `uniform float uT; uniform sampler2D uMap, uTile; uniform vec4 uAt; varying vec3 vW;
#include <common>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main(){
  vec2 p = vW.xz; vec4 n1 = texture2D(uTile, p * .075 + vec2(uT * .010, uT * .006)), n2 = texture2D(uTile, p * .118 + vec2(-uT * .008, uT * .011)); vec2 n = (n1.ba + n2.ba) - 1.0;
  float big = texture2D(uTile, p * .021 + .37).g, wob = texture2D(uTile, p * .062 + vec2(uT * .0035, -uT * .0028)).g - .5; vec2 at = (p - uAt.xy) * uAt.zw;
  vec4 m = texture2D(uMap, at + n * .03 * uAt.zw), m2 = texture2D(uMap, at + (n * .03 + vec2(-.13, -.12)) * uAt.zw); float d = m.r * 2. - .2;
  // the sea floor goes down in soft steps, like layers of glass: every step has a light edge and throws a small shadow on the next one
  float add = (big - .5) * .20 + wob * .16 + n.x * .025, s = m.b + add * min(1., m.b * 5.), s2 = m2.b + add * min(1., m2.b * 5.); vec3 col = vec3(.010, .128, .285); float k;
  #define LAYER(L, C, LIT) k = smoothstep(L - .012, L + .012, s); col *= 1. - .26 * smoothstep(L - .07, L + .05, s2) * (1. - k); col = mix(col, C + LIT * (1. - smoothstep(L + .010, L + .045, s)), k);
  LAYER(.135, vec3(.012, .175, .345), vec3(.012, .045, .055))
  LAYER(.300, vec3(.014, .270, .440), vec3(.02, .06, .065))
  LAYER(.480, vec3(.024, .395, .540), vec3(.04, .08, .08))
  LAYER(.660, vec3(.075, .545, .630), vec3(.06, .09, .08))
  LAYER(.830, vec3(.195, .685, .705), vec3(.08, .09, .08))
  col = mix(col, vec3(.52, .80, .70), (1. - smoothstep(.02, .24, d)) * .7);
  // light on the sea floor: a soft net that keeps changing
  float ca = texture2D(uTile, p * .098 + n * .036 + vec2(uT * .009, -uT * .005)).r * .62 + texture2D(uTile, p * .127 - n * .036 - vec2(uT * .007, uT * .009) + .31).r * .62; ca = ca * ca * 1.15; col += vec3(.42, .80, .74) * ca * (.075 + .50 * clamp(s, 0., 1.));
  vec2 gc = floor(p / 1.5), gq = fract(p / 1.5) - .5; float h1 = fract(sin(dot(gc, vec2(12.9, 78.2))) * 4375.5), h2 = fract(h1 * 57.3); gq -= (vec2(h1, h2) - .5) * .7; float tw = pow(max(0., sin(uT * (.7 + h2 * .5) + h1 * 40.)), 24.), spark = tw * (exp(-dot(gq, gq) * 1500.) + .55 * exp(-abs(gq.x) * 26. - abs(gq.y) * 160.) + .55 * exp(-abs(gq.y) * 26. - abs(gq.x) * 160.));
  // the shadow of the islands lies on the sea floor and on the water
  float sh = max(m.g, (1. - getShadowMask()) * .9); col = mix(col, col * vec3(.24, .42, .56), sh * .80);
  float cl = smoothstep(.50, .74, texture2D(uTile, p * .017 + vec2(uT * .0040, uT * .0026)).g); col *= 1. - .20 * cl;
  // foam: a soft ring that breathes, and a thin one that runs out
  float lace = texture2D(uTile, p * .20 + vec2(uT * .007, -uT * .004)).g - .5, wavy = n.x * .05 + n.y * .04 + lace * .13, e = d + wavy, c0 = 1. - smoothstep(.010, .040, d + n.x * .02), o1 = .105 + .014 * sin(uT * .8 + big * 9.);
  float f1 = 1. - smoothstep(.013, .030, abs(e - o1)), run = fract(uT * .09 + big * 1.7), f2 = (1. - smoothstep(.006, .022, abs(e - .14 - run * .20))) * (1. - run) * smoothstep(0., .2, run); col = mix(col, vec3(.70, .93, .90), (1. - smoothstep(.03, .13, e)) * .45);
  col = mix(col, vec3(.96, .99, .98) * (1. - .40 * sh) * mix(vec3(1.), vec3(.86, .97, 1.), sh), clamp(c0 * .75 + f1 * .95 + f2 * .5, 0., 1.));
  // gloss: the sky as a soft sheen, the sun as small glints
  vec3 N = normalize(vec3(n.x * .55, 1., n.y * .55)); float up = clamp(N.x * -.75 + N.z * -.66, 0., 1.); col += vec3(.55, .78, .92) * up * up * (.9 - .4 * sh) * .42; float gl = pow(clamp(up * 1.62, 0., 1.), 9.); col += vec3(1., .97, .88) * gl * 1.2 * (1. - sh) * (1. - .6 * cl) * smoothstep(.45, .62, texture2D(uTile, p * .05 - uT * .01).g);
  col += vec3(1., .98, .92) * spark * .9 * (1. - sh);
  col *= 1.10 - .20 * smoothstep(-.2, 1.2, (at.x * .4 + at.y * .6));
  gl_FragColor = vec4(col, 1.);
#include <colorspace_fragment>
}` };

  // ---- the islands: one round, turned shape for all of them; the painting, the ribbon and the owner's ring are told apart by the distance from the middle
  const islandShape = () => { const p = [[0, TOP], [.5, TOP], [.832, TOP], [.848, TOP + .018], [.872, TOP + .026], [.898, TOP + .014], [.918, TOP - .02], [.955, TOP - .15], [.995, TOP - .27], [1.0, TOP - .30], [.975, TOP - .33], [.968, .0], [.968, -.06]].map(q => new T.Vector2(q[0], q[1])); p.reverse(); return new T.LatheGeometry(p, 56); };
  const islandLook = () => {
    const m = new T.MeshStandardMaterial({ roughness: .62, metalness: 0, envMapIntensity: .55 });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCell; attribute vec3 aGroup; varying vec3 vP, vG; varying vec4 vCell; varying vec2 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vG = aGroup; vCell = aCell; vWp = (instanceMatrix * vec4(position, 1.)).xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uAtlas, uTile; uniform float uT; varying vec3 vP, vG; varying vec4 vCell; varying vec2 vWp; float gloss;')
        .replace('#include <map_fragment>', `float R = length(vP.xz), aa = fwidth(R); vec2 q = vP.xz / .845 * .5 + .5; vec3 art = texture2D(uAtlas, vCell.xy + clamp(q, .003, .997) * vCell.zw).rgb * vec3(1.20, 1.18, 1.14); float ang = atan(vP.z, vP.x), gr = texture2D(uTile, vec2(ang * .8, vP.y * 1.7 + vCell.x)).g;
  vec3 wood = vec3(.80, .60, .37) * (.90 + .20 * gr); float ya = fwidth(vP.y), top = smoothstep(.832 - aa, .832 + aa, R), band = smoothstep(.912 - aa, .912 + aa, R) * smoothstep(${(TOP - .305).toFixed(3)} - ya, ${(TOP - .305).toFixed(3)} + ya, vP.y); gloss = band;
  vec3 c = mix(art, wood, top); c = mix(c, vG * (.95 + .10 * gr), band); c *= 1. - .28 * (1. - smoothstep(.0, .035, abs(R - .834))); c *= mix(.55, 1., smoothstep(-.02, .12, vP.y));
  c *= 1. - .20 * smoothstep(.50, .74, texture2D(uTile, vWp * .017 + vec2(uT * .0040, uT * .0026)).g); diffuseColor.rgb = c;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.8, .26, gloss);'); }; return m;
  };

  const css = c => { const q = new T.Color(c); return [q.r, q.g, q.b]; }, cells = {};
  // until the paintings are here: simple round pictures in the right colours
  const plain = () => { const c = document.createElement('canvas'), S = 128; c.width = 5 * S; c.height = 5 * S; const g = c.getContext('2d'), col = ['#7FE0E6', '#CBB88A', '#7CC47F', '#8CCB57', '#6EB7D8', '#F0C24B', '#E79A4A', '#D9A877', '#9CC9D6', '#BFD6EC', '#3F8F5C', '#57B7C4', '#B7A4E6', '#F08A6A', '#4A4F9E', '#59B36A', '#F6B7A8', '#F2B632', '#4FA6CE', '#E0B04A', '#6D7F9E'];
    NAMES.forEach((n, i) => { const x = i % 5, y = i / 5 | 0; cells[n] = [x, y]; g.save(); g.translate(x * S, y * S); g.fillStyle = '#F3DFB0'; g.fillRect(0, 0, S, S); g.beginPath(); g.arc(S / 2, S / 2, S * .43, 0, 7); g.fillStyle = col[i]; g.fill(); g.beginPath(); g.arc(S * .42, S * .40, S * .2, 0, 7); g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(); g.restore(); }); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; cells.cols = 5; cells.rows = 5; return t; };
  const stops = () => { const K = window.AK && AK.STOPS; return [...Array(N).keys()].map(i => K ? { pic: K[i].pic || STAND[i], g: K[i].g ?? -1 } : { pic: STAND[i], g: STANDG[i] }); };
  const dress = () => { const a = isles.geometry.attributes, G = window.AK && AK.GROUPS, s = stops(); s.forEach((q, i) => { const c = cells[q.pic]; if (c) a.aCell.setXYZW(i, c[0] / cells.cols, c[1] / cells.rows, 1 / cells.cols, 1 / cells.rows); else a.aCell.setXYZW(i, 0, 0, 0, 0); a.aGroup.setXYZ(i, ...css(q.g >= 0 ? (G ? G[q.g].color : GROUPS[q.g]) : CREAM)); }); a.aCell.needsUpdate = a.aGroup.needsUpdate = true; dirty = true; };
  const paintings = async () => { try { const base = new URL(AKS.art || 'art/ak/', HERE), q = await fetch(new URL('tops.json', base)); if (!q.ok) return; const j = await q.json(), t = await new T.TextureLoader().loadAsync(new URL('tops.webp' + (j.v ? '?' + j.v : ''), base).href); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; for (const k of NAMES) if (!j.at[k]) cells[k] = null; for (const k in j.at) cells[k] = j.at[k]; cells.cols = j.cols; cells.rows = Math.round(t.image.height / j.cell); uni.uAtlas.value = t; dress(); AKS.painted = true; } catch (e) { console.log('no paintings yet', e.message); } };

  // ---- rings for "you may go here" and "you are here"
  const RING = { vs: `attribute vec4 aM; attribute vec3 aC; varying vec2 q; varying vec4 vM; varying vec3 vC; void main(){ q = position.xz; vM = aM; vC = aC; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fs: `uniform float uT; varying vec2 q; varying vec4 vM; varying vec3 vC; void main(){ float R = length(q), k = vM.x, a = 0.; vec3 c = vC; float t = uT - vM.y, inn = smoothstep(0., .25, t);
  if (k < .5) discard; if (k < 1.5) { float b = .5 + .5 * sin(uT * 3.2); a = (1. - smoothstep(.030, .055, abs(R - 1.095))) + .55 * exp(-abs(R - 1.11) * (13. - 4. * b)); c = mix(c, vec3(1.), (1. - smoothstep(.0, .05, abs(R - 1.095))) * .85); }
  else if (k < 2.5) { float b = .5 + .5 * sin(uT * 4.2), an = atan(q.y, q.x) / 6.2832 * 12. + uT * .5, da = smoothstep(.10, .20, abs(fract(an) - .5) ), o = 1.10 + .025 * b; a = (1. - smoothstep(.055, .080, abs(R - o))) * da + (.35 + .35 * b) * exp(-abs(R - o) * 9.); }
  else { float x = clamp(t / .7, 0., 1.), o = 1. + x * .42; a = (1. - smoothstep(.02, .07, abs(R - o))) * (1. - x) * .9; inn = 1.; }
  if (R < .97) a = 0.; gl_FragColor = vec4(c, clamp(a, 0., 1.) * inn);
#include <colorspace_fragment>
}` };
  const markAll = () => { const a = marks.geometry.attributes, m = new T.Matrix4(); let n = 0; const put = (i, k, t, c) => { m.makeTranslation(ctr[i].x, k === 3 ? .03 : .20, ctr[i].z); marks.setMatrixAt(n, m); a.aM.setXYZW(n, k, t, 0, 0); a.aC.setXYZ(n, ...css(c)); n++; };
    for (let i = 0; i < N; i++) { if (state[i] === 'here') put(i, 1, born[i], '#FFF6D8'); else if (state[i] === 'can') put(i, 2, born[i], '#FFFFFF'); } for (const q of ripples) if (n < 40) put(q[0], 3, q[1], '#FFFFFF'); marks.count = n; marks.visible = n > 0; marks.instanceMatrix.needsUpdate = a.aM.needsUpdate = a.aC.needsUpdate = true; dirty = true; };

  // ---- the owner's flag: a pennant on a short pole at the back edge. Seat 0 flies a pointed one, seat 1 one with a notch, so nobody needs the colour to tell them apart
  const up = new Array(N).fill(-9), LEAN = .62, flagShape = () => { const P2 = [], K = [], ix = [], ly = Math.cos(LEAN), lz = -Math.sin(LEAN), rad = .034; const add = (x, y, z, k) => { P2.push(x, y, z); K.push(...k); return P2.length / 3 - 1; };
    for (const [y, q] of [[-.05, 1], [.70, .9]]) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; add(Math.cos(a) * rad * q, y * ly - Math.sin(a) * rad * lz * q, y * lz + Math.sin(a) * rad * ly * q, [0, 0, 0]); } for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; ix.push(i, i + 6, j, j, i + 6, j + 6); }
    { const c = add(0, .77 * ly, .77 * lz, [0, 0, 0]), o = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; o.push(add(Math.cos(a) * .062, .72 * ly - Math.sin(a) * .062 * lz, .72 * lz + Math.sin(a) * .062 * ly, [0, 0, 0])); } for (let i = 0; i < 6; i++) ix.push(c, o[(i + 1) % 6], o[i]); }
    const base = P2.length / 3, C = 8; for (let j = 0; j < 3; j++) for (let i = 0; i <= C; i++) add(.02, .47 * ly, .47 * lz, [1, i / C, j - 1]); for (let j = 0; j < 2; j++) for (let i = 0; i < C; i++) { const a = base + j * (C + 1) + i; ix.push(a, a + 1, a + C + 1, a + 1, a + C + 2, a + C + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P2), 3)); g.setAttribute('aK', new T.BufferAttribute(new Float32Array(K), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(P2.length).map((_, i) => i % 3 === 1 ? .8 : i % 3 === 2 ? .6 : 0), 3)); g.setIndex(ix); return g; };
  const FLAG = `float gu = aK.y, wv = sin(gu * 6. - uT * 5. + aF.w * 1.7) * gu; vP2 = aK; vec3 lean = vec3(0., ${Math.cos(.62).toFixed(4)}, ${(-Math.sin(.62)).toFixed(4)}), nor = vec3(0., -lean.z, lean.y); if (aK.x > .5) { float seat = step(1., aF.x), hh = mix(.235 * (1. - gu * .96), .20, seat), len = mix(.56, .52, seat) - seat * .17 * (1. - abs(aK.z)) * smoothstep(.0, 1., gu); transformed += vec3(gu * len, 0., 0.) + lean * (aK.z * hh + wv * .035) + nor * wv * .07; vSh = cos(gu * 6. - uT * 5. + aF.w * 1.7) * gu; } float gt = clamp((uT - aF.y) / .45, 0., 1.); transformed *= gt < 1. ? 1. + 2.2 * pow(gt - 1., 3.) + 1.2 * pow(gt - 1., 2.) : 1.; vF = aF.x;`;
  const flagLook = () => { const m = new T.MeshStandardMaterial({ roughness: .7, side: T.DoubleSide }), wire = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; attribute vec3 aK; attribute vec4 aF; varying vec3 vP2; varying float vF, vSh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSh = 0.; ' + FLAG); };
    m.onBeforeCompile = s => { wire(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP2; varying float vF, vSh;').replace('#include <map_fragment>', `diffuseColor.rgb = vP2.x < .5 ? vec3(1., .93, .78) : mix(vec3(${css(SEAT[0]).map(x => x.toFixed(4))}), vec3(${css(SEAT[1]).map(x => x.toFixed(4))}), step(1., vF)) * (1.32 + .26 * vSh);`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
    const d = new T.MeshDepthMaterial({ side: T.DoubleSide }); d.onBeforeCompile = wire; return [m, d]; };
  const flagAll = () => { const a = flags.geometry.attributes.aF, m = new T.Matrix4(); let n = 0; for (let i = 0; i < N; i++) if (own[i] >= 0) { flags.setMatrixAt(n, m.makeTranslation(ctr[i].x - .68, TOP, ctr[i].z - .30)); a.setXYZW(n, own[i], up[i], 0, i); n++; } flags.count = n; flags.visible = n > 0; flags.instanceMatrix.needsUpdate = a.needsUpdate = true; dirty = true; };

  // ---- now and then the shadow of a gull glides over the board
  let gull; const gullMake = () => { const g = new T.PlaneGeometry(1.9, 1.9); g.rotateX(-Math.PI / 2); gull = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { uT: uni.uT }, transparent: true, depthWrite: false, depthTest: false, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uT; varying vec2 q; void main(){ float x = abs(q.x), beat = .5 + .5 * sin(uT * 5.) * smoothstep(.2, .8, sin(uT * .9)), span = .72 + .14 * beat, c = .16 * sin(x / span * 2.6) - .34 * x * x, w = .115 * (1. - x / span) + .015, a = (1. - smoothstep(w * .5, w + .055, abs(q.y - c))) * (1. - smoothstep(span - .08, span, x)); a = max(a, 1. - smoothstep(.6, 1.3, length(vec2(q.x / .085, (q.y + .02) / .24)))); gl_FragColor = vec4(.02, .10, .20, a * .30); }` })); gull.renderOrder = 5; gull.visible = false; scene.add(gull); };
  const gullFly = t => { const k = (t % 34) / 7; gull.visible = k < 1; if (!gull.visible) return; const n = Math.floor(t / 34) % 2, g = ground, x0 = n ? g.x1 + 1.5 : g.x0 - 1.5, x1 = -x0, z = g.z1 * (n ? .25 : .55) - k * g.z1 * .75; gull.position.set(x0 + (x1 - x0) * k, TOP, z + Math.sin(k * 3) * .8); gull.rotation.y = Math.atan2(-(x1 - x0), g.z1 * .75) ; };

  // ---- the raft and the two islets in the middle
  let raft, islets; const turned = (pts, n) => new T.LatheGeometry(pts.map(q => new T.Vector2(q[0], q[1])).reverse(), n);
  const middle = () => {
    const wood = new T.MeshStandardMaterial({ roughness: .7 }); wood.onBeforeCompile = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec2 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vWp = (modelMatrix * vec4(position, 1.)).xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uTile; uniform float uT; varying vec3 vP; varying vec2 vWp;').replace('#include <map_fragment>', `float R = length(vP.xz), aa = fwidth(R), pl = vP.x / .47 + .5, id = floor(pl), fr = fract(pl), ab = fwidth(pl); float g = texture2D(uTile, vec2(id * .37 + fr * .10, vP.z * .06 + id * .21)).g, g2 = texture2D(uTile, vec2(fr * .5 + id * .13, vP.z * .11)).b; vec3 c = mix(vec3(.72, .47, .26), vec3(.86, .63, .38), clamp(g * 1.1 + (fract(id * .618) - .5) * .5, 0., 1.)); c *= .93 + .14 * g2; float ln = min(fr, 1. - fr); c *= mix(.52, 1., smoothstep(.02, .02 + ab * 1.5 + .03, ln));
  float rim = smoothstep(1.98 - aa, 1.98 + aa, R); c = mix(c, vec3(.88, .76, .56), rim); float tw = fract(atan(vP.z, vP.x) / 6.2832 * 64. + (R - 2.1) * 3.); c = mix(c, c * mix(vec3(.80, .70, .55), vec3(1.), smoothstep(0., .35, tw) * smoothstep(1., .65, tw)), rim); c *= 1. - .30 * (1. - smoothstep(.0, .16, abs(R - 1.96))) * (1. - rim);
  c *= 1. - .20 * smoothstep(.50, .74, texture2D(uTile, vWp * .017 + vec2(uT * .0040, uT * .0026)).g); diffuseColor.rgb = c;`); };
    raft = new T.Mesh(turned([[0, .2], [1, .2], [1.98, .2], [2.02, .27], [2.10, .315], [2.18, .325], [2.27, .295], [2.33, .22], [2.35, .12], [2.31, .02], [2.28, -.05]], 72), wood); raft.receiveShadow = true; scene.add(raft);
    const sand = new T.MeshStandardMaterial({ roughness: .9 }); sand.onBeforeCompile = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uTile; varying vec3 vP;').replace('#include <map_fragment>', 'float g = texture2D(uTile, vP.xz * .23).g, b = texture2D(uTile, vP.xz * .9).b; diffuseColor.rgb = mix(vec3(.70, .52, .29), vec3(.86, .69, .43), clamp(vP.y * 5. + .15, 0., 1.)) * (.93 + .12 * g + .06 * b);'); };
    islets = new T.InstancedMesh(turned([[0, .2], [.7, .2], [.95, .19], [1.08, .15], [1.18, .08], [1.25, .0], [1.3, -.05]], 56), sand, 2); islets.receiveShadow = true; scene.add(islets);
  };

  // ---- the start
  AKS.init = async c => {
    T = AKS.THREE = await import(new URL('./ta_three.js?61a41b', HERE).href); canvas = AKS.canvas = c; r = AKS.renderer = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: false, powerPreference: 'high-performance' }); r.toneMapping = T.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = false; r.debug.checkShaderErrors = /[?&]dbg/.test(location.search);
    scene = AKS.scene = new T.Scene(); scene.background = new T.Color('#0E5C8A'); cam = AKS.camera = new T.PerspectiveCamera(20, 1, 5, 200);
    sun = AKS.sun = new T.DirectionalLight('#FFF1D6', 2.15); sun.castShadow = true; sun.shadow.mapSize.set(1024, 2048); sun.shadow.radius = 2.6; sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; scene.add(sun, sun.target); const sky = new T.HemisphereLight('#D6EEFF', '#DCD9C4', 1.30); scene.add(sky);
    { const s = new T.Scene(), g = new T.SphereGeometry(20, 24, 16), m = new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 d; void main(){ vec3 n = normalize(d); vec3 c = mix(vec3(.10, .42, .55), vec3(.55, .78, .95), smoothstep(-.25, .35, n.y)); c = mix(c, vec3(.30, .58, .90), smoothstep(.4, 1., n.y)); float s = max(dot(n, normalize(vec3(${SUN.join()}))), 0.); c += vec3(1., .92, .75) * (smoothstep(.90, .97, s) * 5. + pow(s, 6.) * .5); gl_FragColor = vec4(c, 1.); }` }); s.add(new T.Mesh(g, m)); const pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(s, .02).texture; scene.environmentIntensity = .30; pm.dispose(); g.dispose(); m.dispose(); }
    tile = uni.uTile.value = makeTile(); bake = uni.uMap.value = new T.DataTexture(new Uint8Array(BW * BH * 4), BW, BH, T.RGBAFormat); bake.magFilter = bake.minFilter = T.LinearFilter; uni.uAt.value = new T.Vector4(); uni.uAtlas.value = plain();
    { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); const u = T.UniformsUtils.merge([T.UniformsLib.lights]); Object.assign(u, uni); water = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, vertexShader: SEA.vs, fragmentShader: SEA.fs, lights: true, side: T.DoubleSide })); water.receiveShadow = true; water.frustumCulled = false; water.renderOrder = 2; scene.add(water); }
    { const g = islandShape(), at = (n, k) => g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(N * k), k)); at('aCell', 4); at('aGroup', 3); isles = AKS.isles = new T.InstancedMesh(g, islandLook(), N); isles.receiveShadow = true; isles.frustumCulled = false; scene.add(isles); }
    { const g = new T.RingGeometry(.96, 1.5, 56, 1); g.rotateX(-Math.PI / 2); g.setAttribute('aM', new T.InstancedBufferAttribute(new Float32Array(40 * 4), 4)); g.setAttribute('aC', new T.InstancedBufferAttribute(new Float32Array(40 * 3), 3)); marks = new T.InstancedMesh(g, new T.ShaderMaterial({ uniforms: { uT: uni.uT }, vertexShader: RING.vs, fragmentShader: RING.fs, transparent: true, depthWrite: false }), 40); marks.frustumCulled = false; marks.count = 0; marks.visible = false; marks.renderOrder = 6; scene.add(marks); }
    { const g = flagShape(); g.setAttribute('aF', new T.InstancedBufferAttribute(new Float32Array(N * 4), 4)); const [m, d] = flagLook(); flags = new T.InstancedMesh(g, m, N); flags.customDepthMaterial = d; flags.castShadow = true; flags.frustumCulled = false; scene.add(flags); }
    middle(); gullMake(); dress(); AKS.size(c.clientWidth || innerWidth, c.clientHeight || innerHeight, pads); const art = paintings(); if (AKS.wait !== false) await Promise.race([art, new Promise(q => setTimeout(q, 4000))]);
    try { await r.compileAsync(scene, cam); } catch (e) {} dirty = true; r.shadowMap.needsUpdate = true; requestAnimationFrame(draw); AKS.ready = true; return AKS;
  };
  AKS.size = (w, h, p) => {
    W = w; H = h; if (p) pads = { ...pads, ...p }; if (!r) return; layout(); if (!AKS.lock) dpr = Math.min(2, window.devicePixelRatio || 1); r.setPixelRatio(dpr); r.setSize(w, h, false);
    cam.fov = 2 * Math.atan(h / 2 / FOCAL) * 180 / Math.PI; cam.aspect = w / h; cam.near = D * .6; cam.far = D * 1.5; cam.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h); cam.position.set(0, D * co, D * si); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const q = [toGround(-4, -4), toGround(w + 4, -4), toGround(-4, h + 4), toGround(w + 4, h + 4)], a = water.geometry.attributes.position; q.forEach((e, i) => a.setXYZ(i, e[0], 0, e[1])); a.needsUpdate = true; ground = { x0: Math.min(...q.map(e => e[0])), x1: Math.max(...q.map(e => e[0])), z0: q[0][1], z1: q[2][1] }; uni.uAt.value.set(ground.x0, ground.z0, 1 / (ground.x1 - ground.x0), 1 / (ground.z1 - ground.z0)); shoreMap();
    const m = new T.Matrix4(); ctr.forEach((c, i) => isles.setMatrixAt(i, m.makeTranslation(c.x, 0, c.z))); isles.instanceMatrix.needsUpdate = true; raft.position.set(mid.dice.x, 0, mid.dice.z); islets.setMatrixAt(0, m.makeTranslation(mid.pot.x, 0, mid.pot.z)); islets.setMatrixAt(1, m.makeTranslation(mid.deck.x, 0, mid.deck.z)); islets.instanceMatrix.needsUpdate = true; islets.computeBoundingSphere();
    const xs = ctr.map(c => c.x), zs = ctr.map(c => c.z), zm = (Math.min(...zs) + Math.max(...zs)) / 2, hx = Math.max(...xs) + 1.6, hz = (Math.max(...zs) - Math.min(...zs)) / 2 + 1.6; sun.target.position.set(0, 0, zm); sun.position.set(SUN[0] * 20, SUN[1] * 20, zm + SUN[2] * 20); const s = sun.shadow.camera, k = Math.hypot(hx, hz); s.left = -k * .72; s.right = k * .72; s.top = k; s.bottom = -k; s.near = 5; s.far = 48; s.updateProjectionMatrix(); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
    AKS.centre = { dice: v(mid.dice.x, mid.dice.y, mid.dice.z), pot: v(mid.pot.x, mid.pot.y, mid.pot.z), deck: v(mid.deck.x, mid.deck.y, mid.deck.z) }; markAll(); flagAll(); for (const f of sized) f(); AKS.wake(300);
  };

  // ---- drawing: as fast as the phone can while something moves, 30 pictures a second when only the sea moves
  AKS.onFrame = f => { fns.push(f); return () => { const i = fns.indexOf(f); if (i >= 0) fns.splice(i, 1); }; }; AKS.onSize = f => { sized.push(f); }; AKS.wake = (ms = 500) => { until = Math.max(until, performance.now() + ms); };
  const draw = t => { requestAnimationFrame(draw); if (AKS.off || document.hidden) { last = t; return; } const gap = t - last, busy = t < until; if (!busy && gap < 30) return; last = t; const dt = Math.min(.1, gap / 1000); uni.uT.value += dt; gullFly(uni.uT.value + 14); const a = performance.now(); let go = busy; for (const f of [...fns]) if (f(dt, t / 1000) === true) { go = true; until = Math.max(until, t + 200); }
    if (ripples.length) { const n = ripples.length; while (ripples.length && uni.uT.value - ripples[0][1] > .72) ripples.shift(); if (n !== ripples.length) markAll(); until = Math.max(until, t + 60); } if (go || dirty) r.shadowMap.needsUpdate = true; dirty = false; r.info.reset(); r.render(scene, cam); AKS.frames++; AKS.ms += (performance.now() - a - AKS.ms) * .05; };

  // ---- what the others ask
  AKS.at = i => v(ctr[i].x, TOP, ctr[i].z); AKS.spot = (i, p) => p ? v(ctr[i].x - .22, TOP, ctr[i].z + .60) : v(ctr[i].x - .62, TOP, ctr[i].z + .06); AKS.lot = i => v(ctr[i].x + .40, TOP, ctr[i].z + .26);
  AKS.screen = i => { const q = toScreen(ctr[i].x, TOP, ctr[i].z); return { x: q[0], y: q[1], r: q[2] }; }; AKS.px = p => { const q = toScreen(p.x, p.y, p.z); return { x: q[0], y: q[1], k: q[2] }; }; AKS.world = (x, y, up = 0) => { const q = toGround(x, y, up); return v(q[0], up, q[1]); };
  AKS.hit = (x, y) => { if (x < 0 || y < 0 || x > W || y > H) return -1; const q = toGround(x, y, TOP); let b = -1, m = 1.28; for (let i = 0; i < N; i++) { const d = Math.hypot(q[0] - ctr[i].x, q[1] - ctr[i].z); if (d < m) { m = d; b = i; } } return b; };
  AKS.mark = (i, k) => { if (state[i] === k) return; state[i] = k; born[i] = uni.uT.value; if (r) markAll(); }; AKS.clear = () => { for (let i = 0; i < N; i++) state[i] = 'off'; if (r) markAll(); }; AKS.gull = t => { uni.uT.value = 34 - 14 + t; }; AKS.touch = i => { if (!r || i < 0) return; ripples.push([i, uni.uT.value]); markAll(); AKS.wake(900); };
  AKS.owner = (i, p) => { if (own[i] === p) return; own[i] = p; if (r) { if (p >= 0) up[i] = uni.uT.value; flagAll(); AKS.wake(700); } };
})();
