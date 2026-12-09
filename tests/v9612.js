/* v9.612: the notepad never reopens after reload (content is still kept),
   and the Watchlist heading has only one icon. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    notepad reload: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  await page.evaluate(() => {
    localStorage.setItem('od-memo-v1', JSON.stringify({ items: [{ text: 'keep me', done: false }], text: 'saved text', open: true, min: true, x: 0, y: 0, status: 'memo-status-idle' }));
  });
  await page.reload();
  await page.waitForTimeout(5000);
  const r = await page.evaluate(() => {
    const panel = document.getElementById('od-memo-panel');
    const watch = document.getElementById('od-watch-card');
    const sum = watch && watch.querySelector('summary');
    return {
      memoOpen: panel ? !panel.hidden : null,
      items: [...document.querySelectorAll('#od-memo-list li')].map((e) => e.textContent.trim()),
      text: (document.getElementById('od-memo-text') || {}).value,
      watchText: sum ? sum.textContent.replace(/\s+/g, ' ').trim() : '',
      watchSvgs: sum ? sum.querySelectorAll(':scope > svg.od-blk-ic').length : 0
    };
  });
  await browser.close();
  if (r.memoOpen !== false) { console.error('fail  notepad reopened after reload: ' + JSON.stringify(r)); process.exit(1); }
  if (!r.items.some((x) => x.indexOf('keep me') >= 0) || r.text !== 'saved text') { console.error('fail  notepad content was lost: ' + JSON.stringify(r)); process.exit(1); }
  if (r.watchSvgs !== 1 || r.watchText.indexOf('◉') >= 0) { console.error('fail  Watchlist heading still has a double icon: ' + JSON.stringify(r)); process.exit(1); }
  console.log('ok    notepad stays closed after reload and Watchlist has one icon');
})().catch((e) => { console.error(e); process.exit(1); });
