// ta_surface.js  one material for the whole house and everything in it: our own surfaces (tex_in, tex_out) in one stack, colored by the points themselves, lit by the finished light of
// ta_solve.js (pictures for floors and walls, a small grid of light with direction for everything that stands or walks in a room, soft mirror pictures of every room), and walls that sink
import * as T from './ta_three.js'; import { url } from './ta_ver.js';
let BASE = './'; export const setBase = b => { BASE = b; };
export const LAY = { plank: 0, wide: 1, herring: 2, tile: 3, hex: 4, marble: 5, carpet: 6, plaster: 7, stripe: 8, leaf: 9, trellis: 10, bead: 11, subway: 12, wood: 13, cloth: 14, boucle: 15, leather: 16, lap: 17, shingle: 18, shake: 19, brick: 20, batten: 21, seam: 22, stone: 23, grass: 24, slab: 25, plain: 26, curtain: 27, bark: 28 };
const METERS = [1.1, 1.1, 1.1, 1.6, .8, 1.6, 1, 1.6, .8, 1.2, 1.2, 1.28, .8, 1, .4, .35, .5, 1.68, 2, 1.6, 1.1, 1.6, 1.8, 1.6, 1.8, 1.8, 1, .3, 1.2], MEAN = [.80, .80, .80, .89, .88, .94, .86, .965, .905, .945, .94, .90, .90, .80, .90, .87, .87, .87, .68, .74, .84, .94, .92, .88, .74, .80, 1, .90, .74], BUMP = [.35, .35, .35, .8, .8, 0, .8, .35, .2, .4, .3, .9, .9, .3, .5, .9, .35, 1.3, 1.5, 1.5, 1.4, 1.1, 1.0, .6, 1.5, 1.6, 0, .3, 2.2], ROUGH = [.40, .42, .38, .26, .30, .27, .98, .90, .9, .9, .9, .55, .2, .46, .95, .98, .5, .75, .95, .95, .95, .75, .5, .95, 1, .95, .55, .95, .98];
const S = 512, NL = 29; let tex = null, job = null;
// pictures are taken apart in a thread of their own, so that nothing stutters. slopes: a strip with brightness on the left and heights on the right becomes brightness and slopes. leaves: colors above, below what is leaf and what is air
const JOBS = {
  slopes: async (u, n) => { const S = 512, r = await fetch(u); if (!r.ok) throw new Error('no ' + u); const m = await createImageBitmap(await r.blob()), page = typeof document !== 'undefined', c = page ? document.createElement('canvas') : new OffscreenCanvas(S * 2, S); c.width = S * 2; c.height = S; const x = c.getContext('2d', { willReadFrequently: true }), o = new Uint8Array(S * S * 4 * n), H = new Uint8Array(S * S), v = q => q < 0 ? 0 : q > 255 ? 255 : q;
    for (let l = 0, k = 0; l < n; l++) { x.drawImage(m, 0, l * S, S * 2, S, 0, 0, S * 2, S); const d = x.getImageData(0, 0, S * 2, S).data; for (let j = 0, p = 0; j < S; j++) for (let i = 0, q = (j * 2 + 1) * S * 4; i < S; i++, p++, q += 4) H[p] = d[q]; for (let j = 0; j < S; j++) { const J = j * S, up = ((j - 1) & 511) * S, dn = ((j + 1) & 511) * S; for (let i = 0, q = J * 8; i < S; i++, k += 4, q += 4) { o[k] = d[q]; o[k + 1] = v(128 + (H[J + ((i - 1) & 511)] - H[J + ((i + 1) & 511)]) * .9); o[k + 2] = v(128 + (H[up + i] - H[dn + i]) * .9); o[k + 3] = 255; } } if (page) await new Promise(r => setTimeout(r)); } return o; },
  leaves: async u => { const r = await fetch(u); if (!r.ok) throw new Error('no ' + u); const m = await createImageBitmap(await r.blob()), S = m.width, c = typeof document !== 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(S, S * 2); c.width = S; c.height = S * 2; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(m, 0, 0); const d = x.getImageData(0, 0, S, S * 2).data, z = S * S * 4, o = new Uint8Array(d.buffer.slice(0, z)); for (let i = 0; i < z; i += 4) o[i + 3] = d[z + i]; return o; } };
let aide = null, count = 0; const asked = new Map(); export function aside(what, file, n) {
  const u = new URL(url(BASE, file), document.baseURI).href; if (typeof OffscreenCanvas !== 'function' || typeof Worker !== 'function') return JOBS[what](u, n);
  try { if (!aide) { aide = new Worker(URL.createObjectURL(new Blob([`const J = { slopes: ${JOBS.slopes}, leaves: ${JOBS.leaves} }; onmessage = async e => { const [i, w, u, n] = e.data; try { const r = await J[w](u, n); postMessage([i, r], [r.buffer]); } catch (q) { postMessage([i, null, String(q)]); } };`], { type: 'text/javascript' }))); aide.onmessage = e => { const [i, r, q] = e.data, a = asked.get(i); asked.delete(i); if (r) a.ok(r); else JOBS[a.what](a.u, a.n).then(a.ok, a.bad); if (!asked.size) { aide.terminate(); aide = null; } }; aide.onerror = () => { const l = [...asked.values()]; asked.clear(); aide = null; for (const a of l) JOBS[a.what](a.u, a.n).then(a.ok, a.bad); }; } } catch { return JOBS[what](u, n); }
  return new Promise((ok, bad) => { asked.set(++count, { ok, bad, what, u, n }); aide.postMessage([count, what, u, n]); });
}
export function surfaces() {   // loads both strips once and turns heights into slopes
  if (job) return job; const data = new Uint8Array(S * S * 4 * NL); data.fill(128); tex = new T.DataArrayTexture(data, S, S, NL); tex.format = T.RGBAFormat; tex.type = T.UnsignedByteType; tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.minFilter = T.LinearMipmapLinearFilter; tex.magFilter = T.LinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.colorSpace = T.NoColorSpace;
  const put = (file, first, n) => aside('slopes', file, n).then(o => { const z = S * S * 4; for (let l = 0; l < n; l++) data.set(o.subarray(l * z, l * z + z), (first + l === 26 ? 28 : first + l) * z); });
  const view = async () => { try { const t = new T.Texture(await unrolled('view.webp')); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.wrapS = T.MirroredRepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.needsUpdate = true; DAYS.uView.value = t; } catch { } };
  return job = Promise.all([put('tex_in.webp', 0, 17), put('tex_out.webp', 17, 10), view()]).then(() => { tex.needsUpdate = true; return tex; });
}
// a picture that is already unpacked, so that the way to the graphics chip is short. It is turned over here, a three.js texture of it needs flipY = false
const unrolled = async file => { const r = await fetch(new URL(url(BASE, file), document.baseURI).href); if (!r.ok) throw new Error('no ' + file); return createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none' }); };
// one picture of the garden (clouds, trees): shared, loaded once, white or empty until it is there
const PIC = new Map(); export function picture(file, o = {}) { let t = PIC.get(file); if (t) return t; t = new T.Texture(); t.colorSpace = o.data ? T.NoColorSpace : T.SRGBColorSpace; t.wrapS = o.mirror ? T.MirroredRepeatWrapping : T.RepeatWrapping; t.wrapT = o.up ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.anisotropy = o.up ? 4 : 1; t.premultiplyAlpha = false; t.ready = unrolled(file).then(m => { t.image = m; t.flipY = false; t.needsUpdate = true; }).catch(() => { }); PIC.set(file, t); return t; }
// ---- light when no room has told us its own (pictures for the shop, first moments): a soft window on the left
const half = v => { const f = new Float32Array([v]), x = new Uint32Array(f.buffer)[0], s = x >> 16 & 0x8000, e = (x >> 23 & 255) - 112, m = x & 0x7fffff; return e <= 0 ? s : e >= 31 ? s | 0x7bff : s | e << 10 | m >> 13; };
const hp = (list, w, h, d = 0) => { const a = new Uint16Array(list.length); list.forEach((v, i) => { a[i] = half(v); }); const t = d ? new T.DataArrayTexture(a, w, h, d) : new T.DataTexture(a, w, h, T.RGBAFormat, T.HalfFloatType); t.type = T.HalfFloatType; t.format = T.RGBAFormat; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; };
const BLANK = (() => {
  const VY = 7, air = []; for (const [k, x, y, z] of [[.66, -.72, .62, .80], [.63, -.62, .60, .70], [.60, -.46, .60, .55]]) for (let i = 0; i < VY; i++) air.push(k, x * k * 1.7, y * k * 1.7, z * k * 1.7);
  const env = [], ES = 32, L = (x, y, z, w) => { const g = (a, b, c, s) => { const n = Math.hypot(a, b, c), d = (x * a + y * b + z * c) / n; return Math.exp((d - 1) / (s + w)); }, up = y * .5 + .5, b = .30 + .34 * up + 2.4 * g(-.8, .5, .65, .035) + .8 * g(.75, .55, .3, .05); return [b, b * (.90 + .05 * up), b * (.76 + .18 * up)]; };
  for (let j = 0; j < ES; j++) for (let l = 0; l < 3; l++) for (let i = 0; i < ES; i++) { const u = (i - .5) / (ES - 2) * 2 - 1, v = (j - .5) / (ES - 2) * 2 - 1; let x = u, z = v, y = 1 - Math.abs(u) - Math.abs(v); if (y < 0) { x = (1 - Math.abs(v)) * (u >= 0 ? 1 : -1); z = (1 - Math.abs(u)) * (v >= 0 ? 1 : -1); } const n = Math.hypot(x, y, z); env.push(...L(x / n, y / n, z / n, [0, .07, .4][l]), 1); }
  const one = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); one.needsUpdate = true; const cell = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); cell.needsUpdate = true; const part = new Float32Array(64); part.set([-60, -60, 60, 60]); const map = hp([.62, .59, .54, 1], 1, 1); map.room = { wall: map, air: hp(air, 1, 1, VY * 3), env: hp(env, ES * 3, ES), cell, part, grid: new T.Vector4(1, 1, VY, 0), strip: new T.Vector4(1, 1, 8, 1) }; return { map, one };
})();
// open ground without any house: the sky from above, nothing in the way
const OPEN = (() => { const a = []; for (let k = 0; k < 16; k++) a.push(...(k < 8 ? [.5, 0, .5, 0] : [0, 0, 0, 0])); return hp(a, 1, 1, 16); })();
// the garden far out of focus, painted once: behind the window glass, and behind the opened house. q: across, and 0 below .. 1 above. Needs uView, uPane, uDark
export const GARDEN = `vec3 garden_( vec2 q ) { q.y = clamp( q.y, .012, .988 ) * .5; vec3 b = texture( uView, q ).rgb; float l = dot( uPane, vec3( .3, .6, .1 ) ); b = mix( b, dot( b, vec3( .3, .5, .2 ) ) * vec3( .55, .85, 1.55 ), .7 * smoothstep( .32, .16, l ) ); return mix( texture( uView, q + vec2( 0., .5 ) ).rgb * uPane * .60, b * l * 2.7, smoothstep( .15, .85, uDark ) ); }`;
// the same garden behind the whole opened house; far below the eye it is only soft lawn, high up only sky. d = direction of the eye
export const BEHIND = GARDEN + ` vec3 behind_( vec3 d ) { float up = d.y + .04, v = up > 0. ? .80 + .18 * ( 1. - exp( - up * 9. ) ) : .80 + 1.75 * up; vec3 c = garden_( vec2( atan( d.x, d.z ) * .95493, v ) ); if ( v < .20 ) c = mix( ( garden_( vec2( .13, .05 ) ) + garden_( vec2( .63, .05 ) ) ) * .5, c, smoothstep( -.02, .20, v ) ); else if ( up > .06 ) c = mix( c, ( garden_( vec2( .13, .97 ) ) + garden_( vec2( .63, .97 ) ) ) * .5, smoothstep( .06, .30, up ) ); c = mix( c, dot( c, vec3( .2, .5, .3 ) ) * vec3( .86, .98, 1.18 ), .62 * uDark * smoothstep( .78, .52, v ) ); /* the lawn at night: gray blue, not turquoise */ return c * mix( .80, .92, uDark ); }`;
export const DAYS = { uLow: { value: 0 }, uSoft: { value: 0 }, uSkyT: { value: .92 }, uLp: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] }, uYard: { value: OPEN }, uYardB: { value: new T.Vector4(0, 0, 1, 1) }, uGnd: { value: new T.Color(.3, .3, .2) }, uLampO: { value: new T.Color(0, 0, 0) }, uEye: { value: new T.Vector4() }, uEyeD: { value: new T.Vector4(0, 0, -1, -999) }, uSunC: { value: new T.Color(1, .9, .7) }, uFar: { value: new T.Color(.3, .4, .2) }, uTime: { value: 0 }, uPane: { value: new T.Color(1.8, 1.7, 1.5) }, uDark: { value: 0 }, uSunIn: { value: new T.Vector3(-.6, .5, .5) }, uView: { value: BLANK.one } };
const via = (m, k) => ({ get value() { return (m.value.room || BLANK.map.room)[k]; }, set value(v) { } });
// for weak phones: no mirrored room, no relief, half the reads of the light grids, no shine around the windows
export const setLow = on => { DAYS.uLow.value = on ? 1 : 0; };
// light shared by everything in one place (inside a level, or outside). uMap brings all the other pictures of its room along
export const place = () => { const uMap = { value: BLANK.map }; return { uMap, uBox: { value: new T.Vector4(0, 0, 1, 1) }, uShade: { value: BLANK.one }, uOut: { value: new T.Color(.86, .90, .98) }, uKey: { value: new T.Color(.5, .47, .42) }, uKeyDir: { value: new T.Vector3(-.45, .62, .64).normalize() }, uCut: { value: new Float32Array(64).fill(99) }, uWall: via(uMap, 'wall'), uAir: via(uMap, 'air'), uEnv: via(uMap, 'env'), uCell: via(uMap, 'cell'), uPart: via(uMap, 'part'), uGrid: via(uMap, 'grid'), uStrip: via(uMap, 'strip'), ...DAYS }; };
// ---- the light as text for any standard material. ROOM_PARS behind <common>; ROOM_LIGHT instead of <aomap_fragment> (needs float ao_, vWp; #define OUTSIDE for the garden)
export const YARD_FN = `// outside: how much sky a place sees and from which side, light thrown back by the ground, lanterns and bright windows in the evening (worked out by yard() in ta_solve.js)
float lamp_ = 0.;   // how much of the light here comes from lamps (0..1): there things keep their colors at night
vec3 yardLight( vec3 p, vec3 n ) {
  vec2 uv = ( p.xz - uYardB.xy ) * uYardB.zw; float q = sqrt( clamp( ( p.y + .37 ) / 8.4, 0., 1. ) ) * 6.999, k = floor( q ), t = q - k; vec4 a = mix( texture( uYard, vec3( uv, k ) ), texture( uYard, vec3( uv, k + 1. ) ), t );
  float s = max( a.x + dot( a.yzw, n ), .02 ), f = dot( n, uKeyDir ) * .5 + .5; vec3 c = uOut * s * 1.05 + uGnd * ( .52 - .48 * n.y ) * ( .22 + 1.4 * a.x ) + uKey * f * f * a.x * 1.7;
  lamp_ = 0.; if ( uLampO.r > .001 ) { vec3 c0 = c; vec4 b = mix( texture( uYard, vec3( uv, k + 8. ) ), texture( uYard, vec3( uv, k + 9. ) ), t ); float l = length( b.yzw ) + 1e-5, m = min( l / max( b.x, 1e-5 ), .98 ), w = ( 1. - m ) / ( 1. + m ), e = 1. + 2. * m; c += uLampO * b.x * ( w + ( 1. - w ) * ( e + 1. ) * pow( .5 + .5 * dot( b.yzw, n ) / l, e ) );
    for ( int i = 0; i < 3; i ++ ) { vec3 v = uLp[ i ].xyz - p; float d2 = dot( v, v ); c += uLampO * uLp[ i ].w * max( dot( n, v ) / sqrt( d2 + .001 ) * .82 + .18, 0. ) / ( ( d2 + .09 ) * ( 1. + .10 * d2 ) ); } lamp_ = clamp( 1. - c0.g / max( c.g, 1e-4 ), 0., 1. ); }
  return c;
}`;
export const ROOM_PARS = `
precision highp sampler2DArray; uniform sampler2D uMap, uWall, uEnv, uCell; uniform sampler2DArray uAir; uniform vec4 uBox, uGrid, uStrip, uPart[ 16 ]; uniform vec3 uOut, uKey, uKeyDir, uPane, uGnd, uLampO; uniform float uDark, uLow, uSoft; uniform sampler2DArray uYard; uniform vec4 uYardB, uLp[ 3 ]; vec4 cell_ = vec4( 0. );
void cellAt( vec2 p ) { cell_ = floor( texelFetch( uCell, clamp( ivec2( floor( p * 4. ) ), ivec2( 0 ), textureSize( uCell, 0 ) - 1 ), 0 ) * 255. + .5 ); }
vec3 airLight( vec3 p, vec3 n ) {   // the grid of light: how much comes from everywhere, and from which side; never through a wall
  vec2 q = p.xz * 4., c = floor( q ), f = q - c; int w = int( cell_.g ); if ( ( w & 1 ) != 0 ) f.x = max( f.x, .5 ); if ( ( w & 2 ) != 0 ) f.x = min( f.x, .5 ); if ( ( w & 4 ) != 0 ) f.y = max( f.y, .5 ); if ( ( w & 8 ) != 0 ) f.y = min( f.y, .5 );
  vec2 uv = ( c + f ) / uGrid.xy; float y = clamp( ( p.y - uGrid.w ) / 2.7 * uGrid.z - .5, 0., uGrid.z - 1.01 ), k = floor( y ), t = y - k;
  vec4 r, g, b; if ( uLow > .5 ) { k = floor( y + .5 ); r = texture( uAir, vec3( uv, k ) ); g = texture( uAir, vec3( uv, k + uGrid.z ) ); b = texture( uAir, vec3( uv, k + 2. * uGrid.z ) ); }
  else { r = mix( texture( uAir, vec3( uv, k ) ), texture( uAir, vec3( uv, k + 1. ) ), t ); g = mix( texture( uAir, vec3( uv, k + uGrid.z ) ), texture( uAir, vec3( uv, k + 1. + uGrid.z ) ), t ); b = mix( texture( uAir, vec3( uv, k + 2. * uGrid.z ) ), texture( uAir, vec3( uv, k + 1. + 2. * uGrid.z ) ), t ); }
  vec3 a0 = max( vec3( r.x, g.x, b.x ), vec3( 1e-4 ) ), len = vec3( length( r.yzw ), length( g.yzw ), length( b.yzw ) ) + 1e-5, d = vec3( dot( r.yzw, n ), dot( g.yzw, n ), dot( b.yzw, n ) ) / len, m = min( len * .25 / a0, vec3( .92 ) ), a = ( 1. - m ) / ( 1. + m ), e = 1. + 2. * m;
  return a0 * ( a + ( 1. - a ) * ( e + 1. ) * pow( .5 + .5 * d, e ) );
}
vec2 fold_( vec3 d ) { d /= abs( d.x ) + abs( d.y ) + abs( d.z ); return d.y >= 0. ? d.xz : ( 1. - abs( d.zx ) ) * vec2( d.x >= 0. ? 1. : -1., d.z >= 0. ? 1. : -1. ); }
vec3 mirror_( vec3 p, vec3 r, float rough ) {   // what a shiny thing shows of its room
  if ( uLow > .5 ) return uOut * .5 * ( .7 + .5 * r.y );
  vec4 b = uPart[ int( min( cell_.r, 15. ) ) ]; vec3 lo = vec3( b.x, uGrid.w, b.y ), hi = vec3( b.z, uGrid.w + 2.7, b.w ), c = vec3( ( b.x + b.z ) * .5, uGrid.w + 1.25, ( b.y + b.w ) * .5 ); r += vec3( 1e-4 ); vec3 t = max( ( hi - p ) / r, ( lo - p ) / r ), d = p + r * max( min( min( t.x, t.y ), t.z ), 0. ) - c;
  vec2 u = ( ( fold_( d ) * .5 + .5 ) * 30. + 1. ) / 32.; float l = clamp( ( rough - .06 ) * 3.4, 0., 1.99 ), k = floor( l ); u.y = ( u.y + cell_.b ) / uStrip.w; return mix( texture( uEnv, vec2( ( u.x + k ) / 3., u.y ) ).rgb, texture( uEnv, vec2( ( u.x + k + 1. ) / 3., u.y ) ).rgb, l - k );
}
${YARD_FN}
vec3 cutLight() { return ( uOut + uKey * .8 ) * mix( .56, .16, uDark ) + dot( uLampO, vec3( .3333 ) ) * vec3( .36, .285, .21 ); }   // the cover of a wall that is cut off: one calm tone, whatever stands beside it
vec3 outLight( vec3 n ) { return uOut * ( .5 + .5 * n.y ) + uGnd * ( .5 - .5 * n.y ) + uKey * pow( dot( n, uKeyDir ) * .5 + .5, 2. ); }
vec3 outMirror( vec3 r, float rough ) { float u = smoothstep( -.12 - rough * .5, .10 + rough * .5, r.y ); return mix( uOut * vec3( .30, .33, .20 ), uOut * mix( vec3( 1.25, 1.18, 1.08 ), vec3( .80, .92, 1.12 ), clamp( r.y * 1.4, 0., 1. ) ), u ); }
vec2 gloss_( float rough, float nv ) { vec4 r = rough * vec4( -1., -.0275, -.572, .022 ) + vec4( 1., .0425, 1.04, -.04 ); float a = min( r.x * r.x, exp2( -9.28 * nv ) ) * r.x + r.y; return vec2( -1.04, 1.04 ) * a + r.zw; }`;
export const ROOM_END = `{ vec2 ab_ = gloss_( material.roughness, saturate( dot( n_, v_ ) ) ); reflectedLight.indirectDiffuse = material.diffuseContribution * l_ * ao_; reflectedLight.indirectSpecular = m_ * ( material.specularColorBlended * ab_.x + ab_.y ) * ao_ * clamp( dot( l_, vec3( .9 ) ), .12, 1. ); reflectedLight.directDiffuse *= .55 + .45 * ao_; }`;
export const ROOM_SEE = `vec3 n_ = normalize( ( vec4( normal, 0. ) * viewMatrix ).xyz ), v_ = normalize( cameraPosition - vWp ), r_ = reflect( - v_, n_ ), l_, m_;`;
export const ROOM_LIGHT = `${ROOM_SEE}
#ifdef OUTSIDE
l_ = yardLight( vWp + n_ * .12, n_ ); m_ = outMirror( r_, material.roughness ) * clamp( dot( l_, vec3( .5 ) ), .1, 1. );
#else
cellAt( vWp.xz ); l_ = airLight( vWp, n_ ); m_ = mirror_( vWp, r_, material.roughness );
#endif
${ROOM_END}`;
// ---- floors laid board by board: every board has its own piece of real grain, its own tone, a fine gap and a soft edge
const BOARDS = `
vec2 rnd_( vec2 c ) { uvec2 v = uvec2( ivec2( c ) + 65536 ); v = v * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; return vec2( v & 0xffffu ) / 65535.; }
vec4 boards_( int L, vec2 p, out vec2 tone, out float gap, out vec2 lean ) {
  float w = L == 0 ? .105 : L == 1 ? .175 : .09, len = L == 0 ? 1.4 : L == 1 ? 2.2 : .45; vec2 id, q, dx = dFdx( p ), dy = dFdy( p ); bool turn = false;
  if ( L == 2 ) { vec2 c = floor( p / w ), f = p / w - c; float d = mod( c.x - c.y, 10. ); if ( d < 5. ) { id = vec2( c.x - d, c.y ); q = vec2( d + f.x, f.y ) * w; } else { d = 9. - d; id = vec2( c.x + 700., c.y - d ); q = vec2( d + f.y, f.x ) * w; turn = true; dx = dx.yx; dy = dy.yx; } }
  else { float r = floor( p.y / w ), o = rnd_( vec2( r, 77. ) ).x * len, c = floor( ( p.x + o ) / len ); id = vec2( c, r ); q = vec2( p.x + o - c * len, p.y - r * w ); }
  vec2 k = rnd_( id ), k2 = rnd_( id + 311. ); tone = k; float a = min( q.y, w - q.y ), b = min( q.x, len - q.x ), d = min( a, b ), fw = max( length( dx ), length( dy ) ); gap = clamp( ( .0015 + fw * .6 - d ) / fw, 0., 1. ) * min( 1., .0030 / fw + .12 );
  float e = smoothstep( .007, .0, d ) * min( 1., .006 / fw ); lean = a < b ? vec2( 0., q.y < w * .5 ? -e : e ) : vec2( q.x < len * .5 ? -e : e, 0. ); if ( turn ) lean = lean.yx; float s = uM[ L ];
  vec4 t = textureGrad( uTex, vec3( vec2( q.x + k2.x * 9., q.y + k2.y * 9. ) / s, k.y < .34 ? 1. : k.y < .72 ? 0. : 2. ), dx / s, dy / s ); if ( turn ) t.gb = t.bg; return t;
}`;
// o.slots: colors come from uC (furniture), otherwise from the points. o.cut: the walls can sink. o.cloth: curtains
export function surface(L, o = {}) {
  const m = new T.MeshStandardMaterial({ roughness: .8, metalness: 0, side: o.side || T.FrontSide, transparent: !!o.transparent, envMapIntensity: 1 }), u = { ...L, uTex: { value: tex }, uM: { value: METERS }, uMean: { value: MEAN }, uBump: { value: BUMP }, uRough: { value: ROUGH } }; if (o.slots) u.uC = { value: Array.from({ length: 6 }, () => new T.Color(1, 1, 1)) }; u.uGlow = { value: 0 }; u.uTint = { value: new T.Vector4(1, 1, 1, 0) }; if (o.cloth) u.uHem = { value: o.cloth }; m.userData.u = u; m.defines = { ...m.defines, ...(o.slots ? { SLOTS: 1 } : {}), ...(o.cut ? { CUT: 1 } : {}), ...(o.outside ? { OUTSIDE: 1 } : {}), ...(o.fade ? { FADE: 1 } : {}), ...(o.cloth ? { CLOTH: 1 } : {}), ...(o.tree ? { TREE: 1 } : {}) }; if (o.fade) { u.uFade = { value: o.fade }; u.uFadeC = DAYS.uFar; }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aux; attribute vec4 col; varying vec4 vCol; varying vec4 vAux; varying vec2 vUvm; varying vec3 vWp; varying vec3 vWn; flat varying float vLay; attribute vec2 uvm;
      #ifdef CUT
      attribute vec2 cor; attribute vec2 lm; varying vec3 vCor; varying vec3 vLm; uniform float uCut[ 64 ]; uniform vec4 uStrip;
      #endif
      #ifdef CLOTH
      uniform float uHem[ 32 ];
      #endif
      #ifdef TREE
      attribute vec2 cor; uniform vec4 uEye, uEyeD;
      #endif
      #ifdef SLOTS
      uniform vec3 uC[ 6 ];
      #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vAux = aux; vUvm = uvm; vLay = floor( col.a * 255. + .5 );
      #ifdef SLOTS
      vCol = vec4( uC[ int( col.r * 255. + .5 ) ], 1. ); vCol.rgb *= .5 + col.g;
      #else
      vCol = vec4( pow( col.rgb, vec3( 2.2 ) ), 1. );
      #endif
      #ifdef TREE
      { float k = smoothstep( uEyeD.w - 1.2, uEyeD.w + 1.2, dot( vec3( cor.x, 1.5, cor.y ) - uEye.xyz, uEyeD.xyz ) ); transformed = k < .02 ? vec3( 0., -50., 0. ) : mix( vec3( cor.x, -.45, cor.y ), transformed, k ); }
      #endif
      #ifdef CUT
      vCor = vec3( cor, position.y );
      #ifdef CLOTH
      { float h = uHem[ int( lm.x + .5 ) ]; transformed.y = mix( h, lm.y, clamp( ( position.y - .015 ) / ( lm.y - .015 ), 0., 1. ) ); if ( uCut[ int( aux.y + .5 ) ] < 2.4 ) transformed = vec3( 0., -50., 0. ); }
      #else
      { int w = int( aux.y + .5 ); float c = uCut[ w ]; c = c < .6 ? mix( aux.x > 1.5 ? -.06 : .035, .6, clamp( ( c - .14 ) / .46, 0., 1. ) ) : c; if ( position.y > c ) transformed.y = c + ( position.y - c ) * .0016; /* what is cut off lies flat, but still in its order: the cover of the wall on top, so nothing flickers through it */ if ( c <= aux.z + .001 ) transformed = vec3( 0., -50., 0. ); }
      { float c = uCut[ int( aux.y + .5 ) ]; vLm = vec3( lm.x * uStrip.x, ( lm.y + clamp( transformed.y, .03, 2.67 ) * uStrip.z ) * uStrip.y, lm.x >= 0. ? 1. : objectNormal.y > .9 && position.y > c ? - clamp( ( 1.4 - c ) / .8, 0., 1. ) : abs( aux.z + 2. ) < .1 || position.y < -.005 && objectNormal.y > .9 ? -1. : 0. ); }
      #endif
      #endif`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      vWp = ( modelMatrix * vec4( transformed, 1. ) ).xyz; vWn = normalize( mat3( modelMatrix ) * objectNormal );`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${ROOM_PARS}
      uniform sampler2D uShade; uniform sampler2DArray uTex; uniform float uM[ 29 ], uMean[ 29 ], uBump[ 29 ], uRough[ 29 ], uGlow; uniform vec4 uTint, uFade; uniform vec3 uFadeC; varying vec4 vCol; varying vec4 vAux; varying vec2 vUvm; varying vec3 vWp; varying vec3 vWn; flat varying float vLay; vec4 tx; vec2 lean_ = vec2( 0. ); float gap_ = 0.;
      #ifdef CUT
      varying vec3 vCor; varying vec3 vLm;
      #endif
      #if defined( CUT ) || ( defined( OUTSIDE ) && ! defined( SLOTS ) )
      #define LAID
${BOARDS}
      #endif`)
      .replace('#include <color_fragment>', `int L = int( vLay + .5 ); float g_ = 1.;
      #ifdef LAID
      if ( L < 3 ) { vec2 k; tx = boards_( L, vUvm, k, gap_, lean_ ); g_ = tx.r / uMean[ L ]; diffuseColor.rgb = vCol.rgb * pow( vec3( g_ ), vec3( 1.5, 1.95, 2.4 ) ) * ( .80 + .36 * k.x ) * mix( vec3( 1.04, 1., .92 ), vec3( .97, 1., 1.07 ), k.y ) * mix( vec3( 1. ), vec3( .26, .20, .16 ), gap_ ); } else
      #endif
      { if ( L < 26 || L == 28 ) tx = texture( uTex, vec3( vUvm / uM[ L ], vLay ) ); else if ( L == 27 ) tx = texture( uTex, vec3( vUvm / uM[ 27 ], 14. ) ); else tx = vec4( 1., .502, .502, 1. ); g_ = tx.r / uMean[ L ]; diffuseColor.rgb = vCol.rgb * ( L == 13 ? pow( vec3( g_ ), vec3( 1.6, 2.1, 2.6 ) ) : vec3( pow( g_, 1.8 ) ) ); if ( L == 5 ) diffuseColor.rgb = mix( diffuseColor.rgb, vCol.rgb + max( .99 - g_, 0. ) * vec3( .86, .88, .90 ), smoothstep( .34, .12, dot( vCol.rgb, vec3( .3, .6, .1 ) ) ) ); /* dark stone has light veins */ if ( L == 20 ) { vec3 br = vCol.rgb * pow( vec3( g_ ), vec3( 1.5, 1.9, 2.0 ) ); br = mix( vec3( dot( br, vec3( .34, .40, .26 ) ) ), br, .78 ); diffuseColor.rgb = mix( br, vec3( .50, .435, .36 ), smoothstep( .955, .985, tx.r ) * .75 ); } }
      diffuseColor.rgb = mix( diffuseColor.rgb, uTint.rgb, uTint.a );`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vAux.w > 0. ? vAux.w : uRough[ L ]; roughnessFactor = clamp( roughnessFactor + ( 1. - g_ ) * .45 + gap_ * .4, .04, 1. );')
      .replace('#include <normal_fragment_maps>', `if ( uLow < .5 && L != 26 && L != 27 && uBump[ L ] > 0. ) { vec2 b = ( tx.gb - .502 ) * uBump[ L ] + lean_ * .55; vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition ); vec2 s0 = dFdx( vUvm ), s1 = dFdy( vUvm ); vec3 p1 = cross( q1, normal ), p0 = cross( normal, q0 ); vec3 Tt = p1 * s0.x + p0 * s1.x, Bt = p1 * s0.y + p0 * s1.y; float de = max( dot( Tt, Tt ), dot( Bt, Bt ) ); float sc = de == 0. ? 0. : inversesqrt( de ); normal = normalize( normal + ( Tt * b.x + Bt * b.y ) * sc * faceDirection ); }`)
      .replace('#include <lights_fragment_maps>', '')
      .replace('#include <aomap_fragment>', `float ao_ = clamp( vAux.x, 0., 1. ); ${ROOM_SEE}
      #ifdef OUTSIDE
      l_ = yardLight( vWp + vWn * .30, n_ ); if ( uSoft > 0. ) { float k = uSoft * smoothstep( .012, .004, abs( vWp.y + .004 ) ); if ( n_.y > .9 ) { l_ = mix( l_, cutLight() / mix( .84, .40, uDark ), k ); ao_ = mix( ao_, 1., k ); } reflectedLight.directDiffuse *= 1. - k; } m_ = outMirror( r_, material.roughness );
      #else
      bool ext_ = false;
      #ifdef CUT
      ext_ = vAux.x > 1.5; if ( ext_ ) { ao_ = vAux.x - 2.; l_ = yardLight( vWp + vWn * .30, n_ ); l_ = mix( l_, max( l_, outLight( n_ ) * .85 ), uSoft ); m_ = outMirror( r_, material.roughness ); }   // opened, there is no roof over it any more
      #endif
      if ( ! ext_ ) { cellAt( vWp.xz + vWn.xz * .09 ); m_ = mirror_( vWp, r_, material.roughness );
      #if defined( CUT ) && ! defined( CLOTH )
      reflectedLight.directDiffuse *= smoothstep( 2.70, 2.58, vCor.z );   // no sun over the edge where the ceiling would be
      if ( vLm.z > .99 ) { l_ = texture( uWall, vLm.xy ).rgb; ao_ *= ( 1. - .20 * exp( - max( vCor.x, 0. ) / .07 ) - .12 * exp( - max( vCor.x, 0. ) / .40 ) ) * ( 1. - .20 * exp( - max( vCor.y, 0. ) / .07 ) - .12 * exp( - max( vCor.y, 0. ) / .40 ) ) * ( 1. - .22 * exp( - vCor.z / .10 ) ) * ( 1. - .16 * exp( - ( 2.7 - vCor.z ) / .10 ) ); }
      else if ( vWn.y > .9 && vCor.z < .02 ) { l_ = texture( uMap, ( vWp.xz - uBox.xy ) * uBox.zw ).rgb; m_ = min( m_, l_ * mix( 9., 1.9, uDark ) + .01 ); ao_ *= texture( uShade, ( vWp.xz - uBox.xy ) * uBox.zw ).r; }
      else
      #endif
      l_ = airLight( vWp + vWn * .05, n_ ); }
      #if defined( CUT ) && ! defined( CLOTH )
      if ( vLm.z < 0. ) { float k = - vLm.z * uSoft; l_ = mix( l_, cutLight(), k ); ao_ = mix( ao_, vWn.y > .9 ? 1. : .84, k ); m_ = mix( m_, l_, k ); reflectedLight.directDiffuse *= 1. - k; }
      #endif
      #endif
      ${ROOM_END}
      #if defined( OUTSIDE ) && ! defined( SLOTS )
      if ( vAux.x > 4. ) { reflectedLight.directDiffuse = reflectedLight.indirectDiffuse = vec3( 0. ); if ( vAux.x < 12. ) totalEmissiveRadiance += vCol.rgb * ( uLampO * 2.4 + uOut * .30 ); else { vec2 q = vUvm; vec3 c = uOut * .055 + uLampO * ( .34 + .60 * exp( - dot( q - vec2( .1, .5 ), q - vec2( .1, .5 ) ) * 1.5 ) ); c = mix( c, uOut * .30 + uLampO * .50, smoothstep( .50, .56, abs( q.x ) + .05 * sin( q.y * 4. ) ) * ( .8 + .2 * sin( q.x * 40. ) ) ); totalEmissiveRadiance += c; reflectedLight.indirectSpecular = outMirror( r_, .1 ) * ( .07 + .8 * pow( 1. - max( dot( v_, n_ ), 0. ), 5. ) ); } }
      #endif
      #ifdef CLOTH
      totalEmissiveRadiance += uPane * vCol.rgb * vCor.x * ( .12 + .24 * vCor.y ) * ( .8 + .2 * g_ );
      #endif`)
      .replace('#include <opaque_fragment>', `outgoingLight += uTint.rgb * uGlow;\n#include <opaque_fragment>\n#if defined( OUTSIDE ) && ! defined( SLOTS )\ngl_FragColor.rgb *= mix( 1., mix( .84, .40, uDark ), uSoft );\n#endif\n#ifdef FADE\ngl_FragColor.rgb = mix( gl_FragColor.rgb, uFadeC, smoothstep( uFade.z, uFade.w, distance( vWp.xz, uFade.xy ) ) );\n#endif`);
  }; m.customProgramCacheKey = () => 'surf' + (o.slots ? 1 : 0) + (o.cut ? 1 : 0) + (o.outside ? 1 : 0) + (o.fade ? 1 : 0) + (o.cloth ? 1 : 0) + (o.tree ? 1 : 0); return m;
}
// the blurred garden behind the glass: a bright soft picture that moves a little against the frame, with a breath of the room mirrored in it
export function panes(L) {
  const u = { ...L }; return new T.ShaderMaterial({ uniforms: u, vertexShader: `attribute vec4 aux; attribute vec2 uvm; uniform float uCut[ 64 ]; varying vec2 vU; varying vec3 vWp, vN; void main() { vec3 p = position; float c = uCut[ int( aux.y + .5 ) ]; c = c < .6 ? mix( .035, .6, clamp( ( c - .14 ) / .46, 0., 1. ) ) : c; if ( p.y > c ) p.y = c; if ( c <= aux.z + .001 ) p = vec3( 0., -50., 0. ); vU = uvm; vN = normal; vec4 w = modelMatrix * vec4( p, 1. ); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${ROOM_PARS}\nuniform sampler2D uView; ${GARDEN} varying vec2 vU; varying vec3 vWp, vN; void main() { vec3 v = normalize( cameraPosition - vWp ), n = normalize( vN ); vec3 t = normalize( cross( vec3( 0., 1., 0. ), n ) ); vec2 e = vec2( dot( v, t ), v.y ) / max( dot( v, n ), .25 ); vec2 q = vec2( vU.x * .27 - e.x * .12, clamp( ( vU.y - .8 ) * .40 + .30 - e.y * .10, .02, .98 ) ); vec3 c = garden_( q ); float f = .05 + .5 * pow( 1. - max( dot( v, n ), 0. ), 4. ); cellAt( vWp.xz + n.xz * .3 ); c += mirror_( vWp, reflect( - v, n ), .1 ) * f; gl_FragColor = vec4( c, 1. );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
}
// windows seen from outside: a glimpse of a room with depth (walls, picture, a lamp that is on in the evening), curtains, the sky in the glass. uvm: meters from the middle, cor: half width and height
export function glassOut(L) {
  return new T.ShaderMaterial({ uniforms: { ...L }, vertexShader: `attribute vec4 aux; attribute vec2 uvm, cor; uniform float uCut[ 64 ]; varying vec2 vU, vH; varying vec3 vWp, vN; varying vec2 vL; void main() { vec3 p = position; float c = uCut[ int( aux.y + .5 ) ]; c = c < .6 ? mix( .035, .6, clamp( ( c - .14 ) / .46, 0., 1. ) ) : c; if ( p.y > c ) p.y = c; if ( c <= aux.z + .001 ) p = vec3( 0., -50., 0. ); vU = uvm; vH = cor; vL = vec2( p.y, aux.y ); vN = normal; vec4 w = modelMatrix * vec4( p, 1. ); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${ROOM_PARS}\nuniform vec3 uSunC, uSunIn, uFar; varying vec2 vU, vH; varying vec3 vWp, vN; varying vec2 vL;
      void main() { vec3 v = normalize( vWp - cameraPosition ), n = normalize( vN ), t = vec3( n.z, 0., - n.x ), r = reflect( v, n ), d = vec3( dot( v, t ), v.y, max( - dot( v, n ), .03 ) ), p = vec3( vU.x, vL.x, 0. ); float h = fract( sin( vL.y * 91.7 ) * 4373.5 ), bx = vH.x + .9;
        vec3 s = vec3( ( ( d.x > 0. ? bx : - bx ) - p.x ) / d.x, ( ( d.y > 0. ? 2.7 : 0. ) - p.y ) / d.y, 3.4 / d.z ); float q = min( s.x, min( s.y, s.z ) ); vec3 e = p + d * q, c = mix( vec3( .66, .55, .40 ), vec3( .56, .55, .44 ), h );
        if ( q == s.y ) c = d.y > 0. ? vec3( .74, .68, .58 ) : vec3( .27, .155, .085 ); else if ( q == s.z ) { vec2 k = abs( e.xy - vec2( ( h - .5 ) * 1.8, 1.6 ) ); float bd = step( abs( e.x + ( h - .5 ) * 1.6 ), .95 ); if ( bd > .5 && e.y < .82 ) c = mix( vec3( .20, .115, .062 ), vec3( .30, .18, .10 ), step( .035, abs( fract( e.x * 1.6 + h ) - .5 ) ) ) * ( e.y > .78 ? 1.35 : 1. ); else if ( max( k.x / .46, k.y / .33 ) < 1. ) c = max( k.x / .40, k.y / .27 ) < 1. ? mix( vec3( .16, .20, .20 ), vec3( .42, .36, .26 ), smoothstep( 1.4, 1.75, e.y ) ) : vec3( .10, .06, .035 ); }
        { vec3 m = vec3( bx - abs( e.x ), min( e.y, 2.7 - e.y ), 3.4 - e.z ); float a = q == s.x ? min( m.y, m.z ) : q == s.y ? min( m.x, m.z ) : min( m.x, m.y ); c *= .52 + .48 * smoothstep( 0., .9, a ); }
        vec3 lp = vec3( ( h - .5 ) * 1.3 * vH.x, 1.45, 2.1 ), w = lp - p; float ld = distance( e, lp ), al = dot( w, d ), of = length( w - d * al ); vec3 o = c * ( uOut * ( .15 * exp( - e.z * .5 ) + .04 ) + uLampO * ( .34 + 2.3 / ( 1. + ld * ld * 1.8 ) ) ) + uLampO * ( exp( - of * of * 70. ) * 2.2 + exp( - of * 4.5 ) * .45 );
        float cx = abs( vU.x ) / vH.x, wv = vU.x * 52. + sin( vU.y * 2.5 + vU.x * 9. ) * .5, cu = smoothstep( .0, .015, cx - .70 - .035 * sin( vU.y * 2.6 + h * 6. ) ); vec3 cl = vec3( .86, .79, .68 ) * ( uOut * .34 + uLampO * ( .42 + .35 * exp( - of * 2. ) ) ) * ( .74 + .26 * sin( wv ) ); o = mix( o, cl, cu );
        float f = .055 + .80 * pow( 1. - max( - dot( v, n ), 0. ), 5. ); vec3 m = mix( uFar * .75, outMirror( r, .05 ), smoothstep( .02, .22, r.y + .035 * sin( r.x * 19. ) + .02 * sin( r.x * 47. ) ) ); o = o * ( 1. - f ) + m * f * 1.25 + uSunC * pow( max( dot( r, uSunIn ), 0. ), 500. ) * 1.2;
        gl_FragColor = vec4( o, 1. );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}
// the soft shine around a bright window, laid over frame, curtain and wall like in a photograph. uvm: meters from the middle, cor: half the size of the window
export function shine(L) {
  return new T.ShaderMaterial({ uniforms: { ...L }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute vec4 aux; attribute vec2 uvm, cor; uniform float uCut[ 64 ], uLow; varying vec2 vU, vH; varying vec3 vWp, vN; void main() { vec3 p = position; if ( uLow > .5 || uCut[ int( aux.y + .5 ) ] < 2.3 ) p = vec3( 0., -50., 0. ); vU = uvm; vH = cor; vN = normal; vec4 w = modelMatrix * vec4( p, 1. ); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uPane; varying vec2 vU, vH; varying vec3 vWp, vN; void main() { vec2 q = abs( vU ) - vH; float d = length( max( q, vec2( 0. ) ) ) - min( max( q.x, q.y ), 0. ) * -.0; float g = exp( - d * d / .045 ) * .55 + exp( - d / .24 ) * .45; vec2 e = smoothstep( vec2( .62 ), vec2( .30 ), q ); float f = smoothstep( .05, .5, dot( normalize( cameraPosition - vWp ), normalize( vN ) ) ); gl_FragColor = vec4( pow( clamp( uPane * vec3( .105, .092, .074 ) * g * e.x * e.y * f, 0., 1. ), vec3( .8 ) ), 1. ); }` });
}
// people and other things with an own material get the same room light. amb: { value: Color (light where they stand), place: the place() they are in, or null outside }
export function roomLit(m, amb, key) {
  if (m.userData.lit || !m.isMeshStandardMaterial) return m; m.userData.lit = 1; const f = m.onBeforeCompile, k = m.customProgramCacheKey, base = place(), U = {}; for (const n of ['uMap', 'uAir', 'uEnv', 'uCell', 'uPart', 'uGrid', 'uStrip', 'uWall', 'uBox']) U[n] = { get value() { return (amb.place || base)[n].value; }, set value(v) { } };
  m.onBeforeCompile = (s, r) => { f.call(m, s, r); Object.assign(s.uniforms, U, { uAmb: amb, uFade: amb.fade || { value: 1 }, uIn: { get value() { return amb.place ? 1 : 0; }, set value(v) { } }, uOut: key.uOut || base.uOut, uKey: key.uKey, uKeyDir: key.uKeyDir, uPane: DAYS.uPane, uDark: DAYS.uDark, uLow: DAYS.uLow, uGnd: DAYS.uGnd, uLampO: DAYS.uLampO, uYard: DAYS.uYard, uYardB: DAYS.uYardB });
    if (!/varying vec3 vWp/.test(s.vertexShader)) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = ( modelMatrix * vec4( transformed, 1. ) ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${ROOM_PARS}\n${/varying vec3 vWp/.test(s.fragmentShader) ? '' : 'varying vec3 vWp;'} uniform vec3 uAmb; uniform float uIn, uFade;`).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif ( uFade < .999 && fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( .06711056, .00583715 ) ) ) ) >= uFade ) discard;').replace('#include <lights_fragment_maps>', '').replace('#include <aomap_fragment>', `#include <aomap_fragment>\n{ float ao_ = 1.; ${ROOM_SEE} if ( uIn > .5 ) { cellAt( vWp.xz ); l_ = airLight( vWp, n_ ); m_ = mirror_( vWp, r_, material.roughness ); } else { l_ = yardLight( vWp, n_ ); m_ = outMirror( r_, material.roughness ); } ${ROOM_END} }`); }; m.customProgramCacheKey = () => 'lit3' + k.call(m); return m;
}
// ---- a pile of faces: position, normal, uv in meters, color + layer, aux (shade, wall, foot, rough), corner distances
export const hex = c => { if (typeof c !== 'string') return c; const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export class Pile {
  constructor(n = 256) { this.count = 0; this.t = 0; this.room = n; this.p = new Float32Array(n * 3); this.n = new Float32Array(n * 3); this.u = new Float32Array(n * 2); this.c = new Uint8Array(n * 4); this.a = new Float32Array(n * 4); this.k = new Float32Array(n * 2); this.m = new Float32Array(n * 2); this.i = new Uint32Array(n * 2); }
  // room for so many more corners
  need(v) { if (this.count + v <= this.room) return; this.room = Math.max(this.room * 2, this.count + v); for (const [k, w] of [['p', 3], ['n', 3], ['u', 2], ['c', 4], ['a', 4], ['k', 2], ['m', 2], ['i', 2]]) { const old = this[k], x = this[k] = new old.constructor(Math.max(old.length, this.room * w)); x.set(old); } }
  corner(p, n, u, c, a, k, m) { this.need(1); const q = this.count++; this.p.set(p, q * 3); this.n.set(n, q * 3); this.u.set(u, q * 2); this.c.set(c, q * 4); this.a.set(a, q * 4); this.k.set(k, q * 2); this.m.set(m, q * 2); }
  tri(a, b, c) { if (this.t + 3 > this.i.length) { const x = new Uint32Array(this.i.length * 2); x.set(this.i); this.i = x; } this.i[this.t++] = a; this.i[this.t++] = b; this.i[this.t++] = c; }
  // four corners against the clock when seen from outside
  quad(P, uv, o = {}) {
    const m = P.length, b = this.count; this.need(m); const A = P[0], B = P[1], D = P[m - 1]; let nx, ny, nz; if (o.n) { nx = o.n[0]; ny = o.n[1]; nz = o.n[2]; } else { const e = B[0] - A[0], f = B[1] - A[1], g = B[2] - A[2], h = D[0] - A[0], i = D[1] - A[1], j = D[2] - A[2]; nx = f * j - g * i; ny = g * h - e * j; nz = e * i - f * h; } const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
    const c = hex(o.c || '#ffffff'), L = LAY[o.l || 'plain'], ao = o.ao ?? 1, many = Array.isArray(ao), w = o.w || 0, bb = o.b ?? -9, r = o.r || 0, ext = o.ext ? 2 : 0;
    for (let j = 0, q = b; j < m; j++, q++) { const v = P[j], q2 = q * 2, q3 = q * 3, q4 = q * 4; this.p[q3] = v[0]; this.p[q3 + 1] = v[1]; this.p[q3 + 2] = v[2]; if (o.N) { const g = o.N[j]; this.n[q3] = g[0]; this.n[q3 + 1] = g[1]; this.n[q3 + 2] = g[2]; } else { this.n[q3] = nx; this.n[q3 + 1] = ny; this.n[q3 + 2] = nz; } if (uv) { this.u[q2] = uv[j][0]; this.u[q2 + 1] = uv[j][1]; } this.c[q4] = c[0]; this.c[q4 + 1] = c[1]; this.c[q4 + 2] = c[2]; this.c[q4 + 3] = L; this.a[q4] = ext + (many ? ao[j] : ao); this.a[q4 + 1] = w; this.a[q4 + 2] = bb; this.a[q4 + 3] = r; if (o.k) { this.k[q2] = o.k[j][0]; this.k[q2 + 1] = o.k[j][1]; } else this.k[q2] = this.k[q2 + 1] = 9; if (o.m) { this.m[q2] = o.m[j][0]; this.m[q2 + 1] = o.m[j][1]; } else this.m[q2] = -1; }
    const I = this.i, t = this.t; I[t] = b; I[t + 1] = b + 1; I[t + 2] = b + 2; if (m === 3) this.t += 3; else { I[t + 3] = b; I[t + 4] = b + 2; I[t + 5] = b + 3; this.t += 6; } this.count += m;
  }
  // a box from corner to corner; f: which sides (x X y Y z Z, capitals = the far side)
  box(x0, y0, z0, x1, y1, z1, o = {}) { const f = o.f || 'xXyYzZ', s = o.su ?? 1; if (f.includes('Z')) this.quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[x0, -y0], [x1, -y0], [x1, -y1], [x0, -y1]], o); if (f.includes('z')) this.quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [[-x1, -y0], [-x0, -y0], [-x0, -y1], [-x1, -y1]], o); if (f.includes('X')) this.quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [[-z1, -y0], [-z0, -y0], [-z0, -y1], [-z1, -y1]], o); if (f.includes('x')) this.quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [[z0, -y0], [z1, -y0], [z1, -y1], [z0, -y1]], o); if (f.includes('Y')) this.quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], o); if (f.includes('y')) this.quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], o); }
  geometry() { const g = new T.BufferGeometry(), n = this.count, F = (k, a, w, u) => g.setAttribute(k, new T.BufferAttribute(a.slice(0, n * w), w, !!u)); F('position', this.p, 3); F('normal', this.n, 3); F('uvm', this.u, 2); F('col', this.c, 4, true); F('aux', this.a, 4); F('cor', this.k, 2); F('lm', this.m, 2); g.setIndex(new T.BufferAttribute(n > 65535 ? this.i.slice(0, this.t) : new Uint16Array(this.i.subarray(0, this.t)), 1)); return g; }
}
