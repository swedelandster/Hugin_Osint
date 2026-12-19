/* v9.597: timeline export (CSV/ICS) and duplicate detection across cases. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    timeline/duplicates: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  await page.evaluate(() => {
    const now = new Date().toISOString();
    const mk = (id, title, f) => ({ id, title, status: 'open', priority: 'normal', summary: '', owner: '', createdAt: now, updatedAt: now, notes: [{ id: 'n' + id, text: 'shared note', createdAt: now }], links: [], findings: [{ id: 'f' + id, title: f, value: f, description: '', source: 'web', url: '', createdAt: now }], custody: [], snapshots: [], timeAttestations: [] });
    localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: [mk('c1', 'Alpha', 'shared.example.com'), mk('c2', 'Beta', 'shared.example.com')], updatedAt: now }));
  });
  await page.reload();
  await page.waitForTimeout(5500);
  await page.evaluate(() => { try { odSwitchTab('case-tab', document.querySelector('.main-tabs li[data-case-tab]')); } catch (e) { } });
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    const hub = document.getElementById('od-hub-case-track'); if (hub) hub.open = true;
    const tab = document.querySelector('#od-hub-case-track .od-hub-tab[aria-controls="od-hub-case-track-panel-0"]'); if (tab) tab.click();
    const c = document.getElementById('od-case-timeline-card'); if (c) c.open = true;
  });
  const downloads = [];
  page.on('download', (d) => downloads.push(d.suggestedFilename()));
  await page.click('button[onclick="odTimelineExport(\'csv\')"]', { force: true });
  await page.waitForTimeout(600);
  await page.click('button[onclick="odTimelineExport(\'ics\')"]', { force: true });
  await page.waitForTimeout(600);
  await page.click('button[onclick="huginCaseDuplicates()"]');
  await page.waitForTimeout(300);
  const dupes = await page.evaluate(() => [...document.querySelectorAll('.hc-dup-row')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
  await browser.close();
  if (downloads.indexOf('hugin-timeline.csv') < 0 || downloads.indexOf('hugin-timeline.ics') < 0) { console.error('fail  timeline export missing: ' + JSON.stringify(downloads)); process.exit(1); }
  if (!dupes.some((d) => d.indexOf('shared.example.com') >= 0 && d.indexOf('Alpha') >= 0 && d.indexOf('Beta') >= 0)) { console.error('fail  duplicate finder did not report the shared finding: ' + JSON.stringify(dupes)); process.exit(1); }
  console.log('ok    timeline exports CSV/ICS and duplicates across cases are found');
})().catch((e) => { console.error(e); process.exit(1); });
