#!/usr/bin/env node
/* v9.697: data health - preset domains exist and inline SVG path data parses.
   Domain lookups use Google DNS-over-HTTPS so a filtered local resolver does not
   produce false failures. NXDOMAIN fails; a domain without an apex A/AAAA record
   is only a warning (the site can still live on a subdomain). */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src/js/main/05-resetOutputState.js');
const FILE = path.join(ROOT, 'Hugin.html');

function presetHosts() {
  const s = fs.readFileSync(SRC, 'utf8');
  const vals = [...new Set([...s.matchAll(/setPresetField\('dork-site','([^']+)'\)/g)].map((m) => m[1]))];
  const map = {};
  vals.forEach((v) => {
    const h = String(v).split('/')[0].trim().toLowerCase().replace(/^\.+/, '');
    if (!h || h.includes('*') || !h.includes('.') || h === 'example.com' || h === 'repository') return;
    (map[h] = map[h] || []).push(v);
  });
  return map;
}

async function doh(name, type) {
  const url = 'https://dns.google/resolve?name=' + encodeURIComponent(name) + '&type=' + type;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
    return await r.json();
  } catch (e) {
    return { error: String((e && e.message) || e) };
  }
}

async function checkHost(h) {
  const a = await doh(h, 'A');
  if (a.error) return { state: 'skip', detail: a.error };
  const ans = a.Answer || [];
  if (ans.some((x) => x.type === 1 || x.type === 28)) return { state: 'ok' };
  if (a.Status === 3) return { state: 'fail', detail: 'NXDOMAIN' };
  const a6 = await doh(h, 'AAAA');
  if (a6.error) return { state: 'skip', detail: a6.error };
  const ans6 = a6.Answer || [];
  if (ans6.some((x) => x.type === 1 || x.type === 28)) return { state: 'ok' };
  if (a6.Status === 3) return { state: 'fail', detail: 'NXDOMAIN' };
  return { state: 'warn', detail: 'no A/AAAA at apex (domain exists)' };
}

async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const j = i++;
      out[j] = await fn(items[j]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
  return out;
}

async function domainCheck() {
  const hosts = presetHosts();
  const names = Object.keys(hosts);
  const results = await pool(names, 10, async (h) => [h, await checkHost(h)]);
  let failed = 0, warned = 0, skipped = 0;
  results.forEach(([h, r]) => {
    if (r.state === 'fail') {
      failed++;
      console.error('FAIL  preset domain does not exist: ' + h + '  <- ' + hosts[h].join(', '));
    } else if (r.state === 'warn') warned++;
    else if (r.state === 'skip') skipped++;
  });
  if (failed) return 1;
  /* a silent skip used to hide a broken DNS path: too many skips is a failure, not a pass */
  if (skipped > 5 || skipped > names.length * 0.1) {
    console.error('FAIL  DNS unreliable: ' + skipped + '/' + names.length + ' preset hosts skipped (max 5 or 10%)');
    return 1;
  }
  console.log('ok    preset domains (' + names.length + ' hosts' +
    (skipped ? ', ' + skipped + ' skipped (no DNS access)' : '') +
    (warned ? ', ' + warned + ' without an apex address' : '') + ')');
  return 0;
}

async function svgCheck() {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    svg paths: skipped (playwright not installed)'); return 0; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  const errs = [];
  page.on('console', (m) => {
    if (m.type() === 'error' && /<path> attribute d|Expected number/i.test(m.text())) errs.push(m.text().slice(0, 180));
  });
  page.on('pageerror', (e) => {
    if (/<path> attribute d|Expected number/i.test(e.message)) errs.push(e.message.slice(0, 180));
  });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(2600);
  await page.evaluate(() => { const b = document.getElementById('od-bootscreen'); if (b) b.remove(); });
  /* walk every tab so icons rendered on demand are covered too */
  const tabs = await page.evaluate(() => [...document.querySelectorAll('#tab-list > li')].map((li) => li.getAttribute('onclick') || ''));
  for (const oc of tabs) {
    await page.evaluate((oc) => {
      const li = [...document.querySelectorAll('#tab-list > li')].find((x) => (x.getAttribute('onclick') || '') === oc);
      if (li) li.click();
    }, oc);
    await page.waitForTimeout(250);
  }
  await browser.close();
  if (errs.length) {
    console.error('fail  invalid inline SVG path data: ' + [...new Set(errs)].slice(0, 6).join(' | '));
    return 1;
  }
  console.log('ok    inline SVG path data parses');
  return 0;
}

(async () => {
  const codes = await Promise.all([domainCheck(), svgCheck()]);
  if (codes.some((c) => c)) process.exitCode = 1;
})();
