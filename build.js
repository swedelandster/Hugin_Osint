#!/usr/bin/env node
/* Hugin build: reassembles src/ into the single portable Hugin.html.
   node build.js          write Hugin.html (only if content differs)
   node build.js --check  verify Hugin.html matches src/ byte-for-byte */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'Hugin.html');
const VERSION_FILE = path.join(ROOT, 'hugin-version.json');
const VERSION_URL = 'https://raw.githubusercontent.com/swedelandster/Hugin_Osint/main/Hugin.html';

function build() {
  const manifest = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
  let html = fs.readFileSync(path.join(SRC, 'shell.html'), 'utf8');
  for (const entry of manifest) {
    const token = '<!--HUGIN-BUILD:' + entry.slot + '-->';
    if (html.indexOf(token) < 0) throw new Error('missing slot ' + entry.slot + ' in shell.html');
    const body = entry.files.map((f) => fs.readFileSync(path.join(SRC, f), 'utf8')).join('');
    const replacement = entry.open + body + entry.close;
    html = html.replace(token, () => replacement);
  }
  if (/<!--HUGIN-BUILD:\d+-->/.test(html)) throw new Error('unreplaced build slot remains');
  return html;
}

const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const html = build();
const check = process.argv.includes('--check');
const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : null;

if (check) {
  if (current === null) { console.error('build check: Hugin.html missing'); process.exit(1); }
  if (sha(current) !== sha(html)) {
    console.error('build check: Hugin.html differs from src/ — run "npm run build" (or "npm run sync" if Hugin.html was edited directly)');
    process.exit(1);
  }
  console.log('build check: Hugin.html matches src/ (' + sha(html).slice(0, 16) + '…)');
} else if (current === html) {
  console.log('build: Hugin.html already up to date');
} else {
  fs.writeFileSync(OUT, html);
  console.log('build: wrote Hugin.html (' + Math.round(Buffer.byteLength(html) / 1024) + ' KB, ' + sha(html).slice(0, 16) + '…)');
}