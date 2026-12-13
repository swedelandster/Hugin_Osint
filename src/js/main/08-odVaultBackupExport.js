        function odVaultBackupExport() {
            var dict = odSessDict();
            var raw = null; try { raw = localStorage.getItem(OD_VAULT_KEY); } catch (e) {}
            if (!raw) { notifyVault(dict['vault-empty'] || 'Ingen vault fundet'); return; }
            var doc = { type: 'hugin-vault-backup', version: 1, exportedAt: new Date().toISOString(), vault: JSON.parse(raw) };
            var blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
            var u = URL.createObjectURL(blob), a = document.createElement('a');
            a.href = u; a.download = 'hugin-noegleboks-backup.json'; document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(u); }, 2000);
            notifyVault(dict['vault-backup-saved'] || 'Krypteret backup gemt – opbevar den sikkert');
        }
        async function odVaultBackupImport(ev) {
            var dict = odSessDict();
            var f = ev.target.files && ev.target.files[0]; ev.target.value = '';
            if (!f) return;
            try {
                var doc = JSON.parse(await f.text());
                if (!doc || doc.type !== 'hugin-vault-backup' || !doc.vault || !doc.vault.salt || !doc.vault.iv || !doc.vault.payload) throw new Error('format');
                var odOwMsg = dict['vault-backup-overwrite'] || 'Der findes allerede en nøgleboks i denne browser. Erstat den med backuppen?';
                if (odVaultEnabled()) {
                    var odOwOk = window.odAsk ? await window.odAsk(odOwMsg, { danger: true, title: 'Replace key vault' }) : window.confirm(odOwMsg);
                    if (!odOwOk) return;
                }
                var odUnlockMsg = dict['vault-unlock-pw'] || 'Adgangskode til vault:';
                var pw = window.odAskPrompt ? await window.odAskPrompt(odUnlockMsg, '', { password: true, title: 'Unlock key vault' }) : window.prompt(odUnlockMsg);
                if (!pw) return;
                var data = await odCryptDecryptState(doc.vault, pw);
                localStorage.setItem(OD_VAULT_KEY, JSON.stringify(doc.vault));
                localStorage.setItem(OD_VAULT_META, JSON.stringify({ enabled: true, autoLockMin: odVaultAutoLockMin() }));
                try { localStorage.removeItem('od_api_keys_browser'); localStorage.removeItem(OD_VAULT_SIGNK); } catch (e) {}
                odVaultPass = pw;
                odVaultSigningKey = data.signingKey || null;
                var o = data.noegler || {};
                OD_API_KEY_IDS.forEach(function (id) { var el = document.getElementById(id); if (el && typeof o[id] === 'string') el.value = o[id]; });
                if (typeof odVpSyncKey === 'function') odVpSyncKey('api');
                if (typeof odCustomApiRestore === 'function') odCustomApiRestore(data.egneApi || []);
                odVaultTouch(); odVaultSync(); odKeysDirtySet(false); if(typeof odKeysPersistSync==='function')odKeysPersistSync();
                notifyVault(dict['vault-backup-restored'] || 'Backup gendannet – nøgleboksen er åben');
            } catch (e) { notifyVault(e && e.message === 'format' ? (dict['vault-backup-badfile'] || 'Filen er ikke en Hugin-nøgleboks-backup') : (dict['vault-wrong'] || 'Forkert adgangskode')); }
        }
        async function odVaultUnlock() {
            var dict = odSessDict();
            var raw = null; try { raw = localStorage.getItem(OD_VAULT_KEY); } catch (e) {}
            if (!raw) { notifyVault(dict['vault-empty'] || 'Ingen vault fundet'); return; }
            var odUnlockMsg2 = dict['vault-unlock-pw'] || 'Adgangskode til vault:';
            var pw = window.odAskPrompt ? await window.odAskPrompt(odUnlockMsg2, '', { password: true, title: 'Unlock key vault' }) : window.prompt(odUnlockMsg2);
            if (!pw) return;
            try {
                var enc = JSON.parse(raw);
                var data = await odCryptDecryptState(enc, pw);
                odVaultPass = pw;
                odVaultSigningKey = data.signingKey || null;
                var o = data.noegler || {};
                OD_API_KEY_IDS.forEach(function (id) { var el = document.getElementById(id); if (el && typeof o[id] === 'string') el.value = o[id]; });
                if (typeof odVpSyncKey === 'function') odVpSyncKey('api');
                if (typeof odCustomApiRestore === 'function') odCustomApiRestore(data.egneApi || []);
                odVaultTouch(); odVaultSync(); odKeysDirtySet(false); if(typeof odKeysPersistSync==='function')odKeysPersistSync();
                notifyVault(dict['vault-unlocked'] || 'Vault åbnet');
            } catch (e) { notifyVault(dict['vault-wrong'] || 'Forkert adgangskode'); }
        }
        function odVaultLock(reason) {
            if (!odVaultEnabled()) return;
            if (odVaultPass) odVaultSaveNow().catch(function () {});
            odVaultPass = null; odVaultSigningKey = null;
            clearTimeout(odVaultTimer); clearTimeout(odVaultSaveTmr);
            OD_API_KEY_IDS.forEach(function (id) { var el = document.getElementById(id); if (el) el.value = ''; });
            if (typeof odVpSyncKey === 'function') odVpSyncKey('api');
            odVaultSync(); if(typeof odKeysPersistSync==='function')odKeysPersistSync();
            if (reason !== 'silent') notifyVault((odSessDict()['vault-locked-msg'] || 'Vault låst') + (reason === 'timeout' ? ' (auto-lock)' : ''));
        }
        async function odVaultDisable() {
            var dict = odSessDict();
            if (!odVaultEnabled()) return;
            var odDisMsg = dict['vault-disable-confirm'] || 'Slå krypteret vault fra? Nøglerne fjernes fra browseren.';
            var odDisOk = window.odAsk ? await window.odAsk(odDisMsg, { danger: true, title: 'Disable key vault' }) : window.confirm(odDisMsg);
            if (!odDisOk) return;
            if (odVaultPass) await odVaultSaveNow().catch(function () {});
            try { if (odVaultSigningKey) localStorage.setItem(OD_VAULT_SIGNK, JSON.stringify(odVaultSigningKey)); } catch (e) {}
            try { localStorage.removeItem(OD_VAULT_KEY); localStorage.removeItem(OD_VAULT_META); } catch (e) {}
            odVaultPass = null; odVaultSigningKey = null; clearTimeout(odVaultTimer); clearTimeout(odVaultSaveTmr);
            odVaultSync(); if(typeof odKeysPersistSync==='function')odKeysPersistSync(); notifyVault(dict['vault-disabled'] || 'Vault slået fra');
        }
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
