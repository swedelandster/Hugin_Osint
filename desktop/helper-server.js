/* Hugin desktop wrapper: automatic local helper server lifecycle.
   Extracts the embedded hugin-holehe-server.py from Hugin.html into the
   user-data folder, starts it when Python 3 is available and stops it on quit. */
'use strict';
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const os = require('os');
const http = require('http');
const https = require('https');
const { spawn, spawnSync } = require('child_process');

function extractServerSource(htmlPath) {
  try {
    const html = fs.readFileSync(htmlPath, 'utf8');
    const m = html.match(/const OD_HOLEHE_SRV = ("(?:[^"\\]|\\.)*");/);
    if (!m) return '';
    return JSON.parse(m[1]);
  } catch (e) { return ''; }
}

function extractServerVersion(source) {
  const m = String(source || '').match(/VERSION\s*=\s*['"]([\d.]+)['"]/);
  return m ? m[1] : '';
}

function getJson(url, timeout, token) {
  return new Promise((resolve) => {
    let lib;
    try { lib = String(url).startsWith('https:') ? https : http; } catch (e) { return resolve(null); }
    let req;
    const headers = token ? { 'X-Hugin-Token': String(token) } : {};
    try {
      req = lib.get(url, { timeout: timeout || 1000, headers: headers }, (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { if (body.length < 262144) body += c; });
        res.on('end', () => {
          if (res.statusCode < 200 || res.statusCode >= 300) return resolve(null);
          try { resolve(JSON.parse(body)); } catch (e) { resolve(null); }
        });
      });
    } catch (e) { return resolve(null); }
    req.on('timeout', () => { try { req.destroy(); } catch (e) {} resolve(null); });
    req.on('error', () => resolve(null));
  });
}

function findPython(env) {
  env = env || process.env;
  const isWin = process.platform === 'win32';
  const candidates = [];
  if (env.HUGIN_PYTHON) candidates.push({ cmd: env.HUGIN_PYTHON, prefix: [] });
  if (isWin) {
    candidates.push({ cmd: 'py', prefix: ['-3'] });
    candidates.push({ cmd: 'python', prefix: [] });
    candidates.push({ cmd: 'python3', prefix: [] });
  } else {
    candidates.push({ cmd: 'python3', prefix: [] });
    candidates.push({ cmd: '/usr/local/bin/python3', prefix: [] });
    candidates.push({ cmd: '/opt/homebrew/bin/python3', prefix: [] });
    candidates.push({ cmd: '/usr/bin/python3', prefix: [] });
    candidates.push({ cmd: 'python', prefix: [] });
  }
  for (const cand of candidates) {
    const res = spawnSync(cand.cmd, cand.prefix.concat(['--version']), { encoding: 'utf8', timeout: 3000, windowsHide: true });
    if (res.error || res.status !== 0) continue;
    const out = String((res.stdout || '') + (res.stderr || '')).trim();
    if (/^Python\s+3\./i.test(out)) return cand;
  }
  return null;
}

function validPort(n) { n = Number(n); return Number.isInteger(n) && n > 0 && n <= 65535; }

class HelperServer {
  constructor(opts) {
    opts = opts || {};
    this.htmlPath = opts.htmlPath || '';
    this.userDataDir = opts.userDataDir || path.join(os.tmpdir(), 'hugin-helper');
    this.port = validPort(opts.port) ? Number(opts.port) : 8666;
    this.controlPort = validPort(opts.controlPort) ? Number(opts.controlPort) : 8667;
    this.token = opts.token || process.env.HUGIN_HELPER_TOKEN || crypto.randomBytes(24).toString('hex');
    this.enabled = opts.enabled !== false;
    this.python = opts.python && opts.python.cmd ? opts.python : null;
    this.log = typeof opts.log === 'function' ? opts.log : function () {};
    this.child = null;
    this.startedByUs = false;
    this.external = false;
    this.scriptPath = '';
    this.version = '';
    this.lastResult = null;
  }

  _fail(error) {
    this.lastResult = { ok: false, error: error };
    this.log('[helper] ' + error);
    return this.lastResult;
  }

  async start() {
    if (!this.enabled) {
      this.lastResult = { ok: false, skipped: true, reason: 'disabled' };
      return this.lastResult;
    }
    if (!this.htmlPath || !fs.existsSync(this.htmlPath)) {
      return this._fail('Hugin.html not found for helper server extraction: ' + this.htmlPath);
    }

    /* Already running helper (another desktop window or manual start). */
    let ctrl = await getJson('http://127.0.0.1:' + this.controlPort + '/status', 900, this.token);
    if (ctrl && ctrl.ok) {
      if (ctrl.worker === false) {
        await getJson('http://127.0.0.1:' + this.controlPort + '/start', 2500, this.token);
        ctrl = (await getJson('http://127.0.0.1:' + this.controlPort + '/status', 900, this.token)) || ctrl;
      }
      if (ctrl.worker !== false) {
        this.external = true;
        this.startedByUs = false;
        this.version = ctrl.version || '';
        this.lastResult = { ok: true, external: true, status: ctrl, version: this.version };
        this.log('[helper] using already running helper server v' + (this.version || '?'));
        return this.lastResult;
      }
    }
    const worker = await getJson('http://127.0.0.1:' + this.port + '/status', 900, this.token);
    if (worker && worker.ok) {
      this.external = true;
      this.startedByUs = false;
      this.version = worker.version || '';
      this.lastResult = { ok: true, external: true, workerOnly: true, status: worker, version: this.version };
      this.log('[helper] using already running worker v' + (this.version || '?'));
      return this.lastResult;
    }

    const source = extractServerSource(this.htmlPath);
    if (!source) return this._fail('Embedded helper server not found in Hugin.html');
    this.version = extractServerVersion(source);
    const py = this.python || findPython();
    if (!py) return this._fail('Python 3 was not found; the helper server needs python3 (set HUGIN_PYTHON to override).');
    try {
      fs.mkdirSync(this.userDataDir, { recursive: true });
      this.scriptPath = path.join(this.userDataDir, 'hugin-holehe-server.py');
      let current = '';
      try { current = fs.readFileSync(this.scriptPath, 'utf8'); } catch (e) {}
      if (current !== source) fs.writeFileSync(this.scriptPath, source, { encoding: 'utf8', mode: 0o755 });
    } catch (e) {
      return this._fail('Could not write helper server script: ' + e.message);
    }

    const args = (py.prefix || []).concat([
      this.scriptPath, '--quiet',
      '--port', String(this.port),
      '--control-port', String(this.controlPort),
      '--token', this.token
    ]);
    let child;
    try {
      child = spawn(py.cmd, args, {
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
        env: Object.assign({}, process.env, { PYTHONUNBUFFERED: '1' })
      });
    } catch (e) {
      return this._fail('Could not start helper server: ' + e.message);
    }
    this.child = child;
    this.startedByUs = true;
    let stderrTail = '';
    let spawnError = null;
    child.stdout.on('data', (d) => { const s = String(d).trim(); if (s) this.log('[helper] ' + s); });
    child.stderr.on('data', (d) => {
      const s = String(d);
      if (s) { stderrTail = (stderrTail + s).slice(-1200); this.log('[helper:err] ' + s.trim()); }
    });
    child.on('error', (e) => { spawnError = e; this.log('[helper] spawn error: ' + e.message); });
    child.on('exit', (code, signal) => {
      if (this.child === child) this.child = null;
      this.log('[helper] exited code=' + code + (signal ? ' signal=' + signal : ''));
    });

    const deadline = Date.now() + 5000;
    let status = null;
    while (Date.now() < deadline) {
      status = await getJson('http://127.0.0.1:' + this.port + '/status', 500, this.token);
      if (status && status.ok) break;
      if (spawnError) break;
      if (this.child !== child) break;
      await new Promise((r) => setTimeout(r, 140));
    }
    if (status && status.ok) {
      this.lastResult = {
        ok: true, external: false, started: true, pid: child.pid,
        version: status.version || this.version, scriptPath: this.scriptPath, status: status
      };
      this.log('[helper] started v' + this.lastResult.version + ' on 127.0.0.1:' + this.port + ' (pid ' + child.pid + ')');
      return this.lastResult;
    }
    const reason = spawnError ? spawnError.message : (stderrTail.trim() || 'Helper server did not become ready');
    await this.stop();
    return this._fail('Helper server failed to start: ' + reason);
  }

  async stop() {
    const child = this.child;
    this.child = null;
    if (!child || !this.startedByUs) {
      this.startedByUs = false;
      this.external = false;
      return { ok: true, stopped: false };
    }
    try { await getJson('http://127.0.0.1:' + this.controlPort + '/stop', 500, this.token); } catch (e) {}
    try { child.kill(); } catch (e) {}
    if (child.exitCode === null) {
      await new Promise((resolve) => {
        let done = false;
        const fin = () => { if (!done) { done = true; resolve(); } };
        const timer = setTimeout(() => {
          try { child.kill('SIGKILL'); } catch (e) {}
          setTimeout(fin, 100);
        }, 900);
        child.once('exit', () => { clearTimeout(timer); fin(); });
        if (child.exitCode !== null) { clearTimeout(timer); fin(); }
      });
    }
    this.startedByUs = false;
    this.external = false;
    this.log('[helper] stopped');
    return { ok: true, stopped: true };
  }

  killNow() {
    if (this.child) {
      try { this.child.kill('SIGKILL'); } catch (e) {}
      this.child = null;
    }
    this.startedByUs = false;
  }

  isStartedByUs() { return !!this.startedByUs; }
  getStatusUrl() { return 'http://127.0.0.1:' + this.port + '/status'; }
}

module.exports = { extractServerSource, extractServerVersion, findPython, getJson, HelperServer };
