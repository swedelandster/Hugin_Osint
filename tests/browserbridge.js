#!/usr/bin/env node
/* Browser bridge (desktop): status endpoint, page fetch, screenshot and allowlist. */
'use strict';
const http = require('http');
const os = require('os');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { BrowserBridge } = require('../desktop/browser-bridge');

(async () => {
  const site = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><title>Bridge Test</title><body><h1>Hello bridge</h1><p>local page</p><script>console.error("boom");fetch("http://127.0.0.1:1/x").catch(function(){});</script></body>');
  });
  await new Promise((r) => site.listen(0, '127.0.0.1', r));
  const siteUrl = 'http://127.0.0.1:' + site.address().port + '/';
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hugin-bridge-'));
  const bridge = new BrowserBridge({ port: 0, headless: true, profileDir: profile, allowlist: ['127.0.0.1'] });
  const info = await bridge.start();
  const base = 'http://127.0.0.1:' + info.port;
  const tok = info.token;
  try {
    const statusRes = await fetch(base + '/status', { headers: { 'X-Hugin-Token': tok } });
    assert.strictEqual(statusRes.status, 200);
    const status = await statusRes.json();
    assert.strictEqual(status.ok, true);
    assert.strictEqual(status.bridge, 'hugin-browser');

    const unauth = await fetch(base + '/status');
    assert.strictEqual(unauth.status, 401, 'bridge requires X-Hugin-Token');

    const page = await (await fetch(base + '/browse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Hugin-Token': tok },
      body: JSON.stringify({ url: siteUrl, maxChars: 5000 })
    })).json();
    assert.strictEqual(page.ok, true);
    assert.strictEqual(page.title, 'Bridge Test');
    assert.ok(page.text.indexOf('Hello bridge') >= 0);
    assert.ok(page.text.indexOf('local page') >= 0);
    assert.ok((page.console || []).some((l) => l.indexOf('boom') >= 0), 'console output captured');
    assert.ok((page.failedRequests || []).length > 0, 'failed requests captured');
    assert.ok(fs.existsSync(profile), 'persistent profile dir exists');

    const shot = await (await fetch(base + '/browse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Hugin-Token': tok },
      body: JSON.stringify({ url: siteUrl, screenshot: true })
    })).json();
    assert.strictEqual(shot.ok, true);
    assert.ok(String(shot.screenshot || '').startsWith('data:image/png;base64,'), 'screenshot is a PNG data URL');

    const bad = await (await fetch(base + '/browse', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Hugin-Token': tok }, body: JSON.stringify({ url: 'file:///etc/passwd' }) })).json();
    assert.strictEqual(bad.ok, false);
    console.log('ok    browser bridge: status, page fetch, screenshot, profile and URL guard');
  } finally {
    await bridge.stop();
  }

  const locked = new BrowserBridge({ port: 0, headless: true, profileDir: profile, allowlist: ['example.com'] });
  const lockedInfo = await locked.start();
  try {
    const res = await fetch('http://127.0.0.1:' + lockedInfo.port + '/browse', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Hugin-Token': lockedInfo.token }, body: JSON.stringify({ url: siteUrl }) });
    const blocked = await res.json();
    assert.strictEqual(res.status, 403);
    assert.strictEqual(blocked.ok, false);
    assert.ok(/not allowed/.test(blocked.error));
    console.log('ok    browser bridge: allowlist blocks other domains');
  } finally {
    await locked.stop();
    site.close();
  }
})().catch((e) => { console.log('fail  browser bridge: ' + (e && e.message || e)); process.exit(1); });
