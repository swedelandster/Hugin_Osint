#!/usr/bin/env node
/* Hugin Studio smoke + parity test: the new shell must keep every legacy tab,
   handler, data contract and keyboard/palette flow working while replacing the
   navigation with the sidebar workspace layout. */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const STUDIO = path.join(ROOT, 'Hugin_Studio.html');
const CLASSIC = path.join(ROOT, 'Hugin.html');

let failures = 0;
const ok = (m) => console.log('ok    ' + m);
const fail = (m) => { failures++; console.error('FAIL  ' + m); };
const check = (cond, m) => { if (cond) ok(m); else fail(m); };

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    studio test: skipped (playwright not installed)'); return; }

  check(fs.existsSync(STUDIO), 'Hugin_Studio.html exists');
  const studioHtml = fs.readFileSync(STUDIO, 'utf8');
  const classicHtml = fs.readFileSync(CLASSIC, 'utf8');
  check(studioHtml.includes('id="hugin-studio-style"') && studioHtml.includes('id="hugin-studio-script"'), 'Studio artifacts are injected into Hugin_Studio.html');
  check(studioHtml.includes('<title>Hugin Studio</title>'), 'Studio title is branded');
  check(!classicHtml.includes('id="hugin-studio-style"') && !classicHtml.includes('hugin-studio-script'), 'Classic Hugin.html has no Studio layer');
  check(!classicHtml.includes('<html lang="en" class="hugin-studio">'), 'Classic html tag stays untouched');

  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('file://' + STUDIO);
  await page.waitForTimeout(2800);
  await page.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await page.waitForTimeout(350);

  /* Shell structure */
  const shell = await page.evaluate(() => ({
    studioClass: document.documentElement.classList.contains('hugin-studio') && document.body.classList.contains('hugin-studio'),
    sidebar: !!document.querySelector('#st-sidebar #tab-list'),
    brand: document.querySelector('#st-sidebar .st-brand-name')?.textContent.trim(),
    brandMark: !!document.querySelector('#st-sidebar .st-brand-mark svg'),
    sidebarTabs: document.querySelectorAll('#st-sidebar #tab-list > li').length,
    tabListClass: document.getElementById('tab-list')?.classList.contains('st-nav'),
    pinSlot: !!document.querySelector('#st-sidebar #topbar-logo-slot'),
    footerControls: !!document.querySelector('#st-sidebar .st-side-foot .od-head-bottom-actions #od-ui-mode'),
    serverBtn: !!document.querySelector('#st-sidebar .st-side-foot #od-srv-nav-toggle'),
    localCard: !!document.querySelector('#st-sidebar .st-local-card'),
    pageTitle: document.getElementById('st-page-title')?.textContent,
    pageSub: document.getElementById('st-page-sub')?.textContent,
    paletteBtn: !!document.querySelector('.topbar-controls #od-pal-open-btn.st-cmd'),
    menuBtn: !!document.getElementById('st-menu-btn'),
    docTitle: document.title,
    groupLabels: [...document.querySelectorAll('#tab-list > li.st-group-start')].map((li) => li.getAttribute('data-st-group')),
    workspaceOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    legacyGridHidden: getComputedStyle(document.body, '::before').content === 'none' || getComputedStyle(document.body, '::before').display === 'none'
  }));
  check(shell.studioClass, 'Studio scope classes are applied to html/body');
  check(shell.sidebar && shell.tabListClass && shell.sidebarTabs === 12, 'All 12 legacy tabs are preserved inside the sidebar');
  check(shell.brand === 'HuginStudio', 'Sidebar brand shows Hugin Studio');
  check(shell.brandMark, 'Sidebar brand mark SVG is present');
  check(shell.pinSlot && shell.footerControls && shell.serverBtn && shell.localCard, 'Logo slot, Basic/Advanced, helper server and local-first card live in the sidebar');
  check(shell.pageTitle === 'Dashboard' && /Overview of cases/.test(shell.pageSub || ''), 'Page header shows title and subtitle');
  check(shell.paletteBtn && shell.menuBtn, 'Command palette button and mobile menu button are wired');
  check(shell.docTitle.includes('Hugin Studio'), 'Document title is branded Hugin Studio');
  check(['Overview', 'Discover', 'Analysis', 'Workflow', 'System'].every((g) => shell.groupLabels.includes(g)), 'Sidebar group labels are generated');
  check(shell.workspaceOverflow <= 0, 'Desktop layout has no horizontal overflow');
  check(shell.legacyGridHidden, 'Legacy cyber grid pseudo-element is hidden');

  /* Move the palette button ahead of controls and verify layout */
  const order = await page.evaluate(() => {
    const c = document.querySelector('.topbar-controls');
    return c ? c.firstElementChild?.id : '';
  });
  check(order === 'od-pal-open-btn', 'Command palette is the first topbar control');

  /* Every legacy tab still switches and updates the shell header */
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
    await page.waitForTimeout(220);
    const state = await page.evaluate(() => {
      const active = document.querySelector('main.workspace > .tab-content.active');
      const dash = document.getElementById('dashboard-tab');
      return {
        activeId: active ? active.id : '',
        pins: !!(dash && dash.classList.contains('od-show-pins')),
        title: document.getElementById('st-page-title')?.textContent || '',
        docTitle: document.title,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
      };
    });
    const sid = (t.oc.match(/odSwitchTab\('([^']+)'/) || [])[1] || '';
    const expectedActive = sid === 'user-tab' ? 'dashboard-tab' : sid;
    if (!state.activeId || state.activeId !== expectedActive || (sid === 'user-tab' && !state.pins)) {
      fail('tab ' + t.label + ' did not activate ' + sid + ' (got ' + state.activeId + ')');
      tabsOk = false;
    }
    if (expected[sid] && state.title !== expected[sid]) { fail('tab ' + t.label + ' header title is "' + state.title + '"'); tabsOk = false; }
    if (!state.docTitle.includes('Hugin Studio')) { fail('tab ' + t.label + ' lost branded document title'); tabsOk = false; }
    if (state.overflow > 0) { fail('tab ' + t.label + ' causes horizontal overflow (' + state.overflow + 'px)'); tabsOk = false; }
  }
  if (tabsOk) ok('All 12 tabs switch, update the Studio header and avoid overflow');

  /* My Pins routes through Dashboard and updates the header */
  await page.evaluate(() => {
    const li = [...document.querySelectorAll('#tab-list > li')].find((x) => (x.getAttribute('onclick') || '').includes('user-tab'));
    if (li) li.click();
  });
  await page.waitForTimeout(250);
  const pins = await page.evaluate(() => ({
    header: document.getElementById('st-page-title')?.textContent,
    dashPins: document.getElementById('dashboard-tab')?.classList.contains('od-show-pins'),
    userLiHidden: getComputedStyle(document.getElementById('tab-user-li')).display === 'none'
  }));
  check(pins.header === 'My Pins' && pins.dashPins && pins.userLiHidden, 'My Pins still routes through Dashboard');

  /* Hover must not switch tabs in Studio (legacy hover-switch neutralized) */
  await page.evaluate(() => {
    const li = [...document.querySelectorAll('#tab-list > li')].find((x) => (x.getAttribute('onclick') || '').includes('dashboard-tab'));
    if (li) li.click();
  });
  await page.waitForTimeout(250);
  await page.locator('#tab-list > li').nth(1).hover();
  await page.waitForTimeout(420);
  const hoverActive = await page.evaluate(() => document.querySelector('main.workspace > .tab-content.active')?.id);
  check(hoverActive === 'dashboard-tab', 'Hovering sidebar items does not switch tabs');

  /* Full content workspace redesign checks */
  await page.evaluate(() => {
    const li = [...document.querySelectorAll('#tab-list > li')].find((x) => (x.getAttribute('onclick') || '').includes('geo-tab'));
    if (li) li.click();
  });
  await page.waitForTimeout(450);
  const geo = await page.evaluate(() => {
    const tab = document.getElementById('geo-tab');
    const mason = tab.querySelector('.od-masonry');
    const nav = tab.querySelector('.st-hub-nav');
    const hubs = [...tab.querySelectorAll('details.od-hub')];
    const openHub = tab.querySelector('details.od-hub[open]');
    const summary = openHub ? openHub.querySelector(':scope > summary') : null;
    const ic = summary ? summary.querySelector('.od-blk-ic') : null;
    const title = summary ? summary.querySelector('span:not([class]), h3') : null;
    const ir = ic ? ic.getBoundingClientRect() : null;
    const tr = title ? title.getBoundingClientRect() : null;
    const nested = tab.querySelector('.od-hub-panel > .od-hub-slot > details.card');
    return {
      singleCol: mason ? getComputedStyle(mason).gridTemplateColumns.split(' ').filter(Boolean).length === 1 : false,
      navChips: nav ? nav.querySelectorAll('.st-hub-chip').length : 0,
      hubCount: hubs.length,
      icon: ir ? [ir.width, ir.height] : [0, 0],
      gap: ir && tr ? tr.left - ir.right : 0,
      flatNested: nested ? getComputedStyle(nested).borderTopWidth === '0px' : false
    };
  });
  check(geo.singleCol && geo.hubCount >= 3, 'Tool workspaces use a full-width single-column hub layout');
  check(geo.navChips === geo.hubCount, 'Section jump navigator is generated for tool workspaces');
  check(geo.icon[0] >= 30 && geo.icon[1] >= 30 && geo.gap >= 4, 'Hub headers render size-stable icon tiles without overlapping titles');
  check(geo.flatNested, 'Nested tool cards are flattened inside hub panels');

  const navTabs = await page.evaluate(() => ['geo-tab', 'bc-net-tab', 'bc-img-tab', 'bc-id-tab', 'tools-tab'].map((id) => {
    const t = document.getElementById(id);
    return !!(t && t.querySelector('.st-hub-nav .st-hub-chip'));
  }));
  check(navTabs.every(Boolean), 'All tool tabs expose a section jump navigator');

  const chipOpened = await page.evaluate(async () => {
    const tab = document.getElementById('geo-tab');
    const chips = tab.querySelectorAll('.st-hub-chip');
    const hubs = [...tab.querySelectorAll('details.od-hub')];
    const target = hubs[1];
    if (!target || !chips[1]) return false;
    target.open = false;
    chips[1].click();
    await new Promise((r) => setTimeout(r, 180));
    return target.open;
  });
  check(chipOpened, 'Section chips open the matching hub section');

  await page.evaluate(() => {
    const li = [...document.querySelectorAll('#tab-list > li')].find((x) => (x.getAttribute('onclick') || '').includes('dashboard-tab'));
    if (li) li.click();
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(300);
  const dash = await page.evaluate(() => {
    const m = document.querySelector('#dashboard-tab .od-ov-metrics');
    const meta = document.querySelector('#dashboard-tab .od-ov-meta');
    const hero = document.getElementById('od-welcome');
    return {
      metrics: m ? getComputedStyle(m).gridTemplateColumns.split(' ').filter(Boolean).length : 0,
      metaRow: meta ? getComputedStyle(meta).flexDirection === 'row' : false,
      heroBg: hero ? getComputedStyle(hero).backgroundImage.includes('gradient') : false
    };
  });
  check(dash.heroBg && dash.metrics === 7, 'Dashboard renders a hero banner and KPI bento grid');
  check(dash.metaRow, 'Dashboard overview metadata stays in a single row');

  await page.evaluate(() => {
    const li = [...document.querySelectorAll('#tab-list > li')].find((x) => (x.getAttribute('onclick') || '').includes('api-tab'));
    if (li) li.click();
  });
  await page.waitForTimeout(350);
  const api = await page.evaluate(() => {
    const tab = document.getElementById('api-tab');
    const row = tab.querySelector('.od-check-row');
    const ic = tab.querySelector('details.card > summary .od-blk-ic');
    const ir = ic ? ic.getBoundingClientRect() : null;
    return {
      rowRadius: row ? getComputedStyle(row).borderRadius : '',
      icon: ir ? [ir.width, ir.height] : [0, 0]
    };
  });
  check(api.rowRadius === '12px' && api.icon[0] >= 31 && api.icon[0] <= 33 && api.icon[1] >= 31 && api.icon[1] <= 33, 'API settings workspace uses unified controls and card headers');

  /* Command palette overlay + Escape */
  await page.locator('#od-pal-open-btn').click();
  await page.waitForTimeout(300);
  const pal = await page.evaluate(() => {
    const p = document.getElementById('od-palette');
    const r = p.getBoundingClientRect();
    const box = p.querySelector('.od-palette-box').getBoundingClientRect();
    return { hidden: p.hidden, r: [r.x, r.y, r.width, r.height], box: [box.x, box.y, box.width, box.height], pos: getComputedStyle(p).position };
  });
  check(!pal.hidden && pal.pos === 'fixed', 'Command palette is a fixed full-screen overlay');
  check(pal.r[0] === 0 && pal.r[1] === 0 && pal.r[2] >= 1440 && pal.r[3] >= 899, 'Palette overlay covers the viewport');
  check(pal.box[0] > 0 && pal.box[1] >= 0 && pal.box[1] < 260 && pal.box[2] < 1440, 'Palette dialog is centered near the top');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  check(await page.evaluate(() => document.getElementById('od-palette').hidden), 'Escape closes the command palette');

  /* Dark mode */
  await page.locator('#od-theme-toggle').click();
  await page.waitForTimeout(250);
  const dark = await page.evaluate(() => ({
    bodyLight: document.body.classList.contains('light-theme'),
    htmlLight: document.documentElement.classList.contains('light-theme'),
    bg: getComputedStyle(document.body).backgroundColor,
    color: getComputedStyle(document.body).color
  }));
  check(!dark.bodyLight && !dark.htmlLight, 'Theme toggle switches Studio to dark mode');
  await page.screenshot({ path: path.join(ROOT, 'tests', '.studio-test-dark.png') }).catch(() => {});
  await page.locator('#od-theme-toggle').click();
  await page.waitForTimeout(200);
  check(await page.evaluate(() => document.body.classList.contains('light-theme')), 'Theme toggle returns to light mode');

  /* Basic / Advanced mode still filters tabs */
  await page.evaluate(() => { try { odUiModeToggle(); } catch (e) {} });
  await page.waitForTimeout(300);
  const basic = await page.evaluate(() => [...document.querySelectorAll('#tab-list > li')].filter((li) => getComputedStyle(li).display !== 'none').map((li) => li.textContent.trim()));
  check(basic.length === 3 && basic.some((t) => /Dashboard/i.test(t)) && basic.some((t) => /Dork/i.test(t)) && basic.some((t) => /Cases/i.test(t)), 'Basic mode shows Dashboard, Dork Generator and Cases');
  await page.evaluate(() => { try { odUiModeToggle(); } catch (e) {} });
  await page.waitForTimeout(300);
  const advCount = await page.evaluate(() => [...document.querySelectorAll('#tab-list > li')].filter((li) => getComputedStyle(li).display !== 'none').length);
  check(advCount >= 11, 'Advanced mode restores the remaining tabs');

  /* Mobile drawer */
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: 'UTC' });
  const mobile = await mobileCtx.newPage();
  mobile.on('pageerror', (e) => errors.push(e.message));
  await mobile.goto('file://' + STUDIO);
  await mobile.waitForTimeout(2800);
  await mobile.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await mobile.waitForTimeout(300);
  const closed = await mobile.evaluate(() => ({
    sidebarX: document.querySelector('#st-sidebar').getBoundingClientRect().x,
    menuVisible: getComputedStyle(document.getElementById('st-menu-btn')).display !== 'none',
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
  }));
  check(closed.menuVisible && closed.sidebarX < 0, 'Mobile sidebar is hidden behind a menu button');
  check(closed.overflow <= 0, 'Mobile layout has no horizontal overflow');
  await mobile.locator('#st-menu-btn').click();
  await mobile.waitForTimeout(350);
  const opened = await mobile.evaluate(() => ({
    open: document.body.classList.contains('st-nav-open'),
    sidebarX: document.querySelector('#st-sidebar').getBoundingClientRect().x,
    scrim: getComputedStyle(document.getElementById('st-scrim')).visibility
  }));
  check(opened.open && opened.sidebarX >= 0 && opened.scrim === 'visible', 'Mobile drawer opens with scrim');
  await mobile.locator('#tab-list > li').nth(1).click();
  await mobile.waitForTimeout(350);
  const afterClick = await mobile.evaluate(() => ({
    open: document.body.classList.contains('st-nav-open'),
    active: document.querySelector('main.workspace > .tab-content.active')?.id,
    title: document.getElementById('st-page-title')?.textContent
  }));
  check(!afterClick.open && afterClick.active === 'generator-tab' && afterClick.title === 'Dork Generator', 'Choosing a mobile nav item switches tab and closes the drawer');
  await mobile.screenshot({ path: path.join(ROOT, 'tests', '.studio-test-mobile.png') }).catch(() => {});
  await mobileCtx.close();

  check(errors.length === 0, 'No uncaught page errors (' + errors.slice(0, 2).join(' | ') + ')');

  await context.close();
  await browser.close();
  try { fs.unlinkSync(path.join(ROOT, 'tests', '.studio-test-dark.png')); } catch (e) {}
  try { fs.unlinkSync(path.join(ROOT, 'tests', '.studio-test-mobile.png')); } catch (e) {}

  if (failures) {
    console.error('\nstudio test: ' + failures + ' failure(s)');
    process.exit(1);
  }
  console.log('\nstudio test: all checks passed');
})().catch((e) => { console.error('FAIL  studio test crashed: ' + (e && e.stack || e)); process.exit(1); });
