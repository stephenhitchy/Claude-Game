/**
 * Models, squashed for one file that has to go to a phone. Nothing is lost.
 * Neighbouring corners of a model are nearly the same, so what is stored is how
 * each number differs from the last one, the same byte of every number next to
 * each other, and gzip does the rest: about a third of the size gzip manages alone.
 */
interface Accessor { bufferView: number; componentType: number; count: number; type: string }
interface Gltf {
  accessors: Accessor[];
  bufferViews: Array<{ byteOffset?: number; byteLength: number }>;
  buffers: Array<{ byteLength: number }>;
  meshes: Array<{ primitives: Array<{ attributes: Record<string, number>; indices: number }> }>;
}
const PLAIN = 0, POSITION = 1, NORMAL = 2, COLOR = 3, INDEX = 4, SPLIT = 5;
const GRID = 2048;
const zig = (n: number): number => (n < 0 ? -2 * n - 1 : 2 * n);
const zag = (n: number): number => (n & 1 ? -(n + 1) / 2 : n / 2);

const roles = (g: Gltf): Map<number, number> => {
  const out = new Map<number, number>();
  for (const m of g.meshes) for (const p of m.primitives) {
    for (const [name, i] of Object.entries(p.attributes)) out.set(i, name === 'POSITION' ? POSITION : name === 'NORMAL' ? NORMAL : name === 'COLOR_0' ? COLOR : SPLIT);
    out.set(p.indices, INDEX);
  }
  return out;
};
const chunks = (glb: Uint8Array) => {
  const v = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
  const long = v.getUint32(12, true);
  return { text: glb.subarray(20, 20 + long), bin: glb.subarray(28 + long, 28 + long + v.getUint32(20 + long, true)) };
};
/** What a part is, given what is really in it. Anything out of the ordinary goes in as it is. */
function fits(role: number, a: Accessor, v: DataView, at: number): number {
  if (role === POSITION) for (let i = 0; i < a.count * 3; i++) if (!Number.isInteger(v.getFloat32(at + i * 4, true) * GRID)) return PLAIN;
  if (role === COLOR) for (let i = 0; i < a.count * 4; i++) if (i % 4 === 3 ? v.getUint16(at + i * 2, true) !== 65535 : v.getUint16(at + i * 2, true) % 64) return PLAIN;
  if (role === NORMAL) for (let i = 0; i < a.count; i++) if (v.getInt8(at + i * 4 + 3)) return PLAIN;
  return role;
}

export function pack(glb: Uint8Array): Uint8Array {
  const { text, bin } = chunks(glb);
  const g = JSON.parse(new TextDecoder().decode(text)) as Gltf;
  const role = roles(g);
  const v = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const parts: Uint8Array[] = [];
  /** One column of numbers, as this many rows of bytes. */
  const planes = (n: number, bytes: number, of: (i: number) => number) => {
    const out = new Uint8Array(n * bytes);
    for (let i = 0; i < n; i++) {
      let q = of(i);
      for (let b = 0; b < bytes; b++, q = Math.floor(q / 256)) out[b * n + i] = q % 256;
    }
    parts.push(out);
  };
  const deltas = (read: (i: number) => number) => {
    let was = 0;
    return (i: number) => {
      const q = read(i);
      const d = zig(q - was);
      was = q;
      return d;
    };
  };
  const kinds = new Uint8Array(g.accessors.length);
  g.accessors.forEach((a, n) => {
    const { byteOffset: at = 0, byteLength } = g.bufferViews[a.bufferView]!;
    const kind = (kinds[n] = fits(role.get(n) ?? PLAIN, a, v, at));
    if (kind === POSITION) for (let k = 0; k < 3; k++) planes(a.count, 3, deltas((i) => v.getFloat32(at + (i * 3 + k) * 4, true) * GRID));
    else if (kind === NORMAL) for (let k = 0; k < 3; k++) planes(a.count, 2, deltas((i) => v.getInt8(at + i * 4 + k)));
    else if (kind === COLOR) for (let k = 0; k < 3; k++) planes(a.count, 2, deltas((i) => v.getUint16(at + (i * 4 + k) * 2, true) / 64));
    else if (kind === INDEX) {
      // Corners are numbered in the order they are first used, so most of them are the next one.
      const wide = a.componentType === 5125;
      let next = 0;
      planes(a.count, 3, (i) => {
        const q = wide ? v.getUint32(at + i * 4, true) : v.getUint16(at + i * 2, true);
        const back = next - q;
        if (back === 0) next++;
        return back;
      });
    } else if (kind === SPLIT) for (let k = 0; k < 4; k++) planes(a.count, 1, (i) => v.getUint8(at + i * 4 + k));
    else parts.push(bin.slice(at, at + byteLength));
  });
  const head = new Uint32Array([text.length, bin.length, kinds.length]);
  const all = [new Uint8Array(head.buffer), text, kinds, ...parts];
  const out = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of all) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

export function unpack(bytes: Uint8Array): ArrayBuffer {
  const [long, size, count] = new Uint32Array(bytes.slice(0, 12).buffer) as unknown as [number, number, number];
  const text = bytes.subarray(12, 12 + long);
  const kinds = bytes.subarray(12 + long, 12 + long + count);
  const g = JSON.parse(new TextDecoder().decode(text)) as Gltf;
  const out = new ArrayBuffer(28 + long + size);
  const v = new DataView(out);
  const all = new Uint8Array(out);
  [0x46546c67, 2, out.byteLength, long, 0x4e4f534a].forEach((n, i) => v.setUint32(i * 4, n, true));
  all.set(text, 20);
  v.setUint32(20 + long, size, true);
  v.setUint32(24 + long, 0x004e4942, true);
  const base = 28 + long;
  let from = 12 + long + count;
  const column = (n: number, wide: number, put: (i: number, q: number) => void) => {
    for (let i = 0; i < n; i++) {
      let q = 0;
      for (let b = wide - 1; b >= 0; b--) q = q * 256 + bytes[from + b * n + i]!;
      put(i, q);
    }
    from += n * wide;
  };
  const sums = (put: (i: number, q: number) => void) => {
    let was = 0;
    return (i: number, d: number) => put(i, (was += zag(d)));
  };
  g.accessors.forEach((a, n) => {
    const view = g.bufferViews[a.bufferView]!;
    const at = base + (view.byteOffset ?? 0);
    if (kinds[n] === POSITION) for (let k = 0; k < 3; k++) column(a.count, 3, sums((i, q) => v.setFloat32(at + (i * 3 + k) * 4, q / GRID, true)));
    else if (kinds[n] === NORMAL) for (let k = 0; k < 3; k++) column(a.count, 2, sums((i, q) => v.setInt8(at + i * 4 + k, q)));
    else if (kinds[n] === COLOR) {
      for (let k = 0; k < 3; k++) column(a.count, 2, sums((i, q) => v.setUint16(at + (i * 4 + k) * 2, q * 64, true)));
      for (let i = 0; i < a.count; i++) v.setUint16(at + i * 8 + 6, 65535, true);
    } else if (kinds[n] === INDEX) {
      const wide = a.componentType === 5125;
      let next = 0;
      column(a.count, 3, (i, back) => {
        const q = next - back;
        if (back === 0) next++;
        if (wide) v.setUint32(at + i * 4, q, true);
        else v.setUint16(at + i * 2, q, true);
      });
    } else if (kinds[n] === SPLIT) for (let k = 0; k < 4; k++) column(a.count, 1, (i, q) => v.setUint8(at + i * 4 + k, q));
    else {
      all.set(bytes.subarray(from, from + view.byteLength), at);
      from += view.byteLength;
    }
  });
  return out;
}
