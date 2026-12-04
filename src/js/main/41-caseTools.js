/* v9.520: case timeline, case merge and graph entity auto-extraction. */
(function () {
  'use strict';
  var CK = 'hugin_case_management_v1', GK = 'hugin_entity_graph_v1', AK = 'od-case-active';
  var T = {
    da:{timeline:'Tidslinje',merge:'Flet sager',created:'Sag oprettet',updated:'Sidst opdateret',finding:'Fund',note:'Note',link:'Kilde',custody:'Beviskæde',snapshot:'Snapshot',noEvents:'Ingen hændelser endnu.',source:'Kilde',target:'Mål',mergeBtn:'Flet ind i mål',mergeWarn:'Fund, noter, kilder og snapshots flettes. Beviskæden flettes ikke, så målkæden forbliver gyldig. Kildesagen slettes.',noCases:'Der skal mindst være to sager.',merged:'Sager flettet.',extract:'Auto-udtræk enheder',activeCase:'Aktiv sag',allCases:'Alle sager',scan:'Scan',selectAll:'Vælg alle',addSelected:'Tilføj valgte',noFound:'Ingen nye enheder fundet.',added:'Enheder tilføjet til grafen.',typeEmail:'email',typeIp:'ip',typeDomain:'domæne',typeUrl:'url',typeHandle:'handle',typeCrypto:'krypto',typeHash:'hash',typePerson:'person'},
    en:{timeline:'Timeline',merge:'Merge cases',created:'Case created',updated:'Last updated',finding:'Finding',note:'Note',link:'Source',custody:'Custody',snapshot:'Snapshot',noEvents:'No events yet.',source:'Source',target:'Target',mergeBtn:'Merge into target',mergeWarn:'Findings, notes, sources and snapshots are merged. The custody chain is not merged, keeping the target chain valid. The source case is deleted.',noCases:'You need at least two cases.',merged:'Cases merged.',extract:'Auto-extract entities',activeCase:'Active case',allCases:'All cases',scan:'Scan',selectAll:'Select all',addSelected:'Add selected',noFound:'No new entities found.',added:'Entities added to the graph.',typeEmail:'email',typeIp:'ip',typeDomain:'domain',typeUrl:'url',typeHandle:'handle',typeCrypto:'crypto',typeHash:'hash',typePerson:'person'},
    de:{timeline:'Zeitlinie',merge:'Fälle zusammenführen',created:'Fall erstellt',updated:'Zuletzt aktualisiert',finding:'Fund',note:'Notiz',link:'Quelle',custody:'Beweiskette',snapshot:'Snapshot',noEvents:'Noch keine Ereignisse.',source:'Quelle',target:'Ziel',mergeBtn:'In Ziel zusammenführen',mergeWarn:'Funde, Notizen, Quellen und Snapshots werden zusammengeführt. Die Beweiskette wird nicht zusammengeführt, damit die Zielkette gültig bleibt. Der Quellfall wird gelöscht.',noCases:'Mindestens zwei Fälle erforderlich.',merged:'Fälle zusammengeführt.',extract:'Entitäten automatisch extrahieren',activeCase:'Aktiver Fall',allCases:'Alle Fälle',scan:'Scannen',selectAll:'Alle wählen',addSelected:'Auswahl hinzufügen',noFound:'Keine neuen Entitäten gefunden.',added:'Entitäten zum Graphen hinzugefügt.',typeEmail:'E-Mail',typeIp:'IP',typeDomain:'Domain',typeUrl:'URL',typeHandle:'Handle',typeCrypto:'Krypto',typeHash:'Hash',typePerson:'Person'},
    es:{timeline:'Cronología',merge:'Fusionar casos',created:'Caso creado',updated:'Última actualización',finding:'Hallazgo',note:'Nota',link:'Fuente',custody:'Custodia',snapshot:'Instantánea',noEvents:'Aún no hay eventos.',source:'Origen',target:'Destino',mergeBtn:'Fusionar en destino',mergeWarn:'Se fusionan hallazgos, notas, fuentes e instantáneas. La cadena de custodia no se fusiona para mantener válida la del destino. El caso origen se elimina.',noCases:'Se necesitan al menos dos casos.',merged:'Casos fusionados.',extract:'Extraer entidades automáticamente',activeCase:'Caso activo',allCases:'Todos los casos',scan:'Escanear',selectAll:'Seleccionar todo',addSelected:'Añadir seleccionadas',noFound:'No se encontraron entidades nuevas.',added:'Entidades añadidas al grafo.',typeEmail:'email',typeIp:'ip',typeDomain:'dominio',typeUrl:'url',typeHandle:'handle',typeCrypto:'cripto',typeHash:'hash',typePerson:'persona'},
    zh:{timeline:'时间线',merge:'合并案件',created:'案件已创建',updated:'最后更新',finding:'发现',note:'笔记',link:'来源',custody:'证据链',snapshot:'快照',noEvents:'暂无事件。',source:'来源案件',target:'目标案件',mergeBtn:'合并到目标',mergeWarn:'发现、笔记、来源和快照会合并。证据链不合并，以保持目标链有效。来源案件将被删除。',noCases:'至少需要两个案件。',merged:'案件已合并。',extract:'自动提取实体',activeCase:'当前案件',allCases:'所有案件',scan:'扫描',selectAll:'全选',addSelected:'添加所选',noFound:'未发现新实体。',added:'实体已添加到关系图。',typeEmail:'邮箱',typeIp:'IP',typeDomain:'域名',typeUrl:'URL',typeHandle:'账号',typeCrypto:'加密地址',typeHash:'哈希',typePerson:'人物'},
    ru:{timeline:'Хронология',merge:'Объединить дела',created:'Дело создано',updated:'Обновлено',finding:'Находка',note:'Заметка',link:'Источник',custody:'Цепочка',snapshot:'Снимок',noEvents:'Событий пока нет.',source:'Источник',target:'Цель',mergeBtn:'Объединить в цель',mergeWarn:'Находки, заметки, источники и снимки объединяются. Цепочка сохранности не объединяется, чтобы цепочка цели осталась valid. Исходное дело удаляется.',noCases:'Нужно минимум два дела.',merged:'Дела объединены.',extract:'Автоизвлечение сущностей',activeCase:'Активное дело',allCases:'Все дела',scan:'Сканировать',selectAll:'Выбрать все',addSelected:'Добавить выбранные',noFound:'Новых сущностей не найдено.',added:'Сущности добавлены в граф.',typeEmail:'email',typeIp:'ip',typeDomain:'домен',typeUrl:'url',typeHandle:'handle',typeCrypto:'крипто',typeHash:'hash',typePerson:'человек'}
  };
  function lang() { try { var s = localStorage.getItem('dork_engine_lang'); if (s && T[s]) return s; } catch (e) {} var e = document.getElementById('languageSelect'); return (e && T[e.value]) ? e.value : 'da'; }
  function t(k) { var d = T[lang()] || T.en; return d[k] == null ? (T.en[k] || k) : d[k]; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
  function readCases() { try { var d = JSON.parse(localStorage.getItem(CK) || '{}'); return Array.isArray(d.cases) ? d.cases : []; } catch (e) { return []; } }
  function activeId() { try { return localStorage.getItem(AK) || ''; } catch (e) { return ''; } }
  function activeCase() { var cs = readCases(); var id = activeId(); return cs.find(function (c) { return c.id === id; }) || cs[0] || null; }
  function fmt(v) { try { var d = new Date(v); return isFinite(d) ? d.toLocaleString() : ''; } catch (e) { return ''; } }
  function timeline(c) {
    var box = document.getElementById('od-case-timeline'); if (!box) return;
    var title = document.getElementById('od-ct-timeline-title'); if (title) title.textContent = t('timeline');
    if (!c) { box.innerHTML = '<div class="od-ge-empty">' + esc(t('noEvents')) + '</div>'; return; }
    var ev = [];
    function add(at, type, title, detail) { var ts = Date.parse(at || ''); if (!isFinite(ts)) ts = Date.parse(c.updatedAt || '') || Date.now(); ev.push({ ts: ts, at: at, type: type, title: title || '', detail: detail || '' }); }
    add(c.createdAt, 'created', c.title || t('created'), '');
    (c.findings || []).forEach(function (f) { add(f.createdAt, 'finding', f.title || t('finding'), [f.value, f.source].filter(Boolean).join(' · ')); });
    (c.notes || []).forEach(function (n) { add(n.createdAt, 'note', t('note'), n.text || ''); });
    (c.links || []).forEach(function (l) { add(l.createdAt, 'link', l.title || t('link'), l.url || ''); });
    (c.custody || []).forEach(function (e) { add(e.at, 'custody', e.action || t('custody'), e.actor || ''); });
    (c.snapshots || []).forEach(function (s) { add(s.createdAt || s.at, 'snapshot', t('snapshot'), s.id || ''); });
    add(c.updatedAt, 'updated', t('updated'), '');
    ev.sort(function (a, b) { return a.ts - b.ts; });
    var seen = {};
    box.innerHTML = ev.filter(function (e) { var k = e.ts + '|' + e.type + '|' + e.title + '|' + e.detail; if (seen[k]) return false; seen[k] = 1; return true; }).map(function (e) {
      return '<div class="od-tl-item"><span class="od-tl-dot"></span><div class="od-tl-body"><div class="od-tl-time">' + esc(fmt(e.at)) + ' · ' + esc(e.type) + '</div><div class="od-tl-title">' + esc(e.title) + '</div>' + (e.detail ? '<div class="od-tl-detail">' + esc(e.detail) + '</div>' : '') + '</div></div>';
    }).join('') || '<div class="od-ge-empty">' + esc(t('noEvents')) + '</div>';
  }
  function mergeBody() {
    var box = document.getElementById('od-case-merge-body'); if (!box) return;
    var title = document.getElementById('od-ct-merge-title'); if (title) title.textContent = t('merge');
    var cs = readCases();
    if (cs.length < 2) { box.innerHTML = '<div class="od-ge-empty">' + esc(t('noCases')) + '</div>'; return; }
    var active = activeId();
    box.innerHTML = '<div class="od-ct-row"><label>' + esc(t('source')) + ' <select id="od-merge-src">' + cs.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id !== active ? ' selected' : '') + '>' + esc(c.title || c.id) + '</option>'; }).join('') + '</select></label><label>' + esc(t('target')) + ' <select id="od-merge-dst">' + cs.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === active ? ' selected' : '') + '>' + esc(c.title || c.id) + '</option>'; }).join('') + '</select></label><button type="button" class="btn btn-primary btn-sm" id="od-merge-go">' + esc(t('mergeBtn')) + '</button></div><p class="od-ct-note od-ct-warn">' + esc(t('mergeWarn')) + '</p>';
    var go = document.getElementById('od-merge-go'); if (go) go.addEventListener('click', function () {
      var srcId = document.getElementById('od-merge-src').value, dstId = document.getElementById('od-merge-dst').value;
      if (!srcId || !dstId || srcId === dstId) return;
      var src = cs.find(function (c) { return c.id === srcId; }), dst = cs.find(function (c) { return c.id === dstId; });
      if (!src || !dst) return;
      if (!window.confirm(t('mergeWarn'))) return;
      function dedupe(a, b, key) { var seen = {}; return (a || []).concat(b || []).filter(function (x) { var k = key(x); if (seen[k]) return false; seen[k] = 1; return true; }); }
      dst.findings = dedupe(dst.findings, src.findings, function (x) { return (x.title || '') + '|' + (x.value || '') + '|' + (x.url || ''); });
      dst.notes = dedupe(dst.notes, src.notes, function (x) { return x.text || ''; });
      dst.links = dedupe(dst.links, src.links, function (x) { return x.url || ''; });
      dst.snapshots = dedupe(dst.snapshots, src.snapshots, function (x) { return x.id || ''; });
      if (src.summary && String(dst.summary || '').indexOf(src.summary) < 0) dst.summary = [dst.summary, src.summary].filter(Boolean).join('\n\n');
      dst.updatedAt = new Date().toISOString();
      var next = cs.filter(function (c) { return c.id !== srcId; });
      try { localStorage.setItem(CK, JSON.stringify({ version: 2, cases: next, updatedAt: new Date().toISOString() })); localStorage.setItem(AK, dst.id); } catch (e) { }
      if (window.huginCaseReload) window.huginCaseReload();
      if (window.odToast) odToast(t('merged'), 'success');
      mergeBody(); timeline(dst);
    });
  }
  var RX = {
    email: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    ip: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
    url: /https?:\/\/[^\s<>"']+/gi,
    handle: /(^|[\s(])@[A-Za-z0-9_]{2,30}/g,
    crypto: /\b(?:bc1[a-z0-9]{20,60}|0x[a-fA-F0-9]{40}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})\b/g,
    hash: /\b[a-fA-F0-9]{32,64}\b/g,
    domain: /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}\b/gi
  };
  function textOf(c) {
    var out = [c.title, c.summary, c.owner].filter(Boolean).join('\n');
    (c.findings || []).forEach(function (f) { out += '\n' + [f.title, f.value, f.description, f.source, f.url].filter(Boolean).join(' '); });
    (c.notes || []).forEach(function (n) { out += '\n' + (n.text || ''); });
    (c.links || []).forEach(function (l) { out += '\n' + [l.title, l.url].filter(Boolean).join(' '); });
    return out;
  }
  function extract(cs) {
    var found = {}, text = cs.map(textOf).join('\n');
    function push(type, value) { value = String(value || '').trim(); if (!value) return; var k = type + '|' + value.toLowerCase(); if (!found[k]) found[k] = { type: type, value: value }; }
    cs.forEach(function (c) { if (c.owner) push('person', c.owner); });
    var m;
    RX.email.lastIndex = 0; while ((m = RX.email.exec(text))) push('email', m[0]);
    RX.ip.lastIndex = 0; while ((m = RX.ip.exec(text))) { var p = m[0].split('.'); if (p.every(function (x) { return +x <= 255; })) push('ip', m[0]); }
    RX.url.lastIndex = 0; while ((m = RX.url.exec(text))) { try { var u = new URL(m[0].replace(/[),.;]+$/, '')); push('domain', u.hostname.replace(/^www\./i, '')); } catch (e) { } }
    RX.handle.lastIndex = 0; while ((m = RX.handle.exec(text))) push('handle', '@' + m[0].replace(/^[^@]*@/, ''));
    RX.crypto.lastIndex = 0; while ((m = RX.crypto.exec(text))) push('crypto', m[0]);
    RX.domain.lastIndex = 0; while ((m = RX.domain.exec(text))) { var d = m[0].replace(/^www\./i, ''); if (!/\.(?:png|jpe?g|gif|webp|pdf|html?|js|css|json|xml|txt)$/i.test(d)) push('domain', d); }
    RX.hash.lastIndex = 0; while ((m = RX.hash.exec(text))) push('hash', m[0]);
    var graph = {}; try { (JSON.parse(localStorage.getItem(GK) || '{}').nodes || []).forEach(function (n) { graph[String(n.name || '').toLowerCase()] = 1; }); } catch (e) { }
    return Object.keys(found).map(function (k) { return found[k]; }).filter(function (x) { return !graph[x.value.toLowerCase()]; }).sort(function (a, b) { return a.type.localeCompare(b.type) || a.value.localeCompare(b.value); });
  }
  function extractBody() {
    var box = document.getElementById('od-graph-extract-body'); if (!box) return;
    var title = document.getElementById('od-ge-title'); if (title) title.textContent = t('extract');
    box.innerHTML = '<div class="od-ct-row"><label>' + esc(t('source')) + ' <select id="od-ge-source"><option value="active">' + esc(t('activeCase')) + '</option><option value="all">' + esc(t('allCases')) + '</option></select></label><button type="button" class="btn btn-primary btn-sm" id="od-ge-scan">' + esc(t('scan')) + '</button></div><div id="od-ge-results"></div><div class="od-ct-row"><button type="button" class="btn btn-secondary btn-sm" id="od-ge-all">' + esc(t('selectAll')) + '</button><button type="button" class="btn btn-success btn-sm" id="od-ge-add">' + esc(t('addSelected')) + '</button></div>';
    var results = document.getElementById('od-ge-results');
    function scan() { var all = document.getElementById('od-ge-source').value === 'all'; var cs = all ? readCases() : [activeCase()].filter(Boolean); var list = extract(cs); if (!list.length) { results.innerHTML = '<div class="od-ge-empty">' + esc(t('noFound')) + '</div>'; return; } results.innerHTML = '<div class="od-ge-list">' + list.map(function (x) { return '<label class="od-ge-item"><input type="checkbox" checked data-ge-type="' + esc(x.type) + '" data-ge-val="' + esc(x.value) + '"/><b>' + esc(t('type' + x.type.charAt(0).toUpperCase() + x.type.slice(1)) || x.type) + '</b><span title="' + esc(x.value) + '">' + esc(x.value) + '</span></label>'; }).join('') + '</div>'; }
    document.getElementById('od-ge-scan').addEventListener('click', scan);
    document.getElementById('od-ge-all').addEventListener('click', function () { results.querySelectorAll('input[type=checkbox]').forEach(function (c) { c.checked = true; }); });
    document.getElementById('od-ge-add').addEventListener('click', function () {
      var vals = Array.prototype.slice.call(results.querySelectorAll('input[type=checkbox]:checked')).map(function (c) { return { type: c.getAttribute('data-ge-type'), value: c.getAttribute('data-ge-val') }; });
      if (!vals.length) return;
      var g = { version: 1, nodes: [], edges: [] }; try { g = JSON.parse(localStorage.getItem(GK) || '{}'); } catch (e) { }
      g.nodes = Array.isArray(g.nodes) ? g.nodes : []; g.edges = Array.isArray(g.edges) ? g.edges : [];
      var have = {}; g.nodes.forEach(function (n) { have[String(n.name || '').toLowerCase()] = 1; });
      vals.forEach(function (v) { if (have[v.value.toLowerCase()]) return; var type = v.type === 'domain' || v.type === 'url' ? 'domain' : (v.type === 'email' || v.type === 'ip' || v.type === 'person') ? v.type : 'other'; g.nodes.push({ id: 'er_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6), name: v.value, type: type, notes: 'Auto-extracted', createdAt: new Date().toISOString() }); have[v.value.toLowerCase()] = 1; });
      try { localStorage.setItem(GK, JSON.stringify(g)); } catch (e) { }
      if (window.huginERRender) window.huginERRender();
      if (window.odToast) odToast(t('added'), 'success');
      scan();
    });
    scan();
  }
  function renderAll() { timeline(activeCase()); mergeBody(); extractBody(); }
  function init() {
    if (!document.getElementById('od-case-timeline-card')) return;
    renderAll();
    var w = document.getElementById('hc-workspace');
    if (w && window.MutationObserver) new MutationObserver(function () { timeline(activeCase()); }).observe(w, { childList: true });
    document.addEventListener('click', function (e) {
      if (!e.target.closest) return;
      if (e.target.closest('.hc-case-item')) setTimeout(function () { timeline(activeCase()); mergeBody(); }, 60);
      else if (e.target.closest('li[data-case-tab]')) setTimeout(renderAll, 120);
    });
  }
  window.odCaseToolsRender = renderAll;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
