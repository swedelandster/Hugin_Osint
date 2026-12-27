/* v9.734: Workflow helpers - correlation, watch hits, import profiles, quick timeline. */
(function () {
  'use strict';
  var M = window.odMega; if (!M) return;
  var $ = M.$, esc = M.esc;
  var PROFILE_KEY = 'hugin_import_profiles_v1';

  function profiles() { var d = M.read(PROFILE_KEY, { items: [] }); return Array.isArray(d.items) ? d.items : []; }
  function saveProfiles(items) { M.write(PROFILE_KEY, { items: items.slice(0, 50), updatedAt: M.nowIso() }); }

  function renderOverlaps() {
    var box = $('od-wf-overlaps'); if (!box) return;
    var rows = M.correlateCases({ minCases: 2 });
    if (!rows.length) { box.innerHTML = '<div class="od-mega-note">No shared indicators across cases yet.</div>'; return; }
    box.innerHTML = '<div class="od-mega-note"><b>' + rows.length + '</b> shared indicator(s) across cases. Open or link related cases.</div>' +
      rows.slice(0, 40).map(function (r, idx) {
        var caseBtns = r.cases.slice(0,4).map(function(c){ return '<button type="button" class="od-mega-btn" data-wf-open-case="'+esc(c.id)+'">'+esc(c.title)+'</button>'; }).join('');
        var linkBtn = r.cases.length>1 ? '<button type="button" class="od-mega-btn" data-wf-link-cases="'+idx+'">Link cases</button>' : '';
        return '<div class="od-mega-row"><strong>' + esc(r.value) + '</strong> <span class="od-mega-chip kw">' + esc(r.type) + '</span> <span class="meta">in ' + r.count + ' cases: ' + esc(r.cases.map(function (c) { return c.title; }).join(', ')) + '</span><div class="od-mega-btns" style="margin-top:4px;flex-wrap:wrap">'+caseBtns+linkBtn+'</div></div>';
      }).join('');
    box.querySelectorAll('[data-wf-open-case]').forEach(function(b){ b.addEventListener('click', function(){ var id=b.getAttribute('data-wf-open-case'); if(window.huginCaseSetActive) window.huginCaseSetActive(id); M.toast('Case opened','success'); }); });
    box.querySelectorAll('[data-wf-link-cases]').forEach(function(b){ b.addEventListener('click', function(){ var i=+b.getAttribute('data-wf-link-cases'); var r=rows[i]; if(!r||r.cases.length<2) return; if(window.huginCaseSetActive) window.huginCaseSetActive(r.cases[0].id); var linked=0; for(var k=1;k<r.cases.length;k++){ if(window.huginCaseLinkAdd) { var res=window.huginCaseLinkAdd(r.cases[k].id, 'Shared indicator: '+r.value); if(res) linked++; } }
      M.toast(linked ? ('Linked '+linked+' case(s)') : 'Cases already linked or unavailable','success'); renderOverlaps(); }); });
  }

  function renderWatchHits() {
    var box = $('od-wf-watch'); if (!box) return;
    var list = M.read('od_watchlist_v1', []);
    list = Array.isArray(list) ? list.filter(function (w) { return w && (w.state === 'changed' || (w.newEntries && w.newEntries.length)); }).slice(0, 20) : [];
    if (!list.length) { box.innerHTML = '<div class="od-mega-note">No changed watch items right now.</div>'; return; }
    box.innerHTML = list.map(function (w) {
      var title = String(w.query || w.url || 'Watch').slice(0, 120);
      var when = w.lastCheckedAt || w.updatedAt || '';
      var detail = w.kind === 'feed' ? ((w.newEntries || []).length + ' new feed entr' + (((w.newEntries||[]).length===1)?'y':'ies')) : (w.state || 'changed');
      return '<div class="od-mega-row"><strong>' + esc(title) + '</strong> <span class="od-mega-chip ' + (w.state==='changed'?'flag':'ok') + '">' + esc(detail) + '</span> <span class="meta">' + esc(when) + (w.caseId ? ' · case capture on' : '') + '</span>' +
        '<div class="od-mega-btns" style="margin-top:4px"><button type="button" class="od-mega-btn" data-wf-promote="' + esc(w.id || '') + '">Promote to case note</button></div></div>';
    }).join('');
    box.querySelectorAll('[data-wf-promote]').forEach(function (b) {
      b.addEventListener('click', async function () {
        var id = b.getAttribute('data-wf-promote');
        var w = (M.read('od_watchlist_v1', []) || []).find(function (x) { return x && x.id === id; });
        if (!w) return;
        var text = 'Watch hit promoted\nWatch: ' + (w.query||w.url||'') + '\nWhen: ' + (w.lastCheckedAt||w.updatedAt||M.nowIso()) + '\nState: ' + (w.state||'') + '\nURL: ' + (w.query||w.url||'');
        try { if (window.huginCaseNoteAdd) window.huginCaseNoteAdd(text); } catch (e) {}
        try { if (window.huginEvidenceSave) await window.huginEvidenceSave({ title: 'Watch hit: ' + String(w.query||w.url||'').slice(0,80), tool: 'Watchlist', text: text, kind: 'watch-hit', tags:['watch','hit'], caseId: M.activeCaseId() }); } catch(e) {}
        try { await M.addIndicators([{ type: /^https?:/i.test(String(w.query||'')) ? 'url' : 'other', value: String(w.query||w.url||'').slice(0,300), title: 'Watch hit: ' + String(w.query||w.url||'').slice(0,120), summary: text }], { source: 'Watchlist', tag: 'watch-hit', title: 'Watch hits' }); } catch(e) {}
        M.toast('Watch hit promoted to case note/evidence/finding', 'success');
      });
    });
  }

  function renderTimeline() {
    var box = $('od-wf-timeline'); if (!box) return;
    var q = String((($('od-wf-filter')||{}).value||'')).toLowerCase().trim();
    var src = String((($('od-wf-source')||{}).value||'all'));
    var c = M.activeCase();
    if (!c) { box.innerHTML = '<div class="od-mega-note">No active case.</div>'; return; }
    var rows = [];
    (Array.isArray(c.findings)?c.findings:[]).forEach(function (f) { rows.push({ at: f.createdAt||f.addedAt||f.date||'', kind: 'finding', source: f.source||'', text: (f.title||f.value||'Finding') }); });
    (Array.isArray(c.notes)?c.notes:[]).forEach(function (n) { rows.push({ at: n.createdAt||n.at||'', kind: 'note', source: 'note', text: String(n.text||'').slice(0,120) }); });
    (Array.isArray(c.custody)?c.custody:[]).forEach(function (e) { rows.push({ at: e.at||e.ts||'', kind: 'custody', source: e.action||'', text: String(e.detail||e.action||'Custody') }); });
    (Array.isArray(c.links)?c.links:[]).forEach(function (l) { rows.push({ at: l.createdAt||l.at||'', kind: 'link', source: 'link', text: (l.title||l.url||'Link') }); });
    rows = rows.filter(function (r) {
      if (src !== 'all' && r.kind !== src) return false;
      if (q && (r.text+' '+r.source+' '+r.kind).toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).sort(function (a,b) { return String(b.at).localeCompare(String(a.at)); }).slice(0, 40);
    if (!rows.length) { box.innerHTML = '<div class="od-mega-note">No timeline entries match the filter.</div>'; return; }
    box.innerHTML = rows.map(function (r) {
      return '<div class="od-mega-row"><span class="od-mega-chip">' + esc(r.kind) + '</span> <strong>' + esc(String(r.text).slice(0,90)) + '</strong> <span class="meta">' + esc(r.at) + (r.source?' · '+esc(r.source):'') + '</span></div>';
    }).join('');
  }

  function renderProfiles() {
    var box = $('od-wf-profiles'); if (!box) return;
    var items = profiles();
    if (!items.length) { box.innerHTML = '<div class="od-mega-note">No saved import profiles yet. Save the current Finance/Comms field mapping as a named profile.</div>'; return; }
    box.innerHTML = items.map(function (p) {
      return '<div class="od-mega-row"><strong>' + esc(p.name) + '</strong> <span class="od-mega-chip kw">' + esc(p.kind) + '</span> <span class="meta">' + esc(p.updatedAt||'') + '</span>' +
        '<div class="od-mega-btns" style="margin-top:4px"><button type="button" class="od-mega-btn" data-wf-prof-load="' + esc(p.id) + '">Load</button><button type="button" class="od-mega-btn danger" data-wf-prof-del="' + esc(p.id) + '">Delete</button></div></div>';
    }).join('');
    box.querySelectorAll('[data-wf-prof-load]').forEach(function (b) { b.addEventListener('click', function () { loadProfile(b.getAttribute('data-wf-prof-load')); }); });
    box.querySelectorAll('[data-wf-prof-del]').forEach(function (b) { b.addEventListener('click', function () { var id=b.getAttribute('data-wf-prof-del'); saveProfiles(profiles().filter(function(x){return x.id!==id;})); renderProfiles(); }); });
  }
  function saveCurrentProfile() {
    var kind = String((($('od-wf-prof-kind')||{}).value)||'finance');
    var name = String((($('od-wf-prof-name')||{}).value||'')).trim();
    if (!name) { M.status('od-wf-status','Give the profile a name.',true); return; }
    var data = {};
    if (kind === 'finance') {
      data = { watchlist: (($('od-fin-watch')||{}).value||''), platform: (($('od-fin-source')||{}).value||'') };
    } else {
      data = { platform: (($('od-comms-platform')||{}).value||''), keywords: (($('od-comms-keys')||{}).value||'') };
    }
    var items = profiles().filter(function (p) { return !(p.name.toLowerCase()===name.toLowerCase() && p.kind===kind); });
    items.unshift({ id: M.uid('prof'), name: name, kind: kind, data: data, updatedAt: M.nowIso() });
    saveProfiles(items); renderProfiles();
    M.status('od-wf-status', 'Saved ' + kind + ' profile "' + name + '".');
  }
  function loadProfile(id) {
    var p = profiles().find(function (x) { return x.id === id; }); if (!p) return;
    if (p.kind === 'finance') {
      if ($('od-fin-watch')) $('od-fin-watch').value = (p.data && p.data.watchlist) || '';
    } else {
      if ($('od-comms-platform')) $('od-comms-platform').value = (p.data && p.data.platform) || 'auto';
      if ($('od-comms-keys')) $('od-comms-keys').value = (p.data && p.data.keywords) || '';
    }
    M.status('od-wf-status', 'Loaded profile "' + p.name + '".');
  }

  function renderGraphDupes() {
    var box = $('od-wf-graph'); if (!box) return;
    var g = M.graphState(); var nodes = Array.isArray(g.nodes)?g.nodes:[];
    var map = {};
    nodes.forEach(function(n){ var name=String(n.name||'').trim().toLowerCase(); var type=String(n.type||'other').toLowerCase(); if(!name) return; var k=type+'|'+name; (map[k]=map[k]||[]).push(n); });
    var dupes = Object.keys(map).map(function(k){ return map[k]; }).filter(function(a){ return a.length>1; }).sort(function(a,b){ return b.length-a.length; });
    if (!dupes.length) { box.innerHTML = '<div class="od-mega-note">No duplicate graph nodes found.</div>'; return; }
    box.innerHTML = '<div class="od-mega-note"><b>'+dupes.length+'</b> duplicate node group(s).</div>' + dupes.slice(0,30).map(function(group, idx){
      var n=group[0]; return '<div class="od-mega-row"><strong>'+esc(n.name)+'</strong> <span class="od-mega-chip kw">'+esc(n.type||'other')+'</span> <span class="meta">'+group.length+' nodes</span><div class="od-mega-btns" style="margin-top:4px"><button type="button" class="od-mega-btn" data-wf-merge="'+idx+'">Merge group</button></div></div>';
    }).join('');
    box.querySelectorAll('[data-wf-merge]').forEach(function(b){ b.addEventListener('click', function(){ var i=+b.getAttribute('data-wf-merge'); mergeGraphGroup(dupes[i]); }); });
  }
  function mergeGraphGroup(group) {
    if (!group || group.length < 2) return;
    var g = M.graphState(); var nodes = Array.isArray(g.nodes)?g.nodes.slice():[]; var edges = Array.isArray(g.edges)?g.edges.slice():[];
    var keep = group[0]; var dropIds = {}; for (var i=1;i<group.length;i++) dropIds[group[i].id]=keep.id;
    nodes = nodes.filter(function(n){ return !dropIds[n.id]; });
    edges = edges.map(function(e){ var ee=Object.assign({},e); if(dropIds[ee.from]) ee.from=dropIds[ee.from]; if(dropIds[ee.to]) ee.to=dropIds[ee.to]; return ee; }).filter(function(e){ return e.from && e.to && e.from !== e.to; });
    var seen={}; edges = edges.filter(function(e){ var k=(e.from||'')+'|'+(e.to||'')+'|'+(e.label||''); if(seen[k]) return false; seen[k]=1; return true; });
    M.write('hugin_entity_graph_v1', { version:1, nodes:nodes, edges:edges, updatedAt:M.nowIso() });
    try { if(window.huginERRender) window.huginERRender(); } catch(e) {}
    M.toast('Merged duplicate graph nodes', 'success'); renderGraphDupes();
  }

  async function exportBundle() {
    var c = M.activeCase(); if (!c) { M.status('od-wf-status','No active case to export.',true); return; }
    var payload = { type:'hugin-case-bundle', version:1, exportedAt:M.nowIso(), case:c, graph:M.graphState(), evidence:M.evidenceList() };
    var json = JSON.stringify(payload, null, 2);
    var hash = await M.sha256Hex(json);
    var manifest = { type:'hugin-bundle-manifest', version:1, exportedAt:payload.exportedAt, caseId:c.id, caseTitle:M.caseTitle(c), sha256:hash, bytes: json.length };
    M.download('hugin-case-bundle-'+(c.id||'case')+'.json', json, 'application/json');
    M.download('hugin-case-bundle-'+(c.id||'case')+'.manifest.json', JSON.stringify(manifest,null,2), 'application/json');
    M.status('od-wf-status','Bundle exported (JSON + manifest). SHA-256: '+hash.slice(0,16)+'…');
  }

  function init() {
    var card = M.addCard('case-tab', {
      id: 'od-workflow-card', title: 'Case workflow', badge: 'OVERVIEW',
      sub: 'One place for cross-case correlation, watch hits, quick timeline filter, import profiles, graph dedupe and bundle export. Local-only.',
      open: false,
      html: '<div class="od-mega-grid3">' +
        '<div><div class="od-mega-lbl">Cross-case overlaps</div><div class="od-mega-btns"><button type="button" class="od-mega-btn primary" id="od-wf-scan">Scan overlaps</button></div><div id="od-wf-overlaps" class="od-mega-list"></div></div>' +
        '<div><div class="od-mega-lbl">Watch hits</div><div class="od-mega-btns"><button type="button" class="od-mega-btn" id="od-wf-watch-refresh">Refresh watch hits</button></div><div id="od-wf-watch" class="od-mega-list"></div></div>' +
        '<div><div class="od-mega-lbl">Import profiles (Finance/Comms)</div><div class="od-mega-inline" style="gap:6px;flex-wrap:wrap"><select id="od-wf-prof-kind" aria-label="Import profile type" style="max-width:140px"><option value="finance">Finance</option><option value="comms">Comms</option></select><input id="od-wf-prof-name" type="text" aria-label="Import profile name" placeholder="Profile name" style="max-width:180px" /><button type="button" class="od-mega-btn" id="od-wf-prof-save">Save profile</button></div><div id="od-wf-profiles" class="od-mega-list"></div></div>' +
        '</div>' +
        '<div class="od-mega-grid" style="margin-top:10px"><div><div class="od-mega-lbl">Graph duplicates</div><div class="od-mega-btns"><button type="button" class="od-mega-btn" id="od-wf-graph-scan">Find duplicates</button></div><div id="od-wf-graph" class="od-mega-list"></div></div>' +
        '<div><div class="od-mega-lbl">Case bundle export</div><div class="od-mega-btns"><button type="button" class="od-mega-btn" id="od-wf-bundle">Export case bundle + manifest</button></div><div class="od-mega-note">Exports active case, graph and evidence as JSON with a SHA-256 manifest.</div></div></div>' +
        '<div class="od-mega-lbl" style="margin-top:10px">Quick case timeline</div><div class="od-mega-inline" style="gap:6px;flex-wrap:wrap"><select id="od-wf-source" aria-label="Timeline entry type filter" style="max-width:160px"><option value="all">All types</option><option value="finding">Findings</option><option value="note">Notes</option><option value="custody">Custody</option><option value="link">Links</option></select><input id="od-wf-filter" type="text" aria-label="Filter timeline" placeholder="Filter text/source…" style="max-width:220px" /><button type="button" class="od-mega-btn" id="od-wf-timeline-run">Refresh timeline</button></div>' +
        '<div class="od-mega-status" id="od-wf-status" role="status" aria-live="polite">Ready.</div><div id="od-wf-timeline" class="od-mega-list"></div>'
    });
    if (!card) return;
    $('od-wf-scan').addEventListener('click', renderOverlaps);
    $('od-wf-watch-refresh').addEventListener('click', renderWatchHits);
    $('od-wf-prof-save').addEventListener('click', saveCurrentProfile);
    $('od-wf-timeline-run').addEventListener('click', renderTimeline);
    $('od-wf-graph-scan').addEventListener('click', renderGraphDupes);
    $('od-wf-bundle').addEventListener('click', exportBundle);
    $('od-wf-filter').addEventListener('keydown', function (e) { if (e.key === 'Enter') renderTimeline(); });
    renderProfiles();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
