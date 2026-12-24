/**
 * Measures the production server under full rooms of bots.
 *   npm run build && npm run load -- 5        five rooms of eight
 * The server runs in its own process so only its own CPU time is counted.
 */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { BotClient } from './botClient.ts';

const rooms = Number(process.argv[2] ?? 1);
const seconds = Number(process.argv[3] ?? 15);
const port = 5900 + Math.floor(Math.random() * 90);
const url = `http://127.0.0.1:${port}`;
const root = path.resolve(import.meta.dirname, '..');
const server = spawn(process.execPath, ['dist/server/index.js'], {
  cwd: root,
  env: { ...process.env, PORT: String(port), FORCE_ROUND_SECONDS: String(seconds + 5) },
  stdio: 'inherit',
});
process.on('exit', () => server.kill());
await new Promise((r) => setTimeout(r, 900));

/** Linux only: user + system CPU milliseconds used by the server so far. */
const cpuMs = () => {
  const f = readFileSync(`/proc/${server.pid}/stat`, 'utf8').split(') ')[1]!.split(' ');
  return (Number(f[11]) + Number(f[12])) * 10;
};
const rssMb = () => Number(/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${server.pid}/status`, 'utf8'))![1]) / 1024;

const all: BotClient[] = [];
for (let r = 0; r < rooms; r++) {
  const host = new BotClient(url, 'Host');
  const { code } = await host.create();
  const guests = Array.from({ length: 7 }, (_, i) => new BotClient(url, `Bot ${i + 1}`));
  await Promise.all(guests.map((g) => g.join(code)));
  await new Promise((x) => setTimeout(x, 60));
  host.send({ t: 'start' });
  all.push(host, ...guests);
}
while (!all.every((b) => b.room?.phase === 'playing')) await new Promise((r) => setTimeout(r, 50));
await new Promise((r) => setTimeout(r, 1000));

const c0 = cpuMs();
const t0 = performance.now();
for (const b of all) {
  b.bytesIn = b.messagesIn = 0;
  b.gaps.length = 0;
}
await new Promise((r) => setTimeout(r, seconds * 1000));
const wall = performance.now() - t0;
const cpu = cpuMs() - c0;
const gaps = all.flatMap((b) => b.gaps).sort((a, b) => a - b);
const q = (p: number) => gaps[Math.min(gaps.length - 1, Math.floor(gaps.length * p))]!.toFixed(0);
const perPlayer = all.reduce((n, b) => n + b.bytesIn, 0) / all.length / (wall / 1000);
console.log(
  [
    `${rooms} room(s), ${all.length} players, ${(wall / 1000).toFixed(1)}s of play`,
    `server CPU      ${((cpu / wall) * 100).toFixed(1)}% of one core`,
    `server memory   ${rssMb().toFixed(0)} MB`,
    `down per player ${(perPlayer / 1024).toFixed(1)} KB/s (${((perPlayer * 60) / 1024).toFixed(0)} KB per minute)`,
    `snapshot gap    median ${q(0.5)} ms, 99th percentile ${q(0.99)} ms (target 67)`,
  ].join('\n'),
);
all.forEach((b) => b.leave());
setTimeout(() => process.exit(0), 200);
