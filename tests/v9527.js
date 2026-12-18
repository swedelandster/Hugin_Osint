#!/usr/bin/env node
/* v9.546: boot without external API calls, visible active tab and case scroll offset. */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('v9527 test skipped (playwright not installed)'); return; }
  if (!fs.existsSync(FILE)) { console.error('Hugin.html missing – run npm run build'); process.exit(1); }
  let browser;
  try { browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] }); }
  catch (e) { console.log('v9527 test skipped (chromium unavailable)'); return; }
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  const external = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    const u = r.url();
    if (/^https?:/.test(u) && !/^https?:\/\/(127\.0\.0\.1|localhost)(:|\/)/.test(u)) external.push(u);
  });
  const started = Date.now();
  await page.goto('file://' + FILE);
  await page.waitForFunction(() => {
    const s = document.getElementById('od-bootscreen');
    return !s || !s.classList.contains('obc-on');
  }, { timeout: 12000 });
  const bootMs = Date.now() - started;
  const bootClosed = await page.evaluate(() => {
    const s = document.getElementById('od-bootscreen');
    return !!s && getComputedStyle(s).display === 'none' && !s.classList.contains('obc-on');
  });
  const apiCalls = external.filter((u) => /api\.shodan|api\.hunter|api\.greynoise|api\.platform\.censys|api\.search\.brave|urlscan\.io\/api/i.test(u));
  const result = await page.evaluate(() => {
    const now = new Date().toISOString();
    const c = { id:'c1', title:'Operation Nightfall', owner:'Analyst', status:'open', priority:'high', summary:'Test', createdAt:now, updatedAt:now, findings:[], notes:[], links:[], custody:[], snapshots:[], tasks:[] };
    localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version:2, cases:[c] }));
    localStorage.setItem('od-case-active', 'c1');
    const ls = document.getElementById('languageSelect'); ls.value = 'en'; ls.dispatchEvent(new Event('change', { bubbles:true })); switchLanguage('en', true);
    if (window.huginCaseReload) window.huginCaseReload();
    document.querySelector('li[data-case-tab]').click();
    const bar = document.querySelector('.main-tabs');
    const li = bar.querySelector('li.active');
    const br = bar.getBoundingClientRect();
    const lr = li.getBoundingClientRect();
    const ws = document.getElementById('hc-workspace');
    const actions = [...document.querySelectorAll('.hc-toolbar .hc-actions button')].map((b) => b.textContent.trim());
    document.querySelector('li[data-key="tab-bc-id"]').click();
    /* v9.697: collection tabs use one continuous masonry flow; older builds
       kept the cards inside a .grid-2. Read the columns from either form. */
    const flow = document.querySelector('#bc-id-tab > .od-masonry-flow');
    const grid = flow || document.querySelector('#bc-id-tab > .grid-2');
    const cols = grid ? [...grid.querySelectorAll(':scope > .od-mason-col')] : [];
    const idCards = cols.length ? cols.map((c) => c.firstElementChild).filter(Boolean) : (grid ? [...grid.querySelectorAll(':scope > .card')].slice(0, 3) : []);
    const tops = idCards.map((e) => Math.round(e.getBoundingClientRect().top));
    return {
      label: li.textContent.trim(),
      tabVisible: lr.left >= br.left - 1 && lr.right <= br.right + 1,
      scrollLeft: bar.scrollLeft,
      scrollMargin: parseFloat(getComputedStyle(ws).scrollMarginTop) || 0,
      actions,
      i18nOk: actions.indexOf('Investigation package') >= 0 && actions.indexOf('Import package') >= 0,
      identityTops: tops,
      identityAligned: tops.length >= 2 && tops.every((t) => Math.abs(t - tops[0]) < 2)
    };
  });
  const ok = bootClosed && bootMs < 6000 && apiCalls.length === 0 && result.tabVisible && result.scrollMargin >= 100 && result.i18nOk && result.identityAligned && !errors.length;
  if (!ok) {
    console.error('FAIL v9.546', JSON.stringify({ bootMs, bootClosed, apiCalls, result, errors }, null, 2));
    await browser.close();
    process.exit(1);
  }
  console.log('ok    boot closes locally (' + bootMs + ' ms), active tab visible, case scroll offset ' + result.scrollMargin + 'px, package bar translated, identity cards aligned');
  await browser.close();
})();
