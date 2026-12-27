import { AmbientLight, Box3, DirectionalLight, Group, Mesh, NeutralToneMapping, OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { loadLibrary } from '../../src/client/render3d/library.ts';
import { Night } from '../../src/client/render3d/light.ts';
import { toyMaterial } from '../../src/client/render3d/toy.ts';
import { RARITY, weapon, WEAPON_IDS, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';

/** Every item by itself, on nothing at all, for the screen where they are switched on and off (`npm run previews -- items`). */
const TILT: Partial<Record<WeaponId, readonly [turn: number, tilt: number]>> = {
  pan: [0.5, 0.95], bat: [0.3, 0.85], duck: [-2.3, 0], button: [0.6, 0], plunger: [0.3, 0], soda: [0.4, 0.35], mic: [0.4, 0.7], disco: [0.4, 0], balloons: [0.3, 0], eyes: [0, 0], drink: [0.5, 0.2], umbrella: [0.25, -0.35], trolley: [-0.75, 0], chair: [-0.7, 0.05], label: [0.25, 0.18], goose: [-0.45, 0],
  maul: [0.9, 0.35], lance: [1.1, 0.3], comet: [0.5, 0.35], sniper: [1.1, 0.3], gunship: [0.4, 0.1], zerohour: [0.4, 0.1], bow: [1.1, 0.15], veil: [0.5, 0.35], magnum: [1.1, 0.3], graviton: [0.95, 0.3], aurum: [1.1, 0.3], aegis: [0.4, 0.15], piston: [0.9, 0.3], hive: [0.4, 0.15],
};
/** The one it is easier to recognise it by. */
const POSED: Partial<Record<WeaponId, string>> = { umbrella: 'umbrella_open' };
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
    const geo = lib.props.get(POSED[id] ?? id);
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
/** Any model, from any side: name, turn, tilt forward. For looking at something while it is being made. */
async function look(size: number, shots: ReadonlyArray<readonly [string, number, number]>): Promise<string[]> {
  const lib = await loadLibrary();
  const gl = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.setSize(size, size);
  gl.toneMapping = NeutralToneMapping;
  gl.setClearColor('#2b2553', 1);
  const scene = new Scene();
  new Night(scene, gl, 'off').follow(0, 0, 4);
  const key = new DirectionalLight('#ffe6c4', 2.6);
  key.position.set(3, 4, 6);
  scene.add(key, new AmbientLight('#cfcaff', 0.9));
  const toy = toyMaterial();
  return shots.map(([name, turn, tilt]) => {
    const stand = new Group();
    const mesh = new Mesh(lib.props.get(name)!, toy);
    mesh.rotation.y = turn;
    stand.rotation.x = tilt;
    stand.add(mesh);
    scene.add(stand);
    stand.updateMatrixWorld(true);
    const box = new Box3().setFromObject(stand, true);
    const [mid, wide] = [box.getCenter(new Vector3()), box.getSize(new Vector3())];
    const half = (Math.max(wide.x, wide.y) / 2) * 1.08;
    const camera = new OrthographicCamera(mid.x - half, mid.x + half, mid.y + half, mid.y - half, 0.1, 40);
    camera.position.set(0, 0, 14);
    gl.render(scene, camera);
    scene.remove(stand);
    return gl.domElement.toDataURL('image/jpeg', 0.9);
  });
}
Object.assign(window, { items, look });
