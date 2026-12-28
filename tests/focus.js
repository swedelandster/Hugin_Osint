#!/usr/bin/env node
/* Hugin Focus smoke + parity test: the third standalone build adds a new
   spatial structure (top ribbon + contextual outline split-pane) while keeping
   every legacy tab, handler, data contract and the classic/Studio artifacts
   intact. */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const FOCUS = path.join(ROOT, 'Hugin_Focus.html');
const STUDIO = path.join(ROOT, 'Hugin_Studio.html');
const CLASSIC = path.join(ROOT, 'Hugin.html');

let failures = 0;
const ok = (m) => console.log('ok    ' + m);
const fail = (m) => { failures++; console.error('FAIL  ' + m); };
const check = (cond, m) => { if (cond) ok(m); else fail(m); };

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    focus test: skipped (playwright not installed)'); return; }

  check(fs.existsSync(FOCUS), 'Hugin_Focus.html exists');
  const focusHtml = fs.readFileSync(FOCUS, 'utf8');
  const studioHtml = fs.readFileSync(STUDIO, 'utf8');
  const classicHtml = fs.readFileSync(CLASSIC, 'utf8');
  check(focusHtml.includes('id="hugin-focus-style"') && focusHtml.includes('id="hugin-focus-script"') && focusHtml.includes('id="hugin-focus-base"'), 'Focus layer is injected into Hugin_Focus.html');
  check(focusHtml.includes('<title>Hugin Focus</title>') && focusHtml.includes('class="hugin-studio hugin-focus"'), 'Focus artifact is branded and scoped');
  const noFocusLayer = (html) => !html.includes('id="hugin-focus-style"') && !html.includes('id="hugin-focus-script"') && !html.includes('class="hugin-studio hugin-focus"');
  check(noFocusLayer(classicHtml) && noFocusLayer(studioHtml), 'Classic and Studio artifacts do not load the Focus layer');

  /* Every legacy tab section + inline handler is present in the Focus artifact */
  const sectionIds = ['dashboard-tab', 'generator-tab', 'geo-tab', 'bc-net-tab', 'bc-img-tab', 'bc-id-tab', 'er-map-tab', 'case-tab', 'ai-tab', 'api-tab', 'user-tab', 'tools-tab'];
  const sectionsOk = sectionIds.every((id) => focusHtml.includes('id="' + id + '"'));
  const handlersOk = ['odSwitchTab', 'odPalOpen', 'odUiModeToggle', 'odThemeToggle', 'odFullscreenToggle']
    .every((fn) => focusHtml.includes(fn));
  check(sectionsOk && handlersOk, 'All 12 tab sections and core handlers are preserved in Focus');
  const desktopGone = !focusHtml.includes('id="od-desktop-toggle"') &&
    !focusHtml.includes('window.odDesktopToggle') &&
    !focusHtml.includes('od-desk-wall') &&
    !focusHtml.includes('od-sc-desk-title');
  check(desktopGone, 'Focus omits the entire OS desktop shell (toggle, icons, shortcuts and desktop styles)');

  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('file://' + FOCUS);
  await page.waitForTimeout(2800);
  await page.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await page.waitForTimeout(400);

  const shell = await page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const rect = (s) => { const e = q(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
    return {
      focusClasses: document.documentElement.classList.contains('hugin-focus') && document.body.classList.contains('hugin-focus'),
      sidebar: rect('#fx-sidebar'),
      sidebarBrand: !!q('#fx-sidebar .fx-side-brand .fx-brand-name'),
      sidebarTabs: !!q('#fx-sidebar #tab-list > li'),
      ribbonTabs: document.querySelectorAll('#tab-list > li').length,
      sidebarRows: new Set([...document.querySelectorAll('#tab-list > li')].map((li) => Math.round(li.getBoundingClientRect().y))).size,
      brand: q('.fx-brand-name')?.textContent.replace(/\s+/g, ' ').trim(),
      brandMark: !!q('.fx-brand-mark svg'),
      crumb: q('#fx-crumb-current')?.textContent,
      topbar: rect('.topbar'),
      outline: rect('#fx-outline'),
      workspace: rect('main.workspace'),
      outlineItems: document.querySelectorAll('#fx-outline-nav .fx-outline-item').length,
      outlineSub: q('#fx-outline-sub')?.textContent,
      moduleCount: q('#fx-module-count')?.textContent,
      activeAria: q('#tab-list > li.active')?.getAttribute('aria-current'),
      mastheadTitle: q('#fx-masthead-title')?.textContent,
      mastheadSub: q('#fx-masthead-sub')?.textContent,
      statusbar: rect('#fx-statusbar'),
      palette: !!q('.topbar-controls #od-pal-open-btn.fx-cmd'),
      headActions: !!q('.topbar-brand .od-head-bottom-actions #od-ui-mode'),
      serverBtn: !!q('.topbar-brand .od-head-bottom-actions #od-srv-nav-toggle'),
      foldBtn: !!q('.topbar-controls #od-foldall-btn'),
      localCard: !!q('#fx-sidebar .fx-side-foot'),
      menuBtn: !!q('.topbar #fx-menu-btn'),
      docTitle: document.title,
      topbarH: Math.round(q('.topbar').getBoundingClientRect().height),
      fxTopH: parseInt(getComputedStyle(document.documentElement).getPropertyValue('--fx-top-h'), 10),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      legacyGridHidden: getComputedStyle(document.body, '::before').content === 'none' || getComputedStyle(document.body, '::before').display === 'none',
      bodyPadLeft: getComputedStyle(document.body).paddingLeft
    };
  });
  check(shell.focusClasses, 'Focus scope classes are applied to html/body');
  check(shell.sidebar && shell.sidebar.x === 0 && shell.sidebar.w >= 220 && shell.sidebarBrand && shell.sidebarTabs && shell.ribbonTabs === 12, 'All 12 legacy modules live in the left sidebar navigation');
  check(shell.sidebarRows === 12, 'Sidebar modules are stacked vertically in one column');
  check(shell.brand === 'Hugin Focus' && shell.brandMark, 'Brand mark and Hugin Focus name are present');
  check(shell.crumb === 'Dashboard' && shell.mastheadTitle === 'Dashboard' && /Overview of cases/.test(shell.mastheadSub || ''), 'Breadcrumb, masthead and inspector show the active module');
  check(shell.outline && shell.outline.x > shell.workspace.x && shell.workspace.x >= shell.sidebar.w - 1 && shell.topbar.x >= shell.sidebar.w - 1, 'App shell places sidebar left, canvas center and page inspector right');
  const modern = await page.evaluate(() => {
    const panel = document.querySelector('#fx-outline .fx-outline-panel');
    const title = document.querySelector('#fx-masthead-title');
    const groupStart = document.querySelector('#tab-list > li.fx-group-start');
    const pcs = panel ? getComputedStyle(panel) : null;
    const gcs = groupStart ? getComputedStyle(groupStart, '::before') : null;
    return {
      panel: !!panel && parseFloat(pcs.borderRadius) >= 16 && pcs.boxShadow !== 'none',
      groups: !!groupStart && gcs.display !== 'none' && /["']/.test(gcs.content),
      sans: !!title && !/Iowan|Palatino|Georgia|Times/i.test(getComputedStyle(title).fontFamily),
      sidebarNav: getComputedStyle(document.querySelector('#tab-list')).flexDirection === 'column'
    };
  });
  check(modern.panel && modern.groups && modern.sans && modern.sidebarNav, 'Modern logical layout is applied (grouped sidebar rail, glass page inspector, sans display type)');
  check(shell.outlineItems >= 3 && /sections in this workspace/i.test(shell.outlineSub || ''), 'Page inspector is populated from dashboard cards with a live section count');
  check(shell.moduleCount === '12 modules' && shell.activeAria === 'page', 'Sidebar shows the active module count and marks the current module for assistive tech');
  check(shell.statusbar && shell.statusbar.y + shell.statusbar.h <= 900 && shell.statusbar.x < shell.sidebar.w, 'Focus status bar sits at the bottom of the sidebar');
  check(shell.palette && shell.headActions && shell.serverBtn && shell.foldBtn && shell.localCard && shell.menuBtn, 'Command palette, Basic/Advanced, helper server, fold-all, local-first card and menu button are wired');
  const desktopRuntime = await page.evaluate(() => {
    const modal = document.getElementById('od-shortcuts-modal');
    return {
      toggle: !!document.getElementById('od-desktop-toggle'),
      desktop: !!document.getElementById('od-desktop'),
      fn: typeof window.odDesktopToggle,
      dockIcons: document.querySelectorAll('.od-desk-dock, .od-desk-icon, .od-desk-shortcut, .od-desk-folder').length,
      shortcutGroup: !!(modal && modal.querySelector('#od-sc-desk-title')),
      shortcutsBtn: !!document.getElementById('od-shortcuts-btn')
    };
  });
  check(!desktopRuntime.toggle && !desktopRuntime.desktop && desktopRuntime.fn === 'undefined' && desktopRuntime.dockIcons === 0 && !desktopRuntime.shortcutGroup, 'Focus has no OS desktop, desktop icons, desktop shortcuts or OS shortcut section at runtime');
  check(desktopRuntime.shortcutsBtn, 'General keyboard shortcut overview remains available');
  const teamTip = await page.evaluate(() => {
    const btn = document.getElementById('od-teamauth-btn');
    return btn ? {
      hasTip: btn.classList.contains('has-tip'),
      tip: btn.getAttribute('data-tip') || '',
      isLast: btn.parentNode && btn.parentNode.lastElementChild === btn
    } : null;
  });
  check(teamTip && teamTip.hasTip && teamTip.tip.length > 0 && teamTip.isLast, 'Team access icon is the last topbar control and has a tooltip');
  check(shell.docTitle.includes('Hugin Focus'), 'Document title is branded Hugin Focus');
  check(shell.overflow <= 0 && shell.bodyPadLeft === '0px', 'Desktop layout has no horizontal overflow and no legacy body sidebar offset');
  check(Math.abs(shell.topbarH - shell.fxTopH) <= 1, 'Sticky inspector offset tracks the measured command-bar height');
  check(shell.legacyGridHidden, 'Legacy cyber grid pseudo-element is hidden');

  /* Every legacy tab switches, updates Focus chrome and stays overflow-free */
  const tabs = await page.evaluate(() => [...document.querySelectorAll('#tab-list > li')].map((li) => ({
    label: li.textContent.trim(),
    oc: li.getAttribute('onclick') || ''
  })));
  const expected = {
    'generator-tab': 'Dork Generator', 'geo-tab': 'Geo Location', 'bc-net-tab': 'Network',
    'bc-img-tab': 'Images', 'bc-id-tab': 'Identity', 'er-map-tab': 'Graph', 'case-tab': 'Cases',
    'ai-tab': 'AI Agent', 'api-tab': 'API & Proxy', 'user-tab': 'My Pins', 'tools-tab': 'Quick Tools',
    'dashboard-tab': 'Dashboard'
  };
  let tabsOk = true;
  for (const t of tabs) {
    await page.evaluate((oc) => {
      const li = [...document.querySelectorAll('#tab-list > li')].find((x) => (x.getAttribute('onclick') || '') === oc);
      if (li) li.click();
    }, t.oc);
    await page.waitForTimeout(260);
    const state = await page.evaluate(() => {
      const active = document.querySelector('main.workspace > .tab-content.active');
      const dash = document.getElementById('dashboard-tab');
      return {
        activeId: active ? active.id : '',
        pins: !!(dash && dash.classList.contains('od-show-pins')),
        title: document.getElementById('fx-masthead-title')?.textContent || '',
        crumb: document.getElementById('fx-crumb-current')?.textContent || '',
        docTitle: document.title,
        outlineTitle: document.getElementById('fx-outline-title')?.textContent || '',
        outlineEmpty: !!document.querySelector('#fx-outline-nav .fx-outline-empty'),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        topbarH: Math.round(document.querySelector('.topbar').getBoundingClientRect().height),
        fxTopH: parseInt(getComputedStyle(document.documentElement).getPropertyValue('--fx-top-h'), 10)
      };
    });
    const sid = (t.oc.match(/odSwitchTab\('([^']+)'/) || [])[1] || '';
    const expectedActive = sid === 'user-tab' ? 'dashboard-tab' : sid;
    if (!state.activeId || state.activeId !== expectedActive || (sid === 'user-tab' && !state.pins)) {
      fail('tab ' + t.label + ' did not activate ' + sid + ' (got ' + state.activeId + ')');
      tabsOk = false;
    }
    if (expected[sid] && (state.title !== expected[sid] || state.crumb !== expected[sid] || state.outlineTitle !== expected[sid])) {
      fail('tab ' + t.label + ' chrome is out of sync (title "' + state.title + '", crumb "' + state.crumb + '")');
      tabsOk = false;
    }
    if (!state.docTitle.includes('Hugin Focus')) { fail('tab ' + t.label + ' lost branded document title'); tabsOk = false; }
    if (state.overflow > 0) { fail('tab ' + t.label + ' causes horizontal overflow (' + state.overflow + 'px)'); tabsOk = false; }
    if (Math.abs(state.topbarH - state.fxTopH) > 1) { fail('tab ' + t.label + ' left the inspector offset stale'); tabsOk = false; }
    if (sid !== 'user-tab' && state.outlineEmpty) { fail('tab ' + t.label + ' has an empty inspector'); tabsOk = false; }
  }
  if (tabsOk) ok('All 12 tabs switch, update sidebar/command bar/masthead/inspector and avoid overflow');

  /* My Pins routes through Dashboard and updates the chrome */
  await page.evaluate(() => {
    const li = [...document.querySelectorAll('#tab-list > li')].find((x) => (x.getAttribute('onclick') || '').includes('user-tab'));
    if (li) li.click();
  });
  await page.waitForTimeout(300);
  const pins = await page.evaluate(() => ({
    title: document.getElementById('fx-masthead-title')?.textContent,
    group: document.getElementById('fx-masthead-group')?.textContent,
    dashPins: document.getElementById('dashboard-tab')?.classList.contains('od-show-pins')
  }));
  check(pins.title === 'My Pins' && pins.group === 'System' && pins.dashPins, 'My Pins still routes through Dashboard with Focus metadata');

  /* Legacy hover-to-switch is preserved on the ribbon */
  await page.evaluate(() => {
    const li = [...document.querySelectorAll('#tab-list > li')].find((x) => (x.getAttribute('onclick') || '').includes('dashboard-tab'));
    if (li) li.click();
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(300);
  await page.locator('#tab-list > li').nth(1).hover();
  await page.waitForTimeout(420);
  const hover = await page.evaluate(() => ({
    active: document.querySelector('main.workspace > .tab-content.active')?.id,
    title: document.getElementById('fx-masthead-title')?.textContent,
    crumb: document.getElementById('fx-crumb-current')?.textContent
  }));
  check(hover.active === 'generator-tab' && hover.title === 'Dork Generator' && hover.crumb === 'Dork Generator', 'Hovering a sidebar module switches to it and syncs the Focus chrome');

  /* Outline jumps to a card, opens it and syncs the active outline item */
  await page.evaluate(() => {
    const li = [...document.querySelectorAll('#tab-list > li')].find((x) => (x.getAttribute('onclick') || '').includes('generator-tab'));
    if (li) li.click();
  });
  await page.waitForTimeout(550);
  const outlineBefore = await page.evaluate(() => ({
    title: document.getElementById('fx-outline-title')?.textContent,
    items: [...document.querySelectorAll('#fx-outline-nav .fx-outline-item')].map((b) => b.textContent.replace(/^\d+/, '').trim()),
    targetOpen: document.getElementById('od-dork-extras2-card')?.open
  }));
  check(outlineBefore.title === 'Dork Generator' && outlineBefore.items.length >= 2 && outlineBefore.items[0].includes('Dork Field'), 'Outline lists the active tab sections');
  await page.evaluate(() => {
    const items = [...document.querySelectorAll('#fx-outline-nav .fx-outline-item')];
    const idx = items.findIndex((b) => (b.getAttribute('data-fx-outline') || '') === 'od-dork-extras2-card');
    (items[idx] || items[1]).click();
  });
  await page.waitForTimeout(1000);
  const outlineAfter = await page.evaluate(() => {
    const card = document.getElementById('od-dork-extras2-card');
    const topbar = document.querySelector('.topbar').getBoundingClientRect();
    return {
      open: card.open,
      top: Math.round(card.getBoundingClientRect().top),
      topbarBottom: Math.round(topbar.bottom),
      scrollY: Math.round(window.scrollY),
      active: document.querySelector('#fx-outline-nav .fx-outline-item.is-active')?.getAttribute('data-fx-outline') || ''
    };
  });
  check(outlineAfter.open && outlineAfter.scrollY > 0 && outlineAfter.top >= outlineAfter.topbarBottom - 2, 'Outline click opens the card and scrolls it below the sticky header');
  check(outlineAfter.active === 'od-dork-extras2-card', 'Outline scroll-spy marks the jumped section active');

  /* Long inspector lists scroll inside their panel; the sidebar footer stays docked */
  await page.evaluate(() => {
    const li = [...document.querySelectorAll('#tab-list > li')].find((x) => (x.getAttribute('onclick') || '').includes('case-tab'));
    if (li) li.click();
  });
  await page.waitForTimeout(400);
  const outlineFit = await page.evaluate(() => {
    const nav = document.getElementById('fx-outline-nav');
    const panel = document.querySelector('#fx-outline .fx-outline-panel');
    const sideNav = document.getElementById('tab-list');
    const sideFoot = document.querySelector('#fx-sidebar .fx-side-foot');
    if (!nav || !panel || !sideNav || !sideFoot) return { ok: false };
    const n = nav.getBoundingClientRect(), p = panel.getBoundingClientRect();
    const sn = sideNav.getBoundingClientRect(), sf = sideFoot.getBoundingClientRect();
    return {
      ok: getComputedStyle(nav).overflowY === 'auto' && nav.scrollHeight > nav.clientHeight && n.bottom <= p.bottom + 1 && sn.bottom <= sf.top + 1,
      navBottom: Math.round(n.bottom),
      panelBottom: Math.round(p.bottom),
      sideNavBottom: Math.round(sn.bottom),
      footTop: Math.round(sf.top)
    };
  });
  check(outlineFit.ok, 'Long inspector list scrolls inside its panel and the sidebar footer stays docked');

  /* All modules share the warm Focus surfaces -- no legacy white/blue panels */
  const whiteSurfaces = [];
  for (const t of tabs) {
    await page.evaluate((oc) => {
      const li = [...document.querySelectorAll('#tab-list > li')].find((x) => (x.getAttribute('onclick') || '') === oc);
      if (li) li.click();
      window.scrollTo(0, 0);
    }, t.oc);
    await page.waitForTimeout(280);
    const bad = await page.evaluate(() => {
      const sec = document.querySelector('main.workspace > .tab-content.active');
      if (!sec) return ['no-active-section'];
      sec.querySelectorAll('details').forEach((d) => { d.open = true; });
      const hits = [];
      const selector = '.card, .od-live-block, .od-shot-drop, .od-mega-row, .od-mega-list, .od-mega-field, .od-subcard, .od-tab-filter, .od-case-steps li, .od-sandbox-btn, .eng-cat-all, .hc-online-chip, input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), select, textarea';
      sec.querySelectorAll(selector).forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return;
        const cs = getComputedStyle(el);
        const bg = cs.backgroundColor + ' ' + cs.backgroundImage;
        if (/rgba?\(255, 255, 255|rgba?\(252, 252, 255|rgb\(245, 249, 253\)|rgb\(246, 250, 255\)|rgb\(230, 244, 250\)|rgb\(251, 253, 254\)/.test(bg)) {
          hits.push((el.id || el.className || el.tagName) + ' ' + cs.backgroundColor);
        }
      });
      return hits;
    });
    if (bad.length) whiteSurfaces.push(t.label + ': ' + bad.slice(0, 2).join(', '));
  }
  check(whiteSurfaces.length === 0, 'All modules use the Focus cool surfaces (no legacy white/blue panels)' + (whiteSurfaces.length ? ' [' + whiteSurfaces.slice(0, 2).join('; ') + ']' : ''));
  await page.evaluate(() => {
    const li = [...document.querySelectorAll('#tab-list > li')].find((x) => (x.getAttribute('onclick') || '').includes('dashboard-tab'));
    if (li) li.click();
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(300);

  /* Command palette overlay + Escape */
  await page.locator('#od-pal-open-btn').click();
  await page.waitForTimeout(300);
  const pal = await page.evaluate(() => {
    const p = document.getElementById('od-palette');
    return { hidden: p.hidden, pos: getComputedStyle(p).position };
  });
  check(!pal.hidden && pal.pos === 'fixed', 'Command palette still opens as a fixed overlay');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  check(await page.evaluate(() => document.getElementById('od-palette').hidden), 'Escape closes the command palette');

  /* Dark mode uses the Focus ink/teal tokens */
  await page.locator('#od-theme-toggle').click();
  await page.waitForTimeout(300);
  const dark = await page.evaluate(() => ({
    bodyLight: document.body.classList.contains('light-theme'),
    htmlLight: document.documentElement.classList.contains('light-theme'),
    bg: getComputedStyle(document.body).backgroundColor,
    accent: getComputedStyle(document.body).getPropertyValue('--st-accent').trim(),
    onAccent: getComputedStyle(document.body).getPropertyValue('--fx-on-accent').trim(),
    token: getComputedStyle(document.body).getPropertyValue('--st-bg').trim(),
    ribbonActiveColor: getComputedStyle(document.querySelector('#tab-list > li.active')).color
  }));
  check(!dark.bodyLight && !dark.htmlLight, 'Theme toggle switches Focus to dark mode');
  check(dark.bg === 'rgb(11, 15, 23)' && dark.token === '#0b0f17' && dark.accent === '#2dd4bf' && dark.onAccent === '#04201c', 'Dark mode uses the modern slate and teal tokens');
  await page.locator('#od-theme-toggle').click();
  await page.waitForTimeout(220);
  check(await page.evaluate(() => document.body.classList.contains('light-theme')), 'Theme toggle returns to light mode');

  /* Basic / Advanced mode still filters ribbon items */
  await page.evaluate(() => { try { odUiModeToggle(); } catch (e) {} });
  await page.waitForTimeout(300);
  const basic = await page.evaluate(() => [...document.querySelectorAll('#tab-list > li')].filter((li) => getComputedStyle(li).display !== 'none').map((li) => li.textContent.trim()));
  check(basic.length === 3 && basic.some((t) => /Dashboard/i.test(t)) && basic.some((t) => /Dork/i.test(t)) && basic.some((t) => /Cases/i.test(t)), 'Basic mode shows Dashboard, Dork Generator and Cases');
  check(await page.evaluate(() => document.getElementById('fx-module-count')?.textContent) === '3 modules', 'Sidebar module count follows Basic mode visibility');
  await page.evaluate(() => { try { odUiModeToggle(); } catch (e) {} });
  await page.waitForTimeout(300);
  const advCount = await page.evaluate(() => [...document.querySelectorAll('#tab-list > li')].filter((li) => getComputedStyle(li).display !== 'none').length);
  check(advCount >= 11, 'Advanced mode restores the remaining ribbon tabs');
  check(await page.evaluate(() => document.getElementById('fx-module-count')?.textContent) === '12 modules', 'Sidebar module count is restored in Advanced mode');

  /* Mobile: inspector hides, sidebar becomes a drawer and scrolls the active module into view */
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 640 }, isMobile: true, hasTouch: true, timezoneId: 'UTC' });
  const mobile = await mobileCtx.newPage();
  mobile.on('pageerror', (e) => errors.push(e.message));
  await mobile.goto('file://' + FOCUS);
  await mobile.waitForTimeout(2800);
  await mobile.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await mobile.waitForTimeout(300);
  const mobileShell = await mobile.evaluate(() => ({
    moduleCount: document.getElementById('fx-module-count')?.textContent,
    menuDisplay: getComputedStyle(document.getElementById('fx-menu-btn')).display,
    sidebarVis: getComputedStyle(document.getElementById('fx-sidebar')).visibility,
    outline: getComputedStyle(document.getElementById('fx-outline')).display,
    workspace: !!document.querySelector('#fx-shell main.workspace')
  }));
  check(mobileShell.menuDisplay !== 'none' && mobileShell.sidebarVis === 'hidden' && mobileShell.outline === 'none' && mobileShell.workspace, 'Mobile hides the inspector and keeps the module drawer closed inside the workspace shell');
  check(mobileShell.moduleCount === '12 modules', 'Mobile drawer keeps the module count visible while closed');
  await mobile.locator('#fx-menu-btn').click();
  await mobile.waitForTimeout(350);
  const drawer = await mobile.evaluate(() => ({
    open: document.body.classList.contains('fx-nav-open'),
    vis: getComputedStyle(document.getElementById('fx-sidebar')).visibility,
    x: Math.round(document.getElementById('fx-sidebar').getBoundingClientRect().x)
  }));
  check(drawer.open && drawer.vis === 'visible' && drawer.x === 0, 'Mobile menu button opens the sidebar module drawer');
  await mobile.locator('#tab-list > li').last().click();
  await mobile.waitForTimeout(500);
  const mob = await mobile.evaluate(() => {
    const tabList = document.getElementById('tab-list');
    const active = document.querySelector('#tab-list > li.active');
    const lr = tabList.getBoundingClientRect();
    const ar = active ? active.getBoundingClientRect() : null;
    const activeInView = !!ar && ar.top >= lr.top - 1 && ar.bottom <= lr.bottom + 1;
    return {
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      outline: getComputedStyle(document.getElementById('fx-outline')).display,
      navOpen: document.body.classList.contains('fx-nav-open'),
      sidebarVis: getComputedStyle(document.getElementById('fx-sidebar')).visibility,
      scrollTop: tabList.scrollTop,
      activeInView,
      title: document.getElementById('fx-masthead-title')?.textContent,
      workspace: !!document.querySelector('#fx-shell main.workspace')
    };
  });
  check(mob.outline === 'none' && mob.workspace, 'Mobile keeps the workspace in the shell without the page inspector');
  check(mob.overflow <= 0, 'Mobile layout has no horizontal overflow');
  check(mob.title === 'Quick Tools' && !mob.navOpen && mob.sidebarVis === 'hidden', 'Selecting a module on mobile closes the drawer and updates the chrome');
  check(mob.scrollTop > 0 && mob.activeInView, 'Mobile sidebar scrolls the active module into view');
  await mobileCtx.close();

  check(errors.length === 0, 'No uncaught page errors (' + errors.slice(0, 2).join(' | ') + ')');

  await context.close();
  await browser.close();

  if (failures) {
    console.error('\nfocus test: ' + failures + ' failure(s)');
    process.exit(1);
  }
  console.log('\nfocus test: all checks passed');
})().catch((e) => { console.error('FAIL  focus test crashed: ' + (e && e.stack || e)); process.exit(1); });
