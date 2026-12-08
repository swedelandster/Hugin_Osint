/* v9.581: no icon-only blocks – every card with an icon must also render a
   title or body text (the English-only pass left some tool groups empty). */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    empty blocks: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  const empty = await page.evaluate(() => {
    const out = [];
    const clean = (el) => {
      const c = el.cloneNode(true);
      c.querySelectorAll('svg,.od-blk-ic,.odicon,.od-ui-ic,.od-sum-count,.badge,.od-pin-btn,button,input,select,textarea').forEach((x) => x.remove());
      return (c.textContent || '').replace(/\s+/g, ' ').trim();
    };
    document.querySelectorAll('.card, details').forEach((el) => {
      if (el.closest('#om-modal') || el.closest('.modal')) return;
      if (!el.querySelector('svg,.od-blk-ic,.odicon')) return;
      if (!clean(el)) out.push({ tag: el.tagName, id: el.id || '', cls: String(el.className).slice(0, 60) });
    });
    return out;
  });
  await browser.close();
  if (empty.length) { console.error('fail  icon-only blocks with no title or body: ' + JSON.stringify(empty)); process.exit(1); }
  console.log('ok    every icon block has a title or body');
})().catch((e) => { console.error(e); process.exit(1); });
