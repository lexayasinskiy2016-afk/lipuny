// What nobody is told about. If you read this, keep it to yourself.
import * as T from 'three';
import { V, closest, solid, builder } from './solids.js';
import { Creature, faceOf } from './creature.js';
import { straight } from './nav.js';
import { Panel } from './panels.js';
import { Btn } from './fun.js';
const rnd = Math.random, PI = Math.PI, O = { d: 0, n: V(), s: null }, UP = V(0, 1, 0), qy = a => new T.Quaternion().setFromAxisAngle(UP, a), FONT = '"Arial Narrow","Roboto Condensed",Arial,sans-serif';
export const ODD = 'KN0PKA', GHOST = 'TASYA_07', CHANCE = { odd: 1 / 15, ghost: 1 / 25, camp: 1 / 20, crash: .5 };
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
/* ---------- the face that is wrong ---------- */
const paint = (g, k) => { // three drawings that change too fast to look at
  const W = 512, j = a => (Math.sin(k * 91 + a * 37) * .5) * 16; g.clearRect(0, 0, W, W); const sk = g.createRadialGradient(256, 250, 60, 256, 256, 256); sk.addColorStop(0, '#d9d4c8'); sk.addColorStop(.75, '#b3ada1'); sk.addColorStop(1, 'rgba(120,114,108,0)'); g.fillStyle = sk; g.fillRect(0, 0, W, W);
  g.strokeStyle = 'rgba(40,30,30,.35)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { const a = i * 2.4 + k, x = 256 + Math.cos(a) * (120 + i * 3), y = 250 + Math.sin(a) * (110 + i * 3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a + .6) * 30, y + Math.sin(a + .9) * 34); g.stroke(); }
  const hole = (x, y, a, b, r, p) => { g.save(); g.translate(x + j(x), y + j(y)); g.rotate(r); for (let i = 5; i >= 0; i--) { g.fillStyle = `rgba(8,4,6,${.22 + (5 - i) * .16})`; g.beginPath(); g.ellipse(0, 0, a + i * 6, b + i * 6, 0, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(j(a) * .7, j(b) * .5, p, 0, 7); g.fill(); g.restore(); };
  // black runs from the eyes
  g.fillStyle = '#0a0507'; for (const [x, y, n] of [[168, 190, 5], [350, 150, 6]]) for (let i = 0; i < n; i++) { const X = x - 34 + i * 15, l = 90 + Math.abs(Math.sin(i * 5 + x)) * 150; g.beginPath(); g.moveTo(X - 6, y); g.lineTo(X + 6, y); g.lineTo(X + 1.5 + j(i) * .3, y + l); g.closePath(); g.fill(); }
  hole(166, 186, 50, 62, -.25, 6); hole(352, 140, 66, 88, .3, 4);
  // a grin up to the eyes, with far too many teeth, sewn at the corners
  const top = t => 330 - 70 * Math.pow(Math.abs(t * 2 - 1), 2.2) + j(2) + 18 * (t - .5), bot = t => top(t) + 20 + 92 * Math.sin(t * PI), X = t => 78 + t * 366; g.fillStyle = '#0a0406'; g.beginPath(); for (let i = 0; i <= 40; i++) g.lineTo(X(i / 40), top(i / 40)); for (let i = 40; i >= 0; i--) g.lineTo(X(i / 40), bot(i / 40)); g.fill();
  for (let i = 0; i < 24; i++) { const t = (i + .5) / 24, w = 12.5, h = (bot(t) - top(t)) * .47; g.fillStyle = i % 5 ? '#cfc6a6' : '#9d9068'; g.fillRect(X(t) - w / 2, top(t) + 2, w, h * (.8 + .3 * Math.sin(i * 7))); g.fillRect(X(t) - w / 2 + 3, bot(t) - h * .9, w - 1, h * .86); }
  g.strokeStyle = '#120a0c'; g.lineWidth = 6; for (const [x, s] of [[78, -1], [444, 1]]) for (let i = 0; i < 4; i++) { const a = x + s * i * 9, b = 258 - i * 15; g.beginPath(); g.moveTo(a - 11, b - 5); g.lineTo(a + 11, b + 6); g.stroke(); }
};
let FG = null; const faceGeo = () => { if (FG) return FG; const n = 26, g = new T.PlaneGeometry(.37, .37, n, n), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = Math.min(-.02, faceOf(x, y) - .012); p.setZ(i, z); u.setX(i, 1 - u.getX(i)); } const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } g.computeVertexNormals(); return FG = g; };
export function wrong() { // somebody with this face
  const c = new Creature(); c.dress({ color: 8, pattern: 0, hat: 0, face: 0, neck: 0, back: 0 }); for (const m of [c.mat, c.gm, c.lm, ...c.hands.map(h => h.material)]) m.color.multiply(new T.Color('#4a4744')); const tx = [0, 1, 2].map(k => canvas(512, 512, g => paint(g, k))), m = new T.MeshLambertMaterial({ map: tx[0], emissive: '#ffffff', emissiveMap: tx[0], emissiveIntensity: .32, alphaTest: .5, userData: { px: 0 } }), f = new T.Mesh(faceGeo(), m); f.frustumCulled = false; f.scale.set(.86, .9, 1); c.head.add(f); for (const e of c.eyes) e.visible = false; c.mouth.g.visible = false; for (const e of c.gills) e.visible = false; let t = 0;
  // tilted, too long, with arms down to the ground
  return { c, all: c.root, wear(dt, o) { t += dt; const k = Math.floor(t * 11) % 9; m.map = m.emissiveMap = tx[k < 7 ? 0 : k - 6]; const q = o.q.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), (o.tilt ?? .32) + (k > 6 ? .22 : 0))); c.pose({ dt, head: o.h, q, vel: V(), hands: o.hands, talk: 0, scared: 0 }); c.head.scale.set(1.02 + (k === 8 ? .22 : 0), 1.34 + (k === 7 ? .25 : 0), 1); c.body.scale.set(.74, 1.16, .8); c.root.visible = true; }, off() { c.root.visible = false; } };
}
/* ---------- the room that is not on any plan: a stone box in the jungle, its door looks away from everybody ---------- */
export function vault(B, a, free) {
  const X0 = a.X, at = r => t => [X0 + Math.cos(t) * r, Math.sin(t) * r], ok = (p, r) => free(p[0], p[1], r) && free(p[0], p[1], r, 1.6) && a.keep.every(k => Math.hypot(k.x - p[0], k.z - p[1]) > r + 1.6), L = []; for (let i = 0; i < 180; i++) { const t = i * PI / 90; if (ok(at(31.4)(t), 2.7) && ok(at(35.2)(t), 1.3)) L.push(t); } if (!L.length) return null;
  const t0 = L[Math.floor(L.length * .37)], c = at(31.4)(t0), p = V(c[0], 0, c[1]), Q = qy(Math.atan2(Math.cos(t0), Math.sin(t0))), W = (x, y, z) => V(x, y, z).applyQuaternion(Q).add(p), bx = (m, x, y, z, w, h, d, color, o = {}) => B.box(m, W(x, y, z), V(w, h, d), { rot: Q, r: 0, color, ...o }), ST = '#5d6a5c';
  bx('stone', 0, 1.3, -1.8, 3.8, 2.6, .25, ST); for (const s of [-1, 1]) { bx('stone', s * 1.8, 1.3, 0, .25, 2.6, 3.7, ST); bx('stone', s * 1.3, 1.3, 1.8, 1.2, 2.6, .25, ST); } bx('stone', 0, 2.72, 0, 4, .25, 4, '#4f5b4f'); bx('stone', 0, 2.4, 1.8, 1.5, .4, .25, ST); bx('wood', 0, .02, 0, 3.6, .04, 3.5, '#2d2322', { ghost: true }); for (let i = 0; i < 9; i++) B.sph('leaf', W(-1.7 + i * .43, 2.85 + i % 3 * .06, i % 2 ? 1.5 : -1.3), .55, { color: ['#3f7a44', '#4f8f4a', '#2f6a3c'][i % 3], s: V(1, .5, 1), ghost: true }); B.sph('glow', W(0, 2.45, -.3), .1, { color: '#ff5a4a', ghost: true }); bx('stone', 0, .45, -.9, .8, .9, .6, '#3b3236'); a.keep.push(p, W(0, 0, 3.4));
  // far from it a fallen trunk with one end up
  let b = null, bd = -1; for (let i = 0; i < 180; i++) { const t = i * PI / 90, q = at(33)(t), d = Math.hypot(q[0] - c[0], q[1] - c[1]); if (d > bd && ok(q, 1.9)) { bd = d; b = [q, t]; } } const t1 = b ? b[1] : t0 + PI, e = b ? b[0] : at(33)(t1), lp = V(e[0], 0, e[1]), lq = qy(Math.atan2(Math.cos(t1), Math.sin(t1)) + PI), U = (x, y, z) => V(x, y, z).applyQuaternion(lq).add(lp); B.cap('bark', U(-1.5, .3, 0), U(1.5, 1.25, 0), .3, { color: '#6b4f38' }); B.sph('stone', U(1.45, .42, 0), .55, { color: '#77806f' }); for (let i = 0; i < 4; i++) B.sph('leaf', U(-.9 + i * .7, .75 + i * .22, .05), .24, { color: '#5f9a4c', s: V(1, .5, 1), ghost: true }); a.keep.push(lp, U(0, 0, 1.4));
  return { p, Q, W, U, lp, lq };
}
/* ---------- everything together ---------- */
export function secrets(X) { // X: scene, S, H, snd, glow, panels, say, buzz, on, xr, tag, pals, arena, camp, bank, reward, role, scare, crash, fade
  const { S, snd, scene, pals } = X, R = { ghost: null, odd: 0 }; let G = null, plate = null, thread = null;
  const play = () => S.play && !S.dead && !S.hold && !X.role();
  /* the code under the trunk, another one every time */
  const A = X.camp, K = A?.vault; let code = '', typed = '', open = false, door = null, ds = null, k0 = 0, pad = null, note = null, near = 0;
  const fresh = () => { code = String(1000 + Math.floor(rnd() * 9000)); typed = ''; open = false; if (!K) return; ds.off = false; note.material.map?.dispose(); note.material.map = canvas(256, 192, g => { g.fillStyle = '#cfc19a'; g.fillRect(0, 0, 256, 192); g.fillStyle = 'rgba(90,60,30,.25)'; for (let i = 0; i < 30; i++) g.fillRect(rnd() * 250, rnd() * 190, 9, 3); g.translate(128, 96); g.rotate(-.05); g.textAlign = 'center'; g.fillStyle = '#5a1512'; g.font = `900 92px ${FONT}`; g.fillText(code, 0, 24); g.fillStyle = '#3a2a22'; g.font = `700 24px ${FONT}`; g.fillText('не открывай', 0, 66); }); note.material.needsUpdate = true; pad.draw(); };
  if (K) {
    note = new T.Mesh(new T.PlaneGeometry(.56, .42), new T.MeshLambertMaterial({ color: '#fff', side: T.DoubleSide, emissive: '#3a3528', userData: { px: 0 } })); note.position.copy(K.U(.5, .03, .32)); note.quaternion.copy(K.lq).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -PI / 2 + .12)); A.g.add(note);
    door = new T.Mesh(new T.BoxGeometry(1.42, 2.2, .16), new T.MeshLambertMaterial({ color: '#3d4740' })); door.position.copy(K.W(0, 1.1, 1.8)); door.quaternion.copy(K.Q); A.g.add(door); ds = solid.box(K.W(0, 1.1, 1.8), V(.71, 1.1, .1), K.Q);
    const put = d => { if (open) return; if (d === 'C') typed = ''; else if (typed.length < 4) typed += d; if (typed.length === 4) { if (typed === code) { open = true; ds.off = true; snd.thump(door.position, 1); snd.clank(door.position, .5); X.say('Дверь открылась…', 3); } else { snd.empty(); X.say('Не тот код. Он где-то под бревном', 2.5); typed = ''; } } pad.draw(); }, keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0'].map((l, i) => ({ x: (i % 3 - 1) * .17, y: .1 - Math.floor(i / 3) * .125, w: .15, h: .11, l, c: '#2c332e', act: () => put(l) }));
    pad = new Panel(A.g, { pos: K.W(1.28, 1, 1.95), rot: K.Q, w: .6, h: .72, keys, bg: '#121512', px: 420 }); pad.zone = A.id; X.panels.push(pad); pad.draw((g, s, c) => { g.fillStyle = open ? '#4dff8a' : '#ff6a4a'; g.font = `900 ${s * .12}px ${FONT}`; g.textAlign = 'center'; g.fillText(open ? 'ОТКРЫТО' : (typed + '____').slice(0, 4).split('').join(' '), c.width / 2, s * .11); });
    const take = new Btn(A.g, K.W(0, .98, -.72), K.Q.clone().multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -.7)), () => { if (!open) return; if (X.bank.vault) return X.say('Ты уже забрал всё, что тут было. Уходи.', 3); X.bank.vault = 1; take.light(false); X.reward(); }, A.id, .24); take.light(!X.bank.vault); X.panels.push(take); R.take = take;
    const wall = new T.Mesh(new T.PlaneGeometry(3.1, 1.3), new T.MeshBasicMaterial({ transparent: true, toneMapped: false, userData: { px: 0 }, map: canvas(1024, 430, g => { g.textAlign = 'center'; const w = (t, y, s, c, r) => { g.save(); g.translate(512, y); g.rotate(r); g.fillStyle = c; g.font = `900 ${s}px ${FONT}`; g.fillText(t, 0, 0, 960); g.restore(); }; w('KN0PKA — НЕ КНОПКА', 80, 82, '#d8cdb4', -.02); w('её пришили вместо него', 145, 50, '#a89c84', .01); w('TASYA_07 заходила 7 раз', 262, 74, '#d84a3a', .015); w('вышла — 6', 335, 74, '#d84a3a', -.03); w('не смотри, где она. смотри, куда ведёт нитка', 405, 42, '#a89c84', 0); }) })); wall.position.copy(K.W(0, 1.72, -1.66)); wall.quaternion.copy(K.Q); A.g.add(wall); fresh();
  }
  /* she */
  const body = (p, f) => { const r = V(f.z, 0, -f.x); return [-1, 1].map(s => ({ p: p.clone().addScaledVector(r, -s * .25).addScaledVector(f, .07).add(V(0, -.5, 0)), q: qy(Math.atan2(-f.x, -f.z)).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -1.3)), curl: [.5, .3, .4, .2, .5] })); };
  const spot = (eye, q, lo, hi) => { const y = eye.y; for (let i = 0; i < 40; i++) { const a = (rnd() - .5) * 1.1, f = V(0, 0, -1).applyQuaternion(q).setY(0).normalize().applyAxisAngle(UP, a), p = eye.clone().addScaledVector(f, lo + rnd() * (hi - lo)); p.y = y; closest(p, .9, O, true); if (O.d < .45) continue; X.arena().clamp?.(p); if (straight(eye, p, y, .2) && straight(p, eye, y, .2)) return p; } return null; };
  const end = loud => { if (!R.ghost) return; const g = R.ghost; R.ghost = null; G.off(); plate.visible = false; X.glow.sick = loud ? 1.4 : .5; string(g.p); };
  // what she leaves: a red thread; it shows the way
  const string = p => { const t = X.goal(); if (!t) return; thread?.removeFromParent(); const a = p.clone().setY(.05), d = t.clone().setY(.05).sub(a), n = Math.max(3, Math.min(60, Math.ceil(d.length() / .7))), s = V(-d.z, 0, d.x).normalize(), pts = [...Array(n + 1)].map((_, i) => a.clone().addScaledVector(d, i / n).addScaledVector(s, i % n ? Math.sin(i * 1.7) * .22 : 0)); thread = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), n * 5, .018, 5), new T.MeshBasicMaterial({ color: '#c3121c', toneMapped: false })); thread.frustumCulled = false; thread.t = 75; scene.add(thread); };
  R.call = (eye, q, lo = 12, hi = 17) => { if (R.ghost) return true; if (!G) { G = wrong(); scene.add(G.all); G.off(); plate = X.tag(GHOST); plate.visible = false; } let p = null; for (const [a, b] of [[lo, hi], [8, 12], [6, 8]]) if ((p = spot(eye, q, a, b))) break; if (!p) return false; R.ghost = { p, t: 80, sing: 0, n: 0, away: 0, look: 0, turn: 0, hop: 0, far: p.distanceTo(eye) }; return true; };
  const TUNE = [0, 3, 2, 0, 3, 2, 0, -2, -4, -2, 0, 3, 2, -2, -5];
  const she = (dt, eye, q) => {
    const g = R.ghost; if (!g) return; if (!play() || !X.on() || (g.t -= dt) < 0) return end(false); const v = eye.clone().sub(g.p).setY(0), d = v.length(), f = v.clone().normalize(), dot = g.p.clone().sub(eye).normalize().dot(V(0, 0, -1).applyQuaternion(q)), seen = dot > .8; if (d > 32) return end(false);
    if ((g.sing -= dt) < 0) { g.sing = g.hop > 2 ? .62 : .46; snd.box(g.p, TUNE[g.n++ % TUNE.length] - g.hop, 1 + g.hop * .3); }
    // while you look she only turns her head to you; when you look away she is nearer
    if (seen) { g.look += dt; g.away = 0; g.turn = Math.min(1, g.turn + dt * .55); } else { g.away += dt; if (g.away > 1.5 && dot < .55) { g.away = 0; g.hop++; const n = g.p.clone().addScaledVector(f, Math.min(d - 1.5, 2.6 + g.hop * .4)); n.y = eye.y; closest(n, .7, O, true); if (O.d > .3 && straight(n, eye, n.y, .2)) { g.p.copy(n); g.turn = 1; snd.thump(n.clone().setY(.1), .5); } } }
    const Y = Math.atan2(-f.x, -f.z), a = Y + PI * (1 - g.turn) ** 2; G.wear(dt, { h: g.p.clone().add(V(0, .16, 0)), q: qy(a), hands: body(g.p.clone().add(V(0, .12, 0)), V(-Math.sin(a), 0, -Math.cos(a))), tilt: .32 * g.turn }); plate.visible = d < 20; plate.position.copy(g.p).add(V(0, .72, 0)); plate.lookAt(eye);
    if (d < 2.8 && (seen && g.look > .5 || d < 1.9)) { X.scare.go('her'); for (const h of X.H) X.buzz(h, 1, 350); end(true); }
  };
  /* the one with a zero in the name */
  const buttons = canvas(128, 128, g => { g.fillStyle = '#1a1416'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#4b3c40'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke(); g.fillStyle = '#e9e1d2'; for (const [x, y] of [[46, 46], [82, 46], [46, 82], [82, 82]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } g.strokeStyle = '#c3121c'; g.lineWidth = 6; g.beginPath(); g.moveTo(46, 46); g.lineTo(82, 82); g.moveTo(82, 46); g.lineTo(46, 82); g.stroke(); }), bm = new T.MeshBasicMaterial({ map: buttons, alphaTest: .5, side: T.DoubleSide, userData: { px: 0 } }), bg = new T.CircleGeometry(.088, 24).rotateY(PI);
  const sewn = (f, on) => { const c = f.c; if (on && !c.sew) { c.sew = [-1, 1].map(s => { const m = new T.Mesh(bg, bm); m.position.set(s * .098, .058, -.222); m.rotation.z = s * .4; c.head.add(m); return m; }); } if (!c.sew) return; for (const m of c.sew) m.visible = on; for (const e of c.eyes) e.visible = !on; };
  const strange = (dt, eye) => {
    for (const f of pals.values()) { const it = f.bot && f.name === ODD && !f.role, near = it && f.c.root.visible && X.on() && play() && f.h.distanceTo(S.h) < 15; if (!it) { if (f.c.sew) sewn(f, false); continue; } f.od ??= 7 + rnd() * 9; f.od -= near ? dt : 0;
      if (near && (f.ck = (f.ck || 0) - dt) < 0) { f.ck = f.od < 4 ? .28 : 1.4 + rnd() * 2; snd.tick(f.h); }
      const on = near && f.od < 0; sewn(f, on); if (on) { if (!f.was0) { f.was0 = 1; snd.glitch(f.h); snd.whisper(f.h); } const j = Math.sin(performance.now() / 31); f.c.head.scale.set(1 + .28 * Math.max(0, j), 1.25 - .2 * j, 1); f.c.head.rotateZ(.5 * Math.sign(Math.sin(performance.now() / 130))); if (f.od < -1.1) { f.od = 16 + rnd() * 16; f.was0 = 0; f.seen0 = (f.seen0 || 0) + 1; if (f.fate && f.seen0 >= 2) { f.fate = false; X.crash(); } } }
    }
  };
  Object.defineProperties(R, { code: { get: () => code }, isOpen: { get: () => open }, thread: { get: () => thread } });
  return Object.assign(R, {
    // a new hunt has begun; somebody may come along
    begin() { R.wait = rnd() < CHANCE.ghost ? 25 + rnd() * 50 : 0; for (const f of pals.values()) { f.od = undefined; f.seen0 = 0; f.fate = rnd() < CHANCE.crash; } end(false); if (thread) thread.t = 0; },
    camp() { fresh(); R.wait = rnd() < CHANCE.camp ? 40 + rnd() * 60 : 0; }, end, sewn, K,
    step(dt, eye, q, calm) {
      if (K && X.arena() === A) { k0 += ((open ? 1 : 0) - k0) * Math.min(1, dt * 1.6); door.position.copy(K.W(0, 1.1 + k0 * 2.16, 1.8)); door.visible = k0 < .97; if (S.h.distanceTo(note.position) < 1.9) { if (!near) { near = 1; X.say('Под бревном бумажка: ' + code, 5); } } else near = 0; }
      if (R.wait > 0 && calm && X.on() && (R.wait -= dt) <= 0 && !R.call(eye, q)) R.wait = 4; she(dt, eye, q); strange(dt, eye); if (thread && (thread.t -= dt) < 0) { thread.removeFromParent(); thread.geometry.dispose(); thread = null; }
    }
  });
}
