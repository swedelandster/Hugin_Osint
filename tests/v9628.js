/* v9.628: opening a right-column block in Images & Metadata must not push left-column blocks. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    images masonry: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  await page.evaluate(() => { const el = document.querySelector(`[onclick*="odSwitchTab('bc-img-tab'"]`); if (el) el.click(); });
  await page.waitForTimeout(800);
  const snap = () => page.evaluate(() => [...document.querySelectorAll('#bc-img-tab details.card')].map((c) => ({ id: c.id, x: Math.round(c.getBoundingClientRect().x), y: Math.round(c.getBoundingClientRect().y), h: Math.round(c.getBoundingClientRect().height) })));
  const before = await snap();
  const target = before.find((c) => c.x > 700 && c.h < 100);
  if (!target) { await browser.close(); console.error('fail  no collapsed right-column card found'); process.exit(1); }
  await page.evaluate((id) => { const el = document.getElementById(id); if (el) el.open = true; }, target.id);
  await page.waitForTimeout(900);
  const after = await snap();
  const expanded = after.find((a) => a.id === target.id);
  const leftMoved = before.filter((bf) => bf.x < 700 && bf.id).filter((bf) => { const af = after.find((a) => a.id === bf.id); return af && af.y !== bf.y; });
  await browser.close();
  if (!expanded || expanded.h <= target.h) { console.error('fail  right-column card did not expand'); process.exit(1); }
  if (leftMoved.length) { console.error('fail  left-column cards moved: ' + leftMoved.map((m) => m.id).join(', ')); process.exit(1); }
  console.log('ok    Images & Metadata columns are independent');
})().catch((e) => { console.error(e); process.exit(1); });
