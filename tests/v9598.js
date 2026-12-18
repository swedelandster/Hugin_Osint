/* v9.598: case templates prefill a new case and tags/folders filter the list. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    case templates/tags: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  await page.evaluate(() => { try { odSwitchTab('case-tab', document.querySelector('.main-tabs li[data-case-tab]')); } catch (e) { } });
  await page.waitForTimeout(600);
  const r = await page.evaluate(async () => {
    const sel = document.getElementById('hc-tpl-sel');
    sel.value = 'breach'; sel.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((x) => setTimeout(x, 250));
    const c = ((JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases) || [])[0] || {};
    const tf = document.getElementById('hc-tag-filter');
    const opts = [...tf.options].map((o) => o.value).filter(Boolean);
    const before = document.querySelectorAll('#hc-list [data-hc-id]').length;
    tf.value = opts[0] || ''; tf.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((x) => setTimeout(x, 150));
    const after = document.querySelectorAll('#hc-list [data-hc-id]').length;
    return { title: c.title, priority: c.priority, tags: c.tags || [], notes: (c.notes || []).length, opts, before, after };
  });
  await browser.close();
  if (r.title !== 'Data breach response' || r.priority !== 'high' || r.tags.indexOf('breach') < 0 || !r.notes) { console.error('fail  template did not prefill the case: ' + JSON.stringify(r)); process.exit(1); }
  if (r.opts.indexOf('breach') < 0 || r.after !== 1) { console.error('fail  tag filter did not work: ' + JSON.stringify(r)); process.exit(1); }
  console.log('ok    case templates prefill and tags filter the case list');
})().catch((e) => { console.error(e); process.exit(1); });
