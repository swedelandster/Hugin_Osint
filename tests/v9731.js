/* v9.730: Knots batch - universal identifiers, document/travel/finance parser, graph edges, case import and case route corridor. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');
const txt = fs.readFileSync(path.join(ROOT, 'Hugin_features_EN.txt'), 'utf8');

assert.ok(html.indexOf('id="od-docparse-card"') >= 0 && html.indexOf('id="od-dp-run"') >= 0 && html.indexOf('id="od-dp-save-case"') >= 0 && html.indexOf('id="od-dp-save-graph"') >= 0, 'document parser card in build');
assert.ok(html.indexOf('id="od-route-card"') >= 0 && html.indexOf('id="od-rt-add"') >= 0 && html.indexOf('id="od-rt-show"') >= 0, 'case route builder card in build');
assert.ok(html.indexOf('odDocParserParse') >= 0 && html.indexOf('huginERAddEdges') >= 0 && html.indexOf('odKnotsRouteAdd') >= 0, 'knots helpers in build');
assert.ok(html.indexOf('value="passport"') >= 0 && html.indexOf('value="wallet"') >= 0 && html.indexOf('value="iban"') >= 0 && html.indexOf('value="agency"') >= 0, 'expanded graph types in build');
assert.ok(/Knots batch .*\(v[\d.]+\)/.test(txt), 'feature list documents the knots batch');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9731: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => { try { localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: new Date().toISOString() })); } catch (e) {} });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('file://' + FILE);
    await page.waitForTimeout(1500);

    const res = await page.evaluate(async () => {
      const out = {};
      // MRZ TD3 check digits and fields
      const mrz = window.odDocParserParse('P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<\nL898902C36UTO7408122F1204159ZE184226B<<<<<10');
      out.mrz = { valid: mrz.mrz && mrz.mrz.valid, doc: mrz.mrz && mrz.mrz.fields.documentNumber, surname: mrz.mrz && mrz.mrz.fields.surname, checks: mrz.mrz && mrz.mrz.checks };
      // bad MRZ check must be flagged
      const bad = window.odDocParserParse('P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<\nL898902C39UTO7408122F1204159ZE184226B<<<<<10');
      out.badMrz = { valid: bad.mrz && bad.mrz.valid, warnings: bad.warnings.length };
      // PNR / route legs
      const tr = window.odDocParserParse('PNR: XK7P2Q\nTicket: 176-2345678901\nPassenger: M. VOSS\nFlight FZ 1234 · 12 MAR 2026 · LWO → DXB · Seat 14A\nFlight FZ 5678 · 12 MAR 2026 · DXB → RGN\nPhone: +380 44 000 0417\nEmail: recruiter@model-agency.example');
      out.travel = { kinds: tr.kinds, legs: tr.legs.map(l => l.from + '>' + l.to), pnr: tr.travel && tr.travel.pnr, tickets: tr.travel && tr.travel.tickets, types: tr.entities.map(e => e.type) };
      // Contract + IBAN
      const ct = window.odDocParserParse('MODEL AGENCY AGREEMENT\nAgency: Meridian Model Agency FZ-LLC\nContract No: MMA-2026-0417\nIBAN: AE07 0331 2345 6789 0123 456\nFee: EUR 4,500');
      out.contract = { kinds: ct.kinds, agency: ct.contract && ct.contract.agencies, no: ct.contract && ct.contract.fields.contractNumber, amounts: ct.contract && ct.contract.fields.amounts, ibanValid: window.odDocParserIban('AE070331234567890123456') };
      // SWIFT MT103
      const sw = window.odDocParserParse('MT103\n:20:REF20260417\n:32A:260417EUR4500,00\n:50K:/UA213223130000026007233566001\nM VOSS\n:59:/AE070331234567890123456\nMERIDIAN MODEL AGENCY FZ LLC\n:70:CONTRACT MMA-2026-0417\n:71A:SHA');
      out.swift = { kinds: sw.kinds, payer: sw.swift && sw.swift.payer, beneficiary: sw.swift && sw.swift.beneficiary, accounts: sw.swift && sw.swift.accounts, rels: sw.relations };

      // UI example -> case + graph
      document.getElementById('od-dp-example').click();
      const parsed = window.odDocParserState();
      out.ui = { count: document.getElementById('od-dp-count').textContent, kinds: parsed.kinds, legCount: parsed.legs.length, htmlLen: document.getElementById('od-dp-out').innerHTML.length };
      const g = window.odDocParserSendGraph();
      out.graph = { nodes: g.nodes.added, edges: g.edges.added };
      const graph = JSON.parse(localStorage.getItem('hugin_entity_graph_v1') || '{}');
      out.graphTypes = Array.from(new Set((graph.nodes || []).map(n => n.type))).sort();
      const c = await window.odDocParserSendCase();
      out.case = { added: c.added, skipped: c.skipped, id: c.caseId };
      const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      const cs = (doc.cases || []).find(x => x.id === c.caseId);
      out.caseState = { findingTypes: Array.from(new Set((cs.findings || []).map(f => f.type))).sort(), evidence: (cs.findings || []).filter(f => f.evidence && f.evidence.length).length, route: (cs.route || []).map(l => l.from + '>' + l.to), notes: (cs.notes || []).length };

      // Route builder
      document.getElementById('od-rt-from').value = 'Kyiv';
      document.getElementById('od-rt-to').value = 'Dubai';
      document.getElementById('od-rt-mode').value = 'land';
      document.getElementById('od-rt-date').value = '2026-04-10';
      const leg = await window.odKnotsRouteAdd();
      out.leg = leg && { from: leg.from, to: leg.to, mode: leg.mode, at: leg.at };
      out.routeCount = window.odKnotsRouteList().length;
      const map = await window.odKnotsRouteShow();
      out.map = map && { points: map.points.length, relations: map.relations.length };

      // Entity 360 universal pivots
      const eP = window.odEntity360Gather('+380 44 000 0417', 'auto');
      const eI = window.odEntity360Gather('AE07 0331 2345 6789 0123 456', 'auto');
      const eD = window.odEntity360Gather('L898902C3', 'auto');
      const eW = window.odEntity360Gather('0x1234567890abcdef1234567890abcdef12345678', 'auto');
      out.e360 = { phone: eP.type, iban: eI.type, passport: eD.type, wallet: eW.type, phoneHits: eP.counts && eP.counts.total, ibanHits: eI.counts && eI.counts.total };
      return out;
    });

    assert.deepStrictEqual(errors, [], 'no page errors: ' + errors.join('; '));
    assert.ok(res.mrz.valid && res.mrz.doc === 'L898902C3' && res.mrz.surname === 'ERIKSSON' && res.mrz.checks.composite, 'MRZ TD3 parsed with valid check digits');
    assert.ok(res.badMrz.valid === false && res.badMrz.warnings >= 1, 'invalid MRZ check digit flagged');
    assert.ok(res.travel.kinds.indexOf('PNR / travel') >= 0 && res.travel.legs.length === 2 && res.travel.legs[0] === 'Lviv, Ukraine>Dubai, UAE' && res.travel.legs[1] === 'Dubai, UAE>Yangon, Myanmar' && res.travel.pnr === 'XK7P2Q', 'PNR route legs extracted');
    assert.ok(res.travel.types.indexOf('person') >= 0 && res.travel.types.indexOf('email') >= 0 && res.travel.types.indexOf('phone') >= 0 && res.travel.types.indexOf('travel') >= 0, 'typed entities extracted from PNR text');
    assert.ok(res.contract.agency.some(a => /Meridian/i.test(a)) && res.contract.no === 'MMA-2026-0417' && res.contract.ibanValid && res.contract.amounts.length >= 1, 'contract agency, number, IBAN and fee parsed');
    assert.ok(res.swift.kinds.indexOf('SWIFT MT103') >= 0 && res.swift.payer === 'M VOSS' && /MERIDIAN/i.test(res.swift.beneficiary || '') && res.swift.accounts.length === 2 && res.swift.rels.length >= 2, 'SWIFT MT103 parties, accounts and relations parsed');
    assert.ok(res.ui.legCount === 2 && res.ui.count === String(res.ui.count) && res.ui.htmlLen > 1000, 'parser UI example renders output');
    assert.ok(res.graph.nodes >= 10 && res.graph.edges >= 4 && res.graphTypes.indexOf('passport') >= 0 && res.graphTypes.indexOf('agency') >= 0 && res.graphTypes.indexOf('travel') >= 0, 'graph nodes/edges use new types: ' + JSON.stringify(res.graphTypes));
    assert.ok(res.case.added >= 10 && res.caseState.evidence === res.case.added && res.caseState.findingTypes.indexOf('passport') >= 0 && res.caseState.findingTypes.indexOf('agency') >= 0 && res.caseState.route.length === 2 && res.caseState.notes >= 1, 'case import stores typed findings, evidence and route: ' + JSON.stringify(res.caseState));
    assert.ok(res.leg && res.leg.from === 'Kyiv, Ukraine' && res.leg.to === 'Dubai, UAE' && res.routeCount === 3, 'route builder adds leg');
    assert.ok(res.map && res.map.points === 6 && res.map.relations === 3, 'case map includes route legs and lines: ' + JSON.stringify(res.map));
    assert.ok(res.e360.phone === 'phone' && res.e360.iban === 'iban' && res.e360.passport === 'passport' && res.e360.wallet === 'wallet' && res.e360.phoneHits >= 1 && res.e360.ibanHits >= 1, 'Entity 360 universal selector pivots: ' + JSON.stringify(res.e360));
    console.log('ok    v9731: universal identifiers, document/travel/finance parser, case import and route corridor');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
