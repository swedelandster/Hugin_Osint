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
      dockAtBottom: (() => {
        if (!dock) return false;
        const d = dock.getBoundingClientRect();
        return innerHeight - d.bottom <= 40 && Math.abs((d.left + d.right) / 2 - innerWidth / 2) <= 2;
      })(),
      allSymbols: icons.length > 0 && icons.every((b) => !!b.querySelector('svg')),
      allTips: icons.length > 0 && icons.every((b) => b.classList.contains('has-tip') && (b.getAttribute('data-tip') || '').length > 10)
    };
    const img = icons.find((b) => /Images/i.test(b.getAttribute('data-label')));
    out.found = !!img;
    if (img) img.click();
    await sleep(400);
    const win = document.querySelector('#od-desktop .od-desk-win');
    out.winOpen = !!win;
    out.winTitle = win ? (win.querySelector('.od-desk-win-title') || {}).textContent : '';
    out.modCount = win ? win.querySelectorAll('.od-desk-mod').length : 0;
    out.tabNotYet = !document.getElementById('bc-img-tab').classList.contains('active');
    const mods = win ? [...win.querySelectorAll('.od-desk-mod')] : [];
    const pdfMod = mods.find((m) => /PDF metadata/i.test(m.textContent));
    out.foundPdf = !!pdfMod;
    if (pdfMod) pdfMod.click();
    await sleep(500);
    out.blockWinOpen = !!document.querySelector('#od-desktop .od-desk-win-content #od-pdfmeta-card');
    out.removedFromTab = !document.querySelector('#bc-img-tab #od-pdfmeta-card');
    const wins2 = [...document.querySelectorAll('#od-desktop .od-desk-win')];
    const blockWin = wins2[wins2.length - 1];
    const closeBtn = blockWin ? blockWin.querySelector('[data-win-close]') : null;
    if (closeBtn) closeBtn.click();
    await sleep(400);
    out.restored = !!document.querySelector('#bc-img-tab #od-pdfmeta-card');
    return out;
  });
  await browser.close();
  const ok = !r.missing && r.open && r.icons >= 10 && r.pressed === 'true' && !r.hasStart && r.dockAtBottom && r.allSymbols && r.allTips && r.found && r.winOpen && r.modCount >= 3 && r.tabNotYet && r.foundPdf && r.blockWinOpen && r.removedFromTab && r.restored && !errs.length;
  if (!ok) { console.error('fail  desktop mode: ' + JSON.stringify({ r, errs })); process.exit(1); }
  console.log('ok    desktop dock launches tabs (no start menu)');
})().catch((e) => { console.error(e); process.exit(1); });
