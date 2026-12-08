/* v9.580: Recently used preset chips carry their category colour and a red
   Delete Recently Used action clears the field. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    recent presets: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  const r = await page.evaluate(() => {
    localStorage.setItem('hugin_preset_recent_v1', JSON.stringify(['legal-curia', 'ds-datagouv']));
    window.odPresetFinderRender();
    const chips = () => [...document.querySelectorAll('#od-pf-recent .od-pf-chip[data-pf-val]')];
    const before = chips().map((e) => ({ v: e.getAttribute('data-pf-val'), color: e.style.color, border: e.style.borderColor }));
    const del = document.querySelector('#od-pf-recent [data-pf-clear-recents]');
    const delVisible = !!del;
    if (del) del.click();
    return { before, delVisible, after: chips().length, stored: localStorage.getItem('hugin_preset_recent_v1') };
  });
  await browser.close();
  const bad = r.before.filter((c) => !c.color || !c.border);
  if (r.before.length !== 2 || bad.length) { console.error('fail  recent preset chips missing category colours: ' + JSON.stringify(r)); process.exit(1); }
  if (!r.delVisible) { console.error('fail  Delete Recently Used button missing'); process.exit(1); }
  if (r.after !== 0 || r.stored !== '[]') { console.error('fail  Delete Recently Used did not clear recents: ' + JSON.stringify(r)); process.exit(1); }
  console.log('ok    recent preset chips are category-coloured and Delete Recently Used clears them');
})().catch((e) => { console.error(e); process.exit(1); });
