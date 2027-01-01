// ak_shops.js  the fifteen wooden shops of Akin! and its three special places, as built by src/boards/akin_make. Their windows burn in the colour of the owner; a storey more slides in under the roof when he builds
import { T, U, INTO, scene, shadeScene, material, add, attr, quad, many, shade, v3, v4, clamp } from './bd_table.js';
export const SIZE = 1.2, GLOW = [[3.5, 1.36, .25], [.125, .265, .68], [.10, .52, .20], [.95, .14, .22]];   // the light in the windows: amber mine, blue his, green and rose for two more
const DECL = 'attribute float aLift; attribute vec4 aN,aA; attribute vec2 aU; uniform vec3 uLo,uSz; uniform vec4 uAt,uUp; uniform vec2 uMany;', WHERE = `p=uLo+position.xyz*uSz; float k_=float(gl_InstanceID)*uMany.x; p.y+=aLift*uUp.x+uUp.y+k_; p.x=(p.x+(gl_InstanceID==int(uMany.y+.5)?uUp.z:0.))*uUp.w; p*=${SIZE.toFixed(3)}; p=vec3(uAt.x+p.x*uAt.z+p.z*uAt.w,p.y,uAt.y-p.x*uAt.w+p.z*uAt.z);`;   // uAt: x, z, turned; uUp: how far the roof is lifted, the whole lifted, slid aside, mirrored
export function shops({ J, raw }) {
    const H1 = J.H1, stock = {}, shapes = (k, n) => {
        const b = new Uint8Array(raw), v = k.v, P = new Uint16Array(v * 3), L = new Uint16Array(v), N = new Int8Array(v * 4), M = new Uint16Array(v * 2), A = new Uint8Array(v * 4), I = new Uint16Array(k.n), g = n > 1 ? new T.InstancedBufferGeometry() : new T.BufferGeometry(); let o = k.at;
        const two = (to, w, j, m = v) => { let s = 0; for (let i = 0; i < m; i++) { const z = b[o + i] | b[o + m + i] << 8; s = (s + ((z >> 1) ^ -(z & 1))) & 65535; to[i * w + j] = s; } o += 2 * m; }, one = (to, j) => { let s = 0; for (let i = 0; i < v; i++) { s = (s + b[o + i]) & 255; to[i * 4 + j] = s; } o += v; };   // every column for itself, as steps from one corner to the next
        for (let j = 0; j < 3; j++) two(P, 3, j); two(L, 1, 0); two(M, 2, 0); two(M, 2, 1); for (let j = 0; j < 4; j++) one(N, j); for (let j = 0; j < 4; j++) one(A, j); two(I, 1, 0, k.n);
        g.setAttribute('position', attr(P, 3, true)); g.setAttribute('aLift', attr(L, 1, true)); g.setAttribute('aN', attr(N, 4)); g.setAttribute('aU', attr(M, 2, true)); g.setAttribute('aA', attr(A, 4, true)); g.setIndex(attr(I, 1)); const s = n > 1 ? new T.InstancedBufferGeometry() : new T.BufferGeometry(); for (const a in g.attributes) s.setAttribute(a, g.attributes[a]); s.setIndex(g.index); s.setDrawRange(0, k.cast); return { k, g, s };
    };
    for (const n in J.kinds) { const k = J.kinds[n]; stock[n] = { k, main: shapes(k.main), storey: k.storey && shapes(k.storey, 2), pool: [], more: [], used: 0, usedMore: 0 }; }
    const FS = `uniform vec3 uWin; uniform vec3 uShow; varying vec2 vU; varying vec3 vP,vN; varying vec4 vA; varying vec2 vM;
vec3 plates(vec3 f,vec2 u,vec3 n,vec3 v,float sA,float sB,float ao){ vec2 q=u/vec2(.0100,.0074); q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(q),c=fract(q); float fine=smoothstep(.7,.2,max(fwidth(q.x),fwidth(q.y))); vec3 k=vec3(hash(id),hash(id+7.3),hash(id+3.1))-.5;   // a roof of metal plates, each bent a little differently
 return metal(f*(1.+.30*k.z*fine),vP,normalize(n+vec3(k.x,0.,k.y)*.20*fine),v,.19,sA,sB)*(1.-.50*fine*max(smoothstep(.12,.03,c.y),smoothstep(.07,.02,c.x)))*mix(.35,1.,ao); }
float inside(vec2 u,vec3 n,vec3 v,float tone){   // how bright it is behind the glass: a lamp in a small room, goods on two shelves and a counter as dark soft shapes
 vec3 tx=normalize(cross(vec3(0.,1.,0.),n)+vec3(1e-5,0.,0.)),ty=cross(n,tx); vec2 pt=vec2(dot(vP,tx),dot(vP,ty)),ux=dFdx(u),uy=dFdy(u),px=dFdx(pt),py=dFdy(pt),k=vec2(abs(px.x)>abs(py.x)?ux.x/px.x:uy.x/py.x,abs(px.y)>abs(py.y)?ux.y/px.y:uy.y/py.y),c=(u-.5)/k,h=.5/abs(k); vec2 go=vec2(dot(v,tx),dot(v,ty))/max(.30,-dot(v,n)),b=c+go*.019,d=c+go*.006,a=vec2(fwidth(b.x),fwidth(b.y))+.00035;
 vec2 l=(b-vec2(h.x*(tone-.5)*.5,.006))/vec2(max(.014,h.x*.75),.0125); float o=.20+1.25*exp(-dot(l,l)*.9); if(n.y>.25) return .16+.62*exp(-dot(c,c)*900.)*smoothstep(1.1,.2,length(c/h));
 if(h.x>.0095){ for(int i=0;i<2;i++){ float y0=i==0?-.0055:.0040,x=b.x/.0056+tone*31.+float(i)*.37,j=floor(x),t=hash(vec2(j,float(i)+floor(tone*50.))); float body=smoothstep(.16+.24*t+a.x*90.,.16+.24*t-a.x*90.,abs(fract(x)-.5))*smoothstep(y0-a.y,y0+a.y,b.y)*smoothstep(y0+.0026+.0042*fract(t*7.7)+a.y,y0+.0026+.0042*fract(t*7.7)-a.y,b.y); o*=1.-.58*max(body,smoothstep(.0008+a.y,.0008-a.y,abs(b.y-y0))); }
  float top=-h.y*.42; o=mix(o,o*.34+.10*smoothstep(-h.y,top,d.y),smoothstep(top+a.y,top-a.y,d.y)); }
 vec2 e=abs(c)/h; return o*(1.-.38*smoothstep(.72,1.02,max(e.x,e.y))); }
void main(){ if(uShow.x<.995&&hash(floor(gl_FragCoord.xy)+.5)>uShow.x) discard; vec3 n=normalize(vN),v=normalize(vP-uEye); int m=int(vM.x+.5); if(uShow.z>.01&&vM.y>.995&&(m<4||m>13)&&n.y>.18) m=13; float ao=vA.x,g=vA.y*vA.y*.625; vec2 u=vU;
 float sA=shadeA(vP+n*.0017),sB=shadeB(vP+n*.0017),f=fall(vP.z); vec3 o;
 vec3 e=candle(vP,n,.12)*sA*mix(1.,ao,.45)*1.25+uLc*f*(max(0.,dot(n,uLd))*1.02+.02)*sB*mix(1.,ao,.5)+uNight*f*ao*(.8+.9*max(0.,dot(n,normalize(WINDOW))))+vec3(.105,.068,.038)*ao*ao*f*(.75+.25*n.y)+uWin*g*3.8;
 if(m==5){   // a window: dark glass, or the light inside
  vec3 r=reflect(v,n); float sch=pow(1.-clamp(-dot(v,n),0.,1.),5.); vec3 q=vec3(.0105,.0100,.0100)+(.045+.9*sch)*(shine(vP,r,.07)*1.6*sA+uLc*pow(max(0.,dot(r,uLd)),30.)*1.4+vec3(.85,.93,1.1)*min(room(r),2.)*.10+vec3(.05,.040,.030)*f);
  o=q*mix(.6,1.,ao)+rich(uWin*inside(u,n,v,vA.z),.5); }
 else if(m==4) o=metal(vec3(.93,.66,.29),vP,n,v,.15,sA,sB)*mix(.35,1.,ao)+vec3(.9,.6,.3)*uWin*g*1.6;
 else if(m==13) o=mix(wood(0,u,vA.z)*e,plates(vec3(.90,.58,.19),u,n,v,sA,sB,ao)*1.5,uShow.z);   // the fourth storey brings a roof of brass
 else if(m==14) o=plates(vec3(.80,.345,.185)*mix(1.,.72,hash(floor(u*400.))*.3),u,n,v,sA,sB,ao)*1.35;   // copper
 else if(m==7) o=metal(vec3(.84,.84,.82),vP,n,v,.13,sA,sB)*mix(.35,1.,ao)+uWin*g;
 // the woods, their edges worn a little paler; 15 is stained slate-grey
 else { vec3 c; float w=.5; if(m<4) c=wood(m,u,vA.z)*(1.+min(.34,length(fwidth(n))*.40)); else if(m==15) c=vec3(.142,.158,.180)*(.50+.80*dot(wood(0,u,vA.z),vec3(4.,8.,4.))); else if(m==6){ c=wood(4,u,vA.z); w=.9; }
  else if(m==8){ float t=fract(u.x+vP.y*21.),a=fwidth(u.x+vP.y*21.)+1e-4; a=min(a,.25); float k=smoothstep(.25-a,.25+a,abs(t-.5)); c=mix(vec3(.64,.47,.28),vec3(.20,.052,.022),k); w=.9; }
  else if(m==9){ float y=u.y/.00085,a=clamp(1.4-fwidth(y)*1.2,0.,1.); c=vec3(.66,.56,.40)*(1.-.42*a*hash(vec2(floor(y),3.))-.10*hash(vec2(floor(u.y/.0026),7.))); }
  else if(m==10){ float y=u.x/.0011,a=clamp(1.3-fwidth(y),0.,1.); c=vec3(.0135,.0125,.0125)*(1.+.9*a*step(.5,fract(y))); w=2.2; }
  else if(m==11){ vec2 q=u*2.-1.; q.y=-q.y; float r=length(q),a=atan(q.x,-q.y)/6.28318,b=fwidth(r)+.002; if(r>1.04) discard; c=vec3(.74,.66,.50); float h=abs(fract(a*12.+.5)-.5)*r*.52,k=smoothstep(.030+b,.030-b,h)*step(.66,r)*step(r,.90); vec2 x=vec2(sin(5.35),-cos(5.35)),y=vec2(sin(1.05),-cos(1.05)); float l1=dot(q,x),l2=dot(q,y); k=max(k,max(smoothstep(.055+b,.055-b,abs(q.x*x.y-q.y*x.x))*step(-.12,l1)*step(l1,.50),smoothstep(.040+b,.040-b,abs(q.x*y.y-q.y*y.x))*step(-.14,l2)*step(l2,.76))); c=mix(c,vec3(.022,.016,.012),max(k,smoothstep(.08+b,.08-b,r))); }
  else { vec2 q=abs(u-.5)*2.,l=fract(u*vec2(7.,10.)+.5)-.5; float d=max(q.x*1.02,1.-(1.-q.y)*1.4),b=smoothstep(.90,.87,max(q.x,1.-(1.-q.y)*1.4)),k=smoothstep(.36,.30,abs(l.x)+abs(l.y))-smoothstep(.17,.12,abs(l.x)+abs(l.y)); c=mix(vec3(.72,.64,.50),mix(vec3(.170,.034,.022),vec3(.62,.50,.36),k*.75),b); }
  vec3 h=normalize(uLd-v); float cs=pow(1.-clamp(-dot(v,n),0.,1.),5.); o=c*e+w*((.03+.5*cs)*(uLc*f*pow(max(0.,dot(n,h)),48.)*3.4*sB*ao+shine(vP,reflect(v,n),.22)*1.1*sA*ao)); }   // waxed: a soft gloss on every edge
 o*=uShow.y; gl_FragColor=vec4(o,1.); }`;
    const make = (sh, storey) => {
        const u = { uLo: { value: v3(...sh.k.lo) }, uSz: { value: v3(...sh.k.size) }, uAt: { value: v4() }, uUp: { value: v4() }, uWin: { value: v3() }, uShow: { value: v3(1, 1, 1) }, uMany: { value: new T.Vector2(storey ? J.H1 : 0, 0) } };
        const m = add(sh.g, material(DECL + ` varying vec2 vU; varying vec3 vP,vN; varying vec4 vA; varying vec2 vM; void main(){ vec3 p; ${WHERE} vP=p; vec3 n=aN.xyz/127.; n.x*=uUp.w; vN=vec3(n.x*uAt.z+n.z*uAt.w,n.y,-n.x*uAt.w+n.z*uAt.z); vM=vec2(aN.w,aLift); vA=aA; vU=aU*1.5-.5; gl_Position=seen(p); }`, FS, u), 2), s = shade(sh.s, DECL, WHERE, u); return { m, s, u, g: [sh.g, sh.s] };
    };
    const take = (L, sh, i, storey) => L[i] || (L[i] = make(storey ? twin(sh) : sh, storey)), twin = sh => ({ k: sh.k, g: again(sh.g), s: again(sh.s) }), again = g => { const c = new T.InstancedBufferGeometry(); for (const a in g.attributes) c.setAttribute(a, g.attributes[a]); c.setIndex(g.index); c.setDrawRange(g.drawRange.start, g.drawRange.count); return c; }, set = (o, x, z, turn, up, at, side, mirror, win, bright, seen, brass = 0) => { o.m.visible = o.s.visible = true; o.u.uAt.value.set(x, z, Math.cos(turn), Math.sin(turn)); o.u.uUp.value.set(up, at, side, mirror); o.u.uWin.value.set(...win); o.u.uShow.value.set(seen, bright, brass); };
    const mark = many(quad(-1, 1, -1, 1), 16, { aAt: 4, aK: 4, aR: 2 });   // the owner's sign over the door: a round brass plate with his own figure
    add(mark.g, material(`attribute vec4 aAt,aK; attribute vec2 aR; varying vec2 vQ; varying vec3 vP,vN; varying vec4 vK; void main(){ vQ=position.xy; vN=vec3(aR.y,0.,aR.x); vP=aAt.xyz+vec3(position.x*aR.x,position.y,-position.x*aR.y)*aAt.w+vN*.0004; vK=aK; gl_Position=seen(vP); }`,
        `varying vec2 vQ; varying vec3 vP,vN; varying vec4 vK; float fig(vec2 q,int k){ if(k==0) return abs(length(q)-.40)-.13; if(k==1){ q=abs(q); return q.x+q.y-.60; } if(k==2){ q.y+=.14; return max(abs(q.x)*.866+q.y*.5,-q.y)-.30; } q=abs(q); return min(max(q.x-.17,q.y-.56),max(q.y-.17,q.x-.56)); }   // ring, diamond, triangle, cross
void main(){ float r=length(vQ),a=fwidth(r)+.002; if(r>1.) discard; int k=int(vK.x+.5); float f=fig(vQ,k),in_=smoothstep(a,-a,f),rim=smoothstep(.80-a,.80+a,r); vec3 v=normalize(vP-uEye),n=normalize(vN+vec3(vQ.x,vQ.y,0.)*.18*rim); vec3 o=metal(vec3(.93,.66,.29),vP,n,v,.2,mix(1.,shadeA(vP+vN*.002),.7),mix(1.,shadeB(vP+vN*.002),.6))*1.25; o=mix(o*mix(1.,.30,smoothstep(.02,-.02,r-.80)),vec3(.95,.72,.38)*.55+o,max(rim*0.,in_)); gl_FragColor=vec4(mix(vec3(.012,.008,.005),o,max(rim,max(in_,.55)))*vK.y*smoothstep(1.,1.-a*2.,r),smoothstep(1.,1.-a*2.,r)); }`, {}, INTO), 7);
    return {
        H1, J, tile: n => J.kinds[n].i,
        high: (n, floors) => (J.kinds[n].main.top + floors * H1) * SIZE,
        begin() { for (const n in stock) { const s = stock[n]; for (const o of [...s.pool, ...s.more]) o.m.visible = o.s.visible = false; s.used = s.usedMore = 0; } },
        put(n, x, z, turn, { mirror = 1, floors = 0, win = [0, 0, 0], who = -1, bright = 1, seen = 1, lift = 0, order = 0, rel = 0 }) {   // floors: how many storeys more, 1.4 = the second is just sliding in; rel: how many places ahead: far shops throw no shadow and are not in the mirror of the wood
            const masks = o => { o.m.layers.mask = rel < 2.4 && rel > -.7 ? 3 : 2; o.s.visible = rel < 3.9; o.s.layers.mask = rel > -1 && rel < 1.95 ? 3 : 2; };
            const s = stock[n], o = take(s.pool, s.main, s.used++), up = floors * H1; set(o, x, z, turn, up, lift, 0, mirror, win, bright, seen, clamp(floors - 2)); o.m.renderOrder = 2 + order; masks(o);
            const many = Math.ceil(floors - 1e-4); if (many > 0 && s.storey) { const a = clamp(floors - many + 1), q = take(s.more, s.storey, s.usedMore++, true); set(q, x, z, turn, 0, lift, -(1 - a) * (1 - a) * .16, mirror, win, bright, seen); q.u.uMany.value.y = many - 1; for (const g of q.g) g.instanceCount = many; q.m.renderOrder = 2 + order; masks(q); }   // all storeys in one go; the newest one slides in from the side
            const m = s.k.mark; if (who >= 0 && m) { const c = Math.cos(turn), i = Math.sin(turn), mx = m[0] * mirror; mark.put([x + (mx * c + m[2] * i) * SIZE, (m[1] + lift) * SIZE, z + (m[2] * c - mx * i) * SIZE, .0090 * SIZE], [who, seen, 0, 0], [c, i]); }
        },
        done() { mark.done(); }
    };
}
