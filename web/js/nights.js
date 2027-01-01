// Every hunt is a different night: one rule is changed. And what frightens between the meetings with the monster, and the last minute, when he is furious.
import * as T from 'three';
import { V, closest } from './solids.js';
import { clear } from './monster.js';
import { straight } from './nav.js';
export const EAR = 1, ANGEL = 2, WEAK = 3, SHY = 4, GROW = 5, SHORT = 6;
export const NIGHTS = [null,
  ['ОН СЛЕПОЙ, НО ВСЁ СЛЫШИТ', 'Ходи медленно и молчи. Побежишь или закричишь — услышит'],
  ['НЕ ОТВОДИ ВЗГЛЯД', 'Пока смотришь на монстра вблизи, он стоит, но секунд через пять вырвется. Отвернёшься — побежит ещё быстрее'],
  ['ФОНАРИКИ САДЯТСЯ', 'Батарейка кончается вдвое быстрее. Заряжают только светлячки'],
  ['СВЕТЛЯЧКИ ПРЯЧУТСЯ', 'Издалека их не видно. Ищи, пока не подойдёшь близко'],
  ['ОН СТАНОВИТСЯ СИЛЬНЕЕ', 'Каждый ваш светлячок делает монстра быстрее'],
  ['КОРОТКАЯ НОЧЬ', 'Всего 3 светлячка и 1 задание, но он злой с самого начала']
];
// does this one look at p
export const looks = (h, q, p) => { const v = V().copy(p).sub(h), l = v.length(); return l < 16 && v.dot(V(0, 0, -1).applyQuaternion(q)) / (l || 1) > .74 && clear(h, p); };
const rnd = Math.random, any = a => a[Math.floor(rnd() * a.length)], O = { d: 0, n: V(), s: null };
export function nerves({ scene, S, snd, glow, leafs, zone, make, on, say, buzz, H, xr }) {
  let t = 22, last = '', sh = null; const models = {}, eyes = new T.MeshBasicMaterial({ color: '#ff3a20', toneMapped: false, fog: false }), pale = new T.MeshLambertMaterial({ color: '#c9cdc4', emissive: '#20241f' });
  const ahead = (q, a) => { const f = V(0, 0, -1).applyQuaternion(q).setY(0).normalize(); return f.applyAxisAngle(V(0, 1, 0), a); }, later = (n, gap, f) => { for (let i = 0; i < n; i++) setTimeout(() => S.play && !S.dead && f(i), i * gap); };
  const gone = () => { if (sh) { sh.m.off(); sh.e.visible = false; sh = null; } };
  const DO = {
    steps(eye, q) { const b = ahead(q, Math.PI + (rnd() - .5)), n = 4 + Math.floor(rnd() * 3); later(n, 430 - n * 20, i => snd.thump(eye.clone().addScaledVector(b, 8 - i * 1.15).setY(.1), .55 + i * .09)); return 1; },
    whisper(eye, q) { snd.whisper(eye.clone().addScaledVector(ahead(q, Math.PI + (rnd() < .5 ? -.9 : .9)), .7)); return 1; },
    breath(eye, q) { later(3, 950, () => snd.breath(S.h.clone().addScaledVector(ahead(q, Math.PI), .8))); return 1; },
    light() { if (!glow.lit) return 0; glow.sick = 1.6; snd.glitch(S.h); return 1; },
    knock(eye) { const a = rnd() * 6.28, p = eye.clone().add(V(Math.cos(a) * 5, 0, Math.sin(a) * 5)); later(3, 260, () => { snd.thump(p, .9); snd.clank(p, .12); }); return 1; },
    // a wardrobe opens all by itself
    door(eye) { const L = leafs.L.filter(D => D.box && D.zone === zone() && !D.open && D.p.distanceTo(eye) < 15 && D.p.distanceTo(eye) > 3 && !leafs.hid(zone(), eye)); if (!L.length) return 0; leafs.press(any(L).id, true); return 1; },
    // somebody stands between the trees; look closer and there is nobody
    shadow(eye, q, kind) { if (leafs.hid(zone(), eye)) return 0; for (let i = 0; i < 14; i++) { const d = 8 + rnd() * 4, a = (rnd() < .5 ? -1 : 1) * (.32 + rnd() * .4), p = eye.clone().addScaledVector(ahead(q, a), d).setY(eye.y); closest(p.clone().setY(1), 1, O, true); p.y = Math.max(0, eye.y - .56) + 1.2; if (O.d < .5 || !straight(eye, p, eye.y, .2) || !straight(p, eye, p.y, .2)) continue; let m = models[kind]; if (!m) { m = models[kind] = make(kind); m.all.traverse(o => { if (o.material) o.material = pale; o.castShadow = false; }); } const e = m.eyes2 || (m.eyes2 = (() => { const g = new T.Group(); for (const s of [-1, 1]) { const b = new T.Mesh(new T.SphereGeometry(.05, 8, 6), eyes); b.position.set(s * .1, .05, 0); g.add(b); } scene.add(g); return g; })()); sh = { m, e, p, t: 5, s: 0, new: 1 }; return 1; } return 0; }
  };
  return {
    DO, get shadow() { return sh; }, reset() { t = 22; gone(); },
    step(dt, { eye, q, dist, bag, kind, calm }) {
      if (sh) { const v = eye.clone().sub(sh.p), d = v.length(), look = -v.dot(V(0, 0, -1).applyQuaternion(q)) / (d || 1), y = Math.atan2(-v.x, -v.z), fq = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), y), f = v.clone().setY(0).normalize(), r = V(f.z, 0, -f.x); const o = { h: sh.p, q: fq, hands: [-1, 1].map(s => ({ p: sh.p.clone().addScaledVector(r, s * .5).add(V(0, -.75, 0)), q: fq, curl: [.2, .2, .2, .2, .2] })), v: V(), rev: 0, talk: 0 }; if (sh.new) { sh.new = 0; for (let i = 0; i < 16; i++) sh.m.wear(.08, o); } sh.m.wear(dt, o); sh.e.visible = true; sh.e.position.copy(sh.p).addScaledVector(f, .34); sh.e.quaternion.copy(fq); sh.t -= dt; sh.s = look > .965 ? sh.s + dt : sh.s; if (sh.t < 0 || sh.s > .7 || d < 6 || !calm) { if (sh.s > .7) { snd.whisper(sh.p); glow.sick = .5; } gone(); } }
      if (!on() || !calm) { t = Math.max(t, 6); return; } if (dist < 12) return; if ((t -= dt) > 0) return; const K = Object.keys(DO).filter(k => k !== last); let k = any(K), ok = DO[k](eye, q, kind); if (!ok) { k = last === 'steps' ? 'whisper' : 'steps'; ok = DO[k](eye, q, kind); } last = k; t = Math.max(8, 21 - bag * 2) * (.7 + rnd() * .7); if (xr()) for (const h of H) buzz(h, .2, 60);
    }
  };
}
