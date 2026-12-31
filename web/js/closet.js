// Wardrobes on the hunting grounds: climb in, shut the door behind you and look out through the slats.
import * as T from 'three';
import { V, solid, closest, merge } from './solids.js';
const BX = new T.BoxGeometry(1, 1, 1), PI = Math.PI, O = { d: 0, n: V(), s: null }, W = 1.7, D = 1.36, H = 2.1, DW = 1.02, DH = 1.86, qy = a => new T.Quaternion().setFromAxisAngle(V(0, 1, 0), a);
const COL = ['#6b4527', '#7a5a3c', '#4f5563', '#5b4a63', '#6a3f35'];
const body = c => { const s = '#' + new T.Color(c).multiplyScalar(.72).getHexString(), P = [[BX, s, 0, H / 2, -D / 2, W, H, .1], [BX, c, 0, H + .03, 0, W + .16, .1, D + .16], [BX, s, 0, .03, 0, W, .05, D], [BX, c, 0, (H + DH) / 2, D / 2, DW, H - DH, .1]]; for (const k of [-1, 1]) P.push([BX, c, k * W / 2, H / 2, 0, .1, H, D + .1], [BX, c, k * (W + DW) / 4, H / 2, D / 2, (W - DW) / 2, H, .1]); P.push([BX, '#8b8f94', 0, 1.9, -.1, W - .1, .035, .035]); for (const [x, q] of [[-.5, '#7a2b28'], [.42, '#2f5d73']]) P.push([BX, q, x, 1.58, -.3, .07, .6, .36]); return merge(P); };
// slats with gaps from the paws up to above the eyes
const leaf = c => { const s = '#' + new T.Color(c).multiplyScalar(.86).getHexString(), P = [[BX, c, .06, DH / 2, 0, .12, DH - .03, .07], [BX, c, DW - .06, DH / 2, 0, .12, DH - .03, .07], [BX, s, DW / 2, .17, 0, DW, .3, .07], [BX, s, DW / 2, DH - .16, 0, DW, .28, .07]]; for (let y = .4; y < DH - .34; y += .135) P.push([BX, s, DW / 2, y, 0, DW - .2, .055, .03, .5]); for (const z of [-.07, .07]) P.push([BX, '#c9962f', DW - .06, .86, z, .035, .16, .035]); return merge(P); };
const mat = new T.MeshLambertMaterial({ vertexColors: true });
export function closets(list, doors, n = 5) {
  for (const a of list) {
    if (!a.lights?.length || !a.any && a.id) continue; let s = 9000 + a.id * 131; const r = () => (s = s * 16807 % 2147483647) / 2147483647, free = (x, z, k) => [.3, 1, 1.75].every(y => { closest(V(x, y, z), k + .1, O, true); return O.d >= k; });
    const any = a.any || (() => { const b = r() * 2 * PI, q = Math.sqrt(r()) * 30; return [Math.cos(b) * q, Math.min(-34, Math.sin(b) * q - 66)]; }), far = [...a.start, a.exit, ...a.far].filter(Boolean), mid = [...a.lights, ...(a.jobs || []).map(j => j.p || j), ...(a.huts || []).map(h => h.door.p), ...(a.gates || []).map(d => d.p), ...(a.box || []).map(b => b.p), ...a.by, ...(a.pads || []), ...(a.plat || [])].filter(p => p && p.x !== undefined), L = [];
    for (const [gap, k] of [[13, 1.35], [10, 1.25], [7, 1.12]]) for (let i = 0; i < 500 && L.length < n; i++) {
      let [x, z] = any(); if (!free(x, z, k) || a.wet?.(V(x, 0, z)) || L.some(q => Math.hypot(q.x - x, q.z - z) < gap) || far.some(q => Math.hypot(q.x - x, q.z - z) < 3.6) || mid.some(q => Math.hypot(q.x - x, q.z - z) < 2.1)) continue;
      // the door looks where there is most room, the back goes to the wall
      let ry = 0, m = -1; for (let j = 0; j < 4; j++) { const A = j * PI / 2 + (a.id ? 0 : .5), dx = Math.sin(A), dz = Math.cos(A); let l = 0; while (l < 7 && free(x + dx * l, z + dz * l, .4)) l += .5; if (l > m) { m = l; ry = A; } } if (m < 2.5) continue; const dx = Math.sin(ry), dz = Math.cos(ry); for (let j = 0; j < 10 && free(x - dx * .1, z - dz * .1, .98) && !a.wet?.(V(x - dx * .8, 0, z - dz * .8)); j++) { x -= dx * .1; z -= dz * .1; } L.push({ x, z, ry });
    }
    const col = COL[a.id % COL.length], G = body(col), F = leaf(col); a.closets = L.map(({ x, z, ry }) => {
      const p = V(x, 0, z), q = qy(ry), at = (u, y, w) => V(u, y, w).applyQuaternion(q).add(p), sb = (u, y, w, a1, b, c) => solid.box(at(u, y, w), V(a1 / 2, b / 2, c / 2), q); const g = new T.Mesh(G, mat); g.position.copy(p); g.quaternion.copy(q); a.g.add(g);
      sb(0, H / 2, -D / 2, W, H, .12); sb(0, H + .03, 0, W + .16, .12, D + .16); sb(0, (H + DH) / 2, D / 2, DW, H - DH, .12); for (const k of [-1, 1]) { sb(k * W / 2, H / 2, 0, .12, H, D + .1); sb(k * (W + DW) / 4, H / 2, D / 2, (W - DW) / 2, H, .12); }
      return doors.add({ zone: a.id, parent: a.g, p: at(0, 0, D / 2), q, w: DW, h: DH, geo: F, d: .06, bx: DW / 2 + .17, by: .8, bs: .15, box: { p, i: q.clone().invert(), w: W / 2, d: D / 2, h: H } });
    });
  }
}
export const within = (b, p) => { const v = V().copy(p).sub(b.p).applyQuaternion(b.i); return Math.abs(v.x) < b.w && Math.abs(v.z) < b.d && v.y > -.2 && v.y < b.h; };
