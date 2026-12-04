/* v9.512: Live OSINT layers + OSIRIS launcher (USGS, NASA EONET, static conflict zones). */
(function () {
  'use strict';
  var D = {
    da: { title:'Live OSINT-lag', intro:'Levende lag direkte på kortet – uden nøgle. Tænd et lag, og markørerne hentes fra kilden.', osirisTitle:'OSIRIS', osirisHint:'Åbn det fulde OSIRIS-dashboard (fly, CCTV, konflikter, nyheder m.m.). Live-siden kan ikke indlejres, så den åbner i en ny fane. Kører du OSIRIS selv, kan du indsætte din lokale adresse.', open:'Åbn OSIRIS', flights:'Fly, CCTV og satellitter kræver OSIRIS eller en proxy – de er ikke en del af de nøglefri lag her.', layers:'Lag', quakes:'Jordskælv', wildfires:'Naturbrande', weather:'Ekstremvejr', conflicts:'Konfliktzoner', refresh:'Opdatér', auto:'Auto-opdatér', off:'Fra', min:'min', updated:'Opdateret {t}', loading:'Henter', ready:'Klar – tænd et lag.', none:'Ingen data i øjeblikket.', error:'Kunne ikke hente', export:'Eksportér GeoJSON', attribution:'Kilder: USGS · NASA EONET · OSIRIS-konfliktzoner (MIT). Kortfliser: Esri/OSM.', mapOffline:'Kortet kan ikke vises – data hentes stadig og kan eksporteres.', source:'Kilde', magnitude:'Styrke', depth:'Dybde', severity:'Alvor', high:'Høj', elevated:'Forhøjet', count:'{n} punkter' },
    en: { title:'Live OSINT layers', intro:'Live layers directly on the map – no key needed. Enable a layer and the markers are fetched from the source.', osirisTitle:'OSIRIS', osirisHint:'Open the full OSIRIS dashboard (flights, CCTV, conflict, news and more). The live site cannot be embedded, so it opens in a new tab. If you self-host OSIRIS, enter your local URL.', open:'Open OSIRIS', flights:'Flights, CCTV and satellites need OSIRIS or a proxy – they are not part of the keyless layers here.', layers:'Layers', quakes:'Earthquakes', wildfires:'Wildfires', weather:'Severe weather', conflicts:'Conflict zones', refresh:'Refresh', auto:'Auto-refresh', off:'Off', min:'min', updated:'Updated {t}', loading:'Loading', ready:'Ready – enable a layer.', none:'No data right now.', error:'Could not fetch', export:'Export GeoJSON', attribution:'Sources: USGS · NASA EONET · OSIRIS conflict zones (MIT). Tiles: Esri/OSM.', mapOffline:'The map cannot be shown – data is still fetched and can be exported.', source:'Source', magnitude:'Magnitude', depth:'Depth', severity:'Severity', high:'High', elevated:'Elevated', count:'{n} points' },
    de: { title:'Live-OSINT-Layer', intro:'Live-Layer direkt auf der Karte – ohne Schlüssel. Layer einschalten, Marker werden von der Quelle geladen.', osirisTitle:'OSIRIS', osirisHint:'Das vollständige OSIRIS-Dashboard öffnen (Flüge, CCTV, Konflikte, Nachrichten u. a.). Die Live-Seite lässt sich nicht einbetten und öffnet daher in einem neuen Tab. Bei Self-Hosting die lokale URL eintragen.', open:'OSIRIS öffnen', flights:'Flüge, CCTV und Satelliten benötigen OSIRIS oder einen Proxy – sie gehören nicht zu den schlüsselfreien Layern.', layers:'Layer', quakes:'Erdbeben', wildfires:'Waldbrände', weather:'Unwetter', conflicts:'Konfliktzonen', refresh:'Aktualisieren', auto:'Auto-Aktualisierung', off:'Aus', min:'Min.', updated:'Aktualisiert {t}', loading:'Lade', ready:'Bereit – Layer einschalten.', none:'Derzeit keine Daten.', error:'Konnte nicht laden', export:'GeoJSON exportieren', attribution:'Quellen: USGS · NASA EONET · OSIRIS-Konfliktzonen (MIT). Kacheln: Esri/OSM.', mapOffline:'Die Karte kann nicht angezeigt werden – Daten werden trotzdem geladen und können exportiert werden.', source:'Quelle', magnitude:'Stärke', depth:'Tiefe', severity:'Schwere', high:'Hoch', elevated:'Erhöht', count:'{n} Punkte' },
    es: { title:'Capas OSINT en vivo', intro:'Capas en vivo directamente en el mapa, sin clave. Activa una capa y los marcadores se cargan desde la fuente.', osirisTitle:'OSIRIS', osirisHint:'Abre el panel completo de OSIRIS (vuelos, CCTV, conflictos, noticias y más). El sitio en vivo no se puede incrustar, así que se abre en otra pestaña. Si autoalojas OSIRIS, introduce tu URL local.', open:'Abrir OSIRIS', flights:'Vuelos, CCTV y satélites requieren OSIRIS o un proxy: no forman parte de las capas sin clave.', layers:'Capas', quakes:'Terremotos', wildfires:'Incendios', weather:'Clima extremo', conflicts:'Zonas de conflicto', refresh:'Actualizar', auto:'Actualización automática', off:'Desactivada', min:'min', updated:'Actualizado {t}', loading:'Cargando', ready:'Listo: activa una capa.', none:'No hay datos ahora.', error:'No se pudo cargar', export:'Exportar GeoJSON', attribution:'Fuentes: USGS · NASA EONET · zonas de conflicto de OSIRIS (MIT). Teselas: Esri/OSM.', mapOffline:'No se puede mostrar el mapa: los datos se cargan igualmente y se pueden exportar.', source:'Fuente', magnitude:'Magnitud', depth:'Profundidad', severity:'Gravedad', high:'Alta', elevated:'Elevada', count:'{n} puntos' },
    zh: { title:'实时 OSINT 图层', intro:'地图上的实时图层，无需密钥。开启图层后，标记会从数据源加载。', osirisTitle:'OSIRIS', osirisHint:'打开完整的 OSIRIS 仪表盘（航班、CCTV、冲突、新闻等）。实时站点无法嵌入，因此会在新标签页打开。若自行托管 OSIRIS，可填写本地地址。', open:'打开 OSIRIS', flights:'航班、CCTV 和卫星需要 OSIRIS 或代理，不属于此处的无密钥图层。', layers:'图层', quakes:'地震', wildfires:'野火', weather:'极端天气', conflicts:'冲突区域', refresh:'刷新', auto:'自动刷新', off:'关闭', min:'分钟', updated:'已更新 {t}', loading:'加载中', ready:'就绪——请开启图层。', none:'当前没有数据。', error:'无法获取', export:'导出 GeoJSON', attribution:'数据源：USGS · NASA EONET · OSIRIS 冲突区域（MIT）。底图：Esri/OSM。', mapOffline:'无法显示地图——数据仍会加载并可导出。', source:'来源', magnitude:'震级', depth:'深度', severity:'严重程度', high:'高', elevated:'升高', count:'{n} 个点' },
    ru: { title:'Живые слои OSINT', intro:'Живые слои прямо на карте — без ключа. Включите слой, и маркеры загрузятся из источника.', osirisTitle:'OSIRIS', osirisHint:'Открыть полную панель OSIRIS (рейсы, CCTV, конфликты, новости и др.). Живой сайт нельзя встроить, поэтому он открывается в новой вкладке. При самостоятельном хостинге укажите локальный адрес.', open:'Открыть OSIRIS', flights:'Рейсы, CCTV и спутники требуют OSIRIS или прокси — их нет среди слоёв без ключа.', layers:'Слои', quakes:'Землетрясения', wildfires:'Пожары', weather:'Экстремальная погода', conflicts:'Зоны конфликтов', refresh:'Обновить', auto:'Автообновление', off:'Выкл.', min:'мин', updated:'Обновлено {t}', loading:'Загрузка', ready:'Готово — включите слой.', none:'Сейчас нет данных.', error:'Не удалось загрузить', export:'Экспорт GeoJSON', attribution:'Источники: USGS · NASA EONET · зоны конфликтов OSIRIS (MIT). Тайлы: Esri/OSM.', mapOffline:'Карта недоступна — данные всё равно загружаются и доступны для экспорта.', source:'Источник', magnitude:'Магнитуда', depth:'Глубина', severity:'Серьёзность', high:'Высокая', elevated:'Повышенная', count:'{n} точек' }
  };
  var LAYERS = ['quakes', 'wildfires', 'weather', 'conflicts'];
  var STORE = 'od_live_layers_v1', URLKEY = 'od_osiris_url';
  var state = {}, groups = {}, counts = { quakes:0, wildfires:0, weather:0, conflicts:0 }, data = [], timer = null, refreshMin = 10, bound = false;
  var QUAKE_URL = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson';
  var EONET_URL = 'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=100&category=';
  var ZONES = [
    ['Ukraine', 49.0, 32.0, 'high'], ['Gaza', 31.4, 34.4, 'high'], ['Sudan', 15.5, 30.5, 'high'], ['Myanmar', 19.8, 96.0, 'high'],
    ['DRC', -2.5, 23.0, 'high'], ['Yemen', 15.5, 48.0, 'high'], ['Syria', 35.0, 38.5, 'high'], ['Lebanon', 33.9, 35.9, 'high'],
    ['Sahel', 15.0, 0.0, 'high'], ['Somalia', 5.0, 46.0, 'high'], ['Red Sea', 15.0, 41.0, 'high'], ['Taiwan Strait', 24.0, 119.5, 'elevated'],
    ['Korean DMZ', 38.0, 127.0, 'elevated'], ['Iraq', 33.0, 44.0, 'elevated'], ['Ethiopia', 9.0, 40.0, 'elevated']
  ];
  function lang() { try { var s = localStorage.getItem('dork_engine_lang'); if (s && D[s]) return s; } catch (e) {} var e = document.getElementById('languageSelect'); return (e && D[e.value]) ? e.value : 'da'; }
  function t(k) { var d = D[lang()] || D.en; return d[k] == null ? (D.en[k] || k) : d[k]; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
  function loadState() { try { var o = JSON.parse(localStorage.getItem(STORE) || '{}'); LAYERS.forEach(function (k) { state[k] = !!o[k]; }); refreshMin = Number(o.refresh) || 0; } catch (e) { LAYERS.forEach(function (k) { state[k] = false; }); } }
  function saveState() { try { var o = {}; LAYERS.forEach(function (k) { o[k] = !!state[k]; }); o.refresh = refreshMin; localStorage.setItem(STORE, JSON.stringify(o)); } catch (e) {} }
  function els(id) { return document.getElementById(id); }
  function status(msg, cls) { var s = els('od-live-status'); if (s) { s.textContent = msg; s.className = 'od-live-status ' + (cls || ''); } }
  function osirisURL() { var e = els('od-osiris-url'); var v = (e && e.value || '').trim() || 'https://osirisai.live'; if (!/^https?:\/\//i.test(v)) v = 'https://' + v; return v; }
  function saveURL() { try { localStorage.setItem(URLKEY, osirisURL()); } catch (e) {} }
  function render() {
    var b = els('od-live-body'); if (!b) return;
    var title = els('od-live-title'); if (title) title.textContent = t('title');
    var savedURL = 'https://osirisai.live'; try { savedURL = localStorage.getItem(URLKEY) || savedURL; } catch (e) {}
    var btns = LAYERS.map(function (k) {
      return '<button type="button" class="od-live-btn' + (state[k] ? ' on' : '') + '" data-layer="' + k + '"><span class="od-live-dot"></span>' + esc(t(k)) + '<span class="od-live-n" id="od-live-n-' + k + '">' + (counts[k] || 0) + '</span></button>';
    }).join('');
    b.innerHTML =
      '<p class="od-live-intro">' + esc(t('intro')) + '</p>' +
      '<div class="od-live-block"><div class="od-live-h">◈ ' + esc(t('osirisTitle')) + '</div><p>' + esc(t('osirisHint')) + '</p>' +
      '<div class="od-live-row"><input type="url" id="od-osiris-url" value="' + esc(savedURL) + '" spellcheck="false" autocomplete="off"/><button type="button" class="btn btn-primary btn-sm" id="od-osiris-open">' + esc(t('open')) + '</button></div>' +
      '<p class="od-live-note">' + esc(t('flights')) + '</p></div>' +
      '<div class="od-live-h">' + esc(t('layers')) + '</div><div class="od-live-grid">' + btns + '</div>' +
      '<div class="od-live-row od-live-actions"><button type="button" class="btn btn-secondary btn-sm" id="od-live-refresh">↻ ' + esc(t('refresh')) + '</button>' +
      '<label class="od-live-auto">' + esc(t('auto')) + ' <select id="od-live-auto">' +
      [0, 5, 10, 15].map(function (m) { return '<option value="' + m + '"' + (refreshMin === m ? ' selected' : '') + '>' + (m ? m + ' ' + t('min') : t('off')) + '</option>'; }).join('') + '</select></label>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="od-live-export">' + esc(t('export')) + '</button></div>' +
      '<div id="od-live-status" class="od-live-status"></div><p class="od-live-note">' + esc(t('attribution')) + '</p>';
    paintCounts();
    var u = els('od-osiris-url'); if (u) u.addEventListener('change', saveURL);
    var op = els('od-osiris-open'); if (op) op.addEventListener('click', function () { saveURL(); try { window.open(osirisURL(), '_blank', 'noopener'); } catch (e) {} });
    b.querySelectorAll('.od-live-btn').forEach(function (x) { x.addEventListener('click', function () { toggle(x.getAttribute('data-layer')); }); });
    var rf = els('od-live-refresh'); if (rf) rf.addEventListener('click', function () { loadAll(true); });
    var au = els('od-live-auto'); if (au) au.addEventListener('change', function () { refreshMin = Number(au.value) || 0; saveState(); schedule(); });
    var ex = els('od-live-export'); if (ex) ex.addEventListener('click', exportGeoJSON);
    status(data.length ? t('updated').replace('{t}', new Date().toLocaleTimeString()) : t('ready'));
  }
  function paintCounts() {
    LAYERS.forEach(function (k) { var n = els('od-live-n-' + k); if (n) n.textContent = counts[k] || 0; });
    var total = LAYERS.reduce(function (a, k) { return a + (counts[k] || 0); }, 0);
    var c = els('od-live-count'); if (c) c.textContent = total;
    var body = els('od-live-body'); if (body) body.querySelectorAll('.od-live-btn').forEach(function (b) { b.classList.toggle('on', !!state[b.getAttribute('data-layer')]); });
  }
  function schedule() { if (timer) { clearInterval(timer); timer = null; } if (refreshMin > 0) timer = setInterval(function () { if (els('od-live-card') && els('od-live-card').open) loadAll(); }, refreshMin * 60000); }
  async function ensureMap() { try { if (typeof gtEnsureMap === 'function') return await gtEnsureMap(); } catch (e) {} return null; }
  function pointFeature(layer, lat, lon, props) { return { type:'Feature', geometry:{ type:'Point', coordinates:[lon, lat] }, properties: Object.assign({ layer:layer }, props) }; }
  async function fetchJSON(url) {
    var ctrl = new AbortController(), tid = setTimeout(function () { ctrl.abort(); }, 15000);
    try { var r = await fetch(url, { signal: ctrl.signal, cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
    finally { clearTimeout(tid); }
  }
  function quakeFeatures(j) {
    var out = [];
    (j.features || []).forEach(function (f) {
      var p = f.properties || {}, c = (f.geometry || {}).coordinates || [];
      if (!Number.isFinite(c[0]) || !Number.isFinite(c[1])) return;
      out.push(pointFeature('quakes', c[1], c[0], { title: p.place || 'Earthquake', mag: p.mag, depth: c[2], time: p.time, url: p.url }));
    });
    return out;
  }
  function eonetFeatures(j, layer) {
    var out = [];
    (j.events || []).forEach(function (ev) {
      var geo = (ev.geometry || []).slice(-1)[0]; if (!geo) return;
      var lat = null, lon = null, cs = geo.coordinates;
      if (geo.type === 'Point') { lon = cs[0]; lat = cs[1]; }
      else if (geo.type === 'Polygon' && cs[0]) { var a = cs[0]; lon = a.reduce(function (s, x) { return s + x[0]; }, 0) / a.length; lat = a.reduce(function (s, x) { return s + x[1]; }, 0) / a.length; }
      else if (geo.type === 'MultiPolygon' && cs[0] && cs[0][0]) { var b = cs[0][0]; lon = b.reduce(function (s, x) { return s + x[0]; }, 0) / b.length; lat = b.reduce(function (s, x) { return s + x[1]; }, 0) / b.length; }
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      var src = (ev.sources && ev.sources[0] && ev.sources[0].url) || '';
      out.push(pointFeature(layer, lat, lon, { title: ev.title || 'Event', category: ((ev.categories && ev.categories[0]) || {}).title || '', date: geo.date || '', magnitude: geo.magnitudeValue, unit: geo.magnitudeUnit, url: src, eonet: ev.id }));
    });
    return out;
  }
  function conflictFeatures() { return ZONES.map(function (z) { return pointFeature('conflicts', z[1], z[2], { title:z[0], severity:z[3] }); }); }
  function popup(f) {
    var p = f.properties, h = '<b>' + esc(p.title) + '</b>';
    if (p.mag != null) h += '<br>' + esc(t('magnitude')) + ': ' + esc(p.mag) + (p.depth != null ? ' · ' + esc(t('depth')) + ': ' + esc(p.depth) + ' km' : '');
    if (p.category) h += '<br>' + esc(p.category) + (p.magnitude != null ? ' · ' + esc(p.magnitude) + ' ' + esc(p.unit || '') : '');
    if (p.severity) h += '<br>' + esc(t('severity')) + ': ' + esc(t(p.severity));
    if (p.date) h += '<br><small>' + esc(String(p.date).slice(0, 10)) + '</small>';
    if (p.url) h += '<br><a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(t('source')) + ' ↗</a>';
    return h;
  }
  function draw(layer, feats) {
    if (!window.L || !gtMap) return false;
    if (groups[layer]) { try { gtMap.removeLayer(groups[layer]); } catch (e) {} }
    groups[layer] = L.layerGroup().addTo(gtMap);
    feats.forEach(function (f) {
      var c = f.geometry.coordinates, p = f.properties;
      var col = layer === 'quakes' ? (p.mag >= 6 ? '#ff3b5c' : p.mag >= 4.5 ? '#fbbf24' : '#3dff9a') : layer === 'wildfires' ? '#ff6b35' : layer === 'weather' ? '#a78bfa' : (p.severity === 'high' ? '#ff3b5c' : '#fbbf24');
      var rad = layer === 'quakes' ? Math.max(4, Math.min(12, (Number(p.mag) || 2.5) * 1.7)) : layer === 'conflicts' ? 9 : 6;
      L.circleMarker([c[1], c[0]], { radius: rad, color: col, weight: 1.5, fillColor: col, fillOpacity: 0.45 }).bindPopup(popup(f)).addTo(groups[layer]);
    });
    return true;
  }
  async function loadLayer(layer) {
    if (!state[layer]) return;
    status(t('loading') + ' · ' + t(layer));
    var feats = [];
    if (layer === 'quakes') feats = quakeFeatures(await fetchJSON(QUAKE_URL));
    else if (layer === 'wildfires') feats = eonetFeatures(await fetchJSON(EONET_URL + 'wildfires'), 'wildfires');
    else if (layer === 'weather') {
      var a = await fetchJSON(EONET_URL + 'severeStorms');
      var b = await fetchJSON(EONET_URL + 'volcanoes');
      feats = eonetFeatures(a, 'weather').concat(eonetFeatures(b, 'weather'));
    } else if (layer === 'conflicts') feats = conflictFeatures();
    counts[layer] = feats.length;
    data = data.filter(function (f) { return f.properties.layer !== layer; }).concat(feats);
    var drawn = draw(layer, feats);
    paintCounts();
    var msg = t('updated').replace('{t}', new Date().toLocaleTimeString());
    if (!drawn) msg += ' · ' + t('mapOffline');
    status(msg + ' · ' + t('count').replace('{n}', feats.length));
  }
  async function toggle(layer) {
    state[layer] = !state[layer]; saveState();
    if (state[layer]) { await ensureMap(); try { await loadLayer(layer); } catch (e) { status(t('error') + ': ' + (e && e.message || e), 'err'); } }
    else { if (groups[layer] && gtMap) { try { gtMap.removeLayer(groups[layer]); } catch (e) {} } groups[layer] = null; counts[layer] = 0; data = data.filter(function (f) { return f.properties.layer !== layer; }); paintCounts(); status(t('ready')); }
  }
  async function loadAll(force) {
    await ensureMap();
    var active = LAYERS.filter(function (k) { return state[k]; });
    if (!active.length) { status(t('ready')); return; }
    for (var i = 0; i < active.length; i++) { try { await loadLayer(active[i]); } catch (e) { status(t('error') + ': ' + (e && e.message || e), 'err'); } }
    if (force) status(t('updated').replace('{t}', new Date().toLocaleTimeString()));
  }
  function exportGeoJSON() {
    var fc = { type:'FeatureCollection', features:data };
    var txt = JSON.stringify(fc, null, 2);
    try { if (typeof gtDownload === 'function') { gtDownload('hugin-live-osint.geojson', txt, 'application/geo+json'); return; } } catch (e) {}
    try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type:'application/geo+json' })); a.download = 'hugin-live-osint.geojson'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); } catch (e) {}
  }
  function init() {
    if (!els('od-live-body')) return;
    loadState(); render(); schedule();
    var card = els('od-live-card');
    if (card && !bound) { bound = true; card.addEventListener('toggle', function () { if (card.open && LAYERS.some(function (k) { return state[k]; })) loadAll(); }); }
  }
  window.odLiveRender = render;
  window.odLiveApplyLang = function () { render(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
