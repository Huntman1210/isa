// ta_look.js  the picture: renderer, film colors, soft shadow edges. One warm, soft look for everything
import * as T from './ta_three.js'; import { DAYS, BEHIND } from './ta_surface.js';
// the film: soft shoulder (bright things run warm into white and never burn out), a little contrast in the dark, warm lights and slightly cooler deep shadows. The same for every material, no extra pass
const FILM = `vec3 CustomToneMapping( vec3 c ) {
  c = max( c, vec3( 0. ) ) * toneMappingExposure; float l = dot( c, vec3( .25, .65, .10 ) ); c = mix( c, vec3( l ), .40 * smoothstep( .5, 3., l ) );
  c = 1. - exp( -1.62 * pow( c, vec3( 1.13 ) ) ); l = dot( c, vec3( .25, .65, .10 ) );
  c = mix( vec3( l ), c, 1.05 ); c *= mix( vec3( .985, .995, 1.03 ), vec3( 1.018, 1.0, .965 ), smoothstep( .02, .55, l ) ); return clamp( c + vec3( .0035, .0028, .0030 ), 0., 1. );
}`;
// shadow edges: an even soft edge five spots wide, without grain
const SOFT = `vec2 sz_ = shadowMapSize, uv_ = shadowCoord.xy * sz_, b_ = floor( uv_ + .5 ), f_ = uv_ + .5 - b_; b_ -= .5; vec2 w0 = 4. - 3. * f_, w2 = 1. + 3. * f_, o0 = ( 3. - 2. * f_ ) / w0 - 2., o1 = ( 3. + f_ ) / 7., o2 = f_ / w2 + 2.; float z_ = shadowCoord.z;
  #define SH_( X, Y ) texture( shadowMap, vec3( ( b_ + vec2( X, Y ) ) / sz_, z_ ) )
  shadow = ( w0.x * w0.y * SH_( o0.x, o0.y ) + 7. * w0.y * SH_( o1.x, o0.y ) + w2.x * w0.y * SH_( o2.x, o0.y ) + w0.x * 7. * SH_( o0.x, o1.y ) + 49. * SH_( o1.x, o1.y ) + w2.x * 7. * SH_( o2.x, o1.y ) + w0.x * w2.y * SH_( o0.x, o2.y ) + 7. * w2.y * SH_( o1.x, o2.y ) + w2.x * w2.y * SH_( o2.x, o2.y ) ) / 144.;`;
{ const C = T.ShaderChunk, a = C.tonemapping_pars_fragment; C.tonemapping_pars_fragment = a.replace(/vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/, FILM); if (C.tonemapping_pars_fragment === a) console.warn('film colors not found'); const s = C.shadowmap_pars_fragment, i = s.indexOf('float phi = interleavedGradientNoise( gl_FragCoord.xy )'), j = s.indexOf(') * 0.2;', i); if (i > 0 && j > 0) C.shadowmap_pars_fragment = s.slice(0, i) + SOFT + s.slice(j + 8); else console.warn('soft shadow not found'); }
export function renderer(canvas, o = {}) {
  const r = new T.WebGLRenderer({ canvas, antialias: o.aa !== false, alpha: !!o.alpha, powerPreference: 'high-performance', stencil: false }); r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.CustomToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; return r;
}
// the light that comes from everywhere: a soft room with a big window, painted once into a small picture around the scene
export function roomLight(r, o = {}) {
  const s = new T.Scene(), box = (w, h, d, x, y, z, c, k = 1) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); s.add(m); return m; };
  const sky = o.sky || '#dfe9f5', wall = o.wall || '#f1e6d8', floor = o.floor || '#c9a27c', k = o.k ?? 1;
  box(20, .1, 20, 0, 6, 0, sky, 1.25 * k); box(20, .1, 20, 0, -6, 0, floor, .62 * k); box(.1, 12, 20, -10, 0, 0, wall, .85 * k); box(.1, 12, 20, 10, 0, 0, wall, .85 * k); box(20, 12, .1, 0, 0, -10, wall, .8 * k); box(20, 12, .1, 0, 0, 10, wall, .9 * k);
  box(5, 5, .1, -4.5, 2.4, 9.8, '#fff6e6', 6 * k); box(3.4, 4.4, .1, 6, 2, 9.8, '#eaf2ff', 3 * k); box(.1, 4, 5, 9.8, 2.5, 0, '#fff', 2.2 * k); box(5, .1, 5, 0, 5.8, 2, '#fffaf0', 2.4 * k);
  const p = new T.PMREMGenerator(r), t = p.fromScene(s, .035, .1, 60, { size: 64 }); p.dispose(); s.traverse(q => { if (q.isMesh) { q.geometry.dispose(); q.material.dispose(); } }); return t.texture;
}
// ---- the garden a little out of focus, the house sharp, like a photograph of a doll's house. Everything of the garden lies on layer 1 (T.Object3D.layers), house, furniture and people on layer 0.
// const view = softView(r); view.draw(scene, cam, { at, out, low })
export function softView(r) {
  const opt = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, A = new T.WebGLRenderTarget(4, 4, { ...opt, samples: 4 }), B = new T.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false }), C = new T.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false }), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), v2 = new T.Vector2(); for (const t of [A, B, C]) t.texture.generateMipmaps = false;
  const vs = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4( position.xy, 1., 1. ); }', quad = new T.PlaneGeometry(2, 2), blur = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { a: { value: null }, d: { value: new T.Vector2() } }, vertexShader: vs, fragmentShader: 'varying vec2 vU; uniform sampler2D a; uniform vec2 d; vec3 g( vec2 o ) { return min( texture2D( a, vU + o ).rgb, vec3( 6. ) ); } void main() { gl_FragColor = vec4( g( vec2( 0. ) ) * .1964 + ( g( d * 1.411 ) + g( - d * 1.411 ) ) * .2969 + ( g( d * 3.294 ) + g( - d * 3.294 ) ) * .0945 + ( g( d * 5.176 ) + g( - d * 5.176 ) ) * .0104, 1. ); }' }),
    show = new T.ShaderMaterial({ depthWrite: false, uniforms: { a: { value: null }, uK: { value: 1 }, uM: { value: new T.Matrix4() }, uView: DAYS.uView, uPane: DAYS.uPane, uDark: DAYS.uDark }, vertexShader: 'varying vec2 vU; varying vec3 vD; uniform mat4 uM; void main() { vU = uv; vec4 p = uM * vec4( position.xy, 1., 1. ); vD = p.xyz / p.w - cameraPosition; gl_Position = vec4( position.xy, 1., 1. ); }',
      // the painted garden behind the opened house turns with the camera
      fragmentShader: `varying vec2 vU; varying vec3 vD; uniform sampler2D a, uView; uniform vec3 uPane; uniform float uK, uDark; ${BEHIND}
void main() { vec3 d = normalize( vD ); vec3 c = behind_( d );
  if ( uK < 1. ) c = mix( texture2D( a, vU ).rgb, c, uK ); gl_FragColor = vec4( c, 1. );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const q = new T.Mesh(quad, blur); q.frustumCulled = false; const s2 = new T.Scene(); s2.add(q); const pass = (m, tex, to) => { q.material = m; m.uniforms.a.value = tex; r.setRenderTarget(to); r.render(s2, flat); };
  // shadows need the house and the garden at the same time: a small helper at the end of the scene opens all layers once the list of what to paint is ready
  const all = new T.Object3D(); all.isLOD = true; all.autoUpdate = true; all.update = c => { c.layers.enableAll(); }; all.layers.enableAll();
  // the painted garden is the last solid thing of the picture and lies as far away as possible: it is only painted where neither house nor lawn covers it
  const back = new T.Mesh(quad, show); back.frustumCulled = false; back.renderOrder = 9; back.raycast = () => {}; back.layers.enableAll(); all.add(back);
  // o: { at: { x, y, z } what the camera looks at, out: the house is seen from outside, low: simple phones, soft: 0..1 to force it }. Trees between the eye and the room step aside
  let soft = -1, was = null, mode = null, yard = null; const fwd = new T.Vector3();
  const V = { calls: 0, triangles: 0, draw(scene, cam, o = {}) { const ca = r.getClearAlpha(); r.setClearAlpha(1); try { return paint(scene, cam, o); } finally { r.setClearAlpha(ca); } }, dispose() { for (const t of [A, B, C, quad, blur, show]) t.dispose(); all.removeFromParent(); } }; return V;   // the picture starts solid: the sky comes last, and leaves leave it as they find it
  function paint(scene, cam, o) { if (typeof o === 'number') o = { soft: o, out: !o };
    if (all.parent !== scene || scene.children[scene.children.length - 1] !== all) scene.add(all); if (was !== scene.children.length) { was = scene.children.length; scene.traverse(q => { if (q.isLight) q.layers.enableAll(); }); }
    cam.getWorldDirection(fwd); const at = o.at || { x: 0, y: 0, z: 0 }, far = (at.x - cam.position.x) * fwd.x + (at.y - cam.position.y) * fwd.y + (at.z - cam.position.z) * fwd.z; DAYS.uEye.value.set(cam.position.x, cam.position.y, cam.position.z, 0); DAYS.uEyeD.value.set(fwd.x, fwd.y, fwd.z, o.out ? Math.min(9, far * .45) : far + 2.2);
    let top = yard; while (top && top.parent) top = top.parent; if (top !== scene) { yard = null; mode = null; scene.traverse(q => { if (q.userData.trees) yard = q; }); }
    if (yard && mode !== !!o.out) { mode = !!o.out; for (const m of yard.userData.trees) m.castShadow = mode; r.shadowMap.needsUpdate = true; } if (yard && yard.userData.front) for (const m of yard.userData.front) m.visible = !!o.out;   // pots, window boxes and ivy only belong to the view from outside
    const want = o.soft ?? (o.out ? 0 : 1); soft = soft < 0 || o.low ? want : Math.abs(want - soft) < .02 ? want : soft + (want - soft) * .16; const k = soft; DAYS.uSoft.value = k; V.moving = soft !== want; if (yard && yard.userData.skirt) yard.userData.skirt.visible = k >= .01;
    back.visible = false; if (k < .01) { cam.layers.enableAll(); r.render(scene, cam); V.calls = r.info.render.calls; V.triangles = r.info.render.triangles; return V.moving; }
    // inside, the garden is a painted one; only on the way in or out the real one is needed as well
    let calls = 0, tri = 0; if (k < 1) { r.getDrawingBufferSize(v2); const w = Math.max(8, Math.round(v2.x / 3)), h = Math.max(8, Math.round(v2.y / 3)), bw = Math.max(4, w >> 1), bh = Math.max(4, h >> 1); if (A.width !== w || A.height !== h) { A.setSize(w, h); B.setSize(bw, bh); C.setSize(bw, bh); }
      cam.layers.set(1); r.setRenderTarget(A); r.clear(); r.render(scene, cam); calls = r.info.render.calls + 5; tri = r.info.render.triangles; const d = blur.uniforms.d.value, s = bh / 260 * k; d.set(.5 / w, .5 / h); pass(blur, A.texture, C); for (const q of [s, s * 1.6]) { d.set(q / bw, 0); pass(blur, C.texture, B); d.set(0, q / bh); pass(blur, B.texture, C); } }
    show.uniforms.uK.value = k * k * (3 - 2 * k); show.uniforms.a.value = C.texture; show.uniforms.uM.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); back.visible = true; cam.layers.set(0); r.setRenderTarget(null); r.render(scene, cam); V.calls = calls + r.info.render.calls; V.triangles = tri + r.info.render.triangles; cam.layers.enableAll(); return V.moving;
  }
}
