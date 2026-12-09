/* v9.606: API results are de-duplicated and the EXIF input accepts batches. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    API dedupe/EXIF batch: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  const r = await page.evaluate(() => {
    rawApiItems = [
      { html: '<div>A</div>', searchableText: 'same result text' },
      { html: '<div>A</div>', searchableText: 'same result text' },
      { html: '<div>B</div>', searchableText: 'other result' }
    ];
    renderFilteredResults();
    const rendered = document.querySelectorAll('#api-results-container .api-item, #api-results-container > *').length;
    const exif = document.getElementById('od-exif-input');
    return { rendered, exifMultiple: !!(exif && exif.multiple), containerText: document.getElementById('api-results-container').textContent.slice(0, 80) };
  });
  await browser.close();
  if (!r.exifMultiple) { console.error('fail  EXIF input does not accept multiple files'); process.exit(1); }
  if (r.rendered > 2) { console.error('fail  API results were not de-duplicated: ' + JSON.stringify(r)); process.exit(1); }
  console.log('ok    API results are de-duplicated and EXIF accepts a batch');
})().catch((e) => { console.error(e); process.exit(1); });
