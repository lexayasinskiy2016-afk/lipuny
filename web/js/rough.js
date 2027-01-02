// Rough play: the prey is thrown, hits a wall, is beaten against it, or sits on the monster's shoulder.
import { V } from './solids.js';
export const HARD = 8.5, FAR = 2.5, THUD = 3.6; // m/s into a wall that end a flight for good, how far he must have flown by then, and the speed of a loud knock
// the harder the blow, the more it takes: s: speed of the hand into the wall, m/s. 1 is an ordinary one, a light tap is half of it, the strongest 3.5
export const LIFE = 7, force = s => Math.min(3.5, Math.max(.5, (Math.max(0, +s || 5) / 5) ** 1.45));
// the harm was a and is b now: how many arms came off at that moment, and whether it is over
export const knock = (a, b) => ({ end: b >= LIFE - .01, arms: (a < 3 && b >= 2.99) + (a < 5 && b >= 4.99) });
// the speed a hand gives: own: of the arm alone, v: of the monster itself. A slow hand just lets go
export const lob = (own, v) => own.length() > 2.2 ? { v: own.clone().multiplyScalar(1.9).add(v).clampLength(0, 17).toArray().map(x => +x.toFixed(2)), far: 1 } : { v: own.clone().add(v).toArray().map(x => +x.toFixed(2)) };
// where the one on the shoulder is: i: 0 left, 1 right, q: where the monster looks
export const perch = (h, q, i) => { const f = V(0, 0, -1).applyQuaternion(q), l = Math.hypot(f.x, f.z) || 1, s = i ? 1 : -1, x = f.x / l, z = f.z / l; return V(h.x - z * .5 * s - x * .12, h.y + .02, h.z + x * .5 * s - z * .12); };
// one moment of a flight. o: { h, v, fly }, move(): pushes o.h out of things and takes the speed into them away.
// Gives back the hardest hit: { into, n, p } or null
export function soar(o, dt, G, move) {
  const k = Math.max(1, Math.ceil(o.v.length() * dt / .07)), b = V(); let hit = null; o.fly.t += dt;
  for (let i = 0; i < k; i++) { o.v.y -= G * dt / k; b.copy(o.v); o.h.addScaledVector(o.v, dt / k); const g = move(), d = b.sub(o.v), into = d.length(); if (into > 1.2) { const n = d.clone().divideScalar(-into); if (!hit || into > hit.into) hit = { into, n, p: o.h.clone().addScaledVector(n, -.24) }; if (into > 2) o.v.addScaledVector(n, into * .38); } if (g) { const s = Math.exp(-dt / k * 2.2); o.v.x *= s; o.v.z *= s; } }
  return hit;
}
export const landed = (o, ground) => o.fly.t > 3 || o.fly.t > .15 && ground && o.v.length() < 2.6;
