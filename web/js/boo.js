// The jump scare: whoever has caught you is suddenly right in front of your eyes, for less than a second.
import * as T from 'three';
import { V } from './solids.js';
const LEN = .85, REST = 18, NEAR = { mut: .5, rob: .56, mim: .46, toad: .76, her: .4 }, LOW = { mut: .03, rob: .0, mim: 0, toad: -.02, her: 0 }, TURN = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI);
export function boo({ scene, renderer, snd, make, on }) {
  const M = {}; let t = 0, rest = 0, m = null; const dark = new T.Mesh(new T.SphereGeometry(4, 16, 10), new T.MeshBasicMaterial({ color: '#050202', side: T.BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false })); dark.renderOrder = 90; dark.frustumCulled = false; dark.visible = false; dark.onBeforeRender = () => renderer.clearDepth(); scene.add(dark);
  // his own copy of the beast: it is drawn over everything and shines a little by itself, or in the dark there would be nothing to see
  const get = k => { if (M[k]) return M[k]; const h = M[k] = make(k), done = new Map(); h.all.traverse(o => { o.renderOrder = 91; o.castShadow = false; if (!o.material) return; const one = a => { if (done.has(a)) return done.get(a); const c = a.clone(); c.onBeforeCompile = a.onBeforeCompile; c.customProgramCacheKey = a.customProgramCacheKey; c.transparent = true; c.fog = false; if (c.emissive && c.emissive.getHex() === 0) { if (!h.c) c.color.multiply(new T.Color('#b46a54')); c.emissive.set(h.c ? '#15120f' : '#240804'); } done.set(a, c); return c; }; o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); }); return h; };
  const X = {
    get t() { return t; }, ready(k) { if (on()) get(k); },
    go(k) { if (!on() || rest > 0 || t > 0 || !NEAR[k]) return false; m = get(k); m.kindB = k; m.new = 1; t = LEN; rest = REST; snd.boo(k); return true; },
    stop() { if (t > 0) { t = 0; m.off(); dark.visible = false; } },
    draw(dt, eye, q) {
      rest = Math.max(0, rest - dt); if (t <= 0) return; if ((t -= dt) <= 0) { t = 0; m.off(); dark.visible = false; return; } const k = m.kindB, a = LEN - t, D = NEAR[k] + 1.6 * Math.max(0, 1 - a / .11) ** 2 - .06 * a, j = .018 * (1 - a / LEN), h = V((Math.random() - .5) * j, LOW[k] + (Math.random() - .5) * j, -D).applyQuaternion(q).add(eye), fq = q.clone().multiply(TURN), w = m.scaleB || 1;
      const hands = [-1, 1].map(s => ({ p: V(s * (.4 + D * .12) * w, -.3, -D * .72).applyQuaternion(q).add(eye), q: fq, curl: [0, 0, 0, 0, 0] })), o = { h, q: fq, hands, v: V(), rev: k === 'rob' ? 1 : 0, talk: 1 }; if (m.say !== undefined || k === 'toad') m.say = .6; if (m.new) { m.new = 0; for (let i = 0; i < 26; i++) m.wear(.09, o); } m.wear(Math.max(dt, .001), o); m.all.position.set(0, 0, 0); dark.visible = true; dark.position.copy(eye); dark.material.opacity = Math.min(.96, a * 14) * Math.min(1, t * 9);
    }
  }; return X;
}
