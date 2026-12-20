/* Hugin desktop browser bridge – optional Playwright-backed browsing for the AI agent.
   Runs on 127.0.0.1 only and is started by the Electron wrapper. Requires playwright
   (or playwright-core plus an installed Chromium) in the desktop package.

   Security: every request must carry the per-launch session token in the
   X-Hugin-Token header. CORS only allows file:// ("null") and localhost origins,
   never "*". The allowlist is enforced on every explicit navigation target, and
   private/loopback hosts require the allowlist to name them explicitly. */
'use strict';
const http = require('http');
const os = require('os');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const net = require('net');
const dns = require('dns');

let chromium = null;
try { chromium = require('playwright').chromium; } catch (e) { try { chromium = require('playwright-core').chromium; } catch (e2) { chromium = null; } }

const MAX_BODY = 1024 * 1024;
const IDLE_MS = 5 * 60 * 1000;

function safeEqual(a, b) {
  const ab = Buffer.from(String(a == null ? '' : a), 'utf8');
  const bb = Buffer.from(String(b == null ? '' : b), 'utf8');
  if (!ab.length || ab.length !== bb.length) return false;
  try { return crypto.timingSafeEqual(ab, bb); } catch (e) { return false; }
}

function isPrivateIp(ip) {
  const kind = net.isIP(ip);
  if (!kind) return false;
  const low = String(ip).toLowerCase();
  if (low === '::' || low === '::1') return true;
  if (low.startsWith('::ffff:')) return isPrivateIp(low.slice(7));
  if (kind === 4) {
    const p = low.split('.').map((n) => Number(n));
    if (p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
    if (p[0] === 0 || p[0] === 10 || p[0] === 127) return true;
    if (p[0] === 100 && p[1] >= 64 && p[1] <= 127) return true;
    if (p[0] === 169 && p[1] === 254) return true;
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
    if (p[0] === 192 && p[1] === 168) return true;
    if (p[0] >= 224) return true;
    return false;
  }
  if (kind === 6) {
    if (low.startsWith('fc') || low.startsWith('fd') || low.startsWith('fe8') || low.startsWith('fe9') || low.startsWith('fea') || low.startsWith('feb')) return true;
    return false;
  }
  return false;
}

async function hostIsPrivate(host) {
  host = String(host || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!host) return true;
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) return true;
  if (net.isIP(host)) return isPrivateIp(host);
  try {
    const rows = await dns.promises.lookup(host, { all: true, verbatim: true });
    if (!rows || !rows.length) return false;
    return rows.some((r) => isPrivateIp(r.address));
  } catch (e) { return false; }
}

class BrowserBridge {
  constructor(opts) {
    opts = opts || {};
    this.host = '127.0.0.1';
    this.port = Number(opts.port != null ? opts.port : (process.env.HUGIN_BROWSER_PORT || 8668));
    this.token = opts.token || process.env.HUGIN_BROWSER_TOKEN || crypto.randomBytes(24).toString('hex');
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

  originAllowed(origin) {
    if (!origin) return true; /* local CLI tools without an Origin header */
    const o = String(origin).trim().replace(/\/+$/, '');
    if (o === 'null') return true; /* file:// renderer and sandboxed local pages */
    return /^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/i.test(o);
  }

  async checkTarget(target) {
    target = String(target || '');
    if (!/^https?:\/\//i.test(target)) return { ok: false, status: 400, error: 'only http/https URLs are allowed' };
    let host = '';
    try { host = new URL(target).hostname.toLowerCase(); } catch (e) { return { ok: false, status: 400, error: 'invalid URL' }; }
    if (this.allowlist.length) {
      if (!this.allowed(host)) return { ok: false, status: 403, error: 'domain not allowed: ' + host };
      return { ok: true, host: host };
    }
    if (await hostIsPrivate(host)) return { ok: false, status: 403, error: 'private or loopback host is blocked (add it to the allowlist to permit): ' + host };
    return { ok: true, host: host };
  }

  available() { return !!chromium; }

  async start() {
    if (!chromium) throw new Error('playwright is not installed');
    if (this.server) return { port: this.port, token: this.token };
    if (!this.allowlist.length) {
      try {
        const raw = process.env.HUGIN_BROWSER_ALLOW || fs.readFileSync(path.join(this.profileDir, 'allowlist.json'), 'utf8');
        const list = raw.trim().startsWith('[') ? JSON.parse(raw) : raw.split(',');
        if (Array.isArray(list)) this.allowlist = list.map((d) => String(d).trim().toLowerCase()).filter(Boolean);
      } catch (e) {}
    }
    this.server = http.createServer((req, res) => {
      res._huginOrigin = req.headers.origin || '';
      this.handle(req, res).catch((e) => this.send(res, (e && e.status) || 500, { ok: false, error: String((e && e.message) || e) }));
    });
    await new Promise((resolve, reject) => {
      this.server.once('error', reject);
      this.server.listen(this.port, this.host, resolve);
    });
    this.port = this.server.address().port;
    return { port: this.port, token: this.token };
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
    const headers = {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': Buffer.byteLength(body),
      'Cache-Control': 'no-store'
    };
    const origin = res._huginOrigin || '';
    if (origin && this.originAllowed(origin)) {
      headers['Access-Control-Allow-Origin'] = origin;
      headers['Vary'] = 'Origin';
    }
    res.writeHead(code, headers);
    res.end(body);
  }

  preflight(req, res) {
    const origin = req.headers.origin || '';
    if (!this.originAllowed(origin)) { res.writeHead(403, { 'Cache-Control': 'no-store' }); res.end(); return; }
    const headers = {
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Hugin-Token',
      'Cache-Control': 'no-store'
    };
    if (origin) { headers['Access-Control-Allow-Origin'] = origin; headers['Vary'] = 'Origin'; }
    res.writeHead(204, headers);
    res.end();
  }

  async handle(req, res) {
    const origin = req.headers.origin || '';
    if (req.method === 'OPTIONS') return this.preflight(req, res);
    if (!this.originAllowed(origin)) return this.send(res, 403, { ok: false, error: 'origin not allowed' });
    if (!safeEqual(req.headers['x-hugin-token'], this.token)) return this.send(res, 401, { ok: false, error: 'missing or invalid X-Hugin-Token' });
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
        const chk = await this.checkTarget(target);
        if (!chk.ok) return this.send(res, chk.status, { ok: false, error: chk.error });
      }
      try {
        if (this.context) await this.closeBrowser();
        this.headless = false;
        const page = await this.ensurePage();
        if (target) await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 30000 });
        this.touch();
        return this.send(res, 200, { ok: true, url: page.url(), visible: true });
      } catch (e) { await this.closeBrowser(); return this.send(res, 500, { ok: false, error: String((e && e.message) || e) }); }
    }
    if (req.method === 'POST' && url.pathname === '/browse') {
      let payload;
      try { payload = await this.readJson(req); } catch (e) { return this.send(res, e.status || 400, { ok: false, error: e.message }); }
      try {
        const out = await this.browse(payload);
        return this.send(res, 200, out);
      } catch (e) {
        if (!(e && e.status === 403)) await this.closeBrowser();
        return this.send(res, (e && e.status) || 500, { ok: false, error: String((e && e.message) || e) });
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
    const chk = await this.checkTarget(target);
    if (!chk.ok) { const err = new Error(chk.error); err.status = chk.status; throw err; }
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
      else if (type === 'goto') {
        const chk2 = await this.checkTarget(String(a.url || ''));
        if (!chk2.ok) { const err = new Error(chk2.error); err.status = chk2.status; throw err; }
        await page.goto(String(a.url), { waitUntil: 'domcontentloaded', timeout: 30000 });
      }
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
  b.start().then((r) => console.log('Hugin browser bridge listening on 127.0.0.1:' + r.port + ' (X-Hugin-Token required)')).catch((e) => { console.error('browser bridge:', e.message); process.exit(1); });
}
