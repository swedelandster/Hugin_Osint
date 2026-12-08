/* v9.594: API key fields are colour-coded by category. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    API field colours: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  const rows = await page.evaluate(() => [...document.querySelectorAll('.od-api-cat')].map((e) => ({
    cat: e.getAttribute('data-api-cat'),
    input: e.querySelector('input') && e.querySelector('input').id,
    color: getComputedStyle(e).borderLeftColor,
    tag: !!e.querySelector('.od-api-cat-tag')
  })));
  await browser.close();
  const get = (id) => rows.find((r) => r.input === id) || {};
  const expect = { 'api-key-brave': 'search', 'api-key-serper': 'search', 'api-key-shodan': 'recon', 'api-key-deepseek': 'ai', 'api-key-hunter': 'identity', 'api-key-github': 'code', 'api-key-visualping': 'monitor' };
  const bad = Object.keys(expect).filter((id) => get(id).cat !== expect[id] || !get(id).color || get(id).color === 'rgb(0, 0, 0)' || !get(id).tag);
  if (bad.length) { console.error('fail  API fields missing their category colour: ' + JSON.stringify({ bad, rows: bad.map(get) })); process.exit(1); }
  console.log('ok    API key fields are colour-coded by category');
})().catch((e) => { console.error(e); process.exit(1); });
