        /* v9.509: synlig fuld backup & gendannelse */
        (function () {
            'use strict';
            var T = {
                da: { title: 'Fuld backup & gendannelse', backup: 'Download fuld backup', restore: 'Gendan backup', hint: 'Backup indeholder alle data i browseren. Du kan vælge kryptering ved download. Gendannelse overskriver alle nuværende data.', warn: 'Gendannelse overskriver alle nuværende data. Fortsæt?', empty: 'Backup-funktionen er ikke tilgængelig.' },
                en: { title: 'Full backup & restore', backup: 'Download full backup', restore: 'Restore backup', hint: 'The backup contains all browser data. You can choose encryption when downloading. Restoring overwrites all current data.', warn: 'Restoring overwrites all current data. Continue?', empty: 'Backup function is not available.' },
                de: { title: 'Vollständige Sicherung & Wiederherstellung', backup: 'Vollständige Sicherung herunterladen', restore: 'Sicherung wiederherstellen', hint: 'Die Sicherung enthält alle Browserdaten. Beim Herunterladen kann Verschlüsselung gewählt werden. Wiederherstellen überschreibt alle aktuellen Daten.', warn: 'Wiederherstellen überschreibt alle aktuellen Daten. Fortfahren?', empty: 'Sicherungsfunktion nicht verfügbar.' },
                es: { title: 'Copia completa y restauración', backup: 'Descargar copia completa', restore: 'Restaurar copia', hint: 'La copia contiene todos los datos del navegador. Puedes elegir cifrado al descargar. Restaurar sobrescribe todos los datos actuales.', warn: 'Restaurar sobrescribe todos los datos actuales. ¿Continuar?', empty: 'La función de copia no está disponible.' },
                zh: { title: '完整备份与恢复', backup: '下载完整备份', restore: '恢复备份', hint: '备份包含浏览器中的所有数据。下载时可选择加密。恢复将覆盖所有当前数据。', warn: '恢复将覆盖所有当前数据。是否继续？', empty: '备份功能不可用。' },
                ru: { title: 'Полная резервная копия и восстановление', backup: 'Скачать полную копию', restore: 'Восстановить копию', hint: 'Копия содержит все данные браузера. При скачивании можно выбрать шифрование. Восстановление перезапишет все текущие данные.', warn: 'Восстановление перезапишет все текущие данные. Продолжить?', empty: 'Функция резервного копирования недоступна.' }
            };
            function lang() { try { var s = odLsGet('dork_engine_lang'); if (s) return s; } catch (e) { } var e = document.getElementById('languageSelect'); return (e && e.value) || 'da'; }
            function t() { return T[lang()] || T.en; }
            function render() {
                var box = document.getElementById('od-backup-ui'); if (!box) return;
                var d = t();
                box.innerHTML = '<h4>' + d.title + '</h4>' +
                    '<div class="od-backup-row"><button type="button" class="btn btn-sm btn-secondary" id="od-bak-full">' + d.backup + '</button>' +
                    '<button type="button" class="btn btn-sm btn-secondary" id="od-bak-restore">' + d.restore + '</button>' +
                    '<input type="file" id="od-bak-file" accept=".json,application/json" hidden></div>' +
                    '<p class="od-backup-hint">' + d.hint + '</p>';
                var full = document.getElementById('od-bak-full');
                if (full) full.addEventListener('click', function () {
                    if (typeof window.odFullBackup === 'function') window.odFullBackup();
                    else if (window.odToast) odToast(d.empty, 'err');
                });
                var btn = document.getElementById('od-bak-restore');
                var file = document.getElementById('od-bak-file');
                if (btn && file) btn.addEventListener('click', function () {
                    if (!window.confirm(d.warn)) return;
                    file.click();
                });
                if (file) file.addEventListener('change', function () {
                    if (typeof window.odFullRestore === 'function') window.odFullRestore(this);
                });
            }
            window.odBackupRender = render;
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(render, 0); });
            else setTimeout(render, 0);
        })();
/* updated by tools/check-engines.js --write-src; empty until first CI run */
window.OD_ENGINE_HEALTH = {};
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
/* v9.515: flyt fejlplacerede værktøjer fra Hurtige Værktøjer til de rigtige faner. */
(function () {
  'use strict';
  function cardOf(id) { var e = document.getElementById(id); return e ? e.closest('.card') : null; }
  function move() {
    var net = document.getElementById('bc-net-tab'), id = document.getElementById('bc-id-tab');
    var tools = document.getElementById('tools-tab');
    if (!net || !id || !tools) return;
    var netGrid = net.querySelector('.grid-2');
    var idGrid = id.querySelector('.grid-2');
    var emlCard = cardOf('od-eml-card');
    if (emlCard) {
      var h4 = emlCard.querySelector('h4');
      if (h4 && !emlCard.querySelector('h3')) {
        var h3 = document.createElement('h3');
        h3.innerHTML = h4.innerHTML;
        var key = h4.getAttribute('data-soc-key');
        if (key) h3.setAttribute('data-soc-key', key);
        h4.replaceWith(h3);
      }
    }
    var moves = [
      [cardOf('rep-target'), netGrid],
      [cardOf('dns-input'), netGrid],
      [cardOf('url-analyzer-input'), netGrid],
      [document.getElementById('od-ipintel-card'), netGrid],
      [document.getElementById('od-ct-card'), netGrid],
      [document.getElementById('od-asn-card'), netGrid],
      [document.getElementById('od-soc-card'), idGrid],
      [cardOf('od-eml-card'), idGrid]
    ];
    moves.forEach(function (m) {
      var c = m[0], parent = m[1];
      if (!c || !parent) return;
      c.removeAttribute('data-od-tool-group');
      c.removeAttribute('data-od-hidden');
      parent.appendChild(c);
    });
    /* v9.531: OSINT Timestamp skal altid stå nederst i Netværk & domæne,
       efter de flyttede kort, så de øvrige kort står side om side. */
    var tsdec = document.getElementById('od-tsdec-card');
    if (tsdec && tsdec.parentNode) tsdec.parentNode.appendChild(tsdec);
    document.querySelectorAll('#od-tool-nav [data-od-tool-group="net"], #od-tool-nav [data-od-tool-group="id"], #od-tool-nav [data-od-tool-group="local"]').forEach(function (b) { b.remove(); });
    var active = document.querySelector('#od-tool-nav .od-tool-active');
    if (!active) { var first = document.querySelector('#od-tool-nav [data-od-tool-group]'); if (first) first.classList.add('od-tool-active'); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', move); else move();
})();
/* v9.518: preset health – last verified + dead-engine marks from CI. */
(function () {
  'use strict';
  function data() { return window.OD_PRESET_HEALTH || { checkedAt:'', counts:{}, presets:{} }; }
  function engineId(name) {
    var n = String(name || '').trim().toLowerCase(); if (!n) return '';
    var btns = document.querySelectorAll('#search-engine-list .engine-btn[data-engine]');
    for (var i = 0; i < btns.length; i++) {
      var c = btns[i].cloneNode(true);
      c.querySelectorAll('.eng-type-badge,.eng-health-badge').forEach(function (x) { x.remove(); });
      if ((c.textContent || '').trim().replace(/\s+/g, ' ').toLowerCase() === n) return btns[i].getAttribute('data-engine');
    }
    return '';
  }
  function health(value, engine) {
    var d = data(), e = d.presets && d.presets[String(value || '')];
    var state = e && e.state ? String(e.state).toUpperCase() : '';
    var id = engineId(engine);
    var eh = (window.OD_ENGINE_HEALTH || {})[id] || '';
    if (eh === 'MISSING' || eh === 'EMPTY' || state === 'DEAD_ENGINE') state = 'DEAD_ENGINE';
    else if (!state) state = d.checkedAt ? 'OK' : 'UNKNOWN';
    return { state: state === 'DEAD_ENGINE' ? 'dead' : state === 'OK' ? 'ok' : 'unknown', checkedAt: (e && e.checkedAt) || d.checkedAt || '', engine: engine || '', engineId: id };
  }
  function summary() {
    var d = data(), dead = Number(d.counts && d.counts.dead) || 0;
    return { checkedAt: d.checkedAt || '', dead: dead, total: Number(d.counts && d.counts.total) || 0 };
  }
  window.odPresetHealth = health;
  window.odPresetHealthSummary = summary;
})();
/* generated by tools/check-presets.js – do not edit by hand */
window.OD_PRESET_HEALTH = {"checkedAt":"2026-12-04T13:42:49.144Z","counts":{"total":793,"dead":0},"presets":{}};
/* v9.519: accessibility + lazy dashboard render. */
(function () {
  'use strict';
  function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }
  function initSkip() {
    if (document.querySelector('.skip-link')) return;
    var main = document.querySelector('main.workspace');
    if (main && !main.id) main.id = 'main-workspace';
    if (main) main.setAttribute('tabindex', '-1');
    var a = document.createElement('a');
    a.className = 'skip-link'; a.href = '#main-workspace'; a.textContent = 'Skip to content';
    document.body.insertBefore(a, document.body.firstChild);
  }
  function initTabs() {
    var list = document.getElementById('tab-list'); if (!list) return;
    var lis = Array.prototype.slice.call(list.querySelectorAll('li'));
    lis.forEach(function (li) {
      var m = String(li.getAttribute('onclick') || '').match(/skiftFane\('([^']+)'/);
      var sec = m ? m[1] : '';
      li.setAttribute('role', 'tab');
      li.setAttribute('tabindex', '0');
      if (sec) { li.setAttribute('aria-controls', sec); if (!li.id) li.id = 'tabbtn-' + sec; }
      if (!li.getAttribute('aria-selected')) li.setAttribute('aria-selected', li.classList.contains('active') ? 'true' : 'false');
      li.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); li.click(); }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var i = lis.indexOf(li), n = e.key === 'ArrowRight' ? (i + 1) % lis.length : (i - 1 + lis.length) % lis.length;
          lis[n].focus();
        }
      });
    });
    sync();
    var orig = window.skiftFane;
    if (typeof orig === 'function' && !orig.__a11yWrapped) {
      var wrapped = function () { var r = orig.apply(this, arguments); setTimeout(sync, 0); return r; };
      wrapped.__a11yWrapped = true; window.skiftFane = wrapped;
    }
  }
  function sync() {
    var list = document.getElementById('tab-list'); if (!list) return;
    list.querySelectorAll('li').forEach(function (li) {
      var sec = li.getAttribute('aria-controls');
      var active = sec ? !!document.getElementById(sec) && document.getElementById(sec).classList.contains('active') : li.classList.contains('active');
      li.setAttribute('aria-selected', active ? 'true' : 'false');
      li.setAttribute('tabindex', active ? '0' : '-1');
      if (active) li.classList.add('active'); else li.classList.remove('active');
    });
  }
  function trap(e) {
    if (e.key !== 'Tab') return;
    var ov = document.querySelector('.od-enc-overlay.on, #od-lock-screen');
    if (!ov) return;
    var f = Array.prototype.slice.call(ov.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function labels() {
    document.querySelectorAll('button.transparent-control').forEach(function (b) {
      if (!b.getAttribute('aria-label') && b.title) b.setAttribute('aria-label', b.title);
    });
  }
  function lazyDashboard(e) {
    var li = e.target && e.target.closest ? e.target.closest('#tab-list li') : null;
    if (!li) return;
    if (String(li.getAttribute('onclick') || '').indexOf('dashboard-tab') < 0) return;
    setTimeout(function () {
      var run = function () { try { if (typeof window.renderDashboard === 'function') window.renderDashboard(); } catch (err) { } };
      if (typeof window.odLoadVendor === 'function') window.odLoadVendor('chart').then(run, run); else run();
    }, 90);
  }
  ready(function () { initSkip(); initTabs(); labels(); document.addEventListener('keydown', trap); document.addEventListener('click', lazyDashboard); });
})();
/* v9.519: PWA registration when served over http(s); file:// keeps working. */
(function () {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', function () {
    try { navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () { }); } catch (e) { }
  });
})();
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
/* v9.521: opt-in clipboard auto-clear after 60 seconds. */
(function () {
  'use strict';
  if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') return;
  var orig = navigator.clipboard.writeText.bind(navigator.clipboard), wrapped = false;
  try {
    navigator.clipboard.writeText = function (text) {
      return orig(text).then(function (r) {
        try {
          if (localStorage.getItem('od_clip_clear') === '1' && String(text || '').length) {
            setTimeout(function () {
              try { if (localStorage.getItem('od_clip_clear') === '1' && document.hasFocus()) orig(''); } catch (e) { }
            }, 60000);
          }
        } catch (e) { }
        return r;
      });
    };
    wrapped = true;
  } catch (e) { }
  window.odClipboardWrapped = wrapped;
})();
/* v9.522: lazy execution of bundled vendor libs (Chart.js / Cytoscape stack). */
(function () {
  'use strict';
  var cache = {};
  var MAP = {
    chart: ['od-vendor-chart'],
    cy: ['od-vendor-layout', 'od-vendor-cose', 'od-vendor-cyto', 'od-vendor-fcose'],
    leaflet: ['od-vendor-leaflet-css', 'od-vendor-leaflet']
  };
  function runOne(id) {
    var el = document.getElementById(id); if (!el) return;
    var s = document.createElement('script');
    s.textContent = el.textContent; document.head.appendChild(s); s.remove();
  }
  window.odLoadVendor = function (name) {
    if (cache[name]) return cache[name];
    var ids = MAP[name] || []; if (!ids.length) return Promise.resolve();
    cache[name] = new Promise(function (resolve) {
      try { ids.forEach(runOne); } catch (e) { }
      resolve();
    });
    return cache[name];
  };
  document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest) return;
    if (e.target.closest('li[data-er-i18n="tab"]')) {
      if (window.odLoadVendor) window.odLoadVendor('cy').then(function () { setTimeout(function () { try { if (window.huginERRender) huginERRender(); } catch (err) { } }, 60); });
    }
    var dashLi = e.target.closest('li[data-key="tab-dash"]');
    if (dashLi && window.odLoadVendor) window.odLoadVendor('chart');
  });
})();
/* v9.523: chronolocation – solar position/shadow, tide, distance & bearing. */
(function () {
  'use strict';
  var T = {
    da:{title:'Chronolocation',lat:'Breddegrad',lon:'Længdegrad',date:'Dato (UTC)',time:'Tid (UTC)',height:'Objekt-højde (m)',sun:'Sol & skygge',tide:'Tidevand',dist:'Afstand & retning',lat2:'Punkt B – bredde',lon2:'Punkt B – længde',calc:'Beregn',sunOut:'Solhøjde: {e}° · azimut: {a}° · skyggelængde: {s}',noShadow:'Solen er under horisonten.',tideOut:'Tidevand (næste 24 t):',distOut:'Afstand: {km} km · retning: {b}°',err:'Kunne ikke hente data.',loading:'Henter…',tz:'Tidszone: {tz}'},
    en:{title:'Chronolocation',lat:'Latitude',lon:'Longitude',date:'Date (UTC)',time:'Time (UTC)',height:'Object height (m)',sun:'Sun & shadow',tide:'Tide',dist:'Distance & bearing',lat2:'Point B – latitude',lon2:'Point B – longitude',calc:'Calculate',sunOut:'Solar elevation: {e}° · azimuth: {a}° · shadow length: {s}',noShadow:'The sun is below the horizon.',tideOut:'Tide (next 24 h):',distOut:'Distance: {km} km · bearing: {b}°',err:'Could not fetch data.',loading:'Loading…',tz:'Time zone: {tz}'},
    de:{title:'Chronolocation',lat:'Breite',lon:'Länge',date:'Datum (UTC)',time:'Zeit (UTC)',height:'Objekthöhe (m)',sun:'Sonne & Schatten',tide:'Gezeiten',dist:'Distanz & Richtung',lat2:'Punkt B – Breite',lon2:'Punkt B – Länge',calc:'Berechnen',sunOut:'Sonnenhöhe: {e}° · Azimut: {a}° · Schattenlänge: {s}',noShadow:'Die Sonne steht unter dem Horizont.',tideOut:'Gezeiten (nächste 24 h):',distOut:'Distanz: {km} km · Richtung: {b}°',err:'Daten konnten nicht geladen werden.',loading:'Lade…',tz:'Zeitzone: {tz}'},
    es:{title:'Cronolocalización',lat:'Latitud',lon:'Longitud',date:'Fecha (UTC)',time:'Hora (UTC)',height:'Altura del objeto (m)',sun:'Sol y sombra',tide:'Mareas',dist:'Distancia y rumbo',lat2:'Punto B – latitud',lon2:'Punto B – longitud',calc:'Calcular',sunOut:'Elevación solar: {e}° · azimut: {a}° · sombra: {s}',noShadow:'El sol está bajo el horizonte.',tideOut:'Mareas (próximas 24 h):',distOut:'Distancia: {km} km · rumbo: {b}°',err:'No se pudieron cargar los datos.',loading:'Cargando…',tz:'Zona horaria: {tz}'},
    zh:{title:'时间地理定位',lat:'纬度',lon:'经度',date:'日期（UTC）',time:'时间（UTC）',height:'物体高度（米）',sun:'太阳与阴影',tide:'潮汐',dist:'距离与方位',lat2:'B 点纬度',lon2:'B 点经度',calc:'计算',sunOut:'太阳高度：{e}° · 方位角：{a}° · 影长：{s}',noShadow:'太阳在地平线以下。',tideOut:'潮汐（未来 24 小时）：',distOut:'距离：{km} 公里 · 方位：{b}°',err:'无法获取数据。',loading:'加载中…',tz:'时区：{tz}'},
    ru:{title:'Хронолокация',lat:'Широта',lon:'Долгота',date:'Дата (UTC)',time:'Время (UTC)',height:'Высота объекта (м)',sun:'Солнце и тень',tide:'Приливы',dist:'Расстояние и азимут',lat2:'Точка B — широта',lon2:'Точка B — долгота',calc:'Рассчитать',sunOut:'Высота солнца: {e}° · азимут: {a}° · длина тени: {s}',noShadow:'Солнце ниже горизонта.',tideOut:'Приливы (следующие 24 ч):',distOut:'Расстояние: {km} км · азимут: {b}°',err:'Не удалось загрузить данные.',loading:'Загрузка…',tz:'Часовой пояс: {tz}'}
  };
  function lang(){try{var s=localStorage.getItem('dork_engine_lang');if(s&&T[s])return s;}catch(e){}var e=document.getElementById('languageSelect');return (e&&T[e.value])?e.value:'da';}
  function t(k){var d=T[lang()]||T.en;return d[k]==null?(T.en[k]||k):d[k];}
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function solar(lat,lon,date,time,height){
    var d=new Date(date+'T'+(time||'12:00')+':00Z'); if(isNaN(d)) return null;
    var jd=d.getTime()/86400000+2440587.5, n=jd-2451545.0;
    var L=(280.460+0.9856474*n)%360, g=((357.528+0.9856003*n)%360)*Math.PI/180;
    var lam=(L+1.915*Math.sin(g)+0.020*Math.sin(2*g))*Math.PI/180;
    var eps=(23.439-0.0000004*n)*Math.PI/180;
    var dec=Math.asin(Math.sin(eps)*Math.sin(lam));
    var ra=Math.atan2(Math.cos(eps)*Math.sin(lam),Math.cos(lam));
    var T=(jd-2451545)/36525, gmst=(280.46061837+360.98564736629*(jd-2451545)+0.000387933*T*T)%360;
    var ha=((gmst+lon-ra*180/Math.PI)+540)%360-180, latr=lat*Math.PI/180;
    var el=Math.asin(Math.sin(latr)*Math.sin(dec)+Math.cos(latr)*Math.cos(dec)*Math.cos(ha*Math.PI/180));
    var az=Math.atan2(-Math.sin(ha*Math.PI/180),Math.tan(dec)*Math.cos(latr)-Math.sin(latr)*Math.cos(ha*Math.PI/180))*180/Math.PI;
    az=(az+360)%360;
    var sh=el>0?height/Math.tan(el):null;
    return {el:el*180/Math.PI,az:az,shadow:sh};
  }
  function hav(a,b,c,d){var R=6371,r=Math.PI/180;var dLat=(c-a)*r,dLon=(d-b)*r;var x=Math.sin(dLat/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(x));}
  function bearing(a,b,c,d){var r=Math.PI/180;var y=Math.sin((d-b)*r)*Math.cos(c*r);var x=Math.cos(a*r)*Math.sin(c*r)-Math.sin(a*r)*Math.cos(c*r)*Math.cos((d-b)*r);return (Math.atan2(y,x)*180/Math.PI+360)%360;}
  function card(){
    if(document.getElementById('od-chrono-card'))return;
    var geo=document.getElementById('geo-tab'); if(!geo)return;
    var d=document.createElement('details'); d.className='card'; d.id='od-chrono-card';
    d.innerHTML='<summary><span>☀ '+esc(t('title'))+'</span></summary><div class="od-chrono-body">'+
      '<div class="od-chrono-grid"><label>'+esc(t('lat'))+' <input id="od-ch-lat" type="number" step="any" value="55.6761"/></label><label>'+esc(t('lon'))+' <input id="od-ch-lon" type="number" step="any" value="12.5683"/></label>'+
      '<label>'+esc(t('date'))+' <input id="od-ch-date" type="date"/></label><label>'+esc(t('time'))+' <input id="od-ch-time" type="time" value="12:00"/></label><label>'+esc(t('height'))+' <input id="od-ch-height" type="number" step="any" value="1.7"/></label>'+
      '<label>'+esc(t('lat2'))+' <input id="od-ch-lat2" type="number" step="any"/></label><label>'+esc(t('lon2'))+' <input id="od-ch-lon2" type="number" step="any"/></label></div>'+
      '<div class="od-chrono-actions"><button type="button" class="btn btn-primary btn-sm" id="od-ch-sun">'+esc(t('sun'))+'</button><button type="button" class="btn btn-secondary btn-sm" id="od-ch-tide">'+esc(t('tide'))+'</button><button type="button" class="btn btn-secondary btn-sm" id="od-ch-dist">'+esc(t('dist'))+'</button></div>'+
      '<pre id="od-ch-out" class="od-chrono-out"></pre></div>';
    geo.appendChild(d);
    var dateEl=document.getElementById('od-ch-date'); if(dateEl&&!dateEl.value) dateEl.value=new Date().toISOString().slice(0,10);
    function nums(){return {lat:Number(document.getElementById('od-ch-lat').value),lon:Number(document.getElementById('od-ch-lon').value),date:document.getElementById('od-ch-date').value,time:document.getElementById('od-ch-time').value,h:Number(document.getElementById('od-ch-height').value)||1.7};}
    function out(txt){document.getElementById('od-ch-out').textContent=txt;}
    document.getElementById('od-ch-sun').addEventListener('click',function(){var n=nums();var s=solar(n.lat,n.lon,n.date,n.time,n.h);if(!s){out(t('err'));return;}out(t('sunOut').replace('{e}',s.el.toFixed(2)).replace('{a}',s.az.toFixed(1)).replace('{s}',s.shadow==null?t('noShadow'):s.shadow.toFixed(2)+' m'));});
    document.getElementById('od-ch-tide').addEventListener('click',async function(){var n=nums();out(t('loading'));try{var url='https://marine-api.open-meteo.com/v1/marine?latitude='+n.lat+'&longitude='+n.lon+'&hourly=sea_level_height_msl&timezone=auto&forecast_days=2';var r=await fetch(url);var j=await r.json();var h=(j.hourly&&j.hourly.time)||[];var v=(j.hourly&&j.hourly.sea_level_height_msl)||[];var lines=[t('tz').replace('{tz}',j.timezone||'—'),t('tideOut')];for(var i=0;i<Math.min(24,h.length);i++){lines.push(h[i].slice(5,16).replace('T',' ')+'  '+(v[i]==null?'—':Number(v[i]).toFixed(2)+' m'));}out(lines.join('\n'));}catch(e){out(t('err'));}});
    document.getElementById('od-ch-dist').addEventListener('click',function(){var n=nums();var a=Number(document.getElementById('od-ch-lat2').value),b=Number(document.getElementById('od-ch-lon2').value);if(!isFinite(a)||!isFinite(b)){out(t('err'));return;}out(t('distOut').replace('{km}',hav(n.lat,n.lon,a,b).toFixed(2)).replace('{b}',bearing(n.lat,n.lon,a,b).toFixed(1)));});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',card);else card();
  window.odChronoApplyLang=function(){var d=document.getElementById('od-chrono-card');if(!d)return;var open=d.open;d.remove();card();var n=document.getElementById('od-chrono-card');if(n)n.open=open;};
})();
/* v9.523: case tasks, report templates/redaction and bulk import/endpoint sync. */
(function () {
  'use strict';
  var CK='hugin_case_management_v1', GK='hugin_entity_graph_v1', AK='od-case-active';
  var T={
    da:{title:'Opgaver, rapport & import',tasks:'Opgaver',taskTitle:'Opgave',assignee:'Ansvarlig',due:'Frist',add:'Tilføj',todo:'Todo',doing:'I gang',done:'Færdig',noTasks:'Ingen opgaver endnu.',report:'Rapport',template:'Skabelon',standard:'Standard',brief:'Kort',technical:'Teknisk',redact:'Slør personoplysninger',export:'Eksportér HTML',import:'Bulk-import',target:'Importer til',findings:'Fund',graph:'Graf',choose:'Vælg fil (CSV/JSON)',run:'Importér',endpoint:'Endpoint-sync (JSON)',url:'URL',key:'API-nøgle',send:'Send sag',imported:'Importeret: {n}',none:'Intet at importere.',sent:'Sag sendt.',failed:'Import/sync fejlede.',exhibit:'Bevis'},
    en:{title:'Tasks, report & import',tasks:'Tasks',taskTitle:'Task',assignee:'Assignee',due:'Due',add:'Add',todo:'To do',doing:'In progress',done:'Done',noTasks:'No tasks yet.',report:'Report',template:'Template',standard:'Standard',brief:'Brief',technical:'Technical',redact:'Redact personal data',export:'Export HTML',import:'Bulk import',target:'Import to',findings:'Findings',graph:'Graph',choose:'Choose file (CSV/JSON)',run:'Import',endpoint:'Endpoint sync (JSON)',url:'URL',key:'API key',send:'Send case',imported:'Imported: {n}',none:'Nothing to import.',sent:'Case sent.',failed:'Import/sync failed.',exhibit:'Exhibit'},
    de:{title:'Aufgaben, Bericht & Import',tasks:'Aufgaben',taskTitle:'Aufgabe',assignee:'Verantwortlich',due:'Frist',add:'Hinzufügen',todo:'Offen',doing:'In Arbeit',done:'Erledigt',noTasks:'Noch keine Aufgaben.',report:'Bericht',template:'Vorlage',standard:'Standard',brief:'Kurz',technical:'Technisch',redact:'Personendaten schwärzen',export:'HTML exportieren',import:'Massenimport',target:'Importieren nach',findings:'Funde',graph:'Graph',choose:'Datei wählen (CSV/JSON)',run:'Importieren',endpoint:'Endpoint-Sync (JSON)',url:'URL',key:'API-Schlüssel',send:'Fall senden',imported:'Importiert: {n}',none:'Nichts zu importieren.',sent:'Fall gesendet.',failed:'Import/Sync fehlgeschlagen.',exhibit:'Beweis'},
    es:{title:'Tareas, informe e importación',tasks:'Tareas',taskTitle:'Tarea',assignee:'Responsable',due:'Vencimiento',add:'Añadir',todo:'Pendiente',doing:'En curso',done:'Hecho',noTasks:'Aún no hay tareas.',report:'Informe',template:'Plantilla',standard:'Estándar',brief:'Breve',technical:'Técnico',redact:'Ocultar datos personales',export:'Exportar HTML',import:'Importación masiva',target:'Importar a',findings:'Hallazgos',graph:'Grafo',choose:'Elegir archivo (CSV/JSON)',run:'Importar',endpoint:'Sincronización por endpoint (JSON)',url:'URL',key:'Clave API',send:'Enviar caso',imported:'Importado: {n}',none:'Nada que importar.',sent:'Caso enviado.',failed:'Error de importación/sync.',exhibit:'Prueba'},
    zh:{title:'任务、报告与导入',tasks:'任务',taskTitle:'任务',assignee:'负责人',due:'截止日期',add:'添加',todo:'待办',doing:'进行中',done:'完成',noTasks:'暂无任务。',report:'报告',template:'模板',standard:'标准',brief:'简报',technical:'技术',redact:'遮盖个人信息',export:'导出 HTML',import:'批量导入',target:'导入到',findings:'发现',graph:'关系图',choose:'选择文件（CSV/JSON）',run:'导入',endpoint:'端点同步（JSON）',url:'URL',key:'API 密钥',send:'发送案件',imported:'已导入：{n}',none:'没有可导入内容。',sent:'案件已发送。',failed:'导入/同步失败。',exhibit:'证据'},
    ru:{title:'Задачи, отчёт и импорт',tasks:'Задачи',taskTitle:'Задача',assignee:'Ответственный',due:'Срок',add:'Добавить',todo:'К выполнению',doing:'В работе',done:'Готово',noTasks:'Задач пока нет.',report:'Отчёт',template:'Шаблон',standard:'Стандартный',brief:'Краткий',technical:'Технический',redact:'Скрыть персональные данные',export:'Экспорт HTML',import:'Массовый импорт',target:'Импортировать в',findings:'Находки',graph:'Граф',choose:'Выберите файл (CSV/JSON)',run:'Импортировать',endpoint:'Синхронизация endpoint (JSON)',url:'URL',key:'API-ключ',send:'Отправить дело',imported:'Импортировано: {n}',none:'Нечего импортировать.',sent:'Дело отправлено.',failed:'Ошибка импорта/синхронизации.',exhibit:'Доказательство'}
  };
  function lang(){try{var s=localStorage.getItem('dork_engine_lang');if(s&&T[s])return s;}catch(e){}var e=document.getElementById('languageSelect');return (e&&T[e.value])?e.value:'da';}
  function t(k){var d=T[lang()]||T.en;return d[k]==null?(T.en[k]||k):d[k];}
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function cases(){try{var d=JSON.parse(localStorage.getItem(CK)||'{}');return Array.isArray(d.cases)?d.cases:[];}catch(e){return[];}}
  function active(){var cs=cases(),id='';try{id=localStorage.getItem(AK)||'';}catch(e){}return cs.find(function(c){return c.id===id;})||cs[0]||null;}
  function saveCase(c){var cs=cases();var i=cs.findIndex(function(x){return x.id===c.id;});if(i>=0)cs[i]=c;else cs.push(c);c.updatedAt=new Date().toISOString();try{localStorage.setItem(CK,JSON.stringify({version:2,cases:cs,updatedAt:new Date().toISOString()}));localStorage.setItem(AK,c.id);}catch(e){}if(window.huginCaseReload)window.huginCaseReload();}
  function saveGraph(g){try{localStorage.setItem(GK,JSON.stringify(g));}catch(e){}if(window.huginERRender)window.huginERRender();}
  function card(){
    if(document.getElementById('od-case-extra-card'))return;
    var sec=document.getElementById('case-tab');if(!sec)return;
    var d=document.createElement('details');d.className='card';d.id='od-case-extra-card';
    d.innerHTML='<summary><span>☑ '+esc(t('title'))+'</span></summary><div class="od-case-extra-body">'+
      '<div class="od-extra-h">'+esc(t('tasks'))+'</div><div class="od-task-form"><input id="od-task-title" placeholder="'+esc(t('taskTitle'))+'"/><input id="od-task-assignee" placeholder="'+esc(t('assignee'))+'"/><input id="od-task-due" type="date"/><button type="button" class="btn btn-primary btn-sm" id="od-task-add">'+esc(t('add'))+'</button></div><div id="od-task-board" class="od-task-board"></div>'+
      '<div class="od-extra-h">'+esc(t('report'))+'</div><div class="od-extra-row"><label>'+esc(t('template'))+' <select id="od-rep-template"><option value="standard">'+esc(t('standard'))+'</option><option value="brief">'+esc(t('brief'))+'</option><option value="technical">'+esc(t('technical'))+'</option></select></label><label class="od-extra-check"><input type="checkbox" id="od-rep-redact"/> '+esc(t('redact'))+'</label><button type="button" class="btn btn-secondary btn-sm" id="od-rep-export">'+esc(t('export'))+'</button></div>'+
      '<div class="od-extra-h">'+esc(t('import'))+'</div><div class="od-extra-row"><label>'+esc(t('target'))+' <select id="od-imp-target"><option value="findings">'+esc(t('findings'))+'</option><option value="graph">'+esc(t('graph'))+'</option></select></label><input type="file" id="od-imp-file" accept=".csv,.json,text/csv,application/json"/><button type="button" class="btn btn-secondary btn-sm" id="od-imp-run">'+esc(t('run'))+'</button></div>'+
      '<div class="od-extra-row"><label>'+esc(t('endpoint'))+' <input type="url" id="od-sync-url" placeholder="https://…"/></label><label>'+esc(t('key'))+' <input type="password" id="od-sync-key"/></label><button type="button" class="btn btn-secondary btn-sm" id="od-sync-send">'+esc(t('send'))+'</button></div><div id="od-case-extra-status" class="od-extra-status"></div></div>';
    sec.appendChild(d);
    function status(m){document.getElementById('od-case-extra-status').textContent=m||'';}
    function renderTasks(){
      var c=active(),box=document.getElementById('od-task-board');if(!box)return;
      var tasks=(c&&c.tasks)||[];var cols=[['todo',t('todo')],['doing',t('doing')],['done',t('done')]];
      if(!tasks.length){box.innerHTML='<div class="od-ge-empty">'+esc(t('noTasks'))+'</div>';return;}
      box.innerHTML=cols.map(function(col){var items=tasks.filter(function(x){return (x.status||'todo')===col[0];});return '<div class="od-task-col"><b>'+esc(col[1])+'</b>'+items.map(function(x){return '<div class="od-task-item"><span>'+esc(x.title)+'</span><small>'+esc([x.assignee,x.due].filter(Boolean).join(' · '))+'</small><div><select data-task-status="'+esc(x.id)+'"><option value="todo"'+(x.status==='todo'||!x.status?' selected':'')+'>'+esc(t('todo'))+'</option><option value="doing"'+(x.status==='doing'?' selected':'')+'>'+esc(t('doing'))+'</option><option value="done"'+(x.status==='done'?' selected':'')+'>'+esc(t('done'))+'</option></select><button type="button" data-task-del="'+esc(x.id)+'">✕</button></div></div>';}).join('')+'</div>';}).join('');
      box.querySelectorAll('[data-task-status]').forEach(function(s){s.addEventListener('change',function(){var c2=active();if(!c2)return;var x=(c2.tasks||[]).find(function(y){return y.id===s.getAttribute('data-task-status');});if(x){x.status=s.value;saveCase(c2);renderTasks();}});});
      box.querySelectorAll('[data-task-del]').forEach(function(b){b.addEventListener('click',function(){var c2=active();if(!c2)return;c2.tasks=(c2.tasks||[]).filter(function(y){return y.id!==b.getAttribute('data-task-del');});saveCase(c2);renderTasks();});});
    }
    document.getElementById('od-task-add').addEventListener('click',function(){var c=active();if(!c)return;var title=document.getElementById('od-task-title').value.trim();if(!title)return;c.tasks=c.tasks||[];c.tasks.push({id:'task_'+Date.now().toString(36),title:title,assignee:document.getElementById('od-task-assignee').value.trim(),due:document.getElementById('od-task-due').value,status:'todo',createdAt:new Date().toISOString()});saveCase(c);document.getElementById('od-task-title').value='';document.getElementById('od-task-assignee').value='';document.getElementById('od-task-due').value='';renderTasks();});
    function redact(s){return String(s==null?'':s).replace(/[A-Z0-9._%+-]+@([A-Z0-9.-]+\.[A-Z]{2,})/gi,function(m,d){return '***@'+d;}).replace(/\+?\d[\d\s().-]{6,}\d/g,'••••');}
    document.getElementById('od-rep-export').addEventListener('click',function(){var c=active();if(!c){status(t('none'));return;}var red=document.getElementById('od-rep-redact').checked;var tpl=document.getElementById('od-rep-template').value;function v(x){return red?redact(x):x;}var lines=['<!doctype html><html><head><meta charset="utf-8"><title>'+esc(v(c.title))+'</title><style>body{font-family:Segoe UI,Arial,sans-serif;max-width:900px;margin:40px auto;line-height:1.5;color:#111}h1{margin:0 0 4px}h2{margin-top:26px;border-bottom:1px solid #ddd;padding-bottom:4px}.meta{color:#555;font-size:13px}.item{border-left:3px solid #0e7490;padding:8px 12px;margin:8px 0;background:#f7fbfd}</style></head><body>','<h1>'+esc(v(c.title))+'</h1><p class="meta">'+esc(v([c.owner,c.status,c.priority,c.updatedAt].filter(Boolean).join(' · ')))+'</p>'];if(c.summary)lines.push('<h2>Summary</h2><p>'+esc(v(c.summary))+'</p>');lines.push('<h2>Findings</h2>');(c.findings||[]).forEach(function(f,i){lines.push('<div class="item"><b>'+esc(t('exhibit'))+' E-'+String(i+1).padStart(2,'0')+' · '+esc(v(f.title||''))+'</b><br>'+esc(v([f.type,f.value,f.source].filter(Boolean).join(' · ')))+(f.description?'<br>'+esc(v(f.description)):'')+'</div>');});if(tpl!=='brief'){lines.push('<h2>Notes</h2>');(c.notes||[]).forEach(function(n){lines.push('<p>'+esc(v(n.text||''))+'</p>');});lines.push('<h2>Sources</h2>');(c.links||[]).forEach(function(l){lines.push('<p>'+esc(v(l.title||''))+' – '+esc(v(l.url||''))+'</p>');});}if(tpl==='technical'){lines.push('<h2>Custody</h2>');(c.custody||[]).forEach(function(x){lines.push('<p>'+esc(fmt(x.at))+' · '+esc(v(x.action||''))+' · '+esc(v(x.actor||''))+'</p>');});lines.push('<h2>Snapshots</h2><p>'+esc(String((c.snapshots||[]).length))+'</p>');}lines.push('</body></html>');var blob=new Blob([lines.join('\n')],{type:'text/html'});var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='case-report-'+esc(c.id)+'.html';a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},2000);status('');});
    function fmt(v){try{return new Date(v).toLocaleString();}catch(e){return '';}}
    function parseCSV(txt){var rows=[],row=[],cur='',q=false;for(var i=0;i<txt.length;i++){var ch=txt[i];if(q){if(ch==='"'){if(txt[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=ch;}else if(ch==='"')q=true;else if(ch===','){row.push(cur);cur='';}else if(ch==='\n'){row.push(cur);rows.push(row);row=[];cur='';}else if(ch!=='\r')cur+=ch;}if(cur||row.length){row.push(cur);rows.push(row);}return rows;}
    document.getElementById('od-imp-run').addEventListener('click',function(){var f=document.getElementById('od-imp-file').files[0];if(!f){status(t('none'));return;}var target=document.getElementById('od-imp-target').value;var fr=new FileReader();fr.onload=function(){try{var txt=String(fr.result||''),items=[];if(/\.json$/i.test(f.name)){var j=JSON.parse(txt);items=Array.isArray(j)?j:(j.findings||j.entities||j.items||[]);}else{var rows=parseCSV(txt);var head=(rows.shift()||[]).map(function(x){return x.trim().toLowerCase();});items=rows.filter(function(r){return r.some(Boolean);}).map(function(r){var o={};head.forEach(function(k,i){o[k]=r[i];});return o;});}if(target==='graph'){var g={version:1,nodes:[],edges:[]};try{g=JSON.parse(localStorage.getItem(GK)||'{}');}catch(e){}g.nodes=Array.isArray(g.nodes)?g.nodes:[];g.edges=Array.isArray(g.edges)?g.edges:[];var have={};g.nodes.forEach(function(n){have[String(n.name).toLowerCase()]=1;});var add=0;items.forEach(function(x){var val=x.name||x.value||x.entity||x.title;if(!val)return;var v=String(val).trim();if(have[v.toLowerCase()])return;var ty=(x.type||(/@/.test(v)?'email':/^\d{1,3}(\.\d{1,3}){3}$/.test(v)?'ip':/\.[a-z]{2,}$/i.test(v)?'domain':'other'));g.nodes.push({id:'er_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,6),name:v,type:ty,notes:'Imported',createdAt:new Date().toISOString()});have[v.toLowerCase()]=1;add++;});saveGraph(g);status(t('imported').replace('{n}',add));}else{var c=active();if(!c){status(t('none'));return;}c.findings=c.findings||[];var add=0;items.forEach(function(x){var title=x.title||x.name||x.value;if(!title)return;var key=(title+'|'+(x.value||'')+'|'+(x.url||'')).toLowerCase();if(c.findings.some(function(f){return (f.title+'|'+(f.value||'')+'|'+(f.url||'')).toLowerCase()===key;}))return;c.findings.push({title:String(title),value:x.value||'',type:x.type||'other',source:x.source||'',url:x.url||'',description:x.description||'',tags:x.tags||[],createdAt:new Date().toISOString()});add++;});saveCase(c);status(t('imported').replace('{n}',add));}}catch(e){status(t('failed'));}};fr.readAsText(f);});
    document.getElementById('od-sync-send').addEventListener('click',async function(){var c=active();if(!c){status(t('none'));return;}var url=document.getElementById('od-sync-url').value.trim();if(!url){status(t('failed'));return;}var key=document.getElementById('od-sync-key').value;try{var r=await fetch(url,{method:'POST',headers:Object.assign({'Content-Type':'application/json'},key?{'Authorization':'Bearer '+key}:{}),body:JSON.stringify({app:'Hugin',case:c})});status(r.ok?t('sent'):t('failed'));}catch(e){status(t('failed'));}});
    renderTasks();
    window.odCaseExtraRender=function(){renderTasks();};
    window.odCaseExtraApplyLang=function(){var el=document.getElementById('od-case-extra-card');if(el){el.remove();card();}};
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',card);else card();
})();
/* v9.523: watchlist – periodic dork monitoring with hash diff. */
(function () {
  'use strict';
  var KEY='od_watchlist_v1';
  var T={
    da:{title:'Overvågning',query:'Dork / søgning',engine:'Motor',interval:'Interval',add:'Tilføj',manual:'Manuel',min15:'15 min',h1:'1 time',h24:'24 timer',check:'Tjek nu',del:'Slet',none:'Ingen overvågninger endnu.',first:'Første tjek',same:'Ingen ændring',changed:'Ændret!',error:'Fejl',running:'Tjekker…',hint:'Tjekker siden via CORS-proxyen fra API & Proxy. Ændringer sammenlignes med en hash. Kører kun, mens appen er åben.'},
    en:{title:'Watchlist',query:'Dork / search',engine:'Engine',interval:'Interval',add:'Add',manual:'Manual',min15:'15 min',h1:'1 hour',h24:'24 hours',check:'Check now',del:'Delete',none:'No watches yet.',first:'First check',same:'No change',changed:'Changed!',error:'Error',running:'Checking…',hint:'Checks the page through the CORS proxy in API & Proxy. Changes are compared by hash. Runs only while the app is open.'},
    de:{title:'Überwachung',query:'Dork / Suche',engine:'Engine',interval:'Intervall',add:'Hinzufügen',manual:'Manuell',min15:'15 Min.',h1:'1 Stunde',h24:'24 Stunden',check:'Jetzt prüfen',del:'Löschen',none:'Noch keine Überwachungen.',first:'Erste Prüfung',same:'Keine Änderung',changed:'Geändert!',error:'Fehler',running:'Prüfe…',hint:'Prüft die Seite über den CORS-Proxy aus API & Proxy. Änderungen werden per Hash verglichen. Läuft nur bei geöffneter App.'},
    es:{title:'Vigilancia',query:'Dork / búsqueda',engine:'Motor',interval:'Intervalo',add:'Añadir',manual:'Manual',min15:'15 min',h1:'1 hora',h24:'24 horas',check:'Comprobar ahora',del:'Eliminar',none:'Aún no hay vigilancia.',first:'Primera comprobación',same:'Sin cambios',changed:'¡Cambiado!',error:'Error',running:'Comprobando…',hint:'Comprueba la página mediante el proxy CORS de API y proxy. Los cambios se comparan por hash. Solo funciona con la app abierta.'},
    zh:{title:'监控',query:'Dork / 搜索',engine:'引擎',interval:'间隔',add:'添加',manual:'手动',min15:'15 分钟',h1:'1 小时',h24:'24 小时',check:'立即检查',del:'删除',none:'暂无监控。',first:'首次检查',same:'无变化',changed:'已变化！',error:'错误',running:'检查中…',hint:'通过 API 与代理中的 CORS 代理检查页面。变化通过哈希比较。仅在应用打开时运行。'},
    ru:{title:'Мониторинг',query:'Dork / запрос',engine:'Движок',interval:'Интервал',add:'Добавить',manual:'Вручную',min15:'15 мин',h1:'1 час',h24:'24 часа',check:'Проверить',del:'Удалить',none:'Наблюдений пока нет.',first:'Первая проверка',same:'Без изменений',changed:'Изменено!',error:'Ошибка',running:'Проверка…',hint:'Проверяет страницу через CORS-прокси из API и прокси. Изменения сравниваются по хэшу. Работает только при открытом приложении.'}
  };
  function lang(){try{var s=localStorage.getItem('dork_engine_lang');if(s&&T[s])return s;}catch(e){}var e=document.getElementById('languageSelect');return (e&&T[e.value])?e.value:'da';}
  function t(k){var d=T[lang()]||T.en;return d[k]==null?(T.en[k]||k):d[k];}
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function load(){try{var a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[];}catch(e){return[];}}
  function save(a){try{localStorage.setItem(KEY,JSON.stringify(a));}catch(e){}}
  function proxy(url){try{var p=(document.getElementById('api-proxy-url')||{}).value||'';return p?p+encodeURIComponent(url):url;}catch(e){return url;}}
  function urlFor(engine,q){try{if(typeof buildEngineUrl==='function'){var u=buildEngineUrl(engine,q);if(u)return u;}}catch(e){}return 'https://www.google.com/search?q='+encodeURIComponent(q);}
  async function hash(txt){try{var b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(txt));return Array.from(new Uint8Array(b)).slice(0,8).map(function(x){return x.toString(16).padStart(2,'0');}).join('');}catch(e){var h=0;for(var i=0;i<txt.length;i++)h=(h*31+txt.charCodeAt(i))|0;return String(h);}}
  function card(){
    if(document.getElementById('od-watch-card'))return;
    var sec=document.getElementById('tools-tab');if(!sec)return;
    var d=document.createElement('details');d.className='card';d.id='od-watch-card';
    d.innerHTML='<summary><span>◉ '+esc(t('title'))+'</span></summary><div class="od-watch-body"><div class="od-watch-form"><input id="od-watch-query" placeholder="'+esc(t('query'))+'"/><select id="od-watch-engine"><option value="google">Google</option><option value="bing">Bing</option><option value="duckduckgo">DuckDuckGo</option></select><select id="od-watch-interval"><option value="0">'+esc(t('manual'))+'</option><option value="15">'+esc(t('min15'))+'</option><option value="60" selected>'+esc(t('h1'))+'</option><option value="1440">'+esc(t('h24'))+'</option></select><button type="button" class="btn btn-primary btn-sm" id="od-watch-add">'+esc(t('add'))+'</button></div><div id="od-watch-list" class="od-watch-list"></div><p class="od-watch-hint">'+esc(t('hint'))+'</p></div>';
    sec.appendChild(d);
    function render(){
      var box=document.getElementById('od-watch-list');var a=load();
      if(!a.length){box.innerHTML='<div class="od-ge-empty">'+esc(t('none'))+'</div>';return;}
      box.innerHTML=a.map(function(x){var st=x.state||'';return '<div class="od-watch-item"><div><b>'+esc(x.query)+'</b><small>'+esc(x.engine)+' · '+(x.interval?x.interval+' min':t('manual'))+' · '+esc(x.lastRun?new Date(x.lastRun).toLocaleString():t('first'))+'</small></div><span class="od-watch-state '+st+'">'+esc(st==='changed'?t('changed'):st==='same'?t('same'):st==='error'?t('error'):t('first'))+'</span><button type="button" data-watch-check="'+esc(x.id)+'">'+esc(t('check'))+'</button><button type="button" data-watch-del="'+esc(x.id)+'">✕</button></div>';}).join('');
      box.querySelectorAll('[data-watch-check]').forEach(function(b){b.addEventListener('click',function(){check(b.getAttribute('data-watch-check'));});});
      box.querySelectorAll('[data-watch-del]').forEach(function(b){b.addEventListener('click',function(){save(load().filter(function(x){return x.id!==b.getAttribute('data-watch-del');}));render();});});
    }
    async function check(id){
      var a=load(),x=a.find(function(y){return y.id===id;});if(!x)return;
      x.state='running';x.lastRun=Date.now();save(a);render();
      try{var r=await fetch(proxy(urlFor(x.engine,x.query)),{cache:'no-store'});var txt=await r.text();var h=await hash(txt);if(!x.lastHash)x.state='first';else x.state=(h!==x.lastHash)?'changed':'same';x.lastHash=h;if(x.state==='changed'&&'Notification'in window&&Notification.permission==='granted'){try{new Notification('Hugin watch',{body:x.query});}catch(e){}}}
      catch(e){x.state='error';}
      x.nextAt=Date.now()+(Number(x.interval)||0)*60000;save(a);render();
    }
    document.getElementById('od-watch-add').addEventListener('click',function(){var q=document.getElementById('od-watch-query').value.trim();if(!q)return;var a=load();a.unshift({id:'w'+Date.now().toString(36),query:q,engine:document.getElementById('od-watch-engine').value,interval:Number(document.getElementById('od-watch-interval').value)||0,nextAt:Date.now(),lastHash:'',state:'',lastRun:0});save(a);document.getElementById('od-watch-query').value='';render();});
    render();
    window.odWatchRender=render;
    window.odWatchApplyLang=function(){var el=document.getElementById('od-watch-card');if(el){el.remove();card();}};
    window.odWatchCheckAll=async function(){var a=load();for(var i=0;i<a.length;i++)if(a[i].nextAt<=Date.now())await check(a[i].id);};
    setInterval(function(){if(!document.hidden&&typeof window.odWatchCheckAll==='function')window.odWatchCheckAll();},60000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',card);else card();
})();
/* v9.525: Electron desktop bridge – open .hugin backups. */
(function () {
  'use strict';
  if (!window.huginDesktop) return;
  if (typeof window.huginDesktop.onUpdateAvailable === 'function') {
    window.huginDesktop.onUpdateAvailable(function (version) {
      var badge = document.getElementById('od-ver-logo-badge');
      if (badge) { badge.style.display = 'inline-flex'; badge.setAttribute('data-ver', String(version || '')); }
      var dl = document.getElementById('od-ver-download');
      if (dl) { dl.style.display = 'inline-flex'; dl.setAttribute('data-ver', String(version || '')); dl.setAttribute('data-desktop-update', '1'); }
    });
  }
  if (typeof window.huginDesktop.onOpenBackup !== 'function') return;
  window.huginDesktop.onOpenBackup(function (text) {
    try {
      if (typeof window.odFullRestore !== 'function') return;
      if (!window.confirm('Restore the opened Hugin backup? Current data will be overwritten.')) return;
      var file = new File([text], 'desktop-open.hugin', { type: 'application/json' });
      window.odFullRestore({ files: [file] });
    } catch (e) { }
  });
})();
