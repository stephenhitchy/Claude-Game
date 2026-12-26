import { unpack } from './pack.ts';

/** The models are further down the same file, packed. This hands them over as if they had been fetched. */
const real = window.fetch.bind(window);
window.fetch = async (what, init) => {
  const url = what instanceof Request ? what.url : String(what);
  const name = /models\/(\w+)\.glb/.exec(url)?.[1];
  const packed = name && document.getElementById(`m-${name}`);
  if (!packed) return real(what, init);
  const raw = atob(packed.textContent.trim());
  const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
  const loose = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return new Response(unpack(new Uint8Array(loose)), { headers: { 'content-type': 'model/gltf-binary' } });
};
