/**
 * The test yard as one HTML file, to open on a real machine with a real
 * graphics card. Three.js comes from a public copy of the npm package; all the
 * rest is inside.
 *   npm run portable [-- --out=after-hours-yard.html]
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import * as esbuild from 'esbuild';

const root = path.resolve(import.meta.dirname, '..');
const out = process.argv.find((a) => a.startsWith('--out='))?.slice(6) ?? 'after-hours-yard.html';
const version = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8')).dependencies.three;
const cdn = `https://cdn.jsdelivr.net/npm/three@${version}`;
const { outputFiles } = await esbuild.build({
  absWorkingDir: root, entryPoints: ['scripts/portable/page.ts'], bundle: true, write: false, format: 'esm', minify: true, jsx: 'automatic', target: ['es2022', 'safari16.4'],
  plugins: [{ name: 'three-from-outside', setup: (b) => void b.onResolve({ filter: /^three($|\/)/ }, (a) => ({ path: a.path, external: true })) }],
  define: { 'process.env.NODE_ENV': '"production"', 'process.env.MODELS': '"/models"', MODELS_INLINE: 'true' },
});
const code = outputFiles[0].text.replaceAll('</script', '<\\/script');
// The game's own look, for the parts of its own screens that are in here. Its fonts are packed separately.
const look = (await readFile(path.join(root, 'src/client/styles.css'), 'utf8')).replace(/@font-face[^}]*\}/g, '');
const font = (await readFile(path.join(root, 'public/fonts/anton.woff'))).toString('base64');
const models = await Promise.all(['city', 'props', 'bouncer', 'greg', 'kevin', 'mochi', 'pablo', 'tony', 'twoguys', 'vex', 'win98'].map(async (n) => {
  const packed = gzipSync(await readFile(path.join(root, `public/models/${n}.glb`)), { level: 9 });
  return `<script type="text/plain" id="m-${n}">${packed.toString('base64')}</script>`;
}));
await writeFile(out, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>After Hours: the test yard</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<style>
@font-face{font-family:Anton;src:url(data:font/woff;base64,${font})}
${look}
*{box-sizing:border-box}[hidden]{display:none!important}
html,body{margin:0;height:100%;overflow:hidden;background:#191a44;color:#fff1c9;font:15px/1.35 system-ui,sans-serif;touch-action:none;-webkit-user-select:none;user-select:none}
#view{position:fixed;inset:0;width:100%;height:100%}
#wait{position:fixed;inset:0;display:grid;place-items:center;padding:24px;text-align:center;font:26px Anton,sans-serif}
#top{position:fixed;left:0;right:0;top:0;padding:calc(8px + env(safe-area-inset-top)) 10px 0;text-align:center;pointer-events:none}
#what{display:inline-block;font:20px/1.2 Anton,sans-serif;text-shadow:0 2px 0 #131c38,0 0 8px #131c38}
#rate{font-size:12px;opacity:.85}
#bar{position:fixed;left:0;right:0;bottom:0;display:flex;gap:6px;overflow-x:auto;touch-action:pan-x;padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:linear-gradient(#0000,#131c38cc)}
#bar button,#pads button{flex:none;min-height:40px;padding:0 14px;border:2px solid #131c38;border-radius:10px;background:#fff1c9;color:#131c38;font:16px Anton,sans-serif}
#bar #play,#bar #best{background:#ff5fa8}
#reel{position:fixed;inset:0;pointer-events:none}#reel>main{position:absolute;inset:0}
#stick{position:fixed;left:0;top:25%;width:50%;bottom:64px}
#pads{position:fixed;right:12px;bottom:76px;display:grid;grid-template-columns:78px 78px;gap:10px}
#pads button{height:78px;border-radius:50%;opacity:.88;padding:0}#jump{grid-column:2}
</style>
<script type="importmap">{"imports":{"three":"${cdn}/build/three.module.min.js","three/addons/":"${cdn}/examples/jsm/"}}</script>
</head><body>
<canvas id="view"></canvas>
<div id="wait">Unpacking a street</div>
<div id="top"><div id="what"></div><div id="rate"></div></div>
<div id="touch" hidden><div id="stick"></div><div id="pads"><button id="dash">Dash</button><button id="jump">Jump</button><button id="swing">Swing</button></div></div>
<div id="reel"></div>
<div id="bar"><button id="best">Highlights</button><button id="play">Play it</button><button id="all">All of them</button></div>
${models.join('\n')}
<script type="module">${code}</script>
</body></html>
`);
console.log(out);
