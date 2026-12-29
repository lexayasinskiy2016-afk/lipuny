// Small things for the headset: a watch on the left wrist, a high five, and soft dark edges against motion sickness.
import * as T from 'three';
import { V, merge } from './solids.js';
const BX = new T.BoxGeometry(1, 1, 1), CY = new T.CylinderGeometry(1, 1, 1, 24);
export function wrist({ S, H, cam, hand, pals, same, xr, opt, buzz, snd, gore, say, tell, info, role }) {
  // the watch looks out of the back of the hand
  const g = new T.Group(), c = document.createElement('canvas'), t = new T.CanvasTexture(c); c.width = 256; c.height = 192; t.colorSpace = T.SRGBColorSpace; g.position.set(0, .06, .068); hand.add(g);
  g.add(new T.Mesh(merge([[BX, '#22282a', 0, 0, 0, .066, .012, .052], [BX, '#5b3a22', 0, -.02, 0, .072, .044, .024], [CY, '#d8a63a', .035, 0, 0, .004, .006, .004, 0, 0, Math.PI / 2]]), new T.MeshLambertMaterial({ vertexColors: true }))); const f = new T.Mesh(new T.PlaneGeometry(.06, .046).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: t, toneMapped: false })); f.position.y = .0066; g.add(f); let was = '', wt = 0;
  const show = () => { const [a, b, d, col] = info(), k = [a, b, d, col].join('|'); if (k === was) return; was = k; const x = c.getContext('2d'); x.fillStyle = '#08130f'; x.fillRect(0, 0, 256, 192); x.textAlign = 'center'; x.textBaseline = 'middle'; const p = (s, y, z, q) => { x.fillStyle = q; x.font = `700 ${z}px "Arial Narrow",Arial,sans-serif`; x.fillText(s, 128, y, 240); }; p(a, 52, 72, '#8dffc4'); p(b, 114, 42, '#ffe45c'); p(d, 160, 34, col); t.needsUpdate = true; };
  // dark edges while you move fast
  const R = new T.Mesh(new T.RingGeometry(.52, 3, 48, 1), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { k: { value: 0 }, r: { value: 1 } }, vertexShader: 'varying float d; void main(){ d = length(position.xy); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float d; uniform float k, r; void main(){ gl_FragColor = vec4(0., 0., 0., k * smoothstep(r, r + .35, d)); }' })); R.position.z = -.8; R.renderOrder = 98; R.frustumCulled = false; R.visible = false; cam.add(R);
  // two open hands meet
  let cool = 0; const clap = (p, f, i) => { cool = 1; snd.slap(1); snd.coin?.(); gore.burst(p, 4, V(0, 1, 0), 1.4); if (i >= 0) buzz(H[i], 1, 90); say(`${f.name}: дай пять!`, 1.4); };
  return { clap, // a hand of this friend near enough for a clap by click
    near(d) { let b = null; for (const f of pals.values()) { if (!f.live || !same(f) || f.role && !f.fake || f.dead || f.gone) continue; const v = f.h.clone().sub(S.h), l = v.length(); if (l < 1.5 && v.divideScalar(l).dot(d) > .75 && (!b || l < b.l)) b = { f, l }; } return b?.f; }, five(f, i = 1) { if (cool > 0) return; const p = f.H[1].p.distanceTo(S.h) < f.H[0].p.distanceTo(S.h) ? f.H[1].p : f.H[0].p; clap(p.clone(), f, i); tell(f.id, { e: 'five' }); return p; },
    heard(f) { if (cool > 0) return; let i = 0, b = 9; for (const [k, h] of H.entries()) for (const o of f.H) { const d = h.p.distanceTo(o.p); if (d < b) { b = d; i = k; } } clap(H[i].p.clone(), f, i); },
    step(dt) {
      cool = Math.max(0, cool - dt); const on = xr(); g.visible = on && !role() && !H[0].lost && !S.dead; if (g.visible && (wt -= dt) < 0) { wt = .3; show(); }
      const v = S.v.length(), k = on && opt.tun ? Math.min(1, Math.max(0, (v - 1.2) / 3)) : 0, u = R.material.uniforms; u.k.value += (k - u.k.value) * (1 - Math.exp(-dt * 8)); u.r.value = opt.tun > 1 ? .52 : .72; R.visible = u.k.value > .02;
      if (!on || cool > 0 || role() || S.dead || S.hold) return; for (const f of pals.values()) if (f.live && same(f) && !(f.role && !f.fake) && !f.dead && !f.gone) for (const [i, h] of H.entries()) { if (!h.on || h.lost || h.touch || h.grip || h.item || h.curl[1] > .55) continue; for (const o of f.H) if (!o.lost && !(o.curl?.[1] > .6) && h.p.distanceTo(o.p) < .13) { clap(h.p.clone(), f, i); tell(f.id, { e: 'five' }); return; } }
    } };
}
