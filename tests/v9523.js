#!/usr/bin/env node
/* v9.523: chronolocation, case tasks/report/import and watchlist. */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('v9523 test skipped (playwright not installed)'); return; }
  if (!fs.existsSync(FILE)) { console.error('Hugin.html missing – run npm run build'); process.exit(1); }
  let browser;
  try { browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] }); }
  catch (e) { console.log('v9523 test skipped (chromium unavailable)'); return; }
  const csvPath = path.join(require('os').tmpdir(), 'hugin-import-test.csv');
  fs.writeFileSync(csvPath, 'title,value,type,source\nImported host,imported.example,domain,CSV\nImported IP,203.0.113.9,ip,CSV\n');
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(2600);
  await page.addStyleTag({ content: '#od-bootscreen{display:none!important}' });
  const r = await page.evaluate(async () => {
    const boot = document.getElementById('od-bootscreen'); if (boot) boot.remove();
    const ls = document.getElementById('languageSelect'); ls.value = 'en'; switchLanguage('en', true);
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    const out = { ok:true, notes:[] };
    const fail = (m) => { out.ok = false; out.notes.push(m); };
    // chronolocation
    document.querySelector('li[data-key="tab-geo"]').click(); await wait(400);
    document.getElementById('od-chrono-card').open = true;
    document.getElementById('od-ch-lat').value = '55.6761';
    document.getElementById('od-ch-lon').value = '12.5683';
    document.getElementById('od-ch-date').value = '2026-06-21';
    document.getElementById('od-ch-time').value = '12:00';
    document.getElementById('od-ch-sun').click();
    var sun = document.getElementById('od-ch-out').textContent;
    if (!/5[0-9]\./.test(sun) || !/shadow/i.test(sun)) fail('solar calculation wrong: ' + sun);
    document.getElementById('od-ch-lat2').value = '55.6761';
    document.getElementById('od-ch-lon2').value = '12.5683';
    document.getElementById('od-ch-dist').click();
    if (!/0\.0/.test(document.getElementById('od-ch-out').textContent)) fail('distance calculation wrong');
    // seed case for tasks/report/import
    var now = new Date().toISOString();
    var cases = [{ id:'c1', title:'Ops Case', owner:'Alice', status:'open', summary:'Test', createdAt:now, updatedAt:now, findings:[], notes:[], links:[], custody:[], snapshots:[], tasks:[] }];
    localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version:2, cases:cases }));
    localStorage.setItem('od-case-active', 'c1');
    if (window.huginCaseReload) window.huginCaseReload();
    document.querySelector('li[data-case-tab]').click(); await wait(700);
    var extraHub = document.getElementById('od-hub-case-handover'); if (extraHub) extraHub.open = true;
    var extraTab = document.querySelector('#od-hub-case-handover .od-hub-tab[aria-controls="od-hub-case-handover-panel-0"]'); if (extraTab) extraTab.click();
    document.getElementById('od-case-extra-card').open = true; await wait(200);
    document.getElementById('od-task-title').value = 'Task A';
    document.getElementById('od-task-assignee').value = 'Bob';
    document.getElementById('od-task-add').click(); await wait(300);
    var c = JSON.parse(localStorage.getItem('hugin_case_management_v1')).cases[0];
    if (!c.tasks || c.tasks.length !== 1) fail('task not saved');
    if (!document.querySelector('.od-task-item')) fail('task board not rendered');
    // CSV import into findings
    document.getElementById('od-imp-target').value = 'findings';
    document.getElementById('od-imp-file').dispatchEvent(new Event('change', { bubbles:true }));
    // file input cannot be set here; flag for Node step
    out.needImport = true;
    return out;
  });
  // CSV import via real file input
  await page.setInputFiles('#od-imp-file', csvPath);
  await page.click('#od-imp-run');
  await page.waitForTimeout(600);
  const imported = await page.evaluate(() => {
    var c = JSON.parse(localStorage.getItem('hugin_case_management_v1')).cases[0];
    return { findings:(c.findings || []).map((f) => f.title), status:document.getElementById('od-case-extra-status').textContent };
  });
  if (imported.findings.indexOf('Imported host') < 0 || imported.findings.indexOf('Imported IP') < 0) { r.ok = false; r.notes.push('CSV import failed: ' + JSON.stringify(imported)); }
  // watchlist: two checks with changing response
  const watch = await page.evaluate(async () => {
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    var out = { ok:true, notes:[] };
    document.querySelector('li[data-key="tab-tools"]').click(); await wait(300);
    document.getElementById('od-watch-card').open = true;
    window.__watchBody = 'alpha';
    var of = window.fetch;
    window.fetch = function (u, o) { if (String(u).indexOf('google.com/search') >= 0) return Promise.resolve({ ok:true, status:200, text:function () { return Promise.resolve(window.__watchBody); } }); return of.call(window, u, o); };
    document.getElementById('od-watch-query').value = 'example query';
    document.getElementById('od-watch-engine').value = 'google';
    document.getElementById('od-watch-add').click(); await wait(200);
    document.querySelector('[data-watch-check]').click(); await wait(500);
    var first = document.querySelector('.od-watch-state').textContent;
    window.__watchBody = 'beta';
    document.querySelector('[data-watch-check]').click(); await wait(500);
    var second = document.querySelector('.od-watch-state').textContent;
    if (!/first/i.test(first)) out.ok = false, out.notes.push('first watch state wrong: ' + first);
    if (!/changed/i.test(second)) out.ok = false, out.notes.push('watch change not detected: ' + second);
    return out;
  });
  if (!watch.ok) { r.ok = false; r.notes.push(...watch.notes); }
  if (errors.length) { r.ok = false; r.notes.push('page errors: ' + errors.join(' | ')); }
  await browser.close();
  try { fs.unlinkSync(csvPath); } catch (e) { }
  if (!r.ok) { console.error('fail  v9523 ' + r.notes.join(' | ')); process.exit(1); }
  console.log('ok    chronolocation, case tasks, CSV import and watchlist');
})().catch((e) => { console.error(e); process.exit(1); });
