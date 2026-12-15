/* v9.679: keyword-driven dork tips - suggestions follow the text for every input. */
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
    const set = async (v) => { f.value = v; f.dispatchEvent(new Event('input', { bubbles: true })); await sleep(220); };
    const out = {};

    await set('confidential');
    const full = chips();
    out.hasGov = full.includes('site:.gov');
    out.hasLeaks = full.some((c) => /leaks/.test(c));
    out.hasPdf = full.includes('filetype:pdf');

    await set('conf');
    out.partial = chips().includes('site:.gov');

    await set('foobar');
    out.generic = chips().includes('intitle:"foobar"');

    await set('example.com');
    out.domain = chips().includes('site:example.com');

    await set('confidential');
    const gov = [...document.querySelectorAll('#dork-tips .tip-chip')].find((c) => c.textContent === 'site:.gov');
    if (gov) gov.click();
    await sleep(250);
    out.added = /site:\.gov/.test(f.value);

    await set('github');
    out.github = chips().includes('site:github.com');

    await set('ftp');
    out.ftp = chips().includes('inurl:/ftp/');

    await set('');
    return out;
  });
  await browser.close();
  if (!r.hasGov || !r.hasLeaks || !r.hasPdf || !r.partial || !r.generic || !r.domain || !r.added || !r.github || !r.ftp) {
    console.error('fail  keyword-driven dork tips: ' + JSON.stringify(r));
    process.exit(1);
  }
  console.log('ok    keyword-driven dork tips');
})().catch((e) => { console.error(e); process.exit(1); });
