// A monster's hand with real joints: every finger is a chain of stiff pieces, bent by the same five numbers as a lipun's
// hand (index, middle, ring, thumb, little: 0 straight, 1 closed). Fingers point to -Z, the palm faces -Y.
import * as T from 'three';
import { V, merge } from './solids.js';
const S = new T.SphereGeometry(1, 10, 7), CAPS = new T.CapsuleGeometry(1, 1, 3, 8), CO = new T.ConeGeometry(1, 1, 8), PI = Math.PI, Q = T.Quaternion, AX = V(1, 0, 0);
// pieces of a finger in the space of its joint, pointing to -Z
export const bone = (c, r, l) => [[CAPS, c, 0, 0, -l / 2, r, (l + r) / 3, r, -PI / 2], [S, c, 0, 0, 0, r * 1.25]];
export const nail = (c, r, l) => [[CO, c, 0, 0, -l / 2, r, l, r, -PI / 2]];
export const ball = (c, x, y, z, a, b = a, d = a) => [[S, c, x, y, z, a, b, d]];
// f: which number bends it, at: the root, yaw: where it points, roll: turns the bending side, lift: how high it stands when open,
// bones: [length, pieces, how much this joint bends], least: a finger that holds something never opens more than this
export class Paw {
  constructor(mat, palm, fingers) {
    const geo = [merge(palm)]; this.F = fingers.map(({ f, at, yaw = 0, roll = 0, lift = 0, bones, least = 0, most = 1 }) => ({ f, least, most, at: V(...at), base: new Q().setFromEuler(new T.Euler(lift, yaw, roll, 'ZYX')), now: 0, J: bones.map(([l, parts, k]) => { geo.push(merge(parts)); return { l, k, n: geo.length - 1 }; }) }));
    const p = [], n = [], c = [], ix = []; this.part = geo.map(g => { const o = p.length / 3, A = g.attributes; p.push(...A.position.array); n.push(...A.normal.array); c.push(...A.color.array); for (const i of g.index.array) ix.push(i + o); return { o, n: A.position.count, p: A.position.array, w: A.normal.array }; });
    const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); this.F.forEach(F => this.bend(F, .15)); this.mesh = new T.Mesh(g, mat); this.mesh.paw = this;
  }
  bend(F, c) {
    F.now = c; const P = this.g.attributes.position, N = this.g.attributes.normal, q = new Q(), turn = new Q(), o = F.at.clone(), v = V(); let a = 0;
    for (const J of F.J) { a -= c * J.k; q.copy(F.base).multiply(turn.setFromAxisAngle(AX, a)); const g = this.part[J.n]; for (let i = 0; i < g.n; i++) { v.fromArray(g.p, i * 3).applyQuaternion(q).add(o); P.setXYZ(g.o + i, v.x, v.y, v.z); v.fromArray(g.w, i * 3).applyQuaternion(q); N.setXYZ(g.o + i, v.x, v.y, v.z); } o.add(v.set(0, 0, -J.l).applyQuaternion(q)); }
  }
  // the fingers follow quickly, but never jump; a hand that does not move costs nothing
  set(curl, dt) { const e = 1 - Math.exp(-dt * 26); let n = 0; for (const F of this.F) { const t = Math.min(F.most, Math.max(F.least, curl?.[F.f] ?? .15)), d = t - F.now; if (Math.abs(d) < .006) continue; this.bend(F, Math.abs(d) < .02 ? t : F.now + d * e); n++; } if (n) this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true; return n; }
}
