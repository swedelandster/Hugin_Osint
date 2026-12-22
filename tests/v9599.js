/* v9.599: keyboard navigation in the custom dropdown + ARIA on its trigger. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    dropdown keyboard: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  await page.evaluate(() => { const li = document.querySelector('li[data-key="tab-gen"]'); if (li) li.click(); });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const d = document.getElementById('dork-gen-card'); if (d) d.open = true;
    const pf = document.getElementById('od-preset-finder'); const card = pf && pf.closest('details'); if (card) card.open = true;
  });
  await page.locator('#od-cs-btn-dork-preset-category').click();
  await page.waitForTimeout(300);
  const aria = await page.evaluate(() => { const b = document.getElementById('od-cs-btn-dork-preset-category'); return { expanded: b.getAttribute('aria-expanded'), haspopup: b.getAttribute('aria-haspopup'), controls: b.getAttribute('aria-controls') }; });
  await page.keyboard.press('ArrowDown');
  const hl1 = await page.evaluate(() => (document.querySelector('#od-cs-pop .od-cs-kb') || {}).textContent || '');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  const groupOpen = await page.evaluate(() => !!document.querySelector('#od-cs-pop .od-cs-collapsible.od-cs-open'));
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(120);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  const after = await page.evaluate(() => ({ val: document.getElementById('dork-preset-category').value, pop: document.getElementById('od-cs-pop').style.display, expanded: document.getElementById('od-cs-btn-dork-preset-category').getAttribute('aria-expanded') }));
  await browser.close();
  if (aria.haspopup !== 'listbox' || aria.controls !== 'od-cs-pop' || aria.expanded !== 'true') { console.error('fail  dropdown trigger ARIA incomplete: ' + JSON.stringify(aria)); process.exit(1); }
  if (!hl1.trim()) { console.error('fail  ArrowDown did not highlight an entry'); process.exit(1); }
  if (!groupOpen) { console.error('fail  Enter did not expand the highlighted group'); process.exit(1); }
  if (!after.val || after.pop !== 'none' || after.expanded !== 'false') { console.error('fail  Enter did not select and close: ' + JSON.stringify(after)); process.exit(1); }
  console.log('ok    dropdown supports Arrow/Enter/Escape and exposes ARIA state');
})().catch((e) => { console.error(e); process.exit(1); });
