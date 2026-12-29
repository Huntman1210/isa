// ta_slides.js  the glass garden doors (farmhouse, townhouse) slide open for whoever walks through, and shut behind them. slides(W) once, after doors(W). Needs the leaves of ta_build.js (v.slides)
export function slides(W, o = {}) {
  const tick = W.tick; W.tick = (dt, t) => { let go = tick(dt, t) || 0; if (W.H) W.H.floors.forEach((f, i) => { if (!f || !f.v || !f.v.slides) return; const l = f.l ?? i; for (const m of f.v.slides) { const u = m.userData, X = u.d === 'x';
    const near = W.people.some(A => { if (!A || A.away || A.l !== l) return false; const s = Math.abs((X ? A.x : A.z) - u.s), n = Math.abs((X ? A.z : A.x) - u.p); return s < u.w / 2 + .35 && (n < .45 || (A.way && n < 1.25)); });   // on the way through, or standing in the opening
    if (near !== !!u.want) { u.want = near; if (o.sound) o.sound(near ? 'dooropen' : 'doorshut', null, m); } const d = (near ? 1 : 0) - u.open; if (Math.abs(d) < .001) continue; u.open += Math.sign(d) * Math.min(Math.abs(d), dt / .55); m.position[u.d] = u.way * u.open * u.open * (3 - 2 * u.open); go = Math.max(go, 2); } }); return go; };
}
