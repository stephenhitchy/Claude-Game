import type { Geo, V3 } from './sculpt.ts';

/**
 * Writes binary glTF, the same format Blender exports, so a hand-made model
 * can replace a sculpted one by overwriting its file. ASSET_PIPELINE.md lists
 * the names the game looks for.
 */
export interface Bone {
  name: string;
  parent: string | null;
  /** Where the joint sits in the rest pose, in model space. */
  at: V3;
  /** Hints for physical ragdolls: mass in arbitrary units, swing limit in degrees. */
  mass?: number;
  swing?: number;
}
export interface Part {
  name: string;
  geo: Geo;
  extras?: Record<string, unknown>;
}

/** Vertices in the order the triangles use them: kinder to the graphics card, and to the zip. */
function inOrder(g: Geo): Geo {
  const n = g.position.length / 3;
  const to = new Int32Array(n).fill(-1);
  const from: number[] = [];
  const index = Array.from(g.index, (i) => {
    if (to[i] === -1) {
      to[i] = from.length;
      from.push(i);
    }
    return to[i]!;
  });
  const pick = (a: ArrayLike<number>, w: number) => from.flatMap((i) => Array.from({ length: w }, (_, k) => a[i * w + k]!));
  return { ...g, position: pick(g.position, 3), normal: pick(g.normal, 3), color: pick(g.color, 3), surface: pick(g.surface, 4), joints: from.map((i) => g.joints[i]!), index };
}

export function writeGlb(o: { parts: Part[]; bones?: Bone[]; extras?: Record<string, unknown> }): Buffer {
  const chunks: Buffer[] = [];
  let size = 0;
  const views: object[] = [];
  const accessors: object[] = [];
  const add = (data: ArrayBufferView, type: string, comp: number, count: number, extra: object = {}, target?: number, stride?: number): number => {
    const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    const pad = (4 - (size % 4)) % 4;
    chunks.push(Buffer.alloc(pad), b);
    views.push({ buffer: 0, byteOffset: size + pad, byteLength: b.length, ...(target ? { target } : {}), ...(stride ? { byteStride: stride } : {}) });
    size += pad + b.length;
    accessors.push({ bufferView: views.length - 1, componentType: comp, count, type, ...extra });
    return accessors.length - 1;
  };
  const nodes: Array<Record<string, unknown>> = [];
  const roots: number[] = [];
  const bones = o.bones ?? [];
  const boneAt = new Map(bones.map((b, i) => [b.name, i]));
  bones.forEach((b) => {
    const p = b.parent ? bones[boneAt.get(b.parent)!]! : null;
    if (b.parent && !p) throw new Error(`${b.name}: no bone called ${b.parent}`);
    const t = p ? b.at.map((v, i) => +(v - p.at[i]!).toFixed(5)) : b.at;
    nodes.push({ name: b.name, translation: t, ...(b.mass ? { extras: { mass: b.mass, swing: b.swing ?? 45 } } : {}) });
  });
  bones.forEach((b, i) => {
    if (!b.parent) return void roots.push(i);
    const p = nodes[boneAt.get(b.parent)!]!;
    ((p.children ??= []) as number[]).push(i);
  });
  let skins: object[] | undefined;
  if (bones.length) {
    const ibm = new Float32Array(bones.length * 16);
    bones.forEach((b, i) => ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.at[0], -b.at[1], -b.at[2], 1], i * 16));
    skins = [{ joints: bones.map((_b, i) => i), inverseBindMatrices: add(ibm, 'MAT4', 5126, bones.length), skeleton: 0 }];
  }
  const meshes = o.parts.map(({ name, geo: raw }) => {
    const geo = inOrder(raw);
    const n = geo.position.length / 3;
    // Snapped to a grid finer than anyone can see, which halves the download once compressed.
    const pos = new Float32Array(geo.position).map((v) => Math.round(v * 2048) / 2048);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    pos.forEach((v, i) => ((lo[i % 3] = Math.min(lo[i % 3]!, v)), (hi[i % 3] = Math.max(hi[i % 3]!, v))));
    const nor = new Int8Array(n * 4);
    const col = new Uint16Array(n * 4);
    const sur = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) {
        nor[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, geo.normal[i * 3 + k]!)) * 127);
        col[i * 4 + k] = Math.round(Math.max(0, Math.min(1, geo.color[i * 3 + k]!)) * 1023) * 64;
      }
      col[i * 4 + 3] = 65535;
      for (let k = 0; k < 4; k++) sur[i * 4 + k] = Math.round(Math.max(0, Math.min(1, geo.surface[i * 4 + k]!)) * 255);
    }
    const attributes: Record<string, number> = {
      POSITION: add(pos, 'VEC3', 5126, n, { min: lo, max: hi }, 34962),
      NORMAL: add(nor, 'VEC3', 5120, n, { normalized: true }, 34962, 4),
      COLOR_0: add(col, 'VEC4', 5123, n, { normalized: true }, 34962),
      _SURFACE: add(sur, 'VEC4', 5121, n, { normalized: true }, 34962),
    };
    if (bones.length) {
      const j = new Uint8Array(n * 4), w = new Uint8Array(n * 4);
      geo.joints.forEach((list, i) => {
        const use = list.filter((x) => x[1] > 0.004).toSorted((a, b) => b[1] - a[1]).slice(0, 4);
        const sum = use.reduce((s, x) => s + x[1], 0) || 1;
        let left = 255;
        use.forEach(([bone, weight], k) => {
          const id = boneAt.get(bone);
          if (id === undefined) throw new Error(`${name}: no bone called "${bone}"`);
          const q = k === use.length - 1 ? left : Math.round((weight / sum) * 255);
          left -= q;
          j[i * 4 + k] = id;
          w[i * 4 + k] = q;
        });
      });
      attributes.JOINTS_0 = add(j, 'VEC4', 5121, n, {}, 34962);
      attributes.WEIGHTS_0 = add(w, 'VEC4', 5121, n, { normalized: true }, 34962);
    }
    const big = n > 65535;
    const indices = add(big ? new Uint32Array(geo.index) : new Uint16Array(geo.index), 'SCALAR', big ? 5125 : 5123, geo.index.length, {}, 34963);
    return { name, primitives: [{ attributes, indices, material: 0 }] };
  });
  o.parts.forEach((p, i) => {
    nodes.push({ name: p.name, mesh: i, ...(skins ? { skin: 0 } : {}), ...(p.extras ? { extras: p.extras } : {}) });
    roots.push(nodes.length - 1);
  });
  const json = {
    asset: { version: '2.0', generator: 'After Hours sculpting kit', extras: o.extras ?? {} },
    extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'],
    scene: 0, scenes: [{ nodes: roots }], nodes, meshes, ...(skins ? { skins } : {}),
    materials: [{ name: 'toy', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.7 } }],
    accessors, bufferViews: views, buffers: [{ byteLength: size }],
  };
  let head = Buffer.from(JSON.stringify(json));
  head = Buffer.concat([head, Buffer.alloc((4 - (head.length % 4)) % 4, 0x20)]);
  let body = Buffer.concat(chunks);
  body = Buffer.concat([body, Buffer.alloc((4 - (body.length % 4)) % 4)]);
  const u32 = (...v: number[]) => Buffer.from(new Uint32Array(v).buffer);
  return Buffer.concat([u32(0x46546c67, 2, 28 + head.length + body.length), u32(head.length, 0x4e4f534a), head, u32(body.length, 0x004e4942), body]);
}
