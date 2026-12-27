/* v9.712: Court & offender records preset category (US registries + court dorks). */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');

/* 1. New category structure, counts and English labels in the built HTML. */
const selStart = html.indexOf('<select id="dork-preset-category"');
const selEnd = html.indexOf('</select>', selStart);
assert.ok(selStart >= 0 && selEnd > selStart, 'preset selector present');
const sel = html.slice(selStart, selEnd);
assert.strictEqual([...sel.matchAll(/<optgroup/g)].length, 47, '47 preset categories');
assert.strictEqual([...sel.matchAll(/<option\s+value="([^"]+)"/g)].filter((m) => m[1]).length, 1424, '1424 presets');
assert.ok(/id="od-preset-count"><span class="od-pc-cats">47<\/span><span class="od-pc-sep">\/<\/span><span class="od-pc-presets">1424<\/span>/.test(html), 'badge shows 47/1424');

const grpKeyAt = sel.indexOf('data-group-key="grp-offender"');
assert.ok(grpKeyAt >= 0, 'grp-offender category present');
const grpStart = sel.lastIndexOf('<optgroup', grpKeyAt);
const grpEnd = sel.indexOf('</optgroup>', grpKeyAt);
const grp = sel.slice(grpStart, grpEnd);
assert.ok(/label="Court &amp; offender records"/.test(grp), 'category label is English');
const opts = [...grp.matchAll(/<option value="([^"]+)" data-key="([^"]+)">([^<]+)<\/option>/g)].map((m) => ({ value: m[1], key: m[2], label: m[3] }));
assert.strictEqual(opts.length, 73, '73 presets in the new category');
const byVal = Object.fromEntries(opts.map((o) => [o.value, o]));
for (const v of ['off-us-nsopw', 'off-us-al', 'off-us-ca', 'off-us-tx', 'off-us-dc', 'off-us-pr', 'off-us-mn-doc', 'off-us-pacer', 'off-us-ice', 'off-us-namus', 'off-intl-eu-wanted', 'off-uk-police-wanted',
  'off-court-opinions', 'off-doj-cases', 'off-bop-inmates', 'off-convictions', 'off-indictments', 'off-plea-agreements',
  'off-fbi-wanted', 'off-us-marshals', 'off-interpol-red', 'court-docket-pdf']) {
  assert.ok(byVal[v], 'missing preset ' + v);
}
for (const o of opts) {
  assert.ok(!/[\u00e6\u00f8\u00e5\u00c6\u00d8\u00c5]/.test(o.label), 'Danish letters in label ' + o.label);
  assert.ok(html.indexOf('"' + o.key + '"') >= 0, 'missing i18n key ' + o.key);
}

/* 2. Every option has a switch handler with the expected fields. */
const resetSrc = fs.readFileSync(path.join(ROOT, 'src/js/main/05-resetOutputState.js'), 'utf8');
for (const o of opts) assert.ok(resetSrc.indexOf("case '" + o.value + "':") >= 0, 'missing handler for ' + o.value);
const cases = Object.fromEntries([...resetSrc.matchAll(/case '([^']+)': ([^\n]+?) break;/g)].map((m) => [m[1], m[2]]));
assert.ok(/setPresetField\('dork-site','nsopw\.gov'\)/.test(cases['off-us-nsopw']), 'NSOPW handler');
assert.ok(/setPresetField\('dork-site','meganslaw\.ca\.gov'\)/.test(cases['off-us-ca']), 'California handler');
assert.ok(/dork-filetype','pdf'/.test(cases['off-convictions']) && /convicted OR sentenced OR "found guilty"/.test(cases['off-convictions']), 'convictions dork');
assert.ok(/dork-keywords'/.test(cases['off-convictions']), 'court dorks use keywords so quoted OR remains valid');
assert.ok(/dork-site','interpol\.int'/.test(cases['off-interpol-red']), 'INTERPOL handler');
assert.ok(resetSrc.indexOf("setPresetField('dork-keywords','(convicted OR sentenced OR \"found guilty\")')") >= 0, 'valid conviction OR query');

/* 3. Runtime check (when Playwright is available): selecting presets fills fields. */
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9712: court & offender records presets (static checks; playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('file://' + FILE);
    await page.waitForTimeout(2800);
    await page.addStyleTag({ content: '#od-bootscreen{display:none!important}' });
    const r = await page.evaluate(() => {
      const sel = document.getElementById('dork-preset-category');
      const pick = (v) => {
        sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true }));
        const out = document.getElementById('dork-output');
        return {
          site: document.getElementById('dork-site').value,
          filetype: document.getElementById('dork-filetype').value,
          inurl: document.getElementById('dork-inurl').value,
          keywords: document.getElementById('dork-keywords').value,
          out: out ? out.textContent : ''
        };
      };
      const group = [...sel.querySelectorAll('optgroup')].find((g) => g.getAttribute('data-group-key') === 'grp-offender');
      return {
        groups: sel.querySelectorAll('optgroup').length,
        options: [...sel.options].filter((o) => o.value).length,
        badge: document.getElementById('od-preset-count').textContent.trim(),
        grpLabel: group ? group.label : '',
        ca: pick('off-us-ca'), nsopw: pick('off-us-nsopw'), convictions: pick('off-convictions'), fbi: pick('off-fbi-wanted'),
        txLabel: [...sel.options].find((o) => o.value === 'off-us-tx').textContent,
        healthTotal: (window.OD_PRESET_HEALTH && window.OD_PRESET_HEALTH.counts && window.OD_PRESET_HEALTH.counts.total) || 0
      };
    });
    assert.strictEqual(r.groups, 47);
    assert.strictEqual(r.options, 1424);
    assert.strictEqual(r.badge, '47/1424');
    assert.strictEqual(r.grpLabel, 'Court & Offender Records');
    assert.strictEqual(r.healthTotal, 1424);
    assert.ok(r.ca.site === 'meganslaw.ca.gov' && /site:meganslaw\.ca\.gov/.test(r.ca.out), 'California registry fills site dork');
    assert.ok(r.nsopw.site === 'nsopw.gov' && /site:nsopw\.gov/.test(r.nsopw.out), 'NSOPW fills site dork');
    assert.ok(r.convictions.filetype === 'pdf' && /convicted OR sentenced/.test(r.convictions.keywords) && /filetype:pdf/.test(r.convictions.out), 'convictions preset builds dork');
    assert.ok(r.fbi.site === 'fbi.gov' && /\/(wanted|inurl:\/wanted\/)/.test(r.fbi.out), 'FBI Wanted preset builds dork');
    assert.strictEqual(r.txLabel, 'Texas sex offender registry');
    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9712: court & offender records presets (US registries + court dorks)');
  } finally { await browser.close(); }
})().catch((e) => { console.error('fail  v9712: ' + (e && e.stack || e)); process.exit(1); });
