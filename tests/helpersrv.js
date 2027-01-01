#!/usr/bin/env node
/* Helper server endpoints (/status script hash, /autostart, /update, /restart) and helper-backed agent tools. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const net = require('net');
const http = require('http');
const vm = require('vm');
const crypto = require('crypto');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const TMP = path.join(os.tmpdir(), 'hugin-helpersrv-test-' + process.pid);
const TOKEN = 'testtoken123';

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => { const p = srv.address().port; srv.close(() => resolve(p)); });
    srv.on('error', reject);
  });
}

function req(port, pathname, opts) {
  opts = opts || {};
  return new Promise((resolve, reject) => {
    const body = opts.body === undefined ? null : Buffer.from(JSON.stringify(opts.body));
    const headers = Object.assign({}, opts.headers || {});
    if (opts.token !== false) headers['X-Hugin-Token'] = TOKEN;
    if (body) { headers['Content-Type'] = 'application/json'; headers['Content-Length'] = body.length; }
    const r = http.request({ host: '127.0.0.1', port: port, path: pathname, method: opts.method || 'GET', headers: headers, timeout: 8000 }, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(data); } catch (e) {}
        resolve({ status: res.statusCode, json: json, text: data });
      });
    });
    r.on('timeout', () => r.destroy(new Error('timeout')));
    r.on('error', reject);
    if (body) r.write(body);
    r.end();
  });
}

async function waitStatus(port, ms) {
  const until = Date.now() + (ms || 12000);
  let lastErr = null;
  while (Date.now() < until) {
    try { const r = await req(port, '/status'); if (r.status === 200 && r.json) return r.json; } catch (e) { lastErr = e; }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('helper did not answer on ' + port + ': ' + (lastErr && lastErr.message));
}

function embeddedServer() {
  const src = fs.readFileSync(FILE, 'utf8');
  const marker = 'const OD_HOLEHE_SRV = ';
  const i = src.indexOf(marker);
  if (i < 0) throw new Error('embedded helper server not found');
  let j = i + marker.length, q = src[j], k = j + 1;
  while (k < src.length) {
    if (src[k] === '\\') { k += 2; continue; }
    if (src[k] === q) break;
    k++;
  }
  return vm.runInNewContext(src.slice(j, k + 1));
}

(async () => {
  /* ---------- 1. helper server endpoints ---------- */
  fs.mkdirSync(TMP, { recursive: true });
  const home = path.join(TMP, 'home');
  fs.mkdirSync(home, { recursive: true });
  const script = path.join(TMP, 'hugin-holehe-server.py');
  const source = embeddedServer();
  fs.writeFileSync(script, source);
  const port = await freePort();
  const control = await freePort();
  const child = spawn('python3', [script, '--quiet', '--port', String(port), '--control-port', String(control), '--token', TOKEN], {
    env: Object.assign({}, process.env, { HOME: home }),
    stdio: ['ignore', 'ignore', 'pipe']
  });
  let childErr = '';
  child.stderr.on('data', (c) => { childErr += c; });
  try {
    const st = await waitStatus(control);
    if (!/^[0-9a-f]{64}$/.test(String(st.script_sha256 || ''))) throw new Error('status has no script hash: ' + JSON.stringify(st.script_sha256));
    if (path.resolve(String(st.script_path || '')) !== path.resolve(script)) throw new Error('status script path mismatch: ' + st.script_path);
    if (crypto.createHash('sha256').update(fs.readFileSync(script)).digest('hex') !== st.script_sha256) throw new Error('script hash does not match the file');

    const noAuth = await req(control, '/status', { token: false });
    if (noAuth.status !== 401) throw new Error('status without token should be 401, got ' + noAuth.status);

    const auto0 = await req(control, '/autostart');
    if (!auto0.json || auto0.json.enabled !== false) throw new Error('autostart should start disabled: ' + auto0.text.slice(0, 120));
    const autoOn = await req(control, '/autostart', { method: 'POST', body: { enabled: true } });
    if (!autoOn.json || autoOn.json.ok !== true || autoOn.json.enabled !== true) throw new Error('autostart enable failed: ' + autoOn.text.slice(0, 120));
    const desktopFile = path.join(home, '.config', 'autostart', 'hugin-helper.desktop');
    if (!fs.existsSync(desktopFile)) throw new Error('autostart desktop file was not written');
    const autoOff = await req(control, '/autostart', { method: 'POST', body: { enabled: false } });
    if (!autoOff.json || autoOff.json.enabled !== false || fs.existsSync(desktopFile)) throw new Error('autostart disable failed');

    const upd = await req(control, '/update', { method: 'POST', body: { source: source + '\n# endpoint test marker\n' } });
    if (!upd.json || upd.json.ok !== true) throw new Error('update failed: ' + upd.text.slice(0, 160));
    if (!fs.readFileSync(script, 'utf8').includes('# endpoint test marker')) throw new Error('update did not write the script');
    if (!fs.existsSync(script + '.bak')) throw new Error('update kept no backup');

    const bad = await req(control, '/update', { method: 'POST', body: { source: 'def broken(:\n' } });
    if (!bad.json || bad.json.ok !== false) throw new Error('invalid source should be rejected');

    const hookPost = await req(port, '/trigger/webhook?hook=wh_test&token=' + TOKEN, { method: 'POST', body: { hello: 'world' }, headers: { Origin: 'null' }, token: false });
    if (!hookPost.json || hookPost.json.ok !== true) throw new Error('webhook post failed: ' + hookPost.status + ' ' + hookPost.text.slice(0, 120));
    const hookPoll = await req(port, '/trigger/poll?hook=wh_test');
    if (!hookPoll.json || !hookPoll.json.ok || !Array.isArray(hookPoll.json.events) || hookPoll.json.events.length !== 1 || !hookPoll.json.events[0].payload || hookPoll.json.events[0].payload.hello !== 'world') throw new Error('webhook poll mismatch: ' + hookPoll.text.slice(0, 180));
    const hookEmpty = await req(port, '/trigger/poll?hook=wh_test');
    if (!hookEmpty.json || hookEmpty.json.events.length !== 0) throw new Error('webhook poll did not drain events');
    const hookBad = await req(port, '/trigger/webhook?hook=wh_test&token=wrong', { method: 'POST', body: { hello: 'x' }, headers: { Origin: 'null' }, token: false });
    if (hookBad.status !== 401) throw new Error('webhook with wrong token should be 401, got ' + hookBad.status);

    const before = upd.json.sha256;
    await req(control, '/restart', { method: 'POST', body: {} }).catch(() => null);
    const st2 = await waitStatus(control);
    if (st2.script_sha256 !== before) throw new Error('restart did not pick up the updated script');
    console.log('ok    helper endpoints: status hash, token guard, autostart, update (with backup), restart and trigger webhook');
  } finally {
    try { child.kill('SIGKILL'); } catch (e) {}
    if (childErr && !/^\s*$/.test(childErr)) process.stderr.write(childErr.slice(0, 400));
  }

  /* ---------- 2. helper-backed agent tools ---------- */
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    agent helper tools: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto('file://' + FILE);
    await page.waitForTimeout(1200);
    const calls = await page.evaluate(async () => {
      const seen = [];
      window.odHelperFetch = (url) => { seen.push(String(url)); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true }) }); };
      await window.odAgentExecTool('helper_tls', { host: 'example.com', port: 443 });
      await window.odAgentExecTool('helper_wayback', { url: 'https://example.com', limit: 5 });
      await window.odAgentExecTool('helper_youtube', { query: '@hugin' });
      await window.odAgentExecTool('helper_traceroute', { host: '127.0.0.1' });
      return seen;
    });
    const want = ['/net_tls?host=example.com&port=443', '/wayback?url=https%3A%2F%2Fexample.com&limit=5', '/youtube?q=%40hugin', '/net_traceroute?host=127.0.0.1'];
    want.forEach((w, i) => { if (!String(calls[i] || '').includes(w)) throw new Error('agent tool ' + i + ' called ' + calls[i] + ', expected ' + w); });
    if (errs.length) throw new Error('page errors: ' + errs.join(' | '));
    console.log('ok    agent helper tools: TLS, Wayback, YouTube and traceroute route through the helper server');
  } finally {
    await browser.close();
    try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
  }
})().catch((e) => {
  console.error('fail  helper server endpoints and agent tools: ' + (e && e.stack || e));
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e2) {}
  process.exit(1);
});
