/* v9.721: RDAP/DNS diff, scanner-to-case with evidence/snapshot/custody and AI report draft with citations. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');

assert.ok(html.indexOf('id="od-netdiff-card"') >= 0 && html.indexOf('odNetDiffRun') >= 0, 'RDAP/DNS diff card and module in build');
assert.ok(html.indexOf('id="od-scancase-save"') >= 0 && html.indexOf('odScanSaveToCase') >= 0, 'scan-to-case controls and module in build');
assert.ok(html.indexOf('id="od-ai-report-card"') >= 0 && html.indexOf('odReportDraft') >= 0, 'AI report draft card and module in build');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9723: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      try {
        if (window !== window.top) return;
        const now = new Date().toISOString();
        const reportCase = {
          id: 'case_report', title: 'Northwind Case', status: 'open', priority: 'high', owner: 'Analyst', summary: 'Investigation into Mira Voss and Northwind Maritime.', tags: ['rag', 'harbor'],
          createdAt: '2026-05-01T07:00:00Z', updatedAt: '2026-05-04T09:10:00Z',
          notes: [{ id: 'n1', text: 'Mira Voss mentioned analyst@example.com during call.', createdAt: '2026-05-01T08:00:00Z', addedAt: '2026-05-01T08:00:00Z' }],
          links: [
            { title: 'Registry filing', url: 'https://registry.example/filing', createdAt: '2026-04-30T12:00:00Z' },
            { title: 'Court docket', url: 'https://court.example/1', createdAt: '2026-05-04T08:00:00Z' }
          ],
          findings: [
            { id: 'f1', title: 'Mira Voss role', value: 'Director', description: 'Mira Voss signed the Northwind Maritime filing at the harbor.', source: 'https://registry.example/filing', confidence: 'high', status: 'verified', tags: ['registry'], url: 'https://registry.example/filing', relations: [], evidence: [{ id: 'ev_f1', kind: 'text', title: 'Finding content', sha256: 'abc123def4567890', size: 80, capturedAt: '2026-05-01T09:00:00Z', value: 'Mira Voss signed the filing.' }], createdAt: '2026-05-01T09:00:00Z', addedAt: '2026-05-01T09:00:00Z' },
            { id: 'f2', title: 'Harbor docket lead', value: '55.6761, 12.5683', description: 'Unconfirmed report that Mira Voss attended the harbor meeting.', source: '', confidence: 'medium', status: 'unverified', tags: [], url: '', relations: [], evidence: [], createdAt: '2026-05-02T10:00:00Z', addedAt: '2026-05-02T10:00:00Z' },
            { id: 'f3', title: 'Duplicate claim', value: '', description: 'Rejected rumor about Northwind.', source: 'https://rumor.example/x', confidence: 'low', status: 'rejected', tags: [], url: '', relations: [], evidence: [], createdAt: '2026-05-03T11:00:00Z', addedAt: '2026-05-03T11:00:00Z' },
            { id: 'f4', title: 'Court docket', value: '2027-01-10', description: 'Harbor docket confirms hearing on 2027-01-10.', source: 'https://court.example/1', confidence: 'high', status: 'verified', tags: ['court'], url: 'https://court.example/1', relations: [], evidence: [{ id: 'ev_f4', kind: 'text', title: 'Finding content', sha256: 'feedface00112233', size: 60, capturedAt: '2026-05-04T09:00:00Z', value: 'Court docket confirms hearing.' }], createdAt: '2026-05-04T09:00:00Z', addedAt: '2026-05-04T09:00:00Z' }
          ],
          custody: [
            { seq: 1, ts: '2026-05-01T07:00:00Z', at: '2026-05-01T07:00:00Z', action: 'case.create', detail: 'Northwind Case' },
            { seq: 2, ts: '2026-05-01T09:01:00Z', at: '2026-05-01T09:01:00Z', action: 'finding.add', detail: 'Mira Voss role' }
          ],
          snapshots: [], comments: [], tasks: []
        };
        const scanCase = {
          id: 'case_scan', title: 'Scan Case', status: 'open', priority: 'normal', owner: 'Analyst', summary: '', tags: [],
          createdAt: now, updatedAt: now, notes: [], links: [], findings: [], custody: [], snapshots: [], comments: [], tasks: []
        };
        localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: now }));
        localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: [scanCase, reportCase] }));
        localStorage.setItem('od-case-active', 'case_scan');
        localStorage.setItem('hugin_invest_link_v1', JSON.stringify({ caseId: 'case_scan' }));
        localStorage.setItem('hugin_entity_graph_v1', JSON.stringify({ version: 1, nodes: [], edges: [] }));
        localStorage.setItem('hugin_evidence_library_v1', JSON.stringify({ items: [{ id: 'ev1', title: 'Harbor docket', tool: 'CourtTool', url: 'https://court.example/1', capturedAt: '2026-05-04T09:05:00Z', sha256: 'deadbeef12345678', size: 100, text: 'Court docket confirms Mira Voss hearing on 2027-01-10 at the harbor.', kind: 'tool-output', caseId: 'case_report' }] }));
        localStorage.setItem('od_agent_cfg_v1', JSON.stringify({ provider: 'openai', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini' }));
        ['hugin_net_diff_v1', 'hugin_rdap_hist_v1', 'hugin_local_rag_index_v1', 'hugin_custom_playbooks_v1', 'hugin_playbooks_v1', 'od_watchlist_v1', 'hugin_tls_history_v1', 'hugin_rpki_watch_v1'].forEach((k) => localStorage.removeItem(k));
      } catch (e) {}
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odNetDiffRun === 'function' && typeof window.odScanSaveToCase === 'function' && typeof window.odReportDraft === 'function', null, { timeout: 20000 });
    await page.evaluate(() => { const b = document.getElementById('od-bootscreen'); if (b) b.remove(); window.odAsk = async () => true; });
    await page.waitForTimeout(650);

    /* ================= 1. Network RDAP / DNS diff ================= */
    await page.evaluate(() => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.__ndMode = 'base'; window.__ndCalls = []; window.__scanCalls = []; window.__repCalls = [];
      const realFetch = window.fetch.bind(window);
      window.__realFetch = realFetch;
      function rdapObj(domain, changed) {
        return {
          ldhName: domain.toUpperCase(),
          status: changed ? ['client transfer prohibited', 'client delete prohibited'] : ['client transfer prohibited'],
          nameservers: changed ? [{ ldhName: 'ns1.new.example' }, { ldhName: 'ns2.old.example' }] : [{ ldhName: 'ns1.old.example' }, { ldhName: 'ns2.old.example' }],
          entities: [{ roles: ['registrar'], vcardArray: ['vcard', [['fn', {}, 'text', changed ? 'New Registrar' : 'Old Registrar']]] }],
          events: [
            { eventAction: 'registration', eventDate: '2020-01-01T00:00:00Z' },
            { eventAction: 'expiration', eventDate: changed ? '2028-01-01T00:00:00Z' : '2027-01-01T00:00:00Z' },
            { eventAction: 'last changed', eventDate: changed ? '2025-06-01T00:00:00Z' : '2024-01-01T00:00:00Z' }
          ]
        };
      }
      function dnsAnswers(type, changed) {
        const rec = {
          A: changed ? ['203.0.113.11'] : ['203.0.113.10'],
          AAAA: ['2001:db8::1'],
          MX: changed ? ['20 mail.new.example'] : ['10 mail.old.example'],
          NS: changed ? ['ns1.new.example', 'ns2.old.example'] : ['ns1.old.example', 'ns2.old.example'],
          TXT: ['"v=spf1 -all"'],
          CNAME: []
        };
        const num = { A: 1, AAAA: 28, MX: 15, NS: 2, TXT: 16, CNAME: 5 };
        const raw = { A: changed ? ['203.0.113.11'] : ['203.0.113.10'], AAAA: ['2001:db8::1'], MX: changed ? ['20 mail.new.example.'] : ['10 mail.old.example.'], NS: changed ? ['ns1.new.example.', 'ns2.old.example.'] : ['ns1.old.example.', 'ns2.old.example.'], TXT: ['"v=spf1 -all"'], CNAME: [] };
        return { Answer: (raw[type] || []).map((v) => ({ name: 'netdiff.example.', type: num[type], data: v })) };
      }
      window.fetch = async function (u, opts) {
        const url = String(u);
        if (url.indexOf('rdap.org/domain/') >= 0) {
          window.__ndCalls.push(url);
          const domain = decodeURIComponent(url.split('/domain/')[1] || '').toLowerCase();
          if (window.__ndMode === 'bothfail' && domain.indexOf('fail.example') >= 0) return { ok: false, status: 500, json: async () => ({}) };
          if (domain.indexOf('dns-only.example') >= 0) return { ok: false, status: 500, json: async () => ({}) };
          if (domain.indexOf('capture.example') >= 0) return { ok: true, status: 200, json: async () => rdapObj('capture.example', false) };
          if (domain.indexOf('netdiff.example') >= 0) {
            if (window.__ndMode === 'fail') return { ok: false, status: 500, json: async () => ({}) };
            return { ok: true, status: 200, json: async () => rdapObj('netdiff.example', window.__ndMode === 'changed') };
          }
          return { ok: true, status: 200, json: async () => rdapObj(domain, false) };
        }
        if (url.indexOf('dns.google/resolve') >= 0) {
          window.__ndCalls.push(url);
          const m = url.match(/[?&]type=([A-Z0-9]+)/);
          const type = m ? m[1] : 'A';
          if (window.__ndMode === 'dfail' && url.indexOf('fail.example') >= 0) return { ok: false, status: 500, json: async () => ({}) };
          if (url.indexOf('fail.example') >= 0) return { ok: false, status: 500, json: async () => ({}) };
          return { ok: true, status: 200, json: async () => dnsAnswers(type, window.__ndMode === 'changed' && url.indexOf('netdiff.example') >= 0) };
        }
        if (url.indexOf('127.0.0.1:8666/net_ports') >= 0) {
          window.__scanCalls.push(url);
          return { ok: true, status: 200, json: async () => ({ ok: true, host: 'scan.example', address: '203.0.113.5', scanned: 6, elapsed: 0.12, timeout: 0.8, open: [22, 80, 443] }) };
        }
        if (url.indexOf('127.0.0.1:8666/net_banner') >= 0) {
          window.__scanCalls.push(url);
          return { ok: true, status: 200, json: async () => ({ ok: true, host: 'scan.example', port: 22, address: '203.0.113.5', probe: 'raw', service: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6', bytes: 21, elapsed: 0.02, tls: null }) };
        }
        if (url.indexOf('127.0.0.1:11434/api/chat') >= 0) {
          window.__repCalls.push({ url: url, method: opts && opts.method, body: JSON.parse((opts && opts.body) || '{}') });
          if (window.__repMode === 'fail') return { ok: false, status: 503, json: async () => ({ error: 'offline' }) };
          return { ok: true, status: 200, json: async () => ({ message: { content: 'Mira Voss is a director at Northwind Maritime [1], and the harbor docket records a hearing [4].' } }) };
        }
        return realFetch(u, opts);
      };
    });

    const nd = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-bc-net"]').click(); await wait(250);
      const card = $('od-netdiff-card'); if (card) card.open = true;
      $('od-netdiff-domain').value = 'netdiff.example';
      $('od-netdiff-run').click(); await wait(350);
      const d1 = window.odNetDiffDomain('netdiff.example');
      const s1 = { status: $('od-netdiff-status').textContent, out: $('od-netdiff-out').textContent, outHtml: $('od-netdiff-out').innerHTML.slice(0, 1200), list: $('od-netdiff-list').textContent, badge: $('od-netdiff-count').textContent };
      // same again
      $('od-netdiff-run').click(); await wait(300);
      const d2 = window.odNetDiffDomain('netdiff.example');
      const last2 = window.odNetDiffLast();
      const s2 = { status: $('od-netdiff-status').textContent, out: $('od-netdiff-out').textContent };
      // changed
      window.__ndMode = 'changed';
      $('od-netdiff-run').click(); await wait(320);
      const d3 = window.odNetDiffDomain('netdiff.example');
      const last3 = window.odNetDiffLast();
      const s3 = { status: $('od-netdiff-status').textContent, out: $('od-netdiff-out').textContent, list: $('od-netdiff-list').textContent, badge: $('od-netdiff-count').textContent };
      // partial failure domain
      window.__ndMode = 'base';
      $('od-netdiff-domain').value = 'dns-only.example';
      $('od-netdiff-run').click(); await wait(320);
      const partialRec = window.odNetDiffDomain('dns-only.example');
      const partialStatus = $('od-netdiff-status').textContent;
      const partialOut = $('od-netdiff-out').textContent;
      // both fail domain
      window.__ndMode = 'bothfail';
      $('od-netdiff-domain').value = 'fail.example';
      $('od-netdiff-run').click(); await wait(320);
      const failRec = window.odNetDiffDomain('fail.example');
      const failStatus = $('od-netdiff-status').textContent;
      const failOut = $('od-netdiff-out').textContent;
      // hook from regular RDAP lookup
      window.__ndMode = 'base';
      $('od-rdap-input').value = 'capture.example';
      if (typeof window.odRdapLookup === 'function') window.odRdapLookup(); else document.querySelector('#od-rdap-card button').click();
      await wait(350);
      const capRec = window.odNetDiffDomain('capture.example');
      const rdapOut = $('od-rdap-out').textContent;
      // show + delete via API/list buttons
      const shown = window.odNetDiffShow('netdiff.example');
      const shownStatus = $('od-netdiff-status').textContent;
      const shownOut = $('od-netdiff-out').textContent;
      const delBtn = document.querySelector('#od-netdiff-list [data-nd-del="dns-only.example"]');
      if (delBtn) delBtn.click(); await wait(120);
      const delExists = !!window.odNetDiffDomain('dns-only.example');
      const listAfterDel = $('od-netdiff-list').textContent;
      const badgeAfterDel = $('od-netdiff-count').textContent;
      return {
        d1: d1 ? { snaps: d1.snapshots.length, rdap: d1.snapshots[0].rdap, dns: d1.snapshots[0].dns } : null,
        s1: s1,
        d2: { snaps: d2.snapshots.length }, last2: last2 ? { rdapChanges: last2.rdapDiff ? last2.rdapDiff.changes : null, dnsChanges: last2.dnsDiff ? last2.dnsDiff.changes : null } : null, s2: s2,
        d3: { snaps: d3.snapshots.length, rdap: d3.snapshots[0].rdap, dns: d3.snapshots[0].dns },
        last3: last3 ? { rdapChanges: last3.rdapDiff.changes, dnsChanges: last3.dnsDiff.changes, rdapFields: last3.rdapDiff.fields, dnsFields: last3.dnsDiff.fields } : null, s3: s3,
        partial: partialRec ? { snaps: partialRec.snapshots.length, rdap: partialRec.snapshots[0].rdap, dnsA: partialRec.snapshots[0].dns && partialRec.snapshots[0].dns.records.A } : null, partialStatus: partialStatus, partialOut: partialOut,
        failRec: failRec, failStatus: failStatus, failOut: failOut,
        cap: capRec ? { snaps: capRec.snapshots.length, registrar: capRec.snapshots[0].rdap && capRec.snapshots[0].rdap.registrar, dns: capRec.snapshots[0].dns } : null, rdapOut: rdapOut.slice(0, 200),
        shown: shown ? { snaps: shown.snapshots.length } : null, shownStatus: shownStatus, shownOut: shownOut.slice(0, 200), delExists: delExists, listAfterDel: listAfterDel, badgeAfterDel: badgeAfterDel,
        calls: window.__ndCalls.slice()
      };
    });
    assert.ok(nd.d1 && nd.d1.snaps === 1, 'first check stores a single snapshot');
    assert.deepStrictEqual(nd.d1.rdap, { at: nd.d1.rdap.at, domain: 'netdiff.example', name: 'NETDIFF.EXAMPLE', registrar: 'Old Registrar', orgs: ['Old Registrar'], nameservers: ['ns1.old.example', 'ns2.old.example'], status: ['client transfer prohibited'], registered: '2020-01-01', expires: '2027-01-01', updated: '2024-01-01', secureDns: '' }, 'RDAP structured baseline parsed: ' + JSON.stringify(nd.d1.rdap));
    assert.deepStrictEqual(nd.d1.dns.records, { A: ['203.0.113.10'], AAAA: ['2001:db8::1'], MX: ['10 mail.old.example'], NS: ['ns1.old.example', 'ns2.old.example'], TXT: ['v=spf1 -all'], CNAME: [] }, 'DNS baseline records parsed: ' + JSON.stringify(nd.d1.dns.records));
    assert.ok(/RDAP baseline stored · DNS baseline stored/.test(nd.s1.status) && /RDAP ok · DNS ok/.test(nd.s1.status), 'baseline status: ' + nd.s1.status);
    assert.ok(/Baseline stored for netdiff\.example/.test(nd.s1.out) && /Old Registrar/.test(nd.s1.out) && /ns1\.old\.example/.test(nd.s1.out) && /203\.0\.113\.10/.test(nd.s1.out) && /10 mail\.old\.example/.test(nd.s1.out) && /v=spf1 -all/.test(nd.s1.out), 'baseline output shows RDAP/DNS fields');
    assert.ok(/netdiff\.example/.test(nd.s1.list) && /1 snapshot/.test(nd.s1.list) && /RDAP \/ DNS/.test(nd.s1.list) && nd.s1.badge === '1', 'domain list and badge: ' + nd.s1.list + ' / ' + nd.s1.badge);
    assert.strictEqual(nd.d2.snaps, 2); assert.deepStrictEqual(nd.last2, { rdapChanges: [], dnsChanges: [] }, 'unchanged check returns empty change lists');
    assert.ok(/RDAP unchanged · DNS unchanged/.test(nd.s2.status) && /No RDAP or DNS changes since previous snapshot/.test(nd.s2.out), 'unchanged status/output: ' + nd.s2.status + ' / ' + nd.s2.out);
    assert.strictEqual(nd.d3.snaps, 3);
    assert.ok(nd.d3.rdap.registrar === 'New Registrar' && nd.d3.rdap.nameservers.join(',') === 'ns1.new.example,ns2.old.example' && nd.d3.rdap.status.length === 2 && nd.d3.rdap.expires === '2028-01-01' && nd.d3.rdap.updated === '2025-06-01', 'changed RDAP fields stored: ' + JSON.stringify(nd.d3.rdap));
    assert.ok(nd.d3.dns.records.A.join(',') === '203.0.113.11' && nd.d3.dns.records.MX.join(',') === '20 mail.new.example' && nd.d3.dns.records.NS.join(',') === 'ns1.new.example,ns2.old.example', 'changed DNS records stored: ' + JSON.stringify(nd.d3.dns.records));
    const rc = nd.last3.rdapChanges, dc = nd.last3.dnsChanges;
    for (const needle of ['Registrar changed: Old Registrar → New Registrar', 'Nameservers changed: added: ns1.new.example · removed: ns1.old.example', 'Status changed: added: client delete prohibited', 'Expiry changed: 2027-01-01 → 2028-01-01', 'Updated date changed: 2024-01-01 → 2025-06-01']) assert.ok(rc.indexOf(needle) >= 0, 'RDAP diff contains ' + needle + ': ' + JSON.stringify(rc));
    for (const needle of ['A changed: added 203.0.113.11 · removed 203.0.113.10', 'MX changed: added 20 mail.new.example · removed 10 mail.old.example', 'NS changed: added ns1.new.example · removed ns1.old.example']) assert.ok(dc.indexOf(needle) >= 0, 'DNS diff contains ' + needle + ': ' + JSON.stringify(dc));
    assert.deepStrictEqual(nd.last3.rdapFields.registrar, { from: 'Old Registrar', to: 'New Registrar' });
    assert.deepStrictEqual(nd.last3.dnsFields.A, { added: ['203.0.113.11'], removed: ['203.0.113.10'] });
    assert.ok(/RDAP changes: Registrar changed/.test(nd.s3.status) && /DNS changes: A changed/.test(nd.s3.status), 'changed status summarises diffs: ' + nd.s3.status);
    assert.ok(/Changes since previous snapshot/.test(nd.s3.out) && /Registrar changed: Old Registrar → New Registrar/.test(nd.s3.out) && /A changed: added 203\.0\.113\.11/.test(nd.s3.out) && /New Registrar/.test(nd.s3.out) && /203\.0\.113\.11/.test(nd.s3.out), 'changed output shows new values and change list');
    assert.ok(/3 snapshots/.test(nd.s3.list) && nd.s3.badge === '1', 'list/badge after changed snapshot');
    assert.ok(nd.partial && nd.partial.snaps === 1 && nd.partial.rdap === null && nd.partial.dnsA.join(',') === '203.0.113.10', 'partial check stores DNS-only snapshot: ' + JSON.stringify(nd.partial));
    assert.ok(/RDAP failed: HTTP 500 · DNS ok · DNS baseline stored/.test(nd.partialStatus) && /RDAP failed: HTTP 500/.test(nd.partialOut) && /203\.0\.113\.10/.test(nd.partialOut), 'partial failure status/output: ' + nd.partialStatus);
    assert.ok(nd.failRec === null && /Both RDAP and DNS failed for fail\.example/.test(nd.failStatus), 'both failures are reported and nothing stored: ' + nd.failStatus);
    assert.ok(nd.cap && nd.cap.snaps === 1 && nd.cap.registrar === 'Old Registrar' && nd.cap.dns === null && /NETDIFF|CAPTURE\.EXAMPLE/.test(nd.rdapOut), 'regular RDAP lookup captures a structured RDAP snapshot: ' + JSON.stringify(nd.cap));
    assert.ok(nd.shown && nd.shown.snaps === 3 && /Showing latest snapshot for netdiff\.example/.test(nd.shownStatus) && /3 stored/.test(nd.shownStatus) && /New Registrar/.test(nd.shownOut), 'show domain re-renders latest snapshot: ' + nd.shownStatus);
    assert.strictEqual(nd.delExists, false, 'delete removes stored domain snapshots');
    assert.ok(!/dns-only\.example/.test(nd.listAfterDel) && nd.badgeAfterDel === '2', 'list/badge update after delete');
    assert.ok(nd.calls.filter((u) => /rdap\.org\/domain\/netdiff\.example/.test(u)).length === 3 && nd.calls.filter((u) => /dns\.google\/resolve\?name=netdiff\.example&type=A/.test(u)).length >= 3, 'three runs call RDAP and DNS endpoints');
    assert.ok(nd.calls.filter((u) => /type=(A|AAAA|MX|NS|TXT|CNAME)/.test(u)).length >= 18, 'DNS checks query all six record types per run');
    console.log('ok    v9723: RDAP/DNS diff stores baselines, shows registrar/nameserver/status/expiry and DNS record changes, handles partial failures');

    /* ================= 2. Scanner to case ================= */
    const scan = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-bc-net"]').click(); await wait(200);
      const card = $('od-activescan-card'); if (card) card.open = true;
      const data = document.querySelector('[data-od-scan-tab="ports"]'); if (data) data.click(); await wait(60);
      $('od-scan-host').value = 'scan.example'; $('od-scan-preset').value = 'custom'; $('od-scan-ports').value = '21,22,80,443,8000,8080'; $('od-scan-timeout').value = '0.8';
      const beforeCase = (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).find((c) => c.id === 'case_scan') || {};
      $('od-scan-ports-btn').click(); await wait(300);
      const lastPorts = window.odScanLastResult();
      const portStatus = $('od-scan-ports-status').textContent;
      const portOut = $('od-scan-ports-out').textContent;
      $('od-scancase-save').click(); await wait(650);
      const afterPortCase = (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).find((c) => c.id === 'case_scan') || {};
      const evsPort = JSON.parse(localStorage.getItem('hugin_evidence_library_v1') || '{"items":[]}').items || [];
      const savePort = window._odScanCaseLast;
      const portSaveStatus = $('od-scancase-status').textContent;
      const portFinding = (afterPortCase.findings || []).find((f) => f.source === 'Port scan') || null;
      const portEvidence = evsPort.find((x) => x.tool === 'Port scan') || null;
      const portCustody = (afterPortCase.custody || []).slice(-4).map((c) => ({ seq: c.seq, action: c.action, detail: c.detail, hash: c.hash, prevHash: c.prevHash }));
      // banner grab
      const btab = document.querySelector('[data-od-scan-tab="banner"]'); if (btab) btab.click(); await wait(80);
      $('od-banner-host').value = 'scan.example'; $('od-banner-port').value = '22'; $('od-banner-probe').value = 'raw';
      $('od-banner-btn').click(); await wait(300);
      const lastBanner = window.odScanLastResult();
      const bannerStatus = $('od-scan-banner-status').textContent;
      $('od-scancase-save').click(); await wait(650);
      const afterBannerCase = (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).find((c) => c.id === 'case_scan') || {};
      const evsBanner = JSON.parse(localStorage.getItem('hugin_evidence_library_v1') || '{"items":[]}').items || [];
      const saveBanner = window._odScanCaseLast;
      const bannerSaveStatus = $('od-scancase-status').textContent;
      const bannerFinding = (afterBannerCase.findings || []).find((f) => f.source === 'Banner grab') || null;
      const bannerEvidence = evsBanner.find((x) => x.tool === 'Banner grab') || null;
      const bannerCustody = (afterBannerCase.custody || []).map((c) => c.action);
      let chainVerifyPort = null, chainVerifyBanner = null;
      try { chainVerifyPort = await window.huginCustodyVerify(afterPortCase); } catch (e) { chainVerifyPort = { error: String(e) }; }
      try { chainVerifyBanner = await window.huginCustodyVerify(afterBannerCase); } catch (e) { chainVerifyBanner = { error: String(e) }; }
      return {
        chainVerifyPort: chainVerifyPort, chainVerifyBanner: chainVerifyBanner,
        lastPorts: lastPorts ? { kind: lastPorts.kind, host: lastPorts.host, address: lastPorts.address, open: lastPorts.open, lines: lastPorts.lines.slice(0, 8), scanned: lastPorts.scanned } : null,
        portStatus: portStatus, portOut: portOut.slice(0, 300),
        beforeFindings: (beforeCase.findings || []).length, beforeCustody: (beforeCase.custody || []).length, beforeSnapshots: (beforeCase.snapshots || []).length,
        savePort: savePort, portSaveStatus: portSaveStatus,
        afterPort: { findings: (afterPortCase.findings || []).length, custody: (afterPortCase.custody || []).length, snapshots: (afterPortCase.snapshots || []).length, finding: portFinding ? { title: portFinding.title, description: portFinding.description, source: portFinding.source, captureKey: portFinding.captureKey, evidenceCount: (portFinding.evidence || []).length } : null, custodyLast: portCustody, snapshotSha: ((afterPortCase.snapshots || [])[0] || {}).sha256 || '' },
        portEvidence: portEvidence ? { id: portEvidence.id, title: portEvidence.title, tool: portEvidence.tool, kind: portEvidence.kind, caseId: portEvidence.caseId, text: portEvidence.text, sha256: portEvidence.sha256 } : null,
        lastBanner: lastBanner ? { kind: lastBanner.kind, host: lastBanner.host, port: lastBanner.port, service: lastBanner.service, lines: lastBanner.lines.slice(0, 8) } : null,
        bannerStatus: bannerStatus, saveBanner: saveBanner, bannerSaveStatus: bannerSaveStatus,
        afterBanner: { findings: (afterBannerCase.findings || []).length, custody: (afterBannerCase.custody || []).length, snapshots: (afterBannerCase.snapshots || []).length, finding: bannerFinding ? { title: bannerFinding.title, description: bannerFinding.description, source: bannerFinding.source, evidenceCount: (bannerFinding.evidence || []).length } : null, custodyActions: bannerCustody.slice(-4) },
        bannerEvidence: bannerEvidence ? { tool: bannerEvidence.tool, kind: bannerEvidence.kind, text: bannerEvidence.text, caseId: bannerEvidence.caseId } : null,
        scanCalls: window.__scanCalls.slice()
      };
    });
    assert.ok(scan.lastPorts && scan.lastPorts.kind === 'port' && scan.lastPorts.host === 'scan.example' && scan.lastPorts.address === '203.0.113.5' && scan.lastPorts.open.join(',') === '22,80,443' && scan.lastPorts.scanned === 6, 'port scan records last result: ' + JSON.stringify(scan.lastPorts));
    assert.ok(/Scan complete: 3 open of 6 scanned ports/.test(scan.portStatus) && /22\/tcp/.test(scan.portOut) && /443\/tcp  https/.test(scan.portOut), 'port scan UI status/output: ' + scan.portStatus);
    assert.strictEqual(scan.beforeFindings, 0); assert.strictEqual(scan.beforeCustody, 0); assert.strictEqual(scan.beforeSnapshots, 0);
    assert.deepStrictEqual({ ok: scan.savePort && scan.savePort.ok, kind: scan.savePort && scan.savePort.kind, host: scan.savePort && scan.savePort.host, snapshot: scan.savePort && scan.savePort.snapshot, open: scan.savePort && scan.savePort.open }, { ok: true, kind: 'port', host: 'scan.example', snapshot: true, open: [22, 80, 443] }, 'save returns summary with snapshot flag');
    assert.ok(/Saved port scan for scan\.example \(203\.0\.113\.5\) to the active case: finding \+ evidence \+ snapshot \+ custody chain\./.test(scan.portSaveStatus), 'port save status: ' + scan.portSaveStatus);
    assert.ok(scan.afterPort.finding && scan.afterPort.finding.source === 'Port scan' && /^Port scan → /.test(scan.afterPort.finding.title) && /scan\.example/.test(scan.afterPort.finding.title) && /Open: 3/.test(scan.afterPort.finding.description) && /22\/tcp  ssh/.test(scan.afterPort.finding.description) && /443\/tcp  https/.test(scan.afterPort.finding.description) && scan.afterPort.finding.evidenceCount === 1, 'port scan finding stores scan detail as evidence: ' + JSON.stringify(scan.afterPort.finding));
    assert.ok(scan.afterPort.findings === 1 && scan.afterPort.custody === 2 && scan.afterPort.snapshots === 1 && scan.afterPort.snapshotSha, 'case gains finding, two custody entries and a snapshot: ' + JSON.stringify({ after: scan.afterPort, save: scan.savePort, status: scan.portSaveStatus }));
    assert.ok(scan.afterPort.custodyLast.length === 2 && scan.afterPort.custodyLast[0].seq === 1 && scan.afterPort.custodyLast[1].seq === 2 && scan.afterPort.custodyLast[1].prevHash === scan.afterPort.custodyLast[0].hash && scan.afterPort.custodyLast[1].hash !== scan.afterPort.custodyLast[0].hash, 'custody chain links finding.add to snapshot: ' + JSON.stringify(scan.afterPort.custodyLast));
    assert.ok(scan.chainVerifyPort && scan.chainVerifyPort.ok === true && scan.chainVerifyPort.count === 2, 'custody chain verifies after scan save: ' + JSON.stringify(scan.chainVerifyPort));
    assert.ok(scan.afterPort.custodyLast.some((c) => c.action === 'finding.auto.add' && /Port scan/.test(c.detail) && c.prevHash && c.hash) && scan.afterPort.custodyLast.some((c) => c.action === 'snapshot' && c.hash && c.prevHash), 'custody chain records finding.add and snapshot with hash links: ' + JSON.stringify(scan.afterPort.custodyLast));
    assert.ok(scan.portEvidence && scan.portEvidence.tool === 'Port scan' && scan.portEvidence.kind === 'case-capture' && scan.portEvidence.caseId === 'case_scan' && /Open: 3/.test(scan.portEvidence.text) && /22\/tcp  ssh/.test(scan.portEvidence.text) && scan.portEvidence.sha256, 'evidence library item stores port scan snapshot: ' + JSON.stringify(scan.portEvidence));
    assert.ok(scan.lastBanner && scan.lastBanner.kind === 'banner' && scan.lastBanner.host === 'scan.example' && scan.lastBanner.port === 22 && scan.lastBanner.service === 'ssh' && /SSH-2\.0-OpenSSH_9\.6/.test(scan.lastBanner.lines.join('\n')), 'banner grab records last result: ' + JSON.stringify(scan.lastBanner));
    assert.ok(/Banner grabbed from scan\.example:22/.test(scan.bannerStatus), 'banner status: ' + scan.bannerStatus);
    assert.deepStrictEqual({ ok: scan.saveBanner && scan.saveBanner.ok, kind: scan.saveBanner && scan.saveBanner.kind, term: scan.saveBanner && scan.saveBanner.term, snapshot: scan.saveBanner && scan.saveBanner.snapshot }, { ok: true, kind: 'banner', term: 'scan.example:22', snapshot: true });
    assert.ok(/Saved banner for scan\.example:22 to the active case: finding \+ evidence \+ snapshot \+ custody chain\./.test(scan.bannerSaveStatus), 'banner save status: ' + scan.bannerSaveStatus);
    assert.ok(scan.afterBanner.finding && scan.afterBanner.finding.source === 'Banner grab' && /^Banner grab → scan\.example:22/.test(scan.afterBanner.finding.title) && /SSH-2\.0-OpenSSH_9\.6/.test(scan.afterBanner.finding.description) && /Service: ssh/.test(scan.afterBanner.finding.description) && scan.afterBanner.finding.evidenceCount === 1, 'banner finding stores banner details: ' + JSON.stringify(scan.afterBanner.finding));
    assert.ok(scan.afterBanner.findings === 2 && scan.afterBanner.snapshots === 2 && scan.afterBanner.custody === 4 && scan.afterBanner.custodyActions.filter((a) => a === 'finding.auto.add').length === 2 && scan.afterBanner.custodyActions.filter((a) => a === 'snapshot').length === 2, 'banner save adds finding, snapshot and custody: ' + JSON.stringify(scan.afterBanner));
    assert.ok(scan.chainVerifyBanner && scan.chainVerifyBanner.ok === true && scan.chainVerifyBanner.count === 4, 'custody chain verifies after both scan saves: ' + JSON.stringify(scan.chainVerifyBanner));
    assert.ok(scan.bannerEvidence && scan.bannerEvidence.tool === 'Banner grab' && scan.bannerEvidence.kind === 'case-capture' && /SSH-2\.0-OpenSSH_9\.6/.test(scan.bannerEvidence.text) && scan.bannerEvidence.caseId === 'case_scan', 'evidence library stores banner snapshot: ' + JSON.stringify(scan.bannerEvidence));
    assert.ok(scan.scanCalls.some((u) => /\/net_ports\?/.test(u)) && scan.scanCalls.some((u) => /\/net_banner\?/.test(u)), 'scanner used helper endpoints: ' + JSON.stringify(scan.scanCalls));
    console.log('ok    v9723: port scan and banner results save to the active case as finding, evidence snapshot, case snapshot and custody entries');

    /* ================= 3. AI report draft with citations ================= */
    const rep = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-ai"]').click(); await wait(250);
      const card = $('od-ai-report-card'); if (card) card.open = true;
      window.__repMode = 'ollama'; window.__repCalls = [];
      window.__repCopied = [];
      try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__repCopied.push(String(t)); } }, configurable: true }); } catch (e) {}
      const sel = $('od-rep-case');
      const options = Array.from(sel.options).map((o) => ({ v: o.value, t: o.textContent }));
      sel.value = 'case_report'; $('od-rep-model').value = 'report-model';
      $('od-rep-draft').click(); await wait(450);
      const st = window.odReportState();
      const last = st.last || {};
      const status1 = $('od-rep-status').textContent;
      const out1 = $('od-rep-out').textContent;
      const outHtml = $('od-rep-out').innerHTML;
      const citeButtons = document.querySelectorAll('#od-rep-out .od-rep-cite').length;
      const summaryCites = Array.from(document.querySelectorAll('#od-rep-out .od-rep-summary .od-rep-cite')).map((b) => b.getAttribute('data-od-rep-cite'));
      const sourceRows = document.querySelectorAll('#od-rep-out .od-rep-source').length;
      const repCalls1 = window.__repCalls.slice();
      const badge = $('od-rep-count').textContent;
      const caseNotesBefore = ((JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).find((c) => c.id === 'case_report') || {}).notes || [];
      // copy + download
      $('od-rep-copy').click(); await wait(140);
      const copyStatus = $('od-rep-status').textContent;
      const copied = window.__repCopied.slice();
      $('od-rep-download').click(); await wait(120);
      const dl = window.odReportState().lastDownload;
      const dlStatus = $('od-rep-status').textContent;
      // save as case note
      $('od-rep-save-note').click(); await wait(300);
      const notesAfter = ((JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).find((c) => c.id === 'case_report') || {}).notes || [];
      const noteStatus = $('od-rep-status').textContent;
      // open evidence citation 8 via source Open button
      const openEv = document.querySelector('#od-rep-out [data-od-rep-open="8"]'); if (openEv) openEv.click(); await wait(420);
      const evNav = { caseTab: $('case-tab').classList.contains('active'), active: localStorage.getItem('od-case-active'), evOpen: $('od-ev-card').open, evPanel: !$('od-ev-card').closest('.od-hub-panel').hidden, opened: window.odReportState().lastOpened };
      // open inline citation [1] from the summary
      document.querySelector('#od-rep-out .od-rep-summary [data-od-rep-cite="1"]').click(); await wait(320);
      const citeNav = { caseTab: $('case-tab').classList.contains('active'), active: localStorage.getItem('od-case-active'), opened: window.odReportState().lastOpened };
      // back to AI tab, offline fallback draft
      document.querySelector('li[data-key="tab-ai"]').click(); await wait(220);
      window.__repMode = 'fail';
      $('od-rep-model').value = 'fallback-model';
      $('od-rep-draft').click(); await wait(400);
      const last2 = window.odReportState().last || {};
      const status2 = $('od-rep-status').textContent;
      const out2 = $('od-rep-out').textContent;
      const repCalls2 = window.__repCalls.slice();
      return {
        options: options, last: {
          caseId: last.caseId, title: last.title, status: last.status, priority: last.priority, summary: last.summary, summaryEngine: last.summaryEngine, summaryModel: last.summaryModel, model: last.model,
          counts: { findings: last.findingsCount, verified: last.verifiedCount, rejected: last.rejectedCount, unverified: last.unverifiedCount, notes: last.notesCount, links: last.linksCount, evidence: last.evidenceCount },
          citations: (last.citations || []).map((c) => ({ n: c.n, kind: c.kind, title: c.title, status: c.status || '', confidence: c.confidence || '', sha256: c.sha256 || '', caseId: c.caseId, url: c.url || '' })),
          timeline: (last.timeline || []).map((t) => ({ when: t.when, text: t.text, cite: t.cite, kind: t.kind })),
          redFlags: (last.redFlags || []).map((f) => ({ text: f.text, cite: f.cite, severity: f.severity })),
          markdown: last.markdown
        },
        status1: status1, out1: out1, outHtml: outHtml.slice(0, 1400), citeButtons: citeButtons, summaryCites: summaryCites, sourceRows: sourceRows, repCalls1: repCalls1, badge: badge,
        copyStatus: copyStatus, copied: copied, dl: dl, dlStatus: dlStatus,
        notesBefore: caseNotesBefore.length, notesAfter: notesAfter.length, lastNote: notesAfter[notesAfter.length - 1], noteStatus: noteStatus,
        evNav: evNav, citeNav: citeNav,
        last2: { summaryEngine: last2.summaryEngine, summary: last2.summary, ollamaError: last2.ollamaError, model: last2.model, summaryModel: last2.summaryModel, citeCount: (last2.citations || []).length, timelineCount: (last2.timeline || []).length }, status2: status2, out2: out2, repCalls2: repCalls2
      };
    });
    assert.ok(rep.options.some((o) => o.v === 'case_report' && /Northwind Case/.test(o.t)) && rep.options.some((o) => o.v === 'case_scan'), 'report case selector lists cases: ' + JSON.stringify(rep.options));
    assert.strictEqual(rep.last.caseId, 'case_report'); assert.strictEqual(rep.last.title, 'Northwind Case'); assert.strictEqual(rep.last.status, 'open'); assert.strictEqual(rep.last.priority, 'high');
    assert.strictEqual(rep.last.summaryEngine, 'ollama'); assert.strictEqual(rep.last.summaryModel, 'report-model'); assert.strictEqual(rep.last.model, 'fallback-model'.replace('fallback-model', 'report-model'));
    assert.strictEqual(rep.last.summary, 'Mira Voss is a director at Northwind Maritime [1], and the harbor docket records a hearing [4].');
    assert.deepStrictEqual(rep.last.counts, { findings: 4, verified: 2, rejected: 1, unverified: 1, notes: 1, links: 2, evidence: 1 }, 'report counts: ' + JSON.stringify(rep.last.counts));
    assert.strictEqual(rep.last.citations.length, 8, 'four findings + note + two links + evidence cited');
    assert.deepStrictEqual(rep.last.citations.map((c) => ([c.n, c.kind, c.title])), [
      [1, 'finding', 'Mira Voss role'], [2, 'finding', 'Harbor docket lead'], [3, 'finding', 'Duplicate claim'], [4, 'finding', 'Court docket'],
      [5, 'note', 'Case note'], [6, 'link', 'Registry filing'], [7, 'link', 'Court docket'], [8, 'evidence', 'Harbor docket']
    ], 'citation numbering follows findings, notes, links, evidence');
    assert.ok(rep.last.citations[0].status === 'verified' && rep.last.citations[0].confidence === 'high' && rep.last.citations[7].sha256 === 'deadbeef12345678' && rep.last.citations[7].caseId === 'case_report', 'citations keep finding/evidence metadata');
    assert.strictEqual(rep.last.timeline.length, 10, 'timeline includes links, notes, findings, evidence and custody events: ' + rep.last.timeline.length);
    assert.ok(rep.last.timeline[0].text.indexOf('Source linked: Registry filing') >= 0 && rep.last.timeline[0].cite === 6, 'timeline sorted chronologically starts with earliest source: ' + JSON.stringify(rep.last.timeline[0]));
    assert.ok(rep.last.timeline[rep.last.timeline.length - 1].text.indexOf('Evidence captured: Harbor docket') >= 0 && rep.last.timeline[rep.last.timeline.length - 1].cite === 8, 'timeline ends with evidence capture: ' + JSON.stringify(rep.last.timeline[rep.last.timeline.length - 1]));
    for (let i = 1; i < rep.last.timeline.length; i++) assert.ok(Date.parse(rep.last.timeline[i - 1].when) <= Date.parse(rep.last.timeline[i].when), 'timeline sorted ascending at ' + i);
    assert.ok(rep.last.timeline.some((t) => /^Finding: Mira Voss role \(verified · high confidence\)$/.test(t.text) && t.cite === 1) && rep.last.timeline.some((t) => /^Note: Mira Voss mentioned/.test(t.text) && t.cite === 5) && rep.last.timeline.some((t) => /^Custody #1 · case\.create/.test(t.text) && t.cite === null), 'timeline entries cite findings/notes and include custody');
    const flagsText = rep.last.redFlags.map((f) => (f.cite ? '[' + f.cite + '] ' : '') + f.text).join('\n');
    for (const needle of ['[2] Unverified medium-confidence finding: Harbor docket lead', '[3] Rejected finding still present in the case: Duplicate claim', '[2] Finding lacks a source URL and evidence: Harbor docket lead', '2 of 4 findings are not verified (50%).']) assert.ok(flagsText.indexOf(needle) >= 0, 'red flag present: ' + needle + ' in ' + flagsText);
    assert.ok(rep.last.redFlags.some((f) => f.severity === 'warn') && !rep.last.redFlags.some((f) => /Mira Voss role/.test(f.text)), 'verified sourced findings are not flagged');
    assert.strictEqual(rep.repCalls1.length, 1); assert.strictEqual(rep.repCalls1[0].url, 'http://127.0.0.1:11434/api/chat'); assert.strictEqual(rep.repCalls1[0].method, 'POST');
    assert.strictEqual(rep.repCalls1[0].body.model, 'report-model'); assert.strictEqual(rep.repCalls1[0].body.stream, false);
    assert.ok(/cite sources inline/i.test(rep.repCalls1[0].body.messages[0].content) && /Numbered sources:/.test(rep.repCalls1[0].body.messages[1].content) && /\[1\] finding: Mira Voss role/.test(rep.repCalls1[0].body.messages[1].content) && /\[8\] evidence: Harbor docket/.test(rep.repCalls1[0].body.messages[1].content), 'local prompt contains numbered citations: ' + rep.repCalls1[0].body.messages[1].content.slice(0, 400));
    assert.ok(/Draft ready · 8 sources cited · executive summary written by local Ollama \(report-model\)/.test(rep.status1), 'ollama draft status: ' + rep.status1);
    assert.ok(rep.citeButtons >= 10 && rep.summaryCites.join(',') === '1,4' && rep.sourceRows === 8, 'rendered citations and source rows: ' + rep.citeButtons + ' / ' + rep.summaryCites.join(',') + ' / ' + rep.sourceRows);
    assert.ok(/Timeline \(10\)/.test(rep.out1) && /Red flags \(4\)/.test(rep.out1) && /Sources \(8\)/.test(rep.out1) && /Local Ollama · report-model/.test(rep.out1) && /Mira Voss role/.test(rep.out1) && /Harbor docket/.test(rep.out1) && rep.badge === '8', 'rendered report sections and badge');
    assert.ok(rep.copied.length === 1 && /^# Report draft — Northwind Case/.test(rep.copied[0]) && /## Executive summary/.test(rep.copied[0]) && /## Timeline/.test(rep.copied[0]) && /## Red flags/.test(rep.copied[0]) && /## Sources/.test(rep.copied[0]) && /Mira Voss is a director at Northwind Maritime \[1\]/.test(rep.copied[0]) && /1\. \[finding\] Mira Voss role/.test(rep.copied[0]) && /8\. \[evidence\] Harbor docket/.test(rep.copied[0]), 'copied markdown contains all sections and citations');
    assert.ok(/Report Markdown copied to clipboard/.test(rep.copyStatus), 'copy status: ' + rep.copyStatus);
    assert.ok(rep.dl && rep.dl.filename === 'hugin-report-case_report.md' && rep.dl.markdown === rep.copied[0] && /Report downloaded: hugin-report-case_report\.md/.test(rep.dlStatus), 'markdown download payload/status: ' + rep.dlStatus);
    assert.ok(rep.notesAfter === rep.notesBefore + 1 && rep.lastNote && /^# Report draft — Northwind Case/.test(rep.lastNote.text) && /## Red flags/.test(rep.lastNote.text) && /Saved draft report as a case note in "Northwind Case"/.test(rep.noteStatus), 'draft saved as case note: ' + rep.noteStatus);
    assert.ok(rep.evNav.caseTab === true && rep.evNav.active === 'case_report' && rep.evNav.evOpen === true && rep.evNav.evPanel === true && rep.evNav.opened && rep.evNav.opened.kind === 'evidence' && rep.evNav.opened.n === 8, 'opening evidence citation switches to case tab, activates case and opens evidence card: ' + JSON.stringify(rep.evNav));
    assert.ok(rep.citeNav.caseTab === true && rep.citeNav.active === 'case_report' && rep.citeNav.opened && rep.citeNav.opened.kind === 'finding' && rep.citeNav.opened.n === 1 && rep.citeNav.opened.title === 'Mira Voss role', 'inline citation opens the cited case: ' + JSON.stringify(rep.citeNav));
    assert.strictEqual(rep.last2.summaryEngine, 'local'); assert.strictEqual(rep.last2.summaryModel, '');
    assert.ok(rep.last2.model === 'fallback-model' && /HTTP 503/.test(rep.last2.ollamaError || ''), 'offline attempt recorded: ' + rep.last2.ollamaError);
    assert.ok(/^Case "Northwind Case" \(open, high priority\) documents 4 findings \(2 verified, 1 unverified, 1 rejected\), 2 notes, 2 sources and 1 evidence item\./.test(rep.last2.summary) && /Mira Voss role \[1\]/.test(rep.last2.summary) && /Court docket \[4\]/.test(rep.last2.summary) && /4 red flags identified/.test(rep.last2.summary), 'deterministic fallback summary: ' + rep.last2.summary);
    assert.ok(/deterministic local summary \(local Ollama unavailable: HTTP 503\)/.test(rep.status2), 'fallback status: ' + rep.status2);
    assert.ok(/Deterministic local summary/.test(rep.out2) && rep.last2.citeCount === 9 && rep.last2.timelineCount === 11, 'fallback render shows citations and sections after saved note: ' + JSON.stringify({ cites: rep.last2.citeCount, tl: rep.last2.timelineCount }));
    assert.ok(rep.repCalls2.length === 2 && rep.repCalls2.every((c) => /^http:\/\/127\.0\.0\.1:11434\//.test(c.url)), 'report drafting only contacts localhost even with remote agent config: ' + JSON.stringify(rep.repCalls2.map((c) => c.url)));
    console.log('ok    v9723: AI report draft builds cited executive summary, timeline, red flags, sources, markdown export/note and local fallback');

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9723: RDAP/DNS diff, scanner-to-case and AI report draft');
  } finally { await browser.close(); }
})().catch((e) => { console.error('fail  v9723: ' + (e && e.stack || e)); process.exit(1); });
