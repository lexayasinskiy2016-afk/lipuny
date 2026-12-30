// Running on the hands. A hand stands on the ground while the body goes past it, then it flies forward to its next place; the faster, the closer both hands land to each other (a gallop).
import * as T from 'three';
const PI = Math.PI, ss = T.MathUtils.smoothstep, out = { f: 0, y: 0, a: 0 };
export const pace = v => .9 + v * .34;
// ph: the phase of the run, i: 0 left, 1 right, v: speed. f: how far in front, y: how high, a: how the wrist hangs
export function gait(ph, i, v) {
  const u = (ph + (i ? .5 - .24 * ss(v, 4.5, 8) : 0)) % 1, L = Math.min(1.2, v * .5 / pace(v)); if (u < .5) { out.f = L / 2 - L * u * 2; out.y = out.a = 0; } else { const e = (u - .5) * 2, s = Math.sin(e * PI); out.f = -L / 2 + L * ss(e, 0, 1); out.y = s * (.12 + .025 * v); out.a = -s * (e < .5 ? 1.1 : .5); } return out;
}
