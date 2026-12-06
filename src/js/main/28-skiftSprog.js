        function skiftSprog(lang, odManual) {
            odLsSet('dork_engine_lang', lang);
            try { if (typeof odCsSyncAll === 'function') odCsSyncAll(); } catch (e) { }
            /* v9.18: manuelt sprogvalg i dropdownen vinder altid over landekode-tjek */
            if (odManual) { try { odLsSet('dork_engine_lang_manual', '1'); } catch (e) { } }
            /* v8.26: hvert deltrin er fejlisoleret - en enkelt fejl kan aldrig stoppe sprogskiftet */
            function tryStep(name, fn){ try { fn(); } catch(e){ console.warn('skiftSprog(' + lang + '): ' + name + ' fejlede:', e); } }
            tryStep('updateProxyPreview', function(){ if (typeof updateProxyPreview === 'function') updateProxyPreview(); });
            tryStep('odCustomApiRender', function(){ if (typeof odCustomApiRender === 'function') odCustomApiRender(); });
            tryStep('odKeysApplyTexts', function(){ if (typeof odKeysApplyTexts === 'function') odKeysApplyTexts(); });
            tryStep('odTooltips', function(){ if (typeof window.odApplyTooltips === 'function') window.odApplyTooltips(lang); });
            tryStep('odFoldAllSync', function(){ if (typeof window.odFoldAllSync === 'function') window.odFoldAllSync(); });
            tryStep('rerenderUpdResults', function(){ if (typeof rerenderUpdResults === 'function') rerenderUpdResults(); });
            tryStep('odUiModeApply', function(){ if (typeof odUiModeApply === 'function' && typeof odUiModeGet === 'function') odUiModeApply(odUiModeGet(), { noStore: true }); });
            tryStep('updBadgeRender', function(){ if (typeof updBadgeRender === 'function') updBadgeRender(); });
            tryStep('renderDashboard', function(){ if (typeof renderDashboard === 'function') renderDashboard(); });
            tryStep('odDocNav', function(){ if (typeof odDocNav === 'function') odDocNav(); });
            tryStep('odLiveApplyLang', function(){ if (typeof window.odLiveApplyLang === 'function') window.odLiveApplyLang(); });
            tryStep('odCaseToolsRender', function(){ if (typeof window.odCaseToolsRender === 'function') window.odCaseToolsRender(); });
            tryStep('odChronoApplyLang', function(){ if (typeof window.odChronoApplyLang === 'function') window.odChronoApplyLang(); });
            tryStep('odCaseExtraApplyLang', function(){ if (typeof window.odCaseExtraApplyLang === 'function') window.odCaseExtraApplyLang(); });
            tryStep('odWatchApplyLang', function(){ if (typeof window.odWatchApplyLang === 'function') window.odWatchApplyLang(); });
            tryStep('odDocPanel', function(){ if (typeof odDocPanel === 'function') odDocPanel(); });
            tryStep('odGuideTip', function(){ if (typeof odGuideTip === 'function') odGuideTip(); }); /* v9.335: oversat tooltip paa quickguide-knappen */
            tryStep('odTitelOpdateret', function(){ if (typeof odTitelOpdateret === 'function') odTitelOpdateret(); });
            tryStep('odCaseRender', function(){ if (typeof odCaseRender === 'function') odCaseRender(); });
            tryStep('odRenderSessionList', function(){ if (typeof odRenderSessionList === 'function') odRenderSessionList(); });
            tryStep('odMemoRender', function(){ if (typeof odMemoRender === 'function') odMemoRender(); });
            tryStep('odSandboxSync', function(){ if (typeof odSandboxSync === 'function') odSandboxSync(); });
            tryStep('odLpSync', function(){ if (typeof odLpSync === 'function') odLpSync(); });
            tryStep('renderHistory', function(){ if (typeof renderHistory === 'function') renderHistory(); });
            tryStep('odAnonRerender', function(){ if (typeof odAnonRender === 'function') odAnonRender(); if (typeof odAnonTrackRender === 'function') odAnonTrackRender(); });
            /* v9.354: elementer med egne sprog-listeners (vaerktoejsgrupper, forbindelsesgraf,
               sagsstyring) blev aldrig oversat naar sproget blev sat programmatisk ved boot/fx
               landekode-tjek - kun ved manuelt valg i dropdownen. Nu kaldes de altid. */
            tryStep('odSocApply', function(){ if (typeof odSocApply === 'function') odSocApply(); });
            tryStep('huginERTranslate', function(){ if (typeof window.huginERTranslate === 'function') window.huginERTranslate(); });
            tryStep('huginCaseTranslate', function(){ if (typeof window.huginCaseTranslate === 'function') window.huginCaseTranslate(); });
            // Opdaterer html-taggets lang-attribut, så browseren kender det aktive sprog til datofelter m.m.
            document.documentElement.setAttribute('lang', lang);

            const dict = Object.assign({}, (typeof translations['en'] === 'object' && translations['en']) || {}, (typeof translations['da'] === 'object' && translations['da']) || {}, (typeof translations[lang] === 'object' && translations[lang]) || {}); /* fallback-kaede (v8.24): sprog -> dansk -> engelsk */
            document.querySelectorAll('[data-key]').forEach(el => {
                // Spring kort-containere over: Leaflet har erstattet indholdet med sit eget DOM,
                // og innerText-overskrivning ville ellers ødelægge kortet ved sprogskift
                if (el.classList && el.classList.contains('leaflet-container')) return;
                const key = el.getAttribute('data-key');
                if (dict[key]) el.innerText = dict[key];
            });
            document.querySelectorAll('[data-placeholder-key]').forEach(el => {
                const key = el.getAttribute('data-placeholder-key');
                if (dict[key]) el.setAttribute('placeholder', dict[key]);
            });
            document.querySelectorAll('[data-group-key]').forEach(el => {
                const key = el.getAttribute('data-group-key');
                if (dict[key]) el.setAttribute('label', dict[key]);
            });
            /* v9.354: data-key-title blev brugt i markup men aldrig udfoert */
            document.querySelectorAll('[data-key-title]').forEach(el => {
                const key = el.getAttribute('data-key-title');
                if (dict[key]) el.setAttribute('title', dict[key]);
            });
            /* v9.204: kategorierne vises altid alfabetisk paa det aktive sprog */
            tryStep('odSortPresets', function(){ odSortPresets(); });
            tryStep('odPresetMetaUpdate', function(){ if(typeof window.odPresetMetaUpdate==='function') window.odPresetMetaUpdate(lang); });
            tryStep('odPresetFinderRender', function(){ if(typeof window.odPresetFinderRender==='function') window.odPresetFinderRender(); });
            tryStep('odEngBadgePaint', function(){ if(typeof window.odEngBadgePaint==='function') window.odEngBadgePaint(); });
            tryStep('odAgentTranslate', function(){ if(typeof window.odAgentTranslate==='function') window.odAgentTranslate(); });
            tryStep('odBootHudTranslate', function(){ if(typeof window.odBootHudTranslate==='function') window.odBootHudTranslate(); });
            tryStep('odAppLockRenderCfg', function(){ if(typeof window.odAppLockRenderCfg==='function') window.odAppLockRenderCfg(); });
            tryStep('odBackupRender', function(){ if(typeof window.odBackupRender==='function') window.odBackupRender(); });
            /* v9.207: versions-register-status foelger sproget (cache gen-anvendes uden nye kald) */
            tryStep('odVerReapply', function(){ var c = null; try { c = verRegValid(JSON.parse(odLsGet('od-ver-reg-cache') || 'null')); } catch (e2) {} if (c) verRegApply(c); });
            const output = document.getElementById('dork-output');
            if (!output.hasAttribute('data-active')) {
                output.innerText = dict["default-result"] || "Indtast søgekriterier...";
            }
            updateEngineSelectionStatus();
            if (typeof rawApiItems !== 'undefined' && document.getElementById('api-filter-count')) renderFilteredResults();
            // Genberegn kort-størrelse efter sprogskift (tekster kan ændre layoutet)
            if (typeof gtMap !== 'undefined' && gtMap) setTimeout(() => gtMap.invalidateSize(), 100);
            if (typeof geoMapInstance !== 'undefined' && geoMapInstance) setTimeout(() => geoMapInstance.invalidateSize(), 100);
        }
         /* v9.500-fix: genopretter sundhedstjek-definitioner der forsvandt under refaktorering. */
const UPD_I18N = {
            da: {
                'ok-latest': 'OK – indlæser altid nyeste version', 'latest': 'nyeste: v', 'unknown': 'ukendt', 'no-ver': 'kunne ikke hente versionsinfo',
                'leaflet-upd': ' ny version findes', 'file-uses': 'filen bruger v', 'cosmetic': '(kosmetisk – virker fint)', 'ok-updated': 'OK – opdateret',
                'all-upd': ' Alt er opdateret', 'upd-avail': ' Opdatering tilgængelig: ',
                'open-tab': 'Tjek i ny fane',
                'already-running': ' Et tjek kører allerede – vent et øjeblik',
                'issues': 'Der er problemer – se rækkerne nedenfor',
                'v968-warn': 'En eller flere valgfri API-udbydere svarer ikke:',
                'upd-ai-det-name': "AI-detektorer (eksterne)", 'upd-ai-df-name': "Deepfake-scannere", 'upd-ai-live': "%d/%n i live", 'upd-ai-down': "nede: ", 'upd-ai-sub': "Knapperne i AI-fanen prikkes grønt/rødt. Nej betyder blokeret eller offline (no-cors-tjek kan ikke aflæse HTTP-status).",
                'upd-badge-ok': 'Opdateret', 'ver-updating': 'Opdaterer…',
                'logo-upd': 'Opdaterer logo og maskiner…',
                'phase-libs': 'biblioteker',
                'phase-map': 'kortfliser',
                'phase-geo': 'geolokation',
                'phase-api': 'API-endpoints',
                'prog-step': 'Tjekker – status',
                'esri-name': 'Esri World Street Map (primært kortlag)', 'ok-tiles': 'OK – fliser svarer', 'no-reply': 'ingen svar', 'used-by-both': 'bruges af begge kort',
                'osm-name': 'OpenStreetMap (fallback-fliser)', 'blocked-down': ' blokeret/nede', 'fallback-only': 'kun fallback',
                'ipwho-name': 'ipwho.is (primær geolokation)', 'dns-name': 'dns.google (DNS-opslag)', 'domain-ip': 'domæne- og IP-opslag', 'dns-detail': 'A/AAAA/PTR-opslag',
                'crt-name': 'CRT.sh (certifikat-transparens)', 'free-nokey': 'gratis, ingen nøgle', 'crt-unstable': 'crt.sh er ofte ustabil – prøv igen senere', 'timeout': 'timeout/netværk',
                'wb-name': 'Wayback Machine CDX', 'wb-down': ' Internet Archive er nede lige nu (HTTP 503)', 'wb-proxy': 'gratis – kræver proxy-feltet i API-fanen',
                'censys-name': 'Censys Platform API', 'shodan-name': 'Shodan API', 'ok-active': 'OK – aktiv', 'pat': 'kræver Personal Access Token', 'apikey': 'kræver API-nøgle',
                'cors': 'kan ikke testes fra browseren (CORS-blokering)', 'err-check': 'Tjek-fejl: ', 'retry': ' – prøv igen, eller tjek din internetforbindelse.'
            },
            en: {
                'ok-latest': 'OK – always loads the latest version', 'latest': 'latest: v', 'unknown': 'unknown', 'no-ver': 'could not fetch version info',
                'leaflet-upd': ' a newer version exists', 'file-uses': 'the file uses v', 'cosmetic': '(cosmetic – works fine)', 'ok-updated': 'OK – up to date',
                'all-upd': 'Everything is up to date', 'upd-avail': ' Update available: ',
                'open-tab': 'Check in new tab',
                'already-running': ' A check is already running – please wait',
                'issues': 'Issues found – see the rows below',
                'v968-warn': 'One or more optional API providers did not respond:',
                'upd-ai-det-name': "AI detectors (external)", 'upd-ai-df-name': "Deepfake scanners", 'upd-ai-live': "%d/%n live", 'upd-ai-down': "down: ", 'upd-ai-sub': "The AI tab buttons get green/red dots. No reply means blocked or offline (a no-cors ping cannot read the HTTP status).",
                'upd-badge-ok': 'Up to date', 'ver-updating': 'Updating…',
                'logo-upd': 'Updating logo and engines…',
                'phase-libs': 'libraries',
                'phase-map': 'map tiles',
                'phase-geo': 'geolocation',
                'phase-api': 'API endpoints',
                'prog-step': 'Checking – progress',
                'esri-name': 'Esri World Street Map (primary map layer)', 'ok-tiles': 'OK – tiles respond', 'no-reply': 'no response', 'used-by-both': 'used by both maps',
                'osm-name': 'OpenStreetMap (fallback tiles)', 'blocked-down': ' blocked/down', 'fallback-only': 'fallback only',
                'ipwho-name': 'ipwho.is (primary geolocation)', 'dns-name': 'dns.google (DNS lookups)', 'domain-ip': 'domain and IP lookups', 'dns-detail': 'A/AAAA/PTR lookups',
                'crt-name': 'CRT.sh (certificate transparency)', 'free-nokey': 'free, no key required', 'crt-unstable': 'crt.sh is often unstable – try again later', 'timeout': 'timeout/network',
                'wb-name': 'Wayback Machine CDX', 'wb-down': ' Internet Archive is down right now (HTTP 503)', 'wb-proxy': 'free – requires the proxy field in the API tab',
                'censys-name': 'Censys Platform API', 'shodan-name': 'Shodan API', 'ok-active': 'OK – active', 'pat': 'requires a Personal Access Token', 'apikey': 'requires an API key',
                'cors': 'cannot be tested from the browser (CORS block)', 'err-check': 'Check error: ', 'retry': ' – try again or check your internet connection.'
            },
            de: {
                'ok-latest': 'OK – lädt immer die neueste Version', 'latest': 'neueste: v', 'unknown': 'unbekannt', 'no-ver': 'Versionsinfo konnte nicht geladen werden',
                'leaflet-upd': ' neuere Version verfügbar', 'file-uses': 'Datei nutzt v', 'cosmetic': '(kosmetisch – funktioniert einwandfrei)', 'ok-updated': 'OK – aktuell',
                'all-upd': 'Alles ist auf dem neuesten Stand', 'upd-avail': ' Update verfügbar: ',
                'open-tab': 'In neuem Tab prüfen',
                'already-running': ' Ein Test läuft bereits – bitte warten',
                'issues': 'Probleme gefunden – siehe Zeilen unten',
                'v968-warn': 'Ein oder mehrere optionale API-Anbieter antworteten nicht:',
                'upd-ai-det-name': "KI-Detektoren (extern)", 'upd-ai-df-name': "Deepfake-Scanner", 'upd-ai-live': "%d/%n erreichbar", 'upd-ai-down': "nicht erreichbar: ", 'upd-ai-sub': "Die Buttons im KI-Tab erhalten grüne/rote Punkte. Keine Antwort heißt blockiert oder offline (No-Cors-Ping kann den HTTP-Status nicht lesen).",
                'upd-badge-ok': 'Aktuell', 'ver-updating': 'Wird aktualisiert…',
                'logo-upd': 'Aktualisiere Logo und Maschinen…',
                'phase-libs': 'Bibliotheken',
                'phase-map': 'Kartenkacheln',
                'phase-geo': 'Geolokation',
                'phase-api': 'API-Endpunkte',
                'prog-step': 'Prüfung läuft – Fortschritt',
                'esri-name': 'Esri World Street Map (primäre Kartenebene)', 'ok-tiles': 'OK – Kacheln antworten', 'no-reply': 'keine Antwort', 'used-by-both': 'von beiden Karten genutzt',
                'osm-name': 'OpenStreetMap (Fallback-Kacheln)', 'blocked-down': ' blockiert/nicht erreichbar', 'fallback-only': 'nur Fallback',
                'ipwho-name': 'ipwho.is (primäre Geolokalisierung)', 'dns-name': 'dns.google (DNS-Abfragen)', 'domain-ip': 'Domain- und IP-Abfragen', 'dns-detail': 'A/AAAA/PTR-Abfragen',
                'crt-name': 'CRT.sh (Zertifikatstransparenz)', 'free-nokey': 'kostenlos, kein Schlüssel nötig', 'crt-unstable': 'crt.sh ist oft instabil – später erneut versuchen', 'timeout': 'Timeout/Netzwerk',
                'wb-name': 'Wayback Machine CDX', 'wb-down': ' Internet Archive ist gerade offline (HTTP 503)', 'wb-proxy': 'kostenlos – erfordert das Proxy-Feld im API-Tab',
                'censys-name': 'Censys Platform API', 'shodan-name': 'Shodan API', 'ok-active': 'OK – aktiv', 'pat': 'erfordert Personal Access Token', 'apikey': 'erfordert API-Schlüssel',
                'cors': 'kann nicht im Browser getestet werden (CORS-Sperre)', 'err-check': 'Prüffehler: ', 'retry': ' – erneut versuchen oder Internetverbindung prüfen.'
            },
            es: {
                'ok-latest': 'OK – siempre carga la última versión', 'latest': 'última: v', 'unknown': 'desconocido', 'no-ver': 'no se pudo obtener la versión',
                'leaflet-upd': ' existe una versión más reciente', 'file-uses': 'el archivo usa v', 'cosmetic': '(cosmético – funciona bien)', 'ok-updated': 'OK – actualizado',
                'all-upd': 'Todo está actualizado', 'upd-avail': ' Actualización disponible: ',
                'open-tab': 'Comprobar en nueva pestaña',
                'already-running': ' Ya se está ejecutando una comprobación – espera un momento',
                'issues': 'Se encontraron problemas – consulta las filas abajo',
                'v968-warn': 'Uno o más proveedores API opcionales no respondieron:',
                'upd-ai-det-name': "Detectores de IA (externos)", 'upd-ai-df-name': "Escáneres de deepfake", 'upd-ai-live': "%d/%n activos", 'upd-ai-down': "caídos: ", 'upd-ai-sub': "Los botones de la pestaña de IA reciben puntos verdes/rojos. Sin respuesta significa bloqueado o desconectado (el ping no-cors no puede leer el código HTTP).",
                'upd-badge-ok': 'Al día', 'ver-updating': 'Actualizando…',
                'logo-upd': 'Actualizando logo y motores…',
                'phase-libs': 'bibliotecas',
                'phase-map': 'teselas del mapa',
                'phase-geo': 'geolocalización',
                'phase-api': 'endpoints de API',
                'prog-step': 'Comprobando – progreso',
                'esri-name': 'Esri World Street Map (capa principal)', 'ok-tiles': 'OK – las teselas responden', 'no-reply': 'sin respuesta', 'used-by-both': 'usado por ambos mapas',
                'osm-name': 'OpenStreetMap (teselas de respaldo)', 'blocked-down': ' bloqueado/caído', 'fallback-only': 'solo respaldo',
                'ipwho-name': 'ipwho.is (geolocalización principal)', 'dns-name': 'dns.google (consultas DNS)', 'domain-ip': 'búsquedas de dominio e IP', 'dns-detail': 'consultas A/AAAA/PTR',
                'crt-name': 'CRT.sh (transparencia de certificados)', 'free-nokey': 'gratis, sin clave', 'crt-unstable': 'crt.sh suele ser inestable – inténtalo más tarde', 'timeout': 'tiempo de espera/red',
                'wb-name': 'Wayback Machine CDX', 'wb-down': ' Internet Archive está caído ahora (HTTP 503)', 'wb-proxy': 'gratis – requiere el campo proxy en la pestaña API',
                'censys-name': 'Censys Platform API', 'shodan-name': 'Shodan API', 'ok-active': 'OK – activo', 'pat': 'requiere Personal Access Token', 'apikey': 'requiere clave API',
                'cors': 'no se puede probar desde el navegador (bloqueo CORS)', 'err-check': 'Error de comprobación: ', 'retry': ' – inténtalo de nuevo o revisa tu conexión.'
            },
            zh: {
                'ok-latest': 'OK – 始终加载最新版本', 'latest': '最新：v', 'unknown': '未知', 'no-ver': '无法获取版本信息',
                'leaflet-upd': ' 有更新版本', 'file-uses': '文件使用 v', 'cosmetic': '（仅外观 – 功能正常）', 'ok-updated': 'OK – 已是最新',
                'all-upd': '所有内容均为最新', 'upd-avail': ' 有可用更新：',
                'open-tab': '在新标签页中检查',
                'already-running': ' 检查已在进行中 – 请稍候',
                'issues': '发现问题 – 请查看下方条目',
                'v968-warn': '一个或多个可选 API 提供商无响应：',
                'upd-ai-det-name': "AI 检测器（外部）", 'upd-ai-df-name': "深度伪造扫描器", 'upd-ai-live': "%d/%n 在线", 'upd-ai-down': "不可用：", 'upd-ai-sub': "AI 页面的按钮会显示绿/红圆点。无响应表示被屏蔽或离线（no-cors ping 无法读取 HTTP 状态码）。",
                'upd-badge-ok': '已更新', 'ver-updating': '更新中…',
                'logo-upd': '正在更新标志与引擎…',
                'phase-libs': '库',
                'phase-map': '地图图块',
                'phase-geo': '地理定位',
                'phase-api': 'API 端点',
                'prog-step': '正在检查 – 进度',
                'esri-name': 'Esri World Street Map（主地图图层）', 'ok-tiles': 'OK – 切片正常响应', 'no-reply': '无响应', 'used-by-both': '两个地图都在使用',
                'osm-name': 'OpenStreetMap（备用切片）', 'blocked-down': ' 被屏蔽/不可用', 'fallback-only': '仅备用',
                'ipwho-name': 'ipwho.is（主要地理定位）', 'dns-name': 'dns.google（DNS 查询）', 'domain-ip': '域名和 IP 查询', 'dns-detail': 'A/AAAA/PTR 查询',
                'crt-name': 'CRT.sh（证书透明度）', 'free-nokey': '免费，无需密钥', 'crt-unstable': 'crt.sh 经常不稳定 – 稍后再试', 'timeout': '超时/网络',
                'wb-name': 'Wayback Machine CDX', 'wb-down': ' Internet Archive 目前离线（HTTP 503）', 'wb-proxy': '免费 – 需在 API 标签填写代理',
                'censys-name': 'Censys Platform API', 'shodan-name': 'Shodan API', 'ok-active': 'OK – 活跃', 'pat': '需要 Personal Access Token', 'apikey': '需要 API 密钥',
                'cors': '无法从浏览器测试（CORS 限制）', 'err-check': '检查错误：', 'retry': ' – 请重试或检查网络连接。'
            },
            ru: {
                'ok-latest': 'OK – всегда загружает последнюю версию', 'latest': 'новейшая: v', 'unknown': 'неизвестно', 'no-ver': 'не удалось получить версию',
                'leaflet-upd': ' есть более новая версия', 'file-uses': 'файл использует v', 'cosmetic': '(косметика – работает нормально)', 'ok-updated': 'OK – обновлено',
                'all-upd': 'Всё обновлено', 'upd-avail': ' Доступно обновление: ',
                'open-tab': 'Проверить в новой вкладке',
                'already-running': ' Проверка уже выполняется – подождите',
                'issues': 'Обнаружены проблемы – см. строки ниже',
                'v968-warn': 'Один или несколько необязательных API-провайдеров не отвечают:',
                'upd-ai-det-name': "ИИ-детекторы (внешние)", 'upd-ai-df-name': "Сканеры дипфейков", 'upd-ai-live': "%d/%n доступны", 'upd-ai-down': "недоступны: ", 'upd-ai-sub': "Кнопки во вкладке ИИ получают зелёные/красные точки. Нет ответа значит заблокировано или офлайн (no-cors-пинг не может прочитать HTTP-статус).",
                'upd-badge-ok': 'Обновлено', 'ver-updating': 'Обновление…',
                'logo-upd': 'Обновляем логотип и машины…',
                'phase-libs': 'библиотеки',
                'phase-map': 'карточные флажки',
                'phase-geo': 'геолокация',
                'phase-api': 'API-эндпоинты',
                'prog-step': 'Проверка – прогресс',
                'esri-name': 'Esri World Street Map (основной слой карты)', 'ok-tiles': 'OK – плитки отвечают', 'no-reply': 'нет ответа', 'used-by-both': 'используется обеими картами',
                'osm-name': 'OpenStreetMap (резервные плитки)', 'blocked-down': ' заблокирован/недоступен', 'fallback-only': 'только резерв',
                'ipwho-name': 'ipwho.is (основная геолокация)', 'dns-name': 'dns.google (DNS-запросы)', 'domain-ip': 'запросы доменов и IP', 'dns-detail': 'запросы A/AAAA/PTR',
                'crt-name': 'CRT.sh (прозрачность сертификатов)', 'free-nokey': 'бесплатно, без ключа', 'crt-unstable': 'crt.sh часто нестабилен – попробуйте позже', 'timeout': 'таймаут/сеть',
                'wb-name': 'Wayback Machine CDX', 'wb-down': ' Internet Archive сейчас недоступен (HTTP 503)', 'wb-proxy': 'бесплатно – нужно поле прокси во вкладке API',
                'censys-name': 'Censys Platform API', 'shodan-name': 'Shodan API', 'ok-active': 'OK – активен', 'pat': 'нужен Personal Access Token', 'apikey': 'нужен API-ключ',
                'cors': 'нельзя проверить из браузера (блокировка CORS)', 'err-check': 'Ошибка проверки: ', 'retry': ' – попробуйте снова или проверьте соединение.'
            }
        };
        window.UPD_I18N = UPD_I18N;
        let updIsRunning = false;
        let updSummary = '';
        let updBad = false;

        function odI18nCheck(){
            var langs = ['da','en','de','es','zh','ru'];
            var sets = [
                ['translations', typeof translations !== 'undefined' ? translations : null],
                ['UPD_I18N', typeof UPD_I18N !== 'undefined' ? UPD_I18N : null],
                ['EXTRA', typeof EXTRA !== 'undefined' ? EXTRA : null],
                ['OD_SOC_I18N', typeof OD_SOC_I18N !== 'undefined' ? OD_SOC_I18N : null],
                ['OD_TOOL_I18N', typeof OD_TOOL_I18N !== 'undefined' ? OD_TOOL_I18N : null],
                ['OD_LABEL_FIX', typeof OD_LABEL_FIX !== 'undefined' ? OD_LABEL_FIX : null],
                ['OD_TIP_I18N', typeof OD_TIP_I18N !== 'undefined' ? OD_TIP_I18N : null],
                ['OD_TIPS_I18N', typeof OD_TIPS_I18N !== 'undefined' ? OD_TIPS_I18N : null],
                ['OD_OPDATERET_I18N', typeof OD_OPDATERET_I18N !== 'undefined' ? OD_OPDATERET_I18N : null]
            ];
            var dicts = 0, keys = 0, bad = [];
            sets.forEach(function(pair){
                var d = pair[1];
                if (!d || typeof d !== 'object') return;
                /* flad ordbog med sprogkoder som noegler (OD_OPDATERET_I18N) */
                if (langs.every(function(l){ return typeof d[l] === 'string'; })) {
                    dicts++;
                    langs.forEach(function(l){ keys++; if (!d[l].trim()) bad.push(pair[0] + ':' + l); });
                    return;
                }
                var langFirst = d[langs[0]] && typeof d[langs[0]] === 'object';
                var ks = langFirst ? Object.keys(d[langs[0]]) : Object.keys(d);
                dicts++; keys += ks.length;
                ks.forEach(function(k){
                    langs.forEach(function(l){
                        var v = langFirst ? (d[l] && d[l][k]) : (d[k] && d[k][l]);
                        if (typeof v !== 'string' || !v.trim()) bad.push(pair[0] + ':' + l + ':' + k);
                    });
                });
            });
            return { ok: !bad.length, dicts: dicts, keys: keys, bad: bad.slice(0, 5) };
        }

        function updRow(ikon, navn, status, detail, linkUrl) {
            const link = linkUrl
                ? ` <a href="${linkUrl}" target="_blank" rel="noopener" data-updt="open-tab" style="color:var(--accent,#3b82f6);font-size:12px;">${esc(updT('open-tab'))}</a>`
                : '';
            return `<div class="api-item"><strong>${ikon} ${esc(navn)}</strong><p>${esc(status)}${detail? ' · ' + esc(detail): ''}${link}</p></div>`;
        }

        function checkImage(url) {
            return new Promise(res => {
                const im = new Image();
                im.onload = () => res(true);
                im.onerror = () => res(false);
                im.src = url;
                setTimeout(() => res(false), 12000);
            });
        }

        async function fetchStatus(url, opts, ms) {
            /* v8.99: 20 sek. timeout - crt.sh kan haelnge i minutter under load;
               uden timeout stod hele sundhedstjekket og sparede paa ventetid.
               v9.67: 12 sek. er rigeligt til et sundhedstjek - crt.sh har staaset op til
               40 sek. i praksis (fetch + no-cors-ping), hvilket sa bjaelken fast.
               v9.79: valgfri ms-parameter - ved opstart bruges 5 sek., saa API-fasen
               ikke lagger crt.sh's doed tid ud; manuelt tjek beholder 12 sek. */
            const tms = ms || 12000;
            const ctrl = new AbortController();
            const tid = setTimeout(function () { ctrl.abort(); }, tms);
            try {
                const o = Object.assign({}, opts || {}, { signal: ctrl.signal });
                const r = await fetch(url, o);
                return r.status;
            } catch (e) { return 0; } finally { clearTimeout(tid); }
        }

        async function jsdelivrVersion(pkg) {
            try {
                const r = await fetch('https://data.jsdelivr.com/v1/packages/npm/' + pkg + '/resolved');
                if (!r.ok) return null;
                return (await r.json()).version || null;
            } catch (e) { return null; }
        }
        /* v9.546: luk boot lokalt uden netværkskald. Det fulde tjek kører først,
           når brugeren åbner opdateringspanelet eller trykker "Kør tjek nu". */
        setTimeout(function () {
            try {
                if (typeof odBootFinish === 'function') odBootFinish(true);
                else if (typeof odBootForceClose === 'function') odBootForceClose();
            } catch (e) {}
            if (typeof odBootForceClose === 'function') setTimeout(odBootForceClose, 900);
        }, 3500);
        /* v9.504: preset finder - soegning, risiko/motor-filtre, favoritter og senest brugte */
        (function () {
            'use strict';
            var PF_FAV = 'hugin_preset_favs_v1';
            var PF_REC = 'hugin_preset_recent_v1';
            var PF_MAX = 100;
            var shown = [];
            var PF_I18N = {
                da: { search: 'Søg i presets…', risk: 'Risiko', engine: 'Motor', low: 'Lav', medium: 'Medium', high: 'Høj', fav: 'Kun favoritter', recent: 'Senest brugt', empty: 'Ingen presets matcher.', hint: 'Søg ovenfor eller vælg fra kategorilisten nedenfor.', favOne: 'Tilføj til favoritter', unfav: 'Fjern fra favoritter' },
                en: { search: 'Search presets…', risk: 'Risk', engine: 'Engine', low: 'Low', medium: 'Medium', high: 'High', fav: 'Favorites only', recent: 'Recently used', empty: 'No presets match.', hint: 'Search above or pick from the category list below.', favOne: 'Add to favorites', unfav: 'Remove from favorites' },
                de: { search: 'Presets durchsuchen…', risk: 'Risiko', engine: 'Engine', low: 'Niedrig', medium: 'Mittel', high: 'Hoch', fav: 'Nur Favoriten', recent: 'Zuletzt verwendet', empty: 'Keine Presets gefunden.', hint: 'Oben suchen oder unten aus der Kategorieliste wählen.', favOne: 'Zu Favoriten hinzufügen', unfav: 'Aus Favoriten entfernen' },
                es: { search: 'Buscar presets…', risk: 'Riesgo', engine: 'Motor', low: 'Bajo', medium: 'Medio', high: 'Alto', fav: 'Solo favoritos', recent: 'Usados recientemente', empty: 'Ningún preset coincide.', hint: 'Busca arriba o elige en la lista de categorías.', favOne: 'Añadir a favoritos', unfav: 'Quitar de favoritos' },
                zh: { search: '搜索预设…', risk: '风险', engine: '引擎', low: '低', medium: '中', high: '高', fav: '仅收藏', recent: '最近使用', empty: '没有匹配的预设。', hint: '在上方搜索，或从下方类别列表中选择。', favOne: '加入收藏', unfav: '取消收藏' },
                ru: { search: 'Поиск пресетов…', risk: 'Риск', engine: 'Движок', low: 'Низкий', medium: 'Средний', high: 'Высокий', fav: 'Только избранное', recent: 'Недавние', empty: 'Нет подходящих пресетов.', hint: 'Ищите выше или выберите из списка категорий ниже.', favOne: 'Добавить в избранное', unfav: 'Удалить из избранного' }
            };
            function el(id) { return document.getElementById(id); }
            function lang() {
                try { var stored = odLsGet('dork_engine_lang'); if (stored) return stored; } catch (e) { }
                return (el('languageSelect') || {}).value || 'da';
            }
            function T() { return PF_I18N[lang()] || PF_I18N.en; }
            var PF_HEALTH = {
                da:{dead:'døde',verified:'verificeret',unverified:'ikke verificeret'},
                en:{dead:'dead',verified:'verified',unverified:'not verified'},
                de:{dead:'tot',verified:'verifiziert',unverified:'nicht verifiziert'},
                es:{dead:'caídos',verified:'verificado',unverified:'sin verificar'},
                zh:{dead:'失效',verified:'已验证',unverified:'未验证'},
                ru:{dead:'недоступно',verified:'проверено',unverified:'не проверено'}
            };
            function HT() { return PF_HEALTH[lang()] || PF_HEALTH.en; }
            function updateHealth() {
                var box = el('od-preset-health'); if (!box) return;
                var list = all(), dead = 0;
                list.forEach(function (it) { var h = (typeof window.odPresetHealth === 'function') ? window.odPresetHealth(it.value, it.engine) : null; if (h && h.state === 'dead') dead++; });
                var sm = (typeof window.odPresetHealthSummary === 'function') ? window.odPresetHealthSummary() : { checkedAt:'' };
                box.textContent = list.length + ' presets · ' + dead + ' ' + HT().dead + ' · ' + (sm.checkedAt ? HT().verified + ' ' + String(sm.checkedAt).slice(0, 10) : HT().unverified);
            }
            function lsGet(k, d) { try { var v = (typeof odLsGet === 'function') ? odLsGet(k) : localStorage.getItem(k); return v || d; } catch (e) { return d; } }
            function lsSet(k, v) { try { if (typeof odLsSet === 'function') odLsSet(k, v); else localStorage.setItem(k, v); } catch (e) { } }
            function arr(k) { try { var a = JSON.parse(lsGet(k, '[]')); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
            function save(k, a) { lsSet(k, JSON.stringify(a)); }
            function esc(v) { return (typeof window.odPmEsc === 'function') ? window.odPmEsc(v) : String(v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
            function all() {
                var sel = el('dork-preset-category'); if (!sel) return [];
                var out = [], groups = sel.querySelectorAll('optgroup');
                for (var i = 0; i < groups.length; i++) {
                    var g = groups[i], gk = g.getAttribute('data-group-key') || '', gl = (g.getAttribute('label') || '').trim();
                    var opts = g.querySelectorAll('option[value]:not([value=""])');
                    for (var j = 0; j < opts.length; j++) {
                        var o = opts[j];
                        var m = (typeof window.odPresetMetaFromOption === 'function') ? window.odPresetMetaFromOption(o) : { risk: 'medium', engine: 'Google' };
                        out.push({ value: o.value, label: (o.textContent || '').trim(), group: gl, gk: gk, risk: m.risk, engine: m.engine });
                    }
                }
                return out;
            }
            function renderEngineOptions() {
                var sel = el('od-pf-engine'); if (!sel) return;
                var cur = sel.value, set = {};
                all().forEach(function (it) { set[it.engine] = 1; });
                var engines = Object.keys(set).sort(function (a, b) { return a.localeCompare(b); });
                var html = '<option value="">' + esc(T().engine) + '</option>';
                engines.forEach(function (e) { html += '<option value="' + esc(e) + '">' + esc(e) + '</option>'; });
                sel.innerHTML = html;
                sel.value = cur || '';
            }
            function renderRiskOptions() {
                var sel = el('od-pf-risk'); if (!sel) return;
                var cur = sel.value;
                sel.innerHTML = '<option value="">' + esc(T().risk) + '</option>' +
                    '<option value="low">' + esc(T().low) + '</option>' +
                    '<option value="medium">' + esc(T().medium) + '</option>' +
                    '<option value="high">' + esc(T().high) + '</option>';
                sel.value = cur || '';
            }
            function renderRecents() {
                var box = el('od-pf-recent'); if (!box) return;
                var map = {}, rec = arr(PF_REC);
                all().forEach(function (it) { map[it.value] = it; });
                var html = '';
                rec.forEach(function (v) { var it = map[v]; if (it) html += '<button type="button" class="od-pf-chip" data-pf-val="' + esc(v) + '">' + esc(it.label) + '</button>'; });
                box.innerHTML = html ? '<span class="od-pf-chip-lbl">' + esc(T().recent) + '</span>' + html : '';
            }
            function render() {
                var box = el('od-pf-results'), empty = el('od-pf-empty');
                if (!box) return;
                var q = (el('od-pf-search').value || '').trim().toLowerCase();
                var risk = el('od-pf-risk').value || '';
                var engine = el('od-pf-engine').value || '';
                var favOnly = el('od-pf-fav').getAttribute('aria-pressed') === 'true';
                updateHealth();
                var fav = arr(PF_FAV), favSet = {};
                fav.forEach(function (v) { favSet[v] = 1; });
                var list = all().filter(function (it) {
                    if (risk && it.risk !== risk) return false;
                    if (engine && it.engine !== engine) return false;
                    if (favOnly && !favSet[it.value]) return false;
                    if (q && (it.label + ' ' + it.group + ' ' + it.value).toLowerCase().indexOf(q) < 0) return false;
                    return true;
                });
                if (!q && !risk && !engine && !favOnly) {
                    list = list.filter(function (it) { return favSet[it.value]; });
                    if (!list.length) { box.innerHTML = ''; shown = []; if (empty) { empty.hidden = false; empty.textContent = T().hint; } return; }
                }
                if (list.length > PF_MAX) list = list.slice(0, PF_MAX);
                shown = list;
                if (empty) { empty.hidden = list.length > 0; empty.textContent = T().empty; }
                if (!list.length) { box.innerHTML = ''; return; }
                var html = '';
                for (var k = 0; k < list.length; k++) {
                    var it = list[k], f = !!favSet[it.value];
                    var hh = (typeof window.odPresetHealth === 'function') ? window.odPresetHealth(it.value, it.engine) : null;
                    var isDead = !!(hh && hh.state === 'dead');
                    html += '<button type="button" class="od-pf-item' + (isDead ? ' dead' : '') + '" role="option" data-pf-val="' + esc(it.value) + '">' +
                        (isDead ? '<span class="od-pf-health" title="' + esc(HT().dead + ' · ' + it.engine) + '">✕</span>' : '') +
                        '<span class="od-pf-star' + (f ? ' on' : '') + '" data-pf-fav="' + esc(it.value) + '" title="' + esc(f ? T().unfav : T().favOne) + '">' + (f ? '★' : '☆') + '</span>' +
                        '<span class="od-pf-label">' + esc(it.label) + '</span>' +
                        '<span class="od-pf-cat">' + esc(it.group) + '</span>' +
                        '<span class="od-pf-risk ' + it.risk + '">' + esc(T()[it.risk] || it.risk) + '</span>' +
                        '<span class="od-pf-engine">' + esc(it.engine) + '</span></button>';
                }
                box.innerHTML = html;
            }
            function remember(v) {
                var a = arr(PF_REC), i = a.indexOf(v);
                if (i >= 0) a.splice(i, 1);
                a.unshift(v); save(PF_REC, a.slice(0, 12));
            }
            function apply(v) {
                var sel = el('dork-preset-category'); if (!sel || !v) return;
                sel.value = v;
                sel.dispatchEvent(new Event('change', { bubbles: true }));
                remember(v); renderRecents(); render();
            }
            function toggleFav(v) {
                var a = arr(PF_FAV), i = a.indexOf(v);
                if (i >= 0) a.splice(i, 1); else a.unshift(v);
                save(PF_FAV, a); render();
            }
            function onClick(e) {
                var star = e.target && e.target.closest ? e.target.closest('[data-pf-fav]') : null;
                if (star) { e.preventDefault(); e.stopPropagation(); toggleFav(star.getAttribute('data-pf-fav')); return; }
                var item = e.target && e.target.closest ? e.target.closest('[data-pf-val]') : null;
                if (item) apply(item.getAttribute('data-pf-val'));
            }
            function syncLabels() {
                var s = el('od-pf-search'); if (s) s.placeholder = T().search;
                var b = el('od-pf-fav');
                if (b) { b.title = T().fav; b.setAttribute('aria-label', T().fav); }
            }
            function init() {
                if (!el('od-pf-search')) return;
                syncLabels(); renderRiskOptions(); renderEngineOptions(); renderRecents(); render();
                if(typeof window.odPresetResetStateSync==='function') window.odPresetResetStateSync();
                el('od-pf-search').addEventListener('input', function(){ render(); if(typeof window.odPresetResetStateSync==='function') window.odPresetResetStateSync(); });
                el('od-pf-search').addEventListener('keydown', function (e) {
                    if (e.key === 'Enter' && shown.length) { e.preventDefault(); apply(shown[0].value); }
                    else if (e.key === 'Escape') { el('od-pf-search').value = ''; render(); if(typeof window.odPresetResetStateSync==='function') window.odPresetResetStateSync(); }
                });
                el('od-pf-risk').addEventListener('change', function(){ render(); if(typeof window.odPresetResetStateSync==='function') window.odPresetResetStateSync(); });
                el('od-pf-engine').addEventListener('change', function(){ render(); if(typeof window.odPresetResetStateSync==='function') window.odPresetResetStateSync(); });
                el('od-pf-fav').addEventListener('click', function () {
                    var b = el('od-pf-fav'), on = b.getAttribute('aria-pressed') === 'true';
                    b.setAttribute('aria-pressed', on ? 'false' : 'true');
                    b.classList.toggle('on', !on);
                    render();
                    if(typeof window.odPresetResetStateSync==='function') window.odPresetResetStateSync();
                });
                el('od-pf-results').addEventListener('click', onClick);
                el('od-pf-recent').addEventListener('click', onClick);
                var sel = el('dork-preset-category');
                if (sel) sel.addEventListener('change', function () { if (sel.value) { remember(sel.value); renderRecents(); } if(typeof window.odPresetResetStateSync==='function') window.odPresetResetStateSync(); });
                window.odPresetFinderRender = function () { syncLabels(); renderRiskOptions(); renderEngineOptions(); renderRecents(); render(); };
                window.odPresetFinderRefresh = function () { try { renderEngineOptions(); renderRecents(); render(); } catch (e) { } };
                window.odPresetFinderReset = function () {
                    try {
                        var s = el('od-pf-search'); if (s) s.value = '';
                        var r = el('od-pf-risk'); if (r) r.value = '';
                        var en = el('od-pf-engine'); if (en) en.value = '';
                        var b = el('od-pf-fav'); if (b) { b.setAttribute('aria-pressed','false'); b.classList.remove('on'); }
                        syncLabels(); renderRiskOptions(); renderEngineOptions(); renderRecents(); render();
                    } catch (e) { }
                };
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
            else setTimeout(init, 0);
        })();
