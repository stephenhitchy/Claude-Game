import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const out='/tmp/hud'; writeFileSync('/tmp/gear','');
const srv = spawn('npx', ['tsx', '.cheat.ts'], { env: { ...process.env, PORT: '4198', CLIENT_DIR: '/home/claude/claude-game/dist/client', RELAX_LIMITS_FOR_TESTS: '1' }, stdio: 'inherit', detached: true });
await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const [w,h]=(process.argv[2]??'1366x768').split('x').map(Number);
const c = await b.newContext({ viewport: { width: w, height: h } });
await c.addInitScript(() => localStorage.setItem('ah:settings', JSON.stringify({ quality: 'low', shadows: 'off', bloom: false, camera: 'behind' })));
const p = await c.newPage(); const errs=[]; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const shot = (n) => p.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 85, timeout: 90000 });
const gear = (o) => writeFileSync('/tmp/gear', JSON.stringify(o));
try {
await p.goto('http://localhost:4198/'); await p.waitForTimeout(4000);
await p.getByPlaceholder('Your name').fill('Stephen'); await p.getByRole('button', { name: 'Start a room' }).click();
await p.locator('.lobby').waitFor({ timeout: 60000 }); await p.getByRole('button', { name: 'One more regular' }).click(); await p.getByRole('button', { name: 'One more regular' }).click(); await p.waitForTimeout(1500);
await p.getByRole('button', { name: 'Start round' }).click(); await p.locator('.kit').waitFor({ timeout: 60000 }); await p.waitForTimeout(3000);
await p.mouse.click(w/2, h/2); await p.waitForTimeout(500);
const tap = async (k) => { await p.keyboard.down(k); await p.waitForTimeout(700); await p.keyboard.up(k); };
gear({ god: true, hand: 'birder', n: 5, guard: 75, at: [2.5, 7.6], others: [11, 7] }); await p.waitForTimeout(1200); await shot('1-birder');
await p.mouse.down({ button: 'right' }); gear({ others: [9, 7] }); await p.waitForTimeout(1500); await shot('2-scope'); await p.mouse.up({ button: 'right' });
gear({ hand: 'pointer', n: 3, guard: 150, at: [2.5, 7.6], others: [8, 7] }); await p.waitForTimeout(900); await p.mouse.down(); await p.waitForTimeout(900); await shot('4-pointer'); await p.mouse.up();
gear({ item: 'news', at: [2.5, 7.6], others: [8, 7] }); await p.waitForTimeout(900); await tap('q'); await p.waitForTimeout(1500); gear({ others: [6, 7] }); await p.mouse.down(); await p.waitForTimeout(1200); await shot('5-news'); await p.mouse.up(); await tap('Space'); await p.waitForTimeout(500);
gear({ item: 'lastcall', hand: 'stapler', n: 32, at: [2.5, 7.6] }); await p.waitForTimeout(900); await tap('q'); await p.waitForTimeout(3500); await shot('6-bell'); for (let i = 0; i < 5; i++) { await p.waitForTimeout(1200); await shot('7-last' + i); }
} catch (e) { console.log('STEP', e.message.split('\n')[0]); await shot('x'); }
console.log(errs.length ? errs : 'no errors'); await b.close(); process.kill(-srv.pid);
