/* v9.618: source-type dot in preset results and the Claim check panel. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    claim check: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  const r = await page.evaluate(() => {
    const inp = document.getElementById('od-pf-search');
    inp.value = 'curia'; inp.dispatchEvent(new Event('input', { bubbles: true }));
    const dot = document.querySelector('#od-pf-results .od-pf-type');
    odClaimCheck('Belgrade radio station 1999');
    const panel = document.getElementById('od-claim-panel');
    const sets = [...document.querySelectorAll('#od-claim-out .od-claim-set')];
    const first = sets[0] && sets[0].querySelector('.od-claim-link span');
    return {
      dot: dot ? { title: dot.title, color: getComputedStyle(dot).backgroundColor } : null,
      open: !panel.hidden,
      setTitles: sets.map((s) => s.querySelector('h4').textContent),
      linkCount: document.querySelectorAll('#od-claim-out .od-claim-link').length,
      query: first ? first.textContent : ''
    };
  });
  await browser.close();
  if (!r.dot || r.dot.title !== 'Registry/Court' || r.dot.color !== 'rgb(167, 139, 250)') { console.error('fail  source-type dot missing or wrong: ' + JSON.stringify(r.dot)); process.exit(1); }
  if (!r.open || r.setTitles.join('|') !== 'Official sources|Independent sources') { console.error('fail  claim panel did not open with both source sets: ' + JSON.stringify(r)); process.exit(1); }
  if (r.linkCount < 8) { console.error('fail  claim panel has too few source links: ' + r.linkCount); process.exit(1); }
  if (r.query.indexOf('site:courtlistener.com') < 0 || r.query.indexOf('"Belgrade radio station 1999"') < 0) { console.error('fail  claim query is malformed: ' + r.query); process.exit(1); }
  console.log('ok    source-type dots and Claim check work');
})().catch((e) => { console.error(e); process.exit(1); });
