/* v9.720: custom playbooks (steps, ordering, export/import) + local RAG with clickable citations. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');

assert.ok(html.indexOf('od-cpb-manager') >= 0 && html.indexOf('Custom playbooks') >= 0, 'custom playbook manager in build');
assert.ok(html.indexOf('id="od-rag-card"') >= 0 && html.indexOf('odRagAsk') >= 0 && html.indexOf('Local RAG') >= 0, 'local RAG card and helpers in build');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9721: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      try {
        if (window !== window.top) return;
        const now = new Date().toISOString();
        const cases = [{
          id: 'case_rag', title: 'RAG Investigation', status: 'open', priority: 'high', owner: 'Analyst', summary: 'Investigation into Mira Voss and Northwind Maritime.', tags: ['rag', 'harbor'],
          createdAt: now, updatedAt: now,
          notes: [{ text: 'Mira Voss attended the harbor meeting and mentioned analyst@example.com.', createdAt: now }],
          links: [{ title: 'Registry filing', url: 'https://registry.example/filing', createdAt: now }],
          findings: [
            { id: 'f1', title: 'Mira Voss role', value: 'Director', description: 'Mira Voss signed the filing at Northwind Maritime.', source: 'https://registry.example/filing', confidence: 'high', status: 'verified', tags: ['registry'], createdAt: now },
            { id: 'f2', title: 'Registry note', value: 'northwind.example', description: 'Company registry shows Northwind Maritime in the harbor.', source: 'https://registry.example/', confidence: 'medium', status: 'unverified', tags: ['company'], createdAt: now }
          ],
          custody: [], snapshots: [], comments: [], tasks: []
        }];
        localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: now }));
        localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: cases }));
        localStorage.setItem('od-case-active', 'case_rag');
        localStorage.setItem('hugin_invest_link_v1', JSON.stringify({ caseId: 'case_rag' }));
        localStorage.setItem('hugin_entity_graph_v1', JSON.stringify({ version: 1, nodes: [], edges: [] }));
        localStorage.setItem('hugin_evidence_library_v1', JSON.stringify({ items: [{ id: 'ev1', title: 'Harbor docket', tool: 'CourtTool', url: 'https://court.example/1', capturedAt: now, sha256: 'abc123def456', size: 10, text: 'Court docket confirms Mira Voss hearing on 2027-01-10 at the harbor.', kind: 'tool-output', caseId: 'case_rag' }] }));
        ['hugin_custom_playbooks_v1', 'hugin_playbooks_v1', 'hugin_local_rag_index_v1', 'hugin_dork_recipes_v1'].forEach((k) => localStorage.removeItem(k));
        // remote agent config must not redirect the local RAG module
        localStorage.setItem('od_agent_cfg_v1', JSON.stringify({ provider: 'openai', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini' }));
      } catch (e) {}
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odRagBuild === 'function' && typeof window.odRagAsk === 'function' && typeof window.huginPlaybookSyncTypes === 'function' && !!document.getElementById('od-cpb-manager'), null, { timeout: 20000 });
    await page.evaluate(() => { const b = document.getElementById('od-bootscreen'); if (b) b.remove(); window.odAsk = async () => true; window.odEncAsk = async () => null; });
    await page.waitForTimeout(600);

    /* ================= Custom playbooks ================= */
    const initial = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-case-tab]').click(); await wait(450);
      const card = $('od-pb-card'); if (card) card.open = true;
      const mgr = $('od-cpb-manager'); if (mgr) mgr.open = true; await wait(100);
      const opts = Array.from($('od-pb-type').options).map((o) => ({ v: o.value, t: o.textContent }));
      return { types: opts, typeCount: opts.length, badge: $('od-pb-count').textContent, cpbCount: $('od-cpb-count').textContent, listText: $('od-cpb-list').textContent, steps: document.querySelectorAll('#od-cpb-steps .od-cpb-step').length };
    });
    assert.strictEqual(initial.typeCount, 8, 'eight built-in playbook types before custom playbooks');
    assert.ok(initial.types.some((o) => o.v === 'court' && o.t === 'Court / offender records'), 'built-in playbook labels preserved');
    assert.strictEqual(initial.badge, '8'); assert.strictEqual(initial.cpbCount, '0'); assert.strictEqual(initial.steps, 1);
    assert.ok(/No custom playbooks yet/.test(initial.listText), 'custom playbook empty state');

    const created = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const setStep = (idx, f, val) => { const el = document.querySelector('#od-cpb-steps .od-cpb-step[data-cpb-step="' + idx + '"] [data-cpb-f="' + f + '"]'); if (el) el.value = val; };
      $('od-cpb-name').value = 'Domain Deep Check';
      setStep(0, 't', 'Open homepage'); setStep(0, 'u', 'https://{v}/');
      $('od-cpb-addstep').click(); await wait(50);
      setStep(1, 't', 'Cert transparency'); setStep(1, 'engine', 'crtsh');
      $('od-cpb-addstep').click(); await wait(50);
      setStep(2, 't', 'Exposure dork'); setStep(2, 'engine', 'google'); setStep(2, 'dork', 'site:{v} filetype:pdf');
      // move third step up to test ordering
      document.querySelector('#od-cpb-steps [data-cpb-move="up"][data-cpb-idx="2"]').click(); await wait(60);
      const orderBeforeSave = Array.from(document.querySelectorAll('#od-cpb-steps .od-cpb-step')).map((r) => r.querySelector('[data-cpb-f="t"]').value);
      $('od-cpb-save').click(); await wait(180);
      const list = JSON.parse(localStorage.getItem('hugin_custom_playbooks_v1') || '[]');
      const opts = Array.from($('od-pb-type').options).map((o) => ({ v: o.value, t: o.textContent }));
      return { orderBeforeSave: orderBeforeSave, list: list, opts: opts, badge: $('od-pb-count').textContent, cpbCount: $('od-cpb-count').textContent, listText: $('od-cpb-list').textContent, status: $('od-cpb-status').textContent, saveLabel: $('od-cpb-save').textContent, nameVal: $('od-cpb-name').value };
    });
    assert.deepStrictEqual(created.orderBeforeSave, ['Open homepage', 'Exposure dork', 'Cert transparency'], 'step reorder controls change order');
    assert.strictEqual(created.list.length, 1, 'custom playbook saved');
    const cp = created.list[0];
    assert.ok(/^cp_/.test(cp.id) && cp.label === 'Domain Deep Check' && cp.steps.length === 3 && cp.createdAt && cp.updatedAt, 'custom playbook metadata stored: ' + JSON.stringify(cp));
    assert.deepStrictEqual(cp.steps.map((s) => ({ t: s.t, u: s.u, engine: s.engine, dork: s.dork })), [
      { t: 'Open homepage', u: 'https://{v}/', engine: '', dork: '' },
      { t: 'Exposure dork', u: '', engine: 'google', dork: 'site:{v} filetype:pdf' },
      { t: 'Cert transparency', u: '', engine: 'crtsh', dork: '' }
    ], 'custom steps preserve title/url/engine/dork in chosen order');
    assert.strictEqual(created.opts.length, 9, 'custom playbook added to the target-type dropdown');
    assert.ok(created.opts.some((o) => o.v === 'custom_' + cp.id && o.t === 'Domain Deep Check'), 'custom playbook option value/label');
    assert.ok(created.badge === '9' && created.cpbCount === '1', 'playbook badge and custom count updated');
    assert.ok(/Domain Deep Check/.test(created.listText) && /3 steps/.test(created.listText) && /Open homepage/.test(created.listText), 'custom list shows playbook and steps');
    assert.ok(/Saved custom playbook: Domain Deep Check \(3 steps\)/.test(created.status) && created.saveLabel === 'Save playbook' && created.nameVal === '', 'save status and form reset');
    console.log('ok    v9721: custom playbook builder creates named playbooks with ordered URL, engine and dork steps');

    const run = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const sel = $('od-pb-type'), id = 'custom_' + JSON.parse(localStorage.getItem('hugin_custom_playbooks_v1'))[0].id;
      sel.value = id; sel.dispatchEvent(new Event('change', { bubbles: true }));
      $('od-pb-target').value = 'custom.example'; $('od-pb-run').click(); await wait(700);
      const runs = JSON.parse(localStorage.getItem('hugin_playbooks_v1') || '{}').runs || [];
      const r = runs[0] || {};
      const steps = Array.from(document.querySelectorAll('#od-pb-run-box .od-pb-step')).map((li) => li.textContent);
      return { id: id, run: { type: r.type, label: r.label, target: r.target, steps: r.steps }, stepsDom: steps, progress: (document.querySelector('.od-pb-progress > span') || {}).textContent || '', runText: $('od-pb-run-box').textContent.slice(0, 300) };
    });
    assert.strictEqual(run.run.type, run.id, 'custom playbook run stores custom_<id> type');
    assert.strictEqual(run.run.label, 'Domain Deep Check'); assert.strictEqual(run.run.target, 'custom.example');
    assert.strictEqual(run.run.steps.length, 3);
    assert.deepStrictEqual(run.run.steps.map((s) => s.title), ['Open homepage', 'Exposure dork', 'Cert transparency'], 'run steps preserve custom order');
    assert.strictEqual(run.run.steps[0].url, 'https://custom.example/', 'URL template replaces {v}');
    assert.ok(/google\.com\/search\?q=site%3Acustom\.example%20filetype%3Apdf/.test(run.run.steps[1].url), 'engine dork step builds encoded search URL: ' + run.run.steps[1].url);
    assert.ok(/crt\.sh\/\?q=custom\.example/.test(run.run.steps[2].url), 'engine-only step builds engine lookup URL: ' + run.run.steps[2].url);
    assert.strictEqual(run.stepsDom.length, 3, 'three custom steps rendered in playbook card');
    assert.ok(/^0\/3/.test(run.progress), 'custom playbook progress starts at 0/3');
    console.log('ok    v9721: running a custom playbook produces URL, dork and engine steps in the stored order');

    const edit = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const list = () => JSON.parse(localStorage.getItem('hugin_custom_playbooks_v1') || '[]');
      const cp0 = list()[0];
      const row = Array.from(document.querySelectorAll('#od-cpb-list .od-cpb-item')).find((x) => x.textContent.indexOf('Domain Deep Check') >= 0);
      row.querySelector('[data-cpb-act="edit"]').click(); await wait(100);
      const loaded = { name: $('od-cpb-name').value, saveLabel: $('od-cpb-save').textContent, cancelHidden: $('od-cpb-cancel').hidden, titles: Array.from(document.querySelectorAll('#od-cpb-steps .od-cpb-step [data-cpb-f="t"]')).map((i) => i.value), status: $('od-cpb-status').textContent };
      $('od-cpb-name').value = 'Domain Deep Check v2';
      const t0 = document.querySelector('#od-cpb-steps .od-cpb-step[data-cpb-step="0"] [data-cpb-f="t"]'); t0.value = 'Open root page';
      $('od-cpb-save').click(); await wait(150);
      const cp1 = list()[0];
      const opts = Array.from($('od-pb-type').options).filter((o) => o.value === 'custom_' + cp0.id).map((o) => o.textContent);
      const selBtn = Array.from(document.querySelectorAll('#od-cpb-list .od-cpb-item')).find((x) => x.textContent.indexOf('Domain Deep Check v2') >= 0).querySelector('[data-cpb-act="select"]');
      selBtn.click(); await wait(80);
      return { loaded: loaded, before: cp0, after: cp1, opts: opts, selected: $('od-pb-type').value, selectedId: cp0.id, cancelHiddenAfter: $('od-cpb-cancel').hidden, saveLabel: $('od-cpb-save').textContent, status: $('od-cpb-status').textContent };
    });
    assert.deepStrictEqual(edit.loaded, { name: 'Domain Deep Check', saveLabel: 'Update playbook', cancelHidden: false, titles: ['Open homepage', 'Exposure dork', 'Cert transparency'], status: 'Editing "Domain Deep Check" — change steps or order, then press Update playbook.' }, 'Edit loads custom playbook name, steps and edit mode');
    assert.ok(edit.after.id === edit.before.id && edit.after.label === 'Domain Deep Check v2' && edit.after.steps[0].t === 'Open root page' && edit.after.steps.length === 3 && edit.after.createdAt === edit.before.createdAt, 'Update keeps id/createdAt and saves changed label/step');
    assert.deepStrictEqual(edit.opts, ['Domain Deep Check v2'], 'dropdown label updated after edit');
    assert.ok(edit.selected === 'custom_' + edit.selectedId, 'Select button chooses the custom playbook in the dropdown');
    assert.ok(edit.cancelHiddenAfter === true && edit.saveLabel === 'Save playbook', 'form leaves edit mode after update');

    const io = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const pack = window.odCustomPlaybooksExport();
      const added = window.odCustomPlaybooksImportData({
        type: 'hugin-custom-playbooks', version: 1, playbooks: pack.playbooks.concat([
          { label: 'Imported Check', steps: [{ title: 'Open imported URL', url: 'https://{v}/imported' }, { title: 'Imported dork', engine: 'bing', dork: 'site:{v} "secret"' }] },
          { label: 'Domain Deep Check v2', steps: [{ title: 'Duplicate name', url: 'https://{v}/' }] },
          { label: 'Empty Playbook', steps: [] }
        ])
      });
      await wait(100);
      const stored = JSON.parse(localStorage.getItem('hugin_custom_playbooks_v1') || '[]');
      const opts = Array.from($('od-pb-type').options).map((o) => o.textContent);
      const imp = stored.find((p) => p.label === 'Imported Check') || null;
      // delete imported via UI
      const row = Array.from(document.querySelectorAll('#od-cpb-list .od-cpb-item')).find((x) => x.textContent.indexOf('Imported Check') >= 0);
      row.querySelector('[data-cpb-act="del"]').click(); await wait(150);
      const afterDel = JSON.parse(localStorage.getItem('hugin_custom_playbooks_v1') || '[]');
      return { pack: { type: pack.type, version: pack.version, labels: pack.playbooks.map((p) => p.label) }, added: added, stored: stored.map((p) => p.label), imp: imp, optsCount: opts.length, opts: opts, afterDel: afterDel.map((p) => p.label), badge: $('od-pb-count').textContent, status: $('od-cpb-status').textContent };
    });
    assert.deepStrictEqual(io.pack, { type: 'hugin-custom-playbooks', version: 1, labels: ['Domain Deep Check v2'] }, 'export includes custom playbooks');
    assert.strictEqual(io.added, 1, 'import adds one valid unique playbook and skips duplicate/empty');
    assert.deepStrictEqual(io.stored.sort(), ['Domain Deep Check v2', 'Imported Check'], 'stored playbooks after import');
    assert.ok(io.imp && io.imp.steps.length === 2 && io.imp.steps[0].t === 'Open imported URL' && io.imp.steps[0].u === 'https://{v}/imported' && io.imp.steps[1].engine === 'bing' && io.imp.steps[1].dork === 'site:{v} "secret"', 'imported steps normalized: ' + JSON.stringify(io.imp));
    assert.ok(io.optsCount === 10 && io.opts.indexOf('Imported Check') >= 0, 'imported playbook added to dropdown');
    assert.deepStrictEqual(io.afterDel, ['Domain Deep Check v2'], 'Delete removes the selected custom playbook');
    assert.ok(io.badge === '9', 'playbook badge returns to 9 after deleting imported custom playbook');
    console.log('ok    v9721: custom playbook edit/select, export/import with validation and delete work');

    /* ================= Local RAG ================= */
    const rag = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-ai"]').click(); await wait(250);
      window.__ragCalls = []; window.__ragChat = null;
      function vecFor(t) { t = String(t).toLowerCase(); return [/mira|voss/.test(t) ? 1 : 0, /northwind|maritime|harbor/.test(t) ? 1 : 0, /registry|filing|company/.test(t) ? 1 : 0, /court|docket|hearing/.test(t) ? 1 : 0]; }
      window.fetch = async function (u, opts) {
        const url = String(u); window.__ragCalls.push(url);
        const body = opts && opts.body ? JSON.parse(opts.body) : {};
        if (url.indexOf('/api/embed') >= 0) {
          const inputs = Array.isArray(body.input) ? body.input : [body.input];
          return { ok: true, status: 200, json: async () => ({ embeddings: inputs.map(vecFor) }) };
        }
        if (url.indexOf('/api/chat') >= 0) {
          window.__ragChat = { url: url, body: body };
          return { ok: true, status: 200, json: async () => ({ message: { content: 'Mira Voss is linked to Northwind Maritime and the harbor hearing [1][3].' } }) };
        }
        return { ok: true, status: 200, json: async () => ({}) };
      };
      $('od-rag-model').value = 'rag-model';
      const card = $('od-rag-card'); if (card) card.scrollIntoView();
      $('od-rag-build').click(); await wait(350);
      const st1 = window.odRagState();
      const idx = st1.index || {};
      const buildStatus = $('od-rag-index-status').textContent;
      $('od-rag-question').value = 'Who is Mira Voss and what does the court docket say?';
      $('od-rag-ask').click(); await wait(350);
      const st2 = window.odRagState();
      const last = st2.last || {};
      const resultText = $('od-rag-result').textContent;
      const cites = document.querySelectorAll('#od-rag-result .od-rag-cite').length;
      const srcRows = document.querySelectorAll('#od-rag-result .od-rag-src').length;
      const ans = document.querySelector('#od-rag-result .od-rag-answer').innerHTML;
      const status = $('od-rag-status').textContent;
      // evidence source click
      const evIdx = (last.docs || []).findIndex((d) => d.kind === 'evidence');
      let evNav = null, citeNav = null;
      if (evIdx >= 0) {
        const srcBtn = document.querySelector('#od-rag-result .od-rag-src[data-od-rag-src="' + evIdx + '"] [data-od-rag-doc]');
        if (srcBtn) srcBtn.click(); await wait(420);
        evNav = { caseTab: $('case-tab').classList.contains('active'), active: localStorage.getItem('od-case-active'), evOpen: $('od-ev-card').open, evPanel: !$('od-ev-card').closest('.od-hub-panel').hidden };
      }
      // go back to AI tab and click inline citation too
      document.querySelector('li[data-key="tab-ai"]').click(); await wait(200);
      const citeBtn = document.querySelector('#od-rag-result .od-rag-cite'); if (citeBtn) { citeBtn.click(); await wait(350); citeNav = { caseTab: $('case-tab').classList.contains('active'), active: localStorage.getItem('od-case-active') }; }
      document.querySelector('li[data-key="tab-ai"]').click(); await wait(200);
      return {
        buildStatus: buildStatus, idx: { mode: idx.mode, model: idx.model, docs: (idx.docs || []).map((d) => ({ id: d.id, kind: d.kind, title: d.title, vecLen: d.vector ? d.vector.length : 0, text: d.text.slice(0, 60) })), docCount: (idx.docs || []).length },
        last: { question: last.question, answer: last.answer, engine: last.engine, mode: last.mode, model: last.model, docs: (last.docs || []).map((d) => ({ kind: d.kind, title: d.title, caseId: d.caseId, score: d.score, sim: d.sim })) },
        resultText: resultText, cites: cites, srcRows: srcRows, ansHtml: ans.slice(0, 500), status: status, chat: window.__ragChat, calls: window.__ragCalls.slice(), evNav: evNav, citeNav: citeNav
      };
    });
    assert.ok(/Indexed 7 local documents/.test(rag.buildStatus) && /embeddings/.test(rag.buildStatus) && /model rag-model/.test(rag.buildStatus), 'RAG index status reports docs, embeddings and model: ' + rag.buildStatus);
    assert.ok(rag.idx.mode === 'embeddings' && rag.idx.model === 'rag-model' && rag.idx.docCount === 7 && rag.idx.docs.every((d) => d.vecLen === 4), 'embeddings index stores 7 docs with 4-dim vectors: ' + JSON.stringify({ mode: rag.idx.mode, n: rag.idx.docCount, lens: rag.idx.docs.map((d) => d.vecLen) }));
    assert.ok(rag.idx.docs.some((d) => d.kind === 'case' && /RAG Investigation/.test(d.title)) && rag.idx.docs.some((d) => d.kind === 'note') && rag.idx.docs.some((d) => d.kind === 'finding' && /Mira Voss role/.test(d.title)) && rag.idx.docs.some((d) => d.kind === 'evidence' && /Harbor docket/.test(d.title)), 'index includes case summary, note, finding and evidence docs');
    assert.ok(rag.calls.every((u) => /^http:\/\/127\.0\.0\.1:11434\//.test(u)), 'RAG only contacts localhost Ollama even with remote agent config: ' + JSON.stringify(rag.calls));
    assert.ok(rag.calls.some((u) => /\/api\/embed$/.test(u)) && rag.calls.some((u) => /\/api\/chat$/.test(u)), 'RAG uses /api/embed and /api/chat');
    assert.ok(rag.last.engine === 'ollama' && rag.last.mode === 'embeddings' && rag.last.model === 'rag-model' && rag.last.answer.indexOf('[1][3]') >= 0 && rag.last.docs.length >= 3, 'embedding retrieval + local Ollama answer: ' + JSON.stringify(rag.last));
    assert.ok(rag.last.docs.some((d) => /Mira Voss/.test(d.title) || /RAG Investigation/.test(d.title)) && rag.last.docs.some((d) => d.kind === 'evidence' && /Harbor docket/.test(d.title)), 'retrieved docs include Mira Voss and harbor docket evidence');
    assert.strictEqual(rag.srcRows, rag.last.docs.length, 'source cards match retrieved excerpts');
    assert.ok(rag.cites >= 2 && /data-od-rag-doc="0"/.test(rag.ansHtml) && /class="od-rag-cite"/.test(rag.ansHtml), 'inline citations are clickable buttons: ' + rag.ansHtml);
    assert.ok(/Local Ollama/.test(rag.resultText) && /Sources \(/.test(rag.resultText) && /Mira Voss/.test(rag.resultText) && /Answered from .* local excerpt/.test(rag.status), 'RAG result renders badge, answer and sources: ' + rag.status);
    assert.ok(rag.chat && rag.chat.url === 'http://127.0.0.1:11434/api/chat' && rag.chat.body.model === 'rag-model' && rag.chat.body.stream === false, 'local chat request uses selected model and non-streaming mode');
    assert.ok(rag.chat.body.messages[1].content.indexOf('[1]') >= 0 && rag.chat.body.messages[1].content.indexOf('Mira Voss') >= 0 && /cite sources inline/i.test(rag.chat.body.messages[0].content), 'chat prompt contains numbered local excerpts and citation instruction');
    assert.deepStrictEqual(rag.evNav, { caseTab: true, active: 'case_rag', evOpen: true, evPanel: true }, 'clicking an evidence source opens the case evidence card: ' + JSON.stringify(rag.evNav));
    assert.deepStrictEqual(rag.citeNav, { caseTab: true, active: 'case_rag' }, 'clicking an inline citation opens the case');
    console.log('ok    v9721: local RAG builds an embeddings index from cases/evidence and answers locally with clickable citations');

    const fallback = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      // 1) Chat unavailable but embeddings still available -> extractive fallback with citations
      window.__ragCalls = [];
      window.fetch = async function (u, opts) {
        const url = String(u); window.__ragCalls.push(url);
        if (url.indexOf('/api/embed') >= 0) {
          const body = JSON.parse(opts.body), inputs = Array.isArray(body.input) ? body.input : [body.input];
          return { ok: true, status: 200, json: async () => ({ embeddings: inputs.map((t) => [/mira|voss/.test(String(t).toLowerCase()) ? 1 : 0, /northwind|maritime|harbor/.test(String(t).toLowerCase()) ? 1 : 0, /registry|filing|company/.test(String(t).toLowerCase()) ? 1 : 0, /court|docket|hearing/.test(String(t).toLowerCase()) ? 1 : 0]) }) };
        }
        if (url.indexOf('/api/chat') >= 0) return { ok: false, status: 503, json: async () => ({ error: 'offline' }) };
        return { ok: true, status: 200, json: async () => ({}) };
      };
      $('od-rag-question').value = 'What does the harbor docket say about Mira Voss?';
      $('od-rag-ask').click(); await wait(300);
      const last1 = window.odRagState().last || {};
      const res1 = { engine: last1.engine, answer: last1.answer, status: $('od-rag-status').textContent, result: $('od-rag-result').textContent, cites: document.querySelectorAll('#od-rag-result .od-rag-cite').length };
      // 2) Everything offline -> lexical index + extractive answer
      window.__ragCalls = [];
      window.fetch = async function (u) { window.__ragCalls.push(String(u)); throw new Error('offline'); };
      $('od-rag-model').value = 'offline-model';
      $('od-rag-build').click(); await wait(250);
      const st2 = window.odRagState(), idx2 = st2.index || {};
      const build2 = $('od-rag-index-status').textContent;
      $('od-rag-question').value = 'Mira Voss registry filing';
      $('od-rag-ask').click(); await wait(250);
      const last2 = window.odRagState().last || {};
      const res2 = { engine: last2.engine, mode: last2.mode, answer: last2.answer, docs: (last2.docs || []).map((d) => ({ kind: d.kind, title: d.title })), status: $('od-rag-status').textContent, cites: document.querySelectorAll('#od-rag-result .od-rag-cite').length, srcs: document.querySelectorAll('#od-rag-result .od-rag-src').length };
      return { res1: res1, idx2: { mode: idx2.mode, docCount: (idx2.docs || []).length, vectors: (idx2.docs || []).filter((d) => d.vector).length }, build2: build2, res2: res2, calls2: window.__ragCalls.slice() };
    });
    assert.ok(fallback.res1.engine === 'extractive' && /Local extractive answer/.test(fallback.res1.answer) && /\[1\]/.test(fallback.res1.answer) && /Local extractive/.test(fallback.res1.result) && fallback.res1.cites >= 1 && /extractive fallback/.test(fallback.res1.status), 'chat failure falls back to a local extractive answer with citations: ' + JSON.stringify(fallback.res1));
    assert.ok(fallback.idx2.mode === 'lexical' && fallback.idx2.docCount === 7 && fallback.idx2.vectors === 0 && /lexical/.test(fallback.build2), 'embedding failure builds a lexical index: ' + JSON.stringify(fallback.idx2));
    assert.ok(fallback.res2.engine === 'extractive' && fallback.res2.mode === 'lexical' && /Local extractive answer/.test(fallback.res2.answer) && fallback.res2.docs.length >= 2 && fallback.res2.cites >= 1 && fallback.res2.srcs === fallback.res2.docs.length, 'offline lexical extraction still answers with cited local docs: ' + JSON.stringify(fallback.res2));
    assert.ok(fallback.calls2.every((u) => /^http:\/\/127\.0\.0\.1:11434\//.test(u)) && fallback.calls2.some((u) => /\/api\/embed$/.test(u)) && fallback.calls2.some((u) => /\/api\/chat$/.test(u)), 'offline attempts stay on localhost endpoints');
    console.log('ok    v9721: local RAG falls back to extractive citations and a lexical index while staying localhost-only');

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9721: custom playbooks and local RAG with citations');
  } finally { await browser.close(); }
})().catch((e) => { console.error('fail  v9721: ' + (e && e.stack || e)); process.exit(1); });
