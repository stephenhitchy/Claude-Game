import { BackSide, type BufferGeometry, Color, Mesh, MeshBasicMaterial } from 'three';
import { RARITY, type Rarity } from '../../shared/sim/chaos/weapons.ts';
import { lean } from './lean.ts';

/**
 * What makes something on the ground look like it is for you: it is off the ground, it is bigger than it will be in your
 * hand, and it has a bright edge in the colour of how good it is. The light it stands in is in `extras.ts`.
 */
export const LURE = { size: 1.38, up: 0.62, tilt: 0.62 } as const;
/** How thick the edge is, in tiles, and never thinner on the screen than you can see. */
const EDGE = 0.032;

const edges = new Map<Rarity, MeshBasicMaterial>();
function edge(tier: Rarity): MeshBasicMaterial {
  let m = edges.get(tier);
  if (m) return m;
  m = new MeshBasicMaterial({ color: new Color(RARITY[tier].color).multiplyScalar(tier === 'common' ? 1.15 : 1.5), side: BackSide, fog: false });
  m.onBeforeCompile = (s) => {
    // Pushed out along the normal, and by more from farther off, so a frying pan across the street still has an edge.
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
float away = isOrthographic ? 1.0 : clamp(-(modelViewMatrix * vec4(position, 1.0)).z / 7.0, 0.8, 3.0);
transformed += normalize(normal) * ${EDGE} * away;`);
  };
  m.customProgramCacheKey = () => 'lure';
  edges.set(tier, m);
  return m;
}
/** The bright edge, to hang on whatever it is the edge of. */
export function glint(g: BufferGeometry, tier: Rarity): Mesh {
  const m = new Mesh(lean(g, EDGE, true), edge(tier));
  m.castShadow = m.receiveShadow = false;
  m.visible = false;
  return m;
}
