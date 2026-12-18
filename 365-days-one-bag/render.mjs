// Usage:
//   node render.mjs stills 75,216,420,... out_dir   -> JPG stills
//   node render.mjs video out.mp4 [fromF] [toF]     -> frames piped to ffmpeg (1080x1920, 30fps, 14Mbps)
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(d);
  });
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('console', m => { if (m.type() === 'error') console.log('[pageerror]', m.text()); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`http://localhost:${port}/index.html`);
await page.waitForFunction(() => window.renderFrame && window.ready);
await page.evaluate(() => window.ready);

const [mode, a, b, c] = process.argv.slice(2);
if (mode === 'stills') {
  fs.mkdirSync(b, { recursive: true });
  for (const f of a.split(',').map(Number)) {
    const dataUrl = await page.evaluate((f) => {
      window.renderFrame(f);
      return document.getElementById('stage').toDataURL('image/jpeg', 0.96);
    }, f);
    const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
    fs.writeFileSync(path.join(b, `f_${String(f).padStart(4, '0')}.jpg`), buf);
    console.log('still frame', f);
  }
} else {
  const total = await page.evaluate(() => window.TOTAL_FRAMES);
  const f0 = Number(b || 0), f1 = Math.min(Number(c || total), total);
  const ff = spawn('ffmpeg', [
    '-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-b:v', '14M', '-maxrate', '16M', '-bufsize', '24M', '-pix_fmt', 'yuv420p', a
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const T0 = Date.now();
  for (let f = f0; f < f1; f++) {
    const dataUrl = await page.evaluate((f) => {
      window.renderFrame(f);
      return document.getElementById('stage').toDataURL('image/jpeg', 0.97);
    }, f);
    const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 150 === 0) console.log(`frame ${f}/${f1} ${((Date.now() - T0) / (f - f0 + 1)).toFixed(0)} ms/frame`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
}
await browser.close();
server.close();
