/* v9.720: user-defined playbooks with steps, URL templates, dork fields, ordering and JSON export/import. */
(function () {
  'use strict';
  var KEY = 'hugin_custom_playbooks_v1';
  var ENGINES = ['', 'google', 'bing', 'duckduckgo', 'yandex', 'github', 'crtsh', 'shodan', 'securitytrails', 'urlscan', 'virustotal', 'wayback', 'hibp', 'emailrep', 'gravatar', 'abuseipdb', 'ipinfo', 'otx', 'greynoise', 'opencorporates', 'opensanctions', 'gleif', 'courtlistener', 'edgar', 'aleph'];
  var editingId = null, draftSteps = [];
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nowIso() { return new Date().toISOString(); }
  function uid() { return 'cp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6); }
  function status(msg, bad) { var el = $('od-cpb-status'); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function normalizeStep(s) {
    s = s && typeof s === 'object' ? s : {};
    return { t: String(s.t != null ? s.t : (s.title || '')).trim().slice(0, 120), u: String(s.u != null ? s.u : (s.url || '')).trim().slice(0, 500), engine: String(s.engine || '').trim().slice(0, 40), dork: String(s.dork || '').trim().slice(0, 500), strip: !!s.strip };
  }
  function normalizeList(raw) {
    var arr = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.playbooks) ? raw.playbooks : []);
    var out = [];
    arr.forEach(function (cp) {
      if (!cp || typeof cp !== 'object') return;
      var label = String(cp.label || cp.name || '').trim().replace(/\s+/g, ' ').slice(0, 80); if (!label) return;
      var steps = (Array.isArray(cp.steps) ? cp.steps : []).map(normalizeStep).filter(function (s) { return s.t || s.u || s.engine || s.dork; }).slice(0, 30);
      if (!steps.length) return;
      var id = String(cp.id || uid()).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60) || uid();
      out.push({ id: id, label: label, steps: steps, createdAt: cp.createdAt || nowIso(), updatedAt: cp.updatedAt || nowIso() });
    });
    return out.slice(0, 100);
  }
  function loadList() { return normalizeList(read(KEY, [])); }
  function saveList(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 100))); } catch (e) {} }
  function engineOptions(sel) {
    return ENGINES.map(function (e) { return '<option value="' + e + '"' + (e === (sel || '') ? ' selected' : '') + '>' + (e || 'No engine (URL only)') + '</option>'; }).join('');
  }
  function renderSteps() {
    var box = $('od-cpb-steps'); if (!box) return;
    if (!draftSteps.length) draftSteps.push({ t: '', u: '', engine: '', dork: '' });
    box.innerHTML = draftSteps.map(function (s, i) {
      return '<div class="od-cpb-step" data-cpb-step="' + i + '"><div class="od-cpb-step-head"><strong>Step ' + (i + 1) + '</strong><div class="od-cpb-step-tools">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-cpb-move="up" data-cpb-idx="' + i + '" aria-label="Move step up">↑</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-cpb-move="down" data-cpb-idx="' + i + '" aria-label="Move step down">↓</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-cpb-remove="' + i + '" aria-label="Remove step">✕</button></div></div>' +
        '<div class="od-cpb-grid"><label>Title<input type="text" data-cpb-f="t" value="' + esc(s.t) + '" placeholder="Step title"/></label>' +
        '<label>URL template<input type="text" data-cpb-f="u" value="' + esc(s.u) + '" placeholder="https://example.com/{v}"/></label>' +
        '<label>Engine<select data-cpb-f="engine">' + engineOptions(s.engine) + '</select></label>' +
        '<label>Dork (optional)<input type="text" data-cpb-f="dork" value="' + esc(s.dork) + '" placeholder=\'"{v}" filetype:pdf\'/></label></div></div>';
    }).join('');
  }
  function readStepDom() {
    var box = $('od-cpb-steps'); if (!box) return [];
    return Array.prototype.map.call(box.querySelectorAll('.od-cpb-step'), function (row) {
      var o = {};
      row.querySelectorAll('[data-cpb-f]').forEach(function (el) { o[el.getAttribute('data-cpb-f')] = String(el.value || ''); });
      return normalizeStep(o);
    });
  }
  function resetForm() {
    editingId = null; draftSteps = [{ t: '', u: '', engine: '', dork: '' }];
    var n = $('od-cpb-name'); if (n) n.value = '';
    var save = $('od-cpb-save'); if (save) save.textContent = 'Save playbook';
    var cancel = $('od-cpb-cancel'); if (cancel) cancel.hidden = true;
    renderSteps();
  }
  function renderList() {
    var list = loadList(), cnt = $('od-cpb-count'); if (cnt) cnt.textContent = String(list.length);
    var box = $('od-cpb-list'); if (!box) return;
    if (!list.length) { box.innerHTML = '<div class="od-cpb-empty">No custom playbooks yet. Add a name and at least one step above, then press Save playbook. Custom playbooks appear in the target-type dropdown and run like the built-in playbooks.</div>'; return; }
    box.innerHTML = list.map(function (cp) {
      return '<div class="od-cpb-item" data-cpb-item="' + esc(cp.id) + '"><div class="od-cpb-item-head"><strong>' + esc(cp.label) + '</strong><span class="od-cpb-pill">' + cp.steps.length + ' step' + (cp.steps.length === 1 ? '' : 's') + '</span></div>' +
        '<div class="od-cpb-item-steps">' + cp.steps.map(function (s, i) { return (i + 1) + '. ' + esc(s.t || '(untitled)'); }).join(' · ') + '</div>' +
        '<div class="od-cpb-item-actions"><button type="button" class="btn btn-secondary btn-sm" data-cpb-act="select" data-cpb-id="' + esc(cp.id) + '">Select</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-cpb-act="edit" data-cpb-id="' + esc(cp.id) + '">Edit</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-cpb-act="del" data-cpb-id="' + esc(cp.id) + '">Delete</button></div></div>';
    }).join('');
  }
  function syncTypes() { try { if (typeof window.huginPlaybookSyncTypes === 'function') window.huginPlaybookSyncTypes(); } catch (e) {} }
  function savePlaybook() {
    var nameEl = $('od-cpb-name'); var label = String(nameEl ? nameEl.value : '').trim().replace(/\s+/g, ' ').slice(0, 80);
    if (!label) { status('Enter a playbook name first.', true); if (nameEl) nameEl.focus(); return null; }
    var steps = readStepDom().filter(function (s) { return s.t || s.u || s.engine || s.dork; });
    steps.forEach(function (s) { if (!s.t) s.t = s.u ? ('Open ' + s.u.replace(/^https?:\/\//i, '').slice(0, 60)) : ((s.engine || 'Search') + (s.dork ? ': ' + s.dork.slice(0, 40) : ' target')); });
    if (!steps.length) { status('Add at least one step with a title, URL template, engine or dork.', true); return null; }
    var list = loadList(), dup = list.find(function (cp) { return cp.label.toLowerCase() === label.toLowerCase() && cp.id !== editingId; });
    if (dup) { status('A custom playbook with this name already exists.', true); return null; }
    var now = nowIso(), rec, wasEdit = !!editingId;
    if (editingId) {
      rec = list.find(function (cp) { return cp.id === editingId; });
      if (!rec) { editingId = null; return savePlaybook(); }
      rec.label = label; rec.steps = steps; rec.updatedAt = now;
    } else {
      rec = { id: uid(), label: label, steps: steps, createdAt: now, updatedAt: now };
      list.unshift(rec);
    }
    saveList(list); syncTypes(); renderList(); resetForm();
    status((wasEdit ? 'Updated' : 'Saved') + ' custom playbook: ' + label + ' (' + steps.length + ' step' + (steps.length === 1 ? '' : 's') + ')');
    toast((wasEdit ? 'Playbook updated: ' : 'Custom playbook saved: ') + label, 'success');
    return rec;
  }
  function editPlaybook(id) {
    var cp = loadList().find(function (x) { return x.id === id; }); if (!cp) return false;
    editingId = id; draftSteps = cp.steps.map(function (s) { return normalizeStep(s); });
    var n = $('od-cpb-name'); if (n) n.value = cp.label;
    var save = $('od-cpb-save'); if (save) save.textContent = 'Update playbook';
    var cancel = $('od-cpb-cancel'); if (cancel) cancel.hidden = false;
    renderSteps(); status('Editing "' + cp.label + '" — change steps or order, then press Update playbook.'); return true;
  }
  async function deletePlaybook(id) {
    var list = loadList(), cp = list.find(function (x) { return x.id === id; }); if (!cp) return false;
    var ok = false; try { ok = window.odAsk ? await window.odAsk('Delete custom playbook "' + cp.label + '"?', { danger: true, title: 'Delete playbook' }) : window.confirm('Delete custom playbook "' + cp.label + '"?'); } catch (e) { ok = false; }
    if (!ok) return false;
    saveList(loadList().filter(function (x) { return x.id !== id; }));
    if (editingId === id) resetForm();
    syncTypes(); renderList(); status('Deleted custom playbook: ' + cp.label); return true;
  }
  function exportPlaybooks() {
    var list = loadList(), pack = { type: 'hugin-custom-playbooks', version: 1, exportedAt: nowIso(), playbooks: list };
    try {
      var blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'hugin-custom-playbooks.json'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) {} }, 1500);
      status('Exported ' + list.length + ' custom playbook' + (list.length === 1 ? '' : 's'));
    } catch (e) { status('Export failed', true); }
    return pack;
  }
  function importPlaybooks(obj) {
    var incoming = normalizeList(obj);
    if (!incoming.length) { status('No valid playbooks in that file.', true); return 0; }
    var list = loadList(), names = {}; list.forEach(function (cp) { names[cp.label.toLowerCase()] = 1; });
    var added = 0, skipped = 0, now = nowIso();
    incoming.forEach(function (cp) {
      if (names[cp.label.toLowerCase()]) { skipped++; return; }
      cp.id = uid(); cp.createdAt = now; cp.updatedAt = now; list.unshift(cp); names[cp.label.toLowerCase()] = 1; added++;
    });
    saveList(list); syncTypes(); renderList();
    status('Imported ' + added + ' playbook' + (added === 1 ? '' : 's') + (skipped ? ' · skipped ' + skipped + ' duplicate(s)' : ''));
    toast('Imported ' + added + ' custom playbook' + (added === 1 ? '' : 's'), 'success');
    return added;
  }
  window.odCustomPlaybooksList = loadList;
  window.odCustomPlaybooksExport = exportPlaybooks;
  window.odCustomPlaybooksImportData = importPlaybooks;
  window.odCustomPlaybooksImportFile = function (input) {
    var f = input && input.files && input.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () { try { importPlaybooks(JSON.parse(String(r.result || ''))); } catch (e) { status('Not a valid playbook file.', true); } input.value = ''; };
    r.readAsText(f);
  };

  function build() {
    var card = $('od-pb-card'); if (!card) return false;
    if ($('od-cpb-manager')) return true;
    var body = card.querySelector('.od-wf-body') || card;
    var det = document.createElement('details'); det.id = 'od-cpb-manager'; det.className = 'od-cpb';
    det.innerHTML = '<summary>Custom playbooks <span id="od-cpb-count" class="od-cpb-count">0</span></summary>' +
      '<div class="od-cpb-body"><div class="od-cpb-form"><label class="od-cpb-name" for="od-cpb-name">Playbook name<input id="od-cpb-name" type="text" placeholder="e.g. Domain due diligence" autocomplete="off"/></label>' +
      '<div id="od-cpb-steps" class="od-cpb-steps"></div>' +
      '<div class="od-cpb-form-actions"><button type="button" class="btn btn-secondary btn-sm" id="od-cpb-addstep">Add step</button><button type="button" class="btn btn-secondary btn-sm" id="od-cpb-save">Save playbook</button><button type="button" class="btn btn-secondary btn-sm" id="od-cpb-cancel" hidden>Cancel edit</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="od-cpb-export">Export JSON</button><button type="button" class="btn btn-secondary btn-sm" id="od-cpb-import-btn">Import JSON</button><input type="file" id="od-cpb-file" accept=".json,application/json" hidden/></div>' +
      '<p id="od-cpb-status" class="od-small-status" role="status">Custom steps support clickable URLs with {v}, or search-engine + dork fields where {v} is replaced by the target.</p></div>' +
      '<div id="od-cpb-list" class="od-cpb-list" aria-live="polite"></div></div>';
    body.appendChild(det);
    det.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button') : null; if (!b) return;
      if (b.id === 'od-cpb-addstep') { draftSteps = readStepDom(); draftSteps.push({ t: '', u: '', engine: '', dork: '' }); renderSteps(); return; }
      if (b.id === 'od-cpb-save') { savePlaybook(); return; }
      if (b.id === 'od-cpb-cancel') { resetForm(); status('Edit cancelled.'); return; }
      if (b.id === 'od-cpb-export') { exportPlaybooks(); return; }
      if (b.id === 'od-cpb-import-btn') { var fi = $('od-cpb-file'); if (fi) fi.click(); return; }
      var act = b.getAttribute('data-cpb-act'), id = b.getAttribute('data-cpb-id');
      if (act && id) {
        if (act === 'edit') editPlaybook(id);
        else if (act === 'del') deletePlaybook(id);
        else if (act === 'select') { var sel = $('od-pb-type'); if (sel) { sel.value = 'custom_' + id; sel.dispatchEvent(new Event('change', { bubbles: true })); } status('Selected playbook in the target-type dropdown above.'); var target = $('od-pb-target'); if (target) try { target.focus(); } catch (e) {} }
        return;
      }
      var rm = b.getAttribute('data-cpb-remove'); if (rm != null) { draftSteps = readStepDom(); draftSteps.splice(Number(rm), 1); if (!draftSteps.length) draftSteps.push({ t: '', u: '', engine: '', dork: '' }); renderSteps(); return; }
      var mv = b.getAttribute('data-cpb-move'); if (mv) {
        var idx = Number(b.getAttribute('data-cpb-idx')); draftSteps = readStepDom(); var to = mv === 'up' ? idx - 1 : idx + 1;
        if (to >= 0 && to < draftSteps.length) { var tmp = draftSteps[idx]; draftSteps[idx] = draftSteps[to]; draftSteps[to] = tmp; renderSteps(); }
      }
    });
    det.addEventListener('change', function (ev) {
      if (ev.target && ev.target.id === 'od-cpb-file') window.odCustomPlaybooksImportFile(ev.target);
    });
    det.addEventListener('input', function (ev) {
      var row = ev.target && ev.target.closest ? ev.target.closest('.od-cpb-step') : null; if (!row) return;
      var i = Number(row.getAttribute('data-cpb-step')); if (!draftSteps[i]) return;
      var f = ev.target.getAttribute('data-cpb-f'); if (f) draftSteps[i][f] = String(ev.target.value || '');
    });
    return true;
  }
  var tries = 0;
  function boot() {
    if (build()) { renderList(); resetForm(); syncTypes(); return; }
    if (tries++ < 30) setTimeout(boot, 200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
