#!/usr/bin/env node
/* v9.561: desktop update check against a mocked GitHub feed (no Electron needed). */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

function verParts(v) { return String(v || '').replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0); }
function verNewer(a, b) {
  const pa = verParts(a), pb = verParts(b);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  }
  return false;
}
function fetchText(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      if (res.statusCode !== 200) { res.resume(); reject(new Error('HTTP ' + res.statusCode)); return; }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    }).on('error', reject);
  });
}

(async () => {
  const html = '<!doctype html><html><script>const HUGIN_VERSION = \'9.999\';</script></html>';
  const server = http.createServer((req, res) => {
    if (req.url === '/hugin-version.json') { res.end(JSON.stringify({ v: '9.999', url: 'http://127.0.0.1:' + server.address().port + '/Hugin.html' })); }
    else if (req.url === '/Hugin.html') { res.end(html); }
    else { res.statusCode = 404; res.end('nope'); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  try {
    const manifest = JSON.parse(await fetchText('http://127.0.0.1:' + port + '/hugin-version.json'));
    if (!manifest.v || !manifest.url) throw new Error('manifest invalid');
    const current = '9.560';
    if (!verNewer(manifest.v, current)) throw new Error('9.999 should be newer than ' + current);
    if (verNewer(current, manifest.v)) throw new Error('9.560 must not be newer than 9.999');
    const app = await fetchText(manifest.url);
    const m = app.match(/HUGIN_VERSION\s*=\s*['"]([\d.]+)['"]/);
    if (!m || m[1] !== manifest.v) throw new Error('downloaded version mismatch');
    if (!/<(!doctype html|html)/i.test(app.slice(0, 4096))) throw new Error('not html');
    // atomic write + rename round-trip on a temp file
    const tmp = path.join(os.tmpdir(), 'hugin-update-test-' + process.pid + '.html');
    fs.writeFileSync(tmp + '.tmp', app, 'utf8');
    fs.renameSync(tmp + '.tmp', tmp);
    const back = fs.readFileSync(tmp, 'utf8');
    fs.unlinkSync(tmp);
    if (back !== app) throw new Error('atomic write mismatch');
    console.log('ok    desktop update check (mocked GitHub feed, atomic replace)');
  } finally { server.close(); }
})().catch((e) => { console.error('FAIL desktop update:', e.message); process.exit(1); });
