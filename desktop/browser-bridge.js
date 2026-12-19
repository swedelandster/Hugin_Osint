/* Hugin desktop browser bridge – optional Playwright-backed browsing for the AI agent.
   Runs on 127.0.0.1 only and is started by the Electron wrapper. Requires playwright
   (or playwright-core plus an installed Chromium) in the desktop package. */
'use strict';
const http = require('http');
const os = require('os');
const path = require('path');
const fs = require('fs');

let chromium = null;
try { chromium = require('playwright').chromium; } catch (e) { try { chromium = require('playwright-core').chromium; } catch (e2) { chromium = null; } }

const MAX_BODY = 1024 * 1024;
const IDLE_MS = 5 * 60 * 1000;

class BrowserBridge {
  constructor(opts) {
    opts = opts || {};
    this.host = '127.0.0.1';
    this.port = Number(opts.port != null ? opts.port : (process.env.HUGIN_BROWSER_PORT || 8668));
    this.server = null;
    this.context = null;
    this.page = null;
    this.idle = null;
    this.headless = opts.headless !== false && process.env.HUGIN_BROWSER_HEADFUL !== '1';
    this.profileDir = opts.profileDir || process.env.HUGIN_BROWSER_PROFILE || path.join(os.homedir(), '.hugin-browser');
    this.allowlist = (Array.isArray(opts.allowlist) ? opts.allowlist : []).map((d) => String(d).trim().toLowerCase()).filter(Boolean);
  }

  allowed(host) {
    host = String(host || '').toLowerCase();
    if (!this.allowlist.length) return true;
    return this.allowlist.some((d) => host === d || host.endsWith('.' + d));
  }

  available() { return !!chromium; }

  async start() {
    if (!chromium) throw new Error('playwright is not installed');
    if (this.server) return { port: this.port };
    if (!this.allowlist.length) {
      try {
        const raw = process.env.HUGIN_BROWSER_ALLOW || fs.readFileSync(path.join(this.profileDir, 'allowlist.json'), 'utf8');
        const list = raw.trim().startsWith('[') ? JSON.parse(raw) : raw.split(',');
        if (Array.isArray(list)) this.allowlist = list.map((d) => String(d).trim().toLowerCase()).filter(Boolean);
      } catch (e) {}
    }
    this.server = http.createServer((req, res) => { this.handle(req, res).catch((e) => this.send(res, (e && e.status) || 500, { ok: false, error: String(e && e.message || e) })); });
    await new Promise((resolve, reject) => {
      this.server.once('error', reject);
      this.server.listen(this.port, this.host, resolve);
    });
    this.port = this.server.address().port;
    return { port: this.port };
  }

  async stop() {
    await this.closeBrowser();
    if (this.server) await new Promise((resolve) => { try { this.server.close(resolve); } catch (e) { resolve(); } });
    this.server = null;
  }

  async ensurePage() {
    if (this.page) { this.touch(); return this.page; }
    fs.mkdirSync(this.profileDir, { recursive: true });
    /* Persistent profile: cookies, logins and storage survive restarts. */
    const opts = { headless: this.headless, args: ['--no-sandbox'], locale: 'en-US', viewport: { width: 1280, height: 800 }, acceptDownloads: true };
    if (process.env.HUGIN_BROWSER_PROXY) opts.proxy = { server: process.env.HUGIN_BROWSER_PROXY };
    this.context = await chromium.launchPersistentContext(this.profileDir, opts);
    this.page = this.context.pages()[0] || await this.context.newPage();
    this.logs = { console: [], failed: [] };
    this.page.on('console', (msg) => { if (this.logs.console.length < 50) this.logs.console.push(String(msg.type()) + ': ' + String(msg.text()).slice(0, 300)); });
    this.page.on('requestfailed', (req) => { if (this.logs.failed.length < 50) this.logs.failed.push(String(req.method()) + ' ' + String(req.url()).slice(0, 200) + ' - ' + String((req.failure() && req.failure().errorText) || 'failed')); });
    this.touch();
    return this.page;
  }

  touch() {
    if (this.idle) clearTimeout(this.idle);
    this.idle = setTimeout(() => { this.closeBrowser().catch(() => {}); }, IDLE_MS);
    if (this.idle.unref) this.idle.unref();
  }

  async closeBrowser() {
    if (this.idle) { clearTimeout(this.idle); this.idle = null; }
    try { if (this.context) await this.context.close(); } catch (e) {}
    this.context = this.page = null;
  }

  send(res, code, data) {
    const body = JSON.stringify(data);
    res.writeHead(code, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': Buffer.byteLength(body),
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Cache-Control': 'no-store'
    });
    res.end(body);
  }

  async handle(req, res) {
    if (req.method === 'OPTIONS') return this.send(res, 204, {});
    const url = new URL(req.url, 'http://' + this.host);
    if (req.method === 'GET' && url.pathname === '/status') {
      return this.send(res, 200, { ok: true, bridge: 'hugin-browser', available: this.available(), browser: this.context ? 'running' : 'idle', headless: this.headless, port: this.port, profile: this.profileDir, allowlist: this.allowlist });
    }
    if (req.method === 'POST' && url.pathname === '/config') {
      let payload;
      try { payload = await this.readJson(req); } catch (e) { return this.send(res, e.status || 400, { ok: false, error: e.message }); }
      if (Array.isArray(payload.allowlist)) {
        this.allowlist = payload.allowlist.map((x) => String(x).trim().toLowerCase()).filter(Boolean);
        try { fs.mkdirSync(this.profileDir, { recursive: true }); fs.writeFileSync(path.join(this.profileDir, 'allowlist.json'), JSON.stringify(this.allowlist)); } catch (e) {}
      }
      if (typeof payload.headful === 'boolean') { this.headless = !payload.headful; if (this.context) await this.closeBrowser(); }
      return this.send(res, 200, { ok: true, allowlist: this.allowlist, headless: this.headless, profile: this.profileDir });
    }
    if (req.method === 'POST' && url.pathname === '/show') {
      let payload;
      try { payload = await this.readJson(req); } catch (e) { return this.send(res, e.status || 400, { ok: false, error: e.message }); }
      const target = payload.url ? String(payload.url) : '';
      if (target) {
        if (!/^https?:\/\//i.test(target)) return this.send(res, 400, { ok: false, error: 'only http/https URLs are allowed' });
        let host = '';
        try { host = new URL(target).hostname; } catch (e) { return this.send(res, 400, { ok: false, error: 'invalid URL' }); }
        if (!this.allowed(host)) return this.send(res, 403, { ok: false, error: 'domain not allowed: ' + host });
      }
      try {
        if (this.context) await this.closeBrowser();
        this.headless = false;
        const page = await this.ensurePage();
        if (target) await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 30000 });
        this.touch();
        return this.send(res, 200, { ok: true, url: page.url(), visible: true });
      } catch (e) { await this.closeBrowser(); return this.send(res, 500, { ok: false, error: String(e && e.message || e) }); }
    }
    if (req.method === 'POST' && url.pathname === '/browse') {
      let payload;
      try { payload = await this.readJson(req); } catch (e) { return this.send(res, e.status || 400, { ok: false, error: e.message }); }
      try {
        const out = await this.browse(payload);
        return this.send(res, 200, out);
      } catch (e) {
        if (!(e && e.status === 403)) await this.closeBrowser();
        return this.send(res, (e && e.status) || 500, { ok: false, error: String(e && e.message || e) });
      }
    }
    return this.send(res, 404, { ok: false, error: 'not found' });
  }

  async readJson(req) {
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX_BODY) { const err = new Error('body too large'); err.status = 413; throw err; }
      chunks.push(chunk);
    }
    try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); }
    catch (e) { const err = new Error('invalid JSON'); err.status = 400; throw err; }
  }

  async browse(payload) {
    const target = String(payload.url || '');
    if (!/^https?:\/\//i.test(target)) throw new Error('only http/https URLs are allowed');
    let host = '';
    try { host = new URL(target).hostname; } catch (e) { throw new Error('invalid URL'); }
    if (!this.allowed(host)) { const err = new Error('domain not allowed: ' + host); err.status = 403; throw err; }
    const actions = Array.isArray(payload.actions) ? payload.actions.slice(0, 25) : [];
    const maxChars = Math.max(1000, Math.min(30000, Number(payload.maxChars) || 12000));
    const page = await this.ensurePage();
    this.logs = { console: [], failed: [] };
    await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 30000 });
    for (const a of actions) {
      if (!a || typeof a !== 'object') continue;
      const type = String(a.type || '');
      if (type === 'click' && a.selector) await page.click(String(a.selector), { timeout: 10000 });
      else if (type === 'type' && a.selector) await page.fill(String(a.selector), String(a.text || ''));
      else if (type === 'press' && a.key) await page.keyboard.press(String(a.key));
      else if (type === 'wait') await page.waitForTimeout(Math.max(0, Math.min(10000, Number(a.ms) || 500)));
      else if (type === 'waitFor' && a.selector) await page.waitForSelector(String(a.selector), { timeout: 15000 });
      else if (type === 'goto' && /^https?:\/\//i.test(String(a.url || ''))) await page.goto(String(a.url), { waitUntil: 'domcontentloaded', timeout: 30000 });
    }
    await page.waitForTimeout(150);
    const title = await page.title();
    const text = await page.evaluate(() => (document.body ? document.body.innerText : '') || '');
    let screenshot;
    if (payload.screenshot) {
      const buf = await page.screenshot({ type: 'png', fullPage: !!payload.fullPage });
      screenshot = 'data:image/png;base64,' + buf.toString('base64');
    }
    this.touch();
    const out = { ok: true, url: page.url(), title: title, text: String(text).slice(0, maxChars), chars: String(text).length };
    if (this.logs.console.length) out.console = this.logs.console.slice();
    if (this.logs.failed.length) out.failedRequests = this.logs.failed.slice();
    if (screenshot) out.screenshot = screenshot;
    return out;
  }
}

module.exports = { BrowserBridge };

/* Standalone: node browser-bridge.js */
if (require.main === module) {
  const b = new BrowserBridge({ port: process.env.HUGIN_BROWSER_PORT || 8668 });
  b.start().then((r) => console.log('Hugin browser bridge listening on 127.0.0.1:' + r.port)).catch((e) => { console.error('browser bridge:', e.message); process.exit(1); });
}
