/* v9.588: cross-check cases panel – dropdown with include/exclude and matching. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    case cross-check: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  const r = await page.evaluate(() => {
    const KEY = 'hugin_case_management_v1', now = new Date().toISOString();
    localStorage.setItem(KEY, JSON.stringify({ version: 2, cases: [
      { id: 'case_a', title: 'Alpha investigation', status: 'open', priority: 'normal', summary: 'Contact evil@example.com', owner: 'Jane Doe', createdAt: now, updatedAt: now, findings: [{ id: 'f1', title: 'Leak', value: 'evil.example.com', description: 'found on forum', source: 'web', url: 'https://evil.example.com/x', createdAt: now }], notes: [{ id: 'n1', text: 'Mentioned 1998 and ACME Corp', createdAt: now }], links: [], custody: [], snapshots: [] },
      { id: 'case_b', title: 'Beta investigation', status: 'open', priority: 'normal', summary: '', owner: 'John Roe', createdAt: now, updatedAt: now, findings: [{ id: 'f2', title: 'Phone', value: '+45 12 34 56 78', description: '', source: '', url: '', createdAt: now }], notes: [], links: [], custody: [], snapshots: [] }
    ], updatedAt: now }));
    odCaseCrossCheck('site:evil.example.com "ACME Corp"');
    const results = () => [...document.querySelectorAll('#od-cc-results [data-cc-open]')].map((e) => e.getAttribute('data-cc-open'));
    const first = results();
    document.querySelector('#od-cc-cases [data-cc-id="case_a"]').click();
    const excluded = results();
    document.querySelector('#od-cc-cases [data-cc-id="case_a"]').click();
    const reIncluded = results();
    return { open: !document.getElementById('od-cc-panel').hidden, first, excluded, reIncluded, caseButtons: document.querySelectorAll('#od-cc-cases [data-cc-id]').length };
  });
  await browser.close();
  if (!r.open || r.caseButtons !== 2) { console.error('fail  cross-check panel did not open with case list: ' + JSON.stringify(r)); process.exit(1); }
  if (r.first.join() !== 'case_a') { console.error('fail  cross-check did not match case A: ' + JSON.stringify(r)); process.exit(1); }
  if (r.excluded.length !== 0) { console.error('fail  excluding a case did not remove its hits: ' + JSON.stringify(r)); process.exit(1); }
  if (r.reIncluded.join() !== 'case_a') { console.error('fail  re-including a case did not restore its hits: ' + JSON.stringify(r)); process.exit(1); }
  console.log('ok    case cross-check matches, excludes and re-includes cases');
})().catch((e) => { console.error(e); process.exit(1); });
