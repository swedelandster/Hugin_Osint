/* v9.639: optional Windows 7 style dock launches the existing tabs.
   v9.657 adds Win7 dialogs; v9.659 adds Aero Snap, window switcher,
   notification centre and desktop widgets; v9.660 re-skins module content
   as native Win7 applications; v9.661 turns the dock into a taskbar with a
   Start menu, app search, running-window buttons and a clock/calendar;
   v9.662 adds Hugin OS 0.1: window shortcuts and system menu, session
   restore, lock screen, tray status and desktop selection/arranging. */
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
      dockClean: !document.getElementById('od-desk-start-btn') && !document.getElementById('od-desk-net') &&
        !document.getElementById('od-desk-vol') && !document.getElementById('od-desk-clock'),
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
    out.winGlass50 = win ? /0\.5\b/.test(getComputedStyle(win).backgroundImage) : false;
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
    /* v9.660: module content is re-skinned to Win7 application chrome */
    const skinWin = document.querySelector('#od-desktop .od-desk-win-block');
    const skinBody = skinWin.querySelector('.od-desk-win-body');
    const skinCard = skinWin.querySelector('.card');
    const skinCss = (el) => (el ? getComputedStyle(el) : null);
    out.skinLight = !!skinCard && skinCss(skinCard).backgroundColor === 'rgb(255, 255, 255)' &&
      skinCss(skinBody).color === 'rgb(27, 42, 58)';
    out.skinSegoe = !!skinCard && /Segoe UI/i.test(skinCss(skinCard.querySelector('h3') || skinCard).fontFamily);
    const skinBtn = skinWin.querySelector('.btn');
    out.skinButton = !!skinBtn && /linear-gradient/.test(skinCss(skinBtn).backgroundImage) &&
      /rgb\(23, 41, 58\)|rgb\(255, 255, 255\)/.test(skinCss(skinBtn).color);
    out.skinScheme = skinCss(skinBody).colorScheme === 'light';
    out.skinSummary = (() => {
      const sum = skinWin.querySelector('details.card > summary');
      if (!sum) return false;
      const cs = skinCss(sum);
      return /linear-gradient/.test(cs.backgroundImage) && cs.color === 'rgb(29, 58, 87)';
    })();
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

    /* right-click the desktop: create a category, move a shortcut in and open it */
    wall.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 1150, clientY: 700 }));
    await sleep(180);
    const ctx = document.getElementById('od-desk-ctx');
    out.ctxMenu = !!ctx && !ctx.hidden && /New category\/folder/.test(ctx.textContent);
    if (ctx && !ctx.hidden) ctx.querySelector('button').click();
    await sleep(220);
    const renameInput = document.querySelector('#od-desktop .od-desk-folder-rename');
    out.folderRename = !!renameInput;
    if (renameInput) {
      renameInput.value = 'Test category';
      renameInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }
    await sleep(220);
    out.folderCreated = !!document.querySelector('#od-desktop .od-desk-folder') &&
      (localStorage.getItem('hugin_desk_folders_v1') || '').indexOf('Test category') >= 0;

    const dt3 = new DataTransfer();
    dt3.setData('application/x-od-block', JSON.stringify({ tab: 'bc-img-tab', label: 'PDF metadata inspector', color: '#22d3ee' }));
    wall.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, clientX: 1000, clientY: 250, dataTransfer: dt3 }));
    await sleep(220);
    const sc3 = [...document.querySelectorAll('#od-desktop .od-desk-shortcut')]
      .find((el) => /PDF metadata inspector/.test(el.textContent));
    const folderEl = document.querySelector('#od-desktop .od-desk-folder');
    if (sc3 && folderEl) {
      const fr = folderEl.getBoundingClientRect();
      const sr3 = sc3.getBoundingClientRect();
      sc3.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 31, clientX: sr3.left + 15, clientY: sr3.top + 15 }));
      sc3.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 31, clientX: fr.left + 40, clientY: fr.top + 40 }));
      sc3.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 31, clientX: fr.left + 40, clientY: fr.top + 40 }));
      await sleep(260);
    }
    const pdfShortcutLeft = [...document.querySelectorAll('#od-desktop .od-desk-shortcut')]
      .some((el) => /PDF metadata inspector/.test(el.textContent));
    out.folderGotShortcut = (localStorage.getItem('hugin_desk_folders_v1') || '').indexOf('PDF metadata inspector') >= 0 && !pdfShortcutLeft;

    const fEl = document.querySelector('#od-desktop .od-desk-folder');
    if (fEl) {
      const fr2 = fEl.getBoundingClientRect();
      fEl.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 32, clientX: fr2.left + 15, clientY: fr2.top + 15 }));
      fEl.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 32, clientX: fr2.left + 15, clientY: fr2.top + 15 }));
      await sleep(380);
    }
    const folderWin = document.querySelector('#od-desktop .od-desk-win-folder');
    out.folderWindow = !!(folderWin && folderWin.querySelector('[data-fitem]'));
    const folderItem = folderWin ? folderWin.querySelector('[data-fitem]') : null;
    if (folderItem) { folderItem.click(); await sleep(480); }
    out.folderItemOpens = !!document.querySelector('#od-desktop .od-desk-win-block');
    const fBlockWin = document.querySelector('#od-desktop .od-desk-win-block');
    if (fBlockWin) fBlockWin.querySelector('[data-win-close]').click();
    await sleep(320);

    const fEl2 = document.querySelector('#od-desktop .od-desk-folder');
    if (fEl2) {
      const br2 = bin.getBoundingClientRect();
      const fr3 = fEl2.getBoundingClientRect();
      fEl2.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 33, clientX: fr3.left + 15, clientY: fr3.top + 15 }));
      fEl2.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 33, clientX: br2.left + br2.width / 2, clientY: br2.top + br2.height / 2 }));
      fEl2.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 33, clientX: br2.left + br2.width / 2, clientY: br2.top + br2.height / 2 }));
      await sleep(320);
    }
    out.folderBinned = !document.querySelector('#od-desktop .od-desk-folder') &&
      !!document.querySelector('#od-desktop .od-desk-shortcut');

    /* v9.675: nested categories with breadcrumbs and back */
    const makeFolder = async (name, x, y) => {
      wall.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
      await sleep(180);
      const c = document.getElementById('od-desk-ctx');
      const nb = [...c.querySelectorAll('button')].find((b) => /New category\/folder/.test(b.textContent));
      if (nb) nb.click();
      await sleep(220);
      const inp = document.querySelector('#od-desktop .od-desk-folder-rename');
      if (inp) {
        inp.value = name;
        inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      }
      await sleep(260);
    };
    await makeFolder('Parent cat', 900, 620);
    await makeFolder('Child cat', 1060, 620);
    const parentEl = [...document.querySelectorAll('#od-desktop .od-desk-folder')].find((n) => /Parent cat/.test(n.textContent));
    const childEl = [...document.querySelectorAll('#od-desktop .od-desk-folder')].find((n) => /Child cat/.test(n.textContent));
    out.nestedSetup = !!parentEl && !!childEl;
    if (parentEl && childEl) {
      const pr = parentEl.getBoundingClientRect(), cr = childEl.getBoundingClientRect();
      childEl.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 41, clientX: cr.left + 15, clientY: cr.top + 15 }));
      childEl.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 41, clientX: pr.left + 40, clientY: pr.top + 40 }));
      childEl.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 41, clientX: pr.left + 40, clientY: pr.top + 40 }));
      await sleep(340);
    }
    out.nestedStored = (localStorage.getItem('hugin_desk_folders_v1') || '').indexOf('"folder"') >= 0;
    out.nestedHidden = ![...document.querySelectorAll('#od-desktop .od-desk-folder')].some((n) => /Child cat/.test(n.textContent));
    const parentEl2 = [...document.querySelectorAll('#od-desktop .od-desk-folder')].find((n) => /Parent cat/.test(n.textContent));
    if (parentEl2) {
      const pr2 = parentEl2.getBoundingClientRect();
      parentEl2.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 42, clientX: pr2.left + 15, clientY: pr2.top + 15 }));
      parentEl2.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 42, clientX: pr2.left + 15, clientY: pr2.top + 15 }));
      await sleep(400);
    }
    const parentWin = [...document.querySelectorAll('#od-desktop .od-desk-win-folder')].find((w) => /Parent cat/.test((w.querySelector('.od-desk-win-title') || {}).textContent || ''));
    out.parentWindow = !!parentWin;
    const subItem = parentWin ? [...parentWin.querySelectorAll('[data-fitem]')].find((b) => /Child cat/.test(b.textContent)) : null;
    out.subItemShown = !!subItem;
    if (subItem) { subItem.click(); await sleep(420); }
    const childWin = [...document.querySelectorAll('#od-desktop .od-desk-win-folder')].find((w) => /Child cat/.test((w.querySelector('.od-desk-win-title') || {}).textContent || ''));
    out.childWindow = !!childWin;
    out.breadcrumb = !!(childWin && childWin.querySelector('.od-desk-crumbs') && childWin.querySelector('[data-crumb-back]'));
    const backBtn = childWin ? childWin.querySelector('[data-crumb-back]') : null;
    if (backBtn) { backBtn.click(); await sleep(320); }
    out.backWorks = !!(parentWin && parentWin.classList.contains('on'));
    const parentEl3 = [...document.querySelectorAll('#od-desktop .od-desk-folder')].find((n) => /Parent cat/.test(n.textContent));
    if (parentEl3) {
      const br3 = bin.getBoundingClientRect();
      const pr3 = parentEl3.getBoundingClientRect();
      parentEl3.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 43, clientX: pr3.left + 15, clientY: pr3.top + 15 }));
      parentEl3.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 43, clientX: br3.left + br3.width / 2, clientY: br3.top + br3.height / 2 }));
      parentEl3.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 43, clientX: br3.left + br3.width / 2, clientY: br3.top + br3.height / 2 }));
      await sleep(400);
    }
    out.childBack = [...document.querySelectorAll('#od-desktop .od-desk-folder')].some((n) => /Child cat/.test(n.textContent));
    /* close the leftover child window so the later taskbar test starts clean */
    const childWinLeft = [...document.querySelectorAll('#od-desktop .od-desk-win-folder')].find((w) => /Child cat/.test((w.querySelector('.od-desk-win-title') || {}).textContent || ''));
    if (childWinLeft) { childWinLeft.querySelector('[data-win-close]').click(); await sleep(220); }

    /* dock customisation: pin/remove, reorder, and snap to any edge */
    const dockBar = document.getElementById('od-desk-dock');
    const dockKey = 'hugin_desk_dock_v1';
    out.dockCount = dockBar.querySelectorAll('.od-desk-icon[data-tab]').length;
    const firstIcon = dockBar.querySelectorAll('.od-desk-icon[data-tab]')[0];
    const removedTab = firstIcon.getAttribute('data-tab');
    const fr0 = firstIcon.getBoundingClientRect();
    firstIcon.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: fr0.left + 18, clientY: fr0.top + 18 }));
    await sleep(180);
    const dctx = document.getElementById('od-desk-ctx');
    out.dockMenu = !!dctx && !dctx.hidden && /Remove from dock/.test(dctx.textContent);
    if (dctx && !dctx.hidden) {
      const rm = [...dctx.querySelectorAll('button')].find((b) => /Remove from dock/.test(b.textContent));
      if (rm) rm.click();
    }
    await sleep(260);
    out.dockRemoved = dockBar.querySelectorAll('.od-desk-icon[data-tab]').length === out.dockCount - 1 &&
      !!dockBar.querySelector('.od-desk-add') &&
      (JSON.parse(localStorage.getItem(dockKey) || '{}').hidden || []).indexOf(removedTab) >= 0;
    const addBtn = dockBar.querySelector('.od-desk-add');
    if (addBtn) { addBtn.click(); await sleep(200); }
    out.dockAddMenu = !!dctx && !dctx.hidden && /Add .* to the dock/.test(dctx.textContent);
    out.dockAddAbove = !!dctx && Number(getComputedStyle(dctx).zIndex) > Number(getComputedStyle(dockBar).zIndex);
    if (dctx && !dctx.hidden) {
      const show = [...dctx.querySelectorAll('button')].find((b) => /^Add .* to the dock/.test(b.textContent));
      if (show) show.click();
    }
    await sleep(260);
    out.dockRestored = dockBar.querySelectorAll('.od-desk-icon[data-tab]').length === out.dockCount &&
      !!dockBar.querySelector('.od-desk-add');

    /* v9.671: the little x removes an app from the dock; + adds it back */
    const dockIconsBefore = dockBar.querySelectorAll('.od-desk-icon[data-tab]').length;
    const firstX = dockBar.querySelector('.od-desk-icon[data-tab] .od-desk-icon-x');
    out.dockHasX = !!firstX;
    if (firstX) firstX.click();
    await sleep(280);
    out.dockXRemoves = dockBar.querySelectorAll('.od-desk-icon[data-tab]').length === dockIconsBefore - 1 &&
      !!dockBar.querySelector('.od-desk-add');
    const addBtn2 = dockBar.querySelector('.od-desk-add');
    if (addBtn2) { addBtn2.click(); await sleep(220); }
    const addFirst = [...document.querySelectorAll('#od-desk-ctx button')].find((b) => /^Add .* to the dock/.test(b.textContent));
    if (addFirst) addFirst.click();
    await sleep(280);
    out.dockXRestored = dockBar.querySelectorAll('.od-desk-icon[data-tab]').length === dockIconsBefore;

    /* v9.677: hovering a dock icon shows a preview of its content */
    const peekIcon = dockBar.querySelector('.od-desk-icon[data-tab]');
    peekIcon.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    await sleep(650);
    const peek = document.getElementById('od-desk-peek');
    out.peek = !!peek && !peek.hidden && peek.querySelectorAll('[data-peek-block], [data-peek-win]').length >= 1;
    peekIcon.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
    await sleep(450);
    out.peekClosed = peek.hidden;

    /* v9.671: dock icon size and hover magnification */
    dockBar.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 500, clientY: 860 }));
    await sleep(180);
    const appearance = [...document.querySelectorAll('#od-desk-ctx button')].find((b) => /Dock appearance/.test(b.textContent));
    out.dockAppearanceMenu = !!appearance;
    if (appearance) appearance.click();
    await sleep(220);
    const dockDlg = document.getElementById('od-desk-dialog');
    const sizeSlider = dockDlg.querySelector('#od-dock-size');
    out.dockAppearanceDialog = !!sizeSlider && !dockDlg.hidden;
    if (sizeSlider) { sizeSlider.value = '66'; sizeSlider.dispatchEvent(new Event('input', { bubbles: true })); }
    await sleep(160);
    const iconEl = dockBar.querySelector('.od-desk-icon[data-tab]');
    out.dockSizeLive = Math.round(parseFloat(getComputedStyle(iconEl).width)) === 66 &&
      dockBar.style.getPropertyValue('--od-dock-icon') === '66px';
    const magChk = dockDlg.querySelector('#od-dock-magnify');
    if (magChk && !magChk.checked) { magChk.checked = true; magChk.dispatchEvent(new Event('change', { bubbles: true })); }
    await sleep(140);
    out.dockMagnifyOn = dockBar.classList.contains('magnify');
    const ir = iconEl.getBoundingClientRect();
    document.getElementById('od-desk-icons').dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: ir.left + ir.width / 2, clientY: ir.top + ir.height / 2 }));
    await sleep(140);
    const glyph = iconEl.querySelector('.od-desk-glyph');
    out.dockMagnify = parseFloat(glyph.style.getPropertyValue('--od-mag') || '1') > 1.2;
    document.getElementById('od-desk-icons').dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
    await sleep(120);
    out.dockMagnifyReset = !glyph.style.getPropertyValue('--od-mag');
    const dockOk = dockDlg.querySelector('[data-dlg-ok]');
    if (dockOk) dockOk.click();
    await sleep(180);
    out.dockSizeSaved = JSON.parse(localStorage.getItem(dockKey) || '{}').size === 66;

    const a1 = dockBar.querySelectorAll('.od-desk-icon[data-tab]')[0];
    const a2 = dockBar.querySelectorAll('.od-desk-icon[data-tab]')[1];
    const r1 = a1.getBoundingClientRect(), r2 = a2.getBoundingClientRect();
    a1.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 41, clientX: r1.left + 18, clientY: r1.top + 18 }));
    a1.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 41, clientX: r2.right - 3, clientY: r2.top + 18 }));
    a1.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 41, clientX: r2.right + 12, clientY: r2.top + 18 }));
    a1.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 41, clientX: r2.right + 12, clientY: r2.top + 18 }));
    await sleep(300);
    const orderNow = [...dockBar.querySelectorAll('.od-desk-icon[data-tab]')].map((n) => n.getAttribute('data-tab'));
    out.dockReordered = orderNow[0] === a2.getAttribute('data-tab') &&
      (JSON.parse(localStorage.getItem(dockKey) || '{}').order || [])[0] === orderNow[0];

    const dr = dockBar.getBoundingClientRect();
    dockBar.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 42, clientX: dr.left + 6, clientY: dr.top + dr.height / 2 }));
    dockBar.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 42, clientX: 720, clientY: 36 }));
    out.snapShown = !document.getElementById('od-desk-snap').hidden &&
      [...document.querySelectorAll('#od-desk-snap [data-side]')].some((n) => n.classList.contains('on') && n.getAttribute('data-side') === 'top');
    dockBar.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 42, clientX: 720, clientY: 36 }));
    await sleep(300);
    out.dockTop = dockBar.classList.contains('side-top') &&
      JSON.parse(localStorage.getItem(dockKey) || '{}').side === 'top' &&
      document.getElementById('od-desk-snap').hidden;

    const dr2 = dockBar.getBoundingClientRect();
    dockBar.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 43, clientX: dr2.left + 6, clientY: dr2.top + 10 }));
    dockBar.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 43, clientX: 28, clientY: 460 }));
    dockBar.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 43, clientX: 28, clientY: 460 }));
    await sleep(300);
    out.dockLeft = dockBar.classList.contains('side-left') && dockBar.classList.contains('vertical');

    /* internal navigation must stay in the shell */
    window.odSwitchTab('geo-tab');
    await sleep(400);
    out.geoWindow = !!document.getElementById('od-win-geo-tab');
    out.stillOpen = !document.getElementById('od-desktop').hidden;

    /* v9.657: app-level alerts/confirms/prompts use Win7 dialogs instead of native browser boxes */
    const dlg = () => document.getElementById('od-desk-dialog');
    window.odSay('Dialog smoke test');
    await sleep(180);
    out.dlgAlert = !!dlg() && !dlg().hidden && /Dialog smoke test/.test(dlg().textContent) &&
      !dlg().querySelector('[data-dlg-cancel]');
    dlg().querySelector('[data-dlg-ok]').click();
    await sleep(180);
    out.dlgAlertClosed = dlg().hidden;

    let confirmResult = 'pending';
    window.odAsk('Delete this case?', { danger: true, title: 'Delete case' }).then((v) => { confirmResult = v; });
    await sleep(180);
    out.dlgConfirm = !!dlg() && !dlg().hidden && !!dlg().querySelector('[data-dlg-ok].danger');
    dlg().querySelector('[data-dlg-ok]').click();
    await sleep(200);
    out.dlgConfirmOk = confirmResult === true;

    let promptResult = 'pending';
    window.odAskPrompt('Password:', '', { password: true, title: 'Unlock' }).then((v) => { promptResult = v; });
    await sleep(180);
    const pin = dlg() && dlg().querySelector('.od-desk-dialog-input');
    out.dlgPrompt = !!pin && pin.type === 'password';
    if (pin) {
      pin.value = 'secret';
      pin.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }
    await sleep(200);
    out.dlgPromptValue = promptResult === 'secret';

    window.odCaseCreateDialog();
    await sleep(240);
    out.dlgModule = !!dlg() && !dlg().hidden && /Setup name|Sag-navn|Case name/.test(dlg().textContent);
    const nameInput = dlg() && dlg().querySelector('.od-desk-dialog-input');
    if (nameInput) {
      nameInput.value = 'OS Dialog Case';
      nameInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }
    await sleep(240);
    const targetInput = dlg() && dlg().querySelector('.od-desk-dialog-input');
    if (targetInput) targetInput.value = 'example.com';
    if (dlg() && !dlg().hidden) dlg().querySelector('[data-dlg-ok]').click();
    await sleep(320);
    let createdCases = [];
    try { createdCases = JSON.parse(localStorage.getItem('od-cases')) || []; } catch (e) {}
    out.dlgCaseCreated = createdCases.some((c) => c.name === 'OS Dialog Case');
    out.dlgClosedAfter = dlg().hidden;

    /* v9.659: Aero Snap, window switcher, notification centre and desktop widgets */
    const widgets = document.getElementById('od-desk-widgets');
    out.widgetsShown = !!widgets && !widgets.hidden;
    out.widgetClock = /\d{1,2}:\d{2}/.test((widgets.querySelector('[data-w-clock]') || {}).textContent || '');
    icons.find((i) => i.getAttribute('data-tab') === 'dashboard-tab').click();
    await sleep(360);
    out.widgetWins = Number(widgets.querySelector('[data-w-wins]').textContent) >= 2;
    out.widgetCases = Number(widgets.querySelector('[data-w-cases]').textContent) >= 1;

    const aeroWin = document.getElementById('od-win-geo-tab') || document.querySelector('#od-desktop .od-desk-win');
    const aeroBar = aeroWin.querySelector('.od-desk-win-bar');
    const aeroBefore = aeroWin.getBoundingClientRect();
    const abr = aeroBar.getBoundingClientRect();
    aeroBar.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 71, clientX: abr.left + 40, clientY: abr.top + 12 }));
    document.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 71, clientX: 4, clientY: 220 }));
    await sleep(60);
    out.aeroPreview = !document.getElementById('od-desk-aero').hidden;
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 71, clientX: 4, clientY: 220 }));
    await sleep(220);
    const aeroSnapped = aeroWin.getBoundingClientRect();
    out.aeroSnapped = aeroWin.classList.contains('od-snapped') && aeroWin.classList.contains('od-snap-left') &&
      Math.round(aeroSnapped.left) === 8 && aeroSnapped.width > aeroBefore.width / 2;
    out.aeroPreviewHidden = document.getElementById('od-desk-aero').hidden;
    aeroBar.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await sleep(220);
    const aeroRestored = aeroWin.getBoundingClientRect();
    out.aeroRestored = !aeroWin.classList.contains('od-snapped') &&
      Math.abs(aeroRestored.width - aeroBefore.width) < 3 && Math.abs(aeroRestored.height - aeroBefore.height) < 3;

    document.dispatchEvent(new KeyboardEvent('keydown', { key: '`', code: 'Backquote', altKey: true, bubbles: true }));
    await sleep(180);
    const sw = document.getElementById('od-desk-switcher');
    out.switcherOpen = !!sw && !sw.hidden && sw.querySelectorAll('[data-sw]').length >= 2;
    const swTiles = sw.querySelectorAll('[data-sw]');
    if (swTiles.length) swTiles[0].click();
    await sleep(200);
    out.switcherPicked = sw.hidden && !!document.querySelector('#od-desktop .od-desk-win:not([hidden])');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: '`', code: 'Backquote', altKey: true, bubbles: true }));
    await sleep(180);
    out.switcherKeys = !sw.hidden;
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Alt', bubbles: true }));
    await sleep(180);
    out.switcherKeyPick = sw.hidden;

    window.odToast('OS test notice', 'success');
    await sleep(150);
    out.notifNoBell = !document.getElementById('od-desk-notif-btn') && !document.getElementById('od-desk-notif-badge');
    out.toprightClean = !document.getElementById('od-desk-tasks') && !document.getElementById('od-desk-notif-btn') &&
      !!document.getElementById('od-desk-exit');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', ctrlKey: true, bubbles: true }));
    await sleep(220);
    const notifLink = [...document.querySelectorAll('#od-desk-start-side [data-start-act]')].find((b) => b.getAttribute('data-start-act') === 'notifs');
    out.notifStartLink = !!notifLink;
    if (notifLink) notifLink.click();
    await sleep(220);
    const np = document.getElementById('od-desk-notif');
    out.notifPanel = !np.hidden && /OS test notice/.test(np.textContent);
    const clearBtn = np.querySelector('[data-notif-clear]');
    if (clearBtn) clearBtn.click();
    await sleep(180);
    out.notifCleared = /No notifications yet/.test(np.textContent);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(140);
    out.notifClosed = np.hidden;

    const deskWall = document.querySelector('#od-desktop .od-desk-wall');
    deskWall.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 420, clientY: 520 }));
    await sleep(150);
    const deskCtx = document.getElementById('od-desk-ctx');
    const hideW = [...deskCtx.querySelectorAll('button')].find((b) => /Hide desktop widgets/.test(b.textContent));
    out.widgetMenu = !!hideW;
    if (hideW) hideW.click();
    await sleep(200);
    out.widgetsHidden = widgets.hidden && JSON.parse(localStorage.getItem(dockKey) || '{}').widgets === false;
    deskWall.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 420, clientY: 520 }));
    await sleep(150);
    const showW = [...document.getElementById('od-desk-ctx').querySelectorAll('button')].find((b) => /Show desktop widgets/.test(b.textContent));
    if (showW) showW.click();
    await sleep(200);
    out.widgetsBack = !widgets.hidden;

    /* v9.661: Start menu with live search, taskbar buttons and clock/calendar flyout */
    const startMenu = document.getElementById('od-desk-start');
    const startSearch = document.getElementById('od-desk-start-search');
    const openStart = async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', ctrlKey: true, bubbles: true }));
      await sleep(220);
    };
    await openStart();
    out.startOpen = !startMenu.hidden &&
      document.querySelectorAll('#od-desk-start-apps [data-start-tab]').length >= 10;
    out.startRecent = document.querySelectorAll('#od-desk-start-recent [data-start-tab]').length >= 1;
    startSearch.value = 'pdf';
    startSearch.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(220);
    const startRes = [...document.querySelectorAll('#od-desk-start-results [data-start-res]')];
    out.startSearch = startRes.length >= 1 && /pdf/i.test(startMenu.textContent) &&
      document.getElementById('od-desk-start-apps-wrap').hidden;
    if (startRes.length) startRes[0].click();
    await sleep(520);
    out.startSearchOpens = !!document.querySelector('#od-desktop .od-desk-win-block');

    const taskBtn = () => document.querySelector('#od-desk-tasksbar .od-desk-task');
    out.taskbar = !!taskBtn();
    if (taskBtn()) { taskBtn().click(); await sleep(240); }
    out.taskbarMin = !!document.querySelector('#od-desktop .od-desk-win-block[hidden]');
    if (taskBtn()) { taskBtn().click(); await sleep(240); }
    out.taskbarRestore = !!document.querySelector('#od-desktop .od-desk-win-block:not([hidden])');

    out.noClockCalendar = !document.getElementById('od-desk-clock');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', ctrlKey: true, bubbles: true }));
    await sleep(220);
    out.startKeys = !startMenu.hidden;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(160);
    out.startKeysClosed = startMenu.hidden;

    /* v9.672: the Start search also finds OS commands */
    await openStart();
    startSearch.value = 'cascade';
    startSearch.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(240);
    const cmdRow = document.querySelector('#od-desk-start-results [data-start-cmd="cascade"]');
    out.startCommand = !!cmdRow;
    if (cmdRow) cmdRow.click();
    await sleep(320);
    const arranged = [...document.querySelectorAll('#od-desktop .od-desk-win:not([hidden])')];
    out.startCommandRuns = startMenu.hidden && arranged.length >= 1 && arranged.every((w) => w.style.left !== '');

    /* v9.662: Hugin OS 0.1 - window polish, session restore, tray/lock and desktop */
    await openStart();
    out.osVersion = /^OS v\d+\.\d+$/.test(document.querySelector('#od-desk-start .od-desk-start-ver').textContent);
    const startSide = (id) => [...document.querySelectorAll('#od-desk-start-side [data-start-act]')].find((b) => b.getAttribute('data-start-act') === id);
    const aboutBtn = startSide('about');
    out.aboutLink = !!aboutBtn;
    out.startReload = !!startSide('reload');
    if (aboutBtn) aboutBtn.click();
    await sleep(220);
    const dlgOv = document.getElementById('od-desk-dialog');
    const appVerMeta = (document.querySelector('meta[name="version"]') || {}).content || '';
    out.about = !dlgOv.hidden && /Hugin OS v\d+\.\d+/.test(dlgOv.textContent) &&
      !!appVerMeta && dlgOv.textContent.indexOf(appVerMeta) >= 0;
    const aboutOk = dlgOv.querySelector('[data-dlg-ok]');
    if (aboutOk) aboutOk.click();
    await sleep(150);

    await openStart();
    const lockLink = startSide('lock');
    out.lockLink = !!lockLink;
    if (lockLink) lockLink.click();
    await sleep(220);
    out.locked = !document.getElementById('od-desk-lock').hidden;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await sleep(160);
    out.unlocked = document.getElementById('od-desk-lock').hidden;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'l', metaKey: true, bubbles: true }));
    await sleep(200);
    out.winLock = !document.getElementById('od-desk-lock').hidden;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await sleep(160);

    /* v9.673: optional lock PIN */
    await openStart();
    const pinLink = startSide('pin');
    out.pinLink = !!pinLink;
    if (pinLink) pinLink.click();
    await sleep(280);
    const pinPrompt = document.querySelector('#od-desk-dialog .od-desk-dialog-input');
    out.pinPrompt = !!pinPrompt;
    if (pinPrompt) {
      pinPrompt.value = '1234';
      document.querySelector('#od-desk-dialog [data-dlg-ok]').click();
    }
    await sleep(550);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'l', metaKey: true, bubbles: true }));
    await sleep(260);
    const pinInput = document.getElementById('od-desk-lock-pin');
    out.pinAsk = !document.getElementById('od-desk-lock').hidden && !!pinInput && !pinInput.closest('[data-lock-pin]').hidden;
    if (pinInput) {
      pinInput.value = '9999';
      pinInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }
    await sleep(320);
    out.pinWrong = !document.getElementById('od-desk-lock').hidden;
    if (pinInput) {
      pinInput.value = '1234';
      pinInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }
    await sleep(450);
    out.pinRight = document.getElementById('od-desk-lock').hidden;

    /* focused window: active chrome, Win+Left, Alt+Space menu, Alt+F4 */
    const polWin = document.querySelector('#od-desktop .od-desk-win.on');
    out.polWin = !!polWin;
    if (polWin) {
      out.activeChrome = polWin.classList.contains('on');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', metaKey: true, bubbles: true }));
      await sleep(200);
      const maxB = polWin.querySelector('[data-win-max]');
      out.winSnap = polWin.classList.contains('od-snap-left') && maxB.getAttribute('aria-label') === 'Restore down';
      out.snapNoResize = getComputedStyle(polWin.querySelector('[data-rz="e"]')).display === 'none';
      document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', altKey: true, bubbles: true }));
      await sleep(180);
      const sys = document.getElementById('od-desk-ctx');
      out.sysMenu = !sys.hidden && /Close/.test(sys.textContent);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await sleep(140);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'F4', altKey: true, bubbles: true }));
      await sleep(240);
      out.altF4 = !polWin.isConnected;
    }

    /* v9.673: always on top and per-window opacity from the system menu */
    const topWin2 = document.querySelector('#od-desktop .od-desk-win.on');
    out.ontopBase = !!topWin2;
    if (topWin2) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', altKey: true, bubbles: true }));
      await sleep(200);
      const sysCtx = document.getElementById('od-desk-ctx');
      const onTopItem = [...sysCtx.querySelectorAll('button')].find((b) => /Always on top/.test(b.textContent));
      out.ontopMenu = !!onTopItem;
      if (onTopItem) onTopItem.click();
      await sleep(200);
      out.ontopApplied = topWin2.classList.contains('ontop');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', altKey: true, bubbles: true }));
      await sleep(200);
      const op80 = [...document.getElementById('od-desk-ctx').querySelectorAll('button')].find((b) => /Opacity 80/.test(b.textContent));
      if (op80) op80.click();
      await sleep(200);
      out.opacityApplied = topWin2.style.opacity === '0.8';
      topWin2.style.opacity = '';
      topWin2.classList.remove('ontop');
      topWin2._ontop = false;
      topWin2._opacity = 100;
    }

    /* a focused dock app button minimizes, then restores */
    const dockApp = document.querySelector('#od-desk-icons .od-desk-icon[data-tab]');
    if (dockApp) {
      dockApp.click();
      await sleep(350);
      const dockWin = document.getElementById('od-win-' + dockApp.getAttribute('data-tab'));
      dockApp.click();
      await sleep(240);
      out.dockMinToggle = !!dockWin && dockWin.hidden;
      dockApp.click();
      await sleep(240);
      out.dockRestoreToggle = !!dockWin && !dockWin.hidden;
    }

    /* session restore across Exit desktop / reopen */
    const beforeExit = document.querySelectorAll('#od-desktop .od-desk-win').length;
    document.getElementById('od-desk-exit').click();
    await sleep(420);
    out.sessionExit = document.getElementById('od-desktop').hidden;
    document.getElementById('od-desktop-toggle').click();
    await sleep(1000);
    out.sessionRestore = beforeExit > 0 && document.querySelectorAll('#od-desktop .od-desk-win').length === Math.min(beforeExit, 8);

    /* two shortcuts: rename, properties, marquee, select all, grid arrange, arrow keys */
    const dropShortcut = async (tab2, label2, color2, x2, y2) => {
      const d2 = new DataTransfer();
      d2.setData('application/x-od-block', JSON.stringify({ tab: tab2, label: label2, color: color2 }));
      wall.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, clientX: x2, clientY: y2, dataTransfer: d2 }));
      await sleep(240);
    };
    await dropShortcut('bc-img-tab', 'PDF metadata inspector', '#22d3ee', 500, 300);
    await dropShortcut('tools-tab', 'WHOIS lookup', '#fb923c', 700, 300);
    out.twoShortcuts = document.querySelectorAll('#od-desktop .od-desk-shortcut').length >= 2;
    const scEl = document.querySelector('#od-desktop .od-desk-shortcut');
    if (scEl) {
      scEl.focus();
      scEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true }));
      await sleep(160);
      const rinp = document.querySelector('.od-desk-shortcut-rename');
      out.shortcutRenameInput = !!rinp;
      if (rinp) {
        rinp.value = 'My PDF tool';
        rinp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      }
      await sleep(200);
      out.shortcutAlias = /My PDF tool/.test(document.querySelector('#od-desktop .od-desk-shortcut').textContent) &&
        (localStorage.getItem('hugin_desk_shortcuts_v1') || '').indexOf('My PDF tool') >= 0;
    }
    const scCtx = document.querySelector('#od-desktop .od-desk-shortcut');
    if (scCtx) {
      scCtx.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 260, clientY: 260 }));
      await sleep(160);
      const propsBtn = [...document.getElementById('od-desk-ctx').querySelectorAll('button')].find((b) => /Properties/.test(b.textContent));
      out.shortcutPropsMenu = !!propsBtn;
      if (propsBtn) propsBtn.click();
      await sleep(200);
      out.shortcutProps = !dlgOv.hidden && document.querySelectorAll('#od-desk-dialog .od-desk-props-row').length >= 4;
      const pOk = dlgOv.querySelector('[data-dlg-ok]');
      if (pOk) pOk.click();
      await sleep(140);
    }
    const wr = wall.getBoundingClientRect();
    wall.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: wr.left + 4, clientY: wr.top + 4, pointerId: 91 }));
    document.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: wr.left + wr.width * 0.9, clientY: wr.top + wr.height * 0.7, pointerId: 91 }));
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: wr.left + wr.width * 0.9, clientY: wr.top + wr.height * 0.7, pointerId: 91 }));
    await sleep(220);
    out.marquee = document.querySelectorAll('#od-desktop .od-desk-shortcut.selected').length >= 2;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, bubbles: true }));
    await sleep(140);
    out.selectAllDesk = document.querySelectorAll('#od-desktop .od-desk-shortcut.selected').length >= 2;
    wall.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 300, clientY: 520 }));
    await sleep(160);
    const gridBtn = [...document.getElementById('od-desk-ctx').querySelectorAll('button')].find((b) => /Align icons to grid/.test(b.textContent));
    out.gridMenu = !!gridBtn;
    if (gridBtn) gridBtn.click();
    await sleep(300);
    const scAfter = document.querySelector('#od-desktop .od-desk-shortcut');
    if (scAfter) {
      const rr = scAfter.getBoundingClientRect();
      const mx = (((rr.left - wr.left - 26) % 112) + 112) % 112;
      const my = (((rr.top - wr.top - 26) % 108) + 108) % 108;
      out.gridAligned = (mx < 2 || mx > 110) && (my < 2 || my > 106);
    }
    const navA = document.querySelectorAll('#od-desktop .od-desk-shortcut')[0];
    if (navA) {
      navA.focus();
      const wasA = document.activeElement;
      navA.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await sleep(160);
      out.deskKeyNav = document.activeElement !== wasA;
    }

    /* v9.664: the wallpaper follows the personalization settings */
    const deskRoot = document.getElementById('od-desktop');
    out.wallDefault = deskRoot.getAttribute('data-wallpaper-fit') === 'contain' &&
      /data:image\/webp/.test(getComputedStyle(deskRoot).backgroundImage);
    wall.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 320, clientY: 420 }));
    await sleep(160);
    const wallBtn = [...document.getElementById('od-desk-ctx').querySelectorAll('button')].find((b) => /Personalize wallpaper/.test(b.textContent));
    out.wallMenu = !!wallBtn;
    if (wallBtn) wallBtn.click();
    await sleep(220);
    const wallDlg = document.getElementById('od-desk-dialog');
    out.wallDialog = !wallDlg.hidden && wallDlg.querySelectorAll('input[name="od-wall-fit"]').length === 5;
    const fitContain = wallDlg.querySelector('input[name="od-wall-fit"][value="contain"]');
    if (fitContain) { fitContain.checked = true; fitContain.dispatchEvent(new Event('change', { bubbles: true })); }
    await sleep(120);
    out.wallLive = deskRoot.getAttribute('data-wallpaper-fit') === 'contain';
    const transChk = wallDlg.querySelector('#od-wall-trans');
    out.wallTransDefault = !!transChk && transChk.value === '50' && deskRoot.style.getPropertyValue('--od-wall-dim') === '0.5';
    if (transChk) { transChk.value = '20'; transChk.dispatchEvent(new Event('input', { bubbles: true })); }
    await sleep(120);
    out.wallTransLive = deskRoot.style.getPropertyValue('--od-wall-dim') === '0.2' &&
      wallDlg.querySelector('#od-wall-trans-val').textContent === '20%';
    const hideChk = wallDlg.querySelector('#od-wall-hidden');
    if (hideChk) { hideChk.checked = true; hideChk.dispatchEvent(new Event('change', { bubbles: true })); }
    await sleep(120);
    out.wallHideLive = deskRoot.classList.contains('od-wall-hidden');
    const wallCancel = wallDlg.querySelector('[data-dlg-cancel]');
    if (wallCancel) wallCancel.click();
    await sleep(160);
    out.wallCancel = deskRoot.getAttribute('data-wallpaper-fit') === 'contain' &&
      !deskRoot.classList.contains('od-wall-hidden') && deskRoot.style.getPropertyValue('--od-wall-dim') === '0.5';
    wall.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 320, clientY: 420 }));
    await sleep(150);
    const wallBtn2 = [...document.getElementById('od-desk-ctx').querySelectorAll('button')].find((b) => /Personalize wallpaper/.test(b.textContent));
    if (wallBtn2) wallBtn2.click();
    await sleep(200);
    const fitTile = document.querySelector('#od-desk-dialog input[name="od-wall-fit"][value="tile"]');
    if (fitTile) { fitTile.checked = true; fitTile.dispatchEvent(new Event('change', { bubbles: true })); }
    const transSave = document.querySelector('#od-desk-dialog #od-wall-trans');
    if (transSave) { transSave.value = '70'; transSave.dispatchEvent(new Event('input', { bubbles: true })); }
    await sleep(120);
    /* v9.673: a picked image becomes the wallpaper */
    const cv2 = document.createElement('canvas');
    cv2.width = 8; cv2.height = 8;
    const g2 = cv2.getContext('2d');
    g2.fillStyle = '#ff0000';
    g2.fillRect(0, 0, 8, 8);
    const blob2 = await new Promise((res) => cv2.toBlob(res, 'image/png'));
    const fileObj = new File([blob2], 'wall.png', { type: 'image/png' });
    const dtFile = new DataTransfer();
    dtFile.items.add(fileObj);
    const fileInput = document.querySelector('#od-desk-dialog #od-wall-file');
    if (fileInput) { fileInput.files = dtFile.files; fileInput.dispatchEvent(new Event('change', { bubbles: true })); }
    await sleep(800);
    out.wallUploadPreview = /Custom image/.test((document.querySelector('#od-desk-dialog #od-wall-name') || {}).textContent || '');
    const wallOk = document.querySelector('#od-desk-dialog [data-dlg-ok]');
    if (wallOk) wallOk.click();
    await sleep(180);
    const wallStored = JSON.parse(localStorage.getItem('hugin_desk_wallpaper_v1') || '{}');
    out.wallSaved = wallStored.fit === 'tile' && wallStored.transparency === 70 &&
      /^data:image\/jpeg/.test(String(wallStored.image || '')) &&
      wallDlg.hidden && deskRoot.getAttribute('data-wallpaper-fit') === 'tile';

    /* v9.673: accent colour + comfort modes */
    wall.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 320, clientY: 420 }));
    await sleep(180);
    const persBtn = [...document.getElementById('od-desk-ctx').querySelectorAll('button')].find((b) => /^Personalize\.\.\.$/.test(b.textContent));
    out.personalizeMenu = !!persBtn;
    if (persBtn) persBtn.click();
    await sleep(240);
    const pDlg = document.getElementById('od-desk-dialog');
    const accentInput = pDlg.querySelector('#od-accent');
    out.personalizeDialog = !!accentInput && !pDlg.hidden;
    const auroraChip = [...pDlg.querySelectorAll('[data-theme]')].find((b) => b.getAttribute('data-theme') === 'Aurora');
    out.themeChips = !!auroraChip;
    if (auroraChip) auroraChip.click();
    await sleep(240);
    out.themeApplied = deskRoot.style.getPropertyValue('--od-accent') === '#a78bfa' &&
      document.getElementById('od-desk-dock').style.getPropertyValue('--od-dock-icon') === '58px';
    if (accentInput) { accentInput.value = '#4ade80'; accentInput.dispatchEvent(new Event('input', { bubbles: true })); }
    await sleep(150);
    out.accentLive = deskRoot.style.getPropertyValue('--od-accent') === '#4ade80';
    const contrastChk = pDlg.querySelector('#od-contrast');
    if (contrastChk) { contrastChk.checked = true; contrastChk.dispatchEvent(new Event('change', { bubbles: true })); }
    await sleep(130);
    out.contrastLive = deskRoot.classList.contains('od-contrast');
    const motionChk = pDlg.querySelector('#od-motion-off');
    if (motionChk) { motionChk.checked = true; motionChk.dispatchEvent(new Event('change', { bubbles: true })); }
    await sleep(130);
    out.motionLive = deskRoot.classList.contains('od-motion-off');
    const themeName = pDlg.querySelector('#od-theme-name');
    if (themeName) themeName.value = 'My theme';
    const themeSave = pDlg.querySelector('[data-theme-save]');
    if (themeSave) themeSave.click();
    await sleep(240);
    out.themeSaved = (localStorage.getItem('hugin_desk_themes_v1') || '').indexOf('My theme') >= 0;
    const themeDel = pDlg.querySelector('[data-theme-del]');
    if (themeDel) themeDel.click();
    await sleep(240);
    out.themeDeleted = (localStorage.getItem('hugin_desk_themes_v1') || '').indexOf('My theme') < 0;
    const persCancel = pDlg.querySelector('[data-dlg-cancel]');
    if (persCancel) persCancel.click();
    await sleep(200);
    out.personalizeCancel = deskRoot.style.getPropertyValue('--od-accent') === '#38bdf8' &&
      !deskRoot.classList.contains('od-contrast') && !deskRoot.classList.contains('od-motion-off') &&
      document.getElementById('od-desk-dock').style.getPropertyValue('--od-dock-icon') === '66px' &&
      deskRoot.getAttribute('data-wallpaper-fit') === 'tile';

    /* v9.669: the Recycle Bin drags like any other icon and remembers its place */
    const binDrag = document.getElementById('od-desk-bin');
    const bdr = binDrag.getBoundingClientRect();
    binDrag.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 77, clientX: bdr.left + 20, clientY: bdr.top + 20 }));
    binDrag.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 77, clientX: bdr.left + 240, clientY: bdr.top + 170 }));
    binDrag.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 77, clientX: bdr.left + 240, clientY: bdr.top + 170 }));
    await sleep(240);
    const binStored = JSON.parse(localStorage.getItem('hugin_desk_bin_v1') || 'null');
    out.binDraggable = !!binStored && binDrag.style.left !== '' &&
      Math.abs(parseFloat(binDrag.style.left) - binStored.x * 100) < .1;

    /* v9.672: widget picker */
    wall.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 300, clientY: 500 }));
    await sleep(180);
    const widgetMenu = [...document.getElementById('od-desk-ctx').querySelectorAll('button')].find((b) => /Desktop widgets\.\.\./.test(b.textContent));
    out.widgetPickerMenu = !!widgetMenu;
    if (widgetMenu) widgetMenu.click();
    await sleep(240);
    const wDlg = document.getElementById('od-desk-dialog');
    const wChk = wDlg.querySelector('[data-widget-show="cases"]');
    out.widgetPicker = !!wChk && !wDlg.hidden;
    if (wChk) { wChk.checked = false; wChk.dispatchEvent(new Event('change', { bubbles: true })); }
    await sleep(160);
    out.widgetHiddenLive = widgets.querySelector('.od-widget-cases').hidden;
    const wCancel = wDlg.querySelector('[data-dlg-cancel]');
    if (wCancel) wCancel.click();
    await sleep(180);
    out.widgetCancel = !widgets.querySelector('.od-widget-cases').hidden;

    /* v9.672: tile windows from the desktop menu */
    wall.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 300, clientY: 500 }));
    await sleep(180);
    const tileBtn = [...document.getElementById('od-desk-ctx').querySelectorAll('button')].find((b) => /Tile windows/.test(b.textContent));
    out.tileMenu = !!tileBtn;
    if (tileBtn) tileBtn.click();
    await sleep(320);
    const tiled = [...document.querySelectorAll('#od-desktop .od-desk-win:not([hidden])')];
    out.tiled = tiled.length >= 1 && tiled.every((w) => w.style.width !== '' && w.style.height !== '');

    /* v9.676: virtual desktops */
    const spacesBar = document.getElementById('od-desk-spaces');
    const pagerBefore = spacesBar ? spacesBar.querySelectorAll('[data-space]').length : 0;
    const someWin = document.querySelector('#od-desktop .od-desk-win:not([hidden])');
    out.spacesSetup = !!spacesBar && !!someWin;
    const addSpaceBtn = spacesBar ? spacesBar.querySelector('[data-space-add]') : null;
    if (addSpaceBtn) addSpaceBtn.click();
    await sleep(320);
    out.spaceAdded = spacesBar.querySelectorAll('[data-space]').length === pagerBefore + 1 &&
      !!spacesBar.querySelector('[data-space].on') &&
      !!someWin && someWin.classList.contains('od-space-hidden');
    const space1Btn = [...spacesBar.querySelectorAll('[data-space]')].find((b) => b.getAttribute('data-space') === '1');
    if (space1Btn) space1Btn.click();
    await sleep(320);
    out.spaceBack = !!someWin && !someWin.classList.contains('od-space-hidden');
    const activeWin = document.querySelector('#od-desktop .od-desk-win.on');
    const space2Btn = [...spacesBar.querySelectorAll('[data-space]')].find((b) => b.getAttribute('data-space') === '2');
    if (space2Btn) space2Btn.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 500, clientY: 800 }));
    await sleep(220);
    const moveItem = [...document.getElementById('od-desk-ctx').querySelectorAll('button')].find((b) => /Move active window/.test(b.textContent));
    out.spaceMoveMenu = !!moveItem;
    if (moveItem) moveItem.click();
    await sleep(320);
    out.spaceMoved = !!activeWin && activeWin.classList.contains('od-space-hidden');
    const space2Btn2 = [...spacesBar.querySelectorAll('[data-space]')].find((b) => b.getAttribute('data-space') === '2');
    if (space2Btn2) space2Btn2.click();
    await sleep(320);
    out.spaceShow = !!activeWin && !activeWin.classList.contains('od-space-hidden');

    /* v9.676: Explorer window from the Start command search */
    await openStart();
    startSearch.value = 'computer';
    startSearch.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(280);
    const expRow = document.querySelector('#od-desk-start-results [data-start-cmd="explorer"]');
    out.explorerCommand = !!expRow;
    if (expRow) expRow.click();
    await sleep(480);
    const expWin = document.getElementById('od-win-explorer');
    out.explorerOpen = !!expWin && expWin.querySelectorAll('[data-exp]').length >= 1;
    const expSearch = expWin ? expWin.querySelector('#od-explorer-search') : null;
    if (expSearch) { expSearch.value = 'zzzz-no-match'; expSearch.dispatchEvent(new Event('input', { bubbles: true })); }
    await sleep(260);
    out.explorerSearch = !!expWin && expWin.querySelectorAll('[data-exp]').length === 0 &&
      /Nothing on the desktop matches/.test(expWin.textContent);
    if (expWin) expWin.querySelector('[data-win-close]').click();

    /* v9.677: the three corner widgets are shortcuts */
    const clockW = widgets.querySelector('.od-widget-clock');
    const casesW = widgets.querySelector('.od-widget-cases');
    const winsW = widgets.querySelector('.od-widget-wins');
    out.widgetButtons = !!clockW && clockW.tagName === 'BUTTON' && !!casesW && casesW.tagName === 'BUTTON' && !!winsW && winsW.tagName === 'BUTTON';
    if (clockW) { clockW.click(); await sleep(340); }
    const calW = document.getElementById('od-desk-cal');
    out.widgetCalendar = !!calW && !calW.hidden && calW.querySelectorAll('[data-cal-day]').length === 42;
    if (clockW) { clockW.click(); await sleep(260); }
    out.widgetCalendarClosed = !!calW && calW.hidden;
    if (casesW) { casesW.click(); await sleep(520); }
    out.widgetCases = !!document.getElementById('od-win-case-tab');
    if (winsW) { winsW.click(); await sleep(400); }
    const spacesDlg = document.getElementById('od-desk-dialog');
    out.widgetSpaces = !spacesDlg.hidden && /Virtual desktops/.test(spacesDlg.textContent) &&
      spacesDlg.querySelectorAll('[data-go-space]').length >= 2;
    const doneSpaces = spacesDlg.querySelector('[data-dlg-ok]');
    if (doneSpaces) doneSpaces.click();
    return out;
  });
  await browser.close();
  const ok = !r.missing && r.open && r.icons >= 10 && r.deskTip && r.pressed === 'true' && r.dockClean && r.dockAtBottom && r.allSymbols && r.allTips && r.found && r.winOpen && r.winGlass50 && r.modCount >= 3 && r.modColors >= 5 && r.grip && r.resized && r.foundPdf && r.blockWinOpen && r.removedFromTab && r.restored && r.bin && r.shortcutAdded && r.shortcutStored && r.shortcutOpened && r.shortcutRemovedTab && r.binOver && r.binShortcutGone && r.binClosedWindow && r.binRestored && r.windowToBinOpen && r.windowToBinRestored && r.ctxMenu && r.folderRename && r.folderCreated && r.folderGotShortcut && r.folderWindow && r.folderItemOpens && r.folderBinned && r.nestedSetup && r.nestedStored && r.nestedHidden && r.parentWindow && r.subItemShown && r.childWindow && r.breadcrumb && r.backWorks && r.childBack && r.dockMenu && r.dockRemoved && r.dockAddMenu && r.dockAddAbove && r.dockRestored && r.dockHasX && r.dockXRemoves && r.dockXRestored && r.peek && r.peekClosed &&
    r.dockAppearanceMenu &&
    r.dockAppearanceDialog && r.dockSizeLive && r.dockMagnifyOn && r.dockMagnify && r.dockMagnifyReset && r.dockSizeSaved &&
    r.dockReordered && r.snapShown && r.dockTop && r.dockLeft && r.geoWindow && r.stillOpen &&
    r.dlgAlert && r.dlgAlertClosed && r.dlgConfirm && r.dlgConfirmOk && r.dlgPrompt && r.dlgPromptValue &&
    r.dlgModule && r.dlgCaseCreated && r.dlgClosedAfter &&
    r.widgetsShown && r.widgetClock && r.widgetWins && r.widgetCases &&
    r.aeroPreview && r.aeroSnapped && r.aeroPreviewHidden && r.aeroRestored &&
    r.switcherOpen && r.switcherPicked && r.switcherKeys && r.switcherKeyPick &&
    r.notifNoBell && r.notifStartLink && r.notifPanel && r.notifCleared && r.notifClosed && r.toprightClean &&
    r.widgetMenu && r.widgetsHidden && r.widgetsBack &&
    r.startOpen && r.startSearch && r.startSearchOpens && r.startRecent && r.startCommand && r.startCommandRuns &&
    r.taskbar && r.taskbarMin && r.taskbarRestore &&
    r.noClockCalendar &&
    r.startKeys && r.startKeysClosed &&
    r.osVersion && r.aboutLink && r.about && r.lockLink && r.locked && r.unlocked && r.startReload && r.winLock && r.ontopBase && r.ontopMenu && r.ontopApplied && r.opacityApplied && r.pinLink && r.pinPrompt && r.pinAsk && r.pinWrong && r.pinRight &&
    r.polWin && r.activeChrome && r.winSnap && r.snapNoResize && r.sysMenu && r.altF4 &&
    r.dockMinToggle && r.dockRestoreToggle && r.sessionExit && r.sessionRestore &&
    r.twoShortcuts && r.shortcutRenameInput && r.shortcutAlias && r.shortcutPropsMenu && r.shortcutProps &&
    r.marquee && r.selectAllDesk && r.gridMenu && r.gridAligned && r.deskKeyNav &&
    r.binDraggable && r.widgetPickerMenu && r.widgetPicker && r.widgetHiddenLive && r.widgetCancel && r.tileMenu && r.tiled && r.spacesSetup && r.spaceAdded && r.spaceBack && r.spaceMoveMenu && r.spaceMoved && r.spaceShow && r.explorerCommand && r.explorerOpen && r.explorerSearch &&
    r.widgetButtons && r.widgetCalendar && r.widgetCalendarClosed && r.widgetCases && r.widgetSpaces &&
    r.wallDefault && r.wallMenu && r.wallDialog && r.wallLive && r.wallTransDefault && r.wallTransLive &&
    r.wallHideLive && r.wallCancel && r.wallUploadPreview && r.wallSaved &&
    r.personalizeMenu && r.personalizeDialog && r.themeChips && r.themeApplied && r.accentLive && r.contrastLive && r.motionLive && r.themeSaved && r.themeDeleted && r.personalizeCancel &&
    r.skinLight && r.skinSegoe && r.skinButton && r.skinScheme && r.skinSummary && !errs.length;
  if (!ok) { console.error('fail  desktop mode: ' + JSON.stringify({ r, errs })); process.exit(1); }
  console.log('ok    desktop shell: dock, Start menu, taskbar and windows');
})().catch((e) => { console.error(e); process.exit(1); });
