#!/usr/bin/env node
/* Hugin build: reassembles src/ into the single portable Hugin.html.
   Also refreshes hugin-version.json for the GitHub version check.
   node build.js          write Hugin.html (only if content differs)
   node build.js --check  verify Hugin.html matches src/ byte-for-byte */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
let CleanCSS = null; try { CleanCSS = require('clean-css'); } catch (e) { }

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
    const readEntry = (f) => {
      let txt = fs.readFileSync(path.join(SRC, f), 'utf8');
      /* Safe build-time trimming: files without template literals or
         backslash line-continuations can lose leading/trailing indentation. */
      if (f.endsWith('.js') && txt.indexOf('`') === -1 && !/\\\r?\n/.test(txt)) {
        txt = txt.split(/\r?\n/).map((l) => l.trim()).filter((l) => l).join('\n');
      }
      return txt;
    };
    const body = entry.files.map((f) => (entry.files.length > 1 ? '/*!HUGIN-FILE:' + f + '*/' : '') + readEntry(f)).join('');
    const replacement = entry.open + body + entry.close;
    html = html.replace(token, () => replacement);
  }
  if (/<!--HUGIN-BUILD:\d+-->/.test(html)) throw new Error('unreplaced build slot remains');
  if (CleanCSS) {
    const cleaner = new CleanCSS({ level: 1 });
    const minifyStyles = (chunk) => chunk.replace(/<style([^>]*)>([\s\S]*?)<\/style>/g, function (m, attrs, css) {
      try { return '<style' + attrs + '>' + cleaner.minify(css).styles + '\n </style>'; } catch (e) { return m; }
    });
    html = html.split(/(<script\b[\s\S]*?<\/script>)/i).map(function (part) {
      return /^<script\b/i.test(part) ? part : minifyStyles(part);
    }).join('');
  }
  return html;
}

const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const html = build();
const check = process.argv.includes('--check');
const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : null;
const versionMatch = html.match(/const HUGIN_VERSION = '([\d.]+)';/);
if (!versionMatch) throw new Error('HUGIN_VERSION not found in built HTML');
const versionJson = JSON.stringify({ v: versionMatch[1], url: VERSION_URL, note: 'Hugin OSINT' }, null, 2) + '\n';
const currentVersionJson = fs.existsSync(VERSION_FILE) ? fs.readFileSync(VERSION_FILE, 'utf8') : null;

if (check) {
  if (current === null) { console.error('build check: Hugin.html missing'); process.exit(1); }
  if (sha(current) !== sha(html)) {
    console.error('build check: Hugin.html differs from src/ — run "npm run build" (or "npm run sync" if Hugin.html was edited directly)');
    process.exit(1);
  }
  if (currentVersionJson !== versionJson) {
    console.error('build check: hugin-version.json is stale — run "npm run build"');
    process.exit(1);
  }
  console.log('build check: Hugin.html matches src/ (' + sha(html).slice(0, 16) + '…)');
} else {
  let wroteHtml = false;
  if (current !== html) {
    fs.writeFileSync(OUT, html);
    wroteHtml = true;
  }
  let wroteVersion = false;
  if (currentVersionJson !== versionJson) {
    fs.writeFileSync(VERSION_FILE, versionJson);
    wroteVersion = true;
  }
  if (!wroteHtml && !wroteVersion) {
    console.log('build: Hugin.html and hugin-version.json already up to date');
  } else {
    if (wroteHtml) console.log('build: wrote Hugin.html (' + Math.round(Buffer.byteLength(html) / 1024) + ' KB, ' + sha(html).slice(0, 16) + '…)');
    if (wroteVersion) console.log('build: wrote hugin-version.json (v' + versionMatch[1] + ')');
  }
}
