// A torch: it lives on the left hand, eats its battery, and dazzles a monster who looks into it.
import * as T from 'three';
import { V, merge } from './solids.js';
import { clear } from './monster.js';
const CY = new T.CylinderGeometry(1, 1, 1, 14), PI = Math.PI, LAST = 80, FILL = 120, FAR = 8, HOLD = .55, REST = 9;
const G = merge([[CY, '#2b3034', 0, 0, .02, .021, .15, .021, PI / 2], [CY, '#d8a63a', 0, 0, -.045, .024, .012, .024, PI / 2], [CY, '#3b4146', 0, 0, -.075, .034, .045, .034, PI / 2]]);
export function torch({ scene, cam, S, H, xr, snd, say, buzz, drain = () => 1, bright = () => 1, pals, same, role, tell, hello, may, dark, touch }) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true }), lens = (c = '#fff3cf') => { const m = new T.Mesh(new T.CircleGeometry(.03, 16).rotateY(PI), new T.MeshBasicMaterial({ color: c, toneMapped: false })); m.position.z = -.099; return m; };
  const g = new T.Group(), eye = lens(), led = new T.Mesh(new T.SphereGeometry(.007, 8, 6), new T.MeshBasicMaterial({ color: '#3ddc84', toneMapped: false })); led.position.set(0, .024, .03); g.add(new T.Mesh(G, mat), eye, led); scene.add(g); g.visible = false;
  // one lamp for the whole world: yours, or the nearest friend's while yours is off
  const L = new T.SpotLight('#ffe7bd', 0, 30, .6, .75, .85); L.castShadow = false; scene.add(L, L.target);
  // the beam of a friend, seen from the side
  const cone = (() => { const c = new T.ConeGeometry(1.5, 5, 18, 1, true).translate(0, -2.5, 0).rotateX(PI / 2), n = c.attributes.position, k = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) k.fill(.2 * Math.max(0, 1 + n.getZ(i) / 5), i * 3, i * 3 + 3); c.setAttribute('color', new T.BufferAttribute(k, 3)); return c; })(), beamM = new T.MeshBasicMaterial({ color: '#ffe7bd', vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false });
  const white = new T.Mesh(new T.SphereGeometry(.13, 12, 8), new T.MeshBasicMaterial({ color: '#fffbe8', side: T.BackSide, transparent: true, opacity: 0, depthTest: false, fog: false, toneMapped: false })); white.renderOrder = 100; white.visible = false; cam.add(white);
  const p = V(), d = V(), hit = new Map(); let was = false, hint = 0, glare = 0, poke = false, low = false;
  const X = {
    may, sick: 0, on: false, b: 1, get lit() { return X.on && X.b > 0 && may(); }, g, L,
    flip(v = !X.on) { if (!may()) return; if (v && X.b < .03) { snd.key(); say('Батарейка села. Подожди или найди светлячка', 2); return; } if (v === X.on) return; X.on = v; snd.key(); if (xr()) buzz(H[0], .4, 30); hello(); },
    fill(k) { X.b = Math.min(1, X.b + k); },
    blind(t = 1.5) { glare = t; snd.glitch(S.h); say('Тебя ослепили!', 1.4); },
    step(dt) {
      const D = dark() && may(); if (D && !was) { X.b = 1; X.on = true; hint = 6; hello(); } if (!may() && X.on) { X.on = false; hello(); } was = D;
      if (hint > 0 && (hint -= dt) <= 0 && D) say(`Темно! Фонарик: ${xr() ? 'X на левой руке' : touch ? 'кнопка «Свет»' : 'клавиша T'}. Посвети монстру в лицо, и он ослепнет`, 5);
      glare = Math.max(0, glare - dt); if (X.on) { X.b = Math.max(0, X.b - dt / LAST * drain()); if (!low && X.b < .15) { low = true; say('Батарейка садится!', 1.8); } if (X.b <= 0) { X.on = false; snd.key(); hello(); say('Фонарик погас', 1.8); } } else if (drain() <= 1) X.b = Math.min(1, X.b + dt / FILL); X.sick = Math.max(0, X.sick - dt); if (X.b > .3) low = false;
      // bare hands have no buttons: tap the torch with the other hand
      if (xr() && !H[0].pad && H[0].on && H[1].on && may()) { const t = V(0, 0, -.1).applyQuaternion(H[1].q).add(H[1].p).distanceTo(g.position) < .06; if (t && !poke) X.flip(); poke = t; }
      for (const [k, h] of hit) { h.r = Math.max(0, h.r - dt); if (!pals.has(k)) hit.delete(k); } if (!X.lit || S.dead > 0 || S.hold) return;
      for (const f of pals.values()) { if (!f.role || f.fake || !f.live || !same(f) || f.ko > 0) continue; const h = hit.get(f.id) || { t: 0, r: 0 }; hit.set(f.id, h); if (h.r > 0) continue; const v = f.h.clone().sub(p), l = v.length(), look = V(0, 0, -1).applyQuaternion(f.q).dot(v) / (l || 1); if (l < FAR && v.dot(d) / (l || 1) > .965 && look < .1 && clear(p, f.h)) h.t += dt; else h.t = Math.max(0, h.t - dt * 2); if (h.t > HOLD) { h.t = 0; h.r = REST; tell(f.id, { e: 'glare' }); snd.growl(f.h, true); buzz(H[0], .8, 120); say('Ослепил! Беги!', 1.6); } }
    },
    draw(eyeP, q, now) {
      const mine = may() && !role() && !(S.dead > 0) && !S.hold && !S.spec, v = xr(); g.visible = mine && (v ? !H[0].lost && !H[0].item : true) && (X.on || dark()); if (v) { d.set(0, 0, -1).applyQuaternion(H[0].aim); p.copy(H[0].p).addScaledVector(d, .06); p.y += .045; g.quaternion.copy(H[0].aim); } else { d.set(0, 0, -1).applyQuaternion(q); p.set(-.27, -.2, -.42).applyQuaternion(q).add(eyeP); g.quaternion.copy(q); } g.position.copy(p);
      const lit = X.lit && mine, fl = X.sick > 0 ? Math.sin(now / 23) * Math.sin(now / 61) > .1 ? 1 : .04 : X.b < .15 && Math.sin(now / 37) * Math.sin(now / 91) > .25 ? .25 : 1; eye.material.color.set(lit ? '#fff3cf' : '#3a3a38'); led.material.color.set(X.b > .5 ? '#3ddc84' : X.b > .2 ? '#ffc93c' : '#e0452f');
      let I = 0; if (lit) { I = 30 * fl * bright(); L.position.copy(p); L.target.position.copy(p).addScaledVector(d, 5); if (!v) L.target.position.addScaledVector(V(.27, .2, 0).applyQuaternion(q), 1.15); }
      let best = null, bd = 22; for (const f of pals.values()) { const on = f.lit && f.live && same(f) && !f.role && !f.dead && !f.gone; if (!on) { if (f.beam) f.beam.visible = false; continue; } if (!f.beam) { f.beam = new T.Mesh(cone, beamM); f.beam.add(new T.Mesh(G, mat), lens()); scene.add(f.beam); } f.beam.visible = true; const h = f.H[0]; f.beam.quaternion.copy(f.xr ? h.q : f.q); f.beam.position.copy(h.p).add(V(0, .05, -.05).applyQuaternion(f.beam.quaternion)); const l = f.h.distanceTo(eyeP); if (l < bd) { bd = l; best = f; } }
      if (!lit && best) { I = 26 * bright(); L.position.copy(best.beam.position); L.target.position.set(0, 0, -5).applyQuaternion(best.beam.quaternion).add(L.position); } L.intensity = I; white.material.opacity = Math.min(.97, glare * 1.3); white.visible = glare > 0;
    },
    gone(f) { if (f.beam) { scene.remove(f.beam); f.beam = null; } },
    text: () => may() && (dark() || X.on) ? `фонарик ${Math.round(X.b * 100)}%${X.on ? '' : ' (выкл)'}` : ''
  }; return X;
}
