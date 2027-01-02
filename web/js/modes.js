// The ways to play a round, the surprises in the middle of it, the levels, and the things you turn into when you hide.
import * as T from 'three';
import { V, push } from './solids.js';
import { ghostOf } from './blocks.js';
// name, seconds, what to do
export const MODES = [
  ['Охота', 210, '5 светлячков + 2 задания — и беги к выходу'], ['Догонялки', 120, 'Монстр коснулся — ты тоже монстр!'], ['Прятки', 145, 'Стань предметом и не попадись'],
  ['Снежная битва', 120, 'Две команды, кто первый попадёт 15 раз'], ['Гонка на башню', 150, 'Кто первый залезет на самый верх'],
  ['Два монстра', 210, 'Двое охотятся сразу! Светлячки, задания, выход']
], HUNTG = 0, INFECT = 1, HIDE = 2, SNOW = 3, RACE = 4, DUO = 5, /* a hunt with two monsters: it is chosen like a mode and played as HUNTG */ base = g => g === DUO ? HUNTG : g, GOAL = 15, HEAD = 25;
export const EVENTS = [null, ['Свет погас!', 14], ['Пол превратился в лёд!', 16], ['Луна! Прыгай выше', 16], ['Снежки у всех! Бери прямо с пола', 20], ['Турбо! Все бегут быстрее', 14], ['Рентген! Всех видно сквозь стены', 12], ['Густой туман!', 16]], DARK = 1, ICY = 2, MOON = 3, BALLS = 4, TURBO = 5, XRAY = 6, FOG = 7;
/* ---- levels: 70 of them, every third one brings a free chest ---- */
export const TOP = 70, CHEST = 300, need = l => 40 + l * 6, levelOf = xp => { const top = TOP; let l = 1, x = Math.max(0, xp || 0); while (l < top && x >= need(l)) x -= need(l++); return { l, x: l >= top ? 0 : x, n: need(l), top: l >= top }; }, xpAt = l => { let x = 0; for (let i = 1; i < l; i++) x += need(i); return x; };
// the monster you may be in a round grows with your level
export const MONLV = { mut: 1, rob: 20, mim: 45, toad: 65 }, open = (k, l) => l >= (MONLV[k] || 99);
// looks that are not for sale: [level, slot, number, name]
export const RARE = [[2, 'color', 10, 'цвет «Золото»'], [3, 'hat', 13, 'оленьи рога'], [5, 'pattern', 5, 'узор «Тигр»'], [7, 'back', 7, 'крылья демона'], [10, 'color', 11, 'цвет «Космос»'], [12, 'hat', 14, 'ледяная корона'], [15, 'face', 8, 'лазерные очки'], [20, 'pattern', 6, 'узор «Радуга»']];
export const rareAt = (k, i) => RARE.find(r => r[1] === k && r[2] === i)?.[0] || 0;
/* ---- three tasks for the day, the same for everybody ---- */
export const DAY = { play: ['Доиграй раунды до конца', 3, 60], any: ['Сыграй в разные режимы', 2, 50], snow: ['Попади снежком в битве', 8, 50], race: ['Залезь на башню в гонке', 1, 50], hide: ['Продержись в прятках', 1, 60], fire: ['Принеси светлячков', 12, 50], hit: ['Попади по монстру', 6, 60], prey: ['Поймай липунов монстром', 3, 60], cookie: ['Съешь печенек', 5, 20], game: ['Поиграй в игры в коридоре', 3, 40] };
// how much the games in the lobby pay in one day
export const GAMES = 400;
export const today = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export const dealDay = d => { let s = 7; for (const c of d) s = (s * 31 + c.charCodeAt(0)) % 2147483647; const K = Object.keys(DAY), L = []; for (let i = 0; i < 9; i++) s = s * 16807 % 2147483647; while (L.length < 3) { s = s * 16807 % 2147483647; L.push(...K.splice(s % K.length, 1)); } return { d, L: L.map(k => ({ k, n: 0 })), m: [], g: 0, b: 0, gift: 0 }; };
/* ---- hide and seek: what a lipun can turn into, and the same things standing around for real ---- */
export const PROPS = [[45, 3, 'Бочка'], [46, 0, 'Ящик'], [41, 1, 'Камень'], [47, 0, 'Куст'], [21, 13, 'Стул'], [61, 3, 'Подарок'], [28, 0, 'Стол'], [62, 0, 'Снеговик']];
export class Props {
  constructor(scene, mats) { this.scene = scene; this.mats = mats; this.G = []; this.L = []; }
  make(i) { const [id, c] = PROPS[i], g = (this.G[i] = this.G[i] || ghostOf([id, 0, 0, 0, 0, 0, c], 0, this.mats)).clone(); this.scene.add(g); return g; }
  deal(n, A) { this.off(); let s = Math.abs(n * 69621 + 11) % 2147483647 || 1; const r = k => (s = s * 16807 % 2147483647) % k, F = [...A.spots, ...A.by, ...A.start.slice(2), ...A.far]; for (let j = 0; j < 24 && F.length; j++) { const b = F[j % F.length], p = V(b.x + (r(300) - 150) / 100, .5, b.z + (r(300) - 150) / 100); push(p, .45, V()); if (p.y > .9) continue; const m = this.make(r(PROPS.length)); m.position.set(p.x, 0, p.z); m.rotation.y = r(628) / 100; this.L.push(m); } }
  near(p, d) { let b = -1; this.L.forEach((m, i) => { if (!m.visible) return; const l = Math.max(Math.hypot(p.x - m.position.x, p.z - m.position.z) - .4, Math.abs(p.y - .5) - .6); if (l < d) { d = l; b = i; } }); return b; }
  pop(i) { const m = this.L[i]; if (!m || !m.visible) return null; m.visible = false; return m.position.clone().setY(.5); }
  off() { for (const m of this.L) this.scene.remove(m); this.L = []; }
  // one hiding friend; a thing does not look around: it turns only while it moves
  show(f, y) { if (f.pm && f.pi !== f.prop) this.hide(f); if (!f.pm) { f.pm = this.make(f.prop); f.pi = f.prop; f.py = f.id.charCodeAt(0) % 6; } if (f.v.length() > .8) f.py = Math.atan2(-f.v.x, -f.v.z); f.pm.position.set(f.h.x, y, f.h.z); f.pm.rotation.y = f.py; }
  hide(f) { if (f.pm) { this.scene.remove(f.pm); f.pm = null; } }
}

/* ---- limited things: bought only for buttons and only while their time is on ---- */
export const DROPS = [
  { n: 'НОВЫЙ ГОД 2027', c: '#ff5a4a', on: d => d.getMonth() === 0 && d.getFullYear() === 2027, till: 'до 31 января', L: [['hat', 15], ['neck', 7], ['back', 8]], look: { color: 9, pattern: 0, face: 0, hatC: 0, neckC: 0, backC: 0 } },
  { n: 'СЕРДЦА', c: '#ff7aa0', on: d => d.getMonth() === 1, till: 'до конца февраля', L: [['hat', 16], ['face', 9]], look: { color: 6, pattern: 0, neck: 2 } },
  { n: 'ЗОЛОТАЯ ФАБРИКА', c: '#ffce5a', on: d => d.getMonth() > 1 || d.getFullYear() !== 2027 && !d.getMonth(), till: 'с марта до Нового года', L: [['hat', 17], ['back', 9]], look: { color: 10, pattern: 0, neck: 3 } }
], dropNow = (d = new Date()) => DROPS.find(x => x.on(d)) || DROPS[2], dropOf = (k, i) => DROPS.find(x => x.L.some(([a, b]) => a === k && b === i));
