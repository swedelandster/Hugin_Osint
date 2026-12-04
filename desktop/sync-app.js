#!/usr/bin/env node
/* v9.525: fetch the latest Hugin.html from GitHub for the desktop wrapper.
   Falls back to the local build when offline or when the local version is newer. */
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');
const URL = process.env.HUGIN_APP_URL || 'https://raw.githubusercontent.com/swedelandster/Hugin_Osint/main/Hugin.html';
const LOCAL = path.join(__dirname, '..', 'Hugin.html');
const DEST = path.join(__dirname, 'Hugin.html');
const FORCE_LOCAL = process.argv.includes('--local');

function version(text) { const m = String(text || '').match(/HUGIN_VERSION\s*=\s*['"]([\d.]+)['"]/); return m ? m[1] : ''; }
function newer(a, b) {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x !== y) return x > y;
  }
  return false;
}
function get(url, redirects) {
  redirects = redirects == null ? 3 : redirects;
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'Hugin desktop sync' }, timeout: 20000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects > 0) { res.resume(); resolve(get(res.headers.location, redirects - 1)); return; }
      if (res.statusCode !== 200) { res.resume(); reject(new Error('HTTP ' + res.statusCode)); return; }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    });
    req.on('timeout', () => { req.destroy(new Error('timeout')); });
    req.on('error', reject);
  });
}
function write(text) { const tmp = DEST + '.tmp'; fs.writeFileSync(tmp, text); fs.renameSync(tmp, DEST); }

(async () => {
  const localText = fs.existsSync(LOCAL) ? fs.readFileSync(LOCAL, 'utf8') : '';
  const localVer = version(localText) || (fs.existsSync(path.join(__dirname, '..', 'hugin-version.json')) ? (JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'hugin-version.json'), 'utf8')).v || '') : '');
  if (FORCE_LOCAL) {
    if (!localText) throw new Error('local Hugin.html not found');
    write(localText);
    console.log('desktop sync: using local build v' + (localVer || '?'));
    return;
  }
  let remote = '';
  try { remote = await get(URL); } catch (e) { console.log('desktop sync: GitHub unavailable (' + e.message + '), using local build'); }
  const remoteVer = version(remote);
  if (remote && /<html/i.test(remote) && remoteVer) {
    if (localText && localVer && newer(localVer, remoteVer)) {
      write(localText);
      console.log('desktop sync: local v' + localVer + ' is newer than GitHub v' + remoteVer);
    } else {
      write(remote);
      console.log('desktop sync: downloaded Hugin.html v' + remoteVer);
    }
    return;
  }
  if (!localText) throw new Error('no remote or local Hugin.html available');
  write(localText);
  console.log('desktop sync: using local build v' + (localVer || '?'));
})().catch((e) => { console.error('desktop sync failed: ' + e.message); process.exit(1); });
