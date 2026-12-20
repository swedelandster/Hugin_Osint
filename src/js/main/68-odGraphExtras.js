/* v9.721: Graph edge provenance and graph analytics (degree, betweenness, communities). */
(function () {
  'use strict';
  var GK = 'hugin_entity_graph_v1';
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function readGraph() {
    try {
      var d = JSON.parse(localStorage.getItem(GK) || '{}') || {};
      return { nodes: Array.isArray(d.nodes) ? d.nodes.filter(function (n) { return n && n.id && n.name; }) : [], edges: Array.isArray(d.edges) ? d.edges.filter(function (e) { return e && e.from && e.to; }) : [], raw: d };
    } catch (e) { return { nodes: [], edges: [], raw: {} }; }
  }
  function writeGraph(g) {
    try { localStorage.setItem(GK, JSON.stringify({ version: 1, nodes: g.nodes, edges: g.edges, updatedAt: new Date().toISOString() })); return true; } catch (e) { return false; }
  }
  function nowIso() { return new Date().toISOString(); }
  function setStatus(msg, bad) { var el = $('od-gra-prov-status'); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function nodeName(g, id) { var n = g.nodes.filter(function (x) { return x.id === id; })[0]; return n ? String(n.name) : String(id); }
  function edgeId(e, i) { return String(e.id || ('edge_' + i + '_' + e.from + '_' + e.to)); }
  function findEdge(g, id) {
    for (var i = 0; i < g.edges.length; i++) { if (edgeId(g.edges[i], i) === String(id)) return { edge: g.edges[i], index: i }; }
    return null;
  }
  function provOf(e) {
    var p = (e && e.provenance && typeof e.provenance === 'object') ? e.provenance : {};
    var legacy = (e && typeof e.provenance === 'string') ? e.provenance : '';
    return {
      source: String(p.source || legacy || e.source || ''),
      evidenceHash: String(p.evidenceHash || p.hash || e.evidenceHash || ''),
      confidence: String(p.confidence || e.confidence || '').toLowerCase(),
      observedAt: String(p.observedAt || p.at || e.observedAt || ''),
      updatedAt: String(p.updatedAt || '')
    };
  }
  function normConfidence(v) { v = String(v || '').toLowerCase(); return (v === 'high' || v === 'medium' || v === 'low') ? v : ''; }

  function refreshEdges() {
    var g = readGraph(), sel = $('od-gra-edge-sel'), badge = $('od-gra-count');
    if (badge) badge.textContent = String(g.edges.length);
    if (!sel) return;
    var cur = sel.value;
    if (!g.edges.length) { sel.innerHTML = '<option value="">No relations yet</option>'; loadEdge(); renderProvList(g); return; }
    sel.innerHTML = g.edges.map(function (e, i) {
      return '<option value="' + esc(edgeId(e, i)) + '">' + esc(nodeName(g, e.from) + ' —' + (e.label || 'related') + '→ ' + nodeName(g, e.to)) + '</option>';
    }).join('');
    if (g.edges.some(function (e, i) { return edgeId(e, i) === cur; })) sel.value = cur;
    loadEdge();
    renderProvList(g);
  }
  function loadEdge() {
    var g = readGraph(), sel = $('od-gra-edge-sel');
    if (!sel || !sel.value) {
      ['od-gra-prov-source', 'od-gra-prov-hash', 'od-gra-prov-observed'].forEach(function (id) { var el = $(id); if (el) el.value = ''; });
      var c = $('od-gra-prov-confidence'); if (c) c.value = 'medium';
      return null;
    }
    var f = findEdge(g, sel.value); if (!f) return null;
    var p = provOf(f.edge);
    var src = $('od-gra-prov-source'); if (src) src.value = p.source;
    var hash = $('od-gra-prov-hash'); if (hash) hash.value = p.evidenceHash;
    var conf = $('od-gra-prov-confidence'); if (conf) conf.value = p.confidence || 'medium';
    var obs = $('od-gra-prov-observed'); if (obs) obs.value = p.observedAt;
    return p;
  }
  function saveProv(edgeIdOverride, provOverride) {
    var g = readGraph();
    if (!g.edges.length) { setStatus('No relation selected. Create two entities and a relation first.', true); return false; }
    var sel = $('od-gra-edge-sel');
    var id = edgeIdOverride != null ? edgeIdOverride : (sel ? sel.value : '');
    var f = findEdge(g, id);
    if (!f) { setStatus('Select a relation first.', true); return false; }
    var srcEl = $('od-gra-prov-source'), hashEl = $('od-gra-prov-hash'), confEl = $('od-gra-prov-confidence'), obsEl = $('od-gra-prov-observed');
    var prov = provOverride || {
      source: srcEl ? String(srcEl.value || '').trim() : '',
      evidenceHash: hashEl ? String(hashEl.value || '').trim() : '',
      confidence: confEl ? normConfidence(confEl.value) : 'medium',
      observedAt: obsEl ? String(obsEl.value || '').trim() : ''
    };
    prov = {
      source: String(prov.source || '').trim().slice(0, 200),
      evidenceHash: String(prov.evidenceHash || prov.hash || '').trim().slice(0, 200),
      confidence: normConfidence(prov.confidence) || 'medium',
      observedAt: String(prov.observedAt || prov.at || '').trim().slice(0, 80),
      updatedAt: nowIso()
    };
    if (!prov.source) { setStatus('Enter a provenance source first (e.g. registry filing, website, manual note).', true); return false; }
    f.edge.provenance = prov;
    if (!writeGraph(g)) { setStatus('Could not save provenance: local storage is full or blocked.', true); return false; }
    try { if (typeof window.huginERReload === 'function') window.huginERReload(); } catch (e) {}
    if (sel) sel.value = edgeId(f.edge, f.index) === id ? id : (sel.value || id);
    try { if (sel && !sel.value) sel.value = id; } catch (e2) {}
    setStatus('Saved provenance for "' + (f.edge.label || 'relation') + '" · ' + prov.confidence + ' confidence' + (prov.evidenceHash ? ' · hash/reference ' + prov.evidenceHash.slice(0, 16) + (prov.evidenceHash.length > 16 ? '…' : '') : '') + '.');
    toast('Edge provenance saved', 'success');
    refreshEdges();
    return prov;
  }

  function renderProvList(g) {
    var box = $('od-gra-prov-list'); if (!box) return;
    if (!g.edges.length) { box.innerHTML = '<div class="od-small-muted">No relations yet. Provenance is stored per relation (source, evidence hash, confidence, observed time).</div>'; return; }
    box.innerHTML = g.edges.map(function (e, i) {
      var p = provOf(e), hasAny = p.source || p.evidenceHash || p.observedAt;
      return '<div class="od-gra-prov-row' + (hasAny ? '' : ' is-missing') + '"><div class="od-gra-prov-head"><strong>' + esc(nodeName(g, e.from)) + ' —' + esc(e.label || 'related') + '→ ' + esc(nodeName(g, e.to)) + '</strong>' + (p.confidence ? '<span class="od-gra-conf od-gra-conf-' + esc(p.confidence) + '">' + esc(p.confidence) + '</span>' : '') + '</div>' +
        (hasAny ? '<div class="od-gra-prov-meta">' + (p.source ? 'Source: ' + esc(p.source) : 'No source') + (p.evidenceHash ? ' · Evidence: <code>' + esc(p.evidenceHash) + '</code>' : ' · No evidence hash') + (p.observedAt ? ' · Observed: ' + esc(p.observedAt) : '') + '</div>' : '<div class="od-gra-prov-meta">No provenance recorded yet · select this relation above to add source, evidence hash, confidence and time.</div>') + '</div>';
    }).join('');
  }

  /* ===== Analytics: degree centrality, Brandes betweenness, label-propagation communities ===== */
  window.odGraphAnalyticsCompute = function (graphOverride) {
    var g = graphOverride ? { nodes: graphOverride.nodes || [], edges: graphOverride.edges || [] } : readGraph();
    var nodes = g.nodes.slice(), edges = g.edges.slice(), n = nodes.length;
    var ids = {}, nameOf = {}, typeOf = {};
    nodes.forEach(function (nd) { ids[nd.id] = 1; nameOf[nd.id] = String(nd.name || nd.id); typeOf[nd.id] = String(nd.type || 'other'); });
    var validEdges = edges.filter(function (e) { return e && ids[e.from] && ids[e.to] && e.from !== e.to; });
    var adj = {}, seenPair = {}, mUnique = 0;
    Object.keys(ids).forEach(function (id) { adj[id] = []; });
    validEdges.forEach(function (e) {
      var a = e.from, b = e.to, key = a < b ? (a + '|' + b) : (b + '|' + a);
      if (seenPair[key]) return;
      seenPair[key] = 1; mUnique++;
      adj[a].push(b); adj[b].push(a);
    });
    Object.keys(adj).forEach(function (id) { adj[id].sort(); });
    var degree = {}, centrality = {};
    Object.keys(adj).forEach(function (id) { degree[id] = adj[id].length; centrality[id] = n > 1 ? degree[id] / (n - 1) : 0; });
    var betweenness = {};
    Object.keys(ids).forEach(function (id) { betweenness[id] = 0; });
    Object.keys(ids).forEach(function (s) {
      var stack = [], pred = {}, sigma = {}, dist = {}, q = [];
      Object.keys(ids).forEach(function (id) { pred[id] = []; sigma[id] = 0; dist[id] = -1; });
      sigma[s] = 1; dist[s] = 0; q.push(s);
      var qi = 0;
      while (qi < q.length) {
        var v = q[qi++]; stack.push(v);
        (adj[v] || []).forEach(function (w) {
          if (dist[w] < 0) { dist[w] = dist[v] + 1; q.push(w); }
          if (dist[w] === dist[v] + 1) { sigma[w] += sigma[v]; pred[w].push(v); }
        });
      }
      var delta = {};
      Object.keys(ids).forEach(function (id) { delta[id] = 0; });
      while (stack.length) {
        var w = stack.pop();
        pred[w].forEach(function (v) { delta[v] += (sigma[v] / sigma[w]) * (1 + delta[w]); });
        if (w !== s) betweenness[w] += delta[w];
      }
    });
    Object.keys(betweenness).forEach(function (id) { betweenness[id] = betweenness[id] / 2; });
    var normFactor = n > 2 ? ((n - 1) * (n - 2) / 2) : 1;
    /* deterministic label propagation communities */
    var label = {}, order = Object.keys(ids).sort();
    order.forEach(function (id) { label[id] = id; });
    for (var it = 0; it < 30; it++) {
      var changed = false;
      order.forEach(function (id) {
        var neigh = adj[id] || []; if (!neigh.length) return;
        var counts = {};
        neigh.forEach(function (nb) { var l = label[nb]; counts[l] = (counts[l] || 0) + 1; });
        var best = label[id], bestN = -1, bestL = '';
        Object.keys(counts).sort().forEach(function (l) { if (counts[l] > bestN || (counts[l] === bestN && l < bestL)) { bestN = counts[l]; bestL = l; } });
        if (bestL && counts[label[id]] != null && bestN > counts[label[id]]) { label[id] = bestL; changed = true; }
        else if (bestL && counts[label[id]] == null) { label[id] = bestL; changed = true; }
      });
      if (!changed) break;
    }
    var groups = {};
    order.forEach(function (id) { (groups[label[id]] = groups[label[id]] || []).push(id); });
    var communities = Object.keys(groups).map(function (k) { return { label: k, members: groups[k].map(function (id) { return { id: id, name: nameOf[id], type: typeOf[id] }; }) }; }).filter(function (c) { return c.members.length; });
    communities.sort(function (a, b) { return b.members.length - a.members.length || a.label.localeCompare(b.label); });
    communities.forEach(function (c, i) { c.id = i + 1; });
    var topConnected = order.map(function (id) { return { id: id, name: nameOf[id], type: typeOf[id], degree: degree[id], centrality: centrality[id] }; }).sort(function (a, b) { return b.degree - a.degree || a.name.localeCompare(b.name); });
    var topBetweenness = order.map(function (id) { return { id: id, name: nameOf[id], type: typeOf[id], betweenness: betweenness[id], normalized: betweenness[id] / normFactor }; }).sort(function (a, b) { return b.betweenness - a.betweenness || a.name.localeCompare(b.name); });
    var prov = { high: 0, medium: 0, low: 0, none: 0, withHash: 0, withSource: 0 };
    edges.forEach(function (e) {
      var p = provOf(e);
      if (p.confidence === 'high') prov.high++; else if (p.confidence === 'medium') prov.medium++; else if (p.confidence === 'low') prov.low++; else prov.none++;
      if (p.evidenceHash) prov.withHash++;
      if (p.source) prov.withSource++;
    });
    var maxPossible = n > 1 ? n * (n - 1) / 2 : 0;
    return {
      nodes: n, edges: edges.length, uniqueEdges: mUnique, density: maxPossible ? mUnique / maxPossible : 0, avgDegree: n ? (2 * mUnique) / n : 0,
      communities: communities, communityCount: communities.length,
      topConnected: topConnected, topBetweenness: topBetweenness,
      degree: degree, centrality: centrality, betweenness: betweenness, normalizedBetweenness: Object.keys(betweenness).reduce(function (o, id) { o[id] = betweenness[id] / normFactor; return o; }, {}),
      provenance: prov
    };
  };
  function pct(v) { return (Number(v || 0) * 100).toFixed(1) + '%'; }
  function renderAnalytics(a) {
    var box = $('od-gra-analytics'); if (!box) return;
    if (!a || !a.nodes) { box.innerHTML = '<div class="od-small-muted">No entities in the graph yet. Add entities and relations, then run analytics.</div>'; return; }
    var html = '<div class="od-gra-stats">' +
      '<div class="od-gra-stat"><span>Entities</span><strong>' + a.nodes + '</strong></div>' +
      '<div class="od-gra-stat"><span>Relations</span><strong>' + a.edges + '</strong></div>' +
      '<div class="od-gra-stat"><span>Unique edges</span><strong>' + a.uniqueEdges + '</strong></div>' +
      '<div class="od-gra-stat"><span>Density</span><strong>' + pct(a.density) + '</strong></div>' +
      '<div class="od-gra-stat"><span>Avg degree</span><strong>' + Number(a.avgDegree || 0).toFixed(2) + '</strong></div>' +
      '<div class="od-gra-stat"><span>Communities</span><strong>' + a.communityCount + '</strong></div>' +
      '<div class="od-gra-stat"><span>With source</span><strong>' + a.provenance.withSource + '/' + a.edges + '</strong></div>' +
      '<div class="od-gra-stat"><span>With evidence hash</span><strong>' + a.provenance.withHash + '/' + a.edges + '</strong></div>' +
      '</div>';
    html += '<div class="od-gra-sub"><h5>Most connected entities (degree centrality)</h5>' + (a.topConnected.length ? '<table class="od-gra-table"><thead><tr><th>#</th><th>Entity</th><th>Type</th><th>Degree</th><th>Centrality</th></tr></thead><tbody>' + a.topConnected.slice(0, 10).map(function (r, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.type) + '</td><td>' + r.degree + '</td><td>' + pct(r.centrality) + '</td></tr>';
    }).join('') + '</tbody></table>' : '<div class="od-small-muted">No entities match.</div>') + '</div>';
    html += '<div class="od-gra-sub"><h5>Top betweenness centrality</h5>' + (a.topBetweenness.length ? '<table class="od-gra-table"><thead><tr><th>#</th><th>Entity</th><th>Betweenness</th><th>Normalized</th></tr></thead><tbody>' + a.topBetweenness.slice(0, 10).map(function (r, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(r.name) + '</td><td>' + r.betweenness.toFixed(3) + '</td><td>' + pct(r.normalized) + '</td></tr>';
    }).join('') + '</tbody></table>' : '<div class="od-small-muted">No entities.</div>') + '</div>';
    html += '<div class="od-gra-sub"><h5>Communities (' + a.communityCount + ')</h5>' + (a.communities.length ? a.communities.map(function (c) {
      return '<div class="od-gra-comm"><strong>Community ' + c.id + ' · ' + c.members.length + '</strong><span>' + c.members.map(function (m) { return esc(m.name); }).join(', ') + '</span></div>';
    }).join('') : '<div class="od-small-muted">No communities detected.</div>') + '</div>';
    html += '<div class="od-gra-sub"><h5>Edge provenance coverage</h5><div class="od-gra-prov-sum">High ' + a.provenance.high + ' · Medium ' + a.provenance.medium + ' · Low ' + a.provenance.low + ' · Unset ' + a.provenance.none + ' · Evidence hash ' + a.provenance.withHash + ' · Source ' + a.provenance.withSource + '</div></div>';
    box.innerHTML = html;
  }
  window.odGraphProvenanceList = function () {
    var g = readGraph();
    return g.edges.map(function (e, i) { var p = provOf(e); return { id: edgeId(e, i), from: e.from, to: e.to, fromName: nodeName(g, e.from), toName: nodeName(g, e.to), label: e.label || '', source: p.source, evidenceHash: p.evidenceHash, confidence: p.confidence, observedAt: p.observedAt, updatedAt: p.updatedAt }; });
  };
  window.odGraphProvenanceSet = function (edgeIdValue, prov) {
    var g = readGraph(), f = findEdge(g, edgeIdValue); if (!f) return false;
    var src = String((prov && prov.source) || '').trim(); if (!src) return false;
    f.edge.provenance = { source: src.slice(0, 200), evidenceHash: String((prov && (prov.evidenceHash || prov.hash)) || '').trim().slice(0, 200), confidence: normConfidence(prov && prov.confidence) || 'medium', observedAt: String((prov && (prov.observedAt || prov.at)) || '').trim().slice(0, 80), updatedAt: nowIso() };
    var ok = writeGraph(g);
    if (ok) { try { if (typeof window.huginERReload === 'function') window.huginERReload(); } catch (e) {} refreshEdges(); }
    return ok;
  };
  window.odGraphAnalytics = function () { var a = window.odGraphAnalyticsCompute(); window._odGraphAnalytics = a; renderAnalytics(a); return a; };
  window.odGraphExtrasState = function () { return { edges: window.odGraphProvenanceList(), lastAnalytics: window._odGraphAnalytics || null }; };

  function wire() {
    var save = $('od-gra-prov-save'); if (save) save.addEventListener('click', function () { saveProv(); });
    var ref = $('od-gra-prov-refresh'); if (ref) ref.addEventListener('click', function () { refreshEdges(); setStatus('Relation list refreshed.'); });
    var sel = $('od-gra-edge-sel'); if (sel) sel.addEventListener('change', loadEdge);
    var run = $('od-gra-analytics-run'); if (run) run.addEventListener('click', function () { window.odGraphAnalytics(); });
    var card = $('od-gra-card'); if (card) card.addEventListener('toggle', function () { if (card.open) refreshEdges(); });
    var tab = $('er-map-tab');
    if (tab && typeof MutationObserver !== 'undefined') {
      try { new MutationObserver(function () { if (tab.classList.contains('active')) refreshEdges(); }).observe(tab, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
    }
    refreshEdges();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
