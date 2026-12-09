/* v9.600: compact density via the Ctrl+K palette. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    density: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  const before = await page.evaluate(() => ({ density: document.documentElement.getAttribute('data-density'), pad: getComputedStyle(document.querySelector('.card')).padding }));
  await page.keyboard.press('Control+k');
  await page.waitForTimeout(350);
  await page.evaluate(() => { const inp = document.getElementById('od-palette-input'); inp.value = 'density'; inp.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(250);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(350);
  const after = await page.evaluate(() => ({ density: document.documentElement.getAttribute('data-density'), stored: localStorage.getItem('od-density'), pad: getComputedStyle(document.querySelector('.card')).padding }));
  await page.reload();
  await page.waitForTimeout(5000);
  const reload = await page.evaluate(() => document.documentElement.getAttribute('data-density'));
  await browser.close();
  if (before.density !== 'comfortable') { console.error('fail  density did not start comfortable: ' + JSON.stringify(before)); process.exit(1); }
  if (after.density !== 'compact' || after.stored !== 'compact' || after.pad === before.pad) { console.error('fail  density toggle did not apply: ' + JSON.stringify({ before, after })); process.exit(1); }
  if (reload !== 'compact') { console.error('fail  density did not persist: ' + reload); process.exit(1); }
  console.log('ok    compact density applies from the palette and persists');
})().catch((e) => { console.error(e); process.exit(1); });
