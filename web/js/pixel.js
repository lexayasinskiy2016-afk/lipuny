// The pixel look: every lit surface is cut into square pixels that are glued to it, and nothing shines.
// It lives in the shaders only: no mesh, no animation and no drawn texture is changed, so switching it off gives the old picture back.
// How big a pixel is comes from the material: userData.px = pixels per metre, 0 = leave this one alone (eyes, mouths, glass).
import * as T from 'three';
import { Limb } from './solids.js';
let on = false; const ALL = new Set(), W = 12, SKIN = 46, N = 64;
// soft edges and the fading far away both come from the mipmaps of this one small picture of noise
const noise = (() => { let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { const b = (r() + r()) / 2 - .5; for (let k = 0; k < 3; k++) d[i * 4 + k] = 127.5 + 255 * (b * .82 + (r() - .5) * .18); d[i * 4 + 3] = 255; } const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
const VH = `#define PIX
attribute vec3 rp; attribute vec3 rn; attribute float px0; varying vec4 vPxP; varying vec3 vPxN;
`, VB = `#include <begin_vertex>
bool pxr = dot(rn, rn) > .01; vPxP = vec4(pxr ? rp : position, px0); vPxN = pxr ? rn : normal;
#ifdef PXS
  vPxP.xyz *= vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
  #ifdef USE_INSTANCING
    vPxP.xyz *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  #endif
#endif
`, FH = `#define PIX
uniform sampler2D pxT; varying vec4 vPxP; varying vec3 vPxN;
`, FM = `
vec2 pxO = vec2(0.); vec3 pxN = vec3(.5); float pxK = 1.;
if (vPxP.w < .5) {
  vec3 q = vPxP.xyz * PXD, qx = dFdx(q), qy = dFdy(q), a = abs(vPxN); vec2 c, cx, cy;
  #ifdef USE_ALPHATEST
    c = vMapUv * vec2(24., 10.); cx = dFdx(c); cy = dFdy(c);
  #else
  if (a.y >= max(a.x, a.z)) { c = q.xz; cx = qx.xz; cy = qy.xz; } else if (a.x > a.z) { c = q.zy + 23.; cx = qx.zy; cy = qy.zy; } else { c = q.xy + 41.; cx = qx.xy; cy = qy.xy; }
  #endif
  vec2 w = clamp(abs(cx) + abs(cy), 1e-4, 1.), f = fract(c), s = floor(c) + clamp(f / w, 0., .5) + clamp((f - 1.) / w + .5, 0., .5), d = s - c; float D = cx.x * cy.y - cx.y * cy.x;
  if (abs(D) > 1e-9) pxO = clamp(vec2(d.x * cy.y - d.y * cy.x, cx.x * d.y - cx.y * d.x) / D, -160., 160.);
  float r = max(dot(cx, cx), dot(cy, cy)) + 1e-9; pxN = textureLod(pxT, s / ${N}., max(0., .5 * log2(r))).rgb;
  #ifndef USE_ALPHATEST
    pxK = max(1., .32 * inversesqrt(r));
  #endif
}
#ifdef USE_MAP
  vec2 pxu = dFdx(vMapUv), pxv = dFdy(vMapUv); diffuseColor *= textureLod(map, vMapUv + pxu * pxO.x + pxv * pxO.y, log2(sqrt(max(dot(pxu, pxu), dot(pxv, pxv))) * pxK * float(textureSize(map, 0).x) + 1e-6));
#endif
`, FC = `
#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
  diffuseColor *= clamp(vColor + dFdx(vColor) * pxO.x + dFdy(vColor) * pxO.y, 0., 4.);
#endif
diffuseColor.rgb *= 1. + (pxN - .5) * PXA;
`, FL = `#include <lights_physical_fragment>
#undef RE_IndirectSpecular
#undef RE_Direct
#define RE_Direct(li, po, no, vi, cn, ma, re) re.directDiffuse += saturate(dot(no, li.direction)) * li.color * BRDF_Lambert(ma.diffuseContribution)
`;
const size = m => m.userData.px ?? (m.transparent ? 0 : m.isMeshStandardMaterial ? SKIN : m.isMeshLambertMaterial ? W : 0), P = T.Material.prototype, key0 = P.customProgramCacheKey;
export function pix(m, s) {
  ALL.add(m); s.uniforms.pxT = { value: noise }; const d = on && size(m); if (!d) return;
  s.vertexShader = (m.isMeshStandardMaterial ? '' : '#define PXS\n') + VH + s.vertexShader.replace('#include <begin_vertex>', VB);
  s.fragmentShader = `#define PXD ${d.toFixed(1)}\n#define PXA ${(m.userData.pxa ?? .95).toFixed(2)}\n` + FH + s.fragmentShader.replace('#include <map_fragment>', FM).replace('#include <color_fragment>', FC).replace('#include <normal_fragment_maps>', '').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = 0.;').replace('#include <lights_physical_fragment>', FL);
}
export const pixKey = m => on && size(m) ? 'px' + size(m) + '/' + m.userData.pxa : '';
P.onBeforeCompile = function (s) { pix(this, s); }; P.customProgramCacheKey = function () { return pixKey(this) + key0.call(this); };
export const setPix = v => { v = !!v; if (v === on) return; on = Limb.glue = v; for (const m of ALL) m.needsUpdate = true; };
// this geometry stays clear, like teeth in a pixel face
export const clean = g => { if (!g.attributes.px0) g.setAttribute('px0', new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1)); return g; };
