/* v9.591: case list colours follow priority – low neutral, normal green,
   high red and urgent blinking red. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    case priority colours: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  await page.evaluate(() => {
    const now = new Date().toISOString();
    localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: ['low', 'normal', 'high', 'urgent'].map((pr) => ({ id: 'case_' + pr, title: pr + ' case', status: 'open', priority: pr, summary: '', owner: '', createdAt: now, updatedAt: now, notes: [], links: [], findings: [], custody: [], snapshots: [], timeAttestations: [] })), updatedAt: now }));
  });
  await page.reload();
  await page.waitForTimeout(5500);
  await page.evaluate(() => { try { odSwitchTab('case-tab', document.querySelector('.main-tabs li[data-case-tab]')); } catch (e) { } });
  await page.waitForTimeout(600);
  const rows = await page.evaluate(() => [...document.querySelectorAll('#hc-list .hc-case-item')].map((e) => {
    const s = getComputedStyle(e);
    return { cls: e.className, border: s.borderColor, anim: s.animationName };
  }));
  await browser.close();
  const by = (k) => rows.find((r) => r.cls.indexOf('hc-prio-' + k) >= 0) || {};
  if (!by('low').cls) { console.error('fail  low priority lost its neutral style: ' + JSON.stringify(rows)); process.exit(1); }
  if (!/34, 197, 94/.test(by('normal').border || '')) { console.error('fail  normal priority is not green: ' + JSON.stringify(by('normal'))); process.exit(1); }
  if (!/239, 68, 68/.test(by('high').border || '')) { console.error('fail  high priority is not red: ' + JSON.stringify(by('high'))); process.exit(1); }
  if (by('urgent').anim !== 'hcPrioBlink') { console.error('fail  urgent priority does not blink: ' + JSON.stringify(by('urgent'))); process.exit(1); }
  console.log('ok    case priorities: low neutral, normal green, high red, urgent blinking');
})().catch((e) => { console.error(e); process.exit(1); });
