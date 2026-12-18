#!/usr/bin/env node
/* Browser bridge (desktop): status endpoint and a real Playwright page fetch. */
'use strict';
const http = require('http');
const assert = require('assert');
const { BrowserBridge } = require('../desktop/browser-bridge');

(async () => {
  const site = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><title>Bridge Test</title><body><h1>Hello bridge</h1><p>local page</p></body>');
  });
  await new Promise((r) => site.listen(0, '127.0.0.1', r));
  const sitePort = site.address().port;

  const bridge = new BrowserBridge({ port: 0, headless: true });
  const info = await bridge.start();
  const base = 'http://127.0.0.1:' + info.port;
  try {
    const status = await (await fetch(base + '/status')).json();
    assert.strictEqual(status.ok, true);
    assert.strictEqual(status.bridge, 'hugin-browser');

    const page = await (await fetch(base + '/browse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'http://127.0.0.1:' + sitePort + '/', maxChars: 5000 })
    })).json();
    assert.strictEqual(page.ok, true);
    assert.strictEqual(page.title, 'Bridge Test');
    assert.ok(page.text.indexOf('Hello bridge') >= 0);
    assert.ok(page.text.indexOf('local page') >= 0);

    const bad = await (await fetch(base + '/browse', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: 'file:///etc/passwd' }) })).json();
    assert.strictEqual(bad.ok, false);
    console.log('ok    browser bridge: status, page fetch and URL guard');
  } finally {
    await bridge.stop();
    site.close();
  }
})().catch((e) => { console.log('fail  browser bridge: ' + (e && e.message || e)); process.exit(1); });
