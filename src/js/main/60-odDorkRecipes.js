/* v9.717: Dork recipes, batch preset matrix and entity-driven dork generation. */
(function () {
  'use strict';
  var RK = 'hugin_dork_recipes_v1', TK = 'hugin_dork_entity_templates_v1', MTK = 'hugin_dork_matrix_targets_v1';
  var OP_FIELDS = [
    'dork-exclude-site', 'dork-exclude-inurl', 'dork-exclude-intitle', 'dork-exclude-intext', 'dork-exclude-filetype', 'dork-exclude-words',
    'dork-or', 'dork-subdomains', 'dork-filetype', 'dork-inurl', 'dork-intitle', 'dork-intext', 'dork-keywords', 'dork-inanchor',
    'dork-numrange', 'dork-after', 'dork-before', 'dork-allintitle', 'dork-allinurl', 'dork-allintext', 'dork-imgsize', 'dork-license'
  ];
  var TARGET_FIELDS = ['dork-site', 'dork-batch-sites'];
  var CHECK_FIELDS = { 'dork-subdomains': 1 };
  var LICENSES = { '': 1, reuse: 1, reuse_with_modification: 1, noncommercial: 1, noncommercial_with_modification: 1 };
  var ENGINES = [['google', 'Google'], ['bing', 'Bing'], ['duckduckgo', 'DuckDuckGo'], ['yandex', 'Yandex'], ['baidu', 'Baidu'], ['github', 'GitHub']];
  var ENGINE_KEYS = {};
  ENGINES.forEach(function (e) { ENGINE_KEYS[e[0]] = 1; });
  var RISKS = { low: 1, medium: 1, high: 1 };
  var TYPES = ['email', 'domain', 'ip', 'username', 'phone', 'company', 'person', 'crypto', 'hash', 'url', 'other'];
  var TYPE_LABELS = { email: 'Email', domain: 'Domain', ip: 'IP address', username: 'Username', phone: 'Phone', company: 'Company / organisation', person: 'Person', crypto: 'Crypto wallet', hash: 'Hash', url: 'URL', other: 'Other' };
  var DEFAULT_TPL = {
    email: '"{v}" (email OR contact OR breach OR leak OR paste)',
    domain: 'site:{v} (admin OR login OR api OR filetype:pdf)',
    ip: '"{v}" (port OR ssh OR ftp OR admin OR "index of")',
    username: '"{v}" (profile OR github OR reddit OR instagram OR linkedin)',
    phone: '"{v}" (contact OR phone OR whatsapp OR telegram)',
    company: '"{v}" (registry OR "beneficial owner" OR "annual report" OR LEI OR court)',
    person: '"{v}" (court OR indictment OR sentenced OR registry OR linkedin OR profile)',
    crypto: '"{v}" (wallet OR transaction OR blockchain)',
    hash: '"{v}" (malware OR hash OR file)',
    url: '"{v}" (archive OR page OR mirror)',
    other: '"{v}"'
  };
  var FILE_EXT = { pdf: 1, doc: 1, docx: 1, xls: 1, xlsx: 1, ppt: 1, pptx: 1, png: 1, jpg: 1, jpeg: 1, gif: 1, svg: 1, webp: 1, html: 1, htm: 1, php: 1, js: 1, json: 1, xml: 1, txt: 1, csv: 1, zip: 1, rar: 1, exe: 1, apk: 1, mp4: 1, mp3: 1, css: 1, md: 1, yaml: 1, yml: 1, env: 1, log: 1, sql: 1 };
  var editingId = null, rpTab = 'recipes', matrixPresetCols = [], matrixChecked = { current: true, recipes: {}, presets: {} };
  var entities = [], entitySelected = {}, entityDorks = [], entityScanDone = false, tplType = 'domain';
  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function nowIso() { return new Date().toISOString(); }
  function cut(s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function readRaw(k, def) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? def : v; } catch (e) { return def; } }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function setStatus(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function uid() { return 'rc_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6); }
  function fmtUtc(t) { if (!t) return ''; try { return new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; } catch (e) { return ''; } }
  function splitList(v) {
    try { if (typeof splitExclusions === 'function') return splitExclusions(v); } catch (e) {}
    return String(v || '').split(/[,\s]+/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function cleanQ(v) {
    try { if (typeof cleanQuery === 'function') return cleanQuery(v); } catch (e) {}
    return String(v || '').trim();
  }
  function normEngine(e) {
    e = String(e || 'google').toLowerCase();
    if (/goog/.test(e)) return 'google'; if (/bing|msn/.test(e)) return 'bing'; if (/duck/.test(e)) return 'duckduckgo';
    if (/yandex/.test(e)) return 'yandex'; if (/baidu/.test(e)) return 'baidu'; if (/github/.test(e)) return 'github';
    if (/brave/.test(e)) return 'brave'; if (/yahoo/.test(e)) return 'yahoo'; return e || 'google';
  }
  function engineLabel(e) { e = normEngine(e); var p = ENGINES.find(function (x) { return x[0] === e; }); return p ? p[1] : e.charAt(0).toUpperCase() + e.slice(1); }
  function engineUrl(engine, dork) {
    engine = normEngine(engine);
    try { if (typeof window.buildEngineUrl === 'function') { var u = window.buildEngineUrl(engine, dork); if (u) return u; } } catch (e) {}
    return 'https://www.google.com/search?q=' + encodeURIComponent(dork);
  }

  /* ---------- recipe storage ---------- */
  function normFields(fields) {
    fields = fields && typeof fields === 'object' ? fields : {};
    var out = {};
    OP_FIELDS.forEach(function (id) {
      if (CHECK_FIELDS[id]) out[id] = !!fields[id];
      else if (id === 'dork-license') { var v = String(fields[id] == null ? '' : fields[id]); out[id] = LICENSES[v] ? v : ''; }
      else out[id] = String(fields[id] == null ? '' : fields[id]).slice(0, 500);
    });
    return out;
  }
  function normTags(t) {
    if (typeof t === 'string') t = t.split(',');
    var seen = {};
    return arr(t).map(function (x) { return String(x || '').trim().replace(/^#/, '').slice(0, 32); }).filter(function (x) { if (!x) return false; var k = x.toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; }).slice(0, 12);
  }
  function normRecipe(r) {
    if (!r || typeof r !== 'object') return null;
    var name = String(r.name || '').trim().replace(/\s+/g, ' ').slice(0, 120);
    if (!name) return null;
    return {
      id: String(r.id || uid()).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 50) || uid(), name: name,
      fields: normFields(r.fields), tags: normTags(r.tags), risk: RISKS[r.risk] ? r.risk : 'medium',
      engine: ENGINE_KEYS[normEngine(r.engine)] ? normEngine(r.engine) : (normEngine(r.engine) || 'google'),
      note: String(r.note || '').slice(0, 300), favorite: !!r.favorite, uses: Math.max(0, Number(r.uses) || 0),
      lastUsedAt: r.lastUsedAt || null, createdAt: r.createdAt || nowIso(), updatedAt: r.updatedAt || nowIso()
    };
  }
  function loadRecipes() {
    var raw = readRaw(RK, []);
    if (!Array.isArray(raw)) return [];
    return raw.map(normRecipe).filter(Boolean).slice(0, 300);
  }
  function saveRecipes(list) { try { localStorage.setItem(RK, JSON.stringify((list || []).slice(0, 300))); } catch (e) {} }
  function captureFields() {
    var out = {};
    OP_FIELDS.forEach(function (id) {
      var el = $(id); if (!el) { out[id] = CHECK_FIELDS[id] ? false : ''; return; }
      out[id] = CHECK_FIELDS[id] ? !!el.checked : String(el.value == null ? '' : el.value);
    });
    return normFields(out);
  }
  function applyFields(fields) {
    fields = normFields(fields);
    OP_FIELDS.forEach(function (id) {
      var el = $(id); if (!el) return;
      if (CHECK_FIELDS[id]) el.checked = !!fields[id];
      else if (el.tagName === 'SELECT') { var val = String(fields[id] == null ? '' : fields[id]); if (Array.prototype.some.call(el.options, function (o) { return o.value === val; })) el.value = val; else el.selectedIndex = 0; }
      else el.value = String(fields[id] == null ? '' : fields[id]);
    });
    var ps = $('dork-preset-category'); if (ps) ps.value = '';
    try { if (typeof updateDork === 'function') updateDork(); } catch (e) {}
    try { if (typeof odPresetResetStateSync === 'function') odPresetResetStateSync(); } catch (e) {}
    try { if (typeof odPresetMetaUpdate === 'function') odPresetMetaUpdate(); } catch (e) {}
  }
  function buildDork(fields, site) {
    fields = fields || {};
    var fx = function (id) { return String(fields[id] == null ? '' : fields[id]).trim(); };
    var subdomains = !!fields['dork-subdomains'], siteVal = String(site == null ? '' : site).trim();
    var allinPrefix = fx('dork-allintitle') ? 'allintitle:' + fx('dork-allintitle') : fx('dork-allinurl') ? 'allinurl:' + fx('dork-allinurl') : fx('dork-allintext') ? 'allintext:' + fx('dork-allintext') : '';
    var parts = [];
    if (siteVal) parts.push('site:' + (subdomains ? '*.' + siteVal : siteVal));
    splitList(fx('dork-exclude-site')).forEach(function (d) { parts.push('-site:' + d); });
    splitList(fx('dork-exclude-inurl')).forEach(function (d) { parts.push('-inurl:' + d); });
    splitList(fx('dork-exclude-intitle')).forEach(function (d) { parts.push('-intitle:' + d); });
    splitList(fx('dork-exclude-intext')).forEach(function (d) { parts.push('-intext:' + d); });
    splitList(fx('dork-exclude-filetype')).forEach(function (d) { parts.push('-filetype:' + d); });
    splitList(fx('dork-exclude-words')).forEach(function (d) { parts.push('-' + d); });
    if (fx('dork-imgsize')) parts.push('imgsize:' + fx('dork-imgsize'));
    if (fx('dork-license')) parts.push('license:' + fx('dork-license'));
    if (fx('dork-filetype')) parts.push('filetype:' + fx('dork-filetype'));
    if (fx('dork-inurl')) parts.push('inurl:' + fx('dork-inurl'));
    if (fx('dork-intitle')) parts.push('intitle:"' + fx('dork-intitle') + '"');
    if (fx('dork-intext')) parts.push('intext:"' + fx('dork-intext') + '"');
    if (fx('dork-keywords')) parts.push(cleanQ(fx('dork-keywords')));
    var orList = splitList(fx('dork-or')).map(function (t) { return t.indexOf(':') >= 0 ? t : '"' + t + '"'; });
    if (orList.length) parts.push(orList.join(' OR '));
    if (fx('dork-inanchor')) parts.push('inanchor:"' + fx('dork-inanchor') + '"');
    if (fx('dork-numrange')) parts.push('numrange:' + fx('dork-numrange'));
    if (fx('dork-after')) parts.push('after:' + fx('dork-after'));
    if (fx('dork-before')) parts.push('before:' + fx('dork-before'));
    if (!parts.length) return '';
    var full = parts.join(' ');
    return allinPrefix ? allinPrefix + ' ' + full : full;
  }
  /* preserve the generator state while a built-in preset is sampled as a matrix column */
  function snapshotGenerator() {
    var snap = { fields: captureFields(), preset: $('dork-preset-category') ? $('dork-preset-category').value : '', additive: $('preset-additive') ? !!$('preset-additive').checked : false, mode: ($('section-batch') && $('section-batch').style.display !== 'none') ? 'batch' : 'single' };
    TARGET_FIELDS.forEach(function (id) { snap[id] = $(id) ? String($(id).value || '') : ''; });
    return snap;
  }
  function restoreGenerator(snap) {
    OP_FIELDS.forEach(function (id) {
      var el = $(id); if (!el) return;
      if (CHECK_FIELDS[id]) el.checked = !!snap.fields[id];
      else if (el.tagName === 'SELECT') el.value = String(snap.fields[id] == null ? '' : snap.fields[id]);
      else el.value = String(snap.fields[id] == null ? '' : snap.fields[id]);
    });
    TARGET_FIELDS.forEach(function (id) { var el = $(id); if (el) el.value = String(snap[id] == null ? '' : snap[id]); });
    var ps = $('dork-preset-category'); if (ps) ps.value = snap.preset || '';
    var add = $('preset-additive'); if (add) add.checked = !!snap.additive;
    try { if (typeof odSetMode === 'function') odSetMode(snap.mode); else if (typeof updateDork === 'function') updateDork(); } catch (e) {}
    try { if (typeof updateDork === 'function') updateDork(); } catch (e) {}
    try { if (typeof odPresetMetaUpdate === 'function') odPresetMetaUpdate(); } catch (e) {}
  }
  function capturePresetColumn(presetValue) {
    var sel = $('dork-preset-category'); if (!sel || !presetValue) return null;
    var opt = Array.prototype.find.call(sel.options, function (o) { return o.value === presetValue; });
    if (!opt) return null;
    var snap = snapshotGenerator(), meta = {};
    try { if (typeof window.odPresetMetaFromOption === 'function') meta = window.odPresetMetaFromOption(opt) || {}; } catch (e) {}
    var add = $('preset-additive'); if (add) add.checked = false;
    try { sel.value = presetValue; if (typeof window.handleCategoryPreset === 'function') window.handleCategoryPreset(sel); } catch (e) {}
    var fields = captureFields();
    restoreGenerator(snap);
    return { name: opt.textContent.trim(), fields: fields, risk: RISKS[meta.risk] ? meta.risk : 'medium', engine: normEngine(meta.engine || 'google') };
  }
  function copyText(text) {
    text = String(text == null ? '' : text);
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return false; }); } catch (e) {}
    try { var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); return Promise.resolve(ok); } catch (e) { return Promise.resolve(false); }
  }
  function downloadText(name, text, mime) {
    try {
      var blob = new Blob([text], { type: mime || 'application/json' }), u = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(u); } catch (e) {} }, 1500);
      return true;
    } catch (e) { return false; }
  }

  /* ---------- recipes ---------- */
  function renderRecipes() {
    var list = loadRecipes(), cnt = $('od-rp-recipe-count'); if (cnt) cnt.textContent = String(list.length);
    var box = $('od-rp-list'); if (!box) return;
    var q = String(($('od-rp-search') || {}).value || '').trim().toLowerCase();
    var favOnly = !!($('od-rp-fav-only') || {}).checked;
    list.sort(function (a, b) { return (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0) || String(b.updatedAt).localeCompare(String(a.updatedAt)) || a.name.localeCompare(b.name); });
    var shown = list.filter(function (r) {
      if (favOnly && !r.favorite) return false;
      if (!q) return true;
      var preview = buildDork(r.fields, '');
      return (r.name + ' ' + r.tags.join(' ') + ' ' + r.note + ' ' + preview).toLowerCase().indexOf(q) >= 0;
    });
    if (!list.length) {
      box.innerHTML = '<div class="od-rp-empty">No dork recipes yet. Fill in operator fields above, give the recipe a name and press <strong>Save current as recipe</strong>.</div>';
      return;
    }
    if (!shown.length) { box.innerHTML = '<div class="od-rp-empty">No recipes match this filter.</div>'; return; }
    box.innerHTML = shown.map(function (r) {
      var preview = buildDork(r.fields, '');
      var tags = r.tags.length ? '<div class="od-rp-tags">' + r.tags.map(function (t) { return '<span class="od-rp-tag">#' + esc(t) + '</span>'; }).join('') + '</div>' : '';
      return '<div class="od-rp-item" data-rp-id="' + esc(r.id) + '">' +
        '<div class="od-rp-item-head"><strong>' + esc(r.name) + '</strong>' +
        '<span class="od-rp-pill od-rp-risk-' + esc(r.risk) + '">' + esc(r.risk) + '</span>' +
        '<span class="od-rp-pill">' + esc(engineLabel(r.engine)) + '</span>' +
        (r.favorite ? '<span class="od-rp-fav-mark">★ Favorite</span>' : '') +
        '<span class="od-rp-item-uses">' + (r.uses ? r.uses + ' use' + (r.uses === 1 ? '' : 's') : 'unused') + '</span></div>' +
        '<code class="od-rp-dork">' + esc(preview || '(no operator fields saved)') + '</code>' +
        (r.note ? '<div class="od-rp-note">' + esc(cut(r.note, 180)) + '</div>' : '') + tags +
        '<div class="od-rp-item-meta">Updated ' + esc(fmtUtc(r.updatedAt)) + (r.lastUsedAt ? ' · last used ' + esc(fmtUtc(r.lastUsedAt)) : '') + '</div>' +
        '<div class="od-rp-item-actions">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-rp-act="apply" data-rp-id="' + esc(r.id) + '">Apply recipe</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-rp-act="fav" data-rp-id="' + esc(r.id) + '" aria-pressed="' + (r.favorite ? 'true' : 'false') + '">' + (r.favorite ? '★ Unfavorite' : '☆ Favorite') + '</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-rp-act="dup" data-rp-id="' + esc(r.id) + '">Duplicate</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-rp-act="edit" data-rp-id="' + esc(r.id) + '">Edit</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-rp-act="del" data-rp-id="' + esc(r.id) + '">Delete</button>' +
        '</div></div>';
    }).join('');
  }
  function resetRecipeForm() {
    editingId = null;
    ['od-rp-name', 'od-rp-tags', 'od-rp-note'].forEach(function (id) { var el = $(id); if (el) el.value = ''; });
    var risk = $('od-rp-risk'); if (risk) risk.value = 'medium';
    var eng = $('od-rp-engine'); if (eng) eng.value = 'google';
    var btn = $('od-rp-save-btn'); if (btn) btn.textContent = 'Save current as recipe';
    var cancel = $('od-rp-cancel-edit'); if (cancel) cancel.hidden = true;
  }
  function saveCurrentRecipe() {
    var name = String(($('od-rp-name') || {}).value || '').trim().replace(/\s+/g, ' ').slice(0, 120);
    if (!name) { setStatus('od-rp-status', 'Enter a recipe name first.', true); return null; }
    var list = loadRecipes(), dup = list.find(function (r) { return r.name.toLowerCase() === name.toLowerCase() && r.id !== editingId; });
    if (dup) { setStatus('od-rp-status', 'A recipe with this name already exists.', true); return null; }
    var fields = captureFields(), tags = normTags(($('od-rp-tags') || {}).value || ''), risk = RISKS[($('od-rp-risk') || {}).value] ? $('od-rp-risk').value : 'medium', engine = normEngine(($('od-rp-engine') || {}).value || 'google'), note = String(($('od-rp-note') || {}).value || '').trim().slice(0, 300), now = nowIso();
    var rec, wasEditing = !!editingId;
    if (editingId) {
      rec = list.find(function (r) { return r.id === editingId; });
      if (!rec) { editingId = null; return saveCurrentRecipe(); }
      rec.name = name; rec.fields = fields; rec.tags = tags; rec.risk = risk; rec.engine = engine; rec.note = note; rec.updatedAt = now;
      setStatus('od-rp-status', 'Updated recipe: ' + name);
    } else {
      rec = { id: uid(), name: name, fields: fields, tags: tags, risk: risk, engine: engine, note: note, favorite: false, uses: 0, lastUsedAt: null, createdAt: now, updatedAt: now };
      list.unshift(rec); setStatus('od-rp-status', 'Saved recipe: ' + name);
    }
    saveRecipes(list); resetRecipeForm(); renderRecipes(); renderMatrixColumns();
    toast((wasEditing ? 'Recipe updated: ' : 'Recipe saved: ') + name, 'success');
    return rec;
  }
  function applyRecipe(id, silent) {
    var r = loadRecipes().find(function (x) { return x.id === id; }); if (!r) return false;
    applyFields(r.fields);
    var list = loadRecipes(), cur = list.find(function (x) { return x.id === id; });
    if (cur) { cur.uses = (Number(cur.uses) || 0) + 1; cur.lastUsedAt = nowIso(); saveRecipes(list); }
    renderRecipes();
    if (!silent) { setStatus('od-rp-status', 'Applied recipe: ' + r.name + ' (target fields stay unchanged)'); toast('Recipe applied: ' + r.name, 'success'); }
    return true;
  }
  function toggleFavorite(id) {
    var list = loadRecipes(), r = list.find(function (x) { return x.id === id; }); if (!r) return false;
    r.favorite = !r.favorite; r.updatedAt = nowIso(); saveRecipes(list); renderRecipes(); return r.favorite;
  }
  function uniqueName(base) {
    var names = {}; loadRecipes().forEach(function (r) { names[r.name.toLowerCase()] = 1; });
    var n = base, i = 2; while (names[n.toLowerCase()]) { n = base + ' ' + i; i++; } return n;
  }
  function duplicateRecipe(id) {
    var list = loadRecipes(), r = list.find(function (x) { return x.id === id; }); if (!r) return null;
    var now = nowIso();
    var copy = Object.assign({}, r, { id: uid(), name: uniqueName(r.name + ' copy'), fields: normFields(r.fields), favorite: false, uses: 0, lastUsedAt: null, createdAt: now, updatedAt: now });
    list.unshift(copy); saveRecipes(list); renderRecipes(); renderMatrixColumns();
    setStatus('od-rp-status', 'Duplicated recipe: ' + copy.name); return copy;
  }
  function editRecipe(id) {
    var r = loadRecipes().find(function (x) { return x.id === id; }); if (!r) return false;
    applyFields(r.fields); editingId = id;
    var n = $('od-rp-name'); if (n) n.value = r.name;
    var t = $('od-rp-tags'); if (t) t.value = r.tags.join(', ');
    var risk = $('od-rp-risk'); if (risk) risk.value = r.risk;
    var e = $('od-rp-engine'); if (e) e.value = r.engine;
    var note = $('od-rp-note'); if (note) note.value = r.note;
    var b = $('od-rp-save-btn'); if (b) b.textContent = 'Update recipe';
    var c = $('od-rp-cancel-edit'); if (c) c.hidden = false;
    setStatus('od-rp-status', 'Editing "' + r.name + '" — change operator fields above, then press Update recipe.');
    return true;
  }
  async function deleteRecipe(id) {
    var list = loadRecipes(), r = list.find(function (x) { return x.id === id; }); if (!r) return false;
    var ok = false;
    try { ok = window.odAsk ? await window.odAsk('Delete recipe "' + r.name + '"?', { danger: true, title: 'Delete recipe' }) : window.confirm('Delete recipe "' + r.name + '"?'); } catch (e) { ok = false; }
    if (!ok) return false;
    saveRecipes(loadRecipes().filter(function (x) { return x.id !== id; }));
    delete matrixChecked.recipes[id];
    if (editingId === id) resetRecipeForm();
    renderRecipes(); renderMatrixColumns(); setStatus('od-rp-status', 'Deleted recipe: ' + r.name); return true;
  }
  function exportRecipes() {
    var list = loadRecipes();
    var pack = { type: 'hugin-dork-recipes', version: 1, exportedAt: nowIso(), recipes: list };
    downloadText('hugin-dork-recipes.json', JSON.stringify(pack, null, 2), 'application/json');
    setStatus('od-rp-status', 'Exported ' + list.length + ' recipe' + (list.length === 1 ? '' : 's'));
    return pack;
  }
  function importRecipes(obj) {
    var incoming = Array.isArray(obj) ? obj : (obj && Array.isArray(obj.recipes) ? obj.recipes : null);
    if (!incoming) { setStatus('od-rp-status', 'Not a valid dork recipe pack.', true); return 0; }
    var list = loadRecipes(), names = {}; list.forEach(function (r) { names[r.name.toLowerCase()] = 1; });
    var added = 0, skipped = 0;
    incoming.forEach(function (raw) {
      var r = normRecipe(raw); if (!r) { skipped++; return; }
      if (names[r.name.toLowerCase()]) { skipped++; return; }
      r.id = uid(); r.favorite = false; r.uses = 0; r.lastUsedAt = null; r.updatedAt = nowIso();
      list.unshift(r); names[r.name.toLowerCase()] = 1; added++;
    });
    saveRecipes(list); renderRecipes(); renderMatrixColumns();
    setStatus('od-rp-status', 'Imported ' + added + ' recipe' + (added === 1 ? '' : 's') + (skipped ? ' · skipped ' + skipped : ''));
    toast('Imported ' + added + ' dork recipe' + (added === 1 ? '' : 's'), 'success');
    return added;
  }
  window.odRecipesList = loadRecipes;
  window.odRecipesExport = exportRecipes;
  window.odRecipesImportData = importRecipes;
  window.odRecipesImportFile = function (input) {
    var f = input && input.files && input.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () { try { importRecipes(JSON.parse(String(rd.result || ''))); } catch (e) { setStatus('od-rp-status', 'Not a valid dork recipe file.', true); } if (input) input.value = ''; };
    rd.readAsText(f);
  };
  window.odRecipesSaveCurrent = saveCurrentRecipe;
  window.odRecipesApply = applyRecipe;

  /* ---------- batch matrix ---------- */
  function parseTargets(raw) {
    var seen = {}, out = [];
    String(raw || '').split(/[\n,;]+/).forEach(function (x) { x = x.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''); if (!x) return; var k = x.toLowerCase(); if (seen[k]) return; seen[k] = 1; out.push(x); });
    return out;
  }
  function fillMatrixPresetSelect() {
    var sel = $('od-rp-matrix-preset'); if (!sel) return;
    if (sel.getAttribute('data-od-filled') === '1') return;
    var src = $('dork-preset-category'); if (!src || !src.options.length) return;
    var html = '<option value="">Add built-in preset column…</option>';
    Array.prototype.forEach.call(src.querySelectorAll('optgroup'), function (g) {
      var opts = Array.prototype.slice.call(g.querySelectorAll('option[value]:not([value=""])')).filter(function (o) { return o.value.indexOf('src_') !== 0 && o.value.indexOf('pack_') !== 0; });
      if (!opts.length) return;
      html += '<optgroup label="' + esc(g.getAttribute('label') || 'Presets') + '">' + opts.map(function (o) {
        var m = {}; try { if (typeof window.odPresetMetaFromOption === 'function') m = window.odPresetMetaFromOption(o) || {}; } catch (e) {}
        return '<option value="' + esc(o.value) + '" data-risk="' + esc(m.risk || '') + '" data-engine="' + esc(m.engine || '') + '">' + esc(o.textContent.trim()) + '</option>';
      }).join('') + '</optgroup>';
    });
    sel.innerHTML = html; sel.setAttribute('data-od-filled', '1');
  }
  function renderMatrixColumns() {
    var box = $('od-rp-matrix-cols'); if (!box) return;
    var list = loadRecipes(), html = '';
    html += '<label class="od-rp-col"><input type="checkbox" data-rp-col-kind="current"' + (matrixChecked.current ? ' checked' : '') + '><span><b>Current dork (unsaved)</b> <small>captures the generator operator fields when you generate</small></span></label>';
    list.forEach(function (r) {
      var checked = matrixChecked.recipes[r.id] !== undefined ? !!matrixChecked.recipes[r.id] : false;
      html += '<label class="od-rp-col"><input type="checkbox" data-rp-col-kind="recipe" data-rp-col-id="' + esc(r.id) + '"' + (checked ? ' checked' : '') + '><span><b>' + esc(r.name) + '</b> <small>' + esc(r.risk) + ' · ' + esc(engineLabel(r.engine)) + '</small></span></label>';
    });
    matrixPresetCols.forEach(function (c) {
      var checked = matrixChecked.presets[c.key] !== undefined ? !!matrixChecked.presets[c.key] : true;
      html += '<label class="od-rp-col"><input type="checkbox" data-rp-col-kind="preset" data-rp-col-id="' + esc(c.key) + '"' + (checked ? ' checked' : '') + '><span><b>' + esc(c.name) + '</b> <small>preset · ' + esc(c.risk) + ' · ' + esc(engineLabel(c.engine)) + '</small></span><button type="button" class="od-rp-col-x" data-rp-col-remove="' + esc(c.key) + '" aria-label="Remove preset column">✕</button></label>';
    });
    box.innerHTML = html;
    if (!list.length && !matrixPresetCols.length) {
      box.innerHTML += '<div class="od-rp-empty">No saved recipes yet. Save one in the Recipes tab, add a built-in preset above, or use the current dork column.</div>';
    }
    fillMatrixPresetSelect();
  }
  function selectedMatrixColumns() {
    var cols = [], list = loadRecipes();
    if (matrixChecked.current) cols.push({ key: 'current', name: 'Current dork', fields: captureFields(), engine: 'google', risk: 'medium' });
    list.forEach(function (r) { if (matrixChecked.recipes[r.id]) cols.push({ key: 'recipe:' + r.id, name: r.name, fields: r.fields, engine: r.engine, risk: r.risk }); });
    matrixPresetCols.forEach(function (c) { if (matrixChecked.presets[c.key]) cols.push({ key: c.key, name: c.name, fields: c.fields, engine: c.engine, risk: c.risk }); });
    return cols;
  }
  function renderMatrixResults() {
    var box = $('od-rp-matrix-out'); if (!box) return;
    var last = window._odMatrixLast || null;
    if (!last || !last.results || !last.results.length) { box.innerHTML = '<div class="od-rp-empty">No matrix generated yet. Add targets, tick recipes/presets and press Generate matrix.</div>'; updateMatrixButtons(false); return; }
    updateMatrixButtons(true);
    var total = last.results.length, shown = last.results.slice(0, 250);
    box.innerHTML = '<div class="od-rp-mx-summary"><strong>' + total + ' dork' + (total === 1 ? '' : 's') + '</strong> · ' + last.targets.length + ' target' + (last.targets.length === 1 ? '' : 's') + ' × ' + last.columns.length + ' column' + (last.columns.length === 1 ? '' : 's') + (total > shown.length ? ' · showing first ' + shown.length + ' rows (exports include all)' : '') + '</div>' +
      shown.map(function (r, i) {
        return '<div class="od-rp-mx-row" data-rp-mx-idx="' + i + '"><span class="od-rp-target">' + esc(r.target) + '</span><span class="od-rp-recipe-tag">' + esc(r.recipe) + ' · ' + esc(engineLabel(r.engine)) + '</span><code class="od-rp-mx-dork">' + esc(r.dork) + '</code><div class="od-rp-mx-actions"><button type="button" class="btn btn-secondary btn-sm" data-rp-mx-act="copy" data-rp-mx-idx="' + i + '">Copy dork</button><button type="button" class="btn btn-secondary btn-sm" data-rp-mx-act="open" data-rp-mx-idx="' + i + '">Open</button></div></div>';
      }).join('');
  }
  function updateMatrixButtons(on) { ['od-rp-matrix-openall', 'od-rp-matrix-copyall', 'od-rp-matrix-csv', 'od-rp-matrix-json'].forEach(function (id) { var b = $(id); if (b) b.disabled = !on; }); }
  function generateMatrix() {
    fillMatrixPresetSelect();
    var targetRaw = $('od-rp-matrix-targets') ? $('od-rp-matrix-targets').value : '';
    try { localStorage.setItem(MTK, targetRaw); } catch (e) {}
    var targets = parseTargets(targetRaw); if (!targets.length) { setStatus('od-rp-matrix-status', 'Add at least one target first.', true); return null; }
    var cols = selectedMatrixColumns(); if (!cols.length) { setStatus('od-rp-matrix-status', 'Select at least one recipe, preset or the current dork.', true); return null; }
    if (targets.length * cols.length > 2000) { setStatus('od-rp-matrix-status', 'Too many combinations (' + (targets.length * cols.length) + ') — the limit is 2000 rows. Reduce targets or columns.', true); return null; }
    var results = [];
    cols.forEach(function (c) {
      targets.forEach(function (t) {
        var dork = buildDork(c.fields, t); if (!dork) return;
        results.push({ target: t, recipe: c.name, columnKey: c.key, engine: normEngine(c.engine), risk: c.risk || 'medium', dork: dork, url: engineUrl(c.engine, dork) });
      });
    });
    if (!results.length) { setStatus('od-rp-matrix-status', 'The selected columns produced no dorks — check the operator fields or choose another recipe.', true); window._odMatrixLast = null; renderMatrixResults(); return null; }
    window._odMatrixLast = { targets: targets, columns: cols.map(function (c) { return { key: c.key, name: c.name, engine: c.engine, risk: c.risk }; }), results: results, at: nowIso() };
    renderMatrixResults();
    setStatus('od-rp-matrix-status', 'Generated ' + results.length + ' dork' + (results.length === 1 ? '' : 's') + ' (' + targets.length + ' target' + (targets.length === 1 ? '' : 's') + ' × ' + cols.length + ' column' + (cols.length === 1 ? '' : 's') + ').');
    return window._odMatrixLast;
  }
  function matrixCopyText() {
    var last = window._odMatrixLast; if (!last || !last.results) return '';
    return last.results.map(function (r) { return r.url; }).join('\n');
  }
  function csvEsc(v) { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function exportMatrix(fmt) {
    var last = window._odMatrixLast; if (!last || !last.results || !last.results.length) { setStatus('od-rp-matrix-status', 'Generate a matrix before exporting.', true); return null; }
    if (fmt === 'csv') {
      var rows = [['target', 'recipe', 'engine', 'risk', 'dork', 'url'].join(',')];
      last.results.forEach(function (r) { rows.push([r.target, r.recipe, r.engine, r.risk, r.dork, r.url].map(csvEsc).join(',')); });
      var csv = rows.join('\n') + '\n'; downloadText('hugin-dork-matrix.csv', csv, 'text/csv;charset=utf-8');
      setStatus('od-rp-matrix-status', 'Exported ' + last.results.length + ' matrix rows as CSV'); return csv;
    }
    var pack = { type: 'hugin-dork-matrix', version: 1, exportedAt: nowIso(), targets: last.targets, columns: last.columns, results: last.results };
    downloadText('hugin-dork-matrix.json', JSON.stringify(pack, null, 2), 'application/json');
    setStatus('od-rp-matrix-status', 'Exported ' + last.results.length + ' matrix rows as JSON'); return pack;
  }
  window.odDorkMatrixGenerate = generateMatrix;
  window.odDorkMatrixExport = exportMatrix;
  window.odDorkMatrixCopyText = matrixCopyText;
  window.odDorkMatrixState = function () { return window._odMatrixLast || null; };

  /* ---------- entities → dorks ---------- */
  function loadTemplates() {
    var stored = readRaw(TK, {}), out = {};
    TYPES.forEach(function (t) {
      var v = stored && typeof stored[t] === 'string' && stored[t].indexOf('{v}') >= 0 ? stored[t].slice(0, 500) : '';
      out[t] = v || DEFAULT_TPL[t] || DEFAULT_TPL.other;
    });
    return out;
  }
  function saveTemplates(tpl) { try { localStorage.setItem(TK, JSON.stringify(tpl || {})); } catch (e) {} }
  function normEntityType(t) {
    t = String(t || '').toLowerCase();
    if (/e-?mail/.test(t)) return 'email';
    if (/domain|host|website/.test(t)) return 'domain';
    if (/^ip|ipv4|ipv6/.test(t)) return 'ip';
    if (/user|handle|nick/.test(t)) return 'username';
    if (/phone|mobile|tel/.test(t)) return 'phone';
    if (/org|company|business|corporation|corp/.test(t)) return 'company';
    if (/person|people|name|individual/.test(t)) return 'person';
    if (/crypto|wallet|btc|eth|bitcoin/.test(t)) return 'crypto';
    if (/hash|md5|sha/.test(t)) return 'hash';
    if (/url|link/.test(t)) return 'url';
    return 'other';
  }
  function validIp(v) { var p = String(v).split('.'); return p.length === 4 && p.every(function (x) { var n = Number(x); return /^\d{1,3}$/.test(x) && n >= 0 && n <= 255; }); }
  function looksLikeDomain(v) { return /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,24})$/i.test(v) && !FILE_EXT[String(v).split('.').pop().toLowerCase()]; }
  function extractFromText(text, src, add) {
    text = String(text || ''); if (!text.trim()) return;
    var rest = text;
    rest = rest.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, function (m) { add('email', m.toLowerCase(), src); return ' '; });
    rest = rest.replace(/https?:\/\/[^\s"'<>]+/gi, function (m) { try { var u = new URL(m), h = u.hostname.replace(/^www\./i, ''); if (looksLikeDomain(h) || validIp(h)) add(validIp(h) ? 'ip' : 'domain', h.toLowerCase(), src); } catch (e) {} return ' '; });
    rest = rest.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, function (m) { if (validIp(m)) { add('ip', m, src); return ' '; } return m; });
    rest.replace(/\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,24})\b/gi, function (m) { if (looksLikeDomain(m)) add('domain', m.toLowerCase(), src); return m; });
  }
  function scanEntities() {
    var srcMode = ($('od-rp-ent-source') || {}).value || 'active', map = {};
    function add(type, value, src) {
      type = normEntityType(type); value = String(value == null ? '' : value).trim().replace(/\s+/g, ' ').slice(0, 300);
      if (!value || value.length < 2 || TYPES.indexOf(type) < 0) return;
      var key = type + ':' + value.toLowerCase();
      if (!map[key]) map[key] = { key: key, type: type, value: value, sources: [] };
      if (src && map[key].sources.indexOf(src) < 0) map[key].sources.push(src);
    }
    var CK = 'hugin_case_management_v1';
    var doc = readRaw(CK, { cases: [] }), cases = arr(doc.cases).filter(function (c) { return c && c.id; });
    var activeId = ''; try { activeId = localStorage.getItem('od-case-active') || ''; } catch (e) {}
    var selectedCases = cases;
    if (srcMode === 'active') { var active = cases.find(function (c) { return c.id === activeId; }) || cases[0]; selectedCases = active ? [active] : []; }
    if (srcMode !== 'graph') {
      selectedCases.forEach(function (c) {
        var label = 'Case: ' + String(c.title || c.id).slice(0, 80), addTxt = function (t) { extractFromText(t, label, add); };
        addTxt(c.title); addTxt(c.summary);
        arr(c.notes).forEach(function (n) { addTxt(typeof n === 'string' ? n : (n && (n.text || n.note || n.description)) || ''); });
        arr(c.links).forEach(function (l) { if (!l) return; addTxt(l.url); addTxt(l.title); });
        arr(c.findings).forEach(function (f) {
          if (!f) return;
          var ft = normEntityType(f.type);
          if (['email', 'domain', 'ip', 'username', 'phone', 'company', 'person', 'crypto', 'hash', 'url'].indexOf(ft) >= 0) { var val = String(f.value || '').trim(); if (val) add(ft, val, label); else if (ft === 'person' && f.title) add('person', f.title, label); }
          addTxt(f.value); addTxt(f.title); addTxt(f.description); addTxt(f.source); addTxt(f.url);
        });
      });
    }
    var graph = readRaw('hugin_entity_graph_v1', { nodes: [] });
    arr(graph.nodes).forEach(function (n) { if (n && n.name) add(normEntityType(n.type), n.name, 'Graph'); });
    entities = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { var oa = TYPES.indexOf(a.type), ob = TYPES.indexOf(b.type); return oa - ob || a.value.localeCompare(b.value); });
    entitySelected = {};
    entities.forEach(function (e) { entitySelected[e.key] = true; });
    entityDorks = []; entityScanDone = true;
    window._odEntityState = { entities: entities, source: srcMode };
    renderEntities();
    if ($('od-rp-ent-out')) $('od-rp-ent-out').innerHTML = '<div class="od-rp-empty">Press Generate dorks to build one dork per selected entity using the editable type templates.</div>';
    return entities;
  }
  function renderEntities() {
    var box = $('od-rp-ent-list'); if (!box) return;
    var q = String(($('od-rp-ent-filter') || {}).value || '').trim().toLowerCase();
    var shown = entities.filter(function (e) { return !q || (e.value + ' ' + e.type + ' ' + e.sources.join(' ')).toLowerCase().indexOf(q) >= 0; });
    var count = $('od-rp-ent-count'); if (count) count.textContent = entities.length + ' found · ' + Object.keys(entitySelected).filter(function (k) { return entitySelected[k]; }).length + ' selected';
    if (!entities.length) { box.innerHTML = '<div class="od-rp-empty">No entities found. Add findings, notes or links to the active case, or add graph nodes, then press Scan entities.</div>'; return; }
    if (!shown.length) { box.innerHTML = '<div class="od-rp-empty">No entities match this filter.</div>'; return; }
    box.innerHTML = shown.map(function (e) {
      var on = !!entitySelected[e.key];
      return '<label class="od-rp-ent-row"><input type="checkbox" data-rp-ent-key="' + esc(e.key) + '"' + (on ? ' checked' : '') + '><span class="od-rp-type od-rp-type-' + esc(e.type) + '">' + esc(TYPE_LABELS[e.type] || e.type) + '</span><code class="od-rp-ent-value">' + esc(cut(e.value, 120)) + '</code><span class="od-rp-ent-src">' + esc(e.sources.join(' · ')) + '</span></label>';
    }).join('');
  }
  function computeEntityDorks() {
    var tpl = loadTemplates(), out = [];
    entities.forEach(function (e) {
      if (!entitySelected[e.key]) return;
      var t = tpl[e.type] || tpl.other || DEFAULT_TPL.other;
      var dork = t.replace(/\{v\}/g, e.value).replace(/\s+/g, ' ').trim();
      if (!dork) return;
      out.push({ key: e.key, type: e.type, value: e.value, sources: e.sources.slice(), dork: dork, engine: 'google', url: engineUrl('google', dork) });
    });
    return out;
  }
  function renderEntityDorks() {
    var box = $('od-rp-ent-out'); if (!box) return;
    if (!entityDorks.length) { box.innerHTML = '<div class="od-rp-empty">No dorks generated for the current selection.</div>'; return; }
    box.innerHTML = '<div class="od-rp-mx-summary"><strong>' + entityDorks.length + ' dork' + (entityDorks.length === 1 ? '' : 's') + '</strong> from ' + entityDorks.length + ' selected entit' + (entityDorks.length === 1 ? 'y' : 'ies') + '</div>' +
      entityDorks.map(function (r, i) {
        return '<div class="od-rp-mx-row od-rp-ent-dork" data-rp-ent-idx="' + i + '"><span class="od-rp-type od-rp-type-' + esc(r.type) + '">' + esc(TYPE_LABELS[r.type] || r.type) + '</span><span class="od-rp-target">' + esc(cut(r.value, 48)) + '</span><code class="od-rp-mx-dork">' + esc(r.dork) + '</code><div class="od-rp-mx-actions"><button type="button" class="btn btn-secondary btn-sm" data-rp-ent-out-act="copy" data-rp-ent-idx="' + i + '">Copy dork</button><button type="button" class="btn btn-secondary btn-sm" data-rp-ent-out-act="open" data-rp-ent-idx="' + i + '">Open</button></div></div>';
      }).join('');
  }
  function generateEntityDorksAction() {
    entityDorks = computeEntityDorks();
    window._odEntityDorks = { source: ($('od-rp-ent-source') || {}).value || 'active', templates: loadTemplates(), entities: entityDorks, generatedAt: nowIso() };
    renderEntityDorks();
    if (!entityDorks.length) setStatus('od-rp-ent-status', 'Select at least one entity first.', true);
    else setStatus('od-rp-ent-status', 'Generated ' + entityDorks.length + ' dork' + (entityDorks.length === 1 ? '' : 's') + ' from ' + entityDorks.length + ' selected entit' + (entityDorks.length === 1 ? 'y' : 'ies') + '.');
    return window._odEntityDorks;
  }
  function entityCopyText() { return (entityDorks.length ? entityDorks : computeEntityDorks()).map(function (r) { return r.dork; }).join('\n'); }
  window.odEntityDorksScan = scanEntities;
  window.odEntityDorksGenerate = generateEntityDorksAction;
  window.odEntityDorksState = function () { return window._odEntityDorks || null; };
  window.odEntityDorksCopyText = entityCopyText;

  /* ---------- panel build / wiring ---------- */
  function engineOptions(sel) { return ENGINES.map(function (e) { return '<option value="' + e[0] + '"' + (e[0] === sel ? ' selected' : '') + '>' + e[1] + '</option>'; }).join(''); }
  function riskOptions(sel) { return [['low', 'Low risk'], ['medium', 'Medium risk'], ['high', 'High risk']].map(function (r) { return '<option value="' + r[0] + '"' + (r[0] === sel ? ' selected' : '') + '>' + r[1] + '</option>'; }).join(''); }
  function typeOptions() { return TYPES.map(function (t) { return '<option value="' + t + '"' + (t === tplType ? ' selected' : '') + '>' + esc(TYPE_LABELS[t] || t) + '</option>'; }).join(''); }
  function buildPanel() {
    var card = $('od-hist-card'); if (!card || $('od-rp-panel')) return;
    var panel = document.createElement('div'); panel.id = 'od-rp-panel'; panel.className = 'od-rp';
    var tpl = loadTemplates();
    panel.innerHTML = '<div class="od-rp-head"><div><div class="od-rp-kicker">Dork workflows</div><h4>Recipes, batch matrix &amp; entity dorks</h4><p>Save operator fields as reusable recipes, combine targets × recipes/presets, or generate dorks straight from case and graph entities.</p></div></div>' +
      '<div class="od-rp-tabs" role="tablist" aria-label="Dork workflow sections">' +
      '<button type="button" class="od-rp-tab is-active" data-od-rp-tab="recipes" role="tab" aria-selected="true" aria-controls="od-rp-recipes">Recipes <span id="od-rp-recipe-count">0</span></button>' +
      '<button type="button" class="od-rp-tab" data-od-rp-tab="matrix" role="tab" aria-selected="false" aria-controls="od-rp-matrix">Batch matrix</button>' +
      '<button type="button" class="od-rp-tab" data-od-rp-tab="entities" role="tab" aria-selected="false" aria-controls="od-rp-entities">From case / graph</button>' +
      '</div>' +
      '<section id="od-rp-recipes" class="od-rp-pane" role="tabpanel">' +
      '<div class="od-rp-save"><input id="od-rp-name" type="text" placeholder="Recipe name…" aria-label="Recipe name" autocomplete="off"><input id="od-rp-tags" type="text" placeholder="Tags, comma separated" aria-label="Recipe tags" autocomplete="off"><select id="od-rp-risk" aria-label="Recipe risk">' + riskOptions('medium') + '</select><select id="od-rp-engine" aria-label="Recommended engine">' + engineOptions('google') + '</select><input id="od-rp-note" type="text" placeholder="Note (optional)" aria-label="Recipe note" autocomplete="off"><button type="button" class="btn btn-primary btn-sm" id="od-rp-save-btn">Save current as recipe</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-cancel-edit" hidden>Cancel edit</button></div>' +
      '<p id="od-rp-status" class="od-rp-status" role="status"></p>' +
      '<div class="od-rp-tools"><input id="od-rp-search" type="search" placeholder="Filter recipes…" aria-label="Filter recipes"><label class="od-rp-check"><input type="checkbox" id="od-rp-fav-only"> Favorites only</label><button type="button" class="btn btn-secondary btn-sm" id="od-rp-export">Export recipes</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-import-btn">Import recipes</button><input type="file" id="od-rp-file" accept=".json,application/json" hidden></div>' +
      '<div id="od-rp-list" class="od-rp-list" aria-live="polite"></div></section>' +
      '<section id="od-rp-matrix" class="od-rp-pane" role="tabpanel" hidden>' +
      '<div class="od-rp-row"><label class="od-rp-field od-rp-grow" for="od-rp-matrix-targets">Targets (one per line or comma separated)<textarea id="od-rp-matrix-targets" rows="4" placeholder="example.com&#10;example.org"></textarea></label><div class="od-rp-row-side"><button type="button" class="btn btn-secondary btn-sm" id="od-rp-matrix-loadbatch">Load batch list</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-matrix-cleartargets">Clear targets</button></div></div>' +
      '<div class="od-rp-row"><label class="od-rp-field od-rp-grow" for="od-rp-matrix-preset">Add a built-in preset column<select id="od-rp-matrix-preset"><option value="">Add built-in preset column…</option></select></label></div>' +
      '<div id="od-rp-matrix-cols" class="od-rp-cols"></div>' +
      '<div class="od-rp-row"><button type="button" class="btn btn-secondary btn-sm" id="od-rp-matrix-generate">Generate matrix</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-matrix-openall" disabled>Open all</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-matrix-copyall" disabled>Copy all URLs</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-matrix-csv" disabled>Export CSV</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-matrix-json" disabled>Export JSON</button></div>' +
      '<p id="od-rp-matrix-status" class="od-rp-status" role="status"></p><div id="od-rp-matrix-out" class="od-rp-mx-out" aria-live="polite"></div></section>' +
      '<section id="od-rp-entities" class="od-rp-pane" role="tabpanel" hidden>' +
      '<div class="od-rp-row"><label class="od-rp-field" for="od-rp-ent-source">Source<select id="od-rp-ent-source"><option value="active">Active case + graph</option><option value="graph">Graph only</option><option value="allcases">All cases + graph</option></select></label><button type="button" class="btn btn-secondary btn-sm" id="od-rp-ent-scan">Scan entities</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-ent-all">Select all</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-ent-none">Clear</button><input id="od-rp-ent-filter" type="search" placeholder="Filter entities…" aria-label="Filter entities" class="od-rp-ent-filter"><span id="od-rp-ent-count" class="od-rp-hint"></span></div>' +
      '<div id="od-rp-ent-list" class="od-rp-ent-list" aria-live="polite"></div>' +
      '<div class="od-rp-tpl"><h5>Editable dork template per entity type</h5><div class="od-rp-row"><label class="od-rp-field" for="od-rp-ent-tpl-type">Template type<select id="od-rp-ent-tpl-type">' + typeOptions() + '</select></label><button type="button" class="btn btn-secondary btn-sm" id="od-rp-ent-tpl-save">Save template</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-ent-tpl-reset">Reset type</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-ent-tpl-resetall">Reset all</button></div><textarea id="od-rp-ent-tpl-text" rows="2" aria-label="Entity dork template" placeholder="Use {v} for the entity value…">' + esc(tpl[tplType] || '') + '</textarea><p class="od-rp-hint">Use <code>{v}</code> for the entity value. Every generated dork uses the saved template for its own entity type.</p><p id="od-rp-ent-tpl-status" class="od-rp-status" role="status"></p></div>' +
      '<div class="od-rp-row"><button type="button" class="btn btn-secondary btn-sm" id="od-rp-ent-generate">Generate dorks</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-ent-openall">Open all</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-ent-copy">Copy dorks</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-ent-matrix">Send selected to batch matrix</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-ent-savecase">Save selected to case</button></div>' +
      '<p id="od-rp-ent-status" class="od-rp-status" role="status"></p><div id="od-rp-ent-out" class="od-rp-mx-out" aria-live="polite"></div></section>';
    var host = card.querySelector('.od-quick-history') || card;
    if (host && host.parentNode) host.parentNode.insertBefore(panel, host.nextSibling); else card.appendChild(panel);
    var savedTargets = ''; try { savedTargets = localStorage.getItem(MTK) || ''; } catch (e) {}
    var mt = $('od-rp-matrix-targets'); if (mt && savedTargets) mt.value = savedTargets;
  }
  function switchPane(name) {
    rpTab = name;
    var panel = $('od-rp-panel'); if (!panel) return;
    panel.querySelectorAll('[data-od-rp-tab]').forEach(function (b) {
      var on = b.getAttribute('data-od-rp-tab') === name;
      b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var panes = ['recipes', 'matrix', 'entities', 'parser'];
    panes.forEach(function (n) { var p = $('od-rp-' + n); if (p) p.hidden = n !== name; });
    if (name === 'recipes') renderRecipes();
    else if (name === 'matrix') { renderMatrixColumns(); renderMatrixResults(); }
    else if (name === 'entities') { if (!entityScanDone) scanEntities(); else renderEntities(); }
    else if (name === 'parser' && typeof window.odRenderDorkParser === 'function') window.odRenderDorkParser();
  }
  function syncTemplateEditor() {
    var sel = $('od-rp-ent-tpl-type'), ta = $('od-rp-ent-tpl-text'); if (!sel || !ta) return;
    tplType = sel.value || 'domain'; ta.value = loadTemplates()[tplType] || '';
    setStatus('od-rp-ent-tpl-status', '');
  }
  function saveTemplateEditor() {
    var ta = $('od-rp-ent-tpl-text'); if (!ta) return false;
    var txt = String(ta.value || '').trim().replace(/\s+/g, ' ');
    if (txt.indexOf('{v}') < 0) { setStatus('od-rp-ent-tpl-status', 'Template must contain {v} for the entity value.', true); return false; }
    var tpl = loadTemplates(); tpl[tplType] = txt.slice(0, 500); saveTemplates(tpl);
    setStatus('od-rp-ent-tpl-status', 'Saved template for ' + (TYPE_LABELS[tplType] || tplType) + '.');
    return true;
  }
  function selectedEntityValues() {
    return entities.filter(function (e) { return entitySelected[e.key]; }).map(function (e) { return e.value; });
  }
  function matrixOpenAll() {
    var last = window._odMatrixLast; if (!last || !last.results) return 0;
    var n = 0; last.results.forEach(function (r) { try { window.open(r.url, '_blank', 'noopener,noreferrer'); n++; } catch (e) {} });
    setStatus('od-rp-matrix-status', 'Opened ' + n + ' dork URL' + (n === 1 ? '' : 's') + ' in new tabs (allow pop-ups for this file if the browser blocks them).');
    return n;
  }
  function wirePanel() {
    var panel = $('od-rp-panel'); if (!panel) return;
    panel.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button') : null; if (!b) return;
      if (b.id === 'od-rp-save-btn') { saveCurrentRecipe(); return; }
      if (b.id === 'od-rp-cancel-edit') { resetRecipeForm(); setStatus('od-rp-status', 'Edit cancelled.'); return; }
      if (b.id === 'od-rp-export') { exportRecipes(); return; }
      if (b.id === 'od-rp-import-btn') { var fi = $('od-rp-file'); if (fi) fi.click(); return; }
      if (b.id === 'od-rp-matrix-generate') { generateMatrix(); return; }
      if (b.id === 'od-rp-matrix-openall') { matrixOpenAll(); return; }
      if (b.id === 'od-rp-matrix-copyall') { var txt = matrixCopyText(); copyText(txt).then(function (ok) { toast(ok ? 'Copied ' + (window._odMatrixLast ? window._odMatrixLast.results.length : 0) + ' URLs' : 'Copy failed', ok ? 'success' : 'warn'); }); return; }
      if (b.id === 'od-rp-matrix-csv') { exportMatrix('csv'); return; }
      if (b.id === 'od-rp-matrix-json') { exportMatrix('json'); return; }
      if (b.id === 'od-rp-matrix-loadbatch') { var ta = $('od-rp-matrix-targets'), bs = $('dork-batch-sites'); if (ta) ta.value = String(bs ? bs.value : '').trim(); setStatus('od-rp-matrix-status', 'Loaded targets from the batch list.'); return; }
      if (b.id === 'od-rp-matrix-cleartargets') { var ct = $('od-rp-matrix-targets'); if (ct) ct.value = ''; setStatus('od-rp-matrix-status', 'Targets cleared.'); return; }
      if (b.id === 'od-rp-ent-scan') { scanEntities(); return; }
      if (b.id === 'od-rp-ent-all') { entities.forEach(function (e) { entitySelected[e.key] = true; }); renderEntities(); return; }
      if (b.id === 'od-rp-ent-none') { entities.forEach(function (e) { entitySelected[e.key] = false; }); renderEntities(); return; }
      if (b.id === 'od-rp-ent-tpl-save') { saveTemplateEditor(); return; }
      if (b.id === 'od-rp-ent-tpl-reset') { var tp = loadTemplates(); tp[tplType] = DEFAULT_TPL[tplType] || DEFAULT_TPL.other; saveTemplates(tp); syncTemplateEditor(); setStatus('od-rp-ent-tpl-status', 'Reset template for ' + (TYPE_LABELS[tplType] || tplType) + '.'); return; }
      if (b.id === 'od-rp-ent-tpl-resetall') { saveTemplates({}); syncTemplateEditor(); setStatus('od-rp-ent-tpl-status', 'All entity templates reset to defaults.'); return; }
      if (b.id === 'od-rp-ent-generate') { generateEntityDorksAction(); return; }
      if (b.id === 'od-rp-ent-openall') { var gen = entityDorks.length ? entityDorks : computeEntityDorks(); gen.forEach(function (r) { try { window.open(r.url, '_blank', 'noopener,noreferrer'); } catch (e) {} }); setStatus('od-rp-ent-status', 'Opened ' + gen.length + ' dork URL' + (gen.length === 1 ? '' : 's') + ' in new tabs.'); return; }
      if (b.id === 'od-rp-ent-copy') { var et = entityDorks.length ? entityCopyText() : entityCopyText(); copyText(et).then(function (ok) { toast(ok ? 'Copied ' + (entityDorks.length || computeEntityDorks().length) + ' dorks' : 'Copy failed', ok ? 'success' : 'warn'); }); return; }
      if (b.id === 'od-rp-ent-matrix') { var vals = selectedEntityValues(), mta = $('od-rp-matrix-targets'); if (!vals.length) { setStatus('od-rp-ent-status', 'Select at least one entity first.', true); return; } if (mta) mta.value = vals.join('\n'); try { localStorage.setItem(MTK, vals.join('\n')); } catch (e) {} switchPane('matrix'); setStatus('od-rp-matrix-status', 'Loaded ' + vals.length + ' selected entit' + (vals.length === 1 ? 'y' : 'ies') + ' into matrix targets.'); return; }
      if (b.id === 'od-rp-ent-savecase') {
        var res = computeEntityDorks(); if (!res.length) { setStatus('od-rp-ent-status', 'Select at least one entity first.', true); return; }
        var lines = ['Generated dorks: ' + res.length, ''];
        res.forEach(function (r) { lines.push('[' + (TYPE_LABELS[r.type] || r.type) + '] ' + r.value + '\nDork: ' + r.dork + '\nURL: ' + r.url + '\n'); });
        var detail = lines.join('\n');
        var ok = false; try { ok = window.huginCaseCapture ? window.huginCaseCapture('Dork Generator', 'Dork set: ' + res.length + ' entit' + (res.length === 1 ? 'y' : 'ies'), detail, '', true) : false; } catch (e) { ok = false; }
        if (ok) { setStatus('od-rp-ent-status', 'Saved ' + res.length + ' dork' + (res.length === 1 ? '' : 's') + ' to the active case and evidence library.'); try { if (window.odOverviewRefresh) window.odOverviewRefresh(); if (window.odCaseInboxRefresh) window.odCaseInboxRefresh(); } catch (e) {} }
        else setStatus('od-rp-ent-status', 'Could not save dorks to a case.', true);
        return;
      }
      if (b.getAttribute('data-od-rp-tab')) { switchPane(b.getAttribute('data-od-rp-tab')); return; }
      var rpAct = b.getAttribute('data-rp-act'), rpId = b.getAttribute('data-rp-id');
      if (rpAct && rpId) {
        if (rpAct === 'apply') applyRecipe(rpId);
        else if (rpAct === 'fav') { toggleFavorite(rpId); setStatus('od-rp-status', 'Favorite updated.'); }
        else if (rpAct === 'dup') duplicateRecipe(rpId);
        else if (rpAct === 'edit') editRecipe(rpId);
        else if (rpAct === 'del') deleteRecipe(rpId);
        return;
      }
      var colRem = b.getAttribute('data-rp-col-remove');
      if (colRem) { matrixPresetCols = matrixPresetCols.filter(function (c) { return c.key !== colRem; }); delete matrixChecked.presets[colRem]; renderMatrixColumns(); return; }
      var mxAct = b.getAttribute('data-rp-mx-act'); if (mxAct) {
        var idx = Number(b.getAttribute('data-rp-mx-idx')), row = window._odMatrixLast && window._odMatrixLast.results && window._odMatrixLast.results[idx];
        if (row) { if (mxAct === 'open') { try { window.open(row.url, '_blank', 'noopener,noreferrer'); } catch (e) {} } else copyText(row.dork).then(function (ok) { toast(ok ? 'Dork copied' : 'Copy failed', ok ? 'success' : 'warn'); }); }
        return;
      }
      var eAct = b.getAttribute('data-rp-ent-out-act'); if (eAct) {
        var ei = Number(b.getAttribute('data-rp-ent-idx')), er = entityDorks[ei];
        if (er) { if (eAct === 'open') { try { window.open(er.url, '_blank', 'noopener,noreferrer'); } catch (e) {} } else copyText(er.dork).then(function (ok) { toast(ok ? 'Dork copied' : 'Copy failed', ok ? 'success' : 'warn'); }); }
      }
    });
    panel.addEventListener('change', function (ev) {
      var t = ev.target; if (!t) return;
      if (t.id === 'od-rp-file') { window.odRecipesImportFile(t); return; }
      if (t.id === 'od-rp-tpl-type') { syncTemplateEditor(); return; }
      if (t.id === 'od-rp-ent-tpl-type') { syncTemplateEditor(); return; }
      if (t.id === 'od-rp-matrix-preset') {
        var val = t.value; if (!val) return;
        var col = capturePresetColumn(val); t.value = '';
        if (col) { var key = 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5); col.key = key; matrixPresetCols.push(col); matrixChecked.presets[key] = true; renderMatrixColumns(); setStatus('od-rp-matrix-status', 'Added built-in preset "' + col.name + '" as a matrix column.'); }
        return;
      }
      if (t.getAttribute && t.getAttribute('data-rp-col-kind')) {
        var kind = t.getAttribute('data-rp-col-kind'), id = t.getAttribute('data-rp-col-id') || '';
        if (kind === 'current') matrixChecked.current = !!t.checked;
        else if (kind === 'recipe') matrixChecked.recipes[id] = !!t.checked;
        else if (kind === 'preset') matrixChecked.presets[id] = !!t.checked;
        return;
      }
      if (t.getAttribute && t.getAttribute('data-rp-ent-key')) { entitySelected[t.getAttribute('data-rp-ent-key')] = !!t.checked; var c = $('od-rp-ent-count'); if (c) c.textContent = entities.length + ' found · ' + Object.keys(entitySelected).filter(function (k) { return entitySelected[k]; }).length + ' selected'; return; }
      if (t.id === 'od-rp-fav-only') { renderRecipes(); return; }
      if (t.id === 'od-rp-ent-source') { scanEntities(); return; }
    });
    panel.addEventListener('input', function (ev) {
      var t = ev.target; if (!t) return;
      if (t.id === 'od-rp-search') renderRecipes();
      else if (t.id === 'od-rp-ent-filter') renderEntities();
      else if (t.id === 'od-rp-matrix-targets') { try { localStorage.setItem(MTK, t.value); } catch (e) {} }
    });
  }
  window.odOpenDorkRecipes = function (tab) {
    var li = document.querySelector('li[data-key="tab-gen"]') || document.querySelector('#tab-list li');
    if (li && !document.getElementById('generator-tab').classList.contains('active')) li.click();
    var card = $('od-hist-card');
    try { if (window.odHubShowCard) window.odHubShowCard('od-hist-card'); } catch (e) {}
    if (card) { card.open = true; try { card.scrollIntoView({ block: 'center' }); } catch (e) {} }
    switchPane(tab || 'recipes');
    return true;
  };
  function boot() {
    buildPanel(); wirePanel(); renderRecipes(); renderMatrixColumns();
    var saved = ''; try { saved = localStorage.getItem(MTK) || ''; } catch (e) {}
    var mt = $('od-rp-matrix-targets'); if (mt && saved) mt.value = saved;
    syncTemplateEditor();
    setStatus('od-rp-status', 'Recipes store operator fields; target fields (site/batch) stay unchanged when applied.');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 360); });
  else setTimeout(boot, 360);
})();
