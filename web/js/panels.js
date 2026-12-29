// Pressable buttons and the screens they belong to. A finger, a click or a tap all end in the same press.
import * as T from 'three';
import { V } from './solids.js';
export class Panel {
  constructor(scene, { pos, rot, w, h, keys, color = '#34322f', ink = '#d9ceb6', bg = '#171513', px = 900 }) {
    const g = this.g = new T.Group(); g.position.copy(pos); g.quaternion.copy(rot); scene.add(g); this.keys = keys; this.w = w; this.h = h; this.ink = ink; this.color = color; g.updateMatrixWorld(true); this.inv = g.matrixWorld.clone().invert();
    const L = m => new T.MeshLambertMaterial(m), back = new T.Mesh(new T.BoxGeometry(w, h, .03), L({ color: bg })); back.position.z = -.016; g.add(back);
    this.im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), L({ color: '#fff' }), keys.length); this.im.frustumCulled = false; g.add(this.im); this.M = new T.Matrix4(); keys.forEach((k, i) => { k.d = 0; k.i = i; this.place(k); this.im.setColorAt(i, new T.Color(k.c || color)); });
    this.cv = document.createElement('canvas'); this.cv.width = px; this.cv.height = Math.round(px * h / w); this.t = new T.CanvasTexture(this.cv); this.t.colorSpace = T.SRGBColorSpace; this.t.anisotropy = 4; this.lab = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: this.t, transparent: true, toneMapped: false, depthWrite: false })); this.lab.position.z = .0235; g.add(this.lab); this.draw();
  }
  move(p, q) { this.g.position.copy(p); this.g.quaternion.copy(q); this.g.updateMatrixWorld(true); this.inv.copy(this.g.matrixWorld).invert(); }
  // give the same buttons new names, places and jobs
  page(L, extra) { const C = new T.Color(); this.keys.forEach((k, i) => { const n = L[i]; k.d = 0; k.hold = false; if (n) Object.assign(k, { ink: undefined, c: undefined }, n); else k.l = ''; this.place(k); this.im.setColorAt(i, C.set(k.c || this.color)); }); this.im.instanceColor.needsUpdate = true; this.hover = null; this.extra = null; this.draw(extra); }
  place(k) { if (!k.l) { this.im.setMatrixAt(k.i, this.M.makeScale(0, 0, 0)); this.im.instanceMatrix.needsUpdate = true; return; } const z = .022 * (1 - k.d * .75); this.im.setMatrixAt(k.i, this.M.makeScale(k.w, k.h, z).setPosition(k.x, k.y, z / 2)); this.im.instanceMatrix.needsUpdate = true; }
  draw(extra) { const c = this.cv, g = c.getContext('2d'), s = c.width / this.w; g.clearRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const k of this.keys) { const x = (k.x + this.w / 2) * s, y = (this.h / 2 - k.y) * s; if (!k.l) continue; if (k === this.hover) { g.strokeStyle = '#e0452f'; g.lineWidth = s * .006; g.strokeRect(x - k.w * s / 2, y - k.h * s / 2, k.w * s, k.h * s); } g.fillStyle = k.ink || this.ink; g.font = `700 ${Math.min(k.h * s * .6, k.w * s / Math.max(1.6, k.l.length * .74))}px "Arial Narrow","Roboto Condensed",Arial,sans-serif`; g.fillText(k.l, x, y); } this.extra = extra || this.extra; this.extra?.(g, s, c); this.t.needsUpdate = true; }
  at(p) { return this.keys.find(k => k.l && Math.abs(p.x - k.x) < k.w / 2 && Math.abs(p.y - k.y) < k.h / 2); }
  local(p) { return p.clone().applyMatrix4(this.inv); }
  ray(o, d) { const a = this.local(o), b = d.clone().transformDirection(this.inv); if (b.z > -.05 || a.z < 0) return null; const t = -a.z / b.z, h = a.addScaledVector(b, t); return Math.abs(h.x) < this.w / 2 && Math.abs(h.y) < this.h / 2 ? { t, k: this.at(h) } : null; }
  update(dt) { for (const k of this.keys) if (k.d > 0 && !k.hold) { k.d = Math.max(0, k.d - dt * 7); this.place(k); } }
  world(k) { return V(k.x, k.y, .02).applyMatrix4(this.g.matrixWorld); }
}
