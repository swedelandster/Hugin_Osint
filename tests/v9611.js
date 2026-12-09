/* v9.611: every tab tooltip shows its real Alt shortcut. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    tab shortcuts: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  const rows = await page.evaluate(() => [...document.querySelectorAll('#tab-list li')].map((li) => {
    const m = (li.getAttribute('data-tip') || '').match(/Alt\+\d+/);
    return { text: li.textContent.trim().slice(0, 20), alt: m ? m[0] : '' };
  }));
  await browser.close();
  const missing = rows.filter((r) => !r.alt);
  if (missing.length) { console.error('fail  tabs without a shortcut tooltip: ' + JSON.stringify(missing)); process.exit(1); }
  const expected = ['Alt+1', 'Alt+2', 'Alt+3', 'Alt+4', 'Alt+5', 'Alt+6', 'Alt+7', 'Alt+8', 'Alt+9', 'Alt+10', 'Alt+11', 'Alt+12'];
  const wrong = rows.filter((r, i) => r.alt !== expected[i]);
  if (wrong.length) { console.error('fail  shortcut does not match tab order: ' + JSON.stringify(wrong)); process.exit(1); }
  console.log('ok    all 12 tabs show their real Alt shortcut');
})().catch((e) => { console.error(e); process.exit(1); });
