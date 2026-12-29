// Meeting point for one region. It keeps nothing on disk: lobbies live in memory, voices and moves are only passed on.
// Open lobbies hold strangers, so names are filtered, players can vote someone out, and repeated reports shut a player out for an hour.
import { createServer } from 'http';
import { randomBytes, createHash } from 'crypto';
import { WebSocketServer } from 'ws';
const REGION = process.env.REGION || 'test', MAX = 6, TICK = 1000 / 15, salt = randomBytes(16);
const lobbies = new Map(), perIp = new Map(), banned = new Map(), reports = new Map();
const BAD = /(ху[йеияю]|пизд|[её]б[аеуло]|бля[тд]|мудак|пид[оа]р|нахуй|fuck|shit|nigg|fag|cunt|bitch|porn|порн|hitler|гитлер|h[uy][yij]|pizd|[ey]b[ae]t|blya[dt]|mudak|pid[oa]r|suka|dick|nazi)/i;
const LAT = s => String(s || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12), clean = s => { const n = LAT(s); return !n || BAD.test(n.replace(/[_-]/g, '')) ? 'LIPUN' : n; }; // names: Latin letters only
const http = createServer((q, r) => { r.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'no-store' }); let n = 0; for (const l of lobbies.values()) n += l.who.size; r.end(JSON.stringify({ region: REGION, players: n })); });
const wss = new WebSocketServer({ server: http, maxPayload: 4096, perMessageDeflate: false });
const say = (c, o) => { if (c.ws.readyState === 1) c.ws.send(JSON.stringify(o)); }, others = c => c.lobby ? [...c.lobby.who.values()].filter(x => x !== c) : [];
const out = (tag, ms) => banned.set(tag, Date.now() + ms), isOut = tag => (banned.get(tag) || 0) > Date.now();
function leave(c) { const l = c.lobby; if (!l) return; c.lobby = null; l.who.delete(c.id); l.votes.delete(c.id); for (const v of l.votes.values()) v.delete(c.id); for (const x of l.who.values()) say(x, { t: 'out', id: c.id }); if (!l.who.size) lobbies.delete(l.key); }
function join(c, o) {
  let l; if (o.open) { if (isOut(c.tag)) return say(c, { t: 'no', why: 'ban' }); l = [...lobbies.values()].filter(x => x.open && x.who.size < MAX).sort((a, b) => b.who.size - a.who.size)[0]; } else { if (!/^[0-9a-f]{32}$/.test(o.key)) return c.ws.close(); l = lobbies.get(o.key); if (l && l.who.size >= MAX) return say(c, { t: 'no', why: 'full' }); }
  if (!l) { if (lobbies.size >= 60) return say(c, { t: 'no', why: 'full' }); l = { key: o.open ? 'open-' + randomBytes(6).toString('hex') : o.key, open: !!o.open, who: new Map(), votes: new Map() }; lobbies.set(l.key, l); }
  const used = new Set([...l.who.values()].map(x => x.slot)); c.slot = 0; while (used.has(c.slot)) c.slot++; c.pose = null; c.voice = []; c.lobby = l; for (const x of l.who.values()) say(x, { t: 'in', id: c.id, slot: c.slot }); say(c, { t: 'hi', id: c.id, peers: [...l.who.values()].map(x => [x.id, x.slot]) }); l.who.set(c.id, c);
}
function kick(l, x, ms) { say(x, { t: 'no', why: 'ban' }); if (ms) out(x.tag, ms); leave(x); x.ws.close(); }
wss.on('connection', (ws, q) => {
  const ip = String(q.headers['x-forwarded-for'] || q.socket.remoteAddress).split(',')[0].trim(), tag = createHash('sha256').update(salt).update(ip).digest('hex').slice(0, 12), c = { ws, tag, id: randomBytes(8).toString('hex'), name: 'LIPUN', lobby: null, slot: 0, pose: null, voice: [], bucket: 120, at: Date.now(), alive: true };
  if ((perIp.get(tag) || 0) >= 8) return ws.close(); perIp.set(tag, (perIp.get(tag) || 0) + 1); const late = setTimeout(() => c.lobby || ws.close(), 10000);
  ws.on('error', () => { }); ws.on('pong', () => c.alive = true); ws.on('close', () => { clearTimeout(late); leave(c); const n = perIp.get(tag) - 1; n > 0 ? perIp.set(tag, n) : perIp.delete(tag); c.gone = true; }); c.ping = () => { if (!c.alive) return ws.terminate(); c.alive = false; ws.ping(); }; all.add(c);
  ws.on('message', (b, bin) => {
    const now = Date.now(); c.bucket = Math.min(120, c.bucket + (now - c.at) * .07); c.at = now; if (--c.bucket < 0) return c.bucket < -400 && ws.terminate();
    if (bin) { if (!c.lobby || b.length < 2 || b.length > 1200) return; if (b[0] === 1 && b.length === 60) c.pose = b.subarray(1); else if (b[0] === 2 && c.voice.length < 10) c.voice.push(b.subarray(1)); return; }
    let o; try { o = JSON.parse(b); } catch { return; } if (!o || typeof o !== 'object') return; const l = c.lobby;
    if (o.t === 'join' && !l) return join(c, o); if (!l) return; const x = l.who.get(o.to);
    if (o.t === 'e' && o.d && typeof o.d === 'object') { if (o.d.e === 'me') c.name = o.d.name = l.open ? clean(o.d.name) : LAT(o.d.name) || 'LIPUN'; const m = { t: 'e', f: c.id, d: o.d }; if (o.to) x && say(x, m); else for (const y of others(c)) say(y, m); }
    if (o.t === 'kick' && x && x !== c && l.who.size >= 3) { const v = l.votes.get(x.id) || new Set(); v.add(c.id); l.votes.set(x.id, v); const need = Math.floor((l.who.size - 1) / 2) + 1; for (const y of l.who.values()) if (y !== x) say(y, { t: 'vote', id: x.id, n: v.size, need }); if (v.size >= need) kick(l, x, l.open ? 6e5 : 0); }
    if (o.t === 'report' && x && x !== c) { const r = reports.get(x.tag) || new Map(); r.set(c.tag, now); reports.set(x.tag, r); console.log(JSON.stringify({ report: x.name, player: x.tag, by: c.tag, lobby: l.key.slice(0, 11), total: r.size, at: new Date().toISOString() })); if (l.open && r.size >= 3) kick(l, x, 36e5); }
  });
});
const all = new Set();
// one parcel per player per tick: [slot, kind, length(2), data]... : the last pose of everybody else and what they said since
setInterval(() => { for (const l of lobbies.values()) { const parts = [...l.who.values()].map(c => { const a = []; const add = (k, d) => { const h = Buffer.alloc(4); h[0] = c.slot; h[1] = k; h.writeUInt16BE(d.length, 2); a.push(h, d); }; if (c.pose) add(1, c.pose); for (const v of c.voice) add(2, v); c.pose = null; c.voice = []; return [c, a]; }); for (const [c] of parts) { const m = parts.flatMap(([x, a]) => x === c ? [] : a); if (m.length && c.ws.readyState === 1 && c.ws.bufferedAmount < 60000) c.ws.send(Buffer.concat(m)); } } }, TICK);
setInterval(() => { const now = Date.now(); for (const c of all) c.gone ? all.delete(c) : c.ping(); for (const [k, t] of banned) if (t < now) banned.delete(k); for (const [k, r] of reports) { for (const [w, t] of r) if (now - t > 36e5) r.delete(w); if (!r.size) reports.delete(k); } }, 25000);
process.on('SIGTERM', () => { for (const c of all) c.ws.close(); http.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); });
http.listen(process.env.PORT || 10000, () => console.log(`Липуны, сервер ${REGION}, порт ${http.address().port}`));
