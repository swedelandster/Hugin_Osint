/* v9.639: optional Windows 7 style dock launches the existing tabs. */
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
    const icons = [...document.querySelectorAll('#od-desktop .od-desk-dock .od-desk-icon')];
    const dock = document.querySelector('#od-desktop .od-desk-dock');
    const out = {
      open: !document.getElementById('od-desktop').hidden,
      icons: icons.length,
      pressed: btn.getAttribute('aria-pressed'),
      hasStart: !!document.getElementById('od-desk-start-btn'),
      dockAtBottom: dock ? Math.abs(Math.round(dock.getBoundingClientRect().bottom) - innerHeight) <= 1 : false,
      allSymbols: icons.length > 0 && icons.every((b) => !!b.querySelector('svg'))
    };
    const img = icons.find((b) => /Images/i.test(b.getAttribute('data-label')));
    out.found = !!img;
    if (img) img.click();
    await sleep(400);
    out.desktopClosed = document.getElementById('od-desktop').hidden;
    out.imgActive = document.getElementById('bc-img-tab').classList.contains('active');
    return out;
  });
  await browser.close();
  const ok = !r.missing && r.open && r.icons >= 10 && r.pressed === 'true' && !r.hasStart && r.dockAtBottom && r.allSymbols && r.found && r.desktopClosed && r.imgActive && !errs.length;
  if (!ok) { console.error('fail  desktop mode: ' + JSON.stringify({ r, errs })); process.exit(1); }
  console.log('ok    desktop dock launches tabs (no start menu)');
})().catch((e) => { console.error(e); process.exit(1); });
