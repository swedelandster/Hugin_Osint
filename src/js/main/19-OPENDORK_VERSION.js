        const OPENDORK_VERSION = '9.498';
        /* v9.135: foerste gang en ny version aabnes, staar der 'Opdateret' (paa aktuelt sprog) i fanen ved siden af versionsnummeret */
        const OD_OPDATERET_I18N = { da: 'Opdateret', en: 'Updated', de: 'Aktualisiert', es: 'Actualizado', zh: '已更新', ru: 'Обновлено' };
        var OD_NY_VER_I_DRIFT = odLsGet('od-version-seen') !== OPENDORK_VERSION;
        function odTitelOpdateret() {
            var lang = (document.getElementById('languageSelect') || {}).value || odLsGet('dork_engine_lang') || (navigator.language || 'da').slice(0, 2);
            document.title = 'Hugin v' + OPENDORK_VERSION + (OD_NY_VER_I_DRIFT ? ' · ' + (OD_OPDATERET_I18N[lang] || OD_OPDATERET_I18N.en) : '');
            odLsSet('od-version-seen', OPENDORK_VERSION);
        }
        odTitelOpdateret(); /* v9.114-behov: browsertitlen viser altid den koerte version, saaa en gammel fil afgoeres paa et blik */
        setTimeout(function () { if (typeof odLogoVerRender === 'function') odLogoVerRender(); }, 0); /* v9.77: vis version + 'Opdaterer…' under logoet fra start (udskudt: UPD_I18N deklareres senere i blokken) */
        /* v9.354: gendan automatisk opdateringstjek ved boot (som foer audit). Korer i baggrunden
           uden at blokere UI'en; statuslinjen opdateres naar tjekket er faerdigt. */
        /* v9.439: sikr baggrundsglobus paa alle sider, ogsaa hvis boot-overlay ikke vises */
        try { if (typeof odBootCardEl === 'function') odBootCardEl(); } catch (e) {}
        /* v9.354: gendan automatisk opdateringstjek ved boot (kortere timeouts), men luk overlayet
           automatisk bagefter saa UI'en ikke blokeres. */
        setTimeout(async function () {
            if (typeof kørOpdateringstjek !== 'function') return;
            try { await kørOpdateringstjek(); } catch (e) {}
            if (typeof odBootForceClose === 'function') setTimeout(odBootForceClose, 1600);
        }, 1500);

        /* Oversættelser til sundhedstjekket (fallback: engelsk, derefter nøgle selv) */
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

        /* v9.300: lokalt selvtjek af alle ordbøger - manglende sprog/tomme vaerdier vises i sundhedsfanen */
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

        function updT(key) {
            const lang = document.getElementById('languageSelect').value;
            const d = UPD_I18N[lang] || UPD_I18N['en'];
            /* v9.50e: fallback-kæde udvidet - nogler der kun findes i hovedordbogen (f.eks. upd-title) traekkes derfra.
               Bemaerk: translations er top-level const, laeses direkte (ikke via window). */
            return d[key] || UPD_I18N['en'][key] ||
                (typeof translations !== 'undefined' && translations[lang] && translations[lang][key]) || key;
        }

        function updRow(ikon, navn, status, detail, linkUrl) {
            const link = linkUrl
                ? ` <a href="${linkUrl}" target="_blank" rel="noopener" data-updt="open-tab" style="color:var(--accent,#3b82f6);font-size:12px;">${esc(updT('open-tab'))}</a>`
                : '';
            return `<div class="api-item"><strong>${ikon} ${esc(navn)}</strong><p>${esc(status)}${detail? ' · ' + esc(detail): ''}${link}</p></div>`;
        }
        /* v9.104: gendoversaet alle open-tab-links naar sproget skiftes (raekkerne er ellers frosset paa tjek-tidspunktets sprog) */
        window.odUpdRetranslate = function () {
            document.querySelectorAll('a[data-updt="open-tab"]').forEach(function (a) {
                a.innerHTML = ' ' + esc(updT('open-tab'));
            });
        };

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

        let updIsRunning = false;
        let updSummary = '';
        let updBad = false;
        /* v9.50: boot-overlay vises KUN ved automatisk opstartstjek - ikke ved manuel 'Koer tjek' */
        var odBootOverlayOn = false, odBootShownAt = 0, odBootClosePending = false;

        /* v9.25: Boot-intro - opstartsanimation i venstre hjorne (kortet er fixed og roerer ikke layout) */
        const OD_BOOT_PHASES = [
            { p: 40,  k: 'phase-libs', c: 'Chart.js / Leaflet' },
            { p: 60,  k: 'phase-map',  c: 'Esri / OSM' },
            { p: 80,  k: 'phase-geo',  c: 'ipwho.is / dns.google' },
            { p: 101, k: 'phase-api',  c: 'crt.sh / Wayback / Censys / Shodan + 9 API' }
        ];
        /* v9.50: boot-skærmen er nu et fuldskærms-overlay med blur - boksen har logo + version foroven */
        /* v9.491: progress-ring farve interpolerer rød (0%) -> grøn (100%) */
        function odRingHue(pct){
            var p = Math.max(0, Math.min(100, Number(pct) || 0)) / 100;
            var from = [255,59,92], mid = [255,176,32], to = [61,255,154];
            var a, b, t;
            if (p <= 0.5) { a = from; b = mid; t = p / 0.5; } else { a = mid; b = to; t = (p - 0.5) / 0.5; }
            var c = a.map(function(v, i){ return Math.round(v + (b[i] - v) * t); });
            return { css: 'rgb(' + c.join(',') + ')', rgb: c.join(','), pct: Math.round(p * 100) };
        }
        var odRingLocked = false, odRingLastPct = -1;
        function odRingApply(pct, force){
            if (odRingLocked && !force) return;
            if (!force && odRingLastPct > pct) pct = odRingLastPct;
            odRingLastPct = pct;
            var scr = document.getElementById('od-bootscreen');
            if (scr) {
                var c = odRingHue(pct);
                scr.style.setProperty('--ring', c.css);
                scr.style.setProperty('--ring-rgb', c.rgb);
                var s0 = scr.querySelector('#odbsRingStop0'), s1 = scr.querySelector('#odbsRingStop1');
                if (s0) s0.setAttribute('stop-color', c.css);
                if (s1) s1.setAttribute('stop-color', c.css);
                var fg = scr.querySelector('.od-bs-ring-fg');
                if (fg) fg.style.stroke = 'url(#odbsRingGrad)';
                var pctEl = scr.querySelector('.od-bs-ring-pct');
                if (pctEl) pctEl.style.color = '';
                scr.style.setProperty('--hud-ring-color', c.css);
            }
            var cc2 = odRingHue(pct);
            var footFill = document.querySelector('#od-bootscreen .obc-fill');
            if (footFill) { footFill.style.setProperty('background', cc2.css, 'important'); footFill.style.setProperty('box-shadow', '0 0 18px rgba(' + cc2.rgb + ',.6)', 'important'); }
            var footPct = document.querySelector('#od-bootscreen .obc-pct');
            if (footPct) footPct.style.setProperty('color', cc2.css, 'important');
            var pctBig = document.querySelector('#od-bootscreen .od-bs-ring-pct small');
            if (pctBig) pctBig.style.setProperty('color', cc2.css, 'important');
            var dots = document.querySelectorAll('#od-bootscreen .od-core-orbit i');
            dots.forEach(function(d){ d.style.setProperty('background', cc2.css, 'important'); d.style.setProperty('box-shadow', '0 0 10px ' + cc2.css + ',0 0 24px rgba(' + cc2.rgb + ',.62)', 'important'); });
        }
        window.odRingApply = odRingApply;
        window.odRingLock = function(v){ odRingLocked = !!v; if (!v) odRingLastPct = -1; };

        function odBootCardEl() {
            let screen = document.getElementById('od-bootscreen');
            if (!screen) {
                screen = document.createElement('div');
                screen.id = 'od-bootscreen';
                screen.className = 'od-bootscreen';
                document.body.appendChild(screen);
            }
            const globeSvg = '<svg viewBox="0 0 500 500" fill="none"><defs><radialGradient id="odgGlow" cx="50%" cy="45%" r="50%"><stop offset="0%" stop-color="rgba(34,211,238,.18)"/><stop offset="70%" stop-color="rgba(34,211,238,.05)"/><stop offset="100%" stop-color="rgba(34,211,238,0)"/></radialGradient></defs><circle cx="250" cy="250" r="235" fill="url(#odgGlow)"/><circle class="g-ring" cx="250" cy="250" r="210"/><circle class="g-ring" cx="250" cy="250" r="170" style="stroke:rgba(34,211,238,.12)"/><g class="g-spin"><ellipse class="g-grid" cx="250" cy="250" rx="210" ry="70"/><ellipse class="g-grid" cx="250" cy="250" rx="210" ry="120"/><ellipse class="g-grid" cx="250" cy="250" rx="210" ry="170"/><ellipse class="g-grid" cx="250" cy="250" rx="70" ry="210"/><ellipse class="g-grid" cx="250" cy="250" rx="120" ry="210"/><ellipse class="g-grid" cx="250" cy="250" rx="170" ry="210"/><line class="g-grid" x1="40" y1="250" x2="460" y2="250"/><line class="g-grid" x1="250" y1="40" x2="250" y2="460"/></g><g class="g-spin-rev"><path class="g-net" d="M95 210 C150 170, 210 165, 250 190 S350 235, 405 205"/><path class="g-net" d="M110 290 C165 325, 220 330, 265 305 S360 270, 400 295"/><path class="g-net2" d="M250 60 C300 110, 330 170, 320 250 S285 390, 250 440"/><path class="g-net2" d="M250 60 C200 110, 170 170, 180 250 S215 390, 250 440"/><path class="g-net" d="M130 150 C190 190, 310 190, 370 150"/><path class="g-net2" d="M130 350 C190 310, 310 310, 370 350"/><circle class="g-node" cx="95" cy="210" r="3.5"/><circle class="g-node c" cx="250" cy="190" r="3.5"/><circle class="g-node" cx="405" cy="205" r="3.5"/><circle class="g-node c" cx="110" cy="290" r="3.5"/><circle class="g-node" cx="265" cy="305" r="3.5"/><circle class="g-node c" cx="400" cy="295" r="3.5"/><circle class="g-node" cx="250" cy="60" r="3.5"/><circle class="g-node c" cx="320" cy="250" r="3.5"/><circle class="g-node" cx="250" cy="440" r="3.5"/><circle class="g-pulse" cx="250" cy="190" r="8"/><circle class="g-pulse" cx="320" cy="250" r="8" style="animation-delay:1s"/><circle class="g-pulse" cx="265" cy="305" r="8" style="animation-delay:1.8s"/></g></svg>';
            let globe = screen.querySelector('.od-bs-globe');
            if (!globe) {
                globe = document.createElement('div');
                globe.className = 'od-bs-globe';
                globe.setAttribute('aria-hidden', 'true');
                globe.innerHTML = globeSvg;
                screen.appendChild(globe);
            }
            let bgGlobe = document.getElementById('od-bg-globe');
            if (!bgGlobe) {
                bgGlobe = document.createElement('div');
                bgGlobe.id = 'od-bg-globe';
                bgGlobe.className = 'od-bg-globe';
                bgGlobe.setAttribute('aria-hidden', 'true');
                bgGlobe.innerHTML = globeSvg.replace(/odgGlow/g, 'odgGlowBg');
                document.body.appendChild(bgGlobe);
            }
            let box = screen.querySelector('.od-bs-box');
            if (!box) {
                box = document.createElement('div');
                box.className = 'od-bs-box';
                screen.appendChild(box);
            }
            let deco = box.querySelector('.od-bs-deco');
            if (!deco) {
                deco = document.createElement('div');
                deco.className = 'od-bs-deco';
                deco.setAttribute('aria-hidden', 'true');
                deco.innerHTML = '<span class="od-hud-corner tl"></span><span class="od-hud-corner tr"></span><span class="od-hud-corner bl"></span><span class="od-hud-corner br"></span>' +
                    '<div class="od-hud-rail left"></div><div class="od-hud-rail right"></div>' +
                    '<span class="od-hud-vlabel left">SIGINT</span><span class="od-hud-vlabel right">TRACE</span>' +
                    '<div class="od-hud-scan"></div>';
                box.insertBefore(deco, box.firstChild);
            }
            let brand = box.querySelector('.od-bs-brand');
            if (!brand) {
                brand = document.createElement('div');
                brand.className = 'od-bs-brand';
                const _lg = document.getElementById('od-logo-img');
                let src = '';
                if (_lg) {
                    src = _lg.getAttribute('data-src') || _lg.src || '';
                    if (!src && _lg.querySelector) {
                        const im = _lg.querySelector('image');
                        if (im) src = im.getAttribute('href') || im.getAttributeNS('http://www.w3.org/1999/xlink', 'href') || '';
                    }
                }
                let logoHtml = '';
                if (_lg && _lg.cloneNode) {
                    const clone = _lg.cloneNode(true);
                    const idMap = {};
                    clone.removeAttribute('id');
                    clone.removeAttribute('tabindex');
                    clone.setAttribute('aria-hidden', 'true');
                    clone.setAttribute('class', 'od-bs-logo-svg');
                    clone.querySelectorAll('[id]').forEach(function (n) { const old = n.id; idMap[old] = old + '-boot'; n.id = idMap[old]; });
                    clone.querySelectorAll('[clip-path],[fill],[stroke],[mask],[filter]').forEach(function (n) {
                        ['clip-path', 'fill', 'stroke', 'mask', 'filter'].forEach(function (attr) {
                            const v = n.getAttribute(attr);
                            if (v && v.indexOf('#') >= 0) n.setAttribute(attr, v.replace(/#([\w-]+)/g, function (m, id) { return idMap[id] ? '#' + idMap[id] : m; }));
                        });
                    });
                    logoHtml = '<span class="od-bs-logo">' + clone.outerHTML + '</span>';
                } else if (src) {
                    logoHtml = '<img src="' + src + '" alt="Hugin">';
                }
                if (src) { try { box.style.setProperty('--od-boot-logo', 'url("' + src + '")'); } catch (e) {} }
                brand.innerHTML = logoHtml +
                    '<div class="od-bs-meta">HUGIN // OSINT CORE</div>' +
                    '<div class="od-bs-ver"><span class="obc-dim">' + esc((typeof updT === 'function' ? updT('ver-updating') : 'MODULE INTEGRITY')) + '</span> <span class="od-bs-dot">·</span> <strong>v' + esc(String(OPENDORK_VERSION || '')) + '</strong></div>' +
                    '<div class="od-bs-badge-wrap"><div class="od-bs-badge"><i></i><span class="od-bs-badge-txt">SCANNING</span></div></div>';
                box.appendChild(brand);

                let ticks = '';
                for (let t = 0; t < 36; t++) {
                    const a = (t * 10) * Math.PI / 180;
                    const r1 = 94, r2 = (t % 3 === 0) ? 86 : 90;
                    ticks += '<line x1="' + (110 + Math.cos(a) * r1).toFixed(1) + '" y1="' + (110 + Math.sin(a) * r1).toFixed(1) + '" x2="' + (110 + Math.cos(a) * r2).toFixed(1) + '" y2="' + (110 + Math.sin(a) * r2).toFixed(1) + '" opacity="' + (t % 3 === 0 ? '.55' : '.22') + '"/>';
                }
                const stage = document.createElement('div');
                stage.className = 'od-bs-stage';
                stage.innerHTML =
                    '<div class="od-bs-core" aria-hidden="true">' +
                    '<svg class="od-core-svg" viewBox="0 0 220 220" fill="none">' +
                    '<defs><linearGradient id="odbsRingGrad" gradientUnits="userSpaceOnUse" x1="110" y1="22" x2="110" y2="198">' +
                    '<stop id="odbsRingStop0" offset="0" stop-color="#ff3b5c"/>' +
                    '<stop id="odbsRingStop1" offset="1" stop-color="#ff3b5c"/>' +
                    '</linearGradient></defs>' +
                    '<circle class="od-core-dash" cx="110" cy="110" r="104"/>' +
                    '<circle class="od-core-dash rev" cx="110" cy="110" r="99"/>' +
                    '<circle class="od-core-ring-bg" cx="110" cy="110" r="88"/>' +
                    '<circle class="od-bs-ring-fg" cx="110" cy="110" r="88" stroke="url(#odbsRingGrad)" stroke-dasharray="552.92" stroke-dashoffset="552.92" transform="rotate(-90 110 110)"/>' +
                    '<g class="od-core-cross"><line x1="18" y1="110" x2="202" y2="110"/><line x1="110" y1="18" x2="110" y2="202"/></g>' +
                    '<g class="od-core-ticks">' + ticks + '</g>' +
                    '<g class="od-core-sweep"><line x1="110" y1="22" x2="110" y2="84" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity=".55"/></g>' +
                    '</svg>' +
                    '<div class="od-core-grid"></div>' +
                    '<div class="od-core-orbit o1"><i></i><i></i><i></i></div>' +
                    '<div class="od-core-orbit o2"><i></i><i></i></div>' +
                    '<div class="od-core-scan"></div>' +
                    '<div class="od-bs-ring"><span class="od-bs-ring-pct">0<small>%</small></span><span class="od-core-label">OSINT CORE</span><span class="od-core-sub">MODULE INTEGRITY</span></div>' +
                    '</div>' +
                    '<div class="od-bs-body"></div>';
                box.appendChild(stage);

                const footer = document.createElement('div');
                footer.className = 'od-bs-footer';
                footer.innerHTML =
                    '<div class="obc-bar"><div class="obc-fill" style="width:0%"></div></div>' +
                    '<div class="obc-foot"><span class="obc-foot-label">' + esc((typeof updT === 'function' ? updT('prog-step') : 'CHECKING')) + '</span>' +
                    '<span class="obc-hud-right"><span class="obc-clock"></span><span class="obc-pct">0%</span><span class="obc-cursor">●</span></span></div>';
                box.appendChild(footer);
            }
            let body = box.querySelector('.od-bs-body');
            if (!body) {
                body = document.createElement('div');
                body.className = 'od-bs-body';
                const stageEl = box.querySelector('.od-bs-stage');
                (stageEl || box).appendChild(body);
            }
            return body;
        }
