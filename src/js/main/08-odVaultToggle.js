        function odVaultToggle() {
            if (!odVaultEnabled()) { odVaultEnable(); return; }
            if (odVaultPass) { odVaultLock(); } else { odVaultUnlock(); }
        }
        function odVaultSync() {
            var dict = odSessDict();
            var btn = document.getElementById('od-keys-vault-btn');
            var sel = document.getElementById('od-vault-lock-min');
            if (sel) sel.value = String(odVaultAutoLockMin());
            if (!btn) return;
            var on = odVaultEnabled();
            btn.classList.toggle('od-vault-on', on);
            btn.classList.toggle('od-vault-open', !!(on && odVaultPass));
            btn.textContent = !on ? (dict['vault-off'] || 'Vault: fra') : (odVaultPass ? (dict['vault-open'] || 'Vault: åben') : (dict['vault-locked'] || 'Vault: låst'));
            btn.title = dict['vault-auto-lock'] ? (dict['vault-auto-lock'] + ': ' + odVaultAutoLockMin() + ' min') : 'Krypteret nøgleboks';
            var off=document.getElementById('od-keys-vault-disable'); if(off){off.style.display=on?'inline-flex':'none';off.textContent=dict['vault-disable']||'Slå fra';}
            var bex=document.getElementById('od-keys-vault-backup'); if(bex){bex.style.display=on?'inline-flex':'none';bex.textContent=dict['vault-backup']||'Backup';}
            var bim=document.getElementById('od-keys-vault-restore'); if(bim){bim.textContent=dict['vault-restore']||'Gendan backup';}
        }
        window.odVaultEnabled = odVaultEnabled;
        window.odVaultGetSigningKey = function () { return odVaultSigningKey; };
        window.odVaultSetSigningKey = function (pair) { odVaultSigningKey = pair; if (odVaultEnabled() && odVaultPass) odVaultSaveNow().catch(function () {}); };
        window.odVaultToggle = odVaultToggle;
        window.odVaultEnable = odVaultEnable;
        window.odVaultUnlock = odVaultUnlock;
        window.odVaultDisable = odVaultDisable;
        window.odVaultLock = odVaultLock;
        window.odVaultSetAutoLock = odVaultSetAutoLock;
        window.odVaultSync = odVaultSync;
        window.odVaultBackupExport = odVaultBackupExport;
        window.odVaultBackupImport = odVaultBackupImport;
        (function () {
            function init() {
                var root = document.getElementById('api-tab');
                if (!root) return;
                root.addEventListener('input', function (e) {
                    if (e.target && (e.target.id === 'api-proxy-url' || e.target.id.indexOf('api-key-') === 0)) odKeysPersistSave();
                }, true);
                root.addEventListener('change', function (e) {
                    if (e.target && (e.target.id === 'api-proxy-url' || e.target.id.indexOf('api-key-') === 0)) odKeysPersistSave();
                }, true);
                root.addEventListener('click', function () { setTimeout(odKeysPersistSave, 0); }, true);
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
            else init();
        })();

        function odKeysApplyTexts() {
            var dict = odSessDict();
            var eb = document.getElementById('od-keys-exp-btn'); if (eb) { odUiBtnLabel(eb, 'key', dict['keys-exp-btn'] || 'Eksport\u00E9r n\u00F8gler'); eb.title = dict['keys-exp-title'] || ''; }
            var ib = document.getElementById('od-keys-imp-btn'); if (ib) { odUiBtnLabel(ib, 'import', dict['keys-imp-btn'] || 'Import\u00E9r n\u00F8gler'); ib.title = dict['keys-imp-title'] || ''; }
            odKeysPersistSync();
            if (typeof odKeyEyeTexts === 'function') odKeyEyeTexts();
        }
        window.odKeysApplyTexts = odKeysApplyTexts;
        setTimeout(odKeysApplyTexts, 0);
        setTimeout(odKeysPersistRestore, 0);
        setTimeout(odKeysDirtyBind, 0);

        /* v9.404: øje-ikon efter hvert API-nøglefelt - vis/skjul værdien */
        var OD_KEY_EYE_OPEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
        var OD_KEY_EYE_SHUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10.6 6.2A10.7 10.7 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.7M6.2 8.1A17 17 0 0 0 2 12s3.5 6 10 6a10.5 10.5 0 0 0 3.8-.7" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9.9 10a3 3 0 0 0 4.2 4.2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
        function odKeyEyeTexts() {
            var dict = odSessDict();
            document.querySelectorAll('.od-key-eye').forEach(function (btn) {
                var inp = btn.previousElementSibling;
                var shown = inp && inp.type === 'text';
                var txt = shown ? (dict['key-eye-hide'] || 'Skjul nøgle') : (dict['key-eye-show'] || 'Vis nøgle');
                btn.setAttribute('data-tip', txt);
                btn.setAttribute('aria-label', txt);
            });
        }
        window.odKeyEyeTexts = odKeyEyeTexts;
        function odKeyEyeToggle(btn) {
            var inp = btn.previousElementSibling;
            if (!inp || inp.tagName !== 'INPUT') return;
            var shown = inp.type === 'text';
            inp.type = shown ? 'password' : 'text';
            btn.innerHTML = shown ? OD_KEY_EYE_OPEN : OD_KEY_EYE_SHUT;
            btn.setAttribute('aria-pressed', shown ? 'false' : 'true');
            odKeyEyeTexts();
        }
        window.odKeyEyeToggle = odKeyEyeToggle;
        function odKeyEyeInit() {
            var inputs = document.querySelectorAll('#api-tab input[type="password"], #od-vp-key-mirror, #od-soc-ytkey');
            Array.prototype.forEach.call(inputs, function (inp) {
                if (inp.getAttribute('data-od-eye') === '1' || !inp.parentNode) return;
                var wrap = document.createElement('span');
                wrap.className = 'od-key-eye-wrap';
                ['flex', 'minWidth', 'maxWidth'].forEach(function (p) {
                    if (inp.style[p]) { wrap.style[p] = inp.style[p]; inp.style[p] = ''; }
                });
                inp.parentNode.insertBefore(wrap, inp);
                wrap.appendChild(inp);
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'od-key-eye has-tip';
                btn.setAttribute('data-od-eye-for', inp.id);
                btn.setAttribute('aria-pressed', 'false');
                btn.innerHTML = OD_KEY_EYE_OPEN;
                btn.addEventListener('click', function () { odKeyEyeToggle(btn); });
                wrap.appendChild(btn);
                inp.setAttribute('data-od-eye', '1');
            });
            odKeyEyeTexts();
        }
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(odKeyEyeInit, 0); });
        else setTimeout(odKeyEyeInit, 0);

        /* ===== v9.394: egne API'er under API & Proxy ===== */
        var OD_CUSTOM_APIS = [];
        function odCustomApiNewId() {
            return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        }
        function odCustomApiStatus(msg) {
            var el = document.getElementById('od-custom-api-status');
            if (el) el.textContent = msg || '';
        }
        function odCustomApiValidUrl(url) { return /^https?:\/\//i.test(String(url || '').trim()); }
        function odCustomApiRender() {
            var list = document.getElementById('od-custom-api-list');
            if (!list) return;
            var dict = odSessDict();
            list.textContent = '';
            if (!OD_CUSTOM_APIS.length) {
                var empty = document.createElement('p');
                empty.style.cssText = 'font-size:12px;color:var(--text-muted);margin:4px 0;';
                empty.textContent = dict['custom-api-empty'] || 'Ingen egne API\'er tilføjet endnu.';
                list.appendChild(empty);
                odCustomApiSyncSelect();
                return;
            }
            OD_CUSTOM_APIS.forEach(function (api) {
                var row = document.createElement('div');
                row.className = 'od-custom-api-item';
                var info = document.createElement('div');
                var name = document.createElement('strong');
                name.textContent = api.name;
                var url = document.createElement('code');
                url.textContent = ' ' + api.url;
                info.appendChild(name);
                info.appendChild(url);
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'btn btn-sm';
                btn.textContent = dict['custom-api-remove'] || 'Fjern';
                btn.addEventListener('click', function () { odCustomApiRemove(api.id); });
                row.appendChild(info);
                row.appendChild(btn);
                list.appendChild(row);
            });
            odCustomApiSyncSelect();
        }
        function odCustomApiSyncSelect() {
            var sel = document.getElementById('api-provider-select');
            if (!sel) return;
            var old = sel.value;
            Array.prototype.slice.call(sel.querySelectorAll('option[data-od-custom="1"]')).forEach(function (o) { o.remove(); });
            var dict = odSessDict();
            var label = dict['custom-api-opt'] || 'Egen: {name}';
            OD_CUSTOM_APIS.forEach(function (api) {
                var opt = document.createElement('option');
                opt.value = 'custom:' + api.id;
                opt.setAttribute('data-od-custom', '1');
                opt.textContent = String(label).replace('{name}', api.name);
                sel.appendChild(opt);
            });
            if (old && Array.prototype.some.call(sel.options, function (o) { return o.value === old; })) sel.value = old;
            else sel.selectedIndex = 0;
        }
        function odCustomApiAdd() {
            var dict = odSessDict();
            var nameEl = document.getElementById('od-custom-api-name');
            var urlEl = document.getElementById('od-custom-api-url');
            var keyEl = document.getElementById('od-custom-api-key');
            var authEl = document.getElementById('od-custom-api-auth');
            if (!nameEl || !urlEl) return;
            var name = (nameEl.value || '').trim();
            var url = (urlEl.value || '').trim();
            var key = keyEl ? (keyEl.value || '') : '';
            var auth = authEl ? authEl.value : 'none';
            if (!name || !url) { odCustomApiStatus(dict['custom-api-need'] || 'Angiv både navn og en http(s)-URL.'); return; }
            if (!odCustomApiValidUrl(url)) { odCustomApiStatus(dict['custom-api-badurl'] || 'URL\'en skal starte med http:// eller https://.'); return; }
            OD_CUSTOM_APIS.push({ id: odCustomApiNewId(), name: name, url: url, key: key, auth: auth });
            nameEl.value = ''; urlEl.value = '';
            if (keyEl) keyEl.value = '';
            if (authEl) authEl.value = 'none';
            odCustomApiRender();
            odKeysDirtyMark();
            odCustomApiStatus(String(dict['custom-api-added'] || '{name} tilføjet').replace('{name}', name));
        }
        function odCustomApiRemove(id) {
            var dict = odSessDict();
            var api = null;
            OD_CUSTOM_APIS.forEach(function (a) { if (a.id === id) api = a; });
            if (!api) return;
            OD_CUSTOM_APIS = OD_CUSTOM_APIS.filter(function (a) { return a.id !== id; });
            odCustomApiRender();
            odKeysDirtyMark();
            odCustomApiStatus(String(dict['custom-api-removed'] || '{name} fjernet').replace('{name}', api.name));
        }
        function odCustomApiExport() {
            return OD_CUSTOM_APIS.map(function (a) { return { id: a.id, name: a.name, url: a.url, key: a.key, auth: a.auth }; });
        }
        function odCustomApiRestore(list) {
            if (!Array.isArray(list)) return 0;
            OD_CUSTOM_APIS = [];
            var n = 0;
            list.forEach(function (a) {
                if (!a || typeof a !== 'object') return;
                var name = String(a.name || '').trim();
                var url = String(a.url || '').trim();
                if (!name || !odCustomApiValidUrl(url)) return;
                var id = String(a.id || '');
                if (!id || OD_CUSTOM_APIS.some(function (x) { return x.id === id; })) id = odCustomApiNewId();
                var auth = ['bearer', 'xapikey', 'apikey'].indexOf(a.auth) >= 0 ? a.auth : 'none';
                OD_CUSTOM_APIS.push({ id: id, name: name, url: url, key: String(a.key || ''), auth: auth });
                n++;
            });
            odCustomApiRender();
            return n;
        }
        function odCustomApiFlat(item) {
            if (item === null || item === undefined) return '';
            if (typeof item === 'string') return item;
            try { return Object.keys(item).map(function (k) { var v = item[k]; return k + ': ' + (v && typeof v === 'object' ? JSON.stringify(v) : v); }).join(' | '); }
            catch (e) { return String(item); }
        }
        function odCustomApiExtract(data) {
            if (Array.isArray(data)) return data;
            if (data && typeof data === 'object') {
                var keys = ['items', 'results', 'data', 'records', 'matches', 'hits', 'rows', 'list'];
                for (var i = 0; i < keys.length; i++) if (Array.isArray(data[keys[i]])) return data[keys[i]];
                return [data];
            }
            if (typeof data === 'string') return data.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
            return [];
        }
        async function odCustomApiRun(api, queries, container, dict, wrapUrl) {
            container.style.display = 'block';
            container.innerHTML = '<p style="color: var(--accent);">' + esc(dict['msg-fetching'] || 'Henter data via') + ' ' + esc(api.name) + '...</p>';
            for (var qi = 0; qi < queries.length; qi++) {
                var query = queries[qi];
                if (queries.length > 1) await new Promise(function (r) { setTimeout(r, 300); });
                var domainMatch = query.match(/site:([^\s]+)/);
                var domain = domainMatch ? domainMatch[1] : query.replace(/[^a-zA-Z0-9.-]/g, '');
                var usedPlaceholder = false;
                var target = api.url
                    .replace(/\{key\}/gi, function () { usedPlaceholder = true; return encodeURIComponent(api.key || ''); })
                    .replace(/\{domain\}/gi, function () { usedPlaceholder = true; return encodeURIComponent(domain || query); })
                    .replace(/\{query\}/gi, function () { usedPlaceholder = true; return encodeURIComponent(query); });
                if (!usedPlaceholder) target += (target.indexOf('?') >= 0 ? '&' : '?') + 'q=' + encodeURIComponent(query);
                var headers = {};
                if (api.key && api.auth && api.auth !== 'none') {
                    if (api.auth === 'bearer') headers['Authorization'] = 'Bearer ' + api.key;
                    else if (api.auth === 'xapikey') headers['x-api-key'] = api.key;
                    else if (api.auth === 'apikey') headers['APIKEY'] = api.key;
                }
                var res = await odFetch(wrapUrl(target), Object.keys(headers).length ? { headers: headers } : undefined);
                if (!res.ok) { pushApiError('custom:' + api.id, res.status); continue; }
                var text = await res.text();
                var payload = null;
                try { payload = JSON.parse(text); } catch (e) { payload = text; }
                var items = odCustomApiExtract(payload);
                if (!items.length) items = [text.slice(0, 400)];
                items.slice(0, 50).forEach(function (item) {
                    var flat = odCustomApiFlat(item);
                    rawApiItems.push({
                        html: '<div class="api-item"><strong>[' + esc(api.name) + ']</strong><p>' + esc(flat) + '</p></div>',
                        searchableText: api.name + ' ' + flat + ' ' + query
                    });
                });
            }
            renderFilteredResults();
            updateDashboardChart(api.name, rawApiItems.length, 'api');
        }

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
