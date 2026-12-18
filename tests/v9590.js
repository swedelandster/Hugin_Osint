/* v9.590: undo/redo for case changes. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    case undo/redo: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  await page.evaluate(() => {
    localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: [{ id: 'case_x', title: 'Undo test', status: 'open', priority: 'normal', summary: '', owner: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), notes: [], links: [], findings: [], custody: [], snapshots: [], timeAttestations: [] }], updatedAt: new Date().toISOString() }));
  });
  await page.reload();
  await page.waitForTimeout(5500);
  await page.evaluate(() => { try { odSwitchTab('case-tab', document.querySelector('.main-tabs li[data-case-tab]')); } catch (e) { } });
  await page.waitForTimeout(700);
  const r = await page.evaluate(async () => {
    const first = document.querySelector('[data-hc-id]');
    if (first) first.click();
    await new Promise((x) => setTimeout(x, 150));
    const get = () => (((JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases) || [])[0] || {}).summary;
    const before = get();
    huginCaseField('summary', 'changed by test');
    const after = get();
    huginCaseUndo();
    const undone = get();
    huginCaseRedo();
    const redone = get();
    return { before, after, undone, redone, hasUndo: typeof huginCaseUndo, hasRedo: typeof huginCaseRedo };
  });
  await browser.close();
  if (r.hasUndo !== 'function' || r.hasRedo !== 'function') { console.error('fail  undo/redo functions missing'); process.exit(1); }
  if (r.after !== 'changed by test' || r.undone !== '' || r.redone !== 'changed by test') { console.error('fail  undo/redo did not restore case state: ' + JSON.stringify(r)); process.exit(1); }
  console.log('ok    case undo/redo restores and reapplies changes');
})().catch((e) => { console.error(e); process.exit(1); });
