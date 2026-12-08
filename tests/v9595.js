/* v9.595: preset type tags filter the preset finder. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    preset tags: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  const r = await page.evaluate(() => {
    const box = document.getElementById('od-pf-tags');
    const tags = [...box.querySelectorAll('[data-pf-tag]')].map((b) => b.getAttribute('data-pf-tag'));
    const cats = () => [...document.querySelectorAll('#od-pf-results .od-pf-item .od-pf-cat')].map((e) => e.textContent.trim());
    box.querySelector('[data-pf-tag="court"]').click();
    const court = cats();
    box.querySelector('[data-pf-tag="satellite"]').click();
    const both = cats();
    box.querySelector('[data-pf-tag="court"]').click();
    box.querySelector('[data-pf-tag="satellite"]').click();
    return { tags, court, both };
  });
  await browser.close();
  if (r.tags.indexOf('court') < 0 || r.tags.indexOf('satellite') < 0) { console.error('fail  tag chips missing: ' + JSON.stringify(r.tags)); process.exit(1); }
  if (!r.court.length || r.court.some((c) => c !== 'Company registries & legal')) { console.error('fail  court tag did not filter to legal: ' + JSON.stringify(r.court.slice(0, 5))); process.exit(1); }
  if (r.both.length <= r.court.length) { console.error('fail  adding satellite tag did not broaden results'); process.exit(1); }
  console.log('ok    preset type tags filter by category');
})().catch((e) => { console.error(e); process.exit(1); });
