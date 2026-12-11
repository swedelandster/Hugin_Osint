/* v9.637: optional Windows 7 style desktop launches the existing tabs. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    desktop mode: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  const r = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const btn = document.getElementById('od-desktop-toggle');
    if (!btn) return { missing: true };
    btn.click(); await sleep(250);
    const out = {
      open: !document.getElementById('od-desktop').hidden,
      icons: document.querySelectorAll('#od-desktop .od-desk-icon').length,
      pressed: btn.getAttribute('aria-pressed')
    };
    document.getElementById('od-desk-start-btn').click(); await sleep(100);
    const q = document.getElementById('od-desk-start-q');
    q.value = 'image'; q.dispatchEvent(new Event('input', { bubbles: true }));
    out.filtered = [...document.querySelectorAll('#od-desktop .od-desk-start-item')].filter((b) => b.style.display !== 'none').length;
    const item = [...document.querySelectorAll('#od-desktop .od-desk-start-item')].find((b) => /Images/i.test(b.textContent) && b.style.display !== 'none');
    out.found = !!item;
    if (item) item.click();
    await sleep(400);
    out.desktopClosed = document.getElementById('od-desktop').hidden;
    out.imgActive = document.getElementById('bc-img-tab').classList.contains('active');
    return out;
  });
  await browser.close();
  const ok = !r.missing && r.open && r.icons >= 10 && r.pressed === 'true' && r.filtered >= 1 && r.found && r.desktopClosed && r.imgActive && !errs.length;
  if (!ok) { console.error('fail  desktop mode: ' + JSON.stringify({ r, errs })); process.exit(1); }
  console.log('ok    desktop mode launches tabs and filters the start menu');
})().catch((e) => { console.error(e); process.exit(1); });
