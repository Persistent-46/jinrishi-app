// Dev-only screenshot helper using Edge + CDP.
// Usage: node dev/shot.js <file-or-url> <out.png> [width] [height] [scale]
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const [,, target, out, w = '390', h = '844', scale = '2'] = process.argv;
if (!target || !out) {
  console.error('usage: node dev/shot.js <file-or-url> <out.png> [w] [h] [scale]');
  process.exit(1);
}
const url = /^https?:|^file:/.test(target)
  ? target
  : 'file:///' + path.resolve(target).replace(/\\/g, '/');

const port = 9400 + Math.floor(Math.random() * 400);
const profile = path.join(os.tmpdir(), 'edge-cdp-' + process.pid);
const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars',
  '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=' + port,
  '--user-data-dir=' + profile,
  'about:blank'
], { stdio: 'ignore' });

const getJSON = (urlPath) => new Promise((resolve, reject) => {
  const req = http.get({ host: '127.0.0.1', port, path: urlPath }, (res) => {
    let body = '';
    res.on('data', (c) => body += c);
    res.on('end', () => { try { resolve(JSON.parse(body)); } catch (e) { reject(e); } });
  });
  req.on('error', reject);
  req.setTimeout(2000, () => req.destroy(new Error('timeout')));
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  let targetInfo;
  for (let i = 0; i < 50; i++) {
    try {
      const list = await getJSON('/json/list');
      targetInfo = list.find((t) => t.type === 'page');
      if (targetInfo) break;
    } catch {}
    await sleep(200);
  }
  if (!targetInfo) throw new Error('Edge CDP did not start');

  const ws = new WebSocket(targetInfo.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: Number(w), height: Number(h), deviceScaleFactor: Number(scale), mobile: true
  });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Page.navigate', { url });
  await sleep(1400);
  const metrics = await send('Runtime.evaluate', {
    expression: 'JSON.stringify({innerWidth,innerHeight,dpr:devicePixelRatio,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight})',
    returnByValue: true
  });
  console.log('metrics', metrics.result.value);
  const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log('saved', path.resolve(out));
  ws.close();
  proc.kill();
  await sleep(300);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  process.exit(0);
})().catch((err) => {
  console.error(err);
  proc.kill();
  process.exit(1);
});
