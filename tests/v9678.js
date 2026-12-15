/* v9.678: keyword-driven dork tips - typing a concept suggests operators. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    keyword-driven dork tips: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(4500);
  const r = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const f = document.getElementById('dork-quick');
    const chips = () => [...document.querySelectorAll('#dork-tips .tip-chip')].map((c) => c.textContent);
    f.value = 'confidential';
    f.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(250);
    const first = chips();
    const out = {
      hasGov: first.includes('site:.gov'),
      hasLeaks: first.some((c) => /leaks/.test(c)),
      hasPdf: first.includes('filetype:pdf')
    };
    const gov = [...document.querySelectorAll('#dork-tips .tip-chip')].find((c) => c.textContent === 'site:.gov');
    if (gov) gov.click();
    await sleep(250);
    out.added = /site:\.gov/.test(f.value);
    f.value = 'github';
    f.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(250);
    out.github = chips().includes('site:github.com');
    f.value = '';
    f.dispatchEvent(new Event('input', { bubbles: true }));
    return out;
  });
  await browser.close();
  if (!r.hasGov || !r.hasLeaks || !r.hasPdf || !r.added || !r.github) {
    console.error('fail  keyword-driven dork tips: ' + JSON.stringify(r));
    process.exit(1);
  }
  console.log('ok    keyword-driven dork tips');
})().catch((e) => { console.error(e); process.exit(1); });
