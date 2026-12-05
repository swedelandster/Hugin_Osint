        function odAnonDict() {
            const el = document.getElementById('languageSelect');
            const lang = el ? el.value : 'da';
            return (typeof translations !== 'undefined' && (translations[lang] || translations.en)) || {};
        }
        function odToggleAnon() {
            const panel = document.getElementById('anon-panel');
            if (panel && panel.tagName === 'DETAILS') {
                panel.open = !panel.open;
                return;
            }
            const body = document.getElementById('anon-body');
            const btn = document.getElementById('anon-toggle-btn');
            const caret = document.getElementById('anon-caret');
            if (!body) return;
            const open = body.hasAttribute('hidden');
            if (open) { body.removeAttribute('hidden'); if (caret) caret.classList.add('open'); }
            else { body.setAttribute('hidden', ''); if (caret) caret.classList.remove('open'); }
            if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
            const miniBtn = document.querySelector('#anon-mini [aria-controls="anon-body"]');
            if (miniBtn) miniBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (open) { odAnonTrackRender(); if (!odAnonLast) odAnonCheck(); }
        }
        document.addEventListener('DOMContentLoaded', function(){
            var ap = document.getElementById('anon-panel');
            if (ap && ap.tagName === 'DETAILS') {
                ap.addEventListener('toggle', function(){
                    var miniBtn = document.querySelector('#anon-mini [aria-controls="anon-body"]');
                    if (miniBtn) miniBtn.setAttribute('aria-expanded', ap.open ? 'true' : 'false');
                    if (ap.open) { odAnonTrackRender(); if (!odAnonLast) odAnonCheck(); }
                });
            }
        });
        async function odAnonCheck() {
            const st = document.getElementById('anon-status');
            const d = odAnonDict();
            if (st) st.textContent = d['anon-checking'] || 'Tjekker din forbindelse…';
            try {
                const raw = await geoFetchJson('https://ipwho.is/');
                const c = (raw && raw.connection) || {};
                const rec = {
                    ip: (raw && raw.ip) || '',
                    city: (raw && raw.city) || '',
                    country: ((raw && raw.country) || '') + ((raw && raw.country_code) ? ' (' + raw.country_code + ')' : ''),
                    isp: c.isp || c.org || '',
                    asn: c.asn ? 'AS' + c.asn : '',
                    proxy: null, hosting: null, ts: Date.now()
                };
                /* VPN/proxy-detektion: ip-api.com (gratis, kun http) – fejler stille på https-hosting */
                try {
                    const pr = await geoFetchJson('http://ip-api.com/json/?fields=status,proxy,hosting');
                    if (pr && pr.status === 'success') { rec.proxy = !!pr.proxy; rec.hosting = !!pr.hosting; }
                } catch (e2) { /* detektion utilgængelig – proxy forbliver ukendt */ }
                odAnonLast = rec;
                odAnonRender();
            } catch (e) {
                if (st) st.textContent = d['anon-err'] || 'Kunne ikke hente din status – tjek din internetforbindelse.';
            }
        }
        function odAnonRender() {
            const st = document.getElementById('anon-status');
            const badge = document.getElementById('anon-badge');
            const d = odAnonDict();
            if (!odAnonLast) return;
            const r = odAnonLast;
            let vpnTxt;
            if (r.proxy === null) vpnTxt = d['anon-proxy-unknown'] || 'VPN/proxy: ukendt (detektion utilgængelig)';
            else if (r.proxy) vpnTxt = d['anon-proxy-yes'] || 'VPN/proxy registreret: JA';
            else vpnTxt = d['anon-proxy-no'] || 'VPN/proxy registreret: nej – tjenesterne ser din rigtige IP';
            if (st) {
                st.innerHTML = '';
                const rows = [
                    [d['anon-ip'] || 'Din IP', r.ip],
                    [d['anon-loc'] || 'Lokation', (r.city ? r.city + ', ' : '') + r.country],
                    [d['anon-isp'] || 'Udbyder', r.isp + (r.asn ? ' · ' + r.asn : '')],
                    [d['anon-proxy'] || 'Anonymitet', vpnTxt]
                ];
                rows.forEach(function (row) {
                    const div = document.createElement('div');
                    const b = document.createElement('b'); b.textContent = row[0] + ': ';
                    const s = document.createElement('span'); s.textContent = row[1] || '–';
                    div.appendChild(b); div.appendChild(s); st.appendChild(div);
                });
                const hint = document.createElement('p');
                hint.className = 'anon-hint';
                hint.textContent = (r.proxy ? (d['anon-hint-vpn'] || '') : (d['anon-hint-direct'] || ''));
                st.appendChild(hint);
            }
            if (badge) {
                if (r.proxy === true) { badge.textContent = d['anon-badge-vpn'] || 'VPN '; badge.style.color = '#4ade80'; }
                else if (r.proxy === false) { badge.textContent = d['anon-badge-direct'] || 'Direkte IP'; badge.style.color = '#f87171'; }
                else { badge.textContent = d['anon-badge-unknown'] || '?'; badge.style.color = ''; }
            }
            const mini = document.getElementById('anon-mini-status');
            if (mini) {
                if (r.proxy === true) { mini.textContent = d['anon-badge-vpn'] || 'VPN '; mini.className = 'anon-mini-status vpn'; }
                else if (r.proxy === false) { mini.textContent = d['anon-badge-direct'] || 'Direkte IP'; mini.className = 'anon-mini-status direct'; }
                else { mini.textContent = d['anon-badge-unknown'] || '?'; mini.className = 'anon-mini-status unknown'; }
            }
        }
        async function odAnonEnsure() {
            if (odSandboxOn()) return;
            const fresh = odAnonLast && (Date.now() - odAnonLast.ts < 600000);
            if (!fresh) { try { await odAnonCheck(); } catch (e) { /* besked-visning falder tilbage til no-status-tekst */ } }
        }
        function odAnonSearchNote(engines, labels) {
            odAnonTrackRender(); /* v8.77: sporings-oversigt f\u00f8lger altid s\u00f8gningen */
            const note = document.getElementById('anon-search-note');
            if (!note) return;
            const d = odAnonDict();
            const names = engines.map(function (e) { return (labels && labels[e]) || e; }).join(', ');
            if (odSandboxOn()) {
                note.textContent = (d['anon-note-sbx'] || 'Sandbox: intet er sendt endnu – URL\'erne åbnes først, når du bekræfter dem.');
                return;
            }
            if (odAnonLast && odAnonLast.ip) {
                const r = odAnonLast;
                note.textContent = (d['anon-note'] || 'Logget forbindelse: din søgning er sendt til {eng} fra din IP {ip} ({loc} · {isp}) – hver af tjenesterne kan logge din IP og din forespørgsel.')
                    .replace('{eng}', names).replace('{ip}', r.ip)
                    .replace('{loc}', (r.city ? r.city + ', ' : '') + r.country)
                    .replace('{isp}', r.isp || '–');
            } else {
                note.textContent = (d['anon-note-nostatus'] || 'Din søgning er sendt til {eng} – hver af tjenesterne kan logge din IP og din forespørgsel.')
                    .replace('{eng}', names);
            }
        }

        /* ===== v8.77: Hvem logger og sporer dig? ===== */
        const OD_TRACK_LOW = ['startpage','searxng','mojeek','duckduckgo','ecosia','qwant','metager','marginalia','brave','kagi','swisscows'];
        const OD_TRACK_HIGH = ['google','bing','yahoo','yahoojp','yandex','baidu','mailru','rambler','sogou','naver','seznam','ask','shenma','360'];
        function odTrackLevel(engine) {
            if (OD_TRACK_LOW.indexOf(engine) !== -1) return 'low';
            if (OD_TRACK_HIGH.indexOf(engine) !== -1) return 'high';
            return 'mid'; /* OSINT/cyber/DNS-tjenester: kr\u00e6ver typisk konto/API og logger foresp\u00f8rgsler */
        }
        function odAnonTrackRender() {
            const box = document.getElementById('anon-track');
            if (!box) return;
            const d = odAnonDict();
            const html = [];
            html.push('<p class="anon-track-title">' + esc(d['anon-track-title'] || 'Hvem logger og sporer dig ved søgning?') + '</p>');
            html.push('<p class="anon-track-fixtitle"> ' + esc(d['anon-fix-title'] || 'Hvad kan du gøre for at forhindre det?') + '</p>');
            const isp = (odAnonLast && odAnonLast.isp) ? odAnonLast.isp : (d['anon-track-unknown'] || 'ukendt');
            html.push('<div class="anon-track-row"><span class="od-ic"></span><span><b>' + esc(d['anon-track-isp'] || 'Din internetudbyder') + '</b> (' + esc(isp) + '): ' + esc(d['anon-track-isp-desc'] || '') + '</span></div>');
            html.push('<div class="anon-track-fix">' + esc(d['anon-fix-isp'] || '') + '</div>');
            html.push('<div class="anon-track-row"><span class="od-ic"></span><span><b>' + esc(d['anon-track-browser'] || 'Din browser') + '</b>: ' + esc(d['anon-track-browser-desc'] || '') + '</span></div>');
            html.push('<div class="anon-track-fix">' + esc(d['anon-fix-browser'] || '') + '</div>');
            if (odAnonLast && odAnonLast.proxy) {
                html.push('<div class="anon-track-row"><span class="od-ic"></span><span><b>' + esc(d['anon-track-vpn'] || 'VPN-/proxy-udbyder') + '</b>: ' + esc(d['anon-track-vpn-desc'] || '') + '</span></div>');
                html.push('<div class="anon-track-fix">' + esc(d['anon-fix-vpn'] || '') + '</div>');
            }
            const sel = (typeof selectedSearchEngines !== 'undefined' && selectedSearchEngines.size) ? [...selectedSearchEngines] : [];
            const engTitle = (d['anon-track-engines'] || 'Valgte tjenester ({n})').replace('{n}', String(sel.length));
            html.push('<div class="anon-track-row" style="margin-top:4px;"><span class="od-ic"></span><span><b>' + esc(engTitle) + '</b></span></div>');
            if (!sel.length) {
                html.push('<div class="anon-track-row"><span></span><span>' + esc(d['anon-track-nosel'] || '') + '</span></div>');
            } else {
                html.push('<div class="anon-track-eng">');
                sel.forEach(function (e) {
                    const lvl = odTrackLevel(e);
                    const lbl = (typeof getEngineLabels !== 'undefined' && getEngineLabels()[e]) || e;
                    const chipTxt = d['anon-track-' + lvl] || lvl;
                    html.push('<div class="anon-track-eng-row"><span class="anon-track-chip ' + lvl + '">' + esc(chipTxt) + '</span><span>' + esc(lbl) + '</span></div>');
                });
                html.push('</div>');
                const lv = {};
                sel.forEach(function (e) { lv[odTrackLevel(e)] = true; });
                if (lv.high) html.push('<div class="anon-track-fix lvl high"> ' + esc(d['anon-fix-high'] || '') + '</div>');
                if (lv.mid) html.push('<div class="anon-track-fix lvl mid"> ' + esc(d['anon-fix-mid'] || '') + '</div>');
                if (lv.low) html.push('<div class="anon-track-fix lvl low"> ' + esc(d['anon-fix-low'] || '') + '</div>');
            }
            html.push('<div class="anon-track-fixbox"><p class="anon-track-fixbox-title">' + esc(d['anon-fix-box-title'] || 'Gør det nu') + '</p><p class="anon-track-fixbox-body">' + esc(d['anon-fix-box'] || '') + '</p></div>');
            box.innerHTML = html.join('');
        }

        async function searchSelectedEngines() {
            const output = document.getElementById('dork-output');
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations.en;
            const queries = getActiveDorkQueries(output);

            if (!queries.length) {
                odToast(dict['msg-gen-first'] || 'Generér en søgning først.', 'warn');
                return;
            }
            if (!selectedSearchEngines.size) {
                odToast(dict['engine-pick-first'] || 'Vælg mindst én søgemaskine.', 'warn');
                return;
            }

            const engines = [...selectedSearchEngines];
            /* Historik gemmes kun ved 'commit'-øjeblikke' (kopiér/søg/eksportér) – ikke ved hvert tastetryk */
            queries.forEach(addToHistory);
            odCaseLog('Dork', queries.length + ' → ' + engines.length + ' maskine(r)', queries.slice(0, 3).join(' | '));
            const result = launchDorksForEngines(engines, queries, dict);
            /* v8.74: anonymitets-notits – hvem har fået din IP og forespørgsel */
            await odAnonEnsure();
            odAnonSearchNote(engines, result.labels);
            const status = document.getElementById('engine-selection-status');
            updateDashboardChart(engines.map(e => result.labels[e] || e).join(', '), engines.length);

            const total = result.linkCount;
            if (status) {
            if (odSandboxOn()) {
                status.textContent = (dict['sbx-status'] || 'Sandbox: {n} URL\'er klar').replace('{n}', String(total));
                return;
            }
            const batchText = queries.length > 1 ? ` · ${queries.length} Dorks × ${engines.length} ${dict['dash-engines'] || 'søgemaskiner'}` : '';
            status.textContent = `${total} ${dict['engine-launched'] || 'søgemaskiner åbnet – brug linkene nedenfor, hvis popups blokeres'}${batchText}`;
            }
            /* v8.72: efter søgning lukkes motorvæggen og visningen ryger op til Dork-feltet
               (undtagen Sandbox, hvor URL-linkene skal kunne ses og bekræftes) */
            if (!odSandboxOn()) {
                const wall = document.getElementById('eng-collapse');
                if (wall && !wall.hasAttribute('hidden')) toggleEngineWall();
                setTimeout(function () {
                    const f = document.getElementById('dork-quick');
                    if (f) f.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 150);
            }
        }

        async function searchEngine(engine) {
            const output = document.getElementById('dork-output');
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations.en;
            const queries = getActiveDorkQueries(output);

            if (!queries.length) {
                odToast(dict['msg-gen-first'] || 'Generér en søgning først.', 'warn');
                return;
            }
            queries.forEach(addToHistory);
            odCaseLog('Dork', engine, queries.slice(0, 3).join(' | '));

            const result = launchDorksForEngines([engine], queries, dict);
            /* v8.74: anonymitets-notits – hvem har fået din IP og forespørgsel */
            await odAnonEnsure();
            odAnonSearchNote([engine], result.labels);
            const status = document.getElementById('engine-selection-status');
            if (status) {
                if (odSandboxOn()) {
                    status.textContent = (dict['sbx-status'] || 'Sandbox: {n} URL\'er klar').replace('{n}', String(result.linkCount));
                    return;
                }
                const label = result.labels[engine] || engine;
                status.textContent = `${result.linkCount} ${dict['engine-launched'] || 'søgemaskiner åbnet – brug linkene nedenfor, hvis popups blokeres'} · ${label}`;
            }
        }

        /* ===== UDVIDEDE EXTRACTORS: [regex, oversættelsesnøgle for tom resultat, evt. filter-funktion] ===== */
        function isValidIPv6(s) {
            if (/^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/.test(s)) return false; /* MAC-adresse */
            const parts = s.split(':');
            if (parts.length < 2 || parts.length > 8) return false;
            const dc = s.match(/::/g); if (dc && dc.length > 1) return false;
            if (!parts.every(p => p === '' || /^[0-9A-Fa-f]{1,4}$/.test(p))) return false;
            return /::/.test(s) || parts.some(p => /^[0-9A-Fa-f]{3,4}$/.test(p));
        }
        function isNotDateLike(m) {
            if (/^\d{4}-\d{2}-\d{2}$/.test(m) || /^\d{2}\.\d{2}\.\d{4}$/.test(m)) return false;
            /* v9.289-fix: afvis også årstal-agtige strenge (fx CVE-2024-1234 / 2024-1234) */
            if (/^(?:19|20)\d{2}[-.]\d{1,4}$/.test(m)) return false;
            if (!m.includes('+') && m.replace(/\D/g, '').length > 8) return false;
            return true;
        }
        const EXTRACTOR_TOOLS = {
            extractURLs:      [/\bhttps?:\/\/[^\s"'<>\\]+/gi, "msg-no-match"],
            extractIPv6:      [/\b[A-Fa-f0-9:]*:[A-Fa-f0-9:]*\b/g, "msg-no-match", isValidIPv6],
            extractCIDRs:     [/\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\/(?:[0-9]|[12][0-9]|3[0-2])\b/g, "msg-no-match"],
            extractMACs:      [/\b[0-9A-Fa-f]{2}(?::[0-9A-Fa-f]{2}){5}\b|\b[0-9A-Fa-f]{2}(?:-[0-9A-Fa-f]{2}){5}\b/g, "msg-no-match"],
            extractHashes:    [/\b[A-Fa-f0-9]{32}\b|\b[A-Fa-f0-9]{40}\b|\b[A-Fa-f0-9]{64}\b|\b[A-Fa-f0-9]{128}\b/g, "msg-no-match"],
            extractJWTs:      [/\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\b/g, "msg-no-match"],
            extractAPIKeys:   [/\b(?:AKIA[0-9A-Z]{16}|ASIA[0-9A-Z]{16}|AIza[0-9A-Za-z_\-]{35}|xox[baprs]-[0-9A-Za-z\-]{10,}|ghp_[0-9A-Za-z]{36}|gho_[0-9A-Za-z]{36}|sk_live_[0-9a-zA-Z]{24,}|sk-[0-9a-zA-Z]{20,})\b/g, "msg-no-match"],
            extractUUIDs:     [/\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b/g, "msg-no-match"],
            extractBase64:    [/\b[A-Za-z0-9+\/]{24,}={0,2}\b/g, "msg-no-match"],
            extractPaths:     [/(?<=^|[\s"'=(])(?:[A-Za-z]:\\[\w.\-]+(?:\\[\w.\-]+)*|\/[A-Za-z][\w.\-]*(?:\/[\w.\-]+)*|~\/[\w.\-]+(?:\/[\w.\-]+)*)/g, "msg-no-match"],
            extractPhones:    [/\b(?:\+\d{1,3}[ .-]?)?(?:\d{2}[ .-]?){3}\d{2}\b|\+\d{1,3}[ .-]?(?:\d[ .-]?){7,12}\d\b/g, "msg-no-match", isNotDateLike],
            extractDates:     [/\b\d{4}-\d{2}-\d{2}\b|\b\d{2}\/\d{2}\/\d{4}\b|\b\d{2}\.\d{2}\.\d{4}\b|\b\d{4}\/\d{2}\/\d{2}\b/g, "msg-no-match"],
            extractIBANs:     [/\b[A-Z]{2}\d{2}[A-Z0-9]{10,30}\b/g, "msg-no-match"],
            extractBitcoin:   [/\b(?:bc1[a-z0-9]{20,39}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})\b/g, "msg-no-match"],
            extractOnion:     [/\b[a-z2-7]{16,56}\.onion\b/gi, "msg-no-match"],
            extractETH:       [/\b0x[a-fA-F0-9]{40}\b/g, "msg-no-match"],
            extractCoords:    [/-?\d{1,3}\.\d{1,8},\s*-?\d{1,3}\.\d{1,8}/g, "msg-no-match"],
            extractCVE:       [/\bCVE-\d{4}-\d{4,7}\b/gi, "msg-no-match"]
        };

        /* ===== AI-billedanalyse: lokal C2PA/EXIF/metadata-scanning ===== */
        const AI_IMG_KEYWORDS = ['made with google ai', 'c2pa', 'jumbf', 'dall-e', 'dall·e', 'midjourney',
            'stable diffusion', 'adobe firefly', 'firefly', 'openai', 'gemini', 'imagen', 'craiyon', 'runwayml',
            'flux.1', 'synthid', 'contentcredentials', 'adobe stock id'];

        function analyzeImageBytes(bytes) {
            // ASCII-scan af bytes som latin1-streng
            let str = '';
            const CH = 8192;
            for (let i = 0; i < bytes.length; i += CH) {
                str += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
            }
            const lower = str.toLowerCase();
            const found = AI_IMG_KEYWORDS.filter(k => lower.includes(k));
            const hasExif = str.includes('Exif\u0000') || str.startsWith('Exif\u0000\u004d\u004d');
            const hasJumbf = lower.includes('jumbf');
            const hasC2pa = lower.includes('c2pa');
            const hasXmp = lower.includes('http://ns.adobe.com/xap') || lower.includes('<x:xmpmeta') || lower.includes('ns.adobe.com');
            const isJpeg = bytes[0] === 0xFF && bytes[1] === 0xD8;
            const isPng = bytes[0] === 0x89 && bytes[1] === 0x50;
            const isWebp = str.startsWith('RIFF') && lower.includes('webp');
            return {
                size: bytes.length, type: isJpeg ? 'JPEG' : isPng ? 'PNG' : isWebp ? 'WebP' : 'andet',
                hasExif, hasJumbf, hasC2pa, hasXmp,
                aiKeywords: found.filter(k => ['c2pa','jumbf','synthid','contentcredentials'].indexOf(k) < 0),
                credKeywords: found.filter(k => ['c2pa','jumbf','synthid','contentcredentials'].indexOf(k) >= 0),
                verdict: (hasC2pa || hasJumbf || found.length) ? 'ai' : (!hasExif && !hasXmp) ? 'noexif' : (hasExif || hasXmp) ? 'clean' : 'noexif'
            };
        }

        function checkAIImage(input) {
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations.en;
            const box = document.getElementById('ai-img-result');
            const file = input.files && input.files[0];
            if (!file) { box.innerHTML = ''; return; }
            const reader = new FileReader();
            reader.onload = () => {
                const r = analyzeImageBytes(new Uint8Array(reader.result));
                aiImgRender(dict, r, box);
                aiELARun(dict, box, reader.result);
                aiExtraRun(dict, box, reader.result, null);
            };
            reader.readAsArrayBuffer(file);
        }
        window.checkAIImage = checkAIImage;

        /* v9.82: faelles render af billedresultat (fil + URL) */
        function aiImgRender(dict, r, box) {
            const kb = (r.size / 1024).toFixed(0);
            const verdictKey = r.verdict === 'ai' ? 'ai-img-verdict-ai' : r.verdict === 'noexif' ? 'ai-img-verdict-noexif' : 'ai-img-verdict-clean';
            const color = r.verdict === 'ai' ? '#f87171' : r.verdict === 'noexif' ? '#fbbf24' : '#4ade80';
            const row = (k, v) => '<div>' + (dict[k] || k) + ' <b>' + v + '</b></div>';
            box.innerHTML =
                    '<div style="background:var(--card,#10182b);border:1px solid var(--border,#ffffff1f);border-radius:10px;padding:12px 14px;color:var(--text);text-align:left;line-height:1.55;">' +
                    '<div style="font-weight:700;color:' + color + ';">' + (dict[verdictKey] || verdictKey) + '</div>' +
                    '<div style="margin-top:6px;color:var(--text);">' +
                    row('ai-img-type', r.type) +
                    row('ai-img-size', kb + ' KB') +
                    row('ai-img-exif', r.hasExif ? (dict['lbl-yes'] || 'Ja') : (dict['lbl-no'] || 'Nej')) +
                    row('ai-img-c2pa', (r.hasC2pa || r.hasJumbf) ? (dict['lbl-yes'] || 'Ja') : (dict['lbl-no'] || 'Nej')) +
                    (r.credKeywords.length ? row('ai-img-kw', r.credKeywords.join(', ')) : '') +
                    (r.aiKeywords.length ? row('ai-img-kw', r.aiKeywords.join(', ')) : '') +
                    '</div>' +
                    '<div style="font-size:12px;color:var(--text-muted,#8b96ad);margin-top:8px;font-style:italic;text-align:left;">' + (dict['ai-img-note'] || '') + '</div>' +
                    '</div>';
        }
        window.aiImgRender = aiImgRender;

        /* v9.82: billedanalyse direkte fra URL (via CORS-proxy fra API & Proxy-fanen) */
        async function checkAIImageUrl() {
            const url = (document.getElementById('ai-img-url').value || '').trim();
            const box = document.getElementById('ai-img-result');
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations.en;
            if (!url) { box.innerHTML = '<p style="font-size:13px;color:var(--danger,#f87171);">Inds\u00e6t en billed-URL.</p>'; return; }
            if (!/^https?:\/\//i.test(url)) { box.innerHTML = '<p style="font-size:13px;color:var(--danger,#f87171);">Ugyldig URL \u2013 brug http:// eller https://.</p>'; return; }
            box.innerHTML = '<p style="font-size:13px;">Henter billedet\u2026</p>';
            const proxyEl = document.getElementById('api-proxy-url');
            const proxy = (proxyEl && proxyEl.value) ? proxyEl.value.trim() : '';
            const target = proxy ? proxy + encodeURIComponent(url) : url;
            try {
                const resp = await odFetch(target);
                if (!resp.ok) throw new Error('HTTP ' + resp.status);
                const buf = await resp.arrayBuffer();
                const r = analyzeImageBytes(new Uint8Array(buf));
                aiImgRender(dict, r, box);
                aiELARun(dict, box, buf);
                aiExtraRun(dict, box, buf, url);
            } catch (e) {
                box.innerHTML = '<p style="font-size:13px;color:var(--danger,#f87171);">Kunne ikke hente billedet: ' + esc(e.message || e) + (proxy? '': ' \u2013 pr\u00f8v en CORS-proxy i API & Proxy-fanen.') + '</p>';
            }
        }
        window.checkAIImageUrl = checkAIImageUrl;

        /* v9.200: lokal ELA (Error Level Analysis) - JPEG-gemmeafvigelse viser redigeringszoner, 100% lokalt */
        function aiELARun(dict, box, arrayBuf) {
            try {
                var objURL = (typeof URL !== 'undefined' && URL.createObjectURL) ? URL.createObjectURL(new Blob([arrayBuf], { type: 'image/*' })) : null;
                if (!objURL) return;
                var img = new Image();
                img.onload = function () {
                    try { if (URL.revokeObjectURL) URL.revokeObjectURL(objURL); } catch (e2) {}
                    try {
                        var MAX = 700;
                        var scale = Math.min(1, MAX / Math.max(img.width || 1, img.height || 1));
                        var w = Math.max(1, Math.round((img.width || MAX) * scale));
                        var h = Math.max(1, Math.round((img.height || MAX) * scale));
                        var c1 = document.createElement('canvas'); c1.width = w; c1.height = h;
                        var ctx1 = c1.getContext('2d'); ctx1.drawImage(img, 0, 0, w, h);
                        var orig = ctx1.getImageData(0, 0, w, h).data;
                        var jpegUrl = c1.toDataURL('image/jpeg', 0.90);
                        var img2 = new Image();
                        img2.onload = function () {
                            try {
                                var c2 = document.createElement('canvas'); c2.width = w; c2.height = h;
                                var ctx2 = c2.getContext('2d'); ctx2.drawImage(img2, 0, 0, w, h);
                                var comp = ctx2.getImageData(0, 0, w, h).data;
                                var out = ctx1.createImageData(w, h), o = out.data;
                                var sum = 0, hot = 0, n = w * h;
                                for (var i = 0; i < n; i++) {
                                    var p = i * 4;
                                    var d1 = orig[p] - comp[p], d2 = orig[p+1] - comp[p+1], d3 = orig[p+2] - comp[p+2];
                                    var d = (Math.abs(d1) + Math.abs(d2) + Math.abs(d3)) / 3;
                                    sum += d;
                                    if (d > 12) hot++;
                                    var a = d > 11 ? Math.min(255, Math.round((d - 11) * 16)) : Math.round(d * 3);
                                    o[p] = a; o[p+1] = a; o[p+2] = a; o[p+3] = 255;
                                }
                                ctx1.putImageData(out, 0, 0);
                                var mean = (sum / n).toFixed(2);
                                var hotPct = (100 * hot / n).toFixed(1);
                                window.__odElas = { mean: parseFloat(mean), hot: parseFloat(hotPct) };
                                aiScoreUpdate(dict);
                                var elaUrl = c1.toDataURL('image/png');
                                var wrap = document.createElement('div');
                                wrap.style.cssText = 'margin-top:12px;border-top:1px dashed rgba(255,255,255,.15);padding-top:10px;';
                                wrap.innerHTML =
                                    '<div style="font-weight:700;margin-bottom:4px;">' + (dict['ai-ela-title'] || 'ELA') + '</div>' +
                                    '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-start;">' +
                                    '<img src="' + elaUrl + '" alt="ELA" style="max-width:100%;width:280px;border:1px solid rgba(255,255,255,.15);border-radius:8px;">' +
                                    '<div style="flex:1 1 180px;min-width:170px;font-size:12.5px;">' +
                                    '<div>' + (dict['ai-ela-mean'] || 'Gennemsnitligt fejlniveau') + ': <b>' + mean + '</b></div>' +
                                    '<div>' + (dict['ai-ela-pct'] || 'Pixler over tvaerskel') + ': <b>' + hotPct + ' %</b></div>' +
                                    '<div style="color:var(--text-muted,#8b96ad);margin-top:6px;font-style:italic;">' + (dict['ai-ela-note'] || '') + '</div>' +
                                    '</div></div>';
                                box.appendChild(wrap);
                            } catch (e3) { /* canvas utilglaengelig */ }
                        };
                        img2.onerror = function () {};
                        img2.src = jpegUrl;
                    } catch (e4) { /* canvas utilglaengelig */ }
                };
                img.onerror = function () { try { if (URL.revokeObjectURL) URL.revokeObjectURL(objURL); } catch (e5) {} };
                img.src = objURL;
            } catch (e) { /* Blob/Image utilglaengelig */ }
        }
