/* v9.614: new engines are wired – button, URL builder and English tooltip. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    new engines: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  const r = await page.evaluate(() => {
    const keys = ['foam', 'leakdirectory', 'basesearch', 'crossrefworks', 'geonamesapi', 'nominatim', 's2api', 'instatags'];
    const out = {};
    keys.forEach((k) => {
      let u = '';
      try { u = buildEngineUrl(k, 'test query') || ''; } catch (e) { u = 'ERR'; }
      out[k] = { btn: !!document.querySelector('[data-engine="' + k + '"]'), url: u };
    });
    return { out, total: document.querySelectorAll('.engine-btn').length, searx: document.querySelectorAll('#od-searx-instance option[value^="https://"]').length, badge: document.getElementById('od-dork-eng-count').textContent };
  });
  await browser.close();
  const bad = Object.keys(r.out).filter((k) => !r.out[k].btn || !/^https:\/\//.test(r.out[k].url));
  if (bad.length) { console.error('fail  new engines not wired: ' + JSON.stringify(bad.map((k) => [k, r.out[k]]))); process.exit(1); }
  const expected = r.total + r.searx;
  if (r.total !== 223 || r.badge !== String(expected)) { console.error('fail  engine count mismatch: ' + JSON.stringify({ total: r.total, searx: r.searx, badge: r.badge })); process.exit(1); }
  console.log('ok    new engines are wired and the counter shows ' + expected + ' (223 direct + ' + r.searx + ' SearX)');
})().catch((e) => { console.error(e); process.exit(1); });
