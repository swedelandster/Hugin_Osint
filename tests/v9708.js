/* v9.708: hub-aware per-tab filter (searches member panels, reveals the
   matching hub + sub-tab) and English-only dynamic JS output. */
'use strict';
const path = require('path');
const assert = require('assert');
const FILE = path.join(__dirname, '..', 'Hugin.html');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9708: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  try {
    await page.goto('file://' + FILE);
    await page.waitForTimeout(6200);

    /* 1. Hub-aware filter in Network */
    await page.evaluate(() => { document.querySelector('li[data-key="tab-bc-net"]').click(); });
    await page.waitForTimeout(500);
    const filtered = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const sec = document.getElementById('bc-net-tab');
      const input = sec.querySelector('.od-tab-filter-input');
      const count = sec.querySelector('.od-tab-filter-count');
      const note = sec.querySelector('.od-no-match-note');
      if (!input) return { missing: true };
      const topHubs = () => [...sec.querySelectorAll('.od-hub')];
      const visible = () => topHubs().filter((h) => !h.classList.contains('od-filter-hidden') && getComputedStyle(h).display !== 'none');
      const selIdx = (h) => [...h.querySelectorAll('.od-hub-tab')].findIndex((t) => t.getAttribute('aria-selected') === 'true');
      const panelShown = (h, idx) => { const p = h.querySelectorAll('.od-hub-panel')[idx]; return !!p && !p.hidden && p.getBoundingClientRect().height > 0; };

      /* Save a non-default sub-tab on the IP hub; the filter preview must not overwrite it. */
      const ipHub = document.getElementById('od-hub-net-ip');
      ipHub.open = true;
      ipHub.querySelectorAll('.od-hub-tab')[1].click(); await wait(100);
      const savedBefore = localStorage.getItem('od_hub_tab_od-hub-net-ip');

      const setQ = async (q) => { input.value = q; input.dispatchEvent(new Event('input', { bubbles: true })); await wait(160); };
      await setQ('shodan');
      const shodan = {
        visible: visible().map((h) => h.id),
        ipSelected: selIdx(ipHub), ipPanel: panelShown(ipHub, 0), ipOpen: ipHub.open,
        savedAfter: localStorage.getItem('od_hub_tab_od-hub-net-ip'),
        count: count.textContent,
        matchLabels: [...ipHub.querySelectorAll('.od-hub-tab.od-filter-match')].map((t) => t.textContent.trim()),
        ipHay: ipHub.querySelector('.od-hub-panel').textContent.toLowerCase().includes('shodan')
      };

      await setQ('dmarc');
      const posture = document.getElementById('od-hub-net-posture');
      const dmarc = {
        visible: visible().map((h) => h.id),
        selected: selIdx(posture), panel: panelShown(posture, selIdx(posture)), open: posture.open,
        count: count.textContent
      };

      await setQ('zzzznotool');
      const none = { visible: visible().length, noteDisplay: getComputedStyle(note).display, count: count.textContent };

      await setQ('');
      const cleared = {
        visible: visible().length, count: count.textContent,
        matches: sec.querySelectorAll('.od-filter-match').length,
        hidden: sec.querySelectorAll('.od-filter-hidden').length,
        noteDisplay: getComputedStyle(note).display
      };
      return { savedBefore, shodan, dmarc, none, cleared };
    });
    assert.ok(!filtered.missing, 'Network filter bar exists');
    assert.strictEqual(filtered.savedBefore, '1', 'non-default hub sub-tab was saved before filtering');
    assert.ok(filtered.shodan.visible.includes('od-hub-net-ip'), 'searching Shodan reveals the IP hub: ' + JSON.stringify(filtered.shodan));
    assert.strictEqual(filtered.shodan.ipOpen, true, 'matching hub opens automatically');
    assert.strictEqual(filtered.shodan.ipSelected, 0, 'matching sub-tab is selected automatically');
    assert.ok(filtered.shodan.ipPanel && filtered.shodan.ipHay, 'IP Intelligence panel is visible and contains the Shodan reference');
    assert.strictEqual(filtered.shodan.savedAfter, '1', 'filter preview does not overwrite the remembered sub-tab');
    assert.ok(/^[1-9]\d* of 24 tools$/.test(filtered.shodan.count), 'filter counts matching tools: ' + filtered.shodan.count);
    assert.deepStrictEqual(filtered.shodan.matchLabels, ['IP Intelligence'], 'matching tab is highlighted');
    assert.ok(filtered.dmarc.visible.includes('od-hub-net-posture') && filtered.dmarc.open && filtered.dmarc.panel, 'DMARC search reveals the posture hub panel: ' + JSON.stringify(filtered.dmarc));
    assert.ok(filtered.dmarc.selected === 0, 'DMARC selects Email & domain posture');
    assert.strictEqual(filtered.none.visible, 0, 'nonsense query hides all hubs');
    assert.strictEqual(filtered.none.noteDisplay, 'block', 'no-match note appears');
    assert.strictEqual(filtered.none.count, '0 of 24 tools', 'zero match count');
    assert.strictEqual(filtered.cleared.visible, 6, 'clear shows all six Network hubs');
    assert.strictEqual(filtered.cleared.count, '24 tools', 'clear restores total tool count');
    assert.strictEqual(filtered.cleared.matches, 0, 'clear removes match highlights');
    assert.strictEqual(filtered.cleared.hidden, 0, 'clear removes filter-hidden');
    assert.strictEqual(filtered.cleared.noteDisplay, 'none', 'clear hides no-match note');
    console.log('ok    v9708: hub-aware filter searches member panels, opens hub + sub-tab and keeps saved state');

    /* 2. English-only dynamic outputs: timestamp decoder */
    const ts = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const hub = document.getElementById('od-hub-net-active');
      hub.open = true;
      const idx = [...hub.querySelectorAll('.od-hub-tab')].findIndex((t) => /Timestamp/i.test(t.textContent));
      hub.querySelectorAll('.od-hub-tab')[idx].click(); await wait(100);
      const input = document.getElementById('od-tsdec-input'), out = document.getElementById('od-tsdec-out'), status = document.getElementById('od-tsdec-status');
      const run = async (v) => { input.value = v; window.odTsDecRun(); await wait(80); return { out: out.textContent, status: status.textContent }; };
      const epoch = await run('1765707600');
      const dateStr = await run('2026-11-14 09:00:00');
      const invalid = await run('hello');
      window.odTsDecClear(); await wait(60);
      const cleared = status.textContent;
      const expected = String(Math.floor(new Date('2026-11-14 09:00:00').getTime() / 1000));
      return { epoch, dateStr, invalid, cleared, expected };
    });
    const daRe = (b64) => { const ws = Buffer.from(b64, 'base64').toString('utf8').split(' '); return new RegExp('\\b(?:' + ws.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b', 'i'); };
    const badDa = daRe('TG9rYWwgVGlsbGlkIERhdG9mb3JtYXQgRm9ydG9sa2V0IEZ1bmRldCBGYW5kdCBSeWRkZXQgZWtzcG9ydGVyZXQgVWd5bGRpZ3Qgc2VrdW5kZXIgbWlrcm9zZWt1bmRlciBuYW5vc2VrdW5kZXIgTWlrcm9zZWt1bmRlciBIZWx0YWwgdGlkc3N0ZW1wbGVyIGRhdG8gZGF0b2Vy');
    for (const [name, res] of Object.entries({ epoch: ts.epoch, dateStr: ts.dateStr, invalid: ts.invalid })) {
      assert.ok(!badDa.test(res.out) && !badDa.test(res.status), name + ' output has no Danish leftovers: ' + JSON.stringify(res));
    }
    assert.ok(/Unix \(s\)/.test(ts.epoch.out) && /Local/.test(ts.epoch.out) && /Confidence/.test(ts.epoch.out), 'timestamp table headers are English: ' + ts.epoch.out.slice(0, 140));
    assert.ok(/Unix seconds/.test(ts.epoch.out) && /Integer parsed as seconds since Unix epoch/.test(ts.epoch.out), 'timestamp row labels are English: ' + ts.epoch.out);
    assert.ok(ts.epoch.status === '' || /Found|possible timestamps/i.test(ts.epoch.status), 'timestamp status is English: ' + ts.epoch.status);
    assert.ok(/Date format/.test(ts.dateStr.out) && /Parsed date/.test(ts.dateStr.out) && ts.dateStr.out.includes(ts.expected), 'date decoding output is English with Unix seconds: ' + ts.dateStr.out);
    assert.strictEqual(ts.invalid.out.trim(), 'No clear timestamps found.', 'invalid input message is English');
    assert.strictEqual(ts.cleared, 'Cleared.', 'clear status is English');
    console.log('ok    v9708: timestamp decoder generated output is English-only');

    /* 3. English-only dynamic outputs: geo validation + tool statistics */
    const misc = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-geo"]').click(); await wait(500);
      const hub = document.getElementById('od-hub-geo-lookup'); hub.open = true;
      const cidrTab = [...hub.querySelectorAll('.od-hub-tab')].find((t) => /CIDR/i.test(t.textContent));
      const cidrPanel = cidrTab && cidrTab.closest('.od-hub').querySelector('#' + cidrTab.getAttribute('aria-controls'));
      if (cidrTab) { cidrTab.click(); await wait(100); }
      document.getElementById('gt-cidr').value = 'bad-cidr';
      window.gtCidr(); await wait(60);
      const cidrMsg = document.getElementById('gt-cidr-out').textContent;
      document.getElementById('gt-dist-1').value = 'bad'; document.getElementById('gt-dist-2').value = 'bad';
      window.gtDistance(); await wait(60);
      const distMsg = document.getElementById('gt-dist-out').textContent;

      document.querySelector('li[data-key="tab-tools"]').click(); await wait(500);
      const thub = document.getElementById('od-hub-tools-text'); thub.open = true;
      const tioTab = thub.querySelectorAll('.od-hub-tab')[0]; tioTab.click(); await wait(100);
      document.getElementById('tool-input').value = 'alpha beta\ngamma';
      window.runTool('stats'); await wait(60);
      const statsOut = document.getElementById('tool-output').value;
      return { cidrMsg, distMsg, statsOut, cidrPanelShown: cidrPanel ? !cidrPanel.hidden : true };
    });
    assert.ok(/Invalid CIDR format/.test(misc.cidrMsg), 'CIDR validation is English: ' + misc.cidrMsg);
    assert.ok(/Invalid format/.test(misc.distMsg), 'coordinate validation is English: ' + misc.distMsg);
    assert.ok(/Characters: 16/.test(misc.statsOut) && /Words: 3/.test(misc.statsOut) && /Lines: 2/.test(misc.statsOut), 'tool statistics labels are English: ' + misc.statsOut);
    assert.ok(!badDa.test(misc.cidrMsg) && !badDa.test(misc.distMsg) && !daRe('VGVnbiBPcmQgTGluamVyIHVuaWtrZQ==').test(misc.statsOut), 'no Danish in generated validation/stats text');
    console.log('ok    v9708: generated geo validation and statistics text is English-only');

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9708: hub-aware filter and English-only dynamic output');
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error('fail  v9708: ' + (e && e.stack || e)); process.exit(1); });
