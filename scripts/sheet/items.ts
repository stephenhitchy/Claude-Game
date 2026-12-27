import { AmbientLight, Box3, DirectionalLight, Group, Mesh, NeutralToneMapping, OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { loadLibrary } from '../../src/client/render3d/library.ts';
import { Night } from '../../src/client/render3d/light.ts';
import { toyMaterial } from '../../src/client/render3d/toy.ts';
import { RARITY, weapon, WEAPON_IDS, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';

/** Every item by itself, on nothing at all, for the screen where they are switched on and off (`npm run previews -- items`). */
const TILT: Partial<Record<WeaponId, readonly [turn: number, tilt: number]>> = {
  pan: [0.5, 0.95], bat: [0.3, 0.85], duck: [-2.3, 0], button: [0.6, 0], plunger: [0.3, 0], soda: [0.4, 0.35], mic: [0.4, 0.7], disco: [0.4, 0], balloons: [0.3, 0], eyes: [0, 0], drink: [0.5, 0.2],
};
async function items(size: number): Promise<Record<string, string>> {
  const lib = await loadLibrary();
  const gl = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.setSize(size, size);
  gl.toneMapping = NeutralToneMapping;
  gl.setClearColor(0, 0);
  const scene = new Scene();
  const night = new Night(scene, gl, 'off');
  night.follow(0, 0, 4);
  const [key, rim] = [new DirectionalLight('#ffe6c4', 2.6), new DirectionalLight('#ffffff', 2.4)];
  key.position.set(3, 4, 6);
  rim.position.set(-4, 3, -4);
  scene.add(key, rim, new AmbientLight('#cfcaff', 0.9));
  const toy = toyMaterial();
  const out: Record<string, string> = {};
  for (const id of WEAPON_IDS) {
    const geo = lib.props.get(id);
    if (!geo) continue;
    rim.color.set(RARITY[weapon(id).rarity].color);
    const stand = new Group();
    const mesh = new Mesh(geo, toy);
    const [turn, tilt] = TILT[id] ?? [0.4, 0];
    mesh.rotation.y = turn;
    stand.rotation.set(0.32, 0, tilt);
    stand.add(mesh);
    scene.add(stand);
    stand.updateMatrixWorld(true);
    const box = new Box3().setFromObject(stand, true);
    const [mid, wide] = [box.getCenter(new Vector3()), box.getSize(new Vector3())];
    const half = (Math.max(wide.x, wide.y) / 2) * 1.08;
    const camera = new OrthographicCamera(mid.x - half, mid.x + half, mid.y + half, mid.y - half, 0.1, 40);
    camera.position.set(0, 0, 14);
    gl.render(scene, camera);
    out[id] = gl.domElement.toDataURL('image/png');
    scene.remove(stand);
  }
  return out;
}
Object.assign(window, { items });
