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
      deskTip: btn.getAttribute('data-tip') === 'Hugin OS style' && btn.classList.contains('has-tip'),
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
    out.modColors = win ? new Set([...win.querySelectorAll('.od-desk-mod')].map((m) => m.style.getPropertyValue('--c').trim())).size : 0;
    const grip = win ? win.querySelector('[data-win-grip]') : null;
    out.grip = !!grip;
    if (grip) {
      const gr = grip.getBoundingClientRect();
      const wr = win.getBoundingClientRect();
      grip.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: gr.left + 5, clientY: gr.top + 5, pointerId: 1 }));
      document.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: gr.left + 85, clientY: gr.top + 65, pointerId: 1 }));
      document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
      out.resized = win.getBoundingClientRect().width > wr.width + 40;
    }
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

    /* drag a block out to the desktop, open it, then bin it */
    const wall = document.querySelector('#od-desktop .od-desk-wall');
    const bin = document.getElementById('od-desk-bin');
    out.bin = !!bin;
    const dt = new DataTransfer();
    dt.setData('application/x-od-block', JSON.stringify({ tab: 'bc-img-tab', label: 'PDF metadata inspector', color: '#22d3ee' }));
    wall.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, clientX: 420, clientY: 300, dataTransfer: dt }));
    await sleep(220);
    out.shortcutAdded = !!document.querySelector('#od-desktop .od-desk-shortcut');
    out.shortcutStored = (localStorage.getItem('hugin_desk_shortcuts_v1') || '').indexOf('PDF metadata inspector') >= 0;
    const sc = document.querySelector('#od-desktop .od-desk-shortcut');
    if (sc) {
      const sr0 = sc.getBoundingClientRect();
      sc.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 20, clientX: sr0.left + 15, clientY: sr0.top + 15 }));
      sc.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 20, clientX: sr0.left + 15, clientY: sr0.top + 15 }));
      await sleep(450);
      out.shortcutOpened = !!document.querySelector('#od-desktop .od-desk-win-block');
      out.shortcutRemovedTab = !document.querySelector('#bc-img-tab #od-pdfmeta-card');
      const br = bin.getBoundingClientRect();
      const sr = sc.getBoundingClientRect();
      sc.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 21, clientX: sr.left + 15, clientY: sr.top + 15 }));
      sc.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 21, clientX: br.left + br.width / 2, clientY: br.top + br.height / 2 }));
      out.binOver = bin.classList.contains('over');
      sc.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 21, clientX: br.left + br.width / 2, clientY: br.top + br.height / 2 }));
      await sleep(380);
      out.binShortcutGone = !document.querySelector('#od-desktop .od-desk-shortcut');
      out.binClosedWindow = !document.querySelector('#od-desktop .od-desk-win-block');
      out.binRestored = !!document.querySelector('#bc-img-tab #od-pdfmeta-card');
    }

    /* a whole window dragged to the bin must restore its module too */
    const dt2 = new DataTransfer();
    dt2.setData('application/x-od-block', JSON.stringify({ tab: 'bc-net-tab', label: 'CVE Lookup', color: '#f87171' }));
    wall.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, clientX: 620, clientY: 300, dataTransfer: dt2 }));
    await sleep(220);
    const sc2 = document.querySelector('#od-desktop .od-desk-shortcut');
    if (sc2) {
      const sr2 = sc2.getBoundingClientRect();
      sc2.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 23, clientX: sr2.left + 15, clientY: sr2.top + 15 }));
      sc2.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 23, clientX: sr2.left + 15, clientY: sr2.top + 15 }));
      await sleep(450);
      const bw = document.querySelector('#od-desktop .od-desk-win-block');
      out.windowToBinOpen = !!bw;
      if (bw) {
        const br = bin.getBoundingClientRect();
        const bar = bw.querySelector('.od-desk-win-bar');
        const wr = bw.getBoundingClientRect();
        bar.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 22, clientX: wr.left + 100, clientY: wr.top + 12 }));
        document.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 22, clientX: br.left + br.width / 2, clientY: br.top + br.height / 2 }));
        document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 22, clientX: br.left + br.width / 2, clientY: br.top + br.height / 2 }));
        await sleep(380);
      }
      out.windowToBinRestored = !!document.querySelector('#bc-net-tab #od-cve-card') && !document.querySelector('#od-desktop .od-desk-win-block');
    }

    /* internal navigation must stay in the shell */
    window.skiftFane('geo-tab');
    await sleep(400);
    out.geoWindow = !!document.getElementById('od-win-geo-tab');
    out.stillOpen = !document.getElementById('od-desktop').hidden;
    return out;
  });
  await browser.close();
  const ok = !r.missing && r.open && r.icons >= 10 && r.deskTip && r.pressed === 'true' && !r.hasStart && r.dockAtBottom && r.allSymbols && r.allTips && r.found && r.winOpen && r.modCount >= 3 && r.modColors >= 5 && r.grip && r.resized && r.foundPdf && r.blockWinOpen && r.removedFromTab && r.restored && r.bin && r.shortcutAdded && r.shortcutStored && r.shortcutOpened && r.shortcutRemovedTab && r.binOver && r.binShortcutGone && r.binClosedWindow && r.binRestored && r.windowToBinOpen && r.windowToBinRestored && r.geoWindow && r.stillOpen && !errs.length;
  if (!ok) { console.error('fail  desktop mode: ' + JSON.stringify({ r, errs })); process.exit(1); }
  console.log('ok    desktop dock launches tabs (no start menu)');
})().catch((e) => { console.error(e); process.exit(1); });
