#!/usr/bin/env node
/* Fails fast when a browser suite would silently skip: Playwright and its
   Chromium build must be usable. Set HUGIN_SKIP_BROWSER_TESTS=1 to opt out. */
'use strict';
const fs = require('fs');

if (process.env.HUGIN_SKIP_BROWSER_TESTS === '1') {
  console.log('skip  browser preflight (HUGIN_SKIP_BROWSER_TESTS=1)');
  process.exit(0);
}
const major = Number(String(process.versions.node || '0').split('.')[0]);
if (major < 20) {
  console.error('fail  browser preflight: Playwright needs Node.js 20+ (running ' + process.version + ') - upgrade Node or set HUGIN_SKIP_BROWSER_TESTS=1');
  process.exit(1);
}
let chromium;
try { ({ chromium } = require('playwright')); }
catch (e) {
  console.error('fail  browser preflight: playwright is not installed - run "npm install" (or set HUGIN_SKIP_BROWSER_TESTS=1)');
  process.exit(1);
}
let exe = '';
try { exe = chromium.executablePath(); } catch (e) {}
if (!exe || !fs.existsSync(exe)) {
  console.error('fail  browser preflight: Chromium is not installed - run "npx playwright install chromium" (or set HUGIN_SKIP_BROWSER_TESTS=1)');
  process.exit(1);
}
console.log('ok    browser preflight (Chromium available)');
