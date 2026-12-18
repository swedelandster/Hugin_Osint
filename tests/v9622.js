/* v9.622: all tooltips use the app's has-tip/data-tip style; no native system title tooltips. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    unified tooltips: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  for (const t of ['generator-tab', 'geo-tab', 'bc-net-tab', 'bc-id-tab', 'api-tab', 'tools-tab', 'er-map-tab', 'case-tab', 'ai-tab']) {
    await page.evaluate((id) => { const el = document.querySelector(`[onclick*="odSwitchTab('${id}'"]`); if (el) el.click(); const r = document.getElementById(id) || document; r.querySelectorAll('details').forEach(d => d.open = true); }, t);
    await page.waitForTimeout(450);
  }
  await page.waitForTimeout(500);
  const r = await page.evaluate(() => {
    const native = [...document.querySelectorAll('[title]')].filter(e => !/^(IFRAME|TITLE|SCRIPT|STYLE|LINK|META)$/.test(e.tagName));
    const ids = ['od-sandbox-toggle', 'od-pf-fav', 'hc-undo', 'er-eng-cy', 'od-ui-mode'];
    const conv = ids.map(id => { const e = document.getElementById(id); return e ? { id, title: e.getAttribute('title'), tip: !!e.getAttribute('data-tip'), has: e.classList.contains('has-tip') } : { id, missing: true }; });
    return { native: native.length, conv };
  });
  await browser.close();
  const badConv = r.conv.filter(c => c.missing || c.title !== null || !c.tip || !c.has);
  if (r.native !== 0 || badConv.length) { console.error('fail  tooltips not unified: ' + JSON.stringify({ native: r.native, badConv })); process.exit(1); }
  console.log('ok    all tooltips use the app style (no native system titles)');
})().catch((e) => { console.error(e); process.exit(1); });
