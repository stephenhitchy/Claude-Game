import { Color, type IUniform, MeshStandardMaterial, Vector2, type WebGLProgramParametersWithUniforms } from 'three';

/**
 * One material for the whole diorama. Colour, roughness, metal, glow and the
 * player-coloured parts are painted onto the vertices by the model scripts, so
 * a character is one draw call and the city is a handful.
 *
 * What it adds to MeshStandardMaterial:
 *  - `_surface`: roughness, metalness, glow, accent mask, per vertex
 *  - a soft moonlit rim that separates toys from the street behind them
 *  - a flash for taking a hit
 *  - dithered fading, so anything between you and the camera melts away
 */
export interface ToyOptions {
  accent?: string;
  /** Draws a see-through hole around the local player. For tall scenery, or for smoke, which has its own switch. */
  cutaway?: boolean | Cutaway;
  /** Something with nothing behind it, like a bush. When the camera ends up in one, it stops being there. */
  airy?: boolean;
  /** A long way off. Still water that far away shows you the lamp in the photographer's studio, so nothing in it is a mirror. */
  far?: boolean;
  /** Plugged in: goes out when the power does. */
  mains?: boolean;
  /** Per-instance colour and fade, for pooled props. */
  rim?: number;
}
export interface ToyUniforms {
  uAccent: IUniform<Color>;
  uFlash: IUniform<Color>;
  uFlashAmount: IUniform<number>;
  uFade: IUniform<number>;
  uGlow: IUniform<number>;
  uRim: IUniform<number>;
  uSoot: IUniform<number>;
  /** 0 to 1: how far it has stopped mattering. Takes the colour out, then some of the light. */
  uDrain: IUniform<number>;
}
export type ToyMaterial = MeshStandardMaterial & { toy: ToyUniforms };

export interface Cutaway {
  uHole: IUniform<Vector2>;
  uHoleRadius: IUniform<number>;
  /** View-space depth of the player; only things nearer than this open up. */
  uHoleDepth: IUniform<number>;
  /** How much is left in the middle of the hole. */
  uHoleKeep: IUniform<number>;
  /** The height of your feet. Nothing lower than this can be in the way, least of all what you are standing on. */
  uHoleFloor?: IUniform<number>;
}
/** One floor for all of them. */
export const footholds: IUniform<number> = { value: 0 };
/** Shared by every cutaway material: where the local player is on screen. */
export const cutaway: Cutaway = { uHole: { value: new Vector2(-9999, -9999) }, uHoleRadius: { value: 0 }, uHoleDepth: { value: 0 }, uHoleKeep: { value: 0.18 } };
/** The same place, for loose smoke and rubble. */
export const parting: Cutaway = { uHole: cutaway.uHole, uHoleRadius: { value: 0 }, uHoleDepth: cutaway.uHoleDepth, uHoleKeep: cutaway.uHoleKeep };
/** And again, for other owls. They thin out rather than vanish: who is on top of you matters too. */
export const crowd: Cutaway = { uHole: cutaway.uHole, uHoleRadius: { value: 0 }, uHoleDepth: cutaway.uHoleDepth, uHoleKeep: { value: 0.32 } };
export const RIM = new Color('#8fa4ff');
/** What there is of the electricity, for everything on the street that has a plug. 1 is all of it. */
export const mains: IUniform<number> = { value: 1 };
const BATTERY: IUniform<number> = { value: 1 };
/** How high the overhead camera draws a building with floors above floors: over this there is only a ghost of it. Far out of reach everywhere else. */
export const lid: IUniform<number> = { value: 1e9 };

export function toyMaterial(o: ToyOptions = {}): ToyMaterial {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }) as ToyMaterial;
  m.toy = {
    uAccent: { value: new Color(o.accent ?? '#ffffff') },
    uFlash: { value: new Color('#ffffff') },
    uFlashAmount: { value: 0 },
    uFade: { value: 1 },
    uGlow: { value: 1 },
    uRim: { value: o.rim ?? 0.5 },
    uSoot: { value: 0 },
    uDrain: { value: 0 },
  };
  const cut = !!o.cutaway;
  m.customProgramCacheKey = () => `toy${cut ? '-cut' : ''}${o.airy ? '-airy' : ''}${o.far ? '-far' : ''}`;
  m.onBeforeCompile = (s: WebGLProgramParametersWithUniforms) => {
    Object.assign(s.uniforms, m.toy, { uRimColor: { value: RIM }, uHoleFloor: footholds, uMains: o.mains ? mains : BATTERY, uLid: lid }, o.cutaway ? (o.cutaway === true ? cutaway : o.cutaway) : {});
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 _surface;\nvarying vec4 vSurface;\nvarying float vWorldY;\nvarying float vHigh;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvSurface = _surface;`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\nvWorldY = normalize((vec4(transformedNormal, 0.0) * viewMatrix).xyz).y;
vec4 high = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
high = instanceMatrix * high;
#endif
vHigh = (modelMatrix * high).y;`);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec4 vSurface;
varying float vWorldY;
varying float vHigh;
uniform vec3 uAccent, uFlash, uRimColor;
uniform float uFlashAmount, uFade, uGlow, uRim, uSoot, uDrain, uMains;
${cut ? 'uniform vec2 uHole; uniform float uHoleRadius, uHoleDepth, uHoleKeep, uHoleFloor, uLid;' : ''}
float bayer(vec2 p) {
  ivec2 q = ivec2(p) & 3;
  int i = q.x + q.y * 4;
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[i]) + 0.5) / 16.0;
}`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
{
  float keep = uFade;
  ${cut ? 'if (uHoleRadius > 0.0 && -vViewPosition.z > uHoleDepth && vHigh > uHoleFloor) keep *= mix(uHoleKeep, 1.0, smoothstep(uHoleRadius * 0.55, uHoleRadius, distance(gl_FragCoord.xy, uHole)));\n  if (vHigh > uLid) keep *= 0.07;' : ''}
  ${o.airy ? 'keep *= smoothstep(0.55, 1.5, vViewPosition.z);' : ''}
  if (keep < 0.995 && bayer(gl_FragCoord.xy) > keep) discard;
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
diffuseColor.a = 1.0;
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uAccent, vSurface.a);
// Eyes are the shiniest thing on a bird, and the last thing to get dirty.
float soot = uSoot * smoothstep(0.1, 0.3, vSurface.r);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018, 0.015, 0.024), soot);
diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)) * vec3(0.5, 0.48, 0.72), uDrain);`,
      )
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(${o.far ? 'max(vSurface.r, 0.6)' : 'vSurface.r'}, 0.95, soot);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurface.g * (1.0 - soot);')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * vSurface.b * uGlow * uMains * 1.75 * (1.0 - uDrain);
{
  float facing = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
  float lit = 0.35 + 0.65 * saturate(vWorldY);
  totalEmissiveRadiance += uRimColor * pow(facing, 2.6) * lit * uRim * (1.0 - vSurface.b) * (0.25 + diffuseColor.rgb);
}`,
      )
      .replace('#include <opaque_fragment>', `outgoingLight = mix(outgoingLight, uFlash, uFlashAmount);\n#include <opaque_fragment>`);
  };
  return m;
}
