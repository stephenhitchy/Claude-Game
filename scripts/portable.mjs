import { itemAudio } from './foley.mjs';
/**
 * The whole game as one HTML file, to open on any machine with a real graphics
 * card: phone, borrowed laptop, anything. The server runs inside the page, so
 * it is you and seven regulars. Three.js comes from a public copy of the npm
 * package by default. --offline includes the installed copy in the file.
 *   npm run portable [-- --out=after-hours.html]
 *   npm run portable -- --start=ffa:deadletter    the same, with the room already set to a mode and a map
 *   npm run portable -- --playtest    the same, set up for the Dead Letter playtest (COMBAT_C1.md)
 *   npm run portable -- --start=ffa:lantern --playtest --offline   the same rules on Lantern Bend, with 3D included
 *   npm run portable -- --yard    a tour of what each map does, scene by scene, instead
 *   npm run portable -- --range   every weapon, somebody to try it on, slow motion and numbers
 *   npm run portable -- --flat    the game without its 3D view, so it needs neither Three.js nor the internet. For tests
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import * as esbuild from 'esbuild';
import { pack } from './portable/pack.ts';

const root = path.resolve(import.meta.dirname, '..');
const yard = process.argv.includes('--yard');
const flat = process.argv.includes('--flat');
const offline = process.argv.includes('--offline');
const range = process.argv.includes('--range');
const [mode, map] = process.argv.find((a) => a.startsWith('--start='))?.slice(8).split(':') ?? [];
const out = process.argv.find((a) => a.startsWith('--out='))?.slice(6) ?? (range ? 'after-hours-range.html' : yard ? 'after-hours-yard.html' : flat ? 'after-hours-flat.html' : 'after-hours.html');
const version = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8')).dependencies.three;
const cdn = `https://cdn.jsdelivr.net/npm/three@${version}`;

/** The two things the server wants that a browser has under another name. */
const BROWSER = {
  'node:crypto': `
    export const randomInt = (n) => { const b = new Uint32Array(1); const top = Math.floor(2 ** 32 / n) * n; do crypto.getRandomValues(b); while (b[0] >= top); return b[0] % n; };
    export const randomBytes = (n) => ({ toString: () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '') });`,
  ws: 'export const WebSocket = { OPEN: 1 };',
};
const options = {
  absWorkingDir: root, entryPoints: [`scripts/portable/${range ? 'range' : yard ? 'page' : 'game'}.ts`], bundle: true, write: false, format: 'esm', minify: true, jsx: 'automatic', target: ['es2022', 'safari16.4'],
  plugins: [
    {
      name: 'server-in-a-page',
      setup(b) {
        if (!offline) b.onResolve({ filter: /^three($|\/)/ }, (a) => ({ path: a.path, external: true }));
        b.onResolve({ filter: /^(node:crypto|ws)$/ }, (a) => ({ path: a.path, namespace: 'browser' }));
        b.onLoad({ filter: /.*/, namespace: 'browser' }, (a) => ({ contents: BROWSER[a.path], loader: 'js' }));
        // What happens on a machine without WebGL: the flat view takes over.
        if (flat) b.onLoad({ filter: /render3d\/(stage3|portrait)\.ts$/ }, () => ({ contents: "throw new Error('Built without the 3D view')", loader: 'js' }));
      },
    },
  ],
  define: { __ITEM_AUDIO__: itemAudio, 'process.env.NODE_ENV': '"production"', 'process.env.MODELS': '"/models"', 'process.env.PLAYTEST': JSON.stringify(process.argv.includes('--playtest') ? '1' : ''), 'process.env.START': JSON.stringify(mode ? JSON.stringify({ t: 'settings', mode, ...(map ? { map } : {}) }) : '') },
};
const { outputFiles } = await esbuild.build(options);
const code = outputFiles[0].text.replaceAll('</script', '<\\/script');

const read = (f) => readFile(path.join(root, f));
let look = await readFile(path.join(root, 'src/client/styles.css'), 'utf8');
for (const [url] of look.matchAll(/\/fonts\/[\w.-]+/g)) look = look.replace(url, `data:font/woff;base64,${(await read(`public${url}`)).toString('base64')}`);
// Everything there is, so that a new place cannot be left behind again.
const names = (await readdir(path.join(root, 'public/models'))).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4));
const models = await Promise.all(names.map(async (n) => {
  const packed = gzipSync(pack(await read(`public/models/${n}.glb`)), { level: 9 });
  return `<script type="text/plain" id="m-${n}">${packed.toString('base64')}</script>`;
}));
// The pictures of maps and items, for the same reason.
const shots = Object.fromEntries(await Promise.all((await readdir(path.join(root, 'public/previews'))).filter((f) => f.endsWith('.webp')).map(async (f) => [f.slice(0, -5), `data:image/webp;base64,${(await read(`public/previews/${f}`)).toString('base64')}`])));
const WAIT = '#wait{position:fixed;inset:0;z-index:99;display:grid;place-items:center;padding:24px;text-align:center;font:26px Anton,sans-serif;background:#191a44;color:#fff1c9}';
const RANGE = {
  title: 'After Hours: the range',
  css: `*{box-sizing:border-box}[hidden]{display:none!important}
html,body{margin:0;height:100%;overflow:hidden;background:#191a44;color:#fff1c9;font:14px/1.35 system-ui,sans-serif;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#view{position:fixed;inset:0;width:100%;height:100%}
${WAIT}
#walk,#turn{position:fixed;top:0;bottom:0;touch-action:none}#walk{left:0;width:42%}#turn{right:0;width:58%}
@media (pointer:fine){#walk,#turn,#pads{display:none}}
#top{position:fixed;left:0;right:0;top:0;padding:calc(6px + env(safe-area-inset-top)) calc(10px + env(safe-area-inset-right)) 0 calc(10px + env(safe-area-inset-left));pointer-events:none}
.row{display:flex;gap:6px;overflow-x:auto;touch-action:pan-x;pointer-events:auto;scrollbar-width:none;padding-bottom:4px}
.row button,#more{flex:none;min-height:38px;padding:0 12px;border:2px solid #131c38;border-radius:9px;background:#1c2350e6;color:#fff1c9;font:600 14px system-ui,sans-serif}
.row button.on{background:#fff1c9;color:#131c38}
#set{flex-wrap:wrap;margin-top:4px}#set button i{display:block;font:500 10px system-ui,sans-serif;opacity:.7}
#say{display:flex;gap:10px;align-items:center;margin-top:4px;text-shadow:0 1px 3px #131c38}#what{font:20px/1.1 Anton,sans-serif}#hint{opacity:.9;font-size:12px}#rate{font:11px/1.3 ui-monospace,monospace;opacity:.85;text-shadow:0 1px 2px #131c38}
#pads{position:fixed;right:calc(16px + env(safe-area-inset-right));bottom:calc(16px + env(safe-area-inset-bottom));display:grid;grid-template-columns:62px 62px 92px;gap:10px;align-items:end;touch-action:none}
#pads button{width:62px;height:62px;border:2px solid #131c38;border-radius:50%;background:#fff1c9d9;color:#131c38;font:15px Anton,sans-serif;padding:0;touch-action:none}
#pads #fire{width:92px;height:92px;background:#ff5fa8e6;font-size:20px}`,
  body: `<canvas id="view"></canvas><div id="wait">Opening the cupboard</div><div id="walk"></div><div id="turn"></div>
<div id="top"><div class="row" id="guns"></div><div id="say"><button id="more" style="pointer-events:auto">Settings</button><div><div id="what"></div><div id="hint"></div></div></div><div class="row" id="set" hidden></div><div id="rate"></div></div>
<div id="pads"><button id="dash">Dash</button><button id="jump">Jump</button><button id="fire">Fire</button><span></span><span></span><button id="aim">Aim</button></div>`,
};
const page = range
  ? RANGE
  : yard
  ? {
    title: 'After Hours: a tour',
    css: `*{box-sizing:border-box}[hidden]{display:none!important}
html,body{margin:0;height:100%;overflow:hidden;background:#191a44;color:#fff1c9;font:15px/1.35 system-ui,sans-serif;touch-action:none;-webkit-user-select:none;user-select:none}
#view{position:fixed;inset:0;width:100%;height:100%}
${WAIT}
#top{position:fixed;left:0;right:0;top:0;padding:calc(8px + env(safe-area-inset-top)) 10px 0;text-align:center;pointer-events:none}
#what{display:inline-block;font:20px/1.2 Anton,sans-serif;text-shadow:0 2px 0 #131c38,0 0 8px #131c38}
#rate{font-size:12px;opacity:.85}
#bar{position:fixed;left:0;right:0;bottom:0;display:flex;gap:6px;overflow-x:auto;touch-action:pan-x;padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:linear-gradient(#0000,#131c38cc)}
#bar button,#pads button{flex:none;min-height:40px;padding:0 14px;border:2px solid #131c38;border-radius:10px;background:#fff1c9;color:#131c38;font:16px Anton,sans-serif}
#bar #play,#bar #best{background:#ff5fa8}
#reel{position:fixed;inset:0;pointer-events:none}#reel>main{position:absolute;inset:0}
#stick{position:fixed;left:0;top:25%;width:50%;bottom:64px}
#pads{position:fixed;right:12px;bottom:76px;display:grid;grid-template-columns:78px 78px;gap:10px}
#pads button{height:78px;border-radius:50%;opacity:.88;padding:0}#jump{grid-column:2}`,
    body: `<canvas id="view"></canvas>
<div id="wait">Unpacking a street</div>
<div id="top"><div id="what"></div><div id="rate"></div></div>
<div id="touch" hidden><div id="stick"></div><div id="pads"><button id="dash">Dash</button><button id="jump">Jump</button><button id="swing">Swing</button></div></div>
<div id="reel"></div>
<div id="bar"><button id="best">Highlights</button><button id="play">Play it</button><button id="all">All of them</button></div>`,
  }
  : {
    title: 'After Hours',
    // Nobody can come in through a file, so nothing offers to let them.
    css: `${WAIT}
.title .join,.lobby .stub{display:none}
@media (max-width:559px){.lobby .door{margin-top:54px}}`,
    body: '<div id="root"></div><div id="wait">Unpacking a street</div>',
  };
const three = offline
  ? `<!-- Three.js\n${await readFile(path.join(root, 'node_modules/three/LICENSE'), 'utf8')}-->`
  : `<script type="importmap">{"imports":{"three":"${cdn}/build/three.module.js","three/addons/":"${cdn}/examples/jsm/"}}</script>`;
const startError = offline
  ? 'The game could not start. Open the complete HTML file in a current desktop browser.'
  : 'This needs the internet to start. Connect, then open it again.';
await writeFile(out, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${page.title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover${yard || range ? ',user-scalable=no' : ''}">
<style>
${look}
${page.css}
</style>
${three}
</head><body>
${page.body}
${models.join('\n')}
${yard || range ? '' : `<script>window.ahPictures=${JSON.stringify(shots)}</script>`}
<script type="module" onerror="document.getElementById('wait').textContent='${startError}'">${code}</script>
</body></html>
`);
console.log(out);
