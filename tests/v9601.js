/* v9.601: Check in cases is available from tool output and keeps the panel open. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    cross-check from output: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  await page.evaluate(() => {
    const now = new Date().toISOString();
    localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: [{ id: 'c1', title: 'Alpha', status: 'open', priority: 'normal', summary: 'evil.example.com', owner: '', createdAt: now, updatedAt: now, notes: [], links: [], findings: [], custody: [], snapshots: [], timeAttestations: [] }], updatedAt: now }));
  });
  await page.reload();
  await page.waitForTimeout(5000);
  const r = await page.evaluate(async () => {
    const pre = document.createElement('pre');
    pre.id = 'demo-out'; pre.textContent = 'evil.example.com was seen in a log';
    document.body.appendChild(pre);
    await new Promise((x) => setTimeout(x, 800));
    const row = pre.previousElementSibling;
    const cross = row && row.querySelector('.od-case-cross-btn');
    if (!cross) return { cross: false };
    cross.click();
    await new Promise((x) => setTimeout(x, 150));
    const panel = document.getElementById('od-cc-panel');
    return { cross: true, open: !panel.hidden, hits: [...document.querySelectorAll('#od-cc-results [data-cc-open]')].map((e) => e.textContent.trim()) };
  });
  await browser.close();
  if (!r.cross) { console.error('fail  no Check in cases button in the tool output row'); process.exit(1); }
  if (!r.open) { console.error('fail  cross-check panel closed immediately after opening'); process.exit(1); }
  if (!r.hits.some((h) => h.indexOf('Alpha') >= 0)) { console.error('fail  cross-check found no case match: ' + JSON.stringify(r.hits)); process.exit(1); }
  console.log('ok    Check in cases works from tool output and keeps the panel open');
})().catch((e) => { console.error(e); process.exit(1); });
