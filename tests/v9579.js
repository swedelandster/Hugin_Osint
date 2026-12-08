/* v9.579: every tab shows exactly one icon – CSS skin or inline SVG – and the
   language pass must not wipe the inline ones. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    tab icons: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  const rows = await page.evaluate(() => [...document.querySelectorAll('#tab-list li')].map((li) => {
    const inline = !!li.querySelector(':scope > svg');
    const be = getComputedStyle(li, '::before');
    const css = be.content !== 'none' && be.width !== 'auto';
    return { text: li.textContent.trim().slice(0, 24), inline, css, count: (inline ? 1 : 0) + (css ? 1 : 0) };
  }));
  await browser.close();
  const bad = rows.filter((r) => r.count !== 1);
  if (rows.length !== 12) { console.error('fail  tab icons: expected 12 tabs, got ' + rows.length); process.exit(1); }
  if (bad.length) { console.error('fail  tab icons: expected exactly one icon per tab: ' + JSON.stringify(bad)); process.exit(1); }
  console.log('ok    tab icons: exactly one icon on all 12 tabs');
})().catch((e) => { console.error(e); process.exit(1); });
