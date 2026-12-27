import {
  BackSide, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PCFShadowMap, PlaneGeometry, PMREMGenerator, Scene, SphereGeometry, type Texture,
  Vector3, type WebGLRenderer,
} from 'three';

/** Where the moon is, relative to whatever it is lighting. */
export const MOON = new Vector3(-7, 15, 5.5);
export type ShadowQuality = 'off' | 'low' | 'high';

/**
 * A made-up night sky for reflections: violet above, dark below, one cool
 * softbox for the moon and two warm ones for the street. It is what puts a
 * window in every eye and a curl of light on every token.
 */
export function nightSky(renderer: WebGLRenderer): Texture {
  const s = new Scene();
  const dome = new Mesh(new SphereGeometry(20, 24, 16), new MeshBasicMaterial({ side: BackSide, vertexColors: true }));
  const pos = dome.geometry.attributes.position!;
  const col = new Float32Array(pos.count * 3);
  const [up, mid, low] = [new Color('#4a4f9c'), new Color('#7a5aa8'), new Color('#1c1838')];
  const c = new Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 20;
    c.copy(y > 0 ? mid : low).lerp(y > 0 ? up : mid, y > 0 ? Math.sqrt(y) : Math.max(0, 1 + y * 3));
    c.toArray(col, i * 3);
  }
  dome.geometry.setAttribute('color', new (pos.constructor as never as new (a: Float32Array, n: number) => typeof pos)(col, 3));
  s.add(dome);
  const box = (color: string, power: number, w: number, h: number, at: Vector3) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) }));
    m.position.copy(at);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  box('#cfdcff', 9, 7, 7, new Vector3(-7, 13, 6));
  box('#ffc98a', 5, 8, 3, new Vector3(12, 3, 7));
  box('#ff8fc0', 3, 5, 3, new Vector3(4, 3, -13));
  box('#8fe6ff', 2.4, 4, 3, new Vector3(-13, 3, -4));
  const gen = new PMREMGenerator(renderer);
  const tex = gen.fromScene(s, 0.02).texture;
  gen.dispose();
  s.traverse((o) => o instanceof Mesh && (o.geometry.dispose(), (o.material as MeshBasicMaterial).dispose()));
  return tex;
}

/** Moon, sky glow, and nothing else that casts a shadow. */
export class Night {
  readonly moon = new DirectionalLight('#c3cfff', 2.5);
  readonly fill = new HemisphereLight('#8d8ce8', '#4a2f5e', 1.2);
  private readonly right = new Vector3();
  private readonly up = new Vector3();
  private readonly at = new Vector3();

  constructor(private readonly scene: Scene, renderer: WebGLRenderer, quality: ShadowQuality) {
    scene.environment = nightSky(renderer);
    scene.environmentIntensity = 0.5;
    scene.add(this.moon, this.moon.target, this.fill);
    renderer.shadowMap.type = PCFShadowMap;
    this.setShadows(renderer, quality);
  }
  private readonly is = { moon: 2.5, fill: 1.2 };
  /** Somebody is standing in front of it. 1 is nobody. */
  dim = 1;
  /** How much more there is in the shadows than there would be at night. */
  private lift = 1;
  /** The colours they are, whatever anybody has done to them since. `plain` is work light: for a greybox, where the shapes are what there is to look at. */
  reset(plain = false): void {
    this.dim = 1;
    this.lift = plain ? 2.1 : 1;
    this.moon.color.set(plain ? '#f4efe4' : '#c3cfff');
    this.fill.color.set(plain ? '#b4c0cc' : '#8d8ce8');
    this.fill.groundColor.set(plain ? '#5a5f66' : '#4a2f5e');
    this.scene.environmentIntensity = plain ? 0.16 : 0.5;
  }
  /** The moon picks up the slack when the street lamps go. `out` is how many are broken. */
  dusk(out: number, dt: number): void {
    const k = Math.min(1, dt * 1.5);
    this.is.moon += (2.5 + Math.min(5, out) * 0.2 - this.is.moon) * k;
    this.is.fill += (1.2 + Math.min(5, out) * 0.17 - this.is.fill) * k;
    this.moon.intensity = this.is.moon * this.dim;
    this.fill.intensity = this.is.fill * this.dim * this.lift;
  }
  setShadows(renderer: WebGLRenderer, quality: ShadowQuality): void {
    renderer.shadowMap.enabled = quality !== 'off';
    this.moon.castShadow = quality !== 'off';
    const size = quality === 'high' ? 2048 : 1024;
    const { shadow } = this.moon;
    if (shadow.mapSize.x !== size) {
      shadow.mapSize.set(size, size);
      shadow.map?.dispose();
      shadow.map = null;
    }
    shadow.bias = -0.0006;
    shadow.normalBias = 0.025;
    shadow.radius = quality === 'high' ? 3 : 2;
  }
  /** Keep the shadow map on the visible street, stepping by whole texels so edges do not crawl. */
  follow(x: number, z: number, reach: number): void {
    const { shadow } = this.moon;
    const cam = shadow.camera;
    if (cam.right !== reach) {
      cam.left = cam.bottom = -reach;
      cam.right = cam.top = reach;
      cam.near = 1;
      cam.far = 45;
      cam.updateProjectionMatrix();
    }
    const texel = (reach * 2) / shadow.mapSize.x;
    const dir = this.at.copy(MOON).normalize();
    this.right.set(0, 1, 0).cross(dir).normalize();
    this.up.copy(dir).cross(this.right);
    const a = Math.round((x * this.right.x + z * this.right.z) / texel) * texel;
    const b = Math.round((x * this.up.x + z * this.up.z) / texel) * texel;
    const t = this.moon.target.position.copy(this.right).multiplyScalar(a).addScaledVector(this.up, b);
    this.moon.position.copy(t).addScaledVector(dir, 22);
    this.moon.target.updateMatrixWorld();
  }
}
