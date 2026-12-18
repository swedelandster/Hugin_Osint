/* v9.605: local geolocation lab – coordinate conversion, triangulation and KML/GPX export. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    geo lab: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  await page.evaluate(() => { try { odSwitchTab('geo-tab', document.querySelector('.main-tabs li[data-key="tab-geo"]')); } catch (e) { } const c = document.getElementById('geo-card-lab'); if (c) c.open = true; });
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => {
    const inp = document.getElementById('gt-lab-input');
    const rows = () => [...document.querySelectorAll('#gt-lab-out .od-lab-row')].map((x) => x.textContent.replace(/\s+/g, ' ').trim());
    inp.value = '55.6761, 12.5683'; inp.dispatchEvent(new Event('input', { bubbles: true }));
    const dec = rows();
    inp.value = 'u4pruydqqvj'; inp.dispatchEvent(new Event('input', { bubbles: true }));
    const gh = rows();
    inp.value = 'nonsense'; inp.dispatchEvent(new Event('input', { bubbles: true }));
    const bad = document.getElementById('gt-lab-out').textContent.trim();
    const a = document.getElementById('gt-tri-a'), b = document.getElementById('gt-tri-b');
    a.value = '55.6761, 12.5683, 45'; b.value = '55.7000, 12.6000, 315';
    a.dispatchEvent(new Event('input', { bubbles: true }));
    const tri = document.getElementById('gt-tri-out').textContent.replace(/\s+/g, ' ').trim();
    return { dec, gh, bad, tri };
  });
  await browser.close();
  if (!r.dec.some((x) => x.indexOf('UTM') === 0 && x.indexOf('33U') > 0) || !r.dec.some((x) => x.indexOf('Geohash') === 0 && x.indexOf('u3but') > 0)) { console.error('fail  decimal conversion wrong: ' + JSON.stringify(r.dec)); process.exit(1); }
  if (!r.gh.some((x) => x.indexOf('Decimal') === 0 && x.indexOf('57.649') > 0)) { console.error('fail  geohash conversion wrong: ' + JSON.stringify(r.gh)); process.exit(1); }
  if (r.bad.indexOf('Could not read') < 0) { console.error('fail  invalid input not handled: ' + r.bad); process.exit(1); }
  if (r.tri.indexOf('Crossing point') < 0 || r.tri.indexOf('km') < 0) { console.error('fail  triangulation did not produce a point: ' + r.tri); process.exit(1); }
  console.log('ok    geo lab converts coordinates, triangulates and rejects bad input');
})().catch((e) => { console.error(e); process.exit(1); });
