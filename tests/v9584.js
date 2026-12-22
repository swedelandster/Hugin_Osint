/* v9.584: a visible search button between lock and about opens the Ctrl+K palette. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    palette button: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  const order = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('.topbar-controls > *')].map((e) => e.id).filter(Boolean);
    return { ids, lock: ids.indexOf('od-lock-btn'), search: ids.indexOf('od-pal-open-btn'), aboutInFooter: !!document.querySelector('.site-footer #om-open-btn') };
  });
  if (!(order.lock >= 0 && order.search === order.lock + 1 && order.aboutInFooter)) {
    console.error('fail  search button is not right after lock (About now lives in the footer): ' + JSON.stringify(order)); process.exit(1);
  }
  await page.locator('#od-pal-open-btn').click();
  await page.waitForTimeout(350);
  const r = await page.evaluate(() => {
    const pal = document.getElementById('od-palette'), inp = document.getElementById('od-palette-input');
    return { open: !!pal && !pal.hidden, focused: document.activeElement === inp, items: document.querySelectorAll('#od-palette-list li').length };
  });
  await browser.close();
  if (!r.open || !r.focused || !r.items) { console.error('fail  search button did not open the command palette: ' + JSON.stringify(r)); process.exit(1); }
  console.log('ok    search button between lock and about opens the Ctrl+K palette');
})().catch((e) => { console.error(e); process.exit(1); });
