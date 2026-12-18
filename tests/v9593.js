/* v9.593: case diff counts shared entries once, and the print report opens
   the existing report in a new window. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    case diff/print: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  await page.evaluate(() => {
    const now = new Date().toISOString();
    const mk = (id, title, finding, note) => ({ id, title, status: 'open', priority: 'normal', summary: '', owner: '', createdAt: now, updatedAt: now, notes: [{ id: 'n' + id, text: note, createdAt: now }], links: [], findings: [{ id: 'f' + id, title: finding, value: finding, description: '', source: 'web', url: 'https://' + finding, createdAt: now }], custody: [], snapshots: [], timeAttestations: [] });
    localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: [mk('c1', 'Alpha', 'alpha.example.com', 'shared note'), mk('c2', 'Beta', 'beta.example.com', 'shared note')], updatedAt: now }));
  });
  await page.reload();
  await page.waitForTimeout(5500);
  await page.evaluate(() => { try { odSwitchTab('case-tab', document.querySelector('.main-tabs li[data-case-tab]')); } catch (e) { } });
  await page.waitForTimeout(600);
  await page.click('button[onclick="huginCaseDiff()"]');
  await page.waitForTimeout(250);
  await page.click('#hc-diff-run');
  await page.waitForTimeout(250);
  const diff = await page.evaluate(() => ({ summary: (document.querySelector('.hc-diff-sum') || {}).textContent || '', rows: [...document.querySelectorAll('.hc-diff-row')].map((e) => e.className) }));
  await page.evaluate(() => { const o = document.getElementById('hc-diff-overlay'); if (o) o.remove(); });
  await page.locator('[data-hc-id]').first().click();
  await page.waitForTimeout(300);
  const popupP = page.waitForEvent('popup', { timeout: 8000 }).catch(() => null);
  await page.click('button[onclick="huginCasePrintReport()"]');
  const pop = await popupP;
  let print = null;
  if (pop) { await pop.waitForLoadState(); await pop.waitForTimeout(300); print = await pop.evaluate(() => ({ title: document.title, rows: document.querySelectorAll('tr').length, h2: [...document.querySelectorAll('h2')].map((e) => e.textContent).slice(0, 2) })); }
  await browser.close();
  if (!/1 only in B · 1 only in A · 1 shared/.test(diff.summary)) { console.error('fail  diff counts wrong: ' + JSON.stringify(diff)); process.exit(1); }
  if (diff.rows.filter((r) => r.indexOf('del') >= 0).length !== 1) { console.error('fail  shared entry appears as deleted: ' + JSON.stringify(diff.rows)); process.exit(1); }
  if (!print || print.title !== 'Alpha' || !print.rows) { console.error('fail  print report did not open: ' + JSON.stringify(print)); process.exit(1); }
  console.log('ok    case diff counts shared entries once and print report opens');
})().catch((e) => { console.error(e); process.exit(1); });
