// ta_body.js  people: one body that can take any shape, dressed and moving. The shapes come from art/tahanan/body.bin (made from MakeHuman's CC0 body)
import * as T from './ta_three.js';
const TYPES = { i1: Int8Array, u1: Uint8Array, i2: Int16Array, u2: Uint16Array, u4: Uint32Array, f4: Float32Array };
export async function unpack(url) {   // our packed files: gzip([length][list as JSON][arrays])
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); let b = new Uint8Array(await r.arrayBuffer());
  if (b[0] === 31 && b[1] === 139) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = new DataView(b.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), o = {}; for (const k in head) { const h = head[k]; o[k] = h.t ? new TYPES[h.t](b.buffer, 4 + n + h.o, h.n) : h.v; } return o;
}
let K = null;   // the body kit
export async function loadBody(base = './') { if (K) return K; const b = await unpack(base + 'art/tahanan/body.bin?1'); K = b; K.n = b.points.length / 3; K.nj = b.joints.length / 3; K.at = {}; K.faceN.forEach((n, i) => K.at[n] = i); let s = 0; K.faceS = K.faceC.map(c => { const q = s; s += c; return q; }); s = 0; K.moveS = K.moveC.map(c => { const q = s; s += c; return q; }); K.dn = {}; K.denseN.forEach((n, i) => K.dn[n] = i); return K; }

// ---- the shape. sp: { sex: 0 woman .. 1 man, body: { height, weight, muscle, ... }, face: { slider: -1 .. 1 }, is: { oval: 0 .. 1 }, race: [a, b, c] }
export function shape(sp) {
  const n = K.n, P = new Float32Array(n * 3), J = new Float32Array(K.nj * 3); for (let i = 0; i < P.length; i++) P[i] = K.points[i] * K.pk; for (let i = 0; i < J.length; i++) J[i] = K.joints[i] * K.jk;
  const dense = (name, w) => { const m = K.dn[name]; if (!w || m === undefined) return; const o = m * n * 3, k = K.denseK[m] * w; for (let i = 0; i < n * 3; i++) P[i] += K.dense[o + i] * k; const q = m * K.nj * 3, h = K.denseJK[m] * w; for (let i = 0; i < K.nj * 3; i++) J[i] += K.denseJ[q + i] * h; };
  const face = (name, w) => { const m = K.at[name]; if (!w || m === undefined) return; const s = K.faceS[m], e = s + K.faceC[m], k = K.faceK[m] * w; for (let i = s; i < e; i++) { const p = K.faceI[i] * 3; P[p] += K.faceD[i * 3] * k; P[p + 1] += K.faceD[i * 3 + 1] * k; P[p + 2] += K.faceD[i * 3 + 2] * k; } const q = m * K.nj * 3, h = K.faceJK[m] * w; for (let i = 0; i < K.nj * 3; i++) J[i] += K.faceJ[q + i] * h; };
  const man = sp.sex, b = sp.body || {}, two = (v, minus, plus) => { for (const [g, s] of [['f', 1 - man], ['m', man]]) { if (v < 0) dense(g + minus, -v * s); if (v > 0) dense(g + plus, v * s); } }, one = (v, name) => { if (v < 0) dense(name + 'M', -v); if (v > 0) dense(name + 'P', v); };
  dense('g', man * 2 - 1); two(b.weight || 0, 'Thin', 'Heavy'); two(b.muscle || 0, 'Soft', 'Strong'); two(b.height || 0, 'Short', 'Tall'); two(b.fit || 0, 'Fit', 'Fit'); one((b.bust || 0) * (1 - man), 'bust'); for (const k of ['hips', 'waist', 'shoulder', 'belly', 'legs']) one(b[k] || 0, k); if (b.baby) dense('baby on the way', b.baby);
  if (sp.race) { const s = sp.race[0] + sp.race[1] + sp.race[2] || 1; ['A', 'B', 'C'].forEach((r, i) => { const w = sp.race[i] / s; for (const [g, k] of [['f', 1 - man], ['m', man]]) dense(g + 'Race' + r, w * k); }); }
  for (const k in sp.is || {}) face('is ' + k, sp.is[k]); for (const k in sp.face || {}) { const v = sp.face[k]; if (v < 0) face(k + '-', -v); if (v > 0) face(k + '+', v); }
  return { P, J };
}
// a mesh wants one point per picture corner; the body has one point per place. Smooth normals are made per place
export function normals(P, idx, vp, from, to, N = new Float32Array(P.length)) {
  for (let i = from; i < to; i += 3) { const a = vp[idx[i]] * 3, b = vp[idx[i + 1]] * 3, c = vp[idx[i + 2]] * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[c] - P[a], v = P[c + 1] - P[a + 1], w = P[c + 2] - P[a + 2], nx = y * w - z * v, ny = z * u - x * w, nz = x * v - y * u; for (const q of [a, b, c]) { N[q] += nx; N[q + 1] += ny; N[q + 2] += nz; } }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N;
}

// ---- how skin takes light: soft at the edge of the shadow, a little red in the folds
const tex = {}, load = (u, srgb) => { if (tex[u]) return tex[u]; let go; const ready = new Promise(r => { go = r; }), t = tex[u] = Object.assign(new T.TextureLoader().load(u, () => { go(); on.change && on.change(); }, undefined, () => { delete tex[u]; go(); }), { wrapS: T.RepeatWrapping, colorSpace: srgb ? T.SRGBColorSpace : T.NoColorSpace, anisotropy: 4 }); t.userData.ready = ready; return t; };
export const on = { change: null };
const SOFT = s => s.replace(/float dotNL = saturate\( dot\( geometryNormal, directLight\.direction \) \);\s*vec3 irradiance = dotNL \* directLight\.color;/, 'float ndl = dot( geometryNormal, directLight.direction ); float dotNL = saturate( ndl ); vec3 wr = vec3( .42, .20, .13 ); vec3 irradiance = pow( saturate( ( ndl + wr ) / ( 1. + wr ) ), vec3( 1.25 ) ) * directLight.color;');
// soft noise in space, for skin and folds (ta_pair.js)
export const SKIN_FN = `
float sh_( vec3 p ) { p = fract( p * .3183099 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float sn_( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f ); return mix( mix( mix( sh_( i ), sh_( i + vec3( 1., 0., 0. ) ), f.x ), mix( sh_( i + vec3( 0., 1., 0. ) ), sh_( i + vec3( 1., 1., 0. ) ), f.x ), f.y ), mix( mix( sh_( i + vec3( 0., 0., 1. ) ), sh_( i + vec3( 1., 0., 1. ) ), f.x ), mix( sh_( i + vec3( 0., 1., 1. ) ), sh_( i + vec3( 1., 1., 1. ) ), f.x ), f.y ), f.z ); }`;
export function skinMaterial(look, head) {
  const m = new T.MeshStandardMaterial({ roughness: .52, metalness: 0, envMapIntensity: .9 }), u = m.userData.u = { uTone: { value: new T.Color() }, uLip: { value: new T.Vector4() }, uWarm: { value: 0 }, uLine: { value: .8 }, uBeard: { value: new T.Vector4() }, uScalp: { value: new T.Vector4() }, uLidTint: { value: new T.Vector4() }, uF1: { value: null }, uF2: { value: null }, uPaint: { value: null } };
  if (head) { u.uF1.value = load(look.base + 'art/tahanan/face1.webp'); u.uF2.value = load(look.base + 'art/tahanan/face2.webp'); }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ao; varying float vAo; varying vec2 vH; attribute vec2 huv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo = ao; vH = huv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAo; varying vec2 vH; uniform vec3 uTone; uniform vec4 uLip, uBeard, uScalp, uLidTint; uniform float uWarm, uLine; uniform sampler2D uF1, uF2, uPaint;')
      .replace('#include <color_fragment>', `diffuseColor.rgb = uTone; float gloss = 0.;
        ${head ? `vec3 f1 = texture2D( uF1, vH ).rgb, f2 = texture2D( uF2, vH ).rgb;
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.06, .70, .66 ), f1.g * uWarm );
        diffuseColor.rgb = mix( diffuseColor.rgb, uLidTint.rgb, f2.g * uLidTint.a );
        diffuseColor.rgb = mix( diffuseColor.rgb, uBeard.rgb, f1.b * uBeard.a );
        diffuseColor.rgb = mix( diffuseColor.rgb, uScalp.rgb, f2.r * uScalp.a );
        diffuseColor.rgb = mix( diffuseColor.rgb, uLip.rgb, smoothstep( .15, .75, f1.r ) * uLip.a ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .035, .018, .014 ), f2.b * uLine ); gloss = f1.r;
        vec2 pq = ( vH - vec2( .25, .30 ) ) / vec2( .5 ); vec4 pa = texture2D( uPaint, clamp( pq, 0., 1. ) ); diffuseColor.rgb = mix( diffuseColor.rgb, pa.rgb / max( pa.a, .001 ), pa.a );` : ''}
        diffuseColor.rgb *= mix( vec3( .56, .30, .25 ), vec3( 1. ), smoothstep( .0, .82, vAo ) ) * mix( vec3( .16, .05, .05 ), vec3( 1. ), smoothstep( .08, .34, vAo ) );`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor -= .2 * gloss;')
      .replace('#include <lights_physical_pars_fragment>', SOFT(T.ShaderChunk.lights_physical_pars_fragment));
  }; m.customProgramCacheKey = () => 'skin' + (head ? 1 : 0); return m;
}
const col = h => new T.Color(h), v4 = (h, a) => { const c = col(h); return new T.Vector4(c.r, c.g, c.b, a); };
export function geometry(sp, part) {   // part 0 = head, 1 = body, 2 = lashes, 3 = teeth, 4 = tongue
  const S = sp.S || (sp.S = shape(sp)); let from = 0; for (let i = 0; i < part; i++) from += K.parts[i] * 3; const to = from + K.parts[part] * 3; if (!S.N) S.N = normals(S.P, K.index, K.vp, 0, (K.parts[0] + K.parts[1]) * 3);
  const N = part < 2 ? S.N : normals(S.P, K.index, K.vp, from, to), map = new Map(), idx = new Uint16Array(to - from); for (let i = from; i < to; i++) { let q = map.get(K.index[i]); if (q === undefined) map.set(K.index[i], q = map.size); idx[i - from] = q; }
  const n = map.size, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), ao = new Float32Array(n), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), src = new Uint16Array(n);
  for (const [v, q] of map) { const p = K.vp[v]; src[q] = p; for (let j = 0; j < 3; j++) { pos[q * 3 + j] = S.P[p * 3 + j]; nor[q * 3 + j] = N[p * 3 + j]; } uv[q * 2] = K.uv[v * 2] / 32767; uv[q * 2 + 1] = K.uv[v * 2 + 1] / 32767; ao[q] = K.ao[p] / 255; for (let j = 0; j < 4; j++) { si[q * 4 + j] = K.skinI[p * 4 + j]; sw[q * 4 + j] = K.skinW[p * 4 + j]; } }
  const g = new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(idx, 1)); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('huv', new T.BufferAttribute(uv, 2)); g.setAttribute('ao', new T.BufferAttribute(ao, 1)); g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); g.userData.src = src; return g;
}
// ---- eyes: a ball with a painted iris. The light spot stays where the window is, the lid throws a soft shadow
export function eyeMaterial() {
  const m = new T.MeshStandardMaterial({ roughness: .3, metalness: 0, envMapIntensity: .5 }), u = m.userData.u = { uIris: { value: new T.Color('#5a3a22') }, uIris2: { value: new T.Color('#a9713c') }, uGaze: { value: new T.Vector3(0, 0, 1) }, uSize: { value: .72 }, uPupil: { value: .40 }, uLid: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = normalize( position );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vE; uniform vec3 uIris, uIris2, uGaze; uniform float uSize, uPupil, uLid;\nfloat hh( float n ) { return fract( sin( n ) * 43758.5453 ); } float n1( float x ) { float i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f ); return mix( hh( i ), hh( i + 1. ), f ); }')
      .replace('#include <color_fragment>', `vec3 E = normalize( vE ), Z = normalize( uGaze ), Xx = normalize( cross( vec3( 0., 1., 0. ), Z ) ), Yy = cross( Z, Xx ); float an = acos( clamp( dot( E, Z ), -1., 1. ) ) / uSize, th = atan( dot( E, Yy ), dot( E, Xx ) ); vec2 iq = vec2( cos( th ), sin( th ) ) * an;
        vec3 white = mix( vec3( .90, .87, .86 ), vec3( .80, .66, .64 ), smoothstep( .75, 1.25, abs( E.x ) * 1.35 ) );
        float fib = n1( th * 22. + 9. ) * .5 + n1( th * 57. + 3. ) * .5, rr = an; vec3 iris = mix( uIris, uIris2, smoothstep( .98, .30, rr + fib * .22 - .10 ) * .85 ); iris *= 1. + .75 * smoothstep( .35, -1., iq.y ) * smoothstep( .3, .75, rr ); iris *= mix( 1., .38, smoothstep( .72, 1., rr ) ); iris *= mix( 1., .60, smoothstep( -.1, .9, iq.y ) );
        float fw = fwidth( an ) * 1.2 + .015; iris = mix( iris, vec3( .012, .008, .010 ), 1. - smoothstep( uPupil - fw, uPupil + fw, rr ) ); diffuseColor.rgb = mix( iris, white, smoothstep( 1. - fw - .03, 1. + fw + .02, an ) );
        diffuseColor.rgb *= mix( 1., .45, smoothstep( .05, .62, E.y + uLid ) ) * mix( 1., .8, smoothstep( .3, .75, -E.y ) );`)
      .replace('#include <opaque_fragment>', `vec3 vn = normalize( vNormal ); float hl = smoothstep( .980, .988, dot( vn, normalize( vec3( -.24, .20, .95 ) ) ) ) + .45 * smoothstep( .9945, .997, dot( vn, normalize( vec3( .19, -.17, .96 ) ) ) ); outgoingLight += hl * vec3( 1., .98, .95 ) * ( .25 + .75 * clamp( length( reflectedLight.indirectDiffuse + reflectedLight.directDiffuse ) * 2.2, 0., 1. ) );\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'eye'; return m;
}
export function lashMaterial() {   // ao = how far from the lid, uv.x = along the lid, uv.y = 1 on the upper lid
  const m = new T.MeshBasicMaterial({ color: '#1b1210', transparent: true, depthWrite: false, side: T.DoubleSide }), u = m.userData.u = { uLen: { value: .85 }, uLow: { value: .2 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ao; attribute vec2 huv; varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = vec3( huv.x, huv.y, ao );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform float uLen, uLow;').replace('#include <color_fragment>', `float up = step( .5, vL.y ), x = vL.x, z = vL.z; float len = mix( uLow, uLen * mix( .28, 1., smoothstep( .15, .92, x ) ), up ) * smoothstep( 0., .10, x ) * mix( smoothstep( 1., .9, x ), 1., up ); float k = fract( ( x - z * .10 ) * mix( 26., 19., up ) ), t = z / max( len, .001 ), th = mix( .36, .0, smoothstep( .05, 1., t ) ); float w = fwidth( x * 20. ) * .8 + .04; float hair = 1. - smoothstep( th - w, th + w, abs( k - .5 ) ); float line = 1. - smoothstep( .10, .20, z ); diffuseColor.a = max( line * mix( .35, 1., up ), hair * step( z, len ) * mix( .5, .92, up ) );`); };
  m.customProgramCacheKey = () => 'lash'; return m;
}
// ---- what is painted on the face: brows, freckles. x, y in meters on the average face, seen from the front
const faceZ = (x, y) => { const f = K.faceAt, a = Math.min(f.nx - 1.001, Math.abs(x) / f.step), b = Math.max(0, Math.min(f.ny - 1.001, (y - f.y0) / f.step)), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, z = K.faceZ, o = j * f.nx + i; return (z[o] * (1 - u) + z[o + 1] * u) * (1 - v) + (z[o + f.nx] * (1 - u) + z[o + f.nx + 1] * u) * v; };
export function faceUV(x, y) { const f = K.faceAt, z = faceZ(x, y) - f.zc, q = y - f.yc, t = Math.atan2(x, z) / Math.PI, a = Math.abs(t), h = .75 * (1 - Math.pow(1 - a, 1.7)) + .25 * a; return [.5 + .5 * Math.sign(t) * h, .5 + Math.atan2(q, Math.hypot(x, z)) / Math.PI]; }
const PAINT = [.25, .30, .5, .5];   // the part of the head map that the paint covers: left, bottom, width, height
const rnd = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// inner end, highest point, outer end (x from the middle, y above the eye, in mm), thickness there, how full, how the hairs lie
export const BROWS = { soft: [12, 24, 36, 29.5, 53, 22, 5.6, 6.2, 1.6, .75], straight: [12, 26, 34, 28, 52, 24, 6.4, 6.6, 2.2, .8], arched: [12.5, 23, 38, 31.5, 54, 22, 5, 5.4, 1.2, .8], thin: [13, 24.5, 37, 30, 53, 22.5, 2.8, 3, .9, .85], full: [10.5, 24, 35, 29.5, 54, 22, 8.4, 9, 2.8, .85], bushy: [9, 24, 34, 28.5, 55, 22, 10, 10.5, 4, .9], round: [13, 23, 33, 31, 51, 23, 5, 6, 2, .75], short: [14, 25, 32, 29.5, 46, 26, 6.4, 7, 2.6, .7] };
export function paint(sp, c = document.createElement('canvas')) {
  const N = 1024; c.width = c.height = N; const g = c.getContext('2d'), at = (x, y) => { const p = faceUV(x / 1000, K.faceAt.ey + y / 1000); return [(p[0] - PAINT[0]) / PAINT[2] * N, (1 - (p[1] - PAINT[1]) / PAINT[3]) * N]; };
  const F = sp.paint || {}, r = rnd(7), b = BROWS[F.brow || 'soft'] || BROWS.soft, k = .75 + .5 * (F.browThick ?? .5), hair = F.browColor || '#3a251a';
  for (const side of [1, -1]) {   // brows
    const q = (t, a, m, b) => { const s = 1 - t; return s * s * a + 2 * s * t * (2 * m - (a + b) / 2) + t * t * b; }, mid = t => [q(t, b[0], b[2], b[4]), q(t, b[1], b[3], b[5])], th = t => (t < .5 ? b[6] + (b[7] - b[6]) * t * 2 : b[7] + (b[8] - b[7]) * Math.pow(t * 2 - 1, 1.3)) * k * Math.min(1, .45 + t * 5);
    const P = (t, v) => { const [x, y] = mid(t); return at(side * x, y + v * th(t) * .5); }; g.save(); g.filter = 'blur(3px)'; g.fillStyle = hair; g.globalAlpha = .62 * b[9]; g.beginPath(); for (let i = 0; i <= 24; i++) g.lineTo(...P(i / 24, 1)); for (let i = 24; i >= 0; i--) g.lineTo(...P(i / 24, -1)); g.fill(); g.restore();
    g.strokeStyle = hair; g.lineCap = 'round'; for (let i = 0; i < 230; i++) { const t = Math.pow(r(), .92), v = r() * 2 - 1, [x0, y0] = P(t, v * .9 - .25), up = Math.max(0, 1 - t * 2.1), d = .04 + .055 * r(), e = P(Math.min(1.03, t + d * (1 - up * .75)), Math.max(-1, Math.min(1.12, v * .7 + (up * 1.5 + .22) * (.6 + r() * .5)))); g.globalAlpha = (.35 + .5 * r()) * b[9]; g.lineWidth = 1.5 + 1.7 * r(); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + e[0]) / 2, (y0 + e[1]) / 2 - 2, e[0], e[1]); g.stroke(); }
  }
  g.globalAlpha = 1; if (F.freckles) for (let i = 0; i < 90 * F.freckles; i++) { const x = (r() + r() + r() - 1.5) * 48, y = -22 + (r() + r() - 1) * 15 - Math.abs(x) * .05, [u, v] = at(x, y); g.fillStyle = F.freckleColor || 'rgba(120,66,40,1)'; g.globalAlpha = .16 + r() * .3; g.beginPath(); g.ellipse(u, v, 1.6 + r() * 2.6, 1.6 + r() * 2.2, 0, 0, 7); g.fill(); }
  if (F.mole) { const M = { cheek: [27, -36], lip: [15, -58], chin: [9, -84], brow: [44, 12] }[F.mole] || [27, -36], [u, v] = at(...M); g.globalAlpha = .85; g.fillStyle = '#4a2a1e'; g.beginPath(); g.arc(u, v, 4, 0, 7); g.fill(); }
  g.globalAlpha = 1; return c;
}
export const kit = () => K, util = { col, v4, load, SOFT };
export { T };
