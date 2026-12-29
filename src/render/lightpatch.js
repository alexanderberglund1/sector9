// Global tweaks to three's light shading, applied before any material compiles.
import * as THREE from 'three';

// Soft near-field falloff. Real lamps are not point sources: a reflector a hand-width from a desk
// lights it like a small disc, not an infinitely bright point. 1/(d^decay + r0) keeps the inverse
// square law beyond ~1 m and caps irradiance up close, so surfaces in your face stay readable.
// The volumetric pass in pipeline.js uses the same 1/(d^2 + r0) form, so beams and surfaces agree.
export const NEAR_SOFT = 0.5;
const chunk = THREE.ShaderChunk.lights_pars_begin;
const from = 'float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );';
if (chunk.includes(from)) {
  THREE.ShaderChunk.lights_pars_begin = chunk.replace(from,
    `float distanceFalloff = decayExponent > 0.0 ? 1.0 / ( pow( lightDistance, decayExponent ) + ${NEAR_SOFT.toFixed(3)} ) : 1.0;`);
} else {
  console.warn('lightpatch: three lights_pars_begin changed; near-field falloff not applied');
}

// A moon that is out of sight (indoors on a map with an open roof) stays in the light list at zero
// intensity, because dropping it would recompile every material on the stairs. Skip its shadow lookup and BRDF.
{
  const SC = THREE.ShaderChunk, info = /(light\.direction = directionalLight\.direction;\s*)light\.visible = true;/;
  const at = SC.lights_fragment_begin.indexOf('getDirectionalLightInfo( directionalLight, directLight );');
  if (info.test(SC.lights_pars_begin) && at > 0) {
    SC.lights_pars_begin = SC.lights_pars_begin.replace(info, '$1light.visible = directionalLight.color != vec3( 0.0 );');
    SC.lights_fragment_begin = SC.lights_fragment_begin.slice(0, at) + SC.lights_fragment_begin.slice(at).replace('RE_Direct( directLight,', 'if ( directLight.visible ) RE_Direct( directLight,');
  } else console.warn('lightpatch: three directional light chunk changed; an unlit moon is not skipped');
}

// Flashlight beam cookie: a soft hot core, a faint reflector ring and a wide dim spill, with
// slight lens irregularity. Projected through the spot's shadow frustum, so r = 1 is the cone edge.
export function flashlightCookie(size = 256) {
  const data = new Uint8Array(size * size * 4);
  const rnd = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / size * 2 - 1, v = (y + 0.5) / size * 2 - 1;
    const r = Math.hypot(u, v), a = Math.atan2(v, u);
    const core = Math.exp(-((r / 0.26) ** 2)) * 0.62;
    const mid = Math.exp(-((r / 0.5) ** 2)) * 0.26;
    const ring = Math.exp(-(((r - 0.34) / 0.035) ** 2)) * 0.05;
    const spill = 0.16 * (1 - smoothstep(0.3, 1.0, r));
    const lens = 1 + 0.035 * Math.sin(a * 7 + r * 9) + 0.03 * (rnd(Math.floor(x / 6), Math.floor(y / 6)) - 0.5);
    const I = Math.min(1, (core + mid + ring + spill) * lens) * (r < 1 ? 1 : 0);
    const i = (y * size + x) * 4, c = Math.round(Math.pow(I, 1 / 2.2) * 255);
    // slightly warmer at the edge of the spill, like a real LED reflector
    data[i] = c; data[i + 1] = Math.round(c * (0.985 - 0.02 * smoothstep(0.4, 1, r))); data[i + 2] = Math.round(c * (0.97 - 0.06 * smoothstep(0.4, 1, r))); data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
  return t;
}
function smoothstep(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

/**
 * Layer for shadow-only proxies (zombies cast shadows from a low-poly copy that shares the
 * skeleton). Every shadow-casting light must call shadowSeesProxies on its shadow camera.
 */
export const SHADOW_PROXY_LAYER = 3;
export function shadowSeesProxies(light) { light.shadow.camera.layers.enable(0); light.shadow.camera.layers.enable(SHADOW_PROXY_LAYER); }
