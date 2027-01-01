// bd_table.js  the long wooden table that Akin!, Tamis! and Biyahe! share: my eye, the light, the wood with the brass way, folded cards, pieces, dice, coins, the candle, and how one picture comes about. three.js r188.
// A board (bd_stage.js) puts things down for every picture: table.begin(), then put(...) of the makers it needs, then table.shoot().
import * as T from './bd_three.js';
export { T };
export const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), mod = (a, n) => ((a % n) + n) % n, smooth = (a, b, x) => ease(clamp((x - a) / (b - a)));
export const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), v4 = (x = 0, y = 0, z = 0, w = 0) => new T.Vector4(x, y, z, w);

// ---------------------------------------------------------------- files (three tries each: the phone may be on weak internet)
let V = '?1'; export const version = v => { V = '?' + v; };
const again = async (f, n = 0) => { try { return await f(n); } catch (e) { if (n > 2) throw e; await new Promise(r => setTimeout(r, 400 * (n + 1))); return again(f, n + 1); } };
const get = f => again(n => fetch('art/' + f + V + (n ? '.' + n : '')).then(r => { if (!r.ok) throw Error(f); return r; }));
export const json = f => get(f).then(r => r.json()), bin = async f => { const b = await get(f).then(r => r.arrayBuffer()), h = new Uint8Array(b, 0, 2); return h[0] === 31 && h[1] === 139 ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; };   // the big ones come pressed
export const REPEAT = { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping }, FLAT = { generateMipmaps: false, minFilter: T.LinearFilter };
const image = f => again(n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'art/' + f + '.webp' + V + (n ? '.' + n : ''); }));
export const picture = async (f, o = {}) => Object.assign(new T.Texture(await image(f)), { colorSpace: T.NoColorSpace, flipY: false, anisotropy: 4, needsUpdate: true }, o);
export async function greys(names, o) {   // two or three grey pictures become the colours of one
    const P = await Promise.all(names.map(image)), w = P[0].width, h = P[0].height, pad = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }, [sum, g] = pad(), [one, k] = pad();
    g.globalCompositeOperation = 'lighter'; P.forEach((p, i) => { k.globalCompositeOperation = 'copy'; k.drawImage(p, 0, 0); k.globalCompositeOperation = 'multiply'; k.fillStyle = ['#f00', '#0f0', '#00f'][i]; k.fillRect(0, 0, w, h); g.drawImage(one, 0, 0); });
    return Object.assign(new T.Texture(sum), { colorSpace: T.NoColorSpace, flipY: false, anisotropy: 4, needsUpdate: true }, o);
}

// ---------------------------------------------------------------- my eye: I sit at the table, 60 cm over the wood, 78 cm behind my piece. x across, y up, z towards me; the place I look from stands at z = 0
export const EYE = { h: .60, back: .78, tilt: 25 * Math.PI / 180, follow: .6, x: 0, s: 0 };   // x: how far to the side; s: how far along the table
const CP = Math.cos(EYE.tilt), SP = Math.sin(EYE.tilt), NEAR = .1, FAR = 20;
export const page = { w: 0, h: 0, k: 1, focal: 800, cy: 0, dpr: 1, lift: 0 };
export const cam = Object.assign(new T.PerspectiveCamera(), { matrixAutoUpdate: false });
export function px(p) { const Y = p[1] - EYE.h, q = EYE.back - p[2], d = q * CP - Y * SP; return [page.w / 2 + page.focal * (p[0] - EYE.x) / d, page.cy - page.focal * (Y * CP + q * SP) / d, page.focal / d]; }   // a point of the table in the picture, and how many dots a meter is there
export function ground(X, Y) { const dx = (X - page.w / 2) / page.focal, dy = (page.cy - Y) / page.focal, t = EYE.h / Math.max(.02, SP - dy * CP); return [EYE.x + t * dx, EYE.back - t * (CP + dy * SP)]; }   // the point of the table under a dot of the picture
function setLens() {   // the picture of the small phone (393 x 735) is the measure; a taller page shows a little more above and below
    const { w, h, focal } = page, cy = page.cy, e = cam.projectionMatrix.elements; e.fill(0); e[0] = 2 * focal / w; e[5] = 2 * focal / h; e[9] = -(1 - 2 * cy / h); e[10] = -(FAR + NEAR) / (FAR - NEAR); e[11] = -1; e[14] = -2 * FAR * NEAR / (FAR - NEAR);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
}
function lookThere() {
    cam.matrixWorldInverse.fromArray([1, 0, 0, 0, 0, CP, SP, 0, 0, -SP, CP, 0, -EYE.x, -EYE.h * CP + EYE.back * SP, -EYE.h * SP - EYE.back * CP, 1]); cam.matrix.copy(cam.matrixWorldInverse).invert(); cam.matrixWorld.copy(cam.matrix); cam.updateMatrixWorld(true);
    U.uEye.value.set(EYE.x, EYE.h, EYE.back); U.uCS.value = EYE.s;
}

// ---------------------------------------------------------------- the light. One unit = a white paper 10 cm from a flame
export const LIGHT = {
    flame: [1., .50, .155], power: 11.5, height: .046,       // the candle that stands near me: its colour, how strong, how high it burns
    lamp: [1.42, 1.03, .66], from: [-.50, .66, .56],         // the quiet lamp behind my left shoulder: it shows the form of everything
    night: [.060, .066, .080], paper: .30                   // the last light of a far window; what a card keeps in the shadow
};
const nl = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
export const U = {   // what all shaders know
    uFlip: { value: 1 }, uTime: { value: 0 }, uRes: { value: new T.Vector2() }, uEye: { value: v3() }, uCS: { value: 0 }, uNight: { value: v3(...LIGHT.night) },
    uFp: { value: [v4(0, .046, 99, 0), v4(0, .046, 99, 0)] }, uFc: { value: [v3(), v3()] },   // the two candles: where, and how bright
    uLd: { value: v3(...nl(LIGHT.from)) }, uLc: { value: v3(...LIGHT.lamp) }, uSA: { value: new T.Matrix4() }, uSB: { value: new T.Matrix4() }, tSA: { value: null }, tSB: { value: null },   // the lamp; where the candle and the lamp throw shadows
    uLM: { value: null }, uMir: { value: null }, tRoom: { value: null }, tVen: { value: null }, uRW: { value: 1 }
};
export const REACH = { x: .56, a: -1., b: 4.2 };   // the part of the table whose light is reckoned
const VERT = `precision highp float; uniform float uFlip,uTime,uCS; uniform vec3 uEye; uniform vec2 uRes;
vec4 seen(vec3 p){ p.y*=uFlip; return projectionMatrix*viewMatrix*vec4(p,1.); }
`;
const FILM = `vec3 film(vec3 c){ c=max(c,0.); return min(c*(1.+c*.07)/(1.+c),1.); }
vec3 unfilm(vec3 y){ y=min(y,.985); vec3 b=1.-y; return (sqrt(b*b+.28*y)-b)/.14; }
`;
const FRAG = `precision highp float; precision highp sampler2DShadow; uniform float uFlip,uTime,uCS,uRW; uniform vec3 uEye,uNight,uLd,uLc; uniform vec2 uRes; uniform vec4 uFp[2]; uniform vec3 uFc[2]; uniform mat4 uSA,uSB; uniform sampler2D uLM,tRoom,tVen; uniform sampler2DShadow tSA,tSB;
${FILM}vec3 rich(vec3 c,float k){ float m=max(max(c.r,c.g),max(c.b,1e-4)); vec3 a=pow(film(c),vec3(.4545)),b=pow(min(c/m*(m*(1.+m*.07)/(1.+m)),1.),vec3(.4545)); return unfilm(pow(mix(a,b,k),vec3(2.2))); }   // bright coloured glass keeps its colour
float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
float fall(float z){ return 1./(1.+max(0.,-z)*.42); }
float turn_(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832; }
float shadeA(vec3 p){ vec4 q=uSA*vec4(p,1.); if(q.w<.03) return 1.; vec3 c=q.xyz/q.w*.5+.5; if(c.x<.004||c.x>.996||c.y<.004||c.y>.996||c.z>1.) return 1.; float a=turn_(),s=0.; for(int i=0;i<8;i++){ float k=sqrt((float(i)+.5)/8.),b=a+float(i)*2.39996; s+=textureLod(tSA,vec3(c.xy+vec2(.0042,.0130)*k*vec2(cos(b),sin(b)),c.z-.0006),0.); } return s*.125; }   // the candle is hidden by what stands before it
float shadeB(vec3 p){ vec3 c=(uSB*vec4(p,1.)).xyz*.5+.5; if(c.x<.004||c.x>.996||c.y<.004||c.y>.996) return 1.; float a=turn_(),s=0.; for(int i=0;i<8;i++){ float k=sqrt((float(i)+.5)/8.),b=a+float(i)*2.39996; s+=textureLod(tSB,vec3(c.xy+vec2(.0052,.0040)*k*vec2(cos(b),sin(b)),c.z-.0010),0.); } return s*.125; }   // and so is the lamp
vec3 candle(vec3 p,vec3 n,float wrap){ vec3 o=vec3(0.); for(int i=0;i<2;i++){ vec3 d=uFp[i].xyz-p; float r=dot(d,d)+.0009; o+=uFc[i]*.01/r*max(0.,(dot(n,d)/sqrt(r)+wrap)/(1.+wrap)); } return o; }
vec3 shine(vec3 p,vec3 r,float s){ vec3 o=vec3(0.); for(int i=0;i<2;i++){ vec3 d=uFp[i].xyz-p; float l=length(d),a=.030/max(l,.034),t=acos(clamp(dot(r,d)/l,-1.,1.)),e=max(0.,t-a*.55),v=s*s+a*a*.12; o+=uFc[i]*a*a/(a*a+s*s*2.)*exp(-e*e/(2.*v)); } return o; }   // the flames in something polished
float turned(vec3 T,vec3 v,vec3 p){ vec3 h=normalize(uLd-v),c=normalize(normalize(uFp[0].xyz-p)-v); float a=dot(T,h),b=dot(T,c); return pow(max(0.,1.-a*a),9.)*.8+pow(max(0.,1.-b*b),9.)*.7; }   // metal turned on a lathe shines in two opposite fans
vec4 lit(vec2 xz){ return texture2D(uLM,vec2(xz.x/${REACH.x}*.5+.5,(-xz.y-(${REACH.a.toFixed(1)}))/${(REACH.b - REACH.a).toFixed(1)})); }
float room(vec3 d){ float u=atan(-d.z,-d.x)/6.2831853+.5,v=.5-asin(clamp(d.y,-1.,1.))/3.1415927; return pow(texture2D(tRoom,vec2(u,v)).r,2.2)*uRW; }
const vec3 WINDOW=vec3(-.72,.42,-.55);
const vec3 WOOD[5]=vec3[5](vec3(.088,.047,.027),vec3(.470,.264,.100),vec3(.310,.086,.035),vec3(.78,.645,.445),vec3(.020,.0155,.0130));   // walnut, oak, cherry, maple, black
vec3 wood(int k,vec2 u,float tone){ vec2 q=u*vec2(2.,4.),a=dFdx(q)*vec2(1.,.25),b=dFdy(q)*vec2(1.,.25); float l=float(k==4?0:k),g=textureGrad(tVen,vec2(q.x,(l+clamp(fract(q.y),.002,.998))*.25),a,b).r; vec3 c=WOOD[k]; return c*mix(vec3(.50,.44,.38),vec3(1.46,1.53,1.60),g)*(.84+.32*tone); }   // a real veneer in its own size, in the colour of its wood
vec3 metal(vec3 f,vec3 p,vec3 n,vec3 v,float ro,float sA,float sB){   // brass and steel, turned and brushed
 vec3 r=reflect(v,n); float cs=clamp(-dot(v,n),0.,1.),sch=pow(1.-cs,5.),l=max(0.,dot(r,uLd)); f+=(1.-f)*sch*.6;
 vec3 low=vec3(.050,.024,.011)*(1.2+5.*min(vec3(1.),candle(vec3(p.x,0.,p.z)+r*.05,vec3(0.,1.,0.),.2))),high=vec3(.20,.150,.105)*(.35+.65*smoothstep(-.1,.9,r.y))+vec3(.9,.95,1.1)*min(room(r),2.)*.07;
 return rich(f*(shine(p,r,ro)*2.4*sA+uLc*(pow(l,10.)*1.5+pow(l,60.)*3.)*sB*fall(p.z)+mix(low,high,smoothstep(-.22,.20,r.y))*fall(p.z)+(candle(p,n,.3)*.16*sA+uLc*.10*max(0.,dot(n,uLd))*sB)),.75); }
`;

// ---------------------------------------------------------------- how things are drawn
export const scene = new T.Scene(), lightScene = new T.Scene(), shadeScene = new T.Scene();   // the table as one sees it; its light from above; what throws shadows
export const INTO = { transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }, SUM = { ...INTO, blendDst: T.OneFactor, depthWrite: false };
export const material = (vs, fs, uniforms = {}, o = {}) => new T.ShaderMaterial({ uniforms: { ...U, ...uniforms }, vertexShader: VERT + vs, fragmentShader: FRAG + fs, side: T.DoubleSide, ...o });
export const add = (geometry, m, order = 0, to = scene) => { const x = Object.assign(new T.Mesh(geometry, m), { frustumCulled: false, renderOrder: order, matrixAutoUpdate: false }); x.layers.mask = 3; to.add(x); return x; };
export const attr = (a, n, ...o) => new T.BufferAttribute(a, n, ...o);
export function quad(x0 = 0, x1 = 1, y0 = 0, y1 = 1) { const g = new T.BufferGeometry(); g.setAttribute('position', attr(new Float32Array([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0]), 3)); g.setIndex(attr(new Uint16Array([0, 1, 2, 0, 2, 3]), 1)); return g; }
export function many(shape, most, per) {   // one shape drawn many times in one go. put(...) adds one, done() sends them off
    const g = new T.InstancedBufferGeometry(), I = {}, twins = []; let c = 0; for (const k in shape.attributes) g.setAttribute(k, shape.attributes[k]); if (shape.index) g.setIndex(shape.index);
    for (const k in per) { I[k] = new T.InstancedBufferAttribute(new Float32Array(most * per[k]), per[k]); I[k].setUsage(35048); g.setAttribute(k, I[k]); } g.instanceCount = 0;
    return { g, twin(s) { const h = new T.InstancedBufferGeometry(); h.setAttribute('position', s.attributes.position); h.setIndex(s.index); for (const k in I) h.setAttribute(k, I[k]); h.instanceCount = 0; twins.push(h); return h; },   // the same things in a plainer shape, for their shadows
        put(...L) { if (c >= most) return; let j = 0; for (const k in per) I[k].array.set(L[j++], c * per[k]); c++; }, done() { for (const h of [g, ...twins]) h.instanceCount = c; c = 0; for (const k in I) I[k].needsUpdate = true; } };
}
function plain(P, rows = 16, n = 12) {   // the outline of a turned piece: for every height and every side how far it reaches out. 360 triangles instead of 3000, its shadow is the same
    let hi = 0; for (let i = 1; i < P.length; i += 3) hi = Math.max(hi, P[i]); const R = new Float32Array((rows + 1) * n), Q = [], I = []; for (let i = 0; i < P.length; i += 3) { const k = Math.round(P[i + 1] / hi * rows), a = mod(Math.round(Math.atan2(P[i], P[i + 2]) / TAU * n), n), j = k * n + a; R[j] = Math.max(R[j], Math.hypot(P[i], P[i + 2])); }
    for (let k = 0; k <= rows; k++) for (let a = 0; a < n; a++) { const r = R[k * n + a] || Math.max(R[k * n + (a + 1) % n], R[k * n + (a + n - 1) % n], k ? R[(k - 1) * n + a] * .8 : 0); Q.push(r * Math.sin(a / n * TAU), k / rows * hi, r * Math.cos(a / n * TAU)); if (k < rows) { const p = k * n + a, q = k * n + (a + 1) % n; I.push(p, q, q + n, p, q + n, p + n); } } const g = new T.BufferGeometry(); g.setAttribute('position', attr(new Float32Array(Q), 3)); g.setIndex(I); return g;
}
const uLP = { value: new T.Matrix4() };   // the light whose shadows are being drawn
export const shade = (g, decl, where, uniforms = {}) => add(g, new T.ShaderMaterial({ uniforms: { ...uniforms, uLP }, side: T.DoubleSide, colorWrite: false, vertexShader: `precision highp float; uniform mat4 uLP; ${decl} void main(){ vec3 p; ${where} gl_Position=uLP*vec4(p,1.); }`, fragmentShader: 'precision highp float; void main(){ gl_FragColor=vec4(1.); }' }), 0, shadeScene);   // the same thing once more, for its shadow

// ---------------------------------------------------------------- how one picture comes about: shadows, the light on the wood, what the waxed wood mirrors, the table itself, and last the focus of an eye and the tone of film
const SHARP_TO = 1.86, SOFT = 7.;   // sharp up to here, in meters from my eye (the third place); how soft the far end is, in dots of the small phone
const sheet = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o });
function shadowSheet(w, h) { const d = new T.DepthTexture(w, h, 1014), t = new T.WebGLRenderTarget(w, h, { depthTexture: d, generateMipmaps: false }); d.compareFunction = 515; d.minFilter = d.magFilter = T.LinearFilter; return t; }
function lensA(f, yaw) {   // from the candle one sees nearly half the round: the shop beside it, the way, my piece
    const n = .02, F = 3.2, tx = 3.5, ty = 1.35, c = Math.cos(yaw), s = Math.sin(yaw); return new T.Matrix4().set(1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, 0, 0, -(F + n) / (F - n), -2 * F * n / (F - n), 0, 0, -1, 0).multiply(new T.Matrix4().set(c, 0, s, -f[0] * c - f[2] * s, 0, 1, 0, -f[1], -s, 0, c, f[0] * s - f[2] * c, 0, 0, 0, 1));
}
function lensB() {   // from the lamp one sees the near part of the table, without perspective
    const f = nl(LIGHT.from), r = nl([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]], c = [0, 0, -.74], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sx = .98, sy = .92, sz = 1.6;
    return new T.Matrix4().set(r[0] / sx, r[1] / sx, r[2] / sx, -dot(r, c) / sx, u[0] / sy, u[1] / sy, u[2] / sy, -dot(u, c) / sy, -f[0] / sz, -f[1] / sz, -f[2] / sz, dot(f, c) / sz, 0, 0, 0, 1);
}
export function camera(canvas) {
    page.w = 0;   // after the graphics chip dropped out every sheet gets its size anew

    const ren = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); ren.outputColorSpace = T.LinearSRGBColorSpace; ren.toneMapping = T.NoToneMapping; ren.autoClear = false; ren.info.autoReset = false;
    const light = sheet({ depthBuffer: false }), mirror = sheet({ generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), sharp = sheet({ samples: 4, depthTexture: new T.DepthTexture(4, 4) }), small = sheet({ depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), soft = sheet({ depthBuffer: false }), sa = shadowSheet(2048, 800), sb = shadowSheet(1400, 1400); light.setSize(448, 1664);
    U.uLM.value = light.texture; U.uMir.value = mirror.texture; U.tSA.value = sa.depthTexture; U.tSB.value = sb.depthTexture; U.uSB.value.copy(lensB());
    const own = { tA: { value: sharp.texture }, tD: { value: sharp.depthTexture }, tS: { value: small.texture }, tB: { value: soft.texture }, uDot: { value: new T.Vector2() }, uSoft: { value: 1 }, uTime: U.uTime };
    const step = fs => { const s = new T.Scene(), m = Object.assign(new T.Mesh(quad(-1, 1, -1, 1), new T.ShaderMaterial({ uniforms: own, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vQ; void main(){ vQ=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `precision highp float; varying vec2 vQ; uniform sampler2D tA,tD,tS,tB; uniform vec2 uDot; uniform float uSoft,uTime; ${FILM}
float away(vec2 q){ return 4./(20.1-(texture2D(tD,q).r*2.-1.)*19.9); }
float blur(vec2 q,float a){ return uSoft*max(0.,${(1 / SHARP_TO).toFixed(4)}-1./away(q))*mix(.07,1.,a); }   // how wide a point is drawn out; words (a = 0) hardly
${fs}` })), { frustumCulled: false }); s.add(m); return s; };
    const shrink = step('void main(){ vec4 c=texture2D(tA,vQ); gl_FragColor=vec4(min(c.rgb,9.),blur(vQ,step(.97,c.a))*.5); }'),
        gather = step('void main(){ vec4 c=texture2D(tS,vQ); float R=c.a; vec4 o=vec4(c.rgb,1.); if(R>.3) for(int i=1;i<26;i++){ float r=sqrt(float(i)/25.)*R,a=float(i)*2.39996; vec4 t=texture2D(tS,vQ+vec2(cos(a),sin(a))*r*uDot*2.); float w=smoothstep(r-1.1,r+.4,t.a)*smoothstep(.45,.75,t.a/R); o+=vec4(t.rgb*w,w); } gl_FragColor=vec4(o.rgb/o.a,1.); }'),   // nothing sharp in front runs into what is soft behind it
        last = step(`vec3 eye(vec2 q){ return pow(film(texture2D(tA,q).rgb),vec3(.4545)); }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
void main(){ vec4 a=texture2D(tA,vQ); vec3 c=pow(film(a.rgb),vec3(.4545));
if(a.a>.5){ float m=lum(c),p=lum(eye(vQ+uDot*vec2(-.5,-.5))),q=lum(eye(vQ+uDot*vec2(.5,-.5))),r=lum(eye(vQ+uDot*vec2(-.5,.5))),s=lum(eye(vQ+uDot*vec2(.5,.5))),lo=min(m,min(min(p,q),min(r,s))),hi=max(m,max(max(p,q),max(r,s)));   /* edges are smoothed in the finished picture: before that the candle is so bright that it wins at every edge */
if(hi-lo>max(.05,hi*.12)){ vec2 d=vec2((r+s)-(p+q),(p+r)-(q+s)); d=clamp(d/(min(abs(d.x),abs(d.y))+max((p+q+r+s)*.03,.008)),-6.,6.)*uDot; vec3 e=.5*(eye(vQ-d/6.)+eye(vQ+d/6.)),f=.5*e+.25*(eye(vQ-d*.5)+eye(vQ+d*.5)); float l=lum(f); c=l<lo||l>hi?e:f; } }
float w=smoothstep(.5,1.7,blur(vQ,a.a)); if(w>0.) c=mix(c,pow(film(texture2D(tB,vQ).rgb),vec3(.4545)),w); gl_FragColor=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/255.,1.); }`);
    return {
        ren,
        fit(w, h, d, lift = 0) {   // true when the page has another size; lift: how far the picture goes up because the buttons below are high
            const k = Math.min(w / 393, h / 735 * 1.12); page.cy = 367.5 * k + (h - 735 * k) * .5 - lift; page.lift = lift; const other = w !== page.w || h !== page.h || d !== page.dpr; if (other) {
                const W = Math.round(w * d), H = Math.round(h * d); Object.assign(page, { w, h, k, focal: 800 * k, dpr: d }); ren.setPixelRatio(d); ren.setSize(w, h, false); U.uRes.value.set(W, H); own.uDot.value.set(1 / W, 1 / H); own.uSoft.value = SOFT * k * d; mirror.setSize(W >> 1, H >> 1); sharp.setSize(W, H); small.setSize(W >> 1, H >> 1); soft.setSize(W >> 1, H >> 1);
            } setLens(); return other;
        },
        look: lookThere,
        shoot(onlyAbove, moved = true) {   // onlyAbove: the table and the room, which a mirror does not show. moved: false when only the flames breathe: then shadows and mirror are still right
            // sees: layer 1 is in the mirror and on the table, layer 2 only on the table; of the shadows layer 1 is thrown by the candle, layer 2 by the lamp
            ren.info.reset(); ren.setClearColor(0, 0); const to = (t, s, sees = 3) => { ren.setRenderTarget(t); ren.clear(); cam.layers.mask = sees; ren.render(s, cam); }; const f = U.uFp.value[0]; if (moved) { U.uSA.value.copy(lensA([f.x, f.y + .004, f.z], f.x > 0 ? -.75 : .75));
            uLP.value.copy(U.uSA.value); to(sa, shadeScene, 1); uLP.value.copy(U.uSB.value); to(sb, shadeScene, 2);
            ren.setClearColor(0, 1); to(light, lightScene); ren.setClearColor(0, 0); for (const m of onlyAbove) m.visible = false; U.uFlip.value = -1; to(mirror, scene, 1); U.uFlip.value = 1; for (const m of onlyAbove) m.visible = true; }
            ren.setClearColor(0, 0); to(sharp, scene); to(small, shrink); to(soft, gather); to(null, last);
        }
    };
}

// ---------------------------------------------------------------- the light on the wood that is not the candle's and not the lamp's: what falls out of lit windows, and the dark ring where something stands
const DOWN = `vec4 down(vec2 p){ return vec4(p.x/${REACH.x},(-p.y-(${REACH.a.toFixed(1)}))/${(REACH.b - REACH.a).toFixed(1)}*2.-1.,0.,1.); }
`;   // the table seen from straight above
export function tableLight(tPlots, [cols, rows], span) {
    const BOTH = { ...SUM, depthTest: false, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.SrcAlphaFactor };   // colours are added, the fourth channel (how open the wood lies) is multiplied
    const plots = many(quad(-.5, .5, -.5, .5), 30, { aAt: 4, aK: 4, aC: 3 }), rings = many(quad(-1, 1, -1, 1), 90, { aAt: 4, aK: 4 });
    add(plots.g, material(DOWN + `attribute vec4 aAt,aK; attribute vec3 aC; varying vec2 vT,vE; varying vec3 vC; varying float vK; void main(){ vec2 q=position.xy*${span.toFixed(3)},w=aAt.xy+vec2(q.x*aAt.z+q.y*aAt.w,-q.x*aAt.w+q.y*aAt.z); vE=position.xy*2.; vT=(vec2(mod(aK.x,${cols}.),floor(aK.x/${cols}.))+vec2(position.x*aK.y,position.y)*.985+.5)/vec2(${cols}.,${rows}.); vC=aC; vK=aK.z; gl_Position=down(w); }`,
        `uniform sampler2D tPlots; varying vec2 vT,vE; varying vec3 vC; varying float vK; void main(){ vec2 t=texture2D(tPlots,vT).rg,e=smoothstep(vec2(1.),vec2(.55),abs(vE)); float f=e.x*e.y; gl_FragColor=vec4(vC*t.y*t.y*3.*f,mix(1.,mix(1.,t.x*1.04,f),vK)); }`, { tPlots: { value: tPlots } }, BOTH), 0, lightScene);
    add(rings.g, material(DOWN + `attribute vec4 aAt,aK; varying vec2 vQ; varying vec4 vK; void main(){ vec2 h=aK.xy+aK.z,q=position.xy*h; vQ=q; vK=aK; gl_Position=down(aAt.xy+vec2(q.x*aAt.z+q.y*aAt.w,-q.x*aAt.w+q.y*aAt.z)); }`,
        `varying vec2 vQ; varying vec4 vK; void main(){ vec2 e=max(vec2(0.),abs(vQ)-vK.xy); float k=vK.w*smoothstep(1.,0.,length(e)/vK.z); gl_FragColor=vec4(0.,0.,0.,1.-k*k*(vK.w<0.?-1.:1.)); }`, {}, BOTH), 1, lightScene);
    return {
        plot: (x, z, turn, { tile, mirror = 1, dark = 1, glow = [0, 0, 0] }) => plots.put([x, z, Math.cos(turn), Math.sin(turn)], [tile, mirror, dark, 0], glow),
        ring: (x, z, a, b, soft, dark = .8, turn = 0) => rings.put([x, z, Math.cos(turn), Math.sin(turn)], [a, b, soft, dark]),   // where a card, a piece or a coin touches the wood: half its width, half its depth, how soft
        done() { plots.done(); rings.done(); }
    };
}

// ---------------------------------------------------------------- the wood with the brass way let into it
export const ROUND = .036, LINE = .0028, ARM = .0021;   // a flat brass round for every place; the line; the short arm that ties each round to its one thing
const BACK = [[.03, -.08], [0, 0], [-.080, .062], [-.126, .110], [-.156, .162], [-.215, .205], [-.32, .225]];   // behind me the way turns to the left and runs out along the lower edge, its rounds closer together: so one sees who comes after me
export function behind(u) {   // the place u steps behind the one where I am: x, z, how wide its round is
    const i = clamp(Math.floor(u), 0, 3), f = u - i, [a, b, c, d] = BACK.slice(i, i + 4), g = k => b[k] + .5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + f * (3 * (b[k] - c[k]) + d[k] - a[k]))); return [g(0), g(1), mix(ROUND, .0215, smooth(0, .8, u)) * (1 - smooth(3.1, 3.6, u))];
}
export function tableTop({ tTab, tGrain, tText, woodScale, step, way, count, tags }) {
    const HW = .50, P = [], I = [], X = [-HW - .006, -HW + .002, HW - .002, HW + .006], Y = [-.006, 0, 0, -.006], Z = [1.1, .2, -.5, -1.4, -3, -6, -14];
    for (const z of Z) X.forEach((x, i) => P.push(x, Y[i], z)); for (let a = 0; a < Z.length - 1; a++) for (let b = 0; b < 3; b++) { const o = a * 4 + b; I.push(o, o + 1, o + 5, o, o + 5, o + 4); }
    const g = new T.BufferGeometry(); g.setAttribute('position', attr(new Float32Array(P), 3)); g.setIndex(I); const fours = L => Array.from({ length: L.length / 4 }, (_, i) => v4(...L.slice(i * 4, i * 4 + 4)));
    const uRear = { value: Array.from({ length: 10 }, () => new T.Vector2(9, 9)) }, uBehind = { value: Array.from({ length: 4 }, () => v3(9, 9, 1)) }, uWay = { value: fours(way) }, uArm = { value: Array.from({ length: count / 2 }, () => v4()) }, uTag = { value: Array.from({ length: 4 }, () => v4(0, 99, 0, 0)) }, uBig = { value: [1, 1, 1, 1] }, uFm = { value: [v4(9, 9, 1, 0), v4(9, 9, 1, 0)] }, n = count;
    const top = add(g, material(`varying vec3 vP; void main(){ vP=position; gl_Position=seen(position); }`, `uniform sampler2D tTab,tGrain,uMir,tText; uniform float uTS; uniform vec4 uWay[${way.length / 4}],uArm[${count / 2}],uTag[4],uFm[2]; uniform vec2 uRear[10]; uniform vec3 uBehind[4]; uniform float uBig[4]; varying vec3 vP;

float at(float i){ int k=int(mod(i+.5,${way.length}.)); return uWay[k/4][k%4]; }
vec2 arm(float i){ int k=int(mod(i+.5,${n}.)); vec4 a=uArm[k/2]; return k%2==0?a.xy:a.zw; }
float way(float s){ float t=s/${(step / 10).toFixed(4)},i=floor(t),f=t-i,a=at(i-1.),b=at(i),c=at(i+1.),d=at(i+2.); return b+.5*f*(c-a+f*(2.*a-5.*b+4.*c-d+f*(3.*(b-c)+d-a))); }
vec2 mid;
vec2 inlay(vec2 q,float s){   // how far to the edge of the brass, and how far to the middle of the next round
 float sl=(way(s+.005)-way(s-.005))*100.,l=q.y<0.?abs(q.x-way(s))/sqrt(1.+sl*sl)-${LINE.toFixed(4)}:9.,k=floor(s/${step.toFixed(2)}+.5),r=9.; mid=vec2(1.,0.); if(uCS-k*${step.toFixed(2)}<.0005){ mid=vec2(q.x-way(k*${step.toFixed(2)}),k*${step.toFixed(2)}-s); r=length(mid); }
 if(q.y>-.04&&q.y<.34){ for(int i=0;i<9;i++){ vec2 a=uRear[i],d=uRear[i+1]-a,p=q-a; l=min(l,length(p-d*clamp(dot(p,d)/max(dot(d,d),1e-7),0.,1.))-.0024); } for(int i=0;i<4;i++){ vec2 e=(q-uBehind[i].xy)*${ROUND.toFixed(3)}/max(uBehind[i].z,1e-4); float d=length(e); if(d<r){ r=d; mid=e; } } }   // behind me
 for(int i=0;i<4;i++) if(uTag[i].z>.5){ vec2 e=abs(q-uTag[i].xy)-vec2(.046,.022)*uBig[i]; l=max(l,-max(e.x,e.y)); }   // the line stops before a word
 for(int i=-1;i<2;i++){ float j=k+float(i),z=j*${step.toFixed(2)}; if(uCS-z>.0005) continue; vec2 a=vec2(way(z),z),b=a+arm(j),p=vec2(q.x,s)-a,d=b-a; l=min(l,length(p-d*clamp(dot(p,d)/dot(d,d),0.,1.))-${ARM.toFixed(4)}); }
 return vec2(min(l,r-${ROUND.toFixed(3)}),r); }
vec3 word(vec2 q){ vec3 o=vec3(0.); for(int i=0;i<4;i++) if(uTag[i].z>.01){ vec2 e=(q-uTag[i].xy)/(vec2(.028,.042)*uBig[i]); if(abs(e.x)<1.9&&abs(e.y)<.6){ float k=uTag[i].z*texture2D(tText,vec2(uTag[i].w+e.x*${tags.em},${tags.y}+e.y*${tags.emY})).r; o+=vec3(k,i==1?k:0.,i>1?k:0.); } } return o; }   // how much metal, and which
void main(){ vec3 p=vP; float s=uCS-p.z,b=clamp(floor((p.x+.5)/.2),0.,4.),f=(p.x+.5)/.2-b; vec2 o=b<.5?vec2(.03,.21):b<1.5?vec2(.66,.55):b<2.5?vec2(.19,.83):b<3.5?vec2(.415,.12):vec2(.83,.40);   // five boards, each another piece of the photographed table
 vec2 uv=vec2(o.x+(mod(b,2.)<.5?f:1.-f)*.1333,o.y+s/1.5); vec3 c=pow(texture2D(tTab,uv).rgb,vec3(2.2))*uTS; vec2 g=texture2D(tGrain,uv).rg; float hx=texture2D(tGrain,uv+vec2(.0008,0.)).g-g.y;
 vec3 v=normalize(p-uEye); float d=length(p-uEye),j=min(f,1.-f)*.2; j=b<.5&&f<.5||b>3.5&&f>.5?1.:j; float seam=1.-.70*smoothstep(.0011,.0003,j)*smoothstep(3.,1.,d),tone=.82+.36*hash(vec2(b,3.));
 vec2 in_=inlay(p.xz,s); vec3 wd=word(p.xz); float aa=min(fwidth(in_.x),.01)*.75+1e-5,m_=max(smoothstep(aa,-aa,in_.x),wd.x),glue=smoothstep(.0030+aa,.0006,in_.x)*(1.-m_);
 vec3 n=normalize(vec3(-hx*.16*smoothstep(3.2,.9,d)*(1.-m_)+(f-.5)*.006,1.,0.)); float edge=smoothstep(.4960,.5045,abs(p.x)); n=normalize(mix(n,vec3(sign(p.x),.55,0.),edge)); vec3 r=reflect(v,n); float cs=clamp(-dot(v,n),0.,1.),fr=.045+.955*pow(1.-cs,5.);
 float ro=clamp(.22+g.x*.60,.16,.65),sA=shadeA(p+vec3(0.,.0012,0.)),sB=shadeB(p); vec4 M=lit(p.xz); vec3 warm=candle(p,n,.0)*sA,L=(warm*mix(1.,M.a,.55)+uLc*.46*fall(p.z)*max(0.,dot(n,uLd))*sB*mix(1.,M.a,.75)+uNight*fall(p.z)*M.a+M.rgb);
 vec3 o_=c*tone*seam*L*(1.-.75*glue);
 vec2 q=gl_FragCoord.xy/uRes; float m=1./d; q.x+=n.x*.018*m; float len=(.050+.16*ro)*m; vec4 a=vec4(0.); float ws=0.; for(int i=0;i<9;i++){ float t=(float(i)-2.6)/3.4,w=exp(-t*t*.9); a+=textureLod(uMir,q+vec2(0.,t*len),3.2+abs(t)*1.1)*w; ws+=w; } a/=ws;   // waxed, not polished: what stands on the table is only a long soft streak
 vec3 streak=vec3(0.); float gr=.72+.55*smoothstep(.30,.72,g.y); for(int i=0;i<2;i++){ vec2 e=(gl_FragCoord.xy/uRes-uFm[i].xy)*uFm[i].zw; streak+=uFc[i]*exp(-e.x*e.x/(.000045+.0009*max(0.,-e.y))-(e.y>0.?e.y*e.y/.0002:e.y*e.y/.0052))*gr; }   // the flame itself: one long streak towards me
 float gl=(1.02-ro)*seam,wn=max(0.,dot(r,normalize(vec3(-.40,.27,-.88)))),lp=pow(max(0.,dot(r,uLd)),14.); vec3 sky=vec3(.82,.92,1.08)*(.003+.12*pow(wn,16.)+.012*pow(wn,5.));
 o_+=fr*gl*(a.rgb*1.7+sky*(1.-a.a*.85))*mix(.5,1.,M.a)+streak*vec3(1.10,.50,.14)*.085*gl+uLc*lp*.05*gl*sB;
 if(m_>.002){   // brass: worn flat, it takes the light of the candle and of the lamp
  vec2 sc=texture2D(tGrain,p.xz*vec2(3.1,2.3)+.37).rg; float hair=hash(floor(vec2(p.x*2600.+sc.x*6.,s*26.))); vec3 nb=normalize(vec3((sc.y-.5)*.12+(hair-.5)*.10,1.,(sc.x-.5)*.14)),rb=reflect(v,nb); float ring=in_.x<0.&&in_.y<${ROUND.toFixed(3)}?smoothstep(.0011,.0003,abs(in_.y-${(ROUND - .0070).toFixed(4)})):0.,bevel=smoothstep(-.0014,0.,in_.x)*step(-.5,in_.x);
  vec3 metal_=(wd.z>.01?vec3(.62,.80,.60):mix(vec3(.88,.58,.23),vec3(.52,.68,.98),wd.y))*(.74+.34*sc.y+.16*hair); float ahead=mix(.45,1.,smoothstep(-1.7,-.5,p.z))*smoothstep(-2.9,-1.7,p.z);
  vec3 gleam=(shine(p,rb,.34)*.9+shine(p,rb,.12)*.5)*sA+a.rgb*.7+warm*.50+uLc*(.14+.20*pow(max(0.,dot(rb,uLd)),6.))*mix(.45,1.,sB)*mix(.5,1.,fall(p.z))+vec3(1.,.76,.50)*(.050+.20*wd.x)*ahead+sky*2.; if(in_.y<${ROUND.toFixed(3)}&&wd.x<.01){ vec2 rd=mid/max(in_.y,1e-4); gleam=gleam*.80+(uLc*.20*fall(p.z)*mix(.4,1.,sB)+warm*.34)*turned(vec3(-rd.y,0.,rd.x),v,p); float lip=smoothstep(-.0026,-.0012,in_.x),to=dot(rd,normalize(vec2(uFp[0].x-p.x,uFp[0].z-p.z))); gleam*=mix(1.,1.+.9*max(0.,-to)-.55*max(0.,to),lip); gleam*=1.-.55*smoothstep(.0009,.0002,abs(in_.x+.0030)); }
  float worn=smoothstep(.42,.66,texture2D(tGrain,p.xz*1.3+.21).r*.6+texture2D(tGrain,p.zx*.47).g*.4); gleam*=mix(1.,.70,worn);
  o_=mix(o_,rich(metal_*gleam*(1.-.68*ring)*(1.+.5*bevel)*mix(1.,M.a,.7),.75),m_); }
 o_=mix(o_*.08+vec3(.0104,.0089,.0083),o_,smoothstep(-4.4,-1.5,p.z)); gl_FragColor=vec4(o_,1.); }`,
        { tTab: { value: tTab }, tGrain: { value: tGrain }, tText: { value: tText }, uTS: { value: 1 / woodScale }, uWay, uArm, uTag, uFm, uRear, uBehind, uBig }), 0);
    return {
        mesh: top,
        rear(cam, x, e = 0) {   // the way behind me. cam: the place where my eye is, x: how far the way swings there, e: how far its tail goes along with my eye
            for (let i = 0; i < 10; i++) { const u = i * .42, [a, b] = behind(u); uRear.value[i].set(a + mix(x, e, smooth(0, 1, u)), b); }
            for (let i = 0, j = Math.ceil(cam - .002) - 1; i < 4; i++, j--) { const u = cam - j, [a, b, r] = behind(u); uBehind.value[i].set(a + mix(x, e, smooth(0, 1, u)), b, Math.max(r, .0001)); }
        },
        arm: (i, x, z) => { const a = uArm.value[i >> 1]; if (i % 2) { a.z = x; a.w = z; } else { a.x = x; a.y = z; } },   // from the middle of round i this far to its thing
        word: (i, x, z, on, u, big = 1) => { uTag.value[i].set(x, z, on, u); uBig.value[i] = big; },   // a word in metal let into the wood
        streak: (i, x, y, a, b) => uFm.value[i].set(x, y, a, b)
    };
}
export function darkRoom() {   // behind the table: a dark room, far out of focus
    return add(quad(-1, 1, -1, 1), material(`varying vec3 vD; void main(){ vec3 e=vec3(position.x/projectionMatrix[0][0],(position.y+projectionMatrix[2][1])/projectionMatrix[1][1],-1.); vD=(vec4(e,0.)*viewMatrix).xyz; gl_Position=vec4(position.xy,.9999,1.); }`,
        `varying vec3 vD; void main(){ vec3 d=normalize(vD); vec2 q=gl_FragCoord.xy/uRes; float g=room(d),u=smoothstep(-.34,.02,d.y); gl_FragColor=vec4(vec3(.0068,.0058,.0054)+vec3(.0030,.0027,.0026)*u+vec3(.0016,.0018,.0022)*min(g,6.)+vec3(.0050,.0036,.0024)*exp(-pow((q.x-.30)/.22,2.))*u,1.); }`, {}, { depthTest: false, depthWrite: false }), -1);
}

// ---------------------------------------------------------------- the letters: every card and the words in the wood, drawn once on one sheet
export function letters() {
    const W = 2048, H = 1024, SW = 512, SH = 288, sheet = document.createElement('canvas'), g = sheet.getContext('2d'), em = {}; sheet.width = W; sheet.height = H; g.textBaseline = 'alphabetic';
    const wide = t => { if (!(t in em)) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.font = '100px Card'; em[t] = g.measureText(t).width / 100; g.restore(); } return em[t]; }; g.fillRect(0, 0, W, H); const keys = [];
    const picture = Object.assign(new T.Texture(sheet), { colorSpace: T.NoColorSpace, flipY: false, anisotropy: 4, needsUpdate: true });
    return {
        picture, wide, tags: { em: 100 / W, y: 960 / H, emY: 100 / H }, at: i => (256 + 512 * i) / W,
        names(L) { if (L.join() === keys.join()) return; keys.splice(0, 9, ...L); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 880, W, 144); g.fillStyle = '#fff'; g.textAlign = 'center'; L.forEach((t, i) => { let s = 96; g.font = s + 'px Card'; while (g.measureText(t).width > 380) g.font = --s + 'px Card'; g.fillText(t, 256 + 512 * i, 994); }); picture.needsUpdate = true; },   // You, and the others
        write(slot, name, deed, n, w, h) {   // w, h: the card in letter heights; n: the number of steps, large, or nothing. Gives back where each line stands on the card
            const x0 = slot % 4 * SW, y0 = (slot >> 2) * SH, out = []; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(x0, y0, SW, SH); g.fillStyle = '#fff'; g.setTransform(SW / w / 100, 0, 0, SH / h / 100, x0, y0);
            if (!deed) { const s = 1; g.font = '100px Card'; g.textAlign = 'center'; g.fillText(name, w * 50, (h / 2 + .30) * 100); const k = wide(name); picture.needsUpdate = true; return [{ t: name, size: s, u0: -k / 2 / w, u1: k / 2 / w, v0: 1 - (h / 2 + .30) / h, v1: 1 - (h / 2 - .40) / h }]; }   // far away: only what happens there
            const line = (t, x, y, size, side) => { g.font = size * 100 + 'px Card'; g.textAlign = side; g.fillText(t, x * 100, y * 100); const k = wide(t) * size, a = side === 'left' ? x : x - k / 2; out.push({ t, size, u0: a / w - .5, u1: (a + k) / w - .5, v0: 1 - y / h, v1: 1 - (y - .70 * size) / h }); };
            if (n) { line(String(n), .34, h / 2 + .80, 2.3, 'left'); const x = .34 + wide(String(n)) * 2.3 + .26; line(name, x, h / 2 - .26, 1, 'left'); line(deed, x, h / 2 + .82, 1, 'left'); } else { line(name, w / 2, h / 2 - .26, 1, 'center'); line(deed, w / 2, h / 2 + .82, 1, 'center'); }
            picture.needsUpdate = true; return out;
        },
        size: (name, deed, n, edge = .42) => !deed ? [wide(name) + .96, 1.66] : [(n ? .34 + wide(String(n)) * 2.3 + .26 : edge) + Math.max(wide(name), wide(deed)) + (n ? .36 : edge), 2.62]   // how wide and how high a card must be, in letter heights; edge: the free paper beside the words
    };
}

// ---------------------------------------------------------------- the place cards: heavy cotton paper, folded once, standing like a little tent
export const LEAN = 27 * Math.PI / 180;
export function placeCards(tText) {
    const R = [0, .25, .5, .75, 1, 1.2, 1.4, 1.6, 1.8, 2, 2.5, 3], P = [], S = [], I = [], grid = (us, side) => { const o = P.length / 3, n = side ? 2 : us.length; for (const r of R) for (let i = 0; i < n; i++) { P.push(side ? side / 2 : us[i], r, side ? i : 0); S.push(side); } for (let a = 0; a < R.length - 1; a++) for (let b = 0; b < n - 1; b++) { const k = o + a * n + b; I.push(k, k + 1, k + n + 1, k, k + n + 1, k + n); } };
    grid([-.5, -.25, 0, .25, .5], 0); grid(null, -1); grid(null, 1); const leaf = new T.BufferGeometry(); leaf.setAttribute('position', attr(new Float32Array(P), 3)); leaf.setAttribute('aS', attr(new Float32Array(S), 1)); leaf.setIndex(I);
    const row = many(leaf, 16, { aAt: 4, aUp: 4, aL: 2 }), DECL = 'attribute vec4 aAt,aUp; attribute vec2 aL; attribute float aS; varying vec3 vN; varying vec2 vQ; varying vec4 vC; varying vec3 vL;', WHERE = `float c=aAt.z,h=aUp.z,a=mix(1.50,${LEAN.toFixed(4)},aUp.x),s=position.y,sa=sin(a),ca=cos(a),rf=.0022,tl=min(rf*ca/sa,h*.3),v=1.; vec2 q,n;   // q, n: up and towards me
 if(s<=1.){ v=s*(1.-tl/h); n=vec2(sa,ca); q=vec2(h*ca*v,h*sa*(1.-v))+n*(.0016*sin(3.1416*v)-.0052*position.x*position.x*(1.-v)); } else if(s<2.){ float t=mix(a,3.1416-a,s-1.); n=vec2(sin(t),cos(t)); q=vec2(h*ca-rf/sa,0.)+n*rf; } else { float w=(s-2.)*(1.-tl/h)+tl/h; n=vec2(sa,-ca); q=vec2(h*ca*(1.-w),-h*sa*w*aUp.x); }
 q-=n*.0013*position.z; vec3 o=vec3(position.x*c,q.x+.0004,q.y-h*sa*.5),m=abs(aS)>.5?vec3(aS,0.,0.):vec3(0.,n.x,n.y); float si=sin(aAt.w),co=cos(aAt.w);
 p=vec3(aAt.x+o.x*co+o.z*si,o.y,aAt.y-o.x*si+o.z*co); vN=vec3(m.x*co+m.z*si,m.y,-m.x*si+m.z*co); vQ=vec2(position.x,v); vC=vec4(c,h,aUp.y,clamp(aUp.x*4.,0.,1.)); vL=vec3(aUp.w,aL.x,s<=1.&&abs(aS)<.5?1.:s>=2.&&abs(aS)<.5?-1.:0.);`;
    shade(row.g, DECL, WHERE);
    add(row.g, material(DECL + ` varying vec3 vP; void main(){ vec3 p; ${WHERE} vP=p; gl_Position=seen(p); }`,
        `uniform sampler2D tText; uniform float uPaper; varying vec3 vP,vN; varying vec2 vQ; varying vec4 vC; varying vec3 vL;
void main(){ vec3 n=normalize(vN),v=normalize(vP-uEye); float fib=hash(floor(vQ*vec2(210.,120.)))-.5; n=normalize(n+vec3(fib*.03,fib*.02,0.));
 float sA=shadeA(vP+n*.0016),sB=shadeB(vP+n*.0016),foot=smoothstep(-.02,.40,vP.y/vC.y); vec3 e=candle(vP,n,.18)*sA*.52+candle(vP,-n,.1)*.05*sA+uLc*fall(vP.z)*.86*max(0.,dot(n,uLd)*.94+.06)*mix(.35,1.,sB)+uPaper*vec3(.93,.90,.86)*mix(.62,1.,fall(vP.z))*(.72+.28*max(0.,n.z))*mix(.55,1.,foot)+lit(vP.xz).rgb*.55*(1.-.5*foot); e*=vC.z;   // the paper takes the light of the candle, near me more, far away less
 vec3 o=vec3(.80,.765,.69)*e*(1.+fib*.035)*(vL.z<-.5?.42:1.);
 if(vL.z>.5&&uFlip>0.){ float sl=floor(vL.x+.5); vec2 at=(vec2(mod(sl,4.),floor(sl/4.))+vec2(vQ.x+.5,1.-vQ.y))*vec2(512.,288.)/vec2(2048.,1024.); float ink=texture2D(tText,at).r,lip=texture2D(tText,at-vec2(0.,.0024)).r;
  vec2 m=vec2((.5-abs(vQ.x))*vC.x,min(vQ.y,1.-vQ.y)*vC.y)/vL.y; float b=min(m.x,m.y),aa=min(fwidth(b),.06)*.9+.006,rule=smoothstep(aa,0.,abs(b-.19)-.012);   // one fine line round the edge, as an old shop prints its cards
  o*=1.+.10*(lip-ink)*(1.-ink); o=mix(o,o*vec3(.026,.016,.012),max(ink,rule*.60)); }
 gl_FragColor=vec4(o*vC.w,vC.w); }`, { tText: { value: tText }, uPaper: { value: LIGHT.paper } }, { ...INTO, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor }), 3);   // it leaves a zero in the fourth channel: the focus spares what one must read
    return { put: (x, z, { wide, high, turn = 0, up = 1, bright = 1, slot = 0, letter }) => row.put([x, z, wide, turn], [up, bright, high, slot], [letter, 0]), done: () => row.done() };
}

// ---------------------------------------------------------------- the pieces: the outlines of scanned chess pieces, turned in wood and metal; each player's in his own colour. brass: from the foot up to a, from b to c, and above d (millimeters of the real piece)
export function pieces({ shape: k, raw, tWal }) {
    const [a, b, c, d] = k.brass;
    const q = new DataView(raw, k.at), P = new Float32Array(k.v * 3), N = new Int8Array(k.v * 4), A = new Uint8Array(k.v * 4), g = new T.BufferGeometry(); for (let i = 0; i < k.v; i++) { const o = i * 20; for (let j = 0; j < 3; j++) P[i * 3 + j] = q.getFloat32(o + j * 4, true); for (let j = 0; j < 4; j++) { N[i * 4 + j] = q.getInt8(o + 12 + j); A[i * 4 + j] = q.getUint8(o + 16 + j); } }
    g.setAttribute('position', attr(P, 3)); g.setAttribute('aN', attr(N, 4, true)); g.setAttribute('aM', attr(A, 4)); g.setIndex(attr(new Uint16Array(raw, k.ai, k.n), 1)); const row = many(g, 4, { aAt: 4, aWho: 2 }), DECL = 'attribute vec4 aN,aM,aAt; attribute vec2 aWho;', WHERE = 'float s=sin(aWho.y),c=cos(aWho.y); vec3 q=position*aAt.w; p=aAt.xyz+vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z);'; shade(row.twin(plain(P)), DECL, WHERE);
    const m = add(row.g, material(DECL + ` varying vec3 vP,vN,vO; varying vec2 vM; varying float vW; void main(){ vec3 p; ${WHERE} vP=p; vO=position; vN=vec3(aN.x*c-aN.y*s,aN.x*s+aN.y*c,aN.z); vM=vec2(aM.x/255.,aM.y); vW=aWho.x; gl_Position=seen(vP); }`,
        `uniform sampler2D tWal; varying vec3 vP,vN,vO; varying vec2 vM; varying float vW;
void main(){ vec3 n=normalize(vN),v=normalize(vP-uEye),r=reflect(v,n); float cs=clamp(-dot(v,n),0.,1.),sch=pow(1.-cs,5.),ao=vM.x*vM.x*.6+vM.x*.4,an=atan(vO.z,vO.x),hz=vO.y/.00122,sA=shadeA(vP+n*.002+vec3(0.,0.,.004)),sB=shadeB(vP+n*.002); vec3 o; int w=int(vW+.5);
 if(max(step(hz,${a.toFixed(1)}),max(step(${b.toFixed(1)},hz)*step(hz,${c.toFixed(1)}),step(${d.toFixed(1)},hz)))>.5) o=metal(w==1?vec3(.62,.72,.86):vec3(.93,.66,.29),vP,n,v,.13,mix(sA,1.,.35),sB)*mix(ao,1.,.25);
 else { vec3 c=pow(texture2D(tWal,vec2(an/6.2832*2.,vO.y*6.)).rgb,vec3(2.2)); float g=c.g; c=w==0?c*vec3(1.02,.72,.46):w==1?vec3(.030,.060,.150)*(.6+2.6*g):w==2?vec3(.030,.095,.052)*(.6+2.6*g):vec3(.20,.035,.050)*(.6+2.6*g);
  vec3 e=candle(vP,n,.30)*mix(sA,1.,.3)*mix(ao,1.,.3)*1.2+uLc*max(0.,dot(n,uLd)*.9+.1)*sB*mix(ao,1.,.4)*1.1+uNight*ao+vec3(1.,.66,.38)*.05*ao; o=c*e*1.5+(.045+.5*sch)*(shine(vP,r,.15)*2.6*sA+uLc*pow(max(0.,dot(r,uLd)),40.)*2.2*sB+vec3(1.,.82,.62)*min(room(r)*.10,.2))*mix(ao,1.,.2); }
 gl_FragColor=vec4(o,1.); }`, { tWal: { value: tWal } }), 3);
    return { put: (x, y, z, { tip = 0, who = 0, size = 1 } = {}) => row.put([x, y, z, size], [who, tip]), near: yes => { m.layers.mask = yes ? 3 : 2; }, done: () => row.done() };   // near: it is in the mirror of the wood
}

// ---------------------------------------------------------------- coins of brass and silver
export const COIN = { r: .0112, t: .0020 };
export function coins(most = 90) {
    const { r, t } = COIN, prof = [[0, 0], [r, 0], [r, t - .0003], [r - .0003, t], [r - .0014, t], [r - .0018, t - .0004], [0, t - .0004]], n = 20, P = [], N = [], I = []; let c = 0;
    for (let j = 0; j < prof.length - 1; j++) { const [a, y] = prof[j], [b, z] = prof[j + 1], l = Math.hypot(b - a, z - y), nx = (z - y) / l, ny = -(b - a) / l; for (let i = 0; i <= n; i++) { const s = Math.sin(i / n * TAU), k = Math.cos(i / n * TAU); P.push(a * s, y, a * k, b * s, z, b * k); N.push(nx * s, ny, nx * k, nx * s, ny, nx * k); } for (let i = 0; i < n; i++) { if (a) I.push(c, c + 2, c + 3); if (b) I.push(c, c + 3, c + 1); c += 2; } c += 2; }
    const g = new T.BufferGeometry(); g.setAttribute('position', attr(new Float32Array(P), 3)); g.setAttribute('aN', attr(new Float32Array(N), 3)); g.setIndex(I);
    const row = many(g, most, { aAt: 4, aK: 4 }), DECL = 'attribute vec3 aN; attribute vec4 aAt,aK;', WHERE = 'float ct=cos(aK.x),st=sin(aK.x),cy=cos(aK.y),sy=sin(aK.y); vec3 q=position; q=vec3(q.x*ct-q.y*st,q.x*st+q.y*ct,q.z); q=vec3(q.x*cy+q.z*sy,q.y,-q.x*sy+q.z*cy); p=aAt.xyz+q;';   // aK: tipped, turned, silver, open
    shade(row.g, DECL, WHERE);
    add(row.g, material(DECL + ` varying vec3 vP,vN,vO,vR; varying vec4 vK; void main(){ vec3 p; ${WHERE} vP=p; vO=position; vR=q; vec3 m=vec3(aN.x*ct-aN.y*st,aN.x*st+aN.y*ct,aN.z); vN=vec3(m.x*cy+m.z*sy,m.y,-m.x*sy+m.z*cy); vK=aK; gl_Position=seen(p); }`,
        `varying vec3 vP,vN,vO,vR; varying vec4 vK; void main(){ vec3 n=normalize(vN),v=normalize(vP-uEye); float r=length(vO.xz),star=abs(fract(atan(vO.z,vO.x)/1.2566)-.5),face=step(.5,abs(n.y)),em=face*smoothstep(.0004,0.,abs(r-.0060-.0022*(star*2.-.5)))*.5; if(r>.0108) n=normalize(n+vec3(sin(atan(vO.z,vO.x)*60.)*.25,0.,0.)); n=normalize(n+vec3(em*.5,0.,em*.3));
 float sA=shadeA(vP+n*.0015),sB=shadeB(vP+n*.0015); vec3 f=vK.z>.5?vec3(.82,.80,.76):vec3(.93,.64,.26),o=metal(f,vP,n,v,.16,sA,sB)*mix(1.,.62,face)+face*f*(uLc*.42*sB*fall(vP.z)+candle(vP,n,.3)*.35*sA)*turned(normalize(cross(n,vR+vec3(1e-5))),v,vP); o=rich(o,.75); gl_FragColor=vec4(o*(1.-.45*em)*(1.-.5*face*smoothstep(.0102,.0108,r)*step(r,.0112))*vK.w,1.); }`), 3).layers.mask = 2;   // a struck coin: two fans of light, a raised rim
    return { put: (x, y, z, { tip = 0, turn = 0, silver = 0, open = 1 } = {}) => row.put([x, y, z, 0], [tip, turn, silver, open]), done: () => row.done() };
}

// ---------------------------------------------------------------- one loose playing card, drawn from the deck
export function looseCard() {
    const row = many(quad(-.5, .5, -.5, .5), 4, { aAt: 4, aX: 3, aY: 3 }), DECL = 'attribute vec4 aAt; attribute vec3 aX,aY;', WHERE = 'p=aAt.xyz+aX*position.x*.063+aY*position.y*.088;'; shade(row.g, DECL, WHERE);
    add(row.g, material(DECL + ` varying vec3 vP,vN; varying vec2 vU; varying float vW; void main(){ vec3 p; ${WHERE} vP=p; vN=cross(aX,aY); vU=position.xy; vW=aAt.w; gl_Position=seen(p); }`,
        `varying vec3 vP,vN; varying vec2 vU; varying float vW; void main(){ vec3 n=normalize(vN),v=normalize(vP-uEye); bool back=dot(n,v)>0.; if(back) n=-n; vec2 q=abs(vU)*2.,l=fract((vU+.5)*vec2(7.,10.)+.5)-.5; float m=max(q.x,1.-(1.-q.y)*1.4); vec3 c=vec3(.74,.67,.54);
 if(back) c=mix(c,mix(vec3(.170,.034,.022),vec3(.62,.50,.36),(smoothstep(.36,.30,abs(l.x)+abs(l.y))-smoothstep(.17,.12,abs(l.x)+abs(l.y)))*.75),smoothstep(.90,.87,m)); else c=mix(c,vec3(.45,.29,.11),smoothstep(.012,.0,abs(m-.84))*.8+smoothstep(.20,.17,length(vU*vec2(.063,.088))/.07)*.8);
 gl_FragColor=vec4(c*(candle(vP,n,.2)*shadeA(vP+n*.002)*.8+uLc*(.25+.85*max(0.,dot(n,uLd)))*mix(.4,1.,shadeB(vP+n*.002))+uNight)*vW,1.); }`), 3);
    return { put: (p, x, y, bright = 1) => row.put([...p, bright], x, y), done: () => row.done() };
}

// ---------------------------------------------------------------- the two dice of bone, and how they fall
export const DIE = .034;
export function dice({ info: j, raw }) {
    const f = new Float32Array(raw, 0, j.v * j.n), c = new Uint8Array(raw, j.v * j.n * 4, j.v * j.c), P = new Float32Array(j.v * 3), N = new Float32Array(j.v * 3), A = new Float32Array(j.v * 3), g = new T.BufferGeometry(); for (let i = 0; i < j.v; i++) for (let k = 0; k < 3; k++) { P[i * 3 + k] = f[i * j.n + k]; N[i * 3 + k] = f[i * j.n + 3 + k]; A[i * 3 + k] = (c[i * j.c + k] / 255) ** 2.2; }
    g.setAttribute('position', attr(P, 3)); g.setAttribute('aN', attr(N, 3)); g.setAttribute('aA', attr(A, 3)); g.setIndex(attr(new Uint16Array(raw, j.v * j.n * 4 + Math.ceil(j.v * j.c / 4) * 4, j.i), 1));
    const row = many(g, 6, { aR0: 3, aR1: 3, aR2: 3, aC: 4 }), DECL = 'attribute vec3 aR0,aR1,aR2,aN,aA; attribute vec4 aC; vec3 rt(vec3 p){ return vec3(dot(aR0,p),dot(aR1,p),dot(aR2,p)); }', WHERE = `p=aC.xyz+rt(position)*${DIE}*aC.w;`, box = new T.BufferGeometry(); box.setAttribute('position', attr(new Float32Array([0, 1, 2, 3, 4, 5, 6, 7].flatMap(i => [i & 1, i >> 1 & 1, i >> 2].map(v => v * .96 - .48))), 3)); box.setIndex([0, 1, 3, 0, 3, 2, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 3, 7, 1, 7, 5]); shade(row.twin(box), DECL, WHERE).layers.mask = 2;
    add(row.g, material(DECL + ` varying vec3 vP,vN,vA; void main(){ vec3 p; ${WHERE} vP=p; vN=rt(aN); vA=aA; gl_Position=seen(vP); }`,
        `varying vec3 vP,vN,vA; void main(){ vec3 n=normalize(vN),v=normalize(vP-uEye),r=reflect(v,n); float sch=pow(1.-clamp(-dot(v,n),0.,1.),5.),gr=clamp(.55+vP.y*16.,0.,1.),sA=shadeA(vP+n*.0018),sB=shadeB(vP+n*.0018);
 vec3 e=candle(vP,n,.24)*1.5*mix(.25,1.,sA)+uLc*(.16+.95*max(0.,dot(n,uLd)))*mix(.35,1.,sB)+uNight*mix(.38,1.,gr)*1.5,o=vA*vec3(1.,.93,.80)*e+(.04+.6*sch)*(shine(vP,r,.20)*2.*sA+uLc*pow(max(0.,dot(r,uLd)),30.)*2.*sB+vec3(.8,.92,1.1)*min(room(r),2.)*.06*step(0.,r.y)); gl_FragColor=vec4(o,1.); }`), 3).layers.mask = 2;
    return { put: (R, p, size = 1) => row.put(R[0], R[1], R[2], [...p, size]), done: () => row.done() };
}
const FACE = { 1: [0, 1, 0], 6: [0, -1, 0], 2: [0, 0, 1], 5: [0, 0, -1], 3: [-1, 0, 0], 4: [1, 0, 0] };   // where each number sits on a die
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], unit = q => { const l = Math.hypot(...q); return q.map(v => v / l); };
const rows = ([x, y, z, w]) => [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]];
const between = (a, b) => { const c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; if (c > .999) return [0, 0, 0, 1]; if (c < -.999) return Math.abs(a[0]) < .5 ? [1, 0, 0, 0] : [0, 0, 1, 0]; return unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + c]); };
export function falls(J, raw) {   // how two dice fall, reckoned before (akin_make/falls.mjs). play(n, [3, 5]) gives { T: seconds, at(t): for both dice where they are and how they are turned }; a die is [rows, place]
    const A = new Int16Array(raw); let o = 0; for (const f of J) { f.o = o; o += f.m * 14; }
    return { count: J.length, play(n, want) { const f = J[n % J.length], lay = f.ax.map((ax, i) => between(FACE[want[i]], ax)); return { T: f.T, at(t) { const x = clamp(t / f.T) * (f.m - 1), a = Math.min(f.m - 1, Math.floor(x)), b = Math.min(f.m - 1, a + 1), k = x - a; return [0, 1].map(i => { const p = f.o + a * 14 + i * 7, q = f.o + b * 14 + i * 7, v = j => mix(A[p + j], A[q + j], k), sg = A[p + 3] * A[q + 3] + A[p + 4] * A[q + 4] + A[p + 5] * A[q + 5] + A[p + 6] * A[q + 6] < 0 ? -1 : 1; return [rows(qm(unit([3, 4, 5, 6].map(j => mix(A[p + j], A[q + j] * sg, k))), lay[i])), [v(0) / 65534, v(1) / 65534, v(2) / 65534]]; }); } }; } };
}

// ---------------------------------------------------------------- the candle near me: a small thick glass, traced in Blender from four heights of the eye; it always burns
export function candles(tGlass, white) {
    const row = many(quad(), 2, { aAt: 4 }), fire = many(quad(-1, 1, -1, 1), 6, { aP: 3, aCol: 3, aSz: 3 });
    add(row.g, material(`attribute vec4 aAt; varying vec2 vQ; varying float vE,vK; void main(){ vec3 c=vec3(aAt.x,.036*aAt.w,aAt.y),f=normalize(uEye-c),r=normalize(cross(vec3(0.,1.,0.),f)),u=cross(f,r); vec2 q=(position.xy-.5)*vec2(.10,.12143)*aAt.w; vQ=vec2(position.x,1.-position.y); vK=aAt.z; vE=degrees(asin(f.y)); gl_Position=seen(c+r*q.x+u*q.y); gl_Position.z-=.00004*gl_Position.w; }`,
        `uniform sampler2D tGlass; uniform float uGW; varying vec2 vQ; varying float vE,vK; vec4 one(float h){ vec2 q=clamp(vQ,.004,.996),a=(vec2(h,0.)+q)/vec2(8.,3.),b=(vec2(h+4.,0.)+q)/vec2(8.,3.); return vec4(pow(texture2D(tGlass,a).rgb,vec3(2.2)),texture2D(tGlass,b).g); }
void main(){ float e=vE,h=clamp(e<21.?(e-12.)/9.:e<31.?1.+(e-21.)/10.:2.+(e-31.)/13.,0.,2.999),i=floor(h); vec4 g=mix(one(i),one(i+1.),h-i); if(g.a<.02) discard; gl_FragColor=vec4(rich(g.rgb*uGW*vK,.62),g.a); }`, { tGlass: { value: tGlass }, uGW: { value: white[0] } }, INTO), 6);
    add(fire.g, material(`attribute vec3 aP,aCol,aSz; varying vec2 vQ; varying vec3 vC; varying float vK; void main(){ vQ=position.xy; vC=aCol; vK=aSz.z; vec4 c=seen(aP); c.xy+=position.xy*aSz.xy*vec2(projectionMatrix[0][0],projectionMatrix[1][1]*uFlip); gl_Position=c; gl_Position.z=vK<0.?-.9*c.w:c.z-.002*c.w; }`,
        `varying vec2 vQ; varying vec3 vC; varying float vK; void main(){ if(vK<0.){ gl_FragColor=vec4(vC*pow(max(0.,1.-length(vQ)),2.6),0.); return; }
 float t=vQ.y*.5+.5,lean=.30*(vK-.5)*t*t+.20*sin(t*4.2+uTime*1.9+vK*9.)*t*(1.-t),w=1.18*pow(t+.012,.46)*pow(max(0.,1.-t),.80)*(1.+.09*sin(t*8.-uTime*3.1+vK*5.)),x=(vQ.x-lean)/max(w,.01); x*=x<0.?1.10:.94;   // leans, swells, never twice the same
 float body=smoothstep(1.,.55,abs(x))*smoothstep(0.,.05,t),core=smoothstep(.78,.10,abs(x))*smoothstep(.17,.46,t)*smoothstep(1.,.62,t),wick=smoothstep(.34,.0,abs(x))*smoothstep(.25,.03,t),foot=smoothstep(.24,.04,t)*body;
 vec3 o=body*mix(vC*.55,vC*1.25,smoothstep(.1,.5,t))*(1.-.55*foot)+vec3(5.4,3.9,2.1)*core+vec3(.03,.07,.26)*foot; o*=1.-.80*wick; gl_FragColor=vec4(o,body*(.45+.55*core)); }`, {}, { ...INTO, depthWrite: false }), 8);
    return {
        put(x, z, t, strong = 1) {   // gives the flame's light to everything
            row.put([x, z, strong * .92, 1]); fire.put([x, .046, z], LIGHT.flame.map(v => v * .22 * strong), [.075, .075, -1]); const high = .0250 * (1 + .05 * Math.sin(t * 3.7) + .03 * Math.sin(t * 8.3)); fire.put([x + .0014, .0262 + high / 2, z], [3.2, 1.35, .28], [high * .30, high / 2, clamp(.5 + .25 * Math.sin(t * 1.3) + .15 * Math.sin(t * 3.1), .01, .99)]);
        },
        done() { row.done(); fire.done(); }
    };
}
