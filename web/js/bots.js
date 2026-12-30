// Bots: lipuns and monsters nobody plays for. One player's game thinks for them and tells the others, who see them as ordinary players.
import * as T from 'three';
import { V, closest, push } from './solids.js';
import { clear, NEEDLE } from './monster.js';
import { Nav, straight } from './nav.js';
import { HUNTG, INFECT, HIDE, SNOW, RACE, HEAD, PROPS, DARK, FOG, TURBO } from './modes.js';
const PI = Math.PI, Y = V(0, 1, 0), cl = T.MathUtils.clamp, lerp = T.MathUtils.lerp, rnd = Math.random, any = a => a[Math.floor(rnd() * a.length)], O = { d: 0, n: V(), s: null }, n1 = V(), qE = new T.Euler(), arr = v => [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)], flat = (a, b) => a && b ? Math.hypot(a.x - b.x, a.z - b.z) : 1e9;
export const LEVELS = ['Выключены', 'Лёгкие', 'Обычные', 'Сложные'], isBot = id => String(id)[0] === '~';
const NAMES = ['PUSHOK', 'KNOPKA', 'BUBLIK', 'TISHA', 'PLUSH', 'ZEFIR', 'GNOMIK', 'KEKS', 'PONCHIK', 'LAPKA', 'BUSYA', 'UMKA'];
// easy, usual, hard: see: how far they notice, mon: how fast a monster is, lip: how fast a lipun is, wait: rest between attacks, slow: how long the monster fiddles with its prey, slip: seconds a caught lipun bot needs to break free, nose: how well a monster guesses where to search, hit: how often a shot or a snowball lands
const DIFF = [null, { see: 13, mon: .74, lip: .74, wait: 4, slow: 1.7, slip: 7, nose: 20, hit: .3, react: .9, kd: ['mut'], find: .3, hop: 1.5, miss: .16 }, { see: 20, mon: .9, lip: .9, wait: 2.6, slow: 1.25, slip: 4.2, nose: 11, hit: .52, react: .45, kd: ['mut', 'rob'], find: .55, hop: 1.1, miss: .07 }, { see: 30, mon: 1.03, lip: 1.02, wait: 1.5, slow: .95, slip: 2.6, nose: 5, hit: .75, react: .2, kd: ['mut', 'rob', 'mim'], find: .85, hop: .8, miss: .02 }];
const BODY = { lip: { eye: .56, r: .2, off: -.36, br: .21, sp: 5.2, Z: 1 }, mut: { eye: 1.2, r: .3, off: -.85, br: .33, sp: 5.2, Z: 1.4 }, rob: { eye: 1.45, r: .3, off: -1.05, br: .36, sp: 6.2, Z: 1.9 }, mim: { eye: 1.15, r: .22, off: -.85, br: .3, sp: 5.5, Z: 1.35 } };
// what the hands are doing
const NONE = 0, REACH = 1, HOLD = 2, PULL = 3, SWING = 4, SAW = 5, STAB = 6, WAVE = 7, THROW = 8, FIVE = 9, AIM = 10;

export function crowd(X) { // X: S, H, pals, wire(), arena(), arenas, round, role(), say, snd, items, leafs, props, hear(id, o), add(id, owner), drop(id), me(), nest(), loose(), same(), ev(), teamOf, inZone, gore, looks(), HUNTS, PLOT, plotTop()
  const { S, H, pals, round } = X, W = { now: 100, L: [], diff: 0, tick: 0, sendT: 0, thinkT: 0 }, G = 10.5, navs = new Map(), mine = id => W.L.find(b => b.id === id);
  /* ---------- talking: a bot speaks through the player who thinks for it ---------- */
  const emit = (b, o) => { X.wire().all({ e: 'b', f: b.id, d: o }); X.hear(b.id, o); }, tell = (b, to, o) => { const m = mine(to); if (to === X.me()) X.hear(b.id, o); else if (m) hear(m, b.id, o); else if (isBot(to)) X.wire().tell(pals.get(to)?.bot, { e: 'tb', to, f: b.id, d: o }); else X.wire().tell(to, { e: 'b', f: b.id, d: o }); };
  const card = b => ({ e: 'me', name: b.name, look: b.team >= 0 ? { ...b.look, color: b.team ? 4 : 9, pattern: 0 } : b.look, map: -1, md: -1, lv: b.lv, rb: 0, kd: DIFF[W.diff || 1].kd, pr: b.prop, st: 0, up: X.stay() ? -1 : 0, at: b.at, an: b.at.includes(':') ? X.arena().name : '', rl: b.at.startsWith('sand:') ? b.role : null, sk: b.sk }), hi = b => emit(b, card(b));
  const list = () => ({ e: 'bots', L: W.L.map(b => b.id) });
  W.greet = id => { if (!W.L.length) return; X.wire().tell(id, list()); for (const b of W.L) { X.wire().tell(id, { e: 'b', f: b.id, d: card(b) }); if (b.gun) X.wire().tell(id, { e: 'b', f: b.id, d: { e: 'hold', h: [0, ['gun', 0, b.gun]] } }); } };
  // n bots of this level; 0 sends them home
  W.set = (diff, n) => { for (const b of W.L.splice(0)) X.drop(b.id); W.diff = diff; if (diff) { const F = [...NAMES].sort(() => rnd() - .5), q = Math.floor(rnd() * 1e9).toString(36); for (let i = 0; i < n; i++) W.L.push(born('~' + q + i, F[i])); } X.wire().all(list()); for (const b of W.L) { X.add(b.id, true); hi(b); } };
  W.look = () => { for (const b of W.L) hi(b); };
  function born(id, name) { const h = X.lobbySpot(); return { id, name, look: X.looks(), lv: Math.max(1, X.level() + Math.floor(rnd() * 5) - 2), sk: [0, 0, 0].map(() => Math.floor(rnd() * 6)), h, v: V(), yaw: rnd() * 6, pitch: 0, at: X.nest(), role: null, prop: -1, team: -1, ground: true, cling: false, lost: [false, false], act: 0, t: 0, rev: 0, talk: 0, hold: null, g: null, goal: null, path: null, k: 0, pt: 0, cool: 2, frost: 0, dead: 0, imm: 0, hp: 100, ko: 0, safe: 0, gun: 0, shot: 0, bag: 0, idle: 0, stuck: 0, was: h.clone(), wt: 0, turn: 0, skip: new Map(), mem: null, nose: 0, fk: false, mt: 0, rn: -1, hist: 0 }; }
  /* ---------- the floors of every map ---------- */
  const doorsOf = a => [...X.leafs.L.filter(d => d.zone === a.id).map(d => d.s), ...a.dyn || []];
  function navOf(a) { let n = navs.get(a.id); if (n && n.key === (a.id === X.PLOT ? a.name : a.id)) return n; const c = a.id ? a.exit : V(0, 0, -66), hx = a.size?.[0] ?? 34, hz = a.size?.[1] ?? 34, X0 = a.X ?? (a.id ? 150 + a.id * 150 : 0), Z0 = a.id ? 0 : -66, q = V(); n = new Nav([X0 - hx, X0 + hx, Z0 - hz - (a.id ? 0 : 4), Z0 + hz + (a.id ? 0 : 5)], a.floors ?? 1.9, p => { if (!a.id) return Math.hypot(p.x, p.z + 66) < 36.5 || Math.abs(p.x) < 2 && p.z < -27.6 && p.z > -34; q.copy(p); a.clamp(q); return flat(q, p) < .05; }, doorsOf(a)); n.key = a.id === X.PLOT ? a.name : a.id; navs.set(a.id, n); return n; }
  W.nav = navOf; W.forget = id => navs.delete(id);
  /* ---------- who is around ---------- */
  const arenaOf = b => /^(free|sand|solo)/.test(b.at) ? X.arena() : X.arenas[round.g >= SNOW ? X.PLOT : round.m] || X.arenas[0], D = () => DIFF[W.diff] || DIFF[2];
  const meIn = b => S.at === b.at && !S.dead && !X.paused() && (X.inZone(S.h) || !b.at.startsWith('hunt'));
  // everybody else at the same place: { id, h, v, role, f }
  function others(b) { const L = []; if (meIn(b)) L.push({ id: X.me(), h: S.h, v: S.v, role: X.role(), fake: !!S.fake, prop: S.prop, H, me: 1, imm: S.imm, held: !!S.hold }); for (const f of pals.values()) if (f.id !== b.id && f.live && !f.gone && !f.dead && (f.at || 'calm') === b.at) L.push({ id: f.id, h: f.h, v: f.v, role: f.role, fake: !!f.fake, prop: f.prop ?? -1, H: f.H, f, ko: f.ko > 0, held: !!mine(f.id)?.hold }); return L; }
  const sees = (b, o, far) => { const d = b.h.distanceTo(o.h), e = X.ev(); return d < far * (e === DARK || e === FOG ? .5 : 1) && (d < 1.5 || clear(b.h, o.h)); };
  /* ---------- walking ---------- */
  const bod = b => BODY[b.role && !b.fk ? b.role : 'lip'], feet = b => b.h.y - bod(b).eye;
  function route(b, to, avoid) { const n = navOf(arenaOf(b)); b.pt = .55 + rnd() * .3; if (!n.done) { b.path = [to.clone()]; b.k = 0; return true; } const a = n.node(b.h.x, feet(b), b.h.z), c = n.node(to.x, to.y - .4, to.z, 5), P = avoid && n.path(a, c, avoid, 5) || n.path(a, c); b.path = P; b.k = 0; return !!P; }
  function randomSpot(b, from, far) { const n = navOf(arenaOf(b)), A = arenaOf(b); let best = null, bd = -1; for (let i = 0; i < 7; i++) { const id = n.any(), p = id >= 0 ? n.pos(id) : (A.spots[0] || A.start[0]).clone(); if (!from) return p; const d = flat(p, from) - flat(p, b.h) * .35; if (d > bd && flat(p, b.h) < far) { bd = d; best = p; } } return best || n.pos(Math.max(0, n.any())); }
  // the direction to go now, or null at the end of the way
  function follow(b) { const P = b.path; if (!P?.length) return null; while (b.k < P.length && flat(P[b.k], b.h) < .42) b.k++; if (b.k >= P.length) return null; let k = b.k; for (const s of [7, 4, 2]) if (b.k + s < P.length && Math.abs(P[b.k + s].y - feet(b)) < .2 && straight(b.h, { x: P[b.k + s].x, y: b.h.y, z: P[b.k + s].z }, feet(b) + .4, .3)) { k = b.k + s; break; } return P[k]; }
  function move(b, to, sp, dt) {
    const B = bod(b), w = n1.set(0, 0, 0); if (X.ev() === TURBO) sp *= 1.25; if (to && sp > 0) { w.set(to.x - b.h.x, 0, to.z - b.h.z); const l = w.length(); if (l > .05) w.multiplyScalar(sp / l); } const wx = w.x, wz = w.z, k = 1 - Math.exp(-dt * (b.ground ? 9 : 2.5)); b.v.x += (wx - b.v.x) * k; b.v.z += (wz - b.v.z) * k;
    // a step or a box on the way: hop over it
    if (to && b.ground && to.y !== undefined && to.y - feet(b) > .14 && flat(to, b.h) < 1.5) { b.v.y = Math.sqrt(2 * G * Math.min(1.3, to.y - feet(b) + .3)); b.ground = false; } b.cling = !!b.climb; if (b.climb) { const c = b.climb; b.v.set(cl((c.x - b.h.x) * 3, -2, 2), cl((c.y - b.h.y) * 4, -3, 3), cl((c.z - b.h.z) * 3, -2, 2)); } else b.v.y -= G * dt; b.climb = null;
    b.h.addScaledVector(b.v, dt); const n = V(), old = b.h.clone(); b.ground = false; if (push(b.h, B.r, n) && n.y > .6) b.ground = true; const q = b.h.clone().add(V(0, B.off, 0)), c = q.clone(); if (push(q, B.br, n)) { b.h.add(q.sub(c)); if (n.y > .55) b.ground = true; } const d = b.h.clone().sub(old), l = d.length(); if (l > 1e-5) { d.divideScalar(l); const v = b.v.dot(d); if (v < 0) b.v.addScaledVector(d, -v); } if (b.h.x > 150) { const a = arenaOf(b), c = a.carry?.(b.h, B.eye, n1); if (c) b.h.add(c); a.clamp(b.h); if (a.wave && b.h.y > a.deck + .3 && b.ground) b.v.z += dt * 9; } if (b.h.y < B.eye) { b.h.y = B.eye; b.v.y = Math.max(0, b.v.y); b.ground = true; }
    // no progress: jump, then look for another way
    if ((b.wt += dt) > .9) { const far = b.h.distanceTo(b.was); b.was.copy(b.h); b.wt = 0; if (to && sp > 1 && far < .35) { b.stuck++; if (b.ground) { b.v.y = 5.2; b.v.x += (rnd() - .5) * 5; b.v.z += (rnd() - .5) * 5; } if (b.stuck > 2) { b.path = b.goal = null; b.stuck = 0; } } else b.stuck = 0; }
    if (Math.hypot(b.v.x, b.v.z) > .6 && !b.face) turnTo(b, Math.atan2(-b.v.x, -b.v.z), dt); if (b.face) { turnTo(b, Math.atan2(b.h.x - b.face.x, b.h.z - b.face.z), dt, 9); b.pitch = lerp(b.pitch, cl(Math.atan2(b.face.y - b.h.y, flat(b.face, b.h)), -1, 1), Math.min(1, dt * 8)); } else b.pitch *= Math.exp(-dt * 4); b.face = null;
  }
  const turnTo = (b, y, dt, k = 7) => { b.yaw += Math.atan2(Math.sin(y - b.yaw), Math.cos(y - b.yaw)) * (1 - Math.exp(-dt * k)); }, act = (b, a, keep) => { if (keep && b.act === a) return; b.act = a; b.t = 0; };
  const walk = (b, to, sp, dt, avoid) => { if ((b.pt -= dt) < 0 || !b.path) { if (!route(b, to, avoid)) { b.lostWay = (b.lostWay || 0) + 1; if (b.lostWay > 4) { b.goal = b.run = null; b.lostWay = 0; } b.pt = 1; } else b.lostWay = 0; } const q = b.path ? follow(b) : flat(to, b.h) > .5 ? { x: to.x, z: to.z } : null; move(b, q, q ? sp : 0, dt); return !q; };
  function openDoors(b) { const a = arenaOf(b).id; for (const d of X.leafs.L) if (d.zone === a && !d.open && Math.abs(d.p.y - b.h.y) < 1.6 && flat(d.p, b.h) < 1.25) { X.leafs.set(d.id, true, S.at !== b.at); emit(b, { e: 'dr', i: d.id, o: 1 }); } }
  /* ---------- a monster ---------- */
  function monster(b, dt) {
    const M = D(), B = BODY[b.role], E = others(b), a = arenaOf(b); b.cool = Math.max(0, b.cool - dt); b.mt = Math.max(0, b.mt - dt); b.rev = Math.max(0, b.rev - dt * (b.role === 'rob' && b.charge ? 0 : 1.5)); b.charge = false;
    if (b.g) return maul(b, dt, E, M); const P = E.filter(o => !o.role && !o.held && !(b.skip.get(o.id) > W.now)), hide = round.g === HIDE && b.at === 'hunt'; let o = null, bd = 1e9;
    for (const p of P) { const d = b.h.distanceTo(p.h), still = hide && p.prop >= 0 && Math.hypot(p.v.x, p.v.z) < .8; if (still && !(b.know === p.id)) continue; if (d < bd && sees(b, p, M.see)) { bd = d; o = p; } }
    if (o) { b.mem = { p: o.h.clone(), t: W.now }; b.react = (b.react || 0) + dt; } else b.react = 0;
    if (o && b.react > M.react) {
      const up = o.h.y - .56 - feet(b), far = flat(o.h, b.h); if (b.fk && bd < 4.2) return unmask(b); b.face = o.h; b.goal = null;
      if (b.role === 'rob' && bd < 4.5) { b.charge = true; b.rev = Math.min(1, b.rev + dt / (.8 + M.slow * .3)); act(b, SAW, true); } else if (b.act === SAW) act(b, 0);
      if (b.cool <= 0 && bd < (b.role === 'rob' ? 1.75 : 1.7) && (b.role !== 'rob' || b.rev > .85)) return grab(b, o, M);
      // up a wall or a tree after it; the heavy one cannot
      if (up > 1 && far < 3.4) { if (b.role !== 'rob') { closest(b.h, 1.1, O, true); const c = b.h.clone().add(V((o.h.x - b.h.x) * .4, 0, (o.h.z - b.h.z) * .4)); closest(c, 1.1, O, true); if (O.d < 1) b.climb = o.h.clone().add(V(0, .3, 0)); else if (b.ground) b.v.y = 5.6; } if ((b.high = (b.high || 0) + dt) > (b.role === 'rob' ? 4 : 9)) { b.high = 0; b.skip.set(o.id, W.now + 9); b.mem = null; } } else b.high = 0;
      const sp = B.sp * M.mon * (b.fk ? .6 : b.cool > 0 ? .5 : 1); if (far < 6 && Math.abs(up) < 1 && straight(b.h, { x: o.h.x, y: b.h.y, z: o.h.z }, feet(b) + .4, .32)) { b.path = null; return move(b, far > .9 ? { x: o.h.x, z: o.h.z } : null, sp, dt); } return walk(b, o.h, sp, dt);
    }
    if (b.act === SAW) act(b, 0);
    if (b.mem) { const done = walk(b, b.mem.p, B.sp * M.mon * .9, dt) || flat(b.mem.p, b.h) < 1; if (done || W.now - b.mem.t > 7) { b.mem = null; b.path = null; b.look = 1.2; } return; }
    if (b.look > 0) { b.look -= dt; turnTo(b, b.yaw + 1.6, dt, 2); return move(b, null, 0, dt); }
    if (hide) return seek(b, dt, P, M, B);
    // no trace of anybody: go and search, now and then with a good guess
    if (!b.goal || flat(b.goal, b.h) < 1.2 || (b.nose -= dt) < 0) { b.nose = 9; const p = any(P); b.goal = p && rnd() < .75 ? p.h.clone().add(V((rnd() - .5) * 2 * M.nose, 0, (rnd() - .5) * 2 * M.nose)) : randomSpot(b); if (p) { a.clamp(b.goal); b.goal.y = p.h.y; } b.path = null; }
    if (walk(b, b.goal, B.sp * M.mon * (b.fk ? .55 : .78), dt)) { b.goal = null; b.look = .6 + rnd(); }
  }
  // hide and seek: from thing to thing, looking closely at each
  function seek(b, dt, P, M, B) {
    if (!b.goal) { const T0 = [...X.props.L.filter(m => m.visible).map(m => ({ p: m.position.clone().setY(.5), m })), ...P.filter(p => p.prop >= 0).map(p => ({ p: p.h.clone(), o: p.id }))].filter(t => !(b.skip.get(t.o || t.m.uuid) > W.now)).sort((x, y) => flat(x.p, b.h) - flat(y.p, b.h)), t = T0[Math.floor(rnd() * Math.min(5, T0.length))]; b.goal = t ? t.p : randomSpot(b); b.what = t; b.path = null; }
    const end = walk(b, b.goal, B.sp * M.mon * .75, dt); if (!end && flat(b.goal, b.h) > 1.5) return; const t = b.what; b.goal = null; b.look = .9; if (!t) return; b.skip.set(t.o || t.m.uuid, W.now + 30);
    if (t.o) { if (rnd() < M.find) { b.know = t.o; b.skip.delete(t.o); } } else if (rnd() < .3) { const j = X.props.L.indexOf(t.m); act(b, REACH); if (j >= 0) emit(b, { e: 'pop', i: j }); b.frost = 2; }
  }
  const unmask = b => { b.fk = false; b.h.y += .6; b.mt = 6; b.cool = .9; emit(b, { e: 'fake' }); };
  function grab(b, o, M) {
    b.charge = false; const f = V(-Math.sin(b.yaw), 0, -Math.cos(b.yaw)); if (b.role === 'rob') { act(b, SWING); b.rev = .3; b.cool = M.wait; const soft = W.diff === 1 ? .6 : W.diff === 2 ? .35 : 0; if (rnd() < soft) return tell(b, o.id, { e: 'hit', k: 'nick' }); return tell(b, o.id, rnd() < .3 ? { e: 'hit', k: 'swipe' } : { e: 'hit', k: 'cut', rel: rnd() < .5 ? -.02 : -.32 }); }
    b.g = { id: o.id, t: 0, n: 0, off: [false, false] }; act(b, b.role === 'mim' ? STAB : HOLD); X.snd.growl(b.h, true); tell(b, o.id, { e: 'hit', k: 'hold', part: b.role === 'mim' ? 'pin' : 'scruff', side: 1 });
  }
  // the prey is in the hands: arm by arm, and then the head; it may slip out any moment
  function maul(b, dt, E, M) {
    const g = b.g, o = E.find(e => e.id === g.id); g.t += dt / M.slow; move(b, null, 0, dt); const hold = o && (o.me ? S.hold?.f?.id === b.id : mine(o.id) ? mine(o.id).hold?.by === b.id : g.t < 9); if (!o || !hold && g.t > .3 || o.role) { b.g = null; act(b, 0); b.cool = M.wait; return; } b.face = o.h; const hit = q => tell(b, o.id, { e: 'hit', side: 1, ...q }), quick = b.at === 'hunt' && round.g === INFECT;
    if (b.role === 'mim') { if (g.t > 1.5 && !g.n) { g.n = 1; act(b, PULL); hit({ k: 'hold', part: 'scruff', side: 0 }); } if (g.t > 2.3) { hit({ k: 'pierce', part: rnd() < .5 ? 'heart' : 'head' }); end(b, M); } return; }
    if (quick) { if (g.t > 1.9) { hit({ k: 'tear', part: 'head', side: 0 }); end(b, M); } return; }
    const T1 = [1.2, 1.9, 2.7, 3.4, 4.4]; if (g.n < T1.length && g.t > T1[g.n]) { const s = g.n++, i = s >> 1; if (s === 4) { hit({ k: 'tear', part: 'head', side: 0 }); return end(b, M); } const left = !o.H[i].lost; if (s % 2 === 0) { if (left) { act(b, PULL); hit({ k: 'hold', part: 'scruff', pull: i }); } } else { if (left) hit({ k: 'tear', part: i, side: 0, keep: 1 }); act(b, HOLD); if (rnd() < [0, .6, .3, .08][W.diff || 2] && s === 1) { hit({ k: 'drop', v: [-Math.sin(b.yaw) * 4, 3.4, -Math.cos(b.yaw) * 4] }); end(b, M); b.cool = M.wait + 1.5; } } }
  }
  const end = (b, M) => { b.g = null; b.t = 0; act(b, 0); b.cool = M.wait; b.mem = null; b.path = null; b.goal = null; };
  /* ---------- a lipun ---------- */
  function lipun(b, dt) {
    const M = D(), B = BODY.lip, E = others(b), a = arenaOf(b), hunt = b.at === 'hunt'; let foe = null, fd = 1e9; for (const o of E) if (o.role && !o.fake && !o.ko) { const d = b.h.distanceTo(o.h); if (d < fd && (d < 5 || sees(b, o, M.see * .8))) { fd = d; foe = o; } }
    if (hunt && round.g === SNOW) return snow(b, dt, E, M); if (hunt && round.g === RACE) return race(b, dt, M); if (hunt && round.g === HIDE) return lurk(b, dt, foe, fd, M);
    if (foe && fd < 8 + (W.diff || 2) * 2.5) { // run away from it, never past it
      b.flee = 1.4; if (!b.run || flat(b.run, b.h) < 1.5 || (b.rt = (b.rt || 0) - dt) < 0) { b.run = randomSpot(b, foe.h, 34); b.rt = 2.2; b.path = null; } if (b.gun && fd < 13 && fd > 2.2) shoot(b, foe, M); if (fd < 2.4 && b.ground && rnd() < dt * 2) b.v.y = 5.4; b.goal = null; b.talk = Math.min(1, b.talk + dt * 4 * rnd()); return walk(b, b.run, 5.35 * M.lip, dt, foe.h);
    } b.run = null; if (foe && b.gun && fd < 14) shoot(b, foe, M);
    if ((b.flee = Math.max(0, (b.flee || 0) - dt)) > 0) return move(b, null, 0, dt);
    if (b.idle > 0) { b.idle -= dt; const o = E.find(o => !o.role && o.h.distanceTo(b.h) < 5); if (o) b.face = o.h; return move(b, null, 0, dt); }
    if (b.at.includes(':')) return stroll(b, dt, E, M);
    // collect fireflies, take a gun on the way, then go home
    if (hunt && round.g === HUNTG && b.bag >= b.need && a.exit) { if (Math.hypot(a.exit.x - b.h.x, a.exit.z - b.h.z) < 1.9) { emit(b, { e: 'safe' }); return home(b); } b.goal = a.exit; }
    else if (!b.goal || flat(b.goal, b.h) < 1.1) { if (b.goal && b.lit) { b.bag++; b.lit = false; } if (rnd() < .25) { b.idle = .5 + rnd() * 1.6; } const g = W.diff > 1 && !b.gun && X.gunNear(b.h, 14); if (g) { b.goal = g.p.clone(); b.take = g.id; } else { const l = round.g === HUNTG && hunt && a.lights.length ? any(a.lights) : null; b.lit = !!l; b.goal = l ? l.clone() : randomSpot(b); } b.path = null; b.gt = 16; }
    if (b.take && flat(b.goal, b.h) < 1.2) { if (X.lift(b, b.take)) { b.gun = 6; emit(b, { e: 'hold', h: [0, ['gun', 0, 6]] }); } b.take = null; b.goal = null; return; } if ((b.gt -= dt) < 0) { b.goal = b.take = null; return; }
    if (walk(b, b.goal, 4.1 * M.lip, dt)) { if (flat(b.goal, b.h) < 2.6 && b.lit) b.bag++; b.lit = false; b.goal = null; }
  }
  function shoot(b, o, M) { b.face = o.h; act(b, AIM, true); if (W.now < b.shot) return; b.shot = W.now + 1.5 + M.react * 2.5; const h = b.h.clone().add(V(-Math.sin(b.yaw) * .5, -.12, -Math.cos(b.yaw) * .5)), hit = rnd() < M.hit && clear(b.h, o.h), e = o.h.clone().add(hit ? V(0, -.3, 0) : V((rnd() - .5) * 2, rnd() * 1.4 - .4, (rnd() - .5) * 2)); b.gun--; emit(b, { e: 'shot', a: arr(h), b: arr(e), h: hit ? 1 : 0 }); if (hit) tell(b, o.id, { e: 'zap', k: 'gun', d: arr(o.h.clone().sub(b.h).setY(0).normalize()) }); if (!b.gun) emit(b, { e: 'hold', h: [0, 0] }); }
  function lurk(b, dt, foe, fd, M) { b.sq = (b.sq || 0) - dt; const still = b.set; if (still) { const scared = foe && fd < 1.9 && Math.hypot(foe.v.x, foe.v.z) < 2 && rnd() < dt * (W.diff === 1 ? .5 : .16); if (!scared) return move(b, null, 0, dt); b.set = false; b.goal = randomSpot(b, foe.h, 30); b.path = null; }
    if (!b.goal) { const L = X.props.L; b.goal = L.length && rnd() < .8 ? any(L).position.clone().add(V((rnd() - .5) * 2.4, 0, (rnd() - .5) * 2.4)) : randomSpot(b); b.path = null; } if (walk(b, b.goal, 5 * M.lip, dt) || flat(b.goal, b.h) < .8) { b.set = true; b.goal = null; } }
  function snow(b, dt, E, M) {
    const F = E.filter(o => X.teamOf(o.id) !== X.teamOf(b.id)); let o = null, d = 1e9; for (const f of F) { const q = b.h.distanceTo(f.h); if (q < d) { d = q; o = f; } } const see = o && d < 24 && clear(b.h, o.h); if (see) { b.face = o.h; if ((b.cool -= dt) < 0) { b.cool = 1 + M.react * 2 + rnd(); act(b, THROW); pitchBall(b, o, d, M); } }
    if (!b.goal || flat(b.goal, b.h) < 1.2 || (b.gt -= dt) < 0) { const n = o ? o.h.clone().lerp(b.h, d > 14 ? .4 : .8).add(V((rnd() - .5) * 11, 0, (rnd() - .5) * 11)) : randomSpot(b); arenaOf(b).clamp(n); b.goal = n; b.path = null; b.gt = 5; } walk(b, b.goal, 4.6 * M.lip, dt);
  }
  // the ball flies where the target will be; whoever has moved aside in the meantime is not hit
  function pitchBall(b, o, d, M) { const t = d / 15, from = b.h.clone().add(V(0, .12, 0)), aim = o.h.clone().addScaledVector(o.v, t * (rnd() < M.hit ? .85 : 0)).add(V(0, -.12, 0)); if (rnd() > M.hit) aim.add(V((rnd() - .5) * 2.6, rnd() * .9, (rnd() - .5) * 2.6)); const v = aim.clone().sub(from).divideScalar(t); v.y += 4.5 * t; emit(b, { e: 'ball', p: arr(from), v: arr(v) }); setTimeout(() => { if (!mine(b.id) || !mine(b.id).at) return; const n = others(b).find(x => x.id === o.id); if (n && n.h.distanceTo(aim) < .62) tell(b, o.id, { e: 'splat', d: arr(v.clone().normalize()) }); }, t * 1000); }
  // up the tower: from step to step in jumps
  function race(b, dt, M) { const R0 = X.tower(); if (b.frost > 0 || !R0.length) return move(b, null, 0, dt); b.st ??= -1; if (b.st >= R0.length - 1) { if (!b.top) { b.top = 1; emit(b, { e: 'top' }); act(b, WAVE); } b.v.set(0, 0, 0); return; } const q = R0[b.st + 1]; if (b.st < 0 && flat(q, b.h) > 1.6) return walk(b, q, 5 * M.lip, dt) || move(b, q, 5, dt);
    const j = b.jump || (b.jump = { t: -(rnd() * .3 * M.hop), a: b.h.clone(), b: q.clone().add(V((rnd() - .5) * .3, .56, (rnd() - .5) * .3)) }), k = (j.t += dt / (M.hop * .8)); turnTo(b, Math.atan2(b.h.x - j.b.x, b.h.z - j.b.z), dt, 10); if (k < 0) { b.v.set(0, 0, 0); b.ground = true; return; } const u = Math.min(1, k), was = b.h.clone(); b.h.lerpVectors(j.a, j.b, u); b.h.y += Math.sin(u * PI) * .55; b.v.copy(b.h).sub(was).divideScalar(Math.max(dt, .004)); b.ground = u >= 1; if (u >= 1) { b.st++; b.jump = null; if (rnd() < M.miss && b.st > 6) { b.st -= 3 + Math.floor(rnd() * 4); X.snd.jump(); } } }
  // in a sandbox: keep near the player, now and then do something silly
  function stroll(b, dt, E, M) { const o = E.find(e => e.me) || E[0]; if (!b.goal || flat(b.goal, b.h) < 1 || (b.gt -= dt) < 0) { b.goal = o && flat(o.h, b.h) > 9 ? o.h.clone().add(V((rnd() - .5) * 6, 0, (rnd() - .5) * 6)) : randomSpot(b, null, 12); if (o && flat(b.goal, o.h) > 16) b.goal = o.h.clone().add(V((rnd() - .5) * 9, 0, (rnd() - .5) * 9)); arenaOf(b).clamp(b.goal); b.path = null; b.gt = 9; b.idle = rnd() * 2.5; if (rnd() < .3 && b.ground) b.v.y = 5; if (rnd() < .25) act(b, WAVE); } walk(b, b.goal, 3.2, dt); }
  /* ---------- in the lobby ---------- */
  function lounge(b, dt) {
    const E = others(b), o = E.find(e => e.me), near = o && o.h.distanceTo(b.h) < 3.2 && clear(b.h, o.h); if (b.act === WAVE && b.t > 2 || b.act === FIVE && b.t > 4) act(b, 0);
    if (near) { b.face = o.h; const up = H.some(h => h.p.y > S.h.y + .02 && h.curl[1] < .4 && !h.item); if (up && b.act !== FIVE && (b.five || 0) < W.now) act(b, FIVE); else if (S.sign?.g === 0 && b.act !== WAVE) act(b, WAVE); if (!b.met) { b.met = 1; act(b, WAVE); } if (rnd() < dt * .35) b.talk = 1; if (b.act === FIVE) { if (o.h.distanceTo(b.h) > .95) return move(b, o.h, 1.6, dt); return move(b, null, 0, dt); } }
    if (b.idle > 0) { b.idle -= dt; return move(b, null, 0, dt); } if (!b.goal || flat(b.goal, b.h) < .5 || (b.gt -= dt) < 0) { const a = rnd() * 6.28, q = 2.4 + rnd() * 4.6; b.goal = near || rnd() > .35 || !o ? V(Math.cos(a) * q, .5, Math.sin(a) * q) : o.h.clone(); b.gt = 5; b.idle = rnd() * 4; if (rnd() < .2 && b.ground) b.v.y = 4.8; } move(b, b.goal, 2.4, dt);
  }
  /* ---------- where a bot is, and how it gets there ---------- */
  function place(b, at, p, yaw = 0) { b.at = at; b.h.copy(p); b.was.copy(p); b.v.set(0, 0, 0); b.yaw = yaw; b.goal = b.path = b.g = b.hold = b.run = b.mem = b.jump = b.what = b.climb = b.take = b.know = null; b.act = b.rev = b.idle = b.bag = b.flee = b.look = b.high = b.top = b.ko = 0; b.st = -1; b.set = b.fk = false; b.lost = [false, false]; b.hp = 100; b.need = 3 + Math.floor(rnd() * 3); b.skip.clear(); if (b.gun) { b.gun = 0; emit(b, { e: 'hold', h: [0, 0] }); } }
  const home = b => { b.prop = -1; b.team = -1; b.dead = 0; b.role = null; b.frost = 0; place(b, X.nest(), X.lobbySpot(), rnd() * 6); hi(b); };
  function enter(b) { b.rn = round.n; const a = arenaOf(b), ids = [...round.in].sort(), i = Math.max(0, ids.indexOf(b.id)), z = round.z.includes(b.id); b.dead = 0; b.role = z ? round.kind : null; b.prop = -1; b.team = -1; let p; if (z) { const c = a.start[0]; p = [...a.far].sort((x, y) => y.distanceTo(c) - x.distanceTo(c))[i % Math.max(1, a.far.length)] || a.lights[0]; } else p = a.start[i % a.start.length]; p = p.clone(); push(p, z ? .4 : .25, V()); place(b, 'hunt', p, rnd() * 6); b.frost = z ? round.g === HIDE ? HEAD : 5 : round.g === RACE ? 5 : 0; b.cool = 1; b.gt = 0; if (round.g === HIDE && !z) b.prop = Math.floor(rnd() * PROPS.length); if (round.g === SNOW) b.team = X.teamOf(b.id); hi(b);
    if (z && b.role === 'mim') { const L = others(b).filter(o => !o.role), o = any(L), f = o?.me ? { look: X.myLook(), name: X.myName() } : o ? { look: o.f.look, name: o.f.name } : null; if (f) { b.fk = true; setTimeout(() => b.fk && emit(b, { e: 'fake', ...f }), 300); } } }
  function visit(b) { const a = X.arena(), p = any(a.start).clone(); push(p, .25, V()); b.role = null; b.prop = b.team = -1; b.dead = 0; place(b, S.at, p, rnd() * 6); hi(b); }
  W.monster = k => { const b = W.L[0]; if (!b || !S.at.startsWith('sand:') || S.at === 'sand:#8') return; b.role = k; b.h.y += .8; b.cool = 3; b.frost = k ? 2 : 0; b.goal = b.path = b.g = null; b.hp = 100; hi(b); };
  function where(b) {
    if (b.dead > 0) { if ((b.dead -= W.dt) > 0) return true; b.dead = 0; if (b.at.includes(':')) visit(b); else if (b.at === 'hunt' && round.who && round.g === INFECT && round.in.has(b.id)) { const z = round.z.includes(b.id), p = b.h.clone(); b.role = z ? round.kind : null; p.y += .9; place(b, 'hunt', p, b.yaw); b.frost = z ? 2.5 : 0; b.imm = 4; } else home(b); return true; }
    if (round.who && round.in.has(b.id)) { if (b.rn !== round.n) enter(b); else if (b.at === 'hunt') { const k = round.z.includes(b.id) ? round.kind : null; if (k !== b.role) { b.role = k; b.g = b.hold = b.goal = b.path = null; b.h.y += .8; b.frost = k ? 2.5 : 0; b.imm = 4; b.cool = 1; } } } else if (b.at === 'hunt') home(b);
    if (b.at !== 'hunt') { if (/^(free|sand):/.test(S.at)) { if (b.at !== S.at) visit(b); } else if (b.at !== X.nest()) home(b); } return false;
  }
  /* ---------- what happens to a bot ---------- */
  function hear(b, from, o) {
    if (o.e === 'splat') { const f = from === X.me() ? null : pals.get(from); if (Array.isArray(o.d)) b.v.addScaledVector(V(...o.d), 2.4); X.gore.burst(b.h.clone(), 6, V(0, 1, 0), 1.2); if (b.imm > 0) return; if (b.at === 'hunt' && round.g === SNOW && X.teamOf(from) !== X.teamOf(b.id)) { b.imm = 1.3; emit(b, { e: 'sc', by: from }); } else if (!b.role) { b.face = f ? f.h : S.h; if (rnd() < .6) setTimeout(() => { const t = others(b).find(x => x.id === from); if (t && !b.role && !b.dead) { act(b, THROW); pitchBall(b, t, b.h.distanceTo(t.h), D()); } }, 900 + rnd() * 900); } return; }
    if (o.e === 'five') return W.high(b.id);
    if (o.e === 'free' && b.g?.id === from) { b.g = null; act(b, 0); b.cool = D().wait; return; }
    if (o.e === 'zap' && b.role) { const P = { gun: 18, bat: 30, nade: 100, ice: 6 }[o.k]; if (!P || b.safe > W.now || b.ko > 0 || b.dead) return; b.hp -= P; if (b.fk) unmask(b); if (b.g) { tell(b, b.g.id, { e: 'hit', k: 'drop', v: [0, 2.5, 0] }); b.g = null; } b.cool = Math.max(b.cool, .7); act(b, 0); if (Array.isArray(o.d)) b.v.addScaledVector(V(...o.d).setY(0), { gun: 1.5, bat: 5, nade: 6, ice: .5 }[o.k]); X.snd.growl(b.h, true); if (o.k === 'ice') b.frost = 3; if (b.hp <= 0) down(b, 6, from); return; }
    if (o.e === 'hit') return struck(b, from, o);
  }
  W.hear = (to, from, o) => { const b = mine(to); if (b && o && typeof o === 'object') hear(b, from, o); };
  const down = (b, t, by) => { b.hp = 100; b.ko = t; b.safe = W.now + t + 4; b.v.set(0, 0, 0); emit(b, { e: 'ko', t, by }); };
  function struck(b, from, o) {
    const f = from === X.me() ? { role: X.role(), h: S.h } : pals.get(from); if (b.role || b.dead || b.imm > 0 || !f?.role) return; const away = b.h.clone().sub(f.h).setY(0).normalize();
    if (o.k === 'hold') { if (b.prop >= 0) { b.prop = -1; hi(b); } const same = b.hold?.by === from; b.hold = { by: from, part: o.part, side: o.side, pull: o.pull ?? -1, t: same ? b.hold.t : 0, need: same ? b.hold.need : D().slip * (.7 + rnd() * .7) }; b.talk = 1; return; }
    if (o.k === 'drop') { if (b.hold) { b.hold = null; b.v.set(...(o.v || [0, 2, 0])); b.imm = .8; } return; } if (o.k === 'nick') { b.v.copy(away).multiplyScalar(6); b.v.y = 3; return; }
    if (typeof o.part === 'number' && b.lost[o.part]) return; const kill = o.k !== 'tear' || o.part === 'head'; emit(b, { ...o, e: 'gone', d: arr(away), by: from }); if (kill) { b.dead = 4; b.hold = null; b.act = 0; if (b.gun) { b.gun = 0; emit(b, { e: 'hold', h: [0, 0] }); } return; } b.lost[o.part] = true; if (o.keep && b.hold) { b.hold.t = Math.min(b.hold.t, b.hold.need * .5); return; } b.hold = null; b.v.copy(away).multiplyScalar(5.5); b.v.y = 3.2; b.imm = 1;
  }
  // held: the body hangs from the monster's hand until it slips out
  function held(b, dt) {
    const h = b.hold, f = h.by === X.me() ? { h: S.h, H, role: X.role() } : pals.get(h.by); if (!f?.role || h.t > 12) { b.hold = null; return; } h.t += dt; b.talk = .5 + .5 * Math.abs(Math.sin(h.t * 9)); const g = f.H[h.side]; if (h.t > h.need && h.t > 1.2) { b.hold = null; tell(b, h.by, { e: 'free' }); b.v.copy(b.h).sub(f.h).setY(0).normalize().multiplyScalar(6); b.v.y = 3; b.imm = .8; return; }
    if (typeof h.part === 'number') { const d = g.p.clone().sub(b.h), l = d.length(); if (l > .5) b.h.addScaledVector(d, Math.min(1, dt * 6) * (l - .5) / l); } else if (h.part === 'pin') { b.h.copy(V(0, .27, -NEEDLE + .14).applyQuaternion(g.q)).add(g.p); } else b.h.copy(g.p).add(V(0, h.part === 'head' ? 0 : .2, 0)); b.h.y = Math.max(.3, b.h.y); b.v.set(0, 0, 0); b.ground = false; turnTo(b, Math.atan2(b.h.x - f.h.x, b.h.z - f.h.z), dt);
  }
  /* ---------- hands and head: every player works them out from a few numbers ---------- */
  function limbs(b, dt, kind, held) {
    const Z = BODY[kind || 'lip'].Z, eye = BODY[kind || 'lip'].eye, f = V(-Math.sin(b.yaw), 0, -Math.cos(b.yaw)), r = V(Math.cos(b.yaw), 0, -Math.sin(b.yaw)), v = Math.hypot(b.v.x, b.v.z), k = 1 - Math.exp(-dt * 16), dir = v > .3 ? V(b.v.x / v, 0, b.v.z / v) : f; b.ph = (b.ph || 0) + dt * (.9 + v * .34) * (b.ground ? 1 : 0); b.o = b.o || [V(-.24, -.3, 0), V(.24, -.3, 0)]; b.q = b.q || [new T.Quaternion(), new T.Quaternion()]; b.t += dt; const look = V(0, 0, -1).applyEuler(qE.set(b.pitch, b.yaw, 0, 'YXZ')).clone(); let curl = [.12, .12];
    for (const i of [0, 1]) { const s = i ? 1 : -1, ph = (b.ph + (i ? .5 : 0)) % 1, t = V(), q = new T.Quaternion(); if (b.cling) { t.copy(r).multiplyScalar(s * .25 * Z).addScaledVector(f, .3 * Z); t.y = .25 + Math.sin(b.t * 9 + i * PI) * .22; q.setFromEuler(qE.set(1.3, b.yaw, 0, 'YXZ')); curl[i] = .35; } else if (b.ground && v > .5) { t.copy(r).multiplyScalar(s * .24 * Z).addScaledVector(dir, (.3 + Math.cos(ph * 2 * PI) * .3) * Z); t.y = -eye + .03 + Math.max(0, Math.sin(ph * 2 * PI)) * .3; q.setFromEuler(qE.set(Math.max(0, Math.sin(ph * 2 * PI)) * -.5, b.yaw, 0, 'YXZ')); } else if (!b.ground) { t.copy(r).multiplyScalar(s * .36 * Z).addScaledVector(f, .36 * Z); t.y = cl(-b.v.y * .035, -.16, .2) - .08; q.setFromEuler(qE.set(.35, b.yaw - s * .2, s * -.3, 'YXZ')); } else { t.copy(r).multiplyScalar(s * .23 * Z).addScaledVector(f, .36 * Z); t.y = -.3 * Z + Math.sin(performance.now() / 700 + i) * .012; q.setFromEuler(qE.set(.15, b.yaw + s * .25, s * -.25, 'YXZ')); }
      const e = b.t; if (held && !kind) { t.copy(r).multiplyScalar(s * .4).addScaledVector(f, .1); t.y = .12 + Math.sin(e * 22 + i * 2) * .14; curl[i] = Math.abs(Math.sin(e * 7)) * .7; }
      if (kind === 'rob' && !i) { if (b.rev > .05) { t.copy(look).multiplyScalar(1.7).addScaledVector(r, -.25 + Math.sin(performance.now() / 260) * .3 * b.rev); t.y -= .5; q.setFromEuler(qE.set(b.pitch - .15, b.yaw - .15, 0, 'YXZ')); } else q.setFromEuler(qE.set(-1.05, b.yaw, 0, 'YXZ')); curl[i] = .8; }
      if (kind === 'mim' && i) { q.setFromEuler(qE.set(b.pitch, b.yaw, 0, 'YXZ')); t.copy(V(.3, -.36, -.42 - (b.act === STAB ? .45 * Math.min(1, e * 5) : 0)).applyEuler(qE)); curl[i] = .8; }
      if (i && kind !== 'mim' && (b.act === HOLD || b.act === PULL)) { t.copy(look).multiplyScalar(1).addScaledVector(r, .28); t.y = Math.max(-.5, t.y - .1); q.setFromEuler(qE.set(b.pitch, b.yaw, 0, 'YXZ')); curl[i] = .85; } if (!i && b.act === PULL && kind) { t.copy(look).multiplyScalar(.85).addScaledVector(r, -.1 - .5 * cl(e / .7, 0, 1)); q.setFromEuler(qE.set(0, b.yaw + .5, 0, 'YXZ')); curl[i] = .85; }
      if (i && b.act === SWING && e < .5) { const a = lerp(-1.3, 1.2, cl(e / .22, 0, 1)); t.copy(look).applyAxisAngle(Y, a).multiplyScalar(1.5); } if (i && b.act === REACH && e < .6) t.lerp(look.clone().multiplyScalar(1.1), Math.sin(e / .6 * PI));
      if (i && b.act === WAVE && e < 2) { t.copy(V(.2 + Math.sin(e * 11) * .07, .1, -.34).applyAxisAngle(Y, b.yaw)); q.setFromEuler(qE.set(PI / 2 - .15, b.yaw, Math.sin(e * 11) * .3, 'YXZ')); curl[i] = 0; } if (i && b.act === FIVE) { t.copy(V(.16, .16, -.42).applyAxisAngle(Y, b.yaw)); q.setFromEuler(qE.set(PI / 2 - .1, b.yaw, 0, 'YXZ')); curl[i] = 0; } if (i && b.act === THROW && e < .45) { t.copy(V(.22, .22 - e * .9, .12 - e * 1.6).applyAxisAngle(Y, b.yaw)); curl[i] = e < .2 ? .7 : .1; }
      if (i && b.act === AIM && !kind) { q.setFromEuler(qE.set(b.pitch, b.yaw, 0, 'YXZ')); t.copy(V(.19, -.17, -.42).applyEuler(qE)); q.multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -PI / 2)); curl[i] = .82; }
      b.o[i].lerp(t, b.act === SWING ? .5 : k); b.q[i].slerp(q, k); }
    const hq = new T.Quaternion().setFromEuler(qE.set(b.pitch, b.yaw, 0, 'YXZ')), a = [b.h.x, b.h.y, b.h.z, hq.x, hq.y, hq.z, hq.w]; for (const i of [0, 1]) a.push(b.h.x + b.o[i].x, b.h.y + b.o[i].y, b.h.z + b.o[i].z, b.q[i].x, b.q[i].y, b.q[i].z, b.q[i].w); for (const i of [0, 1]) a.push(curl[i], curl[i], curl[i], curl[i]); a.push(b.talk * (.4 + .6 * Math.abs(Math.sin(b.t * 13))), b.rev, (b.lost[0] ? 1 : 0) | (b.lost[1] ? 2 : 0) | (b.dead > 0 ? 4 : 0), b.v.x, b.v.y, b.v.z, curl[0], curl[1], 0); return a;
  }
  // somebody else's bots, from their short notes
  W.notes = (owner, L) => { if (Array.isArray(L)) for (const a of L.slice(0, 8)) { if (!Array.isArray(a) || a.length !== 12 || !a.slice(1).every(x => typeof x === 'number' && Math.abs(x) < 5e3)) continue; const f = pals.get(a[0]); if (f?.bot !== owner) continue; const g = f.puppet || (f.puppet = { h: V(a[1], a[2], a[3]), v: V(), yaw: a[4], act: 0, t: 0, talk: 0, rev: 0 }); g.p = V(a[1], a[2], a[3]); if (g.h.distanceTo(g.p) > 4) g.h.copy(g.p); g.y = a[4]; g.pitch = a[5]; g.v.set(a[6], a[7], a[8]); if (g.act !== a[9]) { g.act = a[9]; g.t = 0; } const m = a[10]; g.lost = [!!(m & 1), !!(m & 2)]; g.dead = m & 4 ? 1 : 0; g.ground = !!(m & 8); g.cling = !!(m & 16); g.held = !!(m & 32); g.talk = m & 64 ? 1 : 0; g.rev = a[11]; } };
  const note = b => [b.id, ...[b.h.x, b.h.y, b.h.z, b.yaw, b.pitch, b.v.x, b.v.y, b.v.z].map(x => +x.toFixed(2)), b.act, (b.lost[0] ? 1 : 0) | (b.lost[1] ? 2 : 0) | (b.dead > 0 ? 4 : 0) | (b.ground ? 8 : 0) | (b.cling ? 16 : 0) | (b.hold ? 32 : 0) | (b.talk > .3 ? 64 : 0), +b.rev.toFixed(2)];
  W.step = dt => {
    W.now += dt; W.dt = dt; for (const f of pals.values()) if (f.puppet) { const g = f.puppet, k = 1 - Math.exp(-dt * 12); g.p.addScaledVector(g.v, dt); g.h.lerp(g.p, k); g.yaw += Math.atan2(Math.sin(g.y - g.yaw), Math.cos(g.y - g.yaw)) * k; f.to = limbs(g, dt, f.role && !f.fake ? f.role : null, g.held); } if (!W.L.length) return;
    { const a = round.who ? arenaOf({ at: 'hunt' }) : X.loose() ? X.arena() : X.next(); if (a) navOf(a).work(round.who || X.loose() ? 5 : 2); }
    for (const b of W.L) {
      b.imm = Math.max(0, b.imm - dt); b.talk = Math.max(0, b.talk - dt * .9); const off = where(b); if (!off) { b.frost = Math.max(0, b.frost - dt); b.ko = Math.max(0, b.ko - dt); if (b.hold) held(b, dt); else if (b.ko > 0 || b.frost > 0 && !(b.at === 'hunt' && round.g === RACE)) { b.act = b.act === SAW ? 0 : b.act; move(b, null, 0, dt); } else if (/^(calm|hub)$/.test(b.at)) lounge(b, dt); else { if ((b.dt = (b.dt || 0) - dt) < 0) { b.dt = .2; openDoors(b); if (b.role && b.safe < W.now) for (const t of [...X.items.traps]) if (flat(t.p, b.h) < .8 && Math.abs(feet(b) - t.p.y) < 1) { emit(b, { e: 'snap', id: t.id }); down(b, 3.5, t.id.split(':')[0]); break; } } b.role ? monster(b, dt) : lipun(b, dt); } }
      const f = pals.get(b.id); if (f) f.to = limbs(b, dt, b.role && !b.fk ? b.role : null, !!b.hold);
    }
    if ((W.sendT -= dt) < 0 && X.wire().live.length) { W.sendT = .1; X.wire().all({ e: 'bp', L: W.L.map(note) }); }
  };
  W.high = id => { const b = mine(id); if (b) { b.five = W.now + 5; act(b, 0); b.talk = 1; if (b.ground) b.v.y = 2.6; } }; W.of = mine; return W;
}
