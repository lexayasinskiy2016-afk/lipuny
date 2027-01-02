// Solid shapes: one signed-distance test per shape drives hands, body, monster and climbing. Plus the mesh builder.
import * as T from 'three';
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const CS = 4, cells = new Map(), a = V(), b = V(), q = new T.Quaternion();
export const solids = [];
function add(s, r) { // r: radius of the bounding circle in xz around s.c
  solids.push(s); s.k = 0; s.in = []; for (let i = Math.floor((s.c.x - r) / CS); i <= Math.floor((s.c.x + r) / CS); i++) for (let j = Math.floor((s.c.z - r) / CS); j <= Math.floor((s.c.z + r) / CS); j++) { const k = i * 1000 + j; if (!cells.has(k)) cells.set(k, []); const c = cells.get(k); c.push(s); s.in.push(c); } return s;
}
// take shapes out of the world again (an edited map)
export function unsolid(L) { const dead = new Set(L); for (const s of dead) for (const c of s.in) { const i = c.indexOf(s); if (i >= 0) c.splice(i, 1); } for (let i = solids.length - 1; i >= 0; i--) if (dead.has(solids[i])) solids.splice(i, 1); }
export const solid = {
  box: (c, h, rot, e) => add({ t: 0, c: c.clone(), h: h.clone(), q: rot ? rot.clone() : new T.Quaternion(), i: rot ? rot.clone().invert() : new T.Quaternion(), ...e }, h.length()),
  cyl: (c, r, hh, e) => add({ t: 1, c: c.clone(), r, hh, ...e }, r),
  cap: (p0, p1, r, e) => add({ t: 2, c: p0.clone().add(p1).multiplyScalar(.5), p0: p0.clone(), d: p1.clone().sub(p0), l2: p0.distanceToSquared(p1), r, ...e }, p0.distanceTo(p1) / 2 + r),
  sph: (c, r, e) => add({ t: 3, c: c.clone(), r, ...e }, r)
};
// distance from p to s; the outward normal goes into n
export function dist(s, p, n) {
  if (s.t === 0) { a.copy(p).sub(s.c).applyQuaternion(s.i); const h = s.h, x = Math.abs(a.x) - h.x, y = Math.abs(a.y) - h.y, z = Math.abs(a.z) - h.z; if (x > 0 || y > 0 || z > 0) { n.set(Math.max(x, 0) * Math.sign(a.x), Math.max(y, 0) * Math.sign(a.y), Math.max(z, 0) * Math.sign(a.z)); const l = n.length(); n.divideScalar(l).applyQuaternion(s.q); return l; } x > y && x > z ? n.set(Math.sign(a.x) || 1, 0, 0) : y > z ? n.set(0, Math.sign(a.y) || 1, 0) : n.set(0, 0, Math.sign(a.z) || 1); n.applyQuaternion(s.q); return Math.max(x, y, z); }
  if (s.t === 1) { a.copy(p).sub(s.c); const l = Math.hypot(a.x, a.z) || 1e-6, x = l - s.r, y = Math.abs(a.y) - s.hh; if (x > 0 || y > 0) { const mx = Math.max(x, 0), my = Math.max(y, 0), d = Math.hypot(mx, my); n.set(a.x / l * mx / d, Math.sign(a.y) * my / d, a.z / l * mx / d); return d; } x > y ? n.set(a.x / l, 0, a.z / l) : n.set(0, Math.sign(a.y) || 1, 0); return Math.max(x, y); }
  if (s.t === 2) { a.copy(p).sub(s.p0); const t = Math.min(1, Math.max(0, a.dot(s.d) / s.l2)); n.copy(a).addScaledVector(s.d, -t); } else n.copy(p).sub(s.c);
  const l = n.length() || 1e-6; n.divideScalar(l); return l - s.r;
}
let stamp = 0; const list = [];
export function near(p, r) { list.length = 0; stamp++; for (let i = Math.floor((p.x - r) / CS); i <= Math.floor((p.x + r) / CS); i++) for (let j = Math.floor((p.z - r) / CS); j <= Math.floor((p.z + r) / CS); j++) { const c = cells.get(i * 1000 + j); if (c) for (const s of c) if (s.k !== stamp && !s.off) { s.k = stamp; list.push(s); } } return list; }
const nn = V();
// the ground is y=0, and deeper where a cellar is dug: [x0, x1, z0, z1, y, ceiling]
export const PITS = [], ground = p => { if (p.y < 2) for (const r of PITS) if (p.y < r[5] && p.x > r[0] && p.x < r[1] && p.z > r[2] && p.z < r[3]) return r[4]; return 0; };
// closest surface within r of p: {d, n}
export function closest(p, r, out, noFloor) { out.d = noFloor ? 9 : p.y - ground(p); out.n.set(0, 1, 0); out.s = null; for (const s of near(p, r)) { const d = dist(s, p, nn); if (d < out.d) { out.d = d; out.n.copy(nn); out.s = s; } } return out.d < r; }
// keep a sphere out of everything; returns true and the last contact normal
export function push(p, r, n) { let hit = false; for (let k = 0; k < 4; k++) { let any = false; { const g = ground(p) + r; if (p.y < g) { p.y = g; n.set(0, 1, 0); hit = true; } } for (const s of near(p, r)) { const d = dist(s, p, nn); if (d < r - 1e-4) { p.addScaledVector(nn, r - d); if (!hit || nn.y > n.y) n.copy(nn); hit = any = true; } } if (!any) break; } return hit; }

/* ---------- mesh builder: everything of one material ends up in one draw call ---------- */
export function builder() {
  const B = {}, C = new T.Color(), v = V(), n = V(), nm = new T.Matrix3(), M = new T.Matrix4(), one = V(1, 1, 1);
  const get = m => B[m] || (B[m] = { p: [], n: [], u: [], c: [], i: [] });
  function geo(m, g, mat, color, tile = 2, shade) { // uv comes from world position so textures never stretch
    const o = get(m), k = o.p.length / 3, P = g.attributes.position, N = g.attributes.normal; nm.getNormalMatrix(mat); C.set(color);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mat); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); o.p.push(v.x, v.y, v.z); o.n.push(n.x, n.y, n.z); const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z); y > x && y > z ? o.u.push(v.x / tile, v.z / tile) : x > z ? o.u.push(v.z / tile, v.y / tile) : o.u.push(v.x / tile, v.y / tile); const s = shade ? shade(v, n) : 1; o.c.push(C.r * s, C.g * s, C.b * s); }
    if (g.index) for (const i of g.index.array) o.i.push(k + i); else for (let i = 0; i < P.count; i++) o.i.push(k + i);
  }
  const rb = new Map();
  function rounded(w, h, d, r) { const key = [w, h, d, r].map(x => x.toFixed(3)).join(); if (rb.has(key)) return rb.get(key); const g = new T.BoxGeometry(w, h, d, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, H = [w / 2 - r, h / 2 - r, d / 2 - r], S = [w, h, d]; for (let i = 0; i < P.count; i++) { const p = [P.getX(i), P.getY(i), P.getZ(i)], e = p.map((x, k) => { const f = Math.round((x / S[k] + .5) * 3); return [-S[k] / 2, -H[k], H[k], S[k] / 2][f]; }), q = e.map((x, k) => Math.max(-H[k], Math.min(H[k], x))), dl = e.map((x, k) => x - q[k]), l = Math.hypot(...dl) || 1; P.setXYZ(i, q[0] + dl[0] / l * r, q[1] + dl[1] / l * r, q[2] + dl[2] / l * r); N.setXYZ(i, dl[0] / l, dl[1] / l, dl[2] / l); } rb.set(key, g); return g; }
  const cylC = new Map(), U = [[8, 5], [12, 8], [18, 12], [6, 4]].map(([a, b]) => new T.SphereGeometry(1, a, b)), unit = r => U[r < .075 ? 3 : r < .2 ? 0 : r < 2.3 ? 1 : 2];
  const api = {
    geo, rounded, B,
    box(m, c, s, o = {}) { const rot = o.rot || (o.ry ? new T.Quaternion().setFromAxisAngle(V(0, 1, 0), o.ry) : new T.Quaternion()); geo(m, o.r === 0 ? new T.BoxGeometry(s.x, s.y, s.z) : rounded(s.x, s.y, s.z, Math.min(o.r || .05, s.x / 2.1, s.y / 2.1, s.z / 2.1)), M.compose(c, rot, one), o.color || '#fff', o.tile, o.shade); return o.ghost ? null : solid.box(c, s.clone().multiplyScalar(.5), rot, o.e); },
    cyl(m, c, r, h, o = {}) { const key = o.seg || (r > .8 ? 24 : 14); const g = new T.CylinderGeometry(o.r1 ?? r, r, h, key, o.hs || 1); geo(m, g, M.makeTranslation(c.x, c.y, c.z), o.color || '#fff', o.tile, o.shade); return o.ghost ? null : solid.cyl(c, Math.max(r, o.r1 ?? r), h / 2, o.e); },
    sph(m, c, r, o = {}) { const s = o.s || one; geo(m, unit(r), M.compose(c, o.rot || new T.Quaternion(), V(r * s.x, r * s.y, r * s.z)), o.color || '#fff', o.tile, o.shade); return o.ghost ? null : solid.sph(c, r, o.e); },
    cap(m, p0, p1, r, o = {}) { const d = p1.clone().sub(p0), l = d.length(), g = new T.CylinderGeometry(o.r1 ?? r, r, l, o.seg || 10, o.hs || 1); q.setFromUnitVectors(V(0, 1, 0), d.divideScalar(l)); geo(m, g, M.compose(p0.clone().add(p1).multiplyScalar(.5), q, one), o.color || '#fff', o.tile, o.shade); if (!o.flat) for (const [e, R] of [[p0, r], [p1, o.r1 ?? r]]) geo(m, unit(.1), M.compose(e, q, V(R, R, R)), o.color || '#fff', o.tile, o.shade); return o.ghost ? null : solid.cap(p0, p1, (r + (o.r1 ?? r)) / 2, o.e); },
    build(scene, mats) { let t = 0; for (const k in B) { const o = B[k], g = new T.BufferGeometry(); for (const [n, x, s] of [['position', o.p, 3], ['normal', o.n, 3], ['uv', o.u, 2], ['color', o.c, 3]]) g.setAttribute(n, new T.Float32BufferAttribute(x, s)); g.setIndex(o.i); t += o.i.length / 3; const m = new T.Mesh(g, mats[k]); m.name = k; m.matrixAutoUpdate = false; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = !mats[k].userData.noShadow; scene.add(m); } return t; }
  }; return api;
}

/* ---------- smooth organic shapes: a distance function turned into a mesh (surface nets) ---------- */
export const smin = (x, y, k) => { const h = Math.max(k - Math.abs(x - y), 0) / k; return Math.min(x, y) - h * h * k * .25; };
export const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { const u = (x - cx) / rx, v = (y - cy) / ry, w = (z - cz) / rz, k0 = Math.hypot(u, v, w), k1 = Math.hypot(u / rx, v / ry, w / rz); return k1 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz); };
export function skin(f, lo, hi, st) {
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / st) + 1), [X, Y, Z] = n, F = new Float32Array(X * Y * Z), id = (i, j, k) => i + X * (j + Y * k), at = [new Int32Array(X * Y * Z).fill(-1)][0], P = [], N = [], I = [];
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) F[id(i, j, k)] = f(lo[0] + i * st, lo[1] + j * st, lo[2] + k * st);
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0; for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, w = e >> 1 & 1, A = ax === 0 ? [0, u, w] : ax === 1 ? [u, 0, w] : [u, w, 0], D = [...A]; D[ax] = 1; const p = F[id(i + A[0], j + A[1], k + A[2])], q = F[id(i + D[0], j + D[1], k + D[2])]; if (p < 0 !== q < 0) { const t = p / (p - q); x += A[0] + (ax === 0 ? t : 0); y += A[1] + (ax === 1 ? t : 0); z += A[2] + (ax === 2 ? t : 0); c++; } }
    if (c) { at[id(i, j, k)] = P.length / 3; const px = lo[0] + (i + x / c) * st, py = lo[1] + (j + y / c) * st, pz = lo[2] + (k + z / c) * st, e = st * .5; P.push(px, py, pz); let gx = f(px + e, py, pz) - f(px - e, py, pz), gy = f(px, py + e, pz) - f(px, py - e, pz), gz = f(px, py, pz + e) - f(px, py, pz - e); const l = Math.hypot(gx, gy, gz) || 1; N.push(gx / l, gy / l, gz / l); }
  }
  const quad = (a, b, c, d, r) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; r ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const s = F[id(i, j, k)] < 0; if (s !== F[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], !s); if (s !== F[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], !s); if (s !== F[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], !s); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
// merge small parts into one vertex-coloured geometry. parts: [geometry, color, x,y,z, sx,sy,sz, rx,ry,rz]
export function merge(parts) {
  const p = [], n = [], c = [], ix = [], M = new T.Matrix4(), e = new T.Euler(), C = new T.Color(), v = V(), nm = new T.Matrix3(), Q = new T.Quaternion();
  for (const [g, col, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0] of parts) { M.compose(V(x, y, z), Q.setFromEuler(e.set(rx, ry, rz)), V(sx, sy, sz)); nm.getNormalMatrix(M); C.set(col); const o = p.length / 3, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); c.push(C.r, C.g, C.b); } if (g.index) for (const i of g.index.array) ix.push(o + i); else for (let i = 0; i < P.count; i++) ix.push(o + i); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
}
// a bendy limb whose vertices are rewritten each frame
export class Limb {
  constructor(mat, N = 10, M = 9) { this.N = N; this.M = M; const g = this.g = new T.BufferGeometry(), ix = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array((N + 1) * M * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array((N + 1) * M * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('color', new T.BufferAttribute(new Float32Array((N + 1) * M * 3).fill(1), 3)); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; ix.push(a, b, a + M, b, b + M, a + M); } g.setIndex(ix); this.mesh = new T.Mesh(g, mat); this.mesh.frustumCulled = false; }
  // The ring of points above turns around the arm when the arm passes the vertical. A pattern must not, so its zero line
  // is carried from the hanging arm to where it is now by the shortest turn, seen from the body (this.q).
  stick(p0, pm, p1) {
    const { N, M } = this, A = this.g.attributes, P = A.rp.array, R = A.rn.array, W = A.normal.array, { d, t, u, w, x, r, q, e } = this.tmp || (this.tmp = { d: V(), t: V(), u: V(), w: V(), x: V(), r: V(), q: new T.Quaternion(), e: V() }); if (this.q) q.copy(this.q); else q.identity(); d.set(0, -.6, -.8).applyQuaternion(q); e.set(1, 0, 0).applyQuaternion(q); let k = 0;
    for (let i = 0; i <= N; i++) { const s = i / N; t.set(0, 0, 0).addScaledVector(p0, s - 1).addScaledVector(pm, 1 - 2 * s).addScaledVector(p1, s).normalize(); const c = d.dot(t); x.crossVectors(d, t); u.copy(e).multiplyScalar(c).add(r.crossVectors(x, e)).addScaledVector(x, x.dot(e) / Math.max(.02, 1 + c)); w.crossVectors(t, u); const L = Math.hypot(P[k], P[k + 2]);
      for (let j = 0; j < M; j++, k += 3) { const a = W[k] * u.x + W[k + 1] * u.y + W[k + 2] * u.z, b = W[k] * w.x + W[k + 1] * w.y + W[k + 2] * w.z, l = Math.hypot(a, b) || 1; R[k] = a / l; R[k + 2] = b / l; P[k] = R[k] * L; P[k + 2] = R[k + 2] * L; } }
    A.rp.needsUpdate = A.rn.needsUpdate = true;
  }
  set(p0, pm, p1, r0, r1, bulge = 0) {
    const { N, M } = this, P = this.g.attributes.position.array, W = this.g.attributes.normal.array; let k = 0; const t = V(), u = V(), w = V(), c = V(), ref = Math.abs(p1.y - p0.y) > .8 * p0.distanceTo(p1) ? V(1, 0, 0) : V(0, 1, 0);
    for (let i = 0; i <= N; i++) { const s = i / N, e = 1 - s; c.set(0, 0, 0).addScaledVector(p0, e * e).addScaledVector(pm, 2 * e * s).addScaledVector(p1, s * s); t.set(0, 0, 0).addScaledVector(p0, -e).addScaledVector(pm, e - s).addScaledVector(p1, s).normalize(); u.crossVectors(ref, t).normalize(); w.crossVectors(t, u); const r9 = r0 + (r1 - r0) * s + Math.sin(s * Math.PI) * bulge; for (let j = 0; j < M; j++, k += 3) { const r = this.form ? r9 * this.form[i * M + j] : r9; const a = j / M * 6.2832, x = Math.cos(a), y = Math.sin(a); W[k] = u.x * x + w.x * y; W[k + 1] = u.y * x + w.y * y; W[k + 2] = u.z * x + w.z * y; P[k] = c.x + W[k] * r; P[k + 1] = c.y + W[k + 1] * r; P[k + 2] = c.z + W[k + 2] * r; } }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true; if (Limb.glue && this.g.attributes.rp) this.stick(p0, pm, p1);
  }
}
// where every point of a limb would be if it hung straight: a pattern drawn there never slides over the skin
export const limbRest = (l, r, len) => { const { N, M } = l, a = new Float32Array((N + 1) * M * 3), b = new Float32Array(a.length); for (let i = 0, k = 0; i <= N; i++) for (let j = 0; j < M; j++, k += 3) { const q = j / M * 6.2832; a[k] = Math.cos(q) * r; a[k + 1] = i / N * len; a[k + 2] = Math.sin(q) * r; b[k] = Math.cos(q); b[k + 2] = Math.sin(q); } l.g.setAttribute('rp', new T.BufferAttribute(a, 3)); l.g.setAttribute('rn', new T.BufferAttribute(b, 3)); };

// a headset player hangs on the hands: hands behind lean the body forward, hands high in front let it swing under, hands to one side tilt it. L: arm length
export const hangOf = (head, yaw, hands, L) => { let f = 0, r = 0, u = 0, n = 0; const s = Math.sin(yaw), c = Math.cos(yaw); for (const h of hands) if (!h.lost) { const x = head.x - h.p.x, z = head.z - h.p.z; f += -(x * s + z * c); r += x * c - z * s; u += h.p.y - head.y; n++; } if (!n) return [0, 0]; f /= n * L; r /= n * L; u /= n * L; const k = T.MathUtils.smoothstep; return [k(f, .08, .75) * 1.15 - k(u, .1, .7) * k(-f, 0, .5) * .4, T.MathUtils.clamp(r * .7, -.5, .5) * k(Math.abs(r), .1, .4)]; };
