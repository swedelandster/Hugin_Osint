#!/usr/bin/env node
/* v9.525: visual regression for key tabs. Baselines live in tests/visual-baselines.
   Usage: node tests/visual.js [--update] */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');
const DIR = path.join(__dirname, 'visual-baselines');
const UPDATE = process.argv.includes('--update');
const pixelmatch = require('pixelmatch').default || require('pixelmatch');
const { PNG } = require('pngjs');

const CASES = [{ id:'visual-case', title:'Operation Visual', owner:'Analyst', status:'open', priority:'high', summary:'Stable visual baseline case.', createdAt:'2026-11-28T19:12:00.000Z', updatedAt:'2026-12-01T10:30:00.000Z', findings:[{ title:'Exposed admin panel', value:'https://ops.example.com/admin', type:'url', source:'Google', confidence:'high', status:'verified', tags:['exposure'], description:'Login panel indexed by search engines.', createdAt:'2026-12-01T09:00:00.000Z' }], notes:[{ text:'Cross-checked infrastructure against passive DNS.', createdAt:'2026-12-01T09:30:00.000Z' }], links:[{ title:'Target portal', url:'https://ops.example.com', createdAt:'2026-12-01T08:00:00.000Z' }], custody:[], snapshots:[] }];
const GRAPH = { version:1, nodes:[{id:'n1',name:'Mira Voss',type:'person',createdAt:'2026-12-01T00:00:00.000Z'},{id:'n2',name:'voss-labs.com',type:'domain',createdAt:'2026-12-01T00:00:00.000Z'},{id:'n3',name:'185.199.108.153',type:'ip',createdAt:'2026-12-01T00:00:00.000Z'}], edges:[{from:'n1',to:'n2',label:'owns'},{from:'n2',to:'n3',label:'resolves'}] };
const VIEWS = [
  { name:'generator', tab:'tab-gen' },
  { name:'tools', tab:'tab-tools' },
  { name:'case', tab:null, selector:'li[data-case-tab]' },
  { name:'graph', tab:null, selector:'li[data-er-i18n="tab"]' },
  { name:'ai', tab:'tab-ai' },
  { name:'dashboard', tab:'tab-dash' },
  { name:'geo', tab:'tab-geo' },
  { name:'network', tab:'tab-bc-net' },
  { name:'images', tab:'tab-bc-img' },
  { name:'identity', tab:'tab-bc-id' },
  { name:'api', tab:'tab-api' },
  { name:'user', tab:null, selector:'#tab-user-li' },
  { name:'generator-mobile', tab:'tab-gen', mobile:true },
  { name:'case-mobile', tab:null, selector:'li[data-case-tab]', mobile:true }
];

(async () => {
  if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('visual test skipped (playwright not installed)'); return; }
  if (!fs.existsSync(FILE)) { console.error('Hugin.html missing – run npm run build'); process.exit(1); }
  let browser;
  try { browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] }); }
  catch (e) { console.log('visual test skipped (chromium unavailable)'); return; }
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC', reducedMotion: 'reduce' });
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'UTC', reducedMotion: 'reduce', isMobile: true, hasTouch: true });
  /* isolate from any local helper server: its presence changes the header Start/Stop button */
  for (const c of [ctx, mobileCtx]) await c.route(/127\.0\.0\.1:(8666|8667)/, (r) => r.abort());
  await ctx.addInitScript(({ c, g }) => {
    try {
      localStorage.setItem('dork_engine_lang', 'en');
      localStorage.setItem('dork_engine_lang_manual', '1');
      localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version:2, cases:c }));
      localStorage.setItem('od-case-active', c[0].id);
      localStorage.setItem('hugin_entity_graph_v1', JSON.stringify(g));
    } catch (e) { }
  }, { c: CASES, g: GRAPH });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(2800);
  await page.addStyleTag({ content: '#od-bootscreen{display:none!important} *{animation:none!important;transition:none!important;caret-color:transparent!important} .cy-clock{visibility:hidden!important} .leaflet-tile-pane{visibility:hidden!important}' });
  await page.evaluate(() => {
    var boot = document.getElementById('od-bootscreen'); if (boot) boot.remove();
    try { var ls = document.getElementById('languageSelect'); ls.value = 'en'; switchLanguage('en', true); } catch (e) { }
    document.querySelectorAll('details.card').forEach(function (d) { d.open = false; });
    if (document.activeElement) document.activeElement.blur();
  });
  await page.waitForTimeout(700);
  let failed = 0, created = 0;
  const mobilePage = await mobileCtx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await mobilePage.goto('file://' + FILE);
  await mobilePage.waitForTimeout(2800);
  await mobilePage.addStyleTag({ content: '#od-bootscreen{display:none!important} *{animation:none!important;transition:none!important;caret-color:transparent!important} .cy-clock{visibility:hidden!important} .leaflet-tile-pane{visibility:hidden!important}' });
  await mobilePage.evaluate(() => {
    var boot = document.getElementById('od-bootscreen'); if (boot) boot.remove();
    try { var ls = document.getElementById('languageSelect'); ls.value = 'en'; switchLanguage('en', true); } catch (e) { }
    document.querySelectorAll('details.card').forEach(function (d) { d.open = false; });
    if (document.activeElement) document.activeElement.blur();
  });
  await mobilePage.waitForTimeout(700);
  for (const v of VIEWS) {
    const pg = v.mobile ? mobilePage : page;
    if (v.tab) await pg.evaluate((t) => { var li = document.querySelector('li[data-key="' + t + '"]'); if (li) li.click(); }, v.tab);
    else if (v.selector) await pg.evaluate((s) => { var el = document.querySelector(s); if (el) el.click(); }, v.selector);
    await pg.waitForTimeout(v.name === 'dashboard' ? 1800 : 700);
    const shot = await pg.screenshot({ animations: 'disabled', caret: 'hide' });
    const file = path.join(DIR, v.name + '.png');
    if (UPDATE || !fs.existsSync(file)) {
      fs.writeFileSync(file, shot);
      created++;
      continue;
    }
    const cur = PNG.sync.read(shot), base = PNG.sync.read(fs.readFileSync(file));
    if (cur.width !== base.width || cur.height !== base.height) {
      failed++; console.error('FAIL  visual ' + v.name + ': size ' + cur.width + 'x' + cur.height + ' vs ' + base.width + 'x' + base.height);
      continue;
    }
    const diff = new PNG({ width: cur.width, height: cur.height });
    const n = pixelmatch(base.data, cur.data, diff.data, cur.width, cur.height, { threshold: 0.12 });
    const limit = Math.max(800, Math.round(cur.width * cur.height * 0.002));
    if (n > limit) {
      failed++;
      fs.writeFileSync('/tmp/hugin-visual-diff-' + v.name + '.png', PNG.sync.write(diff));
      console.error('FAIL  visual ' + v.name + ': ' + n + ' pixels differ (limit ' + limit + '), diff: /tmp/hugin-visual-diff-' + v.name + '.png');
    }
  }
  if (errors.length) { failed++; console.error('FAIL  page errors: ' + errors.join(' | ')); }
  await browser.close();
  if (failed) process.exit(1);
  console.log('ok    visual snapshots (' + VIEWS.length + ' views' + (created ? ', ' + created + ' baselines created' : '') + ')');
})().catch((e) => { console.error(e); process.exit(1); });
