import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './app.ts';
import { configFromEnv } from './config.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const server = await startServer({
  port: Number(process.env.PORT) || 3000,
  clientDir: process.env.CLIENT_DIR ?? path.join(here, '../client'),
  config: configFromEnv(process.env),
});
console.log(`After Hours is open on port ${server.port}`);

let closing = false;
for (const sig of ['SIGTERM', 'SIGINT'] as const) {
  process.on(sig, () => {
    if (closing) return;
    closing = true;
    console.log(`${sig}: telling players and shutting down`);
    void server.close().then(() => process.exit(0));
  });
}
