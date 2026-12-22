/* v9.609: card open state is consistent and remembered per tab. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    card state: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(6000);
  await page.evaluate(() => { const li = document.querySelector('li[data-key="tab-gen"]'); if (li) li.click(); });
  await page.waitForTimeout(400);
  const first = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('#generator-tab details.card')].filter((c) => c.getBoundingClientRect().height > 0);
    return { count: cards.length, firstOpen: !!(cards[0] && cards[0].open) };
  });
  await page.locator('#dork-gen-card > summary').click();
  await page.waitForTimeout(300);
  const stored = await page.evaluate(() => localStorage.getItem('od-card-state-v1'));
  await page.reload();
  await page.waitForTimeout(6000);
  const after = await page.evaluate(() => {
    const c = document.getElementById('dork-gen-card');
    return c ? c.open : null;
  });
  await browser.close();
  if (!first.count || !first.firstOpen) { console.error('fail  first card does not open by default: ' + JSON.stringify(first)); process.exit(1); }
  if (!stored || stored.indexOf('"generator-tab:dork-gen-card":false') < 0) { console.error('fail  card state not stored: ' + stored); process.exit(1); }
  if (after !== false) { console.error('fail  closed card reopened after reload'); process.exit(1); }
  console.log('ok    card open state is consistent and remembered per tab');
})().catch((e) => { console.error(e); process.exit(1); });
