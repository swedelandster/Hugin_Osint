/* v9.717: custom dork recipes, batch target × recipe/preset matrix, and entity-driven dork generation. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');

assert.ok(html.indexOf('id="od-rp-open-btn"') >= 0 && html.indexOf('hugin_dork_recipes_v1') >= 0, 'recipe entry point and storage in build');
assert.ok(html.indexOf('odDorkMatrixGenerate') >= 0 && html.indexOf('odEntityDorksGenerate') >= 0, 'matrix and entity dork helpers in build');
assert.ok(html.indexOf('Editable dork template per entity type') >= 0 && html.indexOf('Add built-in preset column') >= 0, 'matrix preset column and template editor in build');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9717: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      try {
        if (window !== window.top) return;
        const now = new Date().toISOString();
        const cases = [{
          id: 'case_dork', title: 'Dork Entity Case', status: 'open', priority: 'normal', owner: 'Analyst',
          summary: 'Contact analyst@example.com about portal.', tags: [], createdAt: now, updatedAt: now,
          notes: [{ text: 'Visit https://portal.example.org/login and check server 203.0.113.42.', createdAt: now }],
          links: [{ title: 'Docs', url: 'https://docs.example.org/file.pdf' }],
          findings: [
            { id: 'f1', type: 'person', title: 'Person of interest', value: 'Mira Voss', confidence: 'medium', status: 'unverified', createdAt: now },
            { id: 'f2', type: 'phone', title: 'Phone', value: '+4512345678', confidence: 'medium', status: 'unverified', createdAt: now },
            { id: 'f3', type: 'domain', title: 'Target domain', value: 'case-target.example', confidence: 'medium', status: 'unverified', createdAt: now }
          ],
          custody: [], snapshots: [], comments: [], tasks: []
        }];
        const graph = {
          version: 1,
          nodes: [
            { id: 'n1', name: 'Mira Voss', type: 'person', notes: '' },
            { id: 'n2', name: 'Northwind Maritime', type: 'org', notes: '' },
            { id: 'n3', name: 'miravoss', type: 'username', notes: '' },
            { id: 'n4', name: 'voss-labs.com', type: 'domain', notes: '' }
          ],
          edges: []
        };
        localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: now }));
        localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: cases }));
        localStorage.setItem('od-case-active', 'case_dork');
        localStorage.setItem('hugin_invest_link_v1', JSON.stringify({ caseId: 'case_dork' }));
        localStorage.setItem('hugin_entity_graph_v1', JSON.stringify(graph));
        localStorage.setItem('hugin_evidence_library_v1', JSON.stringify({ items: [] }));
        ['hugin_dork_recipes_v1', 'hugin_dork_entity_templates_v1', 'hugin_dork_matrix_targets_v1', 'hugin_playbooks_v1', 'od_watchlist_v1', 'hugin_source_packs_v1'].forEach((k) => localStorage.removeItem(k));
      } catch (e) {}
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odOpenDorkRecipes === 'function' && typeof window.odDorkMatrixGenerate === 'function' && typeof window.odEntityDorksGenerate === 'function' && !!document.getElementById('od-rp-panel'), null, { timeout: 20000 });
    await page.evaluate(() => { const b = document.getElementById('od-bootscreen'); if (b) b.remove(); });
    await page.waitForTimeout(700);

    /* ---------- entry point opens the generator recipes panel ---------- */
    const open = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.odEncAsk = async () => null;
      $('od-rp-open-btn').click(); await wait(320);
      const panel = $('od-rp-panel'), hist = $('od-hist-card'), hub = $('od-hub-gen-adv');
      return {
        gen: $('generator-tab').classList.contains('active'), histOpen: hist.open, hubOpen: hub.open,
        hubTab: (hub.querySelector('.od-hub-tab[aria-selected="true"]') || {}).textContent || '',
        panelVisible: !!(panel && panel.getBoundingClientRect().height > 20), recipeTab: document.querySelector('[data-od-rp-tab="recipes"]').classList.contains('is-active')
      };
    });
    assert.ok(open.gen && open.histOpen && open.hubOpen && /Session history/.test(open.hubTab) && open.panelVisible && open.recipeTab, 'Recipes & matrix button opens the generator recipes panel: ' + JSON.stringify(open));
    console.log('ok    v9717: Recipes & matrix toolbar button opens the generator workflow panel');

    /* ---------- save a recipe from current operator fields ---------- */
    const saved = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const set = (id, v) => { const el = $(id); if (el) el.value = v; };
      set('dork-site', 'target.example'); set('dork-exclude-site', 'facebook.com, linkedin.com'); set('dork-exclude-inurl', 'login');
      set('dork-license', 'reuse'); set('dork-filetype', 'pdf'); set('dork-intitle', 'index of'); set('dork-keywords', 'confidential AND leak'); set('dork-after', '2024-01-01');
      updateDork();
      const beforeDork = $('dork-output').textContent;
      $('od-rp-name').value = 'Leak PDFs'; $('od-rp-tags').value = 'leaks, pdf, #research'; $('od-rp-risk').value = 'high'; $('od-rp-engine').value = 'bing'; $('od-rp-note').value = 'Breach document recipe';
      $('od-rp-save-btn').click(); await wait(100);
      const recipes = JSON.parse(localStorage.getItem('hugin_dork_recipes_v1') || '[]');
      const item = document.querySelector('#od-rp-list .od-rp-item');
      return {
        beforeDork: beforeDork, recipes: recipes, listText: $('od-rp-list').textContent, count: $('od-rp-recipe-count').textContent,
        status: $('od-rp-status').textContent, nameVal: $('od-rp-name').value, tagsVal: $('od-rp-tags').value, saveLabel: $('od-rp-save-btn').textContent,
        items: document.querySelectorAll('#od-rp-list .od-rp-item').length, preview: item ? (item.querySelector('.od-rp-dork') || {}).textContent : ''
      };
    });
    assert.ok(/^site:target\.example -site:facebook\.com -site:linkedin\.com -inurl:login license:reuse filetype:pdf intitle:"index of" confidential AND leak after:2024-01-01$/.test(saved.beforeDork), 'generator dork before saving: ' + saved.beforeDork);
    assert.strictEqual(saved.recipes.length, 1, 'one recipe stored');
    const r1 = saved.recipes[0];
    assert.ok(/^rc_/.test(r1.id) && r1.name === 'Leak PDFs' && r1.risk === 'high' && r1.engine === 'bing' && r1.note === 'Breach document recipe' && r1.favorite === false && r1.uses === 0 && r1.createdAt && r1.updatedAt, 'recipe metadata stored: ' + JSON.stringify(r1));
    assert.deepStrictEqual(r1.tags, ['leaks', 'pdf', 'research'], 'tags normalized and # stripped');
    assert.deepStrictEqual({ filetype: r1.fields['dork-filetype'], intitle: r1.fields['dork-intitle'], keywords: r1.fields['dork-keywords'], after: r1.fields['dork-after'], license: r1.fields['dork-license'], exSite: r1.fields['dork-exclude-site'], exInurl: r1.fields['dork-exclude-inurl'], sub: r1.fields['dork-subdomains'] }, { filetype: 'pdf', intitle: 'index of', keywords: 'confidential AND leak', after: '2024-01-01', license: 'reuse', exSite: 'facebook.com, linkedin.com', exInurl: 'login', sub: false }, 'operator fields saved');
    assert.ok(!('dork-site' in r1.fields) && !('dork-batch-sites' in r1.fields) && !('bad' in r1.fields), 'target fields and unknown keys are not stored in recipe fields');
    assert.strictEqual(saved.count, '1'); assert.strictEqual(saved.items, 1); assert.strictEqual(saved.nameVal, ''); assert.strictEqual(saved.tagsVal, ''); assert.strictEqual(saved.saveLabel, 'Save current as recipe');
    for (const needle of ['Leak PDFs', 'high', 'Bing', 'Breach document recipe', '#leaks', '#research', 'unused', 'filetype:pdf', 'confidential AND leak']) assert.ok(saved.listText.indexOf(needle) >= 0 || saved.preview.indexOf(needle) >= 0, 'recipe list shows ' + needle);
    assert.ok(saved.preview.indexOf('site:target.example') < 0 && saved.preview.indexOf('filetype:pdf') >= 0 && saved.preview.indexOf('confidential AND leak') >= 0, 'recipe preview contains operator fields without a target: ' + saved.preview);
    console.log('ok    v9717: save current operator fields as a named recipe with tags, risk, engine and note');

    /* ---------- apply recipe keeps target fields and restores operators ---------- */
    const applied = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      $('dork-site').value = 'other.example'; $('dork-filetype').value = 'doc'; $('dork-keywords').value = 'changed'; $('dork-license').value = ''; $('dork-intitle').value = ''; updateDork();
      const btn = document.querySelector('#od-rp-list [data-rp-act="apply"]'); if (btn) btn.click(); await wait(100);
      const recipes = JSON.parse(localStorage.getItem('hugin_dork_recipes_v1') || '[]');
      return {
        site: $('dork-site').value, filetype: $('dork-filetype').value, keywords: $('dork-keywords').value, intitle: $('dork-intitle').value,
        license: $('dork-license').value, exSite: $('dork-exclude-site').value, exInurl: $('dork-exclude-inurl').value, after: $('dork-after').value,
        output: $('dork-output').textContent, status: $('od-rp-status').textContent, recipe: recipes[0],
        listText: $('od-rp-list').textContent, preset: $('dork-preset-category').value
      };
    });
    assert.deepStrictEqual({ site: applied.site, filetype: applied.filetype, keywords: applied.keywords, intitle: applied.intitle, license: applied.license, exSite: applied.exSite, exInurl: applied.exInurl, after: applied.after }, { site: 'other.example', filetype: 'pdf', keywords: 'confidential AND leak', intitle: 'index of', license: 'reuse', exSite: 'facebook.com, linkedin.com', exInurl: 'login', after: '2024-01-01' }, 'Apply recipe restores operators and keeps the current target');
    assert.ok(/^site:other\.example -site:facebook\.com/.test(applied.output) && /filetype:pdf/.test(applied.output) && /confidential AND leak/.test(applied.output) && !/changed/.test(applied.output), 'generated dork uses current target plus recipe operators: ' + applied.output);
    assert.ok(applied.recipe.uses === 1 && !!applied.recipe.lastUsedAt, 'recipe usage counter and lastUsedAt updated');
    assert.ok(/Applied recipe: Leak PDFs/.test(applied.status) && /1 use/.test(applied.listText) && /last used/.test(applied.listText), 'status and usage label updated: ' + applied.status + ' / ' + applied.listText);
    assert.strictEqual(applied.preset, '', 'preset selector cleared when a recipe is applied');
    console.log('ok    v9717: apply recipe restores operator fields while keeping target fields');

    /* ---------- favorite, search, duplicate, edit, delete ---------- */
    const manage = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const out = {};
      window.odAsk = async () => { window.__asked = (window.__asked || 0) + 1; return true; };
      const itemByText = (txt) => [...document.querySelectorAll('#od-rp-list .od-rp-item')].find((it) => it.textContent.indexOf(txt) >= 0);
      itemByText('Leak PDFs').querySelector('[data-rp-act="fav"]').click(); await wait(60);
      out.fav = JSON.parse(localStorage.getItem('hugin_dork_recipes_v1') || '[]')[0];
      out.favListFirst = (document.querySelector('#od-rp-list .od-rp-item strong') || {}).textContent;
      out.favText = itemByText('Leak PDFs').textContent;
      // second recipe
      $('dork-keywords').value = 'osint'; $('dork-filetype').value = 'pdf'; $('dork-intitle').value = ''; $('dork-after').value = ''; $('dork-license').value = ''; $('dork-exclude-site').value = ''; $('dork-exclude-inurl').value = ''; updateDork();
      $('od-rp-name').value = 'Second OSINT'; $('od-rp-tags').value = 'osint'; $('od-rp-risk').value = 'low'; $('od-rp-engine').value = 'duckduckgo'; $('od-rp-note').value = 'Second'; $('od-rp-save-btn').click(); await wait(80);
      out.afterSecond = JSON.parse(localStorage.getItem('hugin_dork_recipes_v1') || '[]').map((r) => r.name);
      // favorite-only filter
      const favOnly = $('od-rp-fav-only'); favOnly.checked = true; favOnly.dispatchEvent(new Event('change', { bubbles: true })); await wait(50);
      out.favOnly = { rows: document.querySelectorAll('#od-rp-list .od-rp-item').length, text: $('od-rp-list').textContent };
      favOnly.checked = false; favOnly.dispatchEvent(new Event('change', { bubbles: true })); await wait(40);
      // search filter
      const search = $('od-rp-search'); search.value = 'second'; search.dispatchEvent(new Event('input', { bubbles: true })); await wait(50);
      out.search = { rows: document.querySelectorAll('#od-rp-list .od-rp-item').length, text: $('od-rp-list').textContent };
      search.value = ''; search.dispatchEvent(new Event('input', { bubbles: true })); await wait(40);
      // duplicate second
      itemByText('Second OSINT').querySelector('[data-rp-act="dup"]').click(); await wait(80);
      out.afterDup = JSON.parse(localStorage.getItem('hugin_dork_recipes_v1') || '[]').map((r) => r.name);
      // edit original favorite recipe
      itemByText('Leak PDFs').querySelector('[data-rp-act="edit"]').click(); await wait(80);
      out.editLoad = { name: $('od-rp-name').value, keywords: $('dork-keywords').value, saveLabel: $('od-rp-save-btn').textContent, cancelHidden: $('od-rp-cancel-edit').hidden, status: $('od-rp-status').textContent };
      $('dork-keywords').value = 'confidential OR leak'; $('od-rp-name').value = 'Leak PDFs v2'; $('od-rp-note').value = 'Updated note'; $('od-rp-save-btn').click(); await wait(90);
      const recipes = JSON.parse(localStorage.getItem('hugin_dork_recipes_v1') || '[]');
      out.edited = recipes.find((r) => r.name === 'Leak PDFs v2');
      out.editReset = { saveLabel: $('od-rp-save-btn').textContent, cancelHidden: $('od-rp-cancel-edit').hidden, nameVal: $('od-rp-name').value };
      // delete copy
      itemByText('Second OSINT copy').querySelector('[data-rp-act="del"]').click(); await wait(120);
      out.afterDelete = JSON.parse(localStorage.getItem('hugin_dork_recipes_v1') || '[]').map((r) => r.name);
      out.asked = window.__asked || 0; out.status = $('od-rp-status').textContent;
      out.listCount = $('od-rp-recipe-count').textContent;
      return out;
    });
    assert.ok(manage.fav.favorite === true && manage.favListFirst === 'Leak PDFs' && /★ Favorite/.test(manage.favText) && /Unfavorite/.test(manage.favText), 'favorite toggle persists and sorts first');
    assert.deepStrictEqual(manage.afterSecond.sort(), ['Leak PDFs', 'Second OSINT'], 'second recipe saved');
    assert.ok(manage.favOnly.rows === 1 && /Leak PDFs/.test(manage.favOnly.text) && !/Second OSINT/.test(manage.favOnly.text), 'Favorites only filter shows the favorite');
    assert.ok(manage.search.rows === 1 && /Second OSINT/.test(manage.search.text) && !/Leak PDFs/.test(manage.search.text), 'recipe search filters by name/text');
    assert.ok(manage.afterDup.indexOf('Second OSINT copy') >= 0 && manage.afterDup.length === 3, 'Duplicate creates a uniquely named copy: ' + manage.afterDup.join(','));
    assert.deepStrictEqual(manage.editLoad, { name: 'Leak PDFs', keywords: 'confidential AND leak', saveLabel: 'Update recipe', cancelHidden: false, status: 'Editing "Leak PDFs" — change operator fields above, then press Update recipe.' }, 'Edit loads metadata and operator fields');
    assert.ok(manage.edited && manage.edited.name === 'Leak PDFs v2' && manage.edited.note === 'Updated note' && manage.edited.fields['dork-keywords'] === 'confidential OR leak' && manage.edited.favorite === true && manage.edited.uses === 1, 'Update recipe saves fields and metadata while keeping favorite/usage: ' + JSON.stringify(manage.edited));
    assert.deepStrictEqual(manage.editReset, { saveLabel: 'Save current as recipe', cancelHidden: true, nameVal: '' }, 'edit mode resets after updating');
    assert.deepStrictEqual(manage.afterDelete.sort(), ['Leak PDFs v2', 'Second OSINT'], 'Delete removes only the selected recipe');
    assert.ok(manage.asked === 1 && /Deleted recipe: Second OSINT copy/.test(manage.status) && manage.listCount === '2', 'delete confirms and updates count');
    console.log('ok    v9717: recipe favorite, filter, duplicate, edit/update and delete');

    /* ---------- export / import recipes ---------- */
    const io = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.__opened = [];
      window.open = function (u) { window.__opened.push(String(u)); return null; };
      const pack = window.odRecipesExport();
      const added = window.odRecipesImportData({
        type: 'hugin-dork-recipes', version: 1, recipes: [
          { name: 'Imported OSINT', fields: { 'dork-keywords': 'osint', 'dork-filetype': 'pdf', 'dork-subdomains': true, bad: 'drop me' }, tags: 'osint, pdf', risk: 'low', engine: 'duckduckgo', note: 'imported', favorite: true, uses: 99 },
          { name: 'Imported OSINT', fields: { 'dork-keywords': 'duplicate' } },
          { name: '', fields: { 'dork-keywords': 'invalid' } }
        ]
      });
      await wait(60);
      const recipes = JSON.parse(localStorage.getItem('hugin_dork_recipes_v1') || '[]');
      return { pack: { type: pack.type, version: pack.version, count: pack.recipes.length, name: pack.recipes[0].name }, added: added, recipes: recipes, status: $('od-rp-status').textContent, count: $('od-rp-recipe-count').textContent };
    });
    assert.ok(io.pack.type === 'hugin-dork-recipes' && io.pack.version === 1 && io.pack.count === 2, 'export produces a recipe pack');
    assert.deepStrictEqual(io.recipes.map((r) => r.name).sort(), ['Imported OSINT', 'Leak PDFs v2', 'Second OSINT'], 'exported pack contains both recipes plus the import');
    assert.strictEqual(io.added, 1, 'import adds one valid unique recipe and skips duplicates/invalid');
    assert.strictEqual(io.recipes.length, 3, 'three recipes after import');
    const imp = io.recipes.find((r) => r.name === 'Imported OSINT');
    assert.ok(imp && imp.favorite === false && imp.uses === 0 && imp.lastUsedAt === null && imp.risk === 'low' && imp.engine === 'duckduckgo' && imp.note === 'imported', 'imported recipe metadata normalized: ' + JSON.stringify(imp));
    assert.deepStrictEqual(imp.tags, ['osint', 'pdf'], 'imported tags normalized');
    assert.ok(imp.fields['dork-keywords'] === 'osint' && imp.fields['dork-filetype'] === 'pdf' && imp.fields['dork-subdomains'] === true && !('bad' in imp.fields), 'imported fields normalized to operator fields only');
    assert.ok(/Imported 1 recipe · skipped 2/.test(io.status) && io.count === '3', 'import status reports added and skipped: ' + io.status);
    console.log('ok    v9717: recipe export and validated import with duplicate/invalid skipping');

    /* ---------- batch matrix: targets × recipes × built-in preset ---------- */
    const matrix = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const out = {};
      window.__opened = []; window.__copied = [];
      window.open = function (u) { window.__opened.push(String(u)); return null; };
      try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__copied.push(String(t)); } }, configurable: true }); } catch (e) {}
      document.querySelector('[data-od-rp-tab="matrix"]').click(); await wait(80);
      updateDork();
      const before = { site: $('dork-site').value, filetype: $('dork-filetype').value, keywords: $('dork-keywords').value, out: $('dork-output').textContent };
      // load batch list button
      $('dork-batch-sites').value = 'gamma.example\ndelta.example';
      $('od-rp-matrix-loadbatch').click(); await wait(50);
      out.loadedBatch = $('od-rp-matrix-targets').value;
      $('od-rp-matrix-targets').value = 'alpha.example\nbeta.example, alpha.example';
      $('od-rp-matrix-targets').dispatchEvent(new Event('input', { bubbles: true }));
      // columns: current off, both recipes on
      const cur = document.querySelector('#od-rp-matrix-cols [data-rp-col-kind="current"]'); cur.checked = false; cur.dispatchEvent(new Event('change', { bubbles: true }));
      [...document.querySelectorAll('#od-rp-matrix-cols [data-rp-col-kind="recipe"]')].forEach((cb) => { cb.checked = cb.closest('.od-rp-col').textContent.indexOf('Imported OSINT') < 0; cb.dispatchEvent(new Event('change', { bubbles: true })); });
      // add built-in preset env
      const sel = $('od-rp-matrix-preset'); sel.value = 'env'; sel.dispatchEvent(new Event('change', { bubbles: true })); await wait(120);
      out.afterPreset = { site: $('dork-site').value, filetype: $('dork-filetype').value, keywords: $('dork-keywords').value, out: $('dork-output').textContent, selValue: sel.value, presetCols: document.querySelectorAll('#od-rp-matrix-cols [data-rp-col-kind="preset"]').length };
      out.before = before; out.restored = JSON.stringify(before) === JSON.stringify({ site: out.afterPreset.site, filetype: out.afterPreset.filetype, keywords: out.afterPreset.keywords, out: out.afterPreset.out });
      $('od-rp-matrix-generate').click(); await wait(100);
      const last = window._odMatrixLast;
      out.state = last ? { targets: last.targets, columns: last.columns, results: last.results } : null;
      out.rows = [...document.querySelectorAll('#od-rp-matrix-out .od-rp-mx-row')].length;
      out.summary = (document.querySelector('#od-rp-matrix-out .od-rp-mx-summary') || {}).textContent || '';
      out.status = $('od-rp-matrix-status').textContent;
      out.buttons = ['od-rp-matrix-openall', 'od-rp-matrix-copyall', 'od-rp-matrix-csv', 'od-rp-matrix-json'].map((id) => $(id).disabled);
      // open all
      $('od-rp-matrix-openall').click(); await wait(80);
      out.opened = window.__opened.slice();
      // copy all
      $('od-rp-matrix-copyall').click(); await wait(120);
      out.copied = window.__copied.slice();
      out.copyText = window.odDorkMatrixCopyText();
      // exports
      out.csv = window.odDorkMatrixExport('csv');
      out.exportStatusCsv = $('od-rp-matrix-status').textContent;
      out.json = window.odDorkMatrixExport('json');
      out.exportStatusJson = $('od-rp-matrix-status').textContent;
      return out;
    });
    assert.strictEqual(matrix.loadedBatch, 'gamma.example\ndelta.example', 'Load batch list copies the generator batch targets');
    assert.deepStrictEqual({ site: matrix.afterPreset.site, filetype: matrix.afterPreset.filetype, keywords: matrix.afterPreset.keywords, out: matrix.afterPreset.out, selValue: matrix.afterPreset.selValue, presetCols: matrix.afterPreset.presetCols }, { site: 'other.example', filetype: 'pdf', keywords: 'confidential OR leak', out: matrix.afterPreset.out, selValue: '', presetCols: 1 }, 'sampling a built-in preset adds a column and restores generator state');
    assert.strictEqual(matrix.restored, true, 'generator state is byte-identical after adding a built-in preset column: before=' + JSON.stringify(matrix.before) + ' after=' + JSON.stringify(matrix.afterPreset));
    assert.ok(matrix.state && matrix.state.targets.length === 2 && matrix.state.targets[0] === 'alpha.example' && matrix.state.targets[1] === 'beta.example', 'matrix targets parsed, trimmed and deduplicated');
    assert.strictEqual(matrix.state.columns.length, 3, 'matrix has two recipe columns and one built-in preset column');
    assert.deepStrictEqual(matrix.state.columns.slice(0, 2).map((c) => c.name).sort(), ['Leak PDFs v2', 'Second OSINT'], 'matrix column names include both selected recipes');
    assert.strictEqual(matrix.state.columns[2].name, 'Hidden .env / Configs', 'built-in preset column uses the preset label');
    assert.ok(matrix.state.columns[2].key.indexOf('p_') === 0 && matrix.state.columns[2].risk, 'built-in preset column stored with risk metadata');
    assert.strictEqual(matrix.state.results.length, 6, '2 targets × 3 columns = 6 matrix rows');
    assert.strictEqual(matrix.rows, 6, 'six matrix preview rows rendered');
    assert.ok(/6 dorks/.test(matrix.summary) && /2 targets × 3 columns/.test(matrix.summary), 'matrix summary shows row calculation: ' + matrix.summary);
    for (const t of ['alpha.example', 'beta.example']) {
      const rows = matrix.state.results.filter((r) => r.target === t);
      assert.strictEqual(rows.length, 3, 'three rows per target');
      assert.ok(rows.every((r) => r.dork.indexOf('site:' + t) === 0 && r.url && r.engine && r.recipe), 'each row starts with target site: and has engine/url for ' + t);
      const leak = rows.find((r) => r.recipe === 'Leak PDFs v2');
      assert.ok(leak && leak.engine === 'bing' && /filetype:pdf/.test(leak.dork) && /confidential OR leak/.test(leak.dork) && /intitle:"index of"/.test(leak.dork) && /^https:\/\/www\.bing\.com\/search\?q=/.test(leak.url), 'recipe row uses its engine and operators: ' + JSON.stringify(leak));
      const second = rows.find((r) => r.recipe === 'Second OSINT');
      assert.ok(second && second.engine === 'duckduckgo' && /filetype:pdf/.test(second.dork) && /osint/.test(second.dork) && /duckduckgo\.com/.test(second.url), 'second recipe row uses DuckDuckGo: ' + JSON.stringify(second));
      const preset = rows.find((r) => r.recipe === matrix.state.columns[2].name);
      assert.ok(preset && /filetype:env/.test(preset.dork) && /inurl:\.env/.test(preset.dork), 'built-in env preset row contains env operators: ' + JSON.stringify(preset));
    }
    assert.ok(matrix.buttons.every((x) => x === false), 'matrix output buttons enable after generation');
    assert.deepStrictEqual(matrix.opened, matrix.state.results.map((r) => r.url), 'Open all opens every generated URL');
    assert.strictEqual(matrix.copyText, matrix.state.results.map((r) => r.url).join('\n'), 'copy text is one URL per line');
    assert.ok(matrix.copied.length === 1 && matrix.copied[0] === matrix.copyText, 'Copy all URLs writes all matrix URLs to clipboard');
    const csvLines = matrix.csv.trim().split('\n');
    assert.ok(csvLines.length === 7 && csvLines[0] === 'target,recipe,engine,risk,dork,url', 'CSV export has header plus six rows');
    assert.ok(csvLines.slice(1).every((l) => /alpha\.example|beta\.example/.test(l) && /https:\/\//.test(l)), 'CSV rows include target and URL');
    assert.ok(matrix.json && matrix.json.type === 'hugin-dork-matrix' && matrix.json.version === 1 && matrix.json.results.length === 6 && matrix.json.targets.length === 2 && matrix.json.columns.length === 3, 'JSON export includes targets, columns and all results');
    assert.ok(/Exported 6 matrix rows as CSV/.test(matrix.exportStatusCsv) && /Exported 6 matrix rows as JSON/.test(matrix.exportStatusJson), 'matrix export status updated: ' + matrix.exportStatusCsv + ' / ' + matrix.exportStatusJson);
    console.log('ok    v9717: batch matrix targets × recipes × built-in preset with preview, open/copy, CSV and JSON');

    /* ---------- entity dorks: scan, templates, generate, copy/open, save, send ---------- */
    const ent = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const out = {};
      window.__opened = []; window.__copied = [];
      window.open = function (u) { window.__opened.push(String(u)); return null; };
      document.querySelector('[data-od-rp-tab="entities"]').click(); await wait(160);
      const st = window._odEntityState || { entities: [] };
      out.entities = st.entities.map((e) => ({ type: e.type, value: e.value, sources: e.sources }));
      out.rows = [...document.querySelectorAll('#od-rp-ent-list .od-rp-ent-row')].map((r) => ({ cls: r.className, text: r.textContent.replace(/\s+/g, ' ').trim(), checked: r.querySelector('input').checked, key: r.querySelector('input').getAttribute('data-rp-ent-key') }));
      out.countText = $('od-rp-ent-count').textContent;
      // select none / all
      $('od-rp-ent-none').click(); await wait(40); out.noneCount = $('od-rp-ent-count').textContent;
      $('od-rp-ent-all').click(); await wait(40); out.allCount = $('od-rp-ent-count').textContent;
      // filter
      const f = $('od-rp-ent-filter'); f.value = 'Mira Voss'; f.dispatchEvent(new Event('input', { bubbles: true })); await wait(40);
      out.filtered = [...document.querySelectorAll('#od-rp-ent-list .od-rp-ent-row')].map((r) => r.textContent.replace(/\s+/g, ' ').trim());
      f.value = ''; f.dispatchEvent(new Event('input', { bubbles: true })); await wait(40);
      // template editing
      const tsel = $('od-rp-ent-tpl-type'), tta = $('od-rp-ent-tpl-text');
      out.tplDefault = { type: tsel.value, text: tta.value };
      tta.value = 'site:{v} "custom marker" {v}'; $('od-rp-ent-tpl-save').click(); await wait(50);
      out.tplStoredCustom = JSON.parse(localStorage.getItem('hugin_dork_entity_templates_v1') || '{}').domain;
      out.tplStatus = $('od-rp-ent-tpl-status').textContent;
      tta.value = 'invalid template without placeholder'; $('od-rp-ent-tpl-save').click(); await wait(40);
      out.tplInvalid = { status: $('od-rp-ent-tpl-status').textContent, stored: JSON.parse(localStorage.getItem('hugin_dork_entity_templates_v1') || '{}').domain };
      $('od-rp-ent-tpl-reset').click(); await wait(40);
      out.tplAfterReset = { text: tta.value, stored: JSON.parse(localStorage.getItem('hugin_dork_entity_templates_v1') || '{}').domain };
      tta.value = 'site:{v} "custom marker" {v}'; $('od-rp-ent-tpl-save').click(); await wait(50);
      // generate dorks
      $('od-rp-ent-generate').click(); await wait(120);
      const ed = window._odEntityDorks || { entities: [] };
      out.dorks = ed.entities.map((r) => ({ type: r.type, value: r.value, dork: r.dork, url: r.url, engine: r.engine }));
      out.outRows = [...document.querySelectorAll('#od-rp-ent-out .od-rp-ent-dork')].length;
      out.summary = (document.querySelector('#od-rp-ent-out .od-rp-mx-summary') || {}).textContent || '';
      out.genStatus = $('od-rp-ent-status').textContent;
      // copy dorks
      $('od-rp-ent-copy').click(); await wait(120);
      out.copied = window.__copied.slice();
      out.copyText = window.odEntityDorksCopyText();
      // open all
      $('od-rp-ent-openall').click(); await wait(80);
      out.opened = window.__opened.slice();
      // save selected to case
      const beforeCase = (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).find((c) => c.id === 'case_dork') || {};
      const beforeFindings = (beforeCase.findings || []).length;
      $('od-rp-ent-savecase').click(); await wait(320);
      const afterCase = (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).find((c) => c.id === 'case_dork') || {};
      const evItems = JSON.parse(localStorage.getItem('hugin_evidence_library_v1') || '{"items":[]}').items || [];
      out.saved = {
        beforeFindings: beforeFindings, afterFindings: (afterCase.findings || []).length,
        finding: (afterCase.findings || [])[0] || null, evidence: evItems.find((x) => x.tool === 'Dork Generator') || null,
        evidenceCount: evItems.length, status: $('od-rp-ent-status').textContent, custody: (afterCase.custody || []).length
      };
      // send selected to batch matrix
      $('od-rp-ent-matrix').click(); await wait(100);
      out.sent = { targets: $('od-rp-matrix-targets').value, matrixVisible: !$('od-rp-matrix').hidden, entitiesHidden: $('od-rp-entities').hidden, status: $('od-rp-matrix-status').textContent, activeTab: (document.querySelector('.od-rp-tab.is-active') || {}).textContent || '' };
      return out;
    });
    const byKey = (type, value) => ent.entities.find((e) => e.type === type && e.value === value);
    assert.ok(byKey('email', 'analyst@example.com') && byKey('domain', 'portal.example.org') && byKey('domain', 'docs.example.org') && byKey('domain', 'case-target.example') && byKey('domain', 'voss-labs.com') && byKey('ip', '203.0.113.42') && byKey('phone', '+4512345678') && byKey('person', 'Mira Voss') && byKey('company', 'Northwind Maritime') && byKey('username', 'miravoss'), 'entities extracted from case text/findings and graph: ' + JSON.stringify(ent.entities));
    assert.ok(byKey('person', 'Mira Voss').sources.indexOf('Graph') >= 0 && byKey('person', 'Mira Voss').sources.some((s) => /Dork Entity Case/.test(s)), 'Mira Voss records both case and graph sources');
    assert.ok(byKey('domain', 'voss-labs.com').sources.indexOf('Graph') >= 0 && byKey('email', 'analyst@example.com').sources.some((s) => /Dork Entity Case/.test(s)), 'graph and case sources are tracked separately');
    assert.strictEqual(ent.rows.length, ent.entities.length, 'all entities rendered');
    assert.ok(ent.rows.every((r) => r.checked), 'entities are selected by default');
    assert.ok(ent.countText === ent.entities.length + ' found · ' + ent.entities.length + ' selected', 'entity count text: ' + ent.countText);
    assert.ok(/^0 selected$/.test(ent.noneCount.split('· ').pop()) && ent.allCount === ent.countText, 'Clear and Select all update selected count');
    assert.ok(ent.filtered.length === 1 && /Mira Voss/.test(ent.filtered[0]), 'entity filter narrows the list: ' + JSON.stringify(ent.filtered));
    assert.strictEqual(ent.tplDefault.type, 'domain');
    assert.ok(/^site:\{v\} /.test(ent.tplDefault.text), 'default domain template loaded: ' + ent.tplDefault.text);
    assert.strictEqual(ent.tplStoredCustom, 'site:{v} "custom marker" {v}', 'edited template saved');
    assert.ok(/Saved template for Domain/.test(ent.tplStatus), 'template save status');
    assert.ok(/must contain \{v\}/.test(ent.tplInvalid.status) && ent.tplInvalid.stored === 'site:{v} "custom marker" {v}', 'template without {v} rejected without overwriting');
    assert.ok(ent.tplAfterReset.text === ent.tplDefault.text && ent.tplAfterReset.stored === ent.tplDefault.text, 'Reset type restores default template: ' + JSON.stringify(ent.tplAfterReset));
    assert.strictEqual(ent.dorks.length, ent.entities.length, 'one generated dork per selected entity');
    const dorkOf = (type, value) => (ent.dorks.find((d) => d.type === type && d.value === value) || {}).dork || '';
    assert.strictEqual(dorkOf('domain', 'case-target.example'), 'site:case-target.example "custom marker" case-target.example', 'domain dork uses edited template');
    assert.ok(/"analyst@example\.com" \(email OR contact OR breach OR leak OR paste\)/.test(dorkOf('email', 'analyst@example.com')), 'email dork uses default email template');
    assert.ok(/^"Mira Voss" \(court OR indictment OR sentenced OR registry OR linkedin OR profile\)/.test(dorkOf('person', 'Mira Voss')), 'person dork uses default person template');
    assert.ok(/^"Northwind Maritime" \(registry OR "beneficial owner"/.test(dorkOf('company', 'Northwind Maritime')), 'company dork uses default company template');
    assert.ok(/^"\+4512345678" \(contact OR phone/.test(dorkOf('phone', '+4512345678')), 'phone dork uses default phone template');
    assert.ok(/^"miravoss" \(profile OR github/.test(dorkOf('username', 'miravoss')), 'username dork uses default username template');
    assert.strictEqual(ent.outRows, ent.dorks.length, 'generated dorks rendered as output rows');
    assert.ok(ent.summary.indexOf(ent.dorks.length + ' dorks') >= 0 && /Generated/.test(ent.genStatus), 'generation summary and status: ' + ent.genStatus);
    assert.deepStrictEqual(ent.copied, [ent.copyText], 'Copy dorks writes all generated dorks to clipboard');
    assert.strictEqual(ent.copyText.split('\n').length, ent.dorks.length, 'copy text has one line per dork');
    assert.deepStrictEqual(ent.opened, ent.dorks.map((d) => d.url), 'Open all opens every entity dork URL');
    assert.strictEqual(ent.saved.afterFindings, ent.saved.beforeFindings + 1, 'Save selected to case adds one finding');
    assert.ok(ent.saved.finding && /^Dork Generator → Dork set: \d+ entit/.test(ent.saved.finding.title || '') && ent.saved.finding.source === 'Dork Generator' && /Generated dorks:/.test(ent.saved.finding.description || '') && /site:case-target\.example "custom marker"/.test(ent.saved.finding.description || ''), 'saved finding contains generated dork set: ' + JSON.stringify({ title: ent.saved.finding && ent.saved.finding.title, source: ent.saved.finding && ent.saved.finding.source, desc: (ent.saved.finding && ent.saved.finding.description || '').slice(0, 300) }));
    assert.ok(ent.saved.evidence && ent.saved.evidence.kind === 'case-capture' && ent.saved.evidence.caseId === 'case_dork' && /site:case-target\.example "custom marker"/.test(ent.saved.evidence.text || '') && /Dork:/.test(ent.saved.evidence.text || '') && /^[0-9a-f]{64}$/.test(ent.saved.evidence.sha256 || ''), 'evidence library item stores the full generated dork list: ' + JSON.stringify({ kind: ent.saved.evidence && ent.saved.evidence.kind, caseId: ent.saved.evidence && ent.saved.evidence.caseId, sha: ent.saved.evidence && ent.saved.evidence.sha256 }));
    assert.ok(/Saved .* to the active case and evidence library/.test(ent.saved.status), 'save-to-case status: ' + ent.saved.status);
    assert.deepStrictEqual(ent.sent.targets.split('\n'), ent.entities.map((e) => e.value), 'Send selected to batch matrix copies selected entity values as targets');
    assert.ok(ent.sent.matrixVisible && ent.sent.entitiesHidden && /Loaded .* into matrix targets/.test(ent.sent.status) && /Batch matrix/.test(ent.sent.activeTab), 'entity pane switches to batch matrix with targets loaded: ' + JSON.stringify(ent.sent));
    console.log('ok    v9717: entity scan, editable templates, generated dorks, save to case and send to matrix');

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9717: dork recipes, batch preset matrix and entity-driven dorks');
  } finally { await browser.close(); }
})().catch((e) => { console.error('fail  v9717: ' + (e && e.stack || e)); process.exit(1); });
