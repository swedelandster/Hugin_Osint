#!/usr/bin/env node
/* v9.505: engine liveness check.
   Usage: node tools/check-engines.js [--limit N] [--strict] [--concurrency N]
   Loads Hugin.html in Chromium (Playwright), requests every engine URL with a
   probe query, and reports OK / AUTH / MISSING / ERROR. Results are heuristic:
   many services block bots or need a login, which is reported as AUTH (401/403/429). */
'use strict';
const path = require('path');
const fs = require('fs');

function arg(name, def) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
}
const LIMIT = Number(arg('--limit', '0')) || 0;
const CONC = Math.max(1, Number(arg('--concurrency', '6')) || 6);
const STRICT = process.argv.includes('--strict');
const ROOT = path.resolve(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');

async function main() {
  if (!fs.existsSync(FILE)) { console.error('Hugin.html not found – run npm run build'); process.exit(2); }
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.error('Playwright is required: npm install'); process.exit(2); }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.goto('file://' + FILE);
  await page.waitForTimeout(1500);
  const engines = await page.evaluate(() => {
    window.odBootOverlayOn = false;
    var o = document.getElementById('od-bootscreen'); if (o) o.classList.remove('obc-on', 'obc-fade');
    return Array.from(document.querySelectorAll('#search-engine-list .engine-btn[data-engine]')).map(function (b) {
      var id = b.getAttribute('data-engine');
      var url = '';
      try { url = buildEngineUrl(id, 'example.com') || ''; } catch (e) { url = ''; }
      return { id: id, label: (b.textContent || '').trim(), url: url };
    });
  });
  await browser.close();

  const list = LIMIT ? engines.slice(0, LIMIT) : engines;
  const results = [];
  let idx = 0;
  async function worker() {
    while (idx < list.length) {
      const e = list[idx++];
      if (!e.url) { results.push({ ...e, state: 'EMPTY', status: 0, note: 'no URL' }); continue; }
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 12000);
      try {
        const r = await fetch(e.url, { redirect: 'follow', signal: ctrl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (Hugin engine check)' } });
        let state = 'OK';
        if (r.status === 401 || r.status === 403 || r.status === 429) state = 'AUTH';
        else if (r.status === 404 || r.status === 410) state = 'MISSING';
        else if (r.status >= 500) state = 'ERROR';
        results.push({ ...e, state: state, status: r.status });
        try { if (r.body) r.body.cancel(); } catch (e2) { }
      } catch (err) {
        results.push({ ...e, state: 'ERROR', status: 0, note: (err && err.message) || 'network' });
      } finally {
        clearTimeout(tid);
      }
    }
  }
  await Promise.all(Array.from({ length: CONC }, worker));
  const order = { MISSING: 0, ERROR: 1, AUTH: 2, EMPTY: 3, OK: 4 };
  results.sort((a, b) => (order[a.state] - order[b.state]) || a.id.localeCompare(b.id));
  const counts = {};
  results.forEach((r) => { counts[r.state] = (counts[r.state] || 0) + 1; });
  for (const r of results) {
    console.log(r.state.padEnd(8) + String(r.status || '').padStart(4) + '  ' + r.id.padEnd(18) + ' ' + r.url + (r.note ? '  (' + r.note + ')' : ''));
  }
  console.log('\n' + results.length + ' engines: ' + JSON.stringify(counts));
  const dead = (counts.MISSING || 0) + (counts.ERROR || 0) + (counts.EMPTY || 0);
  if (STRICT && dead) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(2); });
