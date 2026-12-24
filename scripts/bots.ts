/**
 * Fill a room with bots, for trying things out alone.
 *   npm run bots -- K7QX2M 3
 *   npm run bots -- K7QX2M 7 https://your-app.onrender.com
 */
import { BotClient } from './botClient.ts';

const [code, count = '3', url = 'http://localhost:3000'] = process.argv.slice(2);
if (!code) {
  console.error('Usage: npm run bots -- ROOMCODE [how many] [url]');
  process.exit(1);
}
const NAMES = ['Dizzy', 'Mabel', 'Turbo', 'Pickles', 'Gus', 'Waffles', 'Biscuit'];
const bots = NAMES.slice(0, Math.min(7, Number(count))).map((n) => new BotClient(url, n));
await Promise.all(bots.map((b) => b.join(code)));
console.log(`${bots.length} bots joined ${code}. Press Ctrl+C to send them home.`);
process.on('SIGINT', () => {
  bots.forEach((b) => b.leave());
  setTimeout(() => process.exit(0), 200);
});
