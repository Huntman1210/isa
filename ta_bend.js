// ta_bend.js  joints that stay round. The usual way to bend skin takes the middle between two bones, so a bent knee, elbow or finger caves in and leaves a spike.
// Here every point of the skin turns around the joint it belongs to (cor) by the middle turn of its bones, and keeps its distance from it. round(geometry, joints, parents) once, then bends(material).
import * as T from './ta_three.js';
const C = T.ShaderChunk, HEAD = `
#ifdef USE_ROUND
attribute vec3 cor;
mat3 turnOf( mat3 m ) { for ( int i = 0; i < 3; i ++ ) { mat3 c = mat3( cross( m[ 1 ], m[ 2 ] ), cross( m[ 2 ], m[ 0 ] ), cross( m[ 0 ], m[ 1 ] ) ); m = .5 * ( m + c / max( dot( m[ 0 ], c[ 0 ] ), 1e-4 ) ); } return m; }
#endif
`;
if (!C.skinning_vertex.includes('USE_ROUND')) {
  C.skinning_pars_vertex += HEAD;
  C.skinnormal_vertex = C.skinnormal_vertex.replace(/objectNormal = vec4\( skinMatrix \* vec4\( objectNormal, 0\.0 \) \)\.xyz;/, m => `\n#ifdef USE_ROUND\n\tobjectNormal = turnOf( mat3( skinMatrix ) ) * objectNormal;\n#else\n\t${m}\n#endif\n`);
  C.skinning_vertex = `
#if defined( USE_SKINNING ) && defined( USE_ROUND )
	{ mat4 bm = bindMatrixInverse * ( skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW ) * bindMatrix; transformed = ( bm * vec4( cor, 1. ) ).xyz + turnOf( mat3( bm ) ) * ( transformed - cor ); }
#else
${C.skinning_vertex}
#endif
`;
}
export const works = /USE_ROUND/.test(C.skinnormal_vertex);
const ss = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export function round(geo, J, par) {
  const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, p = geo.attributes.position, n = p.count, o = new Float32Array(n * 3), kept = new Map(), up = i => { const l = [i]; while (par[i] >= 0) l.push(i = par[i]); return l; };
  // the joint between two bones: the one of the lower bone; between two arms or legs of the same bone the middle of both
  const joint = (a, b) => { const k = a < b ? a * 999 + b : b * 999 + a; let j = kept.get(k); if (j) return j; const A = up(a), B = up(b), at = i => [J[i * 3], J[i * 3 + 1], J[i * 3 + 2]]; if (B.includes(a)) j = at(b); else if (A.includes(b)) j = at(a); else { const c = A.find(x => B.includes(x)), x = at(A[A.indexOf(c) - 1]), y = at(B[B.indexOf(c) - 1]); j = x.map((v, i) => (v + y[i]) / 2); } kept.set(k, j); return j; };
  const b = [0, 0, 0, 0], w = [0, 0, 0, 0], g = ['getX', 'getY', 'getZ', 'getW'];
  for (let i = 0; i < n; i++) { let s = 0, x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { b[k] = si[g[k]](i); w[k] = sw[g[k]](i); } for (let k = 1; k < 4; k++) for (let l = 0; l < k; l++) { const f = w[k] * w[l]; if (f < 1e-6 || b[k] === b[l]) continue; const j = joint(b[k], b[l]); s += f; x += j[0] * f; y += j[1] * f; z += j[2] * f; }
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), f = s ? ss(0, .06, s) : 0; o[i * 3] = f ? px + (x / s - px) * f : px; o[i * 3 + 1] = f ? py + (y / s - py) * f : py; o[i * 3 + 2] = f ? pz + (z / s - pz) * f : pz; }
  geo.setAttribute('cor', new T.BufferAttribute(o, 3)); return geo; }
export const bends = m => { if (m) { m.defines = { ...m.defines, USE_ROUND: '' }; m.needsUpdate = true; } return m; };
