/* v9.516: Live OSINT layers + OSIRIS launcher (USGS, EONET, TfL CCTV, OpenSky, conflicts). */
(function () {
  'use strict';
  var D = {
    da: { title:'Live OSINT-lag', intro:'Levende lag direkte på kortet. Tænd et lag, og markørerne hentes fra kilden.', osirisTitle:'OSIRIS', osirisHint:'Åbn det fulde OSIRIS-dashboard (fly, CCTV, konflikter, nyheder m.m.). Live-siden kan ikke indlejres, så den åbner i en ny fane. Kører du OSIRIS selv, kan du indsætte din lokale adresse.', open:'Åbn OSIRIS', flightsNote:'Fly og satellitter kræver proxy eller OSIRIS; CCTV, jordskælv, brande og vejr henter direkte.', layers:'Lag', quakes:'Jordskælv', wildfires:'Naturbrande', weather:'Ekstremvejr', conflicts:'Konfliktzoner', flights:'Fly', cctv:'CCTV (London)', refresh:'Opdatér', auto:'Auto-opdatér', off:'Fra', min:'min', time:'Tidsvindue', h1:'1 time', h24:'24 timer', d7:'7 dage', proxy:'Brug CORS-proxy', proxyHint:'Fly (OpenSky) kræver en CORS-proxy fra API & Proxy. CCTV, jordskælv, brande og vejr henter direkte.', noProxy:'Fly kræver en CORS-proxy – sæt den under API & Proxy.', updated:'Opdateret {t}', loading:'Henter', ready:'Klar – tænd et lag.', none:'Ingen data i øjeblikket.', error:'Kunne ikke hente', export:'Eksportér GeoJSON', attribution:'Kilder: USGS · NASA EONET · TfL JamCams · OpenSky · OSIRIS-konfliktzoner (MIT). Kortfliser: Esri/OSM.', mapOffline:'Kortet kan ikke vises – data hentes stadig og kan eksporteres.', source:'Kilde', magnitude:'Styrke', depth:'Dybde', severity:'Alvor', high:'Høj', elevated:'Forhøjet', count:'{n} punkter', flightAlt:'Højde', flightSpeed:'Fart', camera:'Kamera', openStream:'Åbn stream' },
    en: { title:'Live OSINT layers', intro:'Live layers directly on the map. Enable a layer and the markers are fetched from the source.', osirisTitle:'OSIRIS', osirisHint:'Open the full OSIRIS dashboard (flights, CCTV, conflict, news and more). The live site cannot be embedded, so it opens in a new tab. If you self-host OSIRIS, enter your local URL.', open:'Open OSIRIS', flightsNote:'Flights and satellites need a proxy or OSIRIS; CCTV, earthquakes, fires and weather load directly.', layers:'Layers', quakes:'Earthquakes', wildfires:'Wildfires', weather:'Severe weather', conflicts:'Conflict zones', flights:'Flights', cctv:'CCTV (London)', refresh:'Refresh', auto:'Auto-refresh', off:'Off', min:'min', time:'Time window', h1:'1 hour', h24:'24 hours', d7:'7 days', proxy:'Use CORS proxy', proxyHint:'Flights (OpenSky) need a CORS proxy from API & Proxy. CCTV, earthquakes, fires and weather load directly.', noProxy:'Flights need a CORS proxy – set it under API & Proxy.', updated:'Updated {t}', loading:'Loading', ready:'Ready – enable a layer.', none:'No data right now.', error:'Could not fetch', export:'Export GeoJSON', attribution:'Sources: USGS · NASA EONET · TfL JamCams · OpenSky · OSIRIS conflict zones (MIT). Tiles: Esri/OSM.', mapOffline:'The map cannot be shown – data is still fetched and can be exported.', source:'Source', magnitude:'Magnitude', depth:'Depth', severity:'Severity', high:'High', elevated:'Elevated', count:'{n} points', flightAlt:'Altitude', flightSpeed:'Speed', camera:'Camera', openStream:'Open stream' },
    de: { title:'Live-OSINT-Layer', intro:'Live-Layer direkt auf der Karte. Layer einschalten, Marker werden von der Quelle geladen.', osirisTitle:'OSIRIS', osirisHint:'Das vollständige OSIRIS-Dashboard öffnen (Flüge, CCTV, Konflikte, Nachrichten u. a.). Die Live-Seite lässt sich nicht einbetten und öffnet daher in einem neuen Tab. Bei Self-Hosting die lokale URL eintragen.', open:'OSIRIS öffnen', flightsNote:'Flüge und Satelliten benötigen einen Proxy oder OSIRIS; CCTV, Erdbeben, Brände und Wetter laden direkt.', layers:'Layer', quakes:'Erdbeben', wildfires:'Waldbrände', weather:'Unwetter', conflicts:'Konfliktzonen', flights:'Flüge', cctv:'CCTV (London)', refresh:'Aktualisieren', auto:'Auto-Aktualisierung', off:'Aus', min:'Min.', time:'Zeitfenster', h1:'1 Stunde', h24:'24 Stunden', d7:'7 Tage', proxy:'CORS-Proxy verwenden', proxyHint:'Flüge (OpenSky) benötigen einen CORS-Proxy aus API & Proxy. CCTV, Erdbeben, Brände und Wetter laden direkt.', noProxy:'Flüge benötigen einen CORS-Proxy – unter API & Proxy einrichten.', updated:'Aktualisiert {t}', loading:'Lade', ready:'Bereit – Layer einschalten.', none:'Derzeit keine Daten.', error:'Konnte nicht laden', export:'GeoJSON exportieren', attribution:'Quellen: USGS · NASA EONET · TfL JamCams · OpenSky · OSIRIS-Konfliktzonen (MIT). Kacheln: Esri/OSM.', mapOffline:'Die Karte kann nicht angezeigt werden – Daten werden trotzdem geladen und können exportiert werden.', source:'Quelle', magnitude:'Stärke', depth:'Tiefe', severity:'Schwere', high:'Hoch', elevated:'Erhöht', count:'{n} Punkte', flightAlt:'Höhe', flightSpeed:'Tempo', camera:'Kamera', openStream:'Stream öffnen' },
    es: { title:'Capas OSINT en vivo', intro:'Capas en vivo directamente en el mapa. Activa una capa y los marcadores se cargan desde la fuente.', osirisTitle:'OSIRIS', osirisHint:'Abre el panel completo de OSIRIS (vuelos, CCTV, conflictos, noticias y más). El sitio en vivo no se puede incrustar, así que se abre en otra pestaña. Si autoalojas OSIRIS, introduce tu URL local.', open:'Abrir OSIRIS', flightsNote:'Vuelos y satélites necesitan proxy u OSIRIS; CCTV, terremotos, incendios y clima cargan directamente.', layers:'Capas', quakes:'Terremotos', wildfires:'Incendios', weather:'Clima extremo', conflicts:'Zonas de conflicto', flights:'Vuelos', cctv:'CCTV (Londres)', refresh:'Actualizar', auto:'Actualización automática', off:'Desactivada', min:'min', time:'Ventana temporal', h1:'1 hora', h24:'24 horas', d7:'7 días', proxy:'Usar proxy CORS', proxyHint:'Los vuelos (OpenSky) necesitan un proxy CORS de API y proxy. CCTV, terremotos, incendios y clima cargan directamente.', noProxy:'Los vuelos necesitan un proxy CORS: configúralo en API y proxy.', updated:'Actualizado {t}', loading:'Cargando', ready:'Listo: activa una capa.', none:'No hay datos ahora.', error:'No se pudo cargar', export:'Exportar GeoJSON', attribution:'Fuentes: USGS · NASA EONET · TfL JamCams · OpenSky · zonas de conflicto de OSIRIS (MIT). Teselas: Esri/OSM.', mapOffline:'No se puede mostrar el mapa: los datos se cargan igualmente y se pueden exportar.', source:'Fuente', magnitude:'Magnitud', depth:'Profundidad', severity:'Gravedad', high:'Alta', elevated:'Elevada', count:'{n} puntos', flightAlt:'Altitud', flightSpeed:'Velocidad', camera:'Cámara', openStream:'Abrir stream' },
    zh: { title:'实时 OSINT 图层', intro:'地图上的实时图层。开启图层后，标记会从数据源加载。', osirisTitle:'OSIRIS', osirisHint:'打开完整的 OSIRIS 仪表盘（航班、CCTV、冲突、新闻等）。实时站点无法嵌入，因此会在新标签页打开。若自行托管 OSIRIS，可填写本地地址。', open:'打开 OSIRIS', flightsNote:'航班和卫星需要代理或 OSIRIS；CCTV、地震、野火和天气可直接加载。', layers:'图层', quakes:'地震', wildfires:'野火', weather:'极端天气', conflicts:'冲突区域', flights:'航班', cctv:'CCTV（伦敦）', refresh:'刷新', auto:'自动刷新', off:'关闭', min:'分钟', time:'时间范围', h1:'1 小时', h24:'24 小时', d7:'7 天', proxy:'使用 CORS 代理', proxyHint:'航班（OpenSky）需要 API 与代理中的 CORS 代理。CCTV、地震、野火和天气可直接加载。', noProxy:'航班需要 CORS 代理——请在 API 与代理中设置。', updated:'已更新 {t}', loading:'加载中', ready:'就绪——请开启图层。', none:'当前没有数据。', error:'无法获取', export:'导出 GeoJSON', attribution:'数据源：USGS · NASA EONET · TfL JamCams · OpenSky · OSIRIS 冲突区域（MIT）。底图：Esri/OSM。', mapOffline:'无法显示地图——数据仍会加载并可导出。', source:'来源', magnitude:'震级', depth:'深度', severity:'严重程度', high:'高', elevated:'升高', count:'{n} 个点', flightAlt:'高度', flightSpeed:'速度', camera:'摄像头', openStream:'打开视频流' },
    ru: { title:'Живые слои OSINT', intro:'Живые слои прямо на карте. Включите слой, и маркеры загрузятся из источника.', osirisTitle:'OSIRIS', osirisHint:'Открыть полную панель OSIRIS (рейсы, CCTV, конфликты, новости и др.). Живой сайт нельзя встроить, поэтому он открывается в новой вкладке. При самостоятельном хостинге укажите локальный адрес.', open:'Открыть OSIRIS', flightsNote:'Рейсы и спутники требуют прокси или OSIRIS; CCTV, землетрясения, пожары и погода загружаются напрямую.', layers:'Слои', quakes:'Землетрясения', wildfires:'Пожары', weather:'Экстремальная погода', conflicts:'Зоны конфликтов', flights:'Рейсы', cctv:'CCTV (Лондон)', refresh:'Обновить', auto:'Автообновление', off:'Выкл.', min:'мин', time:'Интервал', h1:'1 час', h24:'24 часа', d7:'7 дней', proxy:'Использовать CORS-прокси', proxyHint:'Рейсам (OpenSky) нужен CORS-прокси из API и прокси. CCTV, землетрясения, пожары и погода загружаются напрямую.', noProxy:'Рейсам нужен CORS-прокси — настройте его в API и прокси.', updated:'Обновлено {t}', loading:'Загрузка', ready:'Готово — включите слой.', none:'Сейчас нет данных.', error:'Не удалось загрузить', export:'Экспорт GeoJSON', attribution:'Источники: USGS · NASA EONET · TfL JamCams · OpenSky · зоны конфликтов OSIRIS (MIT). Тайлы: Esri/OSM.', mapOffline:'Карта недоступна — данные всё равно загружаются и доступны для экспорта.', source:'Источник', magnitude:'Магнитуда', depth:'Глубина', severity:'Серьёзность', high:'Высокая', elevated:'Повышенная', count:'{n} точек', flightAlt:'Высота', flightSpeed:'Скорость', camera:'Камера', openStream:'Открыть поток' }
  };
  var EXTRA = {
    da:{iss:'ISS (live)',cctv_ca:'CCTV (Californien)',saveCase:'Gem til sag',loadCase:'Indlæs fra sag',noCase:'Ingen aktiv sag.',saved:'Lag gemt i sagen.',loaded:'Lag indlæst fra sagen.',noSaved:'Ingen gemte lag til denne sag.'},
    en:{iss:'ISS (live)',cctv_ca:'CCTV (California)',saveCase:'Save to case',loadCase:'Load from case',noCase:'No active case.',saved:'Layers saved to the case.',loaded:'Layers loaded from the case.',noSaved:'No saved layers for this case.'},
    de:{iss:'ISS (live)',cctv_ca:'CCTV (Kalifornien)',saveCase:'Im Fall speichern',loadCase:'Aus Fall laden',noCase:'Kein aktiver Fall.',saved:'Layer im Fall gespeichert.',loaded:'Layer aus dem Fall geladen.',noSaved:'Keine gespeicherten Layer für diesen Fall.'},
    es:{iss:'ISS (en vivo)',cctv_ca:'CCTV (California)',saveCase:'Guardar en caso',loadCase:'Cargar del caso',noCase:'No hay caso activo.',saved:'Capas guardadas en el caso.',loaded:'Capas cargadas del caso.',noSaved:'No hay capas guardadas para este caso.'},
    zh:{iss:'ISS（实时）',cctv_ca:'CCTV（加利福尼亚）',saveCase:'保存到案件',loadCase:'从案件加载',noCase:'没有活动案件。',saved:'图层已保存到案件。',loaded:'已从案件加载图层。',noSaved:'此案件没有保存的图层。'},
    ru:{iss:'МКС (онлайн)',cctv_ca:'CCTV (Калифорния)',saveCase:'Сохранить в дело',loadCase:'Загрузить из дела',noCase:'Нет активного дела.',saved:'Слои сохранены в деле.',loaded:'Слои загружены из дела.',noSaved:'Для этого дела нет сохранённых слоёв.'}
  };
  var LAYERS = ['quakes', 'wildfires', 'weather', 'conflicts', 'flights', 'cctv', 'cctv_ca', 'iss'];
  var STORE = 'od_live_layers_v1', URLKEY = 'od_osiris_url';
  var state = {}, groups = {}, counts = { quakes:0, wildfires:0, weather:0, conflicts:0, flights:0, cctv:0, cctv_ca:0, iss:0 }, data = [], timer = null, refreshMin = 10, timeRange = 24, useProxy = false, bound = false, zoomBound = false, zoomTimer = null;
  var USGS = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/';
  var QUAKE_FEED = { 1: 'all_hour.geojson', 24: '2.5_day.geojson', 168: '4.5_week.geojson' };
  var EONET_URL = 'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=100&category=';
  var CCTV_URL = 'https://api.tfl.gov.uk/Place/Type/JamCam';
  var CALTRANS_URL = 'https://cwwp2.dot.ca.gov/data/d3/cctv/cctvStatusD03.json';
  var ISS_URL = 'https://api.wheretheiss.at/v1/satellites/25544';
  var CASE_STATE = 'od_live_case_state_v1';
  var ZONES = [
    ['Ukraine', 49.0, 32.0, 'high'], ['Gaza', 31.4, 34.4, 'high'], ['Sudan', 15.5, 30.5, 'high'], ['Myanmar', 19.8, 96.0, 'high'],
    ['DRC', -2.5, 23.0, 'high'], ['Yemen', 15.5, 48.0, 'high'], ['Syria', 35.0, 38.5, 'high'], ['Lebanon', 33.9, 35.9, 'high'],
    ['Sahel', 15.0, 0.0, 'high'], ['Somalia', 5.0, 46.0, 'high'], ['Red Sea', 15.0, 41.0, 'high'], ['Taiwan Strait', 24.0, 119.5, 'elevated'],
    ['Korean DMZ', 38.0, 127.0, 'elevated'], ['Iraq', 33.0, 44.0, 'elevated'], ['Ethiopia', 9.0, 40.0, 'elevated']
  ];
  function lang() { try { var s = localStorage.getItem('dork_engine_lang'); if (s && D[s]) return s; } catch (e) {} var e = document.getElementById('languageSelect'); return (e && D[e.value]) ? e.value : 'da'; }
  function t(k) { var e = EXTRA[lang()] || {}; if (e[k] != null) return e[k]; var d = D[lang()] || D.en; return d[k] == null ? (D.en[k] || k) : d[k]; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
  function loadState() { try { var o = JSON.parse(localStorage.getItem(STORE) || '{}'); LAYERS.forEach(function (k) { state[k] = !!o[k]; }); refreshMin = Number(o.refresh) || 0; timeRange = [1,24,168].indexOf(Number(o.time)) >= 0 ? Number(o.time) : 24; useProxy = !!o.proxy; } catch (e) { LAYERS.forEach(function (k) { state[k] = false; }); } }
  function saveState() { try { var o = {}; LAYERS.forEach(function (k) { o[k] = !!state[k]; }); o.refresh = refreshMin; o.time = timeRange; o.proxy = useProxy; localStorage.setItem(STORE, JSON.stringify(o)); } catch (e) {} }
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
      '<p class="od-live-note">' + esc(t('flightsNote')) + '</p></div>' +
      '<div class="od-live-h">' + esc(t('layers')) + '</div><div class="od-live-grid">' + btns + '</div>' +
      '<div class="od-live-row od-live-actions"><button type="button" class="btn btn-secondary btn-sm" id="od-live-refresh">↻ ' + esc(t('refresh')) + '</button>' +
      '<label class="od-live-auto">' + esc(t('auto')) + ' <select id="od-live-auto">' +
      [0, 5, 10, 15].map(function (m) { return '<option value="' + m + '"' + (refreshMin === m ? ' selected' : '') + '>' + (m ? m + ' ' + t('min') : t('off')) + '</option>'; }).join('') + '</select></label>' +
      '<label class="od-live-auto">' + esc(t('time')) + ' <select id="od-live-time">' +
      [[1,t('h1')],[24,t('h24')],[168,t('d7')]].map(function (x) { return '<option value="' + x[0] + '"' + (timeRange === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label>' +
      '<label class="od-live-auto od-live-proxy"><input type="checkbox" id="od-live-proxy"' + (useProxy ? ' checked' : '') + '/> ' + esc(t('proxy')) + '</label>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="od-live-export">' + esc(t('export')) + '</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="od-live-save">' + esc(t('saveCase')) + '</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="od-live-load">' + esc(t('loadCase')) + '</button></div>' +
      '<p class="od-live-note">' + esc(t('proxyHint')) + '</p>' +
      '<div id="od-live-status" class="od-live-status"></div><p class="od-live-note">' + esc(t('attribution')) + '</p>';
    paintCounts();
    var u = els('od-osiris-url'); if (u) u.addEventListener('change', saveURL);
    var op = els('od-osiris-open'); if (op) op.addEventListener('click', function () { saveURL(); try { window.open(osirisURL(), '_blank', 'noopener'); } catch (e) {} });
    b.querySelectorAll('.od-live-btn').forEach(function (x) { x.addEventListener('click', function () { toggle(x.getAttribute('data-layer')); }); });
    var rf = els('od-live-refresh'); if (rf) rf.addEventListener('click', function () { loadAll(true); });
    var au = els('od-live-auto'); if (au) au.addEventListener('change', function () { refreshMin = Number(au.value) || 0; saveState(); schedule(); });
    var tm = els('od-live-time'); if (tm) tm.addEventListener('change', function () { timeRange = Number(tm.value) || 24; saveState(); ['quakes', 'wildfires', 'weather'].forEach(function (k) { if (state[k]) loadLayer(k).catch(function (e) { status(t('error') + ': ' + (e && e.message || e), 'err'); }); }); });
    var px = els('od-live-proxy'); if (px) px.addEventListener('change', function () { useProxy = !!px.checked; saveState(); if (state.flights) loadLayer('flights').catch(function (e) { status(t('error') + ': ' + (e && e.message || e), 'err'); }); });
    var ex = els('od-live-export'); if (ex) ex.addEventListener('click', exportGeoJSON);
    var sv = els('od-live-save'); if (sv) sv.addEventListener('click', saveToCase);
    var ld = els('od-live-load'); if (ld) ld.addEventListener('click', loadFromCase);
    status(data.length ? t('updated').replace('{t}', new Date().toLocaleTimeString()) : t('ready'));
  }
  function paintCounts() {
    LAYERS.forEach(function (k) { var n = els('od-live-n-' + k); if (n) n.textContent = counts[k] || 0; });
    var total = LAYERS.reduce(function (a, k) { return a + (counts[k] || 0); }, 0);
    var c = els('od-live-count'); if (c) c.textContent = total;
    var body = els('od-live-body'); if (body) body.querySelectorAll('.od-live-btn').forEach(function (b) { b.classList.toggle('on', !!state[b.getAttribute('data-layer')]); });
  }
  function schedule() { if (timer) { clearInterval(timer); timer = null; } if (refreshMin > 0) timer = setInterval(function () { if (els('od-live-card') && els('od-live-card').open) loadAll(); }, refreshMin * 60000); }
  function proxyBase() { var e = els('api-proxy-url'); return (e && e.value || '').trim(); }
  function maybeProxy(url) { if (!useProxy) return url; var p = proxyBase(); return p ? p + encodeURIComponent(url) : url; }
  function bindZoom() {
    if (!gtMap || zoomBound) return; zoomBound = true;
    gtMap.on('zoomend', function () {
      if (zoomTimer) clearTimeout(zoomTimer);
      zoomTimer = setTimeout(function () {
        ['flights', 'cctv'].forEach(function (k) { if (state[k]) draw(k, data.filter(function (f) { return f.properties.layer === k; })); });
      }, 220);
    });
  }
  async function ensureMap() { try { if (typeof gtEnsureMap === 'function') { var m = await gtEnsureMap(); bindZoom(); return m; } } catch (e) {} return null; }
  function pointFeature(layer, lat, lon, props) { return { type:'Feature', geometry:{ type:'Point', coordinates:[lon, lat] }, properties: Object.assign({ layer:layer }, props) }; }
  async function fetchJSON(url) {
    var ctrl = new AbortController(), tid = setTimeout(function () { ctrl.abort(); }, 15000);
    try { var r = await fetch(url, { signal: ctrl.signal, cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
    finally { clearTimeout(tid); }
  }
  function cutoff() { return Date.now() - timeRange * 3600000; }
  function quakeFeatures(j) {
    var out = [], cut = cutoff();
    (j.features || []).forEach(function (f) {
      var p = f.properties || {}, c = (f.geometry || {}).coordinates || [];
      if (!Number.isFinite(c[0]) || !Number.isFinite(c[1])) return;
      if (p.time && p.time < cut) return;
      out.push(pointFeature('quakes', c[1], c[0], { title: p.place || 'Earthquake', mag: p.mag, depth: c[2], time: p.time, url: p.url }));
    });
    return out;
  }
  function eonetFeatures(j, layer) {
    var out = [], cut = cutoff();
    (j.events || []).forEach(function (ev) {
      var geo = (ev.geometry || []).slice(-1)[0]; if (!geo) return;
      var lat = null, lon = null, cs = geo.coordinates;
      if (geo.type === 'Point') { lon = cs[0]; lat = cs[1]; }
      else if (geo.type === 'Polygon' && cs[0]) { var a = cs[0]; lon = a.reduce(function (s, x) { return s + x[0]; }, 0) / a.length; lat = a.reduce(function (s, x) { return s + x[1]; }, 0) / a.length; }
      else if (geo.type === 'MultiPolygon' && cs[0] && cs[0][0]) { var b = cs[0][0]; lon = b.reduce(function (s, x) { return s + x[0]; }, 0) / b.length; lat = b.reduce(function (s, x) { return s + x[1]; }, 0) / b.length; }
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      var when = Date.parse(geo.date || ''); if (when && when < cut) return;
      var src = (ev.sources && ev.sources[0] && ev.sources[0].url) || '';
      out.push(pointFeature(layer, lat, lon, { title: ev.title || 'Event', category: ((ev.categories && ev.categories[0]) || {}).title || '', date: geo.date || '', magnitude: geo.magnitudeValue, unit: geo.magnitudeUnit, url: src, eonet: ev.id }));
    });
    return out;
  }
  function conflictFeatures() { return ZONES.map(function (z) { return pointFeature('conflicts', z[1], z[2], { title:z[0], severity:z[3] }); }); }
  function cctvFeatures(j) {
    return (Array.isArray(j) ? j : []).map(function (c) {
      var p = {}; (c.additionalProperties || []).forEach(function (x) { if (x && x.key) p[x.key] = x.value; });
      var lat = Number(c.lat), lon = Number(c.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      return pointFeature('cctv', lat, lon, { title: c.commonName || c.id || 'Camera', image: p.imageUrl || '', video: p.videoUrl || '', camera: c.id || '' });
    }).filter(Boolean);
  }
  function flightFeatures(j) {
    return (j.states || []).slice(0, 400).map(function (s) {
      var lon = s[5], lat = s[6];
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      return pointFeature('flights', lat, lon, { title: String(s[1] || s[0] || '').trim() || String(s[0] || ''), country: s[2] || '', alt: s[7], speed: s[9], heading: s[10], icao: s[0] || '' });
    }).filter(Boolean);
  }
  async function fetchFlights() {
    if (!proxyBase()) throw new Error(t('noProxy'));
    if (!gtMap || !gtMap.getBounds) throw new Error(t('mapOffline'));
    var b = gtMap.getBounds();
    var url = 'https://opensky-network.org/api/states/all?lamin=' + b.getSouth().toFixed(3) + '&lomin=' + b.getWest().toFixed(3) + '&lamax=' + b.getNorth().toFixed(3) + '&lomax=' + b.getEast().toFixed(3);
    return flightFeatures(await fetchJSON(maybeProxy(url)));
  }
  function caltransFeatures(j) {
    var out = [];
    ((j && j.data) || []).forEach(function (row) {
      var c = row && row.cctv; if (!c || !c.location) return;
      if (String(c.inService) === 'false') return;
      var lat = Number(c.location.latitude), lon = Number(c.location.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      var img = (c.imageData && c.imageData.static && c.imageData.static.currentImageURL) || '';
      var vid = (c.imageData && c.imageData.streamingVideoURL) || '';
      out.push(pointFeature('cctv_ca', lat, lon, { title: c.location.locationName || c.location.nearbyPlace || 'Camera', image: img, video: vid, camera: 'Caltrans ' + (c.location.district || '') }));
    });
    return out;
  }
  async function issFeatures() {
    var j = await fetchJSON(ISS_URL);
    var lat = Number(j.latitude), lon = Number(j.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [];
    return [pointFeature('iss', lat, lon, { title: 'ISS', alt: j.altitude, speed: j.velocity, url: 'https://wheretheiss.at/' })];
  }
  function caseId() { try { return localStorage.getItem('od-case-active') || ''; } catch (e) { return ''; } }
  function saveToCase() {
    var id = caseId(); if (!id) { status(t('noCase'), 'warn'); return; }
    var st = { layers: {}, time: timeRange, refresh: refreshMin, proxy: useProxy };
    LAYERS.forEach(function (k) { st.layers[k] = !!state[k]; });
    try { if (gtMap && gtMap.getCenter) { var c = gtMap.getCenter(); st.center = [c.lat, c.lng]; st.zoom = gtMap.getZoom(); } } catch (e) { }
    var all = {}; try { all = JSON.parse(localStorage.getItem(CASE_STATE) || '{}'); } catch (e) { }
    all[id] = st; try { localStorage.setItem(CASE_STATE, JSON.stringify(all)); } catch (e) { }
    status(t('saved'));
  }
  async function loadFromCase() {
    var id = caseId(); if (!id) { status(t('noCase'), 'warn'); return; }
    var all = {}; try { all = JSON.parse(localStorage.getItem(CASE_STATE) || '{}'); } catch (e) { }
    var st = all[id]; if (!st) { status(t('noSaved'), 'warn'); return; }
    timeRange = [1,24,168].indexOf(Number(st.time)) >= 0 ? Number(st.time) : 24; refreshMin = Number(st.refresh) || 0; useProxy = !!st.proxy;
    LAYERS.forEach(function (k) { state[k] = !!(st.layers && st.layers[k]); });
    saveState(); render(); await ensureMap();
    if (gtMap && st.center && st.zoom && gtMap.setView) { try { gtMap.setView(st.center, st.zoom); } catch (e) { } }
    await loadAll(true); status(t('loaded'));
  }
  function popup(f) {
    var p = f.properties, h = '<b>' + esc(p.title) + '</b>';
    if (p.mag != null) h += '<br>' + esc(t('magnitude')) + ': ' + esc(p.mag) + (p.depth != null ? ' · ' + esc(t('depth')) + ': ' + esc(p.depth) + ' km' : '');
    if (p.category) h += '<br>' + esc(p.category) + (p.magnitude != null ? ' · ' + esc(p.magnitude) + ' ' + esc(p.unit || '') : '');
    if (p.severity) h += '<br>' + esc(t('severity')) + ': ' + esc(t(p.severity));
    if (p.country) h += '<br>' + esc(p.country);
    if (p.alt != null) h += '<br>' + esc(t('flightAlt')) + ': ' + esc(Math.round(p.alt)) + ' m';
    if (p.speed != null) h += ' · ' + esc(t('flightSpeed')) + ': ' + esc(Math.round(p.speed * 3.6)) + ' km/h';
    if (p.camera) h += '<br><small>' + esc(t('camera')) + ': ' + esc(p.camera) + '</small>';
    if (p.speed != null && !p.speedUnit) h += '<br>' + esc(t('flightSpeed')) + ': ' + esc(Math.round(p.speed)) + ' m/s';
    if (p.date) h += '<br><small>' + esc(String(p.date).slice(0, 10)) + '</small>';
    if (p.image) h += '<br><img src="' + esc(p.image) + '" alt="" loading="lazy" style="width:220px;max-width:100%;border-radius:5px;margin-top:8px"/>';
    if (p.video) h += '<br><a href="' + esc(p.video) + '" target="_blank" rel="noopener">' + esc(t('openStream')) + ' ↗</a>';
    if (p.url) h += '<br><a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(t('source')) + ' ↗</a>';
    return h;
  }
  function clusterIcon(n) { return L.divIcon({ className: '', html: '<div class="od-live-cluster">' + n + '</div>', iconSize: [36, 36], iconAnchor: [18, 18] }); }
  function planeIcon() { return L.divIcon({ className: '', html: '<div class="od-live-plane">✈</div>', iconSize: [22, 22], iconAnchor: [11, 11] }); }
  function draw(layer, feats) {
    if (!window.L || !gtMap) return false;
    if (groups[layer]) { try { gtMap.removeLayer(groups[layer]); } catch (e) {} }
    groups[layer] = L.layerGroup().addTo(gtMap);
    var z = gtMap.getZoom(), clusterable = (layer === 'cctv' || layer === 'cctv_ca' || layer === 'flights');
    var cell = !clusterable ? 0 : z >= 9 ? 0 : z >= 7 ? 0.5 : z >= 5 ? 2 : 8;
    var buckets = {}, singles = [];
    if (cell > 0) {
      feats.forEach(function (f) {
        var c = f.geometry.coordinates, k = Math.floor((c[1] + 90) / cell) + ':' + Math.floor((c[0] + 180) / cell);
        (buckets[k] = buckets[k] || []).push(f);
      });
      Object.keys(buckets).forEach(function (k) {
        var arr = buckets[k];
        if (arr.length === 1) { singles.push(arr[0]); return; }
        var lat = 0, lon = 0;
        arr.forEach(function (f) { lat += f.geometry.coordinates[1]; lon += f.geometry.coordinates[0]; });
        L.marker([lat / arr.length, lon / arr.length], { icon: clusterIcon(arr.length) }).on('click', function () { gtMap.setView([lat / arr.length, lon / arr.length], Math.min(13, gtMap.getZoom() + 2)); }).addTo(groups[layer]);
      });
      singles.forEach(function (f) { addPoint(layer, f); });
    } else feats.forEach(function (f) { addPoint(layer, f); });
    return true;
  }
  function addPoint(layer, f) {
    var c = f.geometry.coordinates, p = f.properties;
    if (layer === 'flights') {
      L.marker([c[1], c[0]], { icon: planeIcon() }).bindPopup(popup(f)).addTo(groups[layer]);
      return;
    }
    var col = layer === 'quakes' ? (p.mag >= 6 ? '#ff3b5c' : p.mag >= 4.5 ? '#fbbf24' : '#3dff9a') : layer === 'wildfires' ? '#ff6b35' : layer === 'weather' ? '#a78bfa' : layer === 'cctv' ? '#22d3ee' : layer === 'cctv_ca' ? '#f59e0b' : layer === 'iss' ? '#e879f9' : (p.severity === 'high' ? '#ff3b5c' : '#fbbf24');
    var rad = layer === 'quakes' ? Math.max(4, Math.min(12, (Number(p.mag) || 2.5) * 1.7)) : layer === 'conflicts' ? 9 : layer === 'cctv' ? 6 : 6;
    L.circleMarker([c[1], c[0]], { radius: rad, color: col, weight: 1.5, fillColor: col, fillOpacity: 0.45 }).bindPopup(popup(f)).addTo(groups[layer]);
  }
  async function loadLayer(layer) {
    if (!state[layer]) return;
    status(t('loading') + ' · ' + t(layer));
    var feats = [];
    if (layer === 'quakes') feats = quakeFeatures(await fetchJSON(USGS + (QUAKE_FEED[timeRange] || QUAKE_FEED[24])));
    else if (layer === 'wildfires') feats = eonetFeatures(await fetchJSON(EONET_URL + 'wildfires'), 'wildfires');
    else if (layer === 'weather') {
      var a = await fetchJSON(EONET_URL + 'severeStorms');
      var b = await fetchJSON(EONET_URL + 'volcanoes');
      feats = eonetFeatures(a, 'weather').concat(eonetFeatures(b, 'weather'));
    } else if (layer === 'conflicts') feats = conflictFeatures();
    else if (layer === 'cctv') feats = cctvFeatures(await fetchJSON(CCTV_URL));
    else if (layer === 'cctv_ca') feats = caltransFeatures(await fetchJSON(CALTRANS_URL));
    else if (layer === 'iss') feats = await issFeatures();
    else if (layer === 'flights') feats = await fetchFlights();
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
