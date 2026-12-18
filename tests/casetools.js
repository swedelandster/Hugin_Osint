#!/usr/bin/env node
/* v9.520: case timeline, case merge and graph entity auto-extraction. */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('case tools test skipped (playwright not installed)'); return; }
  if (!fs.existsSync(FILE)) { console.error('Hugin.html missing – run npm run build'); process.exit(1); }
  let browser;
  try { browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] }); }
  catch (e) { console.log('case tools test skipped (chromium unavailable)'); return; }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('file://' + FILE);
  await page.waitForTimeout(2600);
  await page.addStyleTag({ content: '#od-bootscreen{display:none!important}' });
  const r = await page.evaluate(async () => {
    const boot = document.getElementById('od-bootscreen'); if (boot) boot.remove();
    var ls = document.getElementById('languageSelect'); ls.value = 'en'; switchLanguage('en', true);
    var wait = (ms) => new Promise((res) => setTimeout(res, ms));
    var now = new Date().toISOString();
    var cases = [
      { id:'c1', title:'Case One', owner:'Alice', status:'open', summary:'Primary', createdAt:new Date(Date.now()-864e5).toISOString(), updatedAt:now, findings:[{ title:'Mail', value:'alice@example.com', createdAt:now }], notes:[{ text:'Seen at example.org', createdAt:now }], links:[{ title:'Source', url:'https://example.net/a', createdAt:now }], custody:[], snapshots:[] },
      { id:'c2', title:'Case Two', owner:'Bob', status:'open', summary:'Second', createdAt:now, updatedAt:now, findings:[{ title:'IP', value:'8.8.8.8', createdAt:now }], notes:[], links:[], custody:[], snapshots:[] }
    ];
    localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version:2, cases:cases }));
    localStorage.setItem('od-case-active', 'c1');
    localStorage.removeItem('hugin_entity_graph_v1');
    if (window.huginCaseReload) window.huginCaseReload();
    document.querySelector('li[data-case-tab]').click();
    await wait(800);
    document.querySelectorAll('details.card').forEach((d) => { d.open = true; });
    await wait(300);
    var out = { ok:true, notes:[] };
    function fail(m) { out.ok = false; out.notes.push(m); }
    if (document.querySelectorAll('.od-tl-item').length < 4) fail('timeline events missing');
    var src = document.getElementById('od-merge-src'), dst = document.getElementById('od-merge-dst');
    if (!src || !dst) fail('merge controls missing');
    else {
      src.value = 'c2'; dst.value = 'c1';
      document.getElementById('od-merge-go').click();
      await wait(700);
      var d = JSON.parse(localStorage.getItem('hugin_case_management_v1'));
      if (d.cases.length !== 1) fail('source case not removed: ' + d.cases.length);
      if ((d.cases[0].findings || []).length !== 2) fail('findings not merged: ' + (d.cases[0].findings || []).length);
    }
    document.querySelector('li[data-er-i18n="tab"]').click();
    await wait(800);
    document.getElementById('od-graph-extract-card').open = true;
    await wait(300);
    document.getElementById('od-ge-scan').click();
    await wait(400);
    if (!document.querySelectorAll('.od-ge-item').length) fail('no entities extracted');
    document.getElementById('od-ge-add').click();
    await wait(500);
    var g = JSON.parse(localStorage.getItem('hugin_entity_graph_v1') || '{"nodes":[]}');
    var names = (g.nodes || []).map((n) => n.name);
    if (names.indexOf('alice@example.com') < 0) fail('email not added to graph');
    if (names.indexOf('8.8.8.8') < 0) fail('IP not added to graph');
    if (names.indexOf('Alice') < 0) fail('person not added to graph');
    out.nodes = names.length;
    out.timeline = document.querySelectorAll('.od-tl-item').length;
    return out;
  });
  if (errors.length) { r.ok = false; r.notes.push('page errors: ' + errors.join(' | ')); }
  await browser.close();
  if (!r.ok) { console.error('fail  case tools ' + r.notes.join(' | ')); process.exit(1); }
  console.log('ok    case timeline, merge and graph extraction');
})().catch((e) => { console.error(e); process.exit(1); });
