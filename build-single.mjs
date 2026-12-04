// 產生單一 HTML 檔（帶到沒有網路伺服器的電腦，直接雙擊打開也能玩「對電腦」立體版、看講解動畫）
// 用法：node build-single.mjs <node_modules 路徑> <輸出檔>
//   node_modules 裡要有 esbuild、three@0.128.0、qrcode-generator@1.4.4
// 課堂連線對戰仍需要網路（Firebase）；條碼一律指向網路版。
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const [nm, out = 'single.html'] = process.argv.slice(2);
if (!nm) { console.error('用法：node build-single.mjs <node_modules 路徑> <輸出檔>'); process.exit(1); }
const require = createRequire(path.join(path.resolve(nm), 'x.js'));
const esbuild = require('esbuild');
const dir = path.dirname(new URL(import.meta.url).pathname);
const rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
const rdn = f => fs.readFileSync(path.join(nm, f), 'utf8');
const noEnd = s => s.replace(/<\/script/gi, '<\\/script');   // 內嵌時不讓「</script」提早結束標籤

// 1. 立體地圖整頁：three.js 與講解動畫 story.js 都內嵌，網址參數改由 __LDQ__ 帶入
let scene = rd('scene.html');
const three = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>';
if (!scene.includes(three)) throw new Error('scene.html 找不到 three.js 的 script');
scene = scene.replace(three, () => `<script>${noEnd(rdn('three/build/three.min.js'))}</script>`);
scene = scene.replace('<script>', '<script>window.__LDQ = "?__LDQ__";</script>\n<script>');
const storyLoad = "sc.src = 'story.js?v=11';";
if (!scene.includes(storyLoad)) throw new Error('scene.html 找不到載入 story.js 的地方');
let story = rd('story.js');
scene = scene.replace(storyLoad, () => `sc.textContent = ${JSON.stringify(story).replace(/<\/script/gi, '<\\/script')};`);
// scene.html 與 story.js 用 location.search 讀參數，改成先看 __LDQ
scene = scene.split('new URLSearchParams(location.search)').join('new URLSearchParams(window.__LDQ || location.search)');
story = null;

// 2. 遊戲程式：app.js 與 rules/map/bots 打包成一段（Firebase 仍從網路載入，只有課堂連線時才用到）
const r = await esbuild.build({ entryPoints: [path.join(dir, 'app.js')], bundle: true, format: 'esm', write: false, target: 'es2022',
  plugins: [{ name: 'q', setup(b) { b.onResolve({ filter: /\?v=/ }, a => ({ path: path.join(a.resolveDir, a.path.replace(/\?.*$/, '')) })); b.onResolve({ filter: /^https:/ }, a => ({ path: a.path, external: true })); } }] });
const app = r.outputFiles[0].text;

// 3. 組成單一頁
let html = rd('index.html');
const tail = /<script src="config\.js[^"]*"><\/script>\s*<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/qrcode-generator@1\.4\.4\/qrcode\.js"><\/script>\s*<script type="module" src="app\.js[^"]*"><\/script>/;
if (!tail.test(html)) throw new Error('index.html 的 script 標籤和預期不同');
html = html.replace(tail, () => `<script>${noEnd(rd('config.js'))}</script>
<script>${noEnd(rdn('qrcode-generator/qrcode.js'))}</script>
<script>window.LD_BUNDLED = true; window.LD_SCENE = ${JSON.stringify(scene).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')};</script>
<script type="module">${noEnd(app)}</script>`);
fs.writeFileSync(out, html);
console.log('寫出', out, (fs.statSync(out).size / 1024).toFixed(0), 'KB');
