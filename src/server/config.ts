export interface ServerConfig {
  countdownMs: number;
  /** How long a disconnected host keeps the job before it passes on. */
  hostGraceMs: number;
  /** How long a disconnected player's spot, score and wins are held. */
  playerGraceMs: number;
  /** How long a room with nobody connected survives. */
  emptyRoomMs: number;
  /** Results return to the lobby by themselves after this long. */
  resultsMs: number;
  heartbeatMs: number;
  maxRooms: number;
  maxConnsPerIp: number;
  /** Messages per second allowed per connection, and the burst above it. */
  msgRate: number;
  msgBurst: number;
  /** New rooms, and wrong-code lookups, allowed per IP before refilling. */
  createBurst: number;
  lookupBurst: number;
  /** Read the client IP from X-Forwarded-For. Only correct behind a proxy. */
  trustProxy: boolean;
  /** Test hook: overrides the round length chosen in the lobby. */
  forceRoundSeconds: number | null;
  /** Test hook: how much health people have, so that a very short round still has knock-outs in it. */
  forceHealth: number | null;
}

export const DEFAULT_CONFIG: ServerConfig = {
  countdownMs: 3600,
  hostGraceMs: 12_000,
  playerGraceMs: 120_000,
  emptyRoomMs: 300_000,
  resultsMs: 90_000,
  heartbeatMs: 10_000,
  maxRooms: 200,
  maxConnsPerIp: 40,
  msgRate: 80,
  msgBurst: 160,
  createBurst: 12,
  lookupBurst: 25,
  trustProxy: false,
  forceRoundSeconds: null,
  forceHealth: null,
};

export function configFromEnv(env: NodeJS.ProcessEnv): ServerConfig {
  const number = (s: string | undefined) => (Number(s) > 0 && Number.isFinite(Number(s)) ? Number(s) : null);
  return {
    ...DEFAULT_CONFIG,
    // Render sets RENDER=true and always sits behind its own proxy.
    trustProxy: env.TRUST_PROXY === '1' || env.RENDER === 'true',
    forceRoundSeconds: number(env.FORCE_ROUND_SECONDS),
    forceHealth: number(env.FORCE_HEALTH),
    // The browser tests open dozens of rooms from one address.
    ...(env.RELAX_LIMITS_FOR_TESTS === '1' ? { createBurst: 1000, lookupBurst: 1000 } : {}),
  };
}
