// ta_faces.js  small portraits of the two people for letters, cards and the edge of the home: photographed from the real 3D person in the mirror room, once per look, then kept on this phone
// await faceOf(stage, V, who, data) -> address of the picture (or null). who: 0 or 1, data: { look, wear }. Nothing of it is ever seen on the screen: the picture is taken between two frames
// V is the mirror room (ta_studio.js). While it is on the screen only the person in it can be photographed: await snap(stage, V)
import * as T from './ta_three.js';
const W = 300, H = 342, KEY = 'ta.face', HAVE = {}, v3 = new T.Vector3(), cam = new T.PerspectiveCamera(13, W / H, .1, 40), size = new T.Vector2(), old = new T.Vector4();
const sign = d => { const { S, ...look } = d.look; let h = 7; for (const c of JSON.stringify([look, d.wear.day || d.wear])) h = (h * 31 + c.charCodeAt(0)) | 0; return 'v5' + h; };
const kept = who => { try { return JSON.parse(localStorage.getItem(KEY + who) || 'null'); } catch { return null; } }, keep = (who, q) => { HAVE[who] = q; try { localStorage.setItem(KEY + who, JSON.stringify(q)); } catch {} };
const later = ms => new Promise(r => setTimeout(r, ms));
// the last picture of somebody, at once, even when the look has changed since
export const lastFace = who => (HAVE[who] ||= kept(who))?.url || null;
// the picture is taken at once, between two frames; only a quarter of a second later, when the graphics card is done with it, it is made small and turned into a file. So nothing on the screen ever waits for it
export async function snap(stage, V, s = 1) {   // s: how much larger than usual (the tiles of the creator)
  const P = V.P, r = stage.r, c = r.domElement, room = stage.room; if (!P || r.getContext().isContextLost()) return null; r.getSize(size); const dpr = r.getPixelRatio(), px = Math.min(W * 2 * s, Math.floor(size.x * dpr), Math.floor(size.y * dpr * W / H)), w = px / dpr, h = w * H / W;   // twice as large as needed where the canvas allows it: clean edges
  let shot; const turn = P.g.rotation.y, mood = P.mood, sun = V.scene.children.find(q => q.isDirectionalLight && q.castShadow), at = sun && sun.position.clone(), hid = V.scene.children.filter(q => q.isMesh && q.visible); r.getViewport(old);
  for (let k = 0; k < 8 && P.at && P.inf && P.inf[P.at.blinkL] > .04; k++) P.tick(.05);   // never with closed eyes
  try { P.g.rotation.y = .3; P.mood = { ...mood, smile: .6 }; P.g.updateMatrixWorld(true); const big = P.big || 1, e = P.eyeAt(v3), y = e.y - .035 * big, x = e.x, z = e.z, d = .44 * big / 2 / Math.tan(6.5 * Math.PI / 180); cam.position.set(x, y + .05 * big, z + d); cam.lookAt(x, y, z); cam.near = d - 1.5; cam.far = d + 3; cam.updateProjectionMatrix(); for (const q of hid) q.visible = false; if (sun) sun.position.set(-1.9, 2.8, 2.6);
    r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.setScissorTest(true); r.shadowMap.needsUpdate = true; r.clear(); r.render(V.scene, cam);
    shot = createImageBitmap(c, 0, c.height - Math.round(h * dpr), Math.round(w * dpr), Math.round(h * dpr)); }
  finally { P.g.rotation.y = turn; P.mood = mood; if (sun) sun.position.copy(at); for (const q of hid) q.visible = true; r.setScissorTest(false); r.setViewport(old); r.shadowMap.needsUpdate = true; r.clear(); if (room) { if (room.paint) room.paint(r); else r.render(room.scene, room.cam); } stage.wake(200); }
  const b = await shot; await later(260); const o = document.createElement('canvas'); o.width = Math.round(W * s); o.height = Math.round(H * s); const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, o.width, o.height); b.close(); const f = await new Promise(ok => o.toBlob(ok, 'image/webp', .84));
  return f && f.size > 2500 ? new Promise(ok => { const q = new FileReader(); q.onload = () => ok(q.result); q.onerror = () => ok(null); q.readAsDataURL(f); }) : null;   // an empty picture is much smaller
}
let line = Promise.resolve();
export function faceOf(stage, V, who, d) {
  if (!d || !d.look || !d.wear) return Promise.resolve(null); const s = sign(d), q = HAVE[who] ||= kept(who); if (q && q.s === s) return Promise.resolve(q.url);
  return line = line.catch(() => 0).then(async () => { if (HAVE[who] && HAVE[who].s === s) return HAVE[who].url; if (stage.room === V) return lastFace(who); await V.set(d.look, d.wear.day || d.wear); await new Promise(requestAnimationFrame); if (stage.room === V || document.hidden) return lastFace(who); const url = await snap(stage, V); if (url) keep(who, { s, url }); return url || lastFace(who); });
}
// at "Done" in the creator: the person is already in the mirror room, so it costs nothing
export async function faceNow(stage, V, who, d) { const url = await snap(stage, V).catch(() => null); if (url) keep(who, { s: sign(d), url }); return url; }
