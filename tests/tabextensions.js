#!/usr/bin/env node
/* v9.697: tab-by-tab extensions - one check per top-menu tab. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    tab extensions: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
  page.on('console', (m) => {
    /* network noise from the helper-server ping (not running in tests) is not an app error */
    if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('CONSOLE ' + m.text().slice(0, 160));
  });
  const steps = {};
  const step = (k, ok, detail) => { steps[k] = { ok: !!ok, detail: detail == null ? '' : String(detail) }; };

  try {
    await page.goto('file://' + FILE);
    await page.waitForTimeout(2800);
    await page.evaluate(() => {
      const b = document.getElementById('od-bootscreen'); if (b) b.remove();
      try { const ls = document.getElementById('languageSelect'); ls.value = 'en'; switchLanguage('en', true); } catch (e) {}
    });
    await page.waitForTimeout(300);

    /* 1. Dork explainer */
    const ex = await page.evaluate(async () => {
      const sel = document.getElementById('dork-preset-category');
      sel.value = 'legal-sec-litigation';
      window.handleCategoryPreset(sel);
      await new Promise((r) => setTimeout(r, 200));
      return {
        hidden: document.getElementById('dork-explain').hidden,
        items: [...document.querySelectorAll('#dork-explain-list li')].map((li) => li.textContent)
      };
    });
    step('dork explainer', !ex.hidden && ex.items.length >= 3 && /Only results from sec\.gov/.test(ex.items.join(' ')), ex.items.join(' | '));

    /* 2. JSON formatter */
    const js = await page.evaluate(async () => {
      const li = [...document.querySelectorAll('#tab-list > li')].find((x) => x.textContent.includes('Quick Tools'));
      li.click();
      await new Promise((r) => setTimeout(r, 400));
      const card = document.getElementById('od-json-card'); if (card) card.open = true;
      const inp = document.getElementById('od-json-in'), out = document.getElementById('od-json-out');
      inp.value = '{"b":2,"a":[1]}';
      odJsonFormat(); const pretty = out.textContent;
      odJsonMinify(); const mini = out.textContent;
      odJsonValidate(); const valid = out.textContent;
      inp.value = '{bad'; odJsonValidate(); const invalid = out.textContent;
      return { pretty, mini, valid, invalid };
    });
    step('json formatter', js.pretty.includes('\n') && js.mini === '{"b":2,"a":[1]}' && /Valid JSON/.test(js.valid) && /Invalid JSON/.test(js.invalid), js.invalid);

    /* 3. API key summary */
    const api = await page.evaluate(async () => {
      const li = [...document.querySelectorAll('#tab-list > li')].find((x) => x.textContent.includes('API & Proxy'));
      li.click();
      await new Promise((r) => setTimeout(r, 400));
      const el = document.getElementById('api-key-github');
      el.value = 'test-token';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      const txt = document.getElementById('od-keys-summary').textContent;
      el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true }));
      return txt;
    });
    step('api key summary', /1 of \d+/.test(api), api);

    /* 4. Recent tools */
    const rec = await page.evaluate(async () => {
      const li = [...document.querySelectorAll('#tab-list > li')].find((x) => x.textContent.includes('Network'));
      li.click();
      await new Promise((r) => setTimeout(r, 400));
      window.open = function () { return null; };
      const sel = document.getElementById('od-bc-sel-net');
      const key = sel.value;
      const inp = document.getElementById('od-bc-q-net'); if (inp) inp.value = 'example.com';
      odBcOpen('net');
      await new Promise((r) => setTimeout(r, 250));
      const host = document.getElementById('od-bc-recent-net');
      return { key, chips: [...host.querySelectorAll('.od-bc-recent-chip')].map((x) => x.textContent), display: getComputedStyle(host).display };
    });
    step('recent tools', rec.display === 'flex' && rec.chips.length >= 1, rec.chips.join(', '));

    /* 5. Graph layout */
    const graph = await page.evaluate(async () => {
      const li = [...document.querySelectorAll('#tab-list > li')].find((x) => x.textContent.includes('Graph'));
      li.click();
      await new Promise((r) => setTimeout(r, 500));
      const sel = document.getElementById('er-layout-sel');
      sel.value = 'circle'; sel.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 200));
      let fitErr = ''; try { huginERFit(); } catch (e) { fitErr = String(e); }
      return { exists: !!sel, stored: localStorage.getItem('hugin_er_layout'), fitErr };
    });
    step('graph layout + fit', graph.exists && graph.stored === 'circle' && !graph.fitErr, graph.stored);

    /* 6. Dashboard copy summary */
    const dash = await page.evaluate(async () => {
      const li = [...document.querySelectorAll('#tab-list > li')].find((x) => x.textContent.includes('Dashboard'));
      li.click();
      await new Promise((r) => setTimeout(r, 450));
      window.__clip = '';
      try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: function (t) { window.__clip = t; return Promise.resolve(); } }, configurable: true }); } catch (e) {}
      window.odToast = function () {};
      updateDashboardChart('example.com', 4);
      copyDashSummary();
      await new Promise((r) => setTimeout(r, 100));
      return window.__clip;
    });
    step('dashboard summary', /Hugin dashboard summary/.test(dash) && /Runs:/.test(dash), dash.split('\n')[0]);

    /* 7. Duplicate case */
    const dup = await page.evaluate(async () => {
      const li = [...document.querySelectorAll('#tab-list > li')].find((x) => x.textContent.includes('Cases'));
      li.click();
      await new Promise((r) => setTimeout(r, 500));
      window.odAsk = async () => true;
      huginCaseNew();
      await new Promise((r) => setTimeout(r, 250));
      const before = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      await huginCaseDuplicate();
      await new Promise((r) => setTimeout(r, 300));
      const after = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      const copy = (after.cases || []).find((c) => /\(copy\)$/.test(c.title || ''));
      return { before: (before.cases || []).length, after: (after.cases || []).length, title: copy && copy.title, custody: copy && JSON.stringify(copy.custody) };
    });
    step('duplicate case', dup.after === dup.before + 1 && !!/\(copy\)$/.test(dup.title || '') && dup.custody === '[]', dup.title);

    /* 8. AI prompt chips */
    const chips = await page.evaluate(async () => {
      const li = [...document.querySelectorAll('#tab-list > li')].find((x) => x.textContent.includes('AI Agent'));
      li.click();
      await new Promise((r) => setTimeout(r, 400));
      return [...document.querySelectorAll('.ai-chip')].map((x) => x.textContent.trim());
    });
    step('ai prompt chips', chips.length >= 5 && chips.includes('Plan an investigation'), chips.join(', '));

    /* 9. My Pins filter */
    const pins = await page.evaluate(async () => {
      const li = document.getElementById('tab-user-li'); li.click();
      await new Promise((r) => setTimeout(r, 400));
      const list = document.getElementById('od-user-list');
      list.innerHTML = '<div class="card"><h3>Alpha module</h3></div><div class="card"><h3>Beta module</h3></div>';
      odUserFilter('alpha');
      const shown = [...list.children].map((c) => getComputedStyle(c).display);
      odUserFilter('');
      const cleared = [...list.children].map((c) => getComputedStyle(c).display);
      return { shown, cleared };
    });
    step('my pins filter', pins.shown[0] === 'block' && pins.shown[1] === 'none' && pins.cleared.every((x) => x === 'block'), JSON.stringify(pins));

    /* 9b. Dashboard + My Pins share one tab */
    const merge = await page.evaluate(async () => {
      const userLi = document.getElementById('tab-user-li');
      const hidden = getComputedStyle(userLi).display === 'none';
      const visibleTabs = [...document.querySelectorAll('#tab-list > li')].filter((li) => li.getClientRects().length).length;
      const dashLi = [...document.querySelectorAll('#tab-list > li')].find((li) => li.textContent.includes('Dashboard'));
      dashLi.click();
      await new Promise((r) => setTimeout(r, 400));
      const bar = !!document.querySelector('.od-dash-switch');
      document.querySelector('[data-od-dash-pane="pins"]').click();
      await new Promise((r) => setTimeout(r, 250));
      const pinsView = document.getElementById('dashboard-tab').classList.contains('od-show-pins') && getComputedStyle(document.getElementById('user-tab')).display !== 'none';
      odSwitchTab('user-tab', userLi);
      await new Promise((r) => setTimeout(r, 300));
      const routed = document.querySelector('section.tab-content.active').id === 'dashboard-tab';
      return { hidden, visibleTabs, bar, pinsView, routed };
    });
    step('dashboard + pins merge', merge.hidden && merge.visibleTabs === 11 && merge.bar && merge.pinsView && merge.routed, JSON.stringify(merge));

    /* 10. Geo map export + fit */
    const geo = await page.evaluate(async () => {
      const li = [...document.querySelectorAll('#tab-list > li')].find((x) => x.textContent.includes('Geo Location'));
      li.click();
      await new Promise((r) => setTimeout(r, 600));
      await gtEnsureMap();
      gtAddMarker({ latitude: 55.6761, longitude: 12.5683, city: 'Copenhagen', country: 'DK', ip: '1.2.3.4' }, 'one');
      gtAddMarker({ latitude: 52.52, longitude: 13.405, city: 'Berlin', country: 'DE', ip: '5.6.7.8' }, 'two');
      await new Promise((r) => setTimeout(r, 250));
      const got = {};
      window.gtDownload = function (name, content) { got[name] = String(content); };
      gtExportMap('geojson');
      gtExportMap('kml');
      gtFitAll();
      const bd = gtMap.getBounds();
      return { files: Object.keys(got), fit: bd.contains([55.6761, 12.5683]) && bd.contains([52.52, 13.405]) };
    });
    step('geo map export + fit', geo.files.includes('hugin-map.geojson') && geo.files.includes('hugin-map.kml') && geo.fit, geo.files.join(', '));
  } catch (e) {
    step('exception', false, (e && e.stack) || e);
  }
  await browser.close();

  const failed = Object.entries(steps).filter(([, v]) => !v.ok);
  if (failed.length || errs.length) {
    console.error('fail  tab extensions: ' + JSON.stringify({ failed, errors: [...new Set(errs)].slice(0, 6) }, null, 1));
    process.exit(1);
  }
  console.log('ok    tab extensions: explainer, JSON tools, key summary, recents, graph, dashboard, cases, AI, pins, geo');
})();
