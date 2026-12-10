        window.odCustomApiAdd = odCustomApiAdd;
        window.odCustomApiRemove = odCustomApiRemove;
        window.odCustomApiRender = odCustomApiRender;
        window.odCustomApiRestore = odCustomApiRestore;
        window.odCustomApiExport = odCustomApiExport;
        setTimeout(odCustomApiRender, 0);

        /* ===== v9.396: Visualping-integration (Bearer-token, egen CORS-proxy ved lokal fil) ===== */
        var OD_VP_ACC = 'https://account.api.visualping.io';
        var OD_VP_JOB = 'https://job.api.visualping.io';
        function odVpSyncKey(source) {
            var master = document.getElementById('api-key-visualping');
            var mirror = document.getElementById('od-vp-key-mirror');
            if (!master || !mirror) return;
            if (source === 'api') mirror.value = master.value;
            else master.value = mirror.value;
        }
        window.odVpSyncKey = odVpSyncKey;
        setTimeout(function () { odVpSyncKey('api'); }, 0);
        function odVpStatus(msg) {
            var el = document.getElementById('od-vp-status');
            if (el) el.textContent = msg || '';
        }
        function odVpWrap(target) {
            var proxyEl = document.getElementById('api-proxy-url');
            var proxy = proxyEl ? (proxyEl.value || '').trim() : '';
            return proxy ? proxy + encodeURIComponent(target) : target;
        }
        async function odVpRequest(method, target, body) {
            var dict = odSessDict();
            var keyEl = document.getElementById('api-key-visualping');
            var key = keyEl ? (keyEl.value || '').trim() : '';
            if (!key) { odVpStatus(dict['vp-nokey'] || 'Indsæt Visualping API-nøglen i nøglefeltet.'); return null; }
            var headers = { 'Authorization': 'Bearer ' + key };
            var opts = { method: method, headers: headers };
            if (body !== null && body !== undefined) {
                headers['Content-Type'] = 'application/json';
                opts.body = JSON.stringify(body);
            }
            var res;
            try { res = await odFetch(odVpWrap(target), opts); }
            catch (e) { odVpStatus(dict['vp-cors'] || 'CORS/forbindelsesfejl – brug en egen CORS-proxy, der videresender Authorization-headeren.'); return null; }
            if (!res.ok) {
                pushApiError('visualping', res.status);
                odVpStatus(String(dict['vp-http'] || 'Visualping HTTP {s}').replace('{s}', res.status));
                return null;
            }
            try { return await res.json(); }
            catch (e) { odVpStatus(dict['vp-badjson'] || 'Visualping returnerede ikke gyldig JSON.'); return null; }
        }
        function odVpItems(data, action, dict) {
            var out = [];
            if (action === 'describe') {
                out.push((dict['vp-user'] || 'Bruger') + ': ' + (data.emailAddress || data.userId || ''));
                (data.workspaces || []).forEach(function (w) {
                    out.push((dict['vp-workspace'] || 'Workspace') + ': ' + (w.name || w.id || '') + ' (id ' + w.id + ')');
                });
            } else if (action === 'list') {
                var jobs = Array.isArray(data) ? data : (data.jobs || data.items || []);
                jobs.forEach(function (j) {
                    out.push((j.description || j.url || j.id || '') + ' | ' + (j.url || '') + ' | id ' + (j.id || '') + ' | ' + (j.active ? (dict['vp-active'] || 'aktiv') : (dict['vp-paused'] || 'pause')));
                });
            } else if (action === 'history') {
                var changes = (data.changes || []).concat(data.history || []);
                changes.slice(0, 30).forEach(function (h) {
                    var detail = h.englishSummary || h.error_message || (h.diff ? JSON.stringify(h.diff) : '') || h.mode || '';
                    out.push((h.created || '') + ' | ' + detail);
                });
            } else if (action === 'create') {
                out.push(String(dict['vp-created'] || 'Overvågning oprettet: {id}').replace('{id}', (data.id || data.jobId || '')));
            }
            return out;
        }
        async function odVpRun(action) {
            var dict = odSessDict();
            var inputEl = document.getElementById('od-vp-input');
            var wsEl = document.getElementById('api-visualping-workspace');
            var input = inputEl ? (inputEl.value || '').trim() : '';
            var ws = wsEl ? (wsEl.value || '').trim() : '';
            var wsQuery = ws ? 'workspaceId=' + encodeURIComponent(ws) : '';
            var target = '', method = 'GET', body = null;

            if (action === 'describe') {
                target = OD_VP_ACC + '/describe-user';
            } else if (action === 'list') {
                target = OD_VP_JOB + '/v2/jobs?' + (wsQuery ? wsQuery + '&' : '') + 'pageSize=50' + (input ? '&fullTextSearchFilter=' + encodeURIComponent(input) : '');
            } else if (action === 'history') {
                var id = (input.match(/\d+/) || [])[0];
                if (!id) { odVpStatus(dict['vp-need-id'] || 'Angiv et job-ID (tal).'); return; }
                target = OD_VP_JOB + '/v2/jobs/' + encodeURIComponent(id) + (wsQuery ? '?' + wsQuery : '');
            } else if (action === 'create') {
                if (!/^https?:\/\//i.test(input)) { odVpStatus(dict['vp-need-url'] || 'Angiv en gyldig http(s)-URL.'); return; }
                body = { url: input, description: 'Hugin', active: true, interval: '1440', mode: 'ALL' };
                var wsNum = parseInt(ws, 10);
                if (!isNaN(wsNum)) body.workspaceId = wsNum;
                target = OD_VP_JOB + '/v2/jobs';
                method = 'POST';
            } else { return; }

            var data = await odVpRequest(method, target, body);
            if (!data) return;
            var items = odVpItems(data, action, dict);
            rawApiItems = []; apiNoticeMsg = '';
            items.forEach(function (txt) {
                rawApiItems.push({
                    html: '<div class="api-item"><strong>[Visualping]</strong><p>' + esc(txt) + '</p></div>',
                    searchableText: 'Visualping ' + txt
                });
            });
            renderFilteredResults();
            updateDashboardChart('Visualping', items.length, 'api');
            odCaseLog('Visualping', action, items.slice(0, 3).join(' | '));
            odVpStatus(items.length
                ? String(dict['vp-ok'] || 'Visualping: {n} resultater').replace('{n}', items.length)
                : (dict['vp-noresults'] || 'Ingen resultater fra Visualping.'));
        }
        window.odVpRun = odVpRun;
        /* v9.62-migrering: engangs-laesning af gamle localStorage-noegler, derefter fjernes localStorage helt */
        (function () {
            var o = null;
            try { o = JSON.parse(odLsGet('od-api-keys') || 'null'); odLsDel('od-api-keys'); } catch (e) { }
            if (o) OD_API_KEY_IDS.forEach(function (id) { var el = document.getElementById(id); if (el && typeof o[id] === 'string') el.value = o[id]; });
        })();

        async function odDeepSeekRun(queries, container, dict) {
            var apiKey = ((document.getElementById('api-key-deepseek') || {}).value || '').trim();
            if (!apiKey) { showApiNotice(dict["ds-nokey"] || "Mangler DeepSeek API-noegle"); return; }
            container.style.display = 'block';
            container.innerHTML = '<p style="color: var(--accent);">' + (dict["ds-thinking"] || "DeepSeek taenker...") + '</p>';
            var sys = 'You are a senior OSINT analyst. The user gives Google dorks from a dork generator. Reply ONLY with a JSON object {"forslag":[...]} with 8-12 items, each {"t": short title, "q": a ready-to-run Google query, "w": one sentence explaining why this finds what standard searches miss}. Suggest non-obvious pivots: niche operators, alternative wording and synonyms, cached or archived sources, unusual file types, numeric ranges, related platforms and identifiers. Keep site: scoping from the input. Reply in the language of the input queries.';
            var out = '';
            try {
                var res = await odFetch('https://api.deepseek.com/chat/completions', {
                    method: 'POST',
                    headers: { "Authorization": "Bearer " + apiKey, "Content-Type": "application/json" },
                    body: JSON.stringify({ model: 'deepseek-chat', messages: [ { role: 'system', content: sys }, { role: 'user', content: queries.join('\n') } ], temperature: 1.3, response_format: { type: 'json_object' } })
                });
                if (!res.ok) { pushApiError('deepseek', res.status); renderFilteredResults(); return; }
                var data = await res.json();
                out = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
            } catch (e) {
                showApiNotice(dict["ds-net"] || "Netvaerksfejl mod api.deepseek.com");
                return;
            }
            var arr = [];
            try {
                var j = JSON.parse(out.replace(/```json|```/g, '').trim());
                if (Array.isArray(j)) arr = j;
                else if (j && Array.isArray(j.forslag)) arr = j.forslag;
                else { for (var k in j) { if (j[k] && Array.isArray(j[k])) { arr = j[k]; break; } } }
            } catch (e) { }
            if (!arr.length) { showApiNotice(dict["ds-parse"] || "Uventet format"); return; }
            arr.forEach(function (it) {
                if (!it) return;
                var t = esc(String(it.t || '')), q = String(it.q || ''), w = esc(String(it.w || ''));
                if (!q) return;
                var url = buildEngineUrl('google', q) || ('https://www.google.com/search?q=' + encodeURIComponent(q));
                var sq = q.replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; });
                rawApiItems.push({
                    html: '<div class="api-item"><a href="' + url + '" target="_blank" rel="noopener noreferrer">DeepSeek – ' + t + '</a><p><code>' + sq + '</code></p><p>' + w + '</p></div>',
                    searchableText: t + ' ' + q + ' ' + w
                });
            });
            renderFilteredResults();
            updateDashboardChart('DeepSeek AI', arr.length, 'api');
        }
        window.odDeepSeekRun = odDeepSeekRun;

        async function runAdvancedApiSearch() {
            const output = document.getElementById('dork-output');
            const text = output.textContent;
            const provider = document.getElementById('api-provider-select').value;
            const container = document.getElementById('api-results-container');
            const proxyUrl = document.getElementById('api-proxy-url').value.trim();
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];

            if (!text || !output.hasAttribute('data-active')) {
                odToast(dict["msg-gen-first"] || 'Generer venligst forespørgsler først.', 'warn');
                return;
            }

            container.style.display = 'block';
            container.innerHTML = `<p style="color: var(--accent);">${esc(dict["msg-fetching"] || 'Henter data via')} ${esc(provider)}...</p>`;

            const queries = text.split('\n').map(q => q.trim()).filter(q => q.length > 0);
            odCaseLog('API', provider + ' × ' + queries.length, queries.slice(0, 3).join(' | '));
            const wrapUrl = (target) => proxyUrl ? `${proxyUrl}${encodeURIComponent(target)}` : target;
            if (!window.OD_NET_APPEND) { rawApiItems = []; apiNoticeMsg = ''; }

            const directProvider = provider.endsWith('-direct') ? provider.replace('-direct', '') : null;
            if (directProvider && ['fofa', 'zoomeye', 'leakix'].includes(directProvider)) {
                const label = getEngineLabels()[directProvider] || directProvider;
                queries.forEach((query, index) => {
                    const url = buildEngineUrl(directProvider, query);
                    const safeUrl = odSafeHref(url);
                    if (safeUrl === '#') return;
                    rawApiItems.push({
                        html: `<div class="api-item"><a href="${safeUrl}" target="_blank" rel="noopener noreferrer">Åbn ${esc(label)} – søgning ${index + 1}</a><p>${esc(query)}</p></div>`,
                        searchableText: `${label} ${query}`
                    });
                });
                renderFilteredResults();
                updateDashboardChart(`${label} (direkte)`, rawApiItems.length, 'api');
                return;
            }

            if (provider === 'deepseek') {
                await odDeepSeekRun(queries, container, dict);
                return;
            }

            if (provider.indexOf('custom:') === 0) {
                var customId = provider.slice(7);
                var customApi = null;
                OD_CUSTOM_APIS.forEach(function (a) { if (a.id === customId) customApi = a; });
                if (!customApi) { odToast(dict['custom-api-missing'] || 'API\'et findes ikke længere.', 'warn'); return; }
                await odCustomApiRun(customApi, queries, container, dict, wrapUrl);
                return;
            }

            try {
                for (const query of queries) {
                    if (queries.length > 1) await new Promise(r => setTimeout(r, 400));
                    const domainMatch = query.match(/site:([^\s]+)/);
                    const domain = domainMatch ? domainMatch[1] : query.replace(/[^a-zA-Z0-9.-]/g, '');
                    if (!domain) continue;

                    if (provider === 'crtsh') {
                        const res = await odFetch(wrapUrl(`https://crt.sh/?q=${encodeURIComponent(domain)}&output=json`));
                        if (!res.ok) { pushApiError(provider, res.status); continue; } { // res.ok: resultat OK -
                            const data = await res.json();
                            if (data && data.length > 0) {
                                [...new Set(data.map(i => i.name_value))].forEach(sub => {
                                    rawApiItems.push({ html: `<div class="api-item"><p>[CRT.sh] ${esc(sub)}</p></div>`, searchableText: sub });
                                });
                            }
                        }
                    } else if (provider === 'wayback') {
                        const res = await odFetch(wrapUrl(`https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(domain)}/*&output=json&limit=10`));
                        if (!res.ok) { pushApiError(provider, res.status); continue; } { // res.ok: resultat OK -
                            const data = await res.json();
                            if (data && data.length > 1) {
                                data.slice(1).forEach(row => {
                                    const origUrl = row[2];
                                    const safeUrl = odSafeHref(origUrl);
                                    rawApiItems.push({ html: `<div class="api-item"><a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${esc(origUrl)}</a><p>Time: ${esc(row[1])}</p></div>`, searchableText: `${row[2]} ${row[1]}` });
                                });
                            }
                        }
                    } else if (provider === 'shodan') {
                        const apiKey = document.getElementById('api-key-shodan').value.trim();
                        if (!apiKey) { showApiNotice(dict["msg-no-shodan"] || "Mangler Shodan API-nøgle"); break; }
                        const res = await odFetch(wrapUrl(`https://api.shodan.io/shodan/host/search?key=${encodeURIComponent(apiKey)}&query=hostname:${encodeURIComponent(domain)}`));
                        if (!res.ok) { pushApiError(provider, res.status); continue; } { // res.ok: resultat OK -
                            const data = await res.json();
                            if (data && data.matches) {
                                data.matches.forEach(m => {
                                    rawApiItems.push({ html: `<div class="api-item"><strong>IP: ${esc(m.ip_str)}</strong><p>Ports: ${esc(m.port)} | Org: ${esc(m.org || 'N/A')}</p></div>`, searchableText: m.ip_str });
                                });
                            }
                        }
                    } else if (provider === 'censys') {
                        const apiKey = document.getElementById('api-key-censys').value.trim();
                        if (!apiKey) { showApiNotice(dict["msg-no-censys"] || "Mangler Censys API-nøgle"); break; }
                        /* Censys Legacy Search (v2) blev nedlagt 30. sep. 2026 – brug Platform API: POST /v3/global/search/query med Bearer PAT */
                        const res = await odFetch(wrapUrl(`https://api.platform.censys.io/v3/global/search/query`), {
                            method: 'POST',
                            headers: { "Authorization": "Bearer " + apiKey, "Content-Type": "application/json" },
                            body: JSON.stringify({ query: `host.names: ${domain}`, page_size: 25 })
                        });
                        if (!res.ok) { pushApiError(provider, res.status); continue; } { // res.ok: resultat OK -
                            const data = await res.json();
                            const hits = (data && data.result && data.result.hits) || [];
                            hits.forEach(h => {
                                const ip = (h.host && h.host.ip) || h.ip || '—';
                                const svc = (h.host && h.host.services && h.host.services.length) || (h.matched_services && h.matched_services.length) || 0;
                                rawApiItems.push({ html: `<div class="api-item"><strong>Censys: ${esc(ip)}</strong><p>Services: ${esc(svc)}</p></div>`, searchableText: ip });
                            });
                        }
                    } else if (provider === 'securitytrails') {
                        const apiKey = document.getElementById('api-key-securitytrails').value.trim();
                        if (!apiKey) { showApiNotice(dict["msg-no-sectrails"] || "Mangler SecurityTrails API-nøgle"); break; }
                        const res = await odFetch(wrapUrl(`https://api.securitytrails.com/v1/domain/${encodeURIComponent(domain)}/subdomains`), {
                            headers: { "APIKEY": apiKey }
                        });
                        if (!res.ok) { pushApiError(provider, res.status); continue; } { // res.ok: resultat OK -
                            const data = await res.json();
                            if (data && data.subdomains) {
                                data.subdomains.forEach(sub => {
                                    const fullSub = `${sub}.${domain}`;
                                    rawApiItems.push({ html: `<div class="api-item"><p>${esc(fullSub)}</p></div>`, searchableText: fullSub });
                                });
                            }
                        }
                    } else if (provider === 'github') {
                        const apiKey = document.getElementById('api-key-github').value.trim();
                        if (!apiKey) { showApiNotice(dict["msg-no-github"] || "GitHub Code Search kræver en Personal Access Token – utokeniserede kald afvises med HTTP 401."); break; }
                        const headers = apiKey ? { "Authorization": `token ${apiKey}`, "User-Agent": "DorkEngine" } : { "User-Agent": "DorkEngine" };
                        const res = await odFetch(wrapUrl(`https://api.github.com/search/code?q=${encodeURIComponent(domain)}`), { headers });
                        if (!res.ok) { pushApiError(provider, res.status); continue; } { // res.ok: resultat OK -
                            const data = await res.json();
                            if (data && data.items) {
                                data.items.forEach(item => {
                                    rawApiItems.push({ html: `<div class="api-item"><a href="${odSafeHref(item.html_url)}" target="_blank" rel="noopener noreferrer">${esc(item.name)}</a><p>${esc(item.path)}</p></div>`, searchableText: item.path });
                                });
                            }
                        }
                    } else if (provider === 'virustotal') {
                        const apiKey = document.getElementById('api-key-virustotal').value.trim();
                        if (!apiKey) { showApiNotice(dict["msg-no-vt"] || "Mangler VirusTotal API-nøgle"); break; }
                        const res = await odFetch(wrapUrl(`https://www.virustotal.com/api/v3/domains/${encodeURIComponent(domain)}`), { headers: { "x-apikey": apiKey } });
                        if (!res.ok) { pushApiError(provider, res.status); continue; } { // res.ok: resultat OK -
                            const data = await res.json();
                            if (data && data.data) {
                                const stats = data.data.attributes.last_analysis_stats || {};
                                rawApiItems.push({ html: `<div class="api-item"><strong>${esc(domain)}</strong><p>Malicious: ${esc(stats.malicious || 0)} | Harmless: ${esc(stats.harmless || 0)}</p></div>`, searchableText: domain });
                            }
                        }
                    } else if (provider === 'googlecse') {
                        const gk = document.getElementById('api-key-googlecse').value.trim();
                        const gx = document.getElementById('api-key-googlecse-cx').value.trim();
                        if (!gk || !gx) { showApiNotice(dict["msg-no-gcse"] || "Mangler Google API-nøgle eller CX-id"); break; }
                        const res = await odFetch(wrapUrl(`https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(gk)}&cx=${encodeURIComponent(gx)}&q=${encodeURIComponent(query)}`));
                        if (!res.ok) { pushApiError(provider, res.status); continue; } {
                            const data = await res.json();
                            (data.items || []).forEach(it => {
                                rawApiItems.push({ html: `<div class="api-item"><a href="${odSafeHref(it.link)}" target="_blank" rel="noopener noreferrer">${esc(it.title)}</a><p>${esc((it.snippet || '').slice(0, 160))}</p></div>`, searchableText: `${it.title} ${it.snippet || ''}` });
                            });
                        }
                    } else if (provider === 'brave') {
                        const bk = document.getElementById('api-key-brave').value.trim();
                        if (!bk) { showApiNotice(dict["msg-no-brave"] || "Mangler Brave Search API-nøgle"); break; }
                        const res = await odFetch(wrapUrl(`https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}`), { headers: { "Accept": "application/json", "X-Subscription-Token": bk } });
                        if (!res.ok) { pushApiError(provider, res.status); continue; } {
                            const data = await res.json();
                            ((data.web && data.web.results) || []).forEach(w => {
                                rawApiItems.push({ html: `<div class="api-item"><a href="${odSafeHref(w.url)}" target="_blank" rel="noopener noreferrer">${esc(w.title)}</a><p>${esc((w.description || '').slice(0, 160))}</p></div>`, searchableText: `${w.title} ${w.description || ''}` });
                            });
                        }
                    } else if (provider === 'tavily') {
                        const tk = document.getElementById('api-key-tavily').value.trim();
                        if (!tk) { showApiNotice(dict["msg-no-tavily"] || "Mangler Tavily API-nøgle"); break; }
                        const res = await odFetch(wrapUrl('https://api.tavily.com/search'), { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk }, body: JSON.stringify({ query: query, max_results: 10, include_answer: true }) });
                        if (!res.ok) { pushApiError(provider, res.status); continue; } {
                            const data = await res.json();
                            if (data.answer) rawApiItems.push({ html: `<div class="api-item"><p><strong>[Tavily]</strong> ${esc(String(data.answer).slice(0, 600))}</p></div>`, searchableText: String(data.answer).slice(0, 600) });
                            (data.results || []).forEach(it => {
                                rawApiItems.push({ html: `<div class="api-item"><a href="${odSafeHref(it.url)}" target="_blank" rel="noopener noreferrer">${esc(it.title)}</a><p>${esc((it.content || '').slice(0, 220))}</p></div>`, searchableText: `${it.title} ${it.content || ''}` });
                            });
                        }
                    } else if (provider === 'exa') {
                        const xk = document.getElementById('api-key-exa').value.trim();
                        if (!xk) { showApiNotice(dict["msg-no-exa"] || "Mangler Exa API-nøgle"); break; }
                        const res = await odFetch(wrapUrl('https://api.exa.ai/search'), { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': xk }, body: JSON.stringify({ query: query, numResults: 10, contents: { text: { maxCharacters: 1200 } } }) });
                        if (!res.ok) { pushApiError(provider, res.status); continue; } {
                            const data = await res.json();
                            (data.results || []).forEach(it => {
                                rawApiItems.push({ html: `<div class="api-item"><a href="${odSafeHref(it.url)}" target="_blank" rel="noopener noreferrer">${esc(it.title)}</a><p>${esc(String(it.text || it.summary || '').slice(0, 220))}</p></div>`, searchableText: `${it.title} ${it.text || it.summary || ''}` });
                            });
                        }
                    } else if (provider === 'serper') {
                        const sk = document.getElementById('api-key-serper').value.trim();
                        if (!sk) { showApiNotice("Missing Serper API key"); break; }
                        const res = await odFetch(wrapUrl('https://google.serper.dev/search'), { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-API-KEY': sk }, body: JSON.stringify({ q: query, num: 10 }) });
                        if (!res.ok) { pushApiError(provider, res.status); continue; } {
                            const data = await res.json();
                            if (data.answerBox && data.answerBox.answer) rawApiItems.push({ html: `<div class="api-item"><p><strong>[Serper]</strong> ${esc(String(data.answerBox.answer).slice(0, 600))}</p></div>`, searchableText: String(data.answerBox.answer).slice(0, 600) });
                            (data.organic || []).forEach(it => { rawApiItems.push({ html: `<div class="api-item"><a href="${odSafeHref(it.link)}" target="_blank" rel="noopener noreferrer">${esc(it.title)}</a><p>${esc((it.snippet || '').slice(0, 220))}</p></div>`, searchableText: `${it.title} ${it.snippet || ''}` }); });
                        }
                    } else if (provider === 'youcom-api') {
                        const yk = document.getElementById('api-key-youcom').value.trim();
                        if (!yk) { showApiNotice("Missing You.com API key"); break; }
                        const res = await odFetch(wrapUrl('https://api.you.com/v1/search?q=' + encodeURIComponent(query)), { headers: { 'Accept': 'application/json', 'X-API-Key': yk } });
                        if (!res.ok) { pushApiError(provider, res.status); continue; } {
                            const data = await res.json();
                            const items = (data.results && (data.results.web || data.results)) || data.web || [];
                            items.forEach(it => { rawApiItems.push({ html: `<div class="api-item"><a href="${odSafeHref(it.url || it.link)}" target="_blank" rel="noopener noreferrer">${esc(it.title)}</a><p>${esc(String(it.snippet || it.description || '').slice(0, 220))}</p></div>`, searchableText: `${it.title} ${it.snippet || it.description || ''}` }); });
                        }
                    } else if (provider === 'kagi-api') {
                        const kk = document.getElementById('api-key-kagi').value.trim();
                        if (!kk) { showApiNotice("Missing Kagi API key"); break; }
                        const res = await odFetch(wrapUrl('https://kagi.com/api/v0/search?q=' + encodeURIComponent(query)), { headers: { 'Accept': 'application/json', 'Authorization': 'Bot ' + kk } });
                        if (!res.ok) { pushApiError(provider, res.status); continue; } {
                            const data = await res.json();
                            (data.data || []).filter(it => it.t === 0).forEach(it => { rawApiItems.push({ html: `<div class="api-item"><a href="${odSafeHref(it.url)}" target="_blank" rel="noopener noreferrer">${esc(it.title)}</a><p>${esc(String(it.snippet || '').slice(0, 220))}</p></div>`, searchableText: `${it.title} ${it.snippet || ''}` }); });
                        }
                    } else if (provider === 'hunter') {
                        const hk = document.getElementById('api-key-hunter').value.trim();
                        if (!hk) { showApiNotice(dict["msg-no-hunter"] || "Mangler Hunter.io API-nøgle"); break; }
                        const res = await odFetch(wrapUrl(`https://api.hunter.io/v2/domain-search?domain=${encodeURIComponent(domain)}&api_key=${encodeURIComponent(hk)}`));
                        if (!res.ok) { pushApiError(provider, res.status); continue; } {
                            const data = await res.json();
                            const emails = (data.data && data.data.emails) || [];
                            if (emails.length === 0) rawApiItems.push({ html: `<div class="api-item"><p>[Hunter.io] Ingen e-mails fundet for ${esc(domain)}</p></div>`, searchableText: domain });
                            emails.forEach(em => {
                                rawApiItems.push({ html: `<div class="api-item"><strong>${esc(em.value)}</strong><p>${esc(em.type || '')} ${esc(em.position || '')}</p></div>`, searchableText: em.value });
                            });
                        }
                    } else if (provider === 'hibp') {
                        const hk = document.getElementById('api-key-hibp').value.trim();
                        if (!hk) { showApiNotice(dict["msg-no-hibp"] || "Mangler Have I Been Pwned-nøgle"); break; }
                        const res = await odFetch(wrapUrl(`https://haveibeenpwned.com/api/v3/breaches`), { headers: { "hibp-api-key": hk } });
                        if (!res.ok) { pushApiError(provider, res.status); continue; } {
                            const data = await res.json();
                            const norm = domain.toLowerCase().replace(/^www\./, '');
                            const hits = (data || []).filter(b => b.Domain && b.Domain.toLowerCase().replace(/^www\./, '') === norm);
                            if (hits.length === 0) rawApiItems.push({ html: `<div class="api-item"><p>[HIBP] ${esc(domain)}: ingen kendte brud</p></div>`, searchableText: domain });
                            hits.forEach(b => {
                                rawApiItems.push({ html: `<div class="api-item"><a href="https://haveibeenpwned.com/breach/${encodeURIComponent(b.Name || '')}" target="_blank" rel="noopener noreferrer">${esc(b.Title)}</a><p>${esc(b.BreachDate || '')} · ${esc((b.DataClasses || []).join(', '))}</p></div>`, searchableText: `${b.Title} ${b.BreachDate}` });
                            });
                        }
                    } else if (provider === 'dehashed') {
                        const dk = document.getElementById('api-key-dehashed').value.trim();
                        if (!dk) { showApiNotice(dict["msg-no-dehashed"] || "Mangler DeHashed-login (e-mail|nøgle)"); break; }
                        const res = await odFetch(wrapUrl(`https://api.dehashed.com/search?query=${encodeURIComponent(query)}`), { headers: { "Accept": "application/json", "Authorization": "Basic " + btoa(dk) } });
                        if (!res.ok) { pushApiError(provider, res.status); continue; } {
                            const data = await res.json();
                            const entries = data.entries || [];
                            if (entries.length === 0) rawApiItems.push({ html: `<div class="api-item"><p>[DeHashed] Ingen hits</p></div>`, searchableText: query });
                            entries.slice(0, 25).forEach(e => {
                                rawApiItems.push({ html: `<div class="api-item"><strong>${esc(e.email || e.username || '—')}</strong><p>${esc(e.database_name || '')}</p></div>`, searchableText: `${e.email || ''} ${e.username || ''}` });
                            });
                        }
                    } else if (provider === 'urlscan') {
                        const res = await odFetch(wrapUrl(`https://urlscan.io/api/v1/search/?q=domain:${encodeURIComponent(domain)}&size=20`));
                        if (!res.ok) { pushApiError(provider, res.status); continue; } {
                            const data = await res.json();
                            (data.results || []).forEach(r => {
                                rawApiItems.push({ html: `<div class="api-item"><a href="https://urlscan.io/result/${encodeURIComponent(r._id || '')}/" target="_blank" rel="noopener noreferrer">${esc((r.page && r.page.url) || r._id)}</a><p>${esc((r.page && r.page.domain) || '')}</p></div>`, searchableText: (r.page && r.page.url) || '' });
                            });
                        }
                    } else if (provider === 'greynoise') {
                        const ipMatch = query.match(/\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\b/);
                        if (!ipMatch) { showApiNotice(dict["msg-no-greynoise"] || "GreyNoise kræver en ren IP-adresse som forespørgsel"); break; }
                        const gk = document.getElementById('api-key-greynoise').value.trim();
                        const gnOpts = gk ? { headers: { "GN-Key": gk } } : {};
                        const res = await odFetch(wrapUrl(`https://api.greynoise.io/v3/community/${ipMatch[1]}`), gnOpts);
                        if (res.status !== 200 && res.status !== 404) { pushApiError(provider, res.status); continue; } { /* 404 = uset IP, svarer stadig med JSON */
                            const data = await res.json();
                            if (data.noise === false) {
                                rawApiItems.push({ html: `<div class="api-item"><p>[GreyNoise] ${esc(ipMatch[1])}: ikke set i datasættet</p></div>`, searchableText: ipMatch[1] });
                            } else {
                                rawApiItems.push({ html: `<div class="api-item"><strong>${esc(data.ip || ipMatch[1])}</strong><p>${esc(data.classification || '')} · RIOT: ${esc(data.riot? 'ja': 'nej')}</p></div>`, searchableText: `${data.ip || ''} ${data.classification || ''}` });
                            }
                        }
                    } else if (provider === 'ipinfo') {
                        const tk = document.getElementById('api-key-ipinfo').value.trim();
                        const res = await odFetch(wrapUrl(`https://ipinfo.io/${encodeURIComponent(query)}/json${tk ? '?token=' + encodeURIComponent(tk) : ''}`));
                        if (!res.ok) { pushApiError(provider, res.status); continue; } {
                            const data = await res.json();
                            if (data.error) {
                                rawApiItems.push({ html: `<div class="api-item"><p>[ipinfo] ${esc(data.error.message || 'Fejl')}</p></div>`, searchableText: query });
                                continue;
                            }
                            rawApiItems.push({ html: `<div class="api-item"><strong>${esc(data.ip || query)}</strong><p>${esc([data.hostname, data.city, data.country, data.org].filter(Boolean).join(' | '))}</p></div>`, searchableText: `${data.ip || ''} ${data.org || ''}` });
                        }
                    } else if (provider === 'ripestat') {
                        /* v9.69: RIPEstat-whois kraever IP/ASN - domaener gaar via RDAP (rdap.org, gratis) */
                        const ipMatch2 = query.match(/\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\b/);
                        if (ipMatch2) {
                            /* v9.87: RIPEstat er ustabil - eet retry foer fejlen taelles */
                            const ripeUrl = wrapUrl(`https://stat.ripe.net/data/whois/data.json?resource=${encodeURIComponent(ipMatch2[1])}`);
                            let res = await odFetch(ripeUrl);
                            if (!res.ok) { try { await new Promise(r2 => setTimeout(r2, 700)); } catch (e2) {} res = await odFetch(ripeUrl); }
                            if (!res.ok) {
                                /* v9.87: RDAP-fallback for IP - rdap.org viderestiller til RIR'ernes RDAP-tjenester (gratis, stabil) */
                                try {
                                    const resR = await odFetch(wrapUrl(`https://rdap.org/ip/${encodeURIComponent(ipMatch2[1])}`));
                                    if (resR.ok) {
                                        const dataR = await resR.json();
                                        const evR = (dataR.events || []).map(ev => (ev.eventAction || '') + ' ' + (ev.eventDate || '')).filter(Boolean).join(' | ');
                                        rawApiItems.push({ html: `<div class="api-item"><strong>${esc(dataR.handle || ipMatch2[1])}</strong><p>${esc(evR)}</p></div>`, searchableText: dataR.handle || ipMatch2[1] });
                                        continue;
                                    }
                                } catch (eR) {}
                                pushApiError(provider, res.status); continue;
                            } {
                                const data = await res.json();
                                const recs = (data.data && data.data.records) || [];
                                if (recs.length === 0) rawApiItems.push({ html: `<div class="api-item"><p>[RIPEstat] Ingen whois-poster for ${esc(ipMatch2[1])}</p></div>`, searchableText: ipMatch2[1] });
                                recs.slice(0, 8).forEach(grp => (grp || []).forEach(kv => {
                                    if (kv && kv.key) rawApiItems.push({ html: `<div class="api-item"><p>${esc(kv.key)}: ${esc(kv.value || '')}</p></div>`, searchableText: `${kv.key} ${kv.value || ''}` });
                                }));
                            }
                        } else {
                            const res = await odFetch(wrapUrl(`https://rdap.org/domain/${encodeURIComponent(domain)}`));
                            if (!res.ok) { pushApiError(provider, res.status); continue; } {
                                const data = await res.json();
                                const evTxt = (data.events || []).map(ev => (ev.eventAction || '') + ' ' + (ev.eventDate || '')).filter(Boolean).join(' | ');
                                rawApiItems.push({ html: `<div class="api-item"><strong>${esc(data.ldhName || domain)}</strong><p>${esc(evTxt)}</p></div>`, searchableText: data.ldhName || domain });
                            }
                        }
                    } else {
                        rawApiItems.push({ html: `<div class="api-item"><p>${esc(dict["msg-executed"] || 'Forespørgsel udført for')} ${esc(domain)} via ${esc(provider)}</p></div>`, searchableText: domain });
                    }
                }

                renderFilteredResults();
                updateDashboardChart(provider, rawApiItems.length, 'api');
            } catch (e) {
                const msg = (e && e.name === 'AbortError')
                    ? (dict['api-err-timeout'] || ' Timeout (20 sek.) – API\'et eller proxyn svarer ikke. Tjek din forbindelse, eller prøv en anden proxy.')
                    : 'API Fejl: ' + e.message;
                container.innerHTML = `<p style="color: #ef4444;">${esc(msg)}</p>`;
            }
        }

