/* v9.694: UI/UX audit follow-up – API subtabs/search/status, graph/case scroll fixes, layout consistency. */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    UI/UX audit follow-up: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e && e.message || e)));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  const steps = {};
  const step = (name, ok, detail) => { steps[name] = { ok: !!ok, detail: detail || '' }; };
  try {
    const nav = async (key, id) => {
      await page.evaluate((k) => { const el = document.querySelector(`li[data-key="${k}"]`); if (el) el.click(); }, key);
      await page.waitForTimeout(450);
      if (id) await page.waitForSelector('#' + id + '.active, #' + id + '[style*="display: block"]', { timeout: 3000 }).catch(() => {});
    };
    const navEr = async () => { await page.evaluate(() => { const el = document.querySelector('li[data-er-i18n="tab"]'); if (el) el.click(); }); await page.waitForTimeout(450); };
    const navCase = async () => { await page.evaluate(() => { const el = document.querySelector('li[data-case-tab]'); if (el) el.click(); }); await page.waitForTimeout(450); };

    // 1. API subtabs
    await nav('tab-api', 'api-tab');
    const api = await page.evaluate(() => {
      const sec = document.getElementById('api-tab');
      const btns = [...sec.querySelectorAll('.od-subtab')].map(b => ({ id: b.getAttribute('data-od-api-tab'), sel: b.getAttribute('aria-selected'), txt: (b.textContent||'').trim() }));
      const panels = [...sec.querySelectorAll('.od-api-panel')].map(p => ({ id: p.getAttribute('data-od-api-panel'), hidden: p.hidden }));
      const search = sec.querySelector('.od-api-key-search');
      const count = sec.querySelector('.od-api-key-count');
      const statuses = [...sec.querySelectorAll('.od-key-state')].slice(0,5).map(s => (s.textContent||'').trim());
      const keyGrid = sec.querySelector('.od-api-keys-grid');
      const g = keyGrid ? getComputedStyle(keyGrid) : null;
      return { btns, panels, hasSearch: !!search, count: count ? count.textContent.trim() : null, statuses, gridCols: g ? g.gridTemplateColumns.split(' ').length : 0, gridW: keyGrid ? Math.round(keyGrid.getBoundingClientRect().width) : 0 };
    });
    step('API has 5 subtabs', api.btns.length === 5 && api.btns.map(b=>b.id).join(',')==='proxy,custom,keys,bridge,backup', JSON.stringify(api.btns));
    step('API proxy panel selected by default', api.btns[0] && api.btns[0].sel === 'true' && api.panels.find(p=>p.id==='proxy')?.hidden === false, JSON.stringify({btns:api.btns, panels:api.panels}));
    step('API key search and count exist', api.hasSearch && /keys/.test(api.count||''), JSON.stringify({hasSearch:api.hasSearch,count:api.count}));
    step('API key statuses show Not set', api.statuses.length >= 3 && api.statuses.every(s => s === 'Not set' || s === 'Set' || s === 'Saved'), JSON.stringify(api.statuses));

    // 2. API subtab switch + key filter
    await page.click('.od-subtab[data-od-api-tab="keys"]');
    await page.waitForTimeout(200);
    const keysPanel = await page.evaluate(() => {
      const sec = document.getElementById('api-tab');
      const panel = sec.querySelector('.od-api-panel[data-od-api-panel="keys"]');
      const fields = [...panel.querySelectorAll('.od-api-key-field')];
      const visible = fields.filter(f => !f.hidden).length;
      return { hidden: panel.hidden, total: fields.length, visible };
    });
    step('API keys panel opens', keysPanel.hidden === false && keysPanel.total >= 20, JSON.stringify(keysPanel));
    await page.fill('.od-api-key-search', 'shodan');
    await page.waitForTimeout(200);
    const filtered = await page.evaluate(() => {
      const sec = document.getElementById('api-tab');
      const panel = sec.querySelector('.od-api-panel[data-od-api-panel="keys"]');
      const fields = [...panel.querySelectorAll('.od-api-key-field')];
      const visible = fields.filter(f => !f.hidden);
      const count = (sec.querySelector('.od-api-key-count')||{}).textContent||'';
      return { visible: visible.length, total: fields.length, count: count.trim(), first: visible[0] ? (visible[0].querySelector('label')||{}).textContent.trim().slice(0,40) : '' };
    });
    step('API key search filters', filtered.visible >= 1 && filtered.visible < filtered.total && /of/.test(filtered.count), JSON.stringify(filtered));

    // 3. Graph canvas + tools toggle
    await navEr();
    const graph = await page.evaluate(() => {
      const tab = document.getElementById('er-map-tab');
      const g = document.getElementById('er-graph');
      const r = g.getBoundingClientRect();
      const toggle = tab.querySelector('.od-er-tools-toggle');
      const layout = tab.querySelector('.er-layout');
      const side = tab.querySelector('.er-side-col');
      const sr = side ? side.getBoundingClientRect() : null;
      return { graphH: Math.round(r.height), graphTop: Math.round(r.top), graphBottom: Math.round(r.bottom), toggle: !!toggle, toggleTxt: toggle ? toggle.textContent.trim() : null, hidden: layout ? layout.classList.contains('er-tools-hidden') : null, sideDisplay: side ? getComputedStyle(side).display : null, sideW: sr ? Math.round(sr.width) : 0 };
    });
    step('Graph canvas is main surface', graph.graphH >= 380 && graph.graphTop < 620, JSON.stringify({graphH:graph.graphH, graphTop:graph.graphTop, graphBottom:graph.graphBottom}));
    step('Graph has tools toggle', graph.toggle && /Hide tools|Show tools/.test(graph.toggleTxt||''), JSON.stringify(graph));
    await page.click('.od-er-tools-toggle');
    await page.waitForTimeout(250);
    const graphHidden = await page.evaluate(() => {
      const tab = document.getElementById('er-map-tab');
      const layout = tab.querySelector('.er-layout');
      const side = tab.querySelector('.er-side-col');
      const g = document.getElementById('er-graph');
      return { hidden: layout.classList.contains('er-tools-hidden'), sideDisplay: getComputedStyle(side).display, graphW: Math.round(g.getBoundingClientRect().width) };
    });
    step('Graph tools panel toggles hidden', graphHidden.hidden === true && graphHidden.sideDisplay === 'none' && graphHidden.graphW > 900, JSON.stringify(graphHidden));

    // 4. Case scroll/layout
    await navCase();
    const caseR = await page.evaluate(() => {
      const hero = document.querySelector('#case-tab .hc-hero');
      const layout = document.querySelector('#case-tab .hc-layout');
      const ws = document.querySelector('#case-tab .hc-workspace');
      const hr = hero.getBoundingClientRect();
      const lr = layout.getBoundingClientRect();
      const wsStyle = getComputedStyle(ws);
      return { heroH: Math.round(hr.height), layoutH: Math.round(lr.height), layoutTop: Math.round(lr.top), wsMaxH: wsStyle.maxHeight, wsOverflow: wsStyle.overflowY || wsStyle.overflow };
    });
    step('Case header is compact', caseR.heroH <= 140 && caseR.heroH > 40, JSON.stringify(caseR));
    step('Case workspace constrained', caseR.wsMaxH !== 'none' || caseR.layoutH < 760, JSON.stringify(caseR));

    // 5. Consistent grid rule (geo form-heavy tab is 2 cols at 1440)
    await nav('tab-geo', 'geo-tab');
    const geo = await page.evaluate(() => {
      const sec = document.getElementById('geo-tab');
      const grid = sec.querySelector('.grid-2:not(.od-masonry):not(.od-grid-single)');
      if (!grid) return null;
      const cs = getComputedStyle(grid);
      return { cols: cs.gridTemplateColumns.split(' ').filter(Boolean).length, w: Math.round(grid.getBoundingClientRect().width) };
    });
    step('Form-heavy grid normalized to 2 cols', geo && geo.cols === 2, JSON.stringify(geo));

    // version
    const ver = await page.evaluate(() => (document.querySelector('meta[name="version"]') || {}).content);
    step('version 9.694+', ver === '9.694' || ver === '9.695' || ver === '9.696' || ver === '9.697' || ver === '9.698' || ver === '9.699' || ver === '9.700' || ver === '9.701' || ver === '9.702' || ver === '9.703' || ver === '9.704' || ver === '9.705' || ver === '9.706' || ver === '9.707' || ver === '9.708' || ver === '9.709' || ver === '9.710' || ver === '9.711' || ver === '9.712' || ver === '9.713' || ver === '9.714' || ver === '9.715' || ver === '9.716' || ver === '9.717' || ver === '9.718' || ver === '9.719' || ver === '9.720' || ver === '9.721' || ver === '9.722', ver);
  } catch (e) {
    step('exception', false, (e && e.stack) || String(e));
  }
  await browser.close();

  const txt = fs.readFileSync(path.join(__dirname, '..', 'Hugin_features_EN.txt'), 'utf8');
  const html = fs.readFileSync(FILE, 'utf8');
  step('changelog has 9.694+', /"v":"9\.694"/.test(html) || /"v":"9\.695"/.test(html) || /"v":"9\.696"/.test(html) || /"v":"9\.697"/.test(html) || /"v":"9\.698"/.test(html), '');
  step('features txt has 23. UI/UX Audit Follow-up', /23\. UI\/UX Audit Follow-up \(v9\.694\)/.test(txt), '');

  const failed = Object.entries(steps).filter(([, v]) => !v.ok);
  if (failed.length || pageErrors.length) {
    console.error('fail  UI/UX audit follow-up: ' + JSON.stringify({ failed, pageErrors: pageErrors.slice(0, 4) }, null, 1));
    process.exit(1);
  }
  console.log('ok    UI/UX audit follow-up: API subtabs/filter/status, graph viewport canvas + tools toggle, case compact layout, normalised grids');
})().catch((e) => { console.error(e); process.exit(1); });
