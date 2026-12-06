// Fresh verification driver for The Last Lantern (submit3).
// Talks raw CDP to headless Chromium over Node's built-in WebSocket:
// full real-click playthrough + 4 staged screenshots + error capture.
// Usage: node tools/verify.js   (serve.ts must already run on port 8931)

import { writeFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';

const BASE = 'http://127.0.0.1:8931';
const CHROME =
  process.env.HOME + '/.cache/ms-playwright/chromium-1148/chrome-linux/chrome';
const OUT = new URL('../screenshots/', import.meta.url).pathname;

const errors = [];
const failedReqs = [];
let msgId = 0;
const pending = new Map();

function send(ws, method, params = {}) {
  const id = ++msgId;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evalJs(ws, expr) {
  const r = await send(ws, 'Runtime.evaluate', { expression: expr, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error('eval failed: ' + JSON.stringify(r.result.exceptionDetails));
  return r.result?.result?.value;
}

async function click(ws, x, y) {
  await send(ws, 'Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send(ws, 'Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await new Promise((r) => setTimeout(r, 350));
}

async function waitFor(ws, expr, timeoutMs = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    if (await evalJs(ws, expr)) return true;
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error('timeout waiting for: ' + expr);
}

async function shot(ws, name) {
  const r = await send(ws, 'Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  writeFileSync(OUT + name, Buffer.from(r.result.data, 'base64'));
  console.log('shot saved:', name);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const chrome = spawn(CHROME, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--remote-debugging-port=9223',
    '--window-size=1280,720',
    '--hide-scrollbars',
    'about:blank',
  ], { stdio: 'ignore' });
  try {
    // Wait for the DevTools endpoint.
    let targets = null;
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch('http://127.0.0.1:9223/json/list');
        targets = await res.json();
        break;
      } catch { await new Promise((r) => setTimeout(r, 250)); }
    }
    if (!targets) throw new Error('chromium did not start');
    const page = targets.find((t) => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
      if (m.method === 'Runtime.exceptionThrown') errors.push('pageerror: ' + JSON.stringify(m.params.exceptionDetails?.exception?.description || m.params));
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console.error: ' + JSON.stringify(m.params.args));
      if (m.method === 'Network.loadingFailed') failedReqs.push('loadingFailed: ' + m.params.errorText);
      if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) failedReqs.push(`HTTP ${m.params.response.status}: ${m.params.response.url}`);
    };
    await send(ws, 'Page.enable');
    await send(ws, 'Runtime.enable');
    await send(ws, 'Network.enable');
    await send(ws, 'Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

    // ---- full playthrough with real clicks ----
    await send(ws, 'Page.navigate', { url: BASE + '/' });
    await waitFor(ws, `document.querySelector('canvas') !== null`);
    await new Promise((r) => setTimeout(r, 600));
    await shot(ws, '1-start.jpg');
    console.log('phase:', await evalJs(ws, `window.__shotReady === undefined ? 'live' : 'staged'`));

    await click(ws, 640, 360); // title -> intro line 1
    await click(ws, 640, 360); // finish typing line 1
    await click(ws, 640, 360); // show line 2
    await click(ws, 640, 360); // finish typing line 2
    await click(ws, 640, 360); // intro done -> play
    console.log('after intro, dialogue:', await evalJs(ws, `document.getElementById('sr').textContent`));

    await click(ws, 208, 500); // bench -> oil can
    await click(ws, 208, 500); // bench -> matchbox
    await click(ws, 1110, 40); // select oil in inventory
    await click(ws, 640, 330); // lantern -> pour
    await shot(ws, '2-play.jpg'); // NOTE: overwritten below by staged shot; live state captured here first
    await click(ws, 1210, 40); // select matches in inventory
    await click(ws, 640, 330); // lantern -> strike -> win
    await new Promise((r) => setTimeout(r, 800));
    console.log('win dialogue:', await evalJs(ws, `document.getElementById('sr').textContent`));
    await shot(ws, '4-end.jpg'); // live win screen (overwritten by staged below)

    // ---- staged screenshots, from the real game rules ----
    for (const [q, name] of [
      ['?shot=start&seed=1', '1-start.jpg'],
      ['?shot=play&seed=1', '2-play.jpg'],
      ['?shot=puzzle&seed=1', '3-puzzle.jpg'],
      ['?shot=end&seed=1', '4-end.jpg'],
    ]) {
      await send(ws, 'Page.navigate', { url: BASE + '/' + q });
      await waitFor(ws, `window.__shotReady === true`);
      await new Promise((r) => setTimeout(r, 400));
      await shot(ws, name);
    }

    console.log('--- errors ---');
    console.log('console/page errors:', errors.length, errors);
    console.log('failed requests:', failedReqs.length, failedReqs);
    ws.close();
  } finally {
    chrome.kill('SIGKILL');
  }
  if (errors.length || failedReqs.length) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exit(1); });
