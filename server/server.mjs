// Meeting point for one region. It keeps nothing on disk: lobbies live in memory, voices and moves are only passed on.
// Open lobbies hold strangers, so names are filtered, players can vote someone out, and repeated reports shut a player out for an hour.
import { createServer } from 'http';
import { randomBytes, createHash } from 'crypto';
import { WebSocketServer } from 'ws';
const REGION = process.env.REGION || 'test', MAX = 12, TICK = 1000 / 15, salt = randomBytes(16);
const lobbies = new Map(), perIp = new Map(), banned = new Map(), reports = new Map();
const BAD = /(ху[йеияю]|пизд|[её]б[аеуло]|бля[тд]|мудак|пид[оа]р|нахуй|fuck|shit|nigg|fag|cunt|bitch|porn|порн|hitler|гитлер|h[uy][yij]|pizd|[ey]b[ae]t|blya[dt]|mudak|pid[oa]r|suka|dick|nazi)/i;
const LAT = s => String(s || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12), clean = s => { const n = LAT(s); return !n || BAD.test(n.replace(/[_-]/g, '')) ? 'LIPUN' : n; }; // names: Latin letters only
// Maps built by players. They live in memory, like everything here: when the server falls asleep they are gone, and their authors' games bring them back.
const maps = new Map(), posts = new Map(), hidden = new Map(), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, dirty = s => BAD.test(s.replace(/[ _-]/g, '')), title = s => String(s || '').toUpperCase().replace(/Ё/g, 'Е').replace(/[^А-ЯA-Z0-9 _-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18);
const partOk = o => Array.isArray(o) && o.length === 7 && int(o[0], 0, 91) && o[0] % 20 < 12 && int(o[1], -120, 120) && int(o[2], 0, 112) && int(o[3], -120, 120) && int(o[4], 0, 7) && int(o[5], 0, 3) && int(o[6], 0, 79);
const mapId = m => { const s = JSON.stringify([m.n, m.a, m.sky, m.fl, m.o]); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
const tagOf = q => createHash('sha256').update(salt).update(String(q.headers['x-forwarded-for'] || q.socket.remoteAddress).split(',')[0].trim()).digest('hex').slice(0, 12);
function shelve(o, tag) { // a new map from a player
  if (!o || !Array.isArray(o.o) || !int(o.o.length, 6, 500) || !o.o.every(partOk) || !int(o.sky, 0, 5) || !int(o.fl, 0, 7)) return { no: 'bad' }; const n = title(o.n), a = clean(o.a); if (!n || dirty(n) || n !== o.n || a !== o.a) return { no: 'name' };
  const m = { n, a, sky: o.sky, fl: o.fl, o: o.o }, id = mapId(m); if (hidden.has(id)) return { no: 'out' }; if (maps.has(id)) return { id }; if ([...maps.values()].filter(x => x.tag === tag).length >= 10) return { no: 'full' };
  if (maps.size >= 300) maps.delete(maps.keys().next().value); maps.set(id, { m, tag, at: Date.now(), by: new Set() }); return { id };
}
const http = createServer((q, r) => {
  const send = (o, c = 200) => { r.writeHead(c, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'no-store' }); r.end(JSON.stringify(o)); }, [, a, id, act] = String(q.url).split('?')[0].split('/');
  if (a === 'maps' && q.method === 'GET') { if (!id) return send({ maps: [...maps].slice(-120).reverse().map(([id, x]) => ({ id, n: x.m.n, a: x.m.a, c: x.m.o.length })) }); const x = maps.get(id); return x ? send(x.m) : send({ no: 'none' }, 404); }
  if (a === 'maps' && q.method === 'POST') {
    const tag = tagOf(q), now = Date.now(), t = (posts.get(tag) || []).filter(x => now - x < 6e5); if (t.length >= 40) return send({ no: 'full' }, 429); t.push(now); posts.set(tag, t);
    if (act === 'report') { const x = maps.get(id); if (x) { x.by.add(tag); console.log(JSON.stringify({ report: 'map', id, name: x.m.n, total: x.by.size, at: new Date().toISOString() })); if (x.by.size >= 3) { maps.delete(id); hidden.set(id, now); } } return send({ ok: 1 }); }
    let n = 0; const b = []; q.on('data', d => { n += d.length; if (n > 24000) { if (!r.headersSent) send({ no: 'bad' }, 413); q.destroy(); } else b.push(d); }); q.on('end', () => { if (r.headersSent) return; let o; try { o = JSON.parse(Buffer.concat(b)); } catch { return send({ no: 'bad' }, 400); } send(shelve(o, tag)); }); return;
  }
  // the servers players made themselves; the hidden ones open only by their number
  if (a === 'servers') return send({ servers: [...lobbies.values()].filter(l => l.sid && !l.hide).sort((a, b) => b.who.size - a.who.size).slice(0, 60).map(l => ({ id: l.sid, n: l.n, p: l.who.size, max: MAX })) });
  let n = 0; for (const l of lobbies.values()) n += l.who.size; send({ region: REGION, players: n });
});
const wss = new WebSocketServer({ server: http, maxPayload: 4096, perMessageDeflate: false });
const say = (c, o) => { if (c.ws.readyState === 1) c.ws.send(JSON.stringify(o)); }, others = c => c.lobby ? [...c.lobby.who.values()].filter(x => x !== c) : [];
const out = (tag, ms) => banned.set(tag, Date.now() + ms), isOut = tag => (banned.get(tag) || 0) > Date.now();
function leave(c) { const l = c.lobby; if (!l) return; c.lobby = null; l.who.delete(c.id); l.votes.delete(c.id); for (const v of l.votes.values()) v.delete(c.id); for (const x of l.who.values()) say(x, { t: 'out', id: c.id }); if (!l.who.size) lobbies.delete(l.key); }
// a player's own server: a name, and a number of five digits; the first digit tells the region, so a friend needs nothing but the number
const HEAD = { cis: 1, us: 2 }[REGION] || 3, makes = new Map(), bySid = id => [...lobbies.values()].find(x => x.sid === id), okSid = id => typeof id === 'string' && /^\d{5}$/.test(id) && id[0] === String(HEAD);
function own(c, o) {
  let l = okSid(o.id) ? bySid(o.id) : null; if (l) { if (l.who.size >= MAX) return 'full'; if (l.out.has(c.tag) || !l.hide && isOut(c.tag)) return 'ban'; return l; } if (!o.make) return 'gone';
  const n = title(o.make.n); if (n.length < 3 || dirty(n)) return 'name'; if (isOut(c.tag) && !o.make.hide) return 'ban'; const now = Date.now(), t = (makes.get(c.tag) || []).filter(x => now - x < 6e5); if (t.length >= 12 || lobbies.size >= 60) return 'full'; t.push(now); makes.set(c.tag, t);
  let sid = okSid(o.id) ? o.id : ''; while (!sid || bySid(sid)) sid = HEAD + String(Math.floor(Math.random() * 1e4)).padStart(4, '0'); l = { key: 'own-' + sid, sid, n, hide: !!o.make.hide, open: !o.make.hide, boss: c.tag, out: new Set(), who: new Map(), votes: new Map() }; lobbies.set(l.key, l); return l;
}
function join(c, o) {
  let l; if (o.id || o.make) { l = own(c, o); if (typeof l === 'string') return say(c, { t: 'no', why: l }); } else if (o.open) { if (isOut(c.tag)) return say(c, { t: 'no', why: 'ban' }); l = [...lobbies.values()].filter(x => x.open && !x.sid && x.who.size < MAX).sort((a, b) => b.who.size - a.who.size)[0]; } else { if (!/^[0-9a-f]{32}$/.test(o.key)) return c.ws.close(); l = lobbies.get(o.key); if (l && l.who.size >= MAX) return say(c, { t: 'no', why: 'full' }); }
  if (!l) { if (lobbies.size >= 60) return say(c, { t: 'no', why: 'full' }); l = { key: o.open ? 'open-' + randomBytes(6).toString('hex') : o.key, open: !!o.open, who: new Map(), votes: new Map() }; lobbies.set(l.key, l); }
  const used = new Set([...l.who.values()].map(x => x.slot)); c.slot = 0; while (used.has(c.slot)) c.slot++; c.pose = null; c.voice = []; c.lobby = l; for (const x of l.who.values()) say(x, { t: 'in', id: c.id, slot: c.slot }); say(c, { t: 'hi', id: c.id, sid: l.sid, n: l.n, boss: l.boss === c.tag, hide: l.hide ? 1 : 0, peers: [...l.who.values()].map(x => [x.id, x.slot]) }); l.who.set(c.id, c);
}
function kick(l, x, ms) { say(x, { t: 'no', why: 'ban' }); if (ms) out(x.tag, ms); leave(x); x.ws.close(); }
wss.on('connection', (ws, q) => {
  const ip = String(q.headers['x-forwarded-for'] || q.socket.remoteAddress).split(',')[0].trim(), tag = createHash('sha256').update(salt).update(ip).digest('hex').slice(0, 12), c = { ws, tag, id: randomBytes(8).toString('hex'), name: 'LIPUN', lobby: null, slot: 0, pose: null, voice: [], bucket: 120, at: Date.now(), alive: true };
  if ((perIp.get(tag) || 0) >= 8) return ws.close(); perIp.set(tag, (perIp.get(tag) || 0) + 1); const late = setTimeout(() => c.lobby || ws.close(), 10000);
  ws.on('error', () => { }); ws.on('pong', () => c.alive = true); ws.on('close', () => { clearTimeout(late); leave(c); const n = perIp.get(tag) - 1; n > 0 ? perIp.set(tag, n) : perIp.delete(tag); c.gone = true; }); c.ping = () => { if (!c.alive) return ws.terminate(); c.alive = false; ws.ping(); }; all.add(c);
  ws.on('message', (b, bin) => {
    const now = Date.now(); c.bucket = Math.min(120, c.bucket + (now - c.at) * .07); c.at = now; if (--c.bucket < 0) return c.bucket < -400 && ws.terminate();
    if (bin) { if (!c.lobby || b.length < 2 || b.length > 1200) return; if (b[0] === 1 && (b.length === 62 || b.length === 60)) c.pose = b.subarray(1); else if (b[0] === 2 && c.voice.length < 10) c.voice.push(b.subarray(1)); return; }
    let o; try { o = JSON.parse(b); } catch { return; } if (!o || typeof o !== 'object') return; const l = c.lobby;
    if (o.t === 'join' && !l) return join(c, o); if (!l) return; const x = l.who.get(o.to);
    if (o.t === 'e' && o.d && typeof o.d === 'object') { if (o.d.e === 'me') c.name = o.d.name = l.open ? clean(o.d.name) : LAT(o.d.name) || 'LIPUN'; const m = { t: 'e', f: c.id, d: o.d }; if (o.to) x && say(x, m); else for (const y of others(c)) say(y, m); }
    if (o.t === 'kick' && x && x !== c && l.boss === c.tag && x.tag !== c.tag) { l.out.add(x.tag); kick(l, x, 0); }
    else if (o.t === 'kick' && x && x !== c && l.who.size >= 3) { const v = l.votes.get(x.id) || new Set(); v.add(c.id); l.votes.set(x.id, v); const need = Math.floor((l.who.size - 1) / 2) + 1; for (const y of l.who.values()) if (y !== x) say(y, { t: 'vote', id: x.id, n: v.size, need }); if (v.size >= need) kick(l, x, l.open ? 6e5 : 0); }
    if (o.t === 'report' && x && x !== c) { const r = reports.get(x.tag) || new Map(); r.set(c.tag, now); reports.set(x.tag, r); console.log(JSON.stringify({ report: x.name, player: x.tag, by: c.tag, lobby: l.key.slice(0, 11), total: r.size, at: new Date().toISOString() })); if (l.open && r.size >= 3) kick(l, x, 36e5); }
  });
});
const all = new Set();
// one parcel per player per tick: [slot, kind, length(2), data]... : the last pose of everybody else and what they said since
setInterval(() => { for (const l of lobbies.values()) { const parts = [...l.who.values()].map(c => { const a = []; const add = (k, d) => { const h = Buffer.alloc(4); h[0] = c.slot; h[1] = k; h.writeUInt16BE(d.length, 2); a.push(h, d); }; if (c.pose) add(1, c.pose); for (const v of c.voice) add(2, v); c.pose = null; c.voice = []; return [c, a]; }); for (const [c] of parts) { const m = parts.flatMap(([x, a]) => x === c ? [] : a); if (m.length && c.ws.readyState === 1 && c.ws.bufferedAmount < 60000) c.ws.send(Buffer.concat(m)); } } }, TICK);
setInterval(() => { const now = Date.now(); for (const c of all) c.gone ? all.delete(c) : c.ping(); for (const [k, t] of banned) if (t < now) banned.delete(k); for (const P of [posts, makes]) for (const [k, t] of P) if (now - t.at(-1) > 6e5) P.delete(k); for (const [k, r] of reports) { for (const [w, t] of r) if (now - t > 36e5) r.delete(w); if (!r.size) reports.delete(k); } }, 25000);
process.on('SIGTERM', () => { for (const c of all) c.ws.close(); http.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); });
http.listen(process.env.PORT || 10000, () => console.log(`Липуны, сервер ${REGION}, порт ${http.address().port}`));
