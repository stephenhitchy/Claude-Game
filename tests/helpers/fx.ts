import type { Fx } from '../../src/client/render3d/fx.ts';

/** Every effect there is, and none of them do anything. Asking one of them for another one works as well. */
export function noEffects(): Fx {
  const nothing: Fx = new Proxy(function () {} as unknown as object, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : nothing), set: () => true, apply: () => nothing }) as Fx;
  return nothing;
}
