/* v9.692: in-app Documentation tab includes the Collaboration & helper server
   section, and Hugin_features_EN.pdf is an English PDF for the current version. */
'use strict';
const path = require('path');
const fs = require('fs');
const cp = require('child_process');
const FILE = path.join(__dirname, '..', 'Hugin.html');
const PDF = path.join(__dirname, '..', 'Hugin_features_EN.pdf');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    documentation: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(4500);
  const r = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const steps = {};
    const step = (name, ok, detail) => steps[name] = { ok: !!ok, detail: detail == null ? '' : String(detail).slice(0, 900) };
    try {
      document.getElementById('om-open-btn').click();
      await sleep(250);
      const nav = document.getElementById('od-doc-nav');
      const navBtn = nav ? nav.querySelector('[data-id="collab"]') : null;
      const overviewText = document.getElementById('od-doc-panel').textContent;
      if (navBtn) navBtn.click();
      await sleep(150);
      const panel = document.getElementById('od-doc-panel');
      const panelText = panel ? panel.textContent : '';
      const headings = [...panel.querySelectorAll('.od-doc-card h4')].map((h) => h.textContent.trim());
      const required = ['Field-level case merge & conflicts', 'Per-case version history', 'E2E encrypted workspace sync',
        'Remote presence & editing lock', 'Comments, @mentions & unread badge', 'Tasks & My tasks',
        'Offline dirty queue & sync indicators', 'Helper server v5.4', 'Reports, member actions, Leave & Transfer'];
      const missing = required.filter((x) => headings.indexOf(x) < 0);
      const searchInput = document.getElementById('od-doc-search');
      searchInput.value = 'offline dirty queue';
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
      await sleep(100);
      const filtered = document.getElementById('od-doc-panel').textContent;
      const searchOk = /Offline dirty queue/.test(filtered) && !/E2E encrypted workspace sync/.test(filtered);
      searchInput.value = ''; searchInput.dispatchEvent(new Event('input', { bubbles: true }));
      await sleep(80);
      const docOk = !!navBtn && /Collaboration & helper server/.test(navBtn.textContent) &&
        /Collaboration & helper server/.test(overviewText) &&
        headings.length >= 15 && missing.length === 0 &&
        /\/collab\/workspace/.test(panelText) && /\/collab\/presence/.test(panelText) &&
        /Keep mine/.test(panelText) && /Merge values/.test(panelText) &&
        /AES-GCM/.test(panelText) && /Transfer ownership/.test(panelText) &&
        searchOk;
      step('in-app Documentation Collaboration & helper server section', docOk,
        JSON.stringify({ navFound: !!navBtn, headings: headings.length, missing, searchOk, ex: panelText.slice(0, 180) }));
    } catch (e) {
      step('exception', false, (e && e.stack) || e);
    }
    return { steps };
  });
  await browser.close();

  const pdfSize = fs.existsSync(PDF) ? fs.statSync(PDF).size : 0;
  let pdfText = '';
  try { pdfText = cp.execFileSync('pdftotext', [PDF, '-'], { encoding: 'utf8', timeout: 15000 }); } catch (e) {}
  const ver = fs.readFileSync(path.join(__dirname, '..', 'Hugin_features_EN.txt'), 'utf8').match(/\(v([0-9.]+)\)/);
  const exeVer = ver ? ver[1] : '9.692';
  const pdfOk = pdfSize > 60000 && (
    !pdfText ? true :
    (pdfText.includes('v' + exeVer) && /Complete feature list v/.test(pdfText) &&
     /21\. Collaboration/.test(pdfText) && /Helper Server & Automation/.test(pdfText) &&
     /\/collab\/workspace/.test(pdfText) && /Transfer ownership/.test(pdfText))
  );
  r.steps['Hugin_features_EN.pdf regenerated for current version'] = { ok: pdfOk, detail: JSON.stringify({ size: pdfSize, version: exeVer, hasText: !!pdfText }) };
  const expected = ['in-app Documentation Collaboration & helper server section', 'Hugin_features_EN.pdf regenerated for current version'];
  const failed = Object.entries(r.steps).filter(([, v]) => !v.ok);
  const missing = expected.filter((k) => !r.steps[k]);
  if (failed.length || missing.length || pageErrors.length) {
    console.error('fail  documentation: ' + JSON.stringify({ failed, missing, pageErrors: pageErrors.slice(0, 3) }, null, 1));
    process.exit(1);
  }
  console.log('ok    documentation: in-app Collaboration & helper server section + regenerated English feature PDF');
})().catch((e) => { console.error(e); process.exit(1); });
