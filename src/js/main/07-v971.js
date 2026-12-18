        /* v9.71: faelles placering af popovers. Foer blev top sat til Math.min(r.bottom + 6, window.innerHeight - 60),
           hvilket klemt popuppen fast i skærmens underkant, naar knappen sad lavt - kun en lille slids var synlig,
           og man kunne hverken scrolle eller vaelge. Nu: fold OP over knappen, hvis der ikke er plads nedenunder. */
        function odPopPlace(pop, r) {
            const ph = pop.offsetHeight || 320;
            let top = r.bottom + 6;
            if (top + ph > window.innerHeight - 12) {
                const up = r.top - 6 - ph;
                top = (up >= 10) ? up : Math.max(12, window.innerHeight - 12 - ph);
            }
            pop.style.top = Math.max(10, top) + 'px';
        }
        function odCsToggle(ev, id) {
            if (ev) ev.stopPropagation();
            const pop = document.getElementById('od-cs-pop');
            const btn = odCsBtn(id);
            if (!pop || !btn) return;
            if (pop.style.display === 'block' && odCsCurrent === id) { odCsClose(); return; }
            odCsCurrent = id;
            odCsSetExpanded(id, true);
            odCsRender();
            if (id === 'dork-preset-category') {
                /* v9.363: preset-kategorier er en rigtig dropdown: åbner under feltet og skubber indholdet ned */
                btn.insertAdjacentElement('afterend', pop);
                pop.classList.add('od-cs-inline');
                pop.style.display = 'block';
                pop.style.width = '';
                pop.style.left = '';
                pop.style.top = '';
                return;
            }
            pop.classList.remove('od-cs-inline');
            if (pop.parentElement !== document.body) document.body.appendChild(pop);
            const r = btn.getBoundingClientRect();
            pop.style.display = 'block';
            pop.style.width = Math.max(r.width, 180) + 'px';
            pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - r.width - 16)) + 'px';
            odPopPlace(pop, r); /* v9.71 */
        }
        function odCsBuild() {
            OD_CS_IDS.forEach(function (id) {
                const sel = odCsSel(id);
                if (!sel || sel.dataset.odCs === '1') return;
                sel.dataset.odCs = '1';
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.id = 'od-cs-btn-' + id;
                btn.className = 'od-cs-btn';
                btn.innerHTML = '<span class="od-cs-txt"></span><span class="od-caret">&#9662;</span>';
                btn.setAttribute('aria-haspopup', 'listbox');
                btn.setAttribute('aria-expanded', 'false');
                btn.setAttribute('aria-controls', 'od-cs-pop');
                btn.addEventListener('click', function (ev) { odCsToggle(ev, id); });
                sel.insertAdjacentElement('afterend', btn);
                sel.style.display = 'none';
            });
            const pop = document.createElement('div');
            pop.id = 'od-cs-pop';
            pop.className = 'od-cs-pop';
            document.body.appendChild(pop);
            odCsSyncAll();
        }
        document.addEventListener('click', function (ev) {
            const pop = document.getElementById('od-cs-pop');
            if (!pop || pop.style.display !== 'block') { odCsSyncAll(); return; }
            if (ev.target.closest && ev.target.closest('.od-cs-btn')) return;
            if (pop.contains(ev.target)) return;
            odCsClose();
        });
        document.addEventListener('keydown', function (ev) {
            var pop = document.getElementById('od-cs-pop');
            if (pop && pop.style.display === 'block' && !/^(INPUT|TEXTAREA)$/.test((ev.target && ev.target.tagName) || '')) {
                var items = odCsNavItems();
                var cur = items.findIndex(function (it) { return it.classList.contains('od-cs-kb'); });
                if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
                    ev.preventDefault();
                    if (!items.length) return;
                    var next = ev.key === 'ArrowDown' ? (cur + 1) % items.length : (cur <= 0 ? items.length - 1 : cur - 1);
                    odCsNavHighlight(items, next);
                    return;
                }
                if (ev.key === 'Enter' && cur >= 0) {
                    ev.preventDefault();
                    var it = items[cur];
                    if (it.classList.contains('od-cs-item')) it.click();
                    else { var g = it.classList.contains('od-cs-collapsible') ? it : null; if (g && window.odCsCollapseGroup) window.odCsCollapseGroup(g, !g.classList.contains('od-cs-open')); }
                    odCsNavHighlight(odCsNavItems(), cur);
                    return;
                }
            }
            if (ev.key === 'Escape') odCsClose();
        });
        window.addEventListener('resize', odCsClose);
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', odCsBuild);
        else odCsBuild();

        /* Session-modul fjernet – kun sprog- og kryptohjælpere bevaret til øvrige funktioner */
        var odBakHandle = null;
        async function odBakPerm() { return false; }
        function odSessDict() {
            const sel = document.getElementById('languageSelect');
            return translations[(sel && sel.value) || 'en'] || translations['en'];
        }
        function odB64(u8) { let t = ''; for (let i = 0; i < u8.length; i++) t += String.fromCharCode(u8[i]); return btoa(t); }
        function odB64d(str) { const t = atob(str); const u8 = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u8[i] = t.charCodeAt(i); return u8; }
        async function odCryptKey(pass, salt, iter) {
            const rounds = Math.max(10000, Math.min(1000000, Number(iter) || 150000));
            const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
            return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: rounds, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
        }
        async function odCryptEncryptState(state, pass) {
            const salt = crypto.getRandomValues(new Uint8Array(16));
            const iv = crypto.getRandomValues(new Uint8Array(12));
            const iter = 150000;
            const key = await odCryptKey(pass, salt, iter);
            const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(JSON.stringify(state)));
            return { v: 2, krypteret: true, alg: 'AES-GCM', kdf: 'PBKDF2-SHA-256', iter: iter, salt: odB64(salt), iv: odB64(iv), payload: odB64(new Uint8Array(ct)) };
        }
        async function odCryptDecryptState(en, pass) {
            if (en.kdf && en.kdf !== 'PBKDF2-SHA-256') throw new Error('unsupported KDF: ' + en.kdf);
            const key = await odCryptKey(pass, odB64d(en.salt), en.iter);
            const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: odB64d(en.iv) }, key, odB64d(en.payload));
            return JSON.parse(new TextDecoder().decode(pt));
        }

        function loadPersistedHistory() {
            try {
                const saved = JSON.parse(odLsGet('dork_engine_history') || '[]');
                if (Array.isArray(saved)) {
                    historyList = saved.filter(s => typeof s === 'string' && s.length > 0).slice(0, 15);
                    renderHistory();
                }
            } catch (e) { }
        }

        function clearHistory() {
            historyList = [];
            try { odLsDel('dork_engine_history'); } catch (e) { }
            renderHistory();
        }

        function loadHistoryItem(sel) {
            if (sel.value) {
                const out = document.getElementById('dork-output');
                out.textContent = sel.value;
                out.setAttribute('data-active', 'true');
                out.hidden = false;
            }
        }

        /* Udtræk det primære mål (domæne) fra en dork, så motorer der kun tager et domæne (Hunter.io, WiGLE) får et brugbart mål i stedet for hele operator-suppen */
        function domainFromDork(query) {
            const m = query.match(/(?:^|\s)site:([^\s"]+)/i);
            if (m && isValidDomain(m[1])) return m[1];
            const tokens = query.replace(/"/g, ' ').split(/\s+/).map(t => t.replace(/^-/, ''));
            for (const t of tokens) if (isValidDomain(t)) return t;
            return query;
        }

        function copyDork() {
            const output = document.getElementById('dork-output');
            const text = output.textContent;
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];
            if (text && output.hasAttribute('data-active')) {
                getActiveDorkQueries(output).forEach(addToHistory);
                copyText(text).then(() => odToast(dict["msg-copied"] || 'Kopieret!', 'ok'));
            }
        }

        function copyCurl() {
            const output = document.getElementById('dork-output');
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];
            if (!output.hasAttribute('data-active')) return;
            /* Én cURL pr. dork – i batch-tilstand får du dermed alle mål med, ikke kun det første */
            const curls = getActiveDorkQueries(output).map(q =>
                `curl -s "https://www.google.com/search?q=${encodeURIComponent(q)}" -H "User-Agent: Mozilla/5.0"`);
            if (!curls.length) return;
            copyText(curls.join('\n\n')).then(() => odToast((curls.length > 1 ? curls.length + 'x ' : '') + (dict["msg-curl-copied"] || 'cURL kopieret!'), 'ok'));
        }

        function exportToFile(type) {
            const output = document.getElementById('dork-output');
            const text = output.textContent;
            if (!text || !output.hasAttribute('data-active')) return;
            getActiveDorkQueries(output).forEach(addToHistory);
            let content = type === 'json' ? JSON.stringify({ dorks: text.split('\n') }, null, 2) : text;
            const blob = new Blob([content], { type: type === 'json' ? 'application/json' : 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `dorks.${type}`;
            a.click();
            URL.revokeObjectURL(url);
        }

        /* ===== v8.13: fetch med 20 sek. timeout ===== */
        async function odFetch(url, opts) {
            const ctrl = new AbortController();
            const o = opts || {};
            const ms = Number(o.timeout) > 0 ? Number(o.timeout) : 20000;
            const tid = setTimeout(function () { ctrl.abort(); }, ms);
            try {
                const init = Object.assign({}, o, { signal: ctrl.signal });
                delete init.timeout;
                return await fetch(url, init);
            } finally { clearTimeout(tid); }
        }
        window.odFetch = odFetch;

        /* ===== v9.63: API-noegler - AES-GCM-krypteret fil, INGEN localStorage ===== */
        var OD_API_KEY_IDS = ['api-proxy-url','api-key-github','api-key-shodan','api-key-censys','api-key-securitytrails','api-key-fofa','api-key-zoomeye','api-key-leakix','api-key-virustotal','api-key-deepseek','api-key-openai','api-key-anthropic','api-key-openrouter','api-key-groq','api-key-googlecse','api-key-googlecse-cx','api-key-brave','api-key-tavily','api-key-exa','api-key-serper','api-key-youcom','api-key-kagi','api-key-hunter','api-key-hibp','api-key-dehashed','api-key-urlscan','api-key-greynoise','api-key-ipinfo','api-key-visualping','api-visualping-workspace'];
        /* v9.594: colour API key fields by category – same palette as presets */
        var OD_API_CATS = [
            ['api-proxy-url', 'proxy', 'Proxy'],
            ['api-key-github', 'code', 'Code hosting'],
            ['api-key-shodan', 'recon', 'Recon'], ['api-key-censys', 'recon', 'Recon'], ['api-key-securitytrails', 'recon', 'Recon'],
            ['api-key-fofa', 'recon', 'Recon'], ['api-key-zoomeye', 'recon', 'Recon'], ['api-key-leakix', 'recon', 'Recon'], ['api-key-virustotal', 'recon', 'Recon'],
            ['api-key-deepseek', 'ai', 'AI model'], ['api-key-openai', 'ai', 'AI model'], ['api-key-anthropic', 'ai', 'AI model'],
            ['api-key-openrouter', 'ai', 'AI model'], ['api-key-groq', 'ai', 'AI model'],
            ['api-key-googlecse', 'search', 'Search'], ['api-key-googlecse-cx', 'search', 'Search'], ['api-key-brave', 'search', 'Search'],
            ['api-key-tavily', 'search', 'Search'], ['api-key-exa', 'search', 'Search'], ['api-key-serper', 'search', 'Search'],
            ['api-key-youcom', 'search', 'Search'], ['api-key-kagi', 'search', 'Search'],
            ['api-key-hunter', 'identity', 'Identity & leaks'], ['api-key-hibp', 'identity', 'Identity & leaks'], ['api-key-dehashed', 'identity', 'Identity & leaks'],
            ['api-key-urlscan', 'monitor', 'Monitoring'], ['api-key-greynoise', 'recon', 'Recon'], ['api-key-ipinfo', 'recon', 'Recon'],
            ['api-key-visualping', 'monitor', 'Monitoring'], ['api-visualping-workspace', 'monitor', 'Monitoring']
        ];
        function odApiColorize() {
            OD_API_CATS.forEach(function (row) {
                var input = document.getElementById(row[0]);
                if (!input) return;
                var box = input.parentElement;
                if (!box || box.getAttribute('data-api-cat')) return;
                box.setAttribute('data-api-cat', row[1]);
                box.classList.add('od-api-cat');
                var lab = box.querySelector('label');
                if (lab && row[2] && !lab.querySelector('.od-api-cat-tag')) {
                    var tag = document.createElement('span'); tag.className = 'od-api-cat-tag'; tag.textContent = row[2];
                    lab.appendChild(tag);
                }
            });
        }
        window.odApiColorize = odApiColorize;
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(odApiColorize, 0); }); else setTimeout(odApiColorize, 0);
        function odKeysCollect() {
            var o = {};
            OD_API_KEY_IDS.forEach(function (id) { var el = document.getElementById(id); if (el) o[id] = el.value; });
            return o;
        }
        window.odKeysCollect = odKeysCollect;
        function odKeysStatus(msg) {
            var el = document.getElementById('od-keys-status');
            if (el) { el.textContent = msg; if (msg) { el.style.opacity = '1'; setTimeout(function () { el.style.opacity = ''; }, 6000); } }
        }
        window.odKeysStatus = odKeysStatus;
        var odKeysDirty = false;
        function odKeysDirtySet(v) {
            odKeysDirty = !!v;
            var btn = document.getElementById('od-keys-exp-btn');
            if (btn) btn.classList.toggle('od-keys-dirty', odKeysDirty);
        }
        window.odKeysDirtySet = odKeysDirtySet;
        function odKeysDirtyMark() { odKeysDirtySet(true); }
        window.odKeysDirtyMark = odKeysDirtyMark;
        function odKeysDirtyBind() {
            var ids = OD_API_KEY_IDS.concat(['od-custom-api-key','od-custom-api-url','od-custom-api-name','od-custom-api-auth']);
            ids.forEach(function (id) {
                var el = document.getElementById(id);
                if (!el || el.getAttribute('data-od-dirty') === '1') return;
                el.setAttribute('data-od-dirty', '1');
                el.addEventListener('input', odKeysDirtyMark);
                el.addEventListener('change', odKeysDirtyMark);
            });
        }
        window.odKeysDirtyBind = odKeysDirtyBind;
        async function odKeysExport() {
            var dict = odSessDict();
            var odPwMsg = dict['keys-pw'] || 'Adgangskode til noeglefilen:';
            var pw = window.odAskPrompt ? await window.odAskPrompt(odPwMsg, '', { password: true, title: 'Export keys' }) : window.prompt(odPwMsg);
            if (!pw) return;
            if (pw.length < 4) { odKeysStatus(dict['keys-short'] || 'Mindst 4 tegn'); return; }
            var data = { app: 'Hugin', v: 1, tid: new Date().toISOString(), noegler: odKeysCollect(), egneApi: odCustomApiExport() };
            try {
                var enc = await odCryptEncryptState(data, pw);
                var txt = JSON.stringify(enc, null, 2);
                var skrevet = false;
                if (typeof odBakHandle !== 'undefined' && odBakHandle && await odBakPerm(odBakHandle, false)) {
                    try {
                        var fh = await odBakHandle.getFileHandle('hugin-api-noegler.krypt.json', { create: true });
                        var w = await fh.createWritable();
                        await w.write(txt);
                        await w.close();
                        skrevet = true;
                    } catch (e) { }
                }
                if (!skrevet) {
                    var blob = new Blob([txt], { type: 'application/json' });
                    var a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = 'hugin-api-noegler.krypt.json';
                    document.body.appendChild(a); a.click(); a.remove();
                    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
                }
                odKeysStatus((dict['keys-ok'] || 'Noegler gemt krypteret') + (skrevet ? ' \u2192 Lagringsboks-mappen' : ''));
                odKeysDirtySet(false);
            } catch (e) { odKeysStatus(dict['keys-err'] || 'Fejl ved kryptering'); }
        }
        window.odKeysExport = odKeysExport;
        function odKeysImportFile(input) {
            var dict = odSessDict();
            var f = input.files && input.files[0];
            input.value = '';
            if (!f) return;
            var reader = new FileReader();
            reader.onload = async function () {
                var enc = null;
                try { enc = JSON.parse(String(reader.result || '')); } catch (e) { }
                if (!enc || !enc.payload || !enc.salt || !enc.iv) { odKeysStatus(dict['keys-invalid'] || 'Ikke en gyldig noeglefil'); return; }
                var odPw2Msg = dict['keys-pw2'] || 'Adgangskode til noeglefilen:';
                var pw = window.odAskPrompt ? await window.odAskPrompt(odPw2Msg, '', { password: true, title: 'Import keys' }) : window.prompt(odPw2Msg);
                if (!pw) return;
                try {
                    var data = await odCryptDecryptState(enc, pw);
                    var o = (data && data.noegler) || {};
                    var n = 0;
                    OD_API_KEY_IDS.forEach(function (id) {
                        var el = document.getElementById(id);
                        if (el && typeof o[id] === 'string') { el.value = o[id]; n++; }
                    });
                    odVpSyncKey('api');
                    var customCount = odCustomApiRestore((data && data.egneApi) || (o && o.egneApi) || []);
                    odKeysPersistSave();
                    odKeysDirtySet(false);
                    var msg = dict['keys-imp-ok'] || 'noegler importeret';
                    if (customCount) msg += ' · ' + String(dict['custom-api-imported'] || '{n} egne API\'er gendannet').replace('{n}', customCount);
                    odKeysStatus(' ' + n + ' ' + msg);
                } catch (e) { odKeysStatus(dict['keys-wrong'] || 'Forkert adgangskode eller korrupt fil'); }
            };
            reader.readAsText(f);
        }
        window.odKeysImportFile = odKeysImportFile;

        /* v9.403: valgfri browser-lagring af noegler - IKKE aktiveret som standard */
        var OD_KEYS_PERSIST_KEY = 'od_api_keys_browser';
        function odKeysPersistEnabled() {
            try { return localStorage.getItem(OD_KEYS_PERSIST_KEY) !== null; } catch (e) { return false; }
        }
        function odKeysPersistSave(force) {
            if (typeof odVaultEnabled === 'function' && odVaultEnabled()) { try { odVaultSaveDebounced(); odVaultTouch(); } catch (e) {} return; }
            if (!force && !odKeysPersistEnabled()) return;
            try {
                var data = {
                    noegler: odKeysCollect(),
                    egneApi: (typeof odCustomApiExport === 'function') ? odCustomApiExport() : []
                };
                localStorage.setItem(OD_KEYS_PERSIST_KEY, JSON.stringify(data));
            } catch (e) { }
        }
        function odKeysPersistRestore() {
            if (typeof odVaultEnabled === 'function' && odVaultEnabled()) {
                if (typeof odVaultSync === 'function') odVaultSync();
                odKeysPersistSync();
                if (!odVaultPass) notifyVault((odSessDict()['vault-locked-msg'] || 'Vault låst') + ' – åbn for at gendanne nøgler');
                return;
            }
            var raw = null;
            try { raw = localStorage.getItem(OD_KEYS_PERSIST_KEY); } catch (e) { }
            if (!raw) { odKeysPersistSync(); return; }
            try {
                var data = JSON.parse(raw) || {};
                var o = data.noegler || {};
                OD_API_KEY_IDS.forEach(function (id) {
                    var el = document.getElementById(id);
                    if (el && typeof o[id] === 'string') el.value = o[id];
                });
                if (typeof odVpSyncKey === 'function') odVpSyncKey('api');
                if (typeof odCustomApiRestore === 'function') odCustomApiRestore(data.egneApi || []);
            } catch (e) { }
            odKeysPersistSync();
        }
        function odKeysSummaryUpdate() {
            var el = document.getElementById('od-keys-summary');
            if (!el) return;
            var all = OD_API_KEY_IDS.map(function (id) { return document.getElementById(id); }).filter(function (x) { return x && x.type !== 'hidden'; });
            var set = all.filter(function (x) { return String(x.value || '').trim(); }).length;
            el.textContent = 'API keys & settings saved: ' + set + ' of ' + all.length + '. Stored in this browser.';
        }
        window.odKeysSummaryUpdate = odKeysSummaryUpdate;
        document.addEventListener('input', function (e) {
            if (e.target && e.target.id && e.target.id.indexOf('api-key-') === 0) odKeysSummaryUpdate();
        }, true);
        setTimeout(odKeysSummaryUpdate, 0);
        function odKeysPersistSync() {
            var btn = document.getElementById('od-keys-persist-btn');
            var lbl = document.getElementById('od-keys-persist-label');
            if (!btn) return;
            var dict = odSessDict();
            var on = odKeysPersistEnabled();
            var von = (typeof odVaultEnabled === 'function' && odVaultEnabled());
            btn.classList.toggle('od-keys-on', on || von);
            if (lbl) lbl.textContent = von ? (dict['vault-active'] || 'Krypteret vault aktiv') : (on ? (dict['keys-persist-on'] || 'Browser-lagring: TIL') : (dict['keys-persist-off'] || 'Gem i browser'));
            try { if (typeof odVaultSync === 'function') odVaultSync(); } catch (e) {}
            try { odKeysSummaryUpdate(); } catch (e) {}
        }
        async function odKeysPersistToggle() {
            var dict = odSessDict();
            if (typeof odVaultEnabled === 'function' && odVaultEnabled()) { notifyVault(dict['vault-active'] || 'Krypteret vault er aktiv – slå den fra først'); return; }
            if (odKeysPersistEnabled()) {
                try { localStorage.removeItem(OD_KEYS_PERSIST_KEY); } catch (e) { }
                odKeysPersistSync();
                odKeysStatus(dict['keys-persist-off-msg'] || 'Browser-lagring fra – nøgler nulstilles ved refresh');
                return;
            }
            var warn = dict['keys-persist-confirm'] || 'ADVARSEL: Nøgler gemmes i klar tekst i denne browser. Brug kun på en privat, betroet maskine. Fortsæt?';
            var odKeysOk = window.odAsk ? await window.odAsk(warn, { danger: true, title: 'Save keys in this browser' }) : window.confirm(warn);
            if (!odKeysOk) return;
            odKeysPersistSave(true);
            odKeysPersistSync();
            odKeysStatus(dict['keys-persist-on-msg'] || 'Browser-lagring TIL – nøgler gemmes ukrypteret i denne browser');
        }
        window.odKeysPersistToggle = odKeysPersistToggle;
        window.odKeysPersistEnabled = odKeysPersistEnabled;
        window.odKeysPersistSave = odKeysPersistSave;

        /* v9.479: krypteret vault – API-nøgler + signaturnøgle, PBKDF2 + AES-GCM, auto-lock */
        var OD_VAULT_KEY = 'hugin_keys_vault_v1';
        var OD_VAULT_META = 'hugin_keys_vault_meta_v1';
        var OD_VAULT_SIGNK = 'hugin_evidence_signing_v1';
        var odVaultPass = null, odVaultSigningKey = null, odVaultTimer = null, odVaultSaveTmr = null;
        function odVaultMeta() { try { return JSON.parse(localStorage.getItem(OD_VAULT_META) || 'null'); } catch (e) { return null; } }
        function odVaultEnabled() { var m = odVaultMeta(); return !!(m && m.enabled); }
        function odVaultAutoLockMin() { var m = odVaultMeta(); return (m && m.autoLockMin) ? Number(m.autoLockMin) : 15; }
        function odVaultSetAutoLock(v) {
            var m = odVaultMeta() || { enabled: true };
            m.autoLockMin = Math.max(1, Number(v) || 15);
            try { localStorage.setItem(OD_VAULT_META, JSON.stringify(m)); } catch (e) {}
            if (odVaultPass) odVaultTouch();
            odVaultSync();
        }
        function odVaultTouch() {
            if (!odVaultPass) return;
            clearTimeout(odVaultTimer);
            odVaultTimer = setTimeout(function () { odVaultLock('timeout'); }, odVaultAutoLockMin() * 60000);
        }
        function odVaultCollect() {
            return { noegler: odKeysCollect(), egneApi: (typeof odCustomApiExport === 'function') ? odCustomApiExport() : [] };
        }
        async function odVaultSaveNow(force) {
            if (!force && !odVaultEnabled()) return;
            if (!odVaultPass) return;
            if (!odVaultSigningKey) {
                try { var sk = JSON.parse(localStorage.getItem(OD_VAULT_SIGNK) || 'null'); if (sk && sk.privateJwk) odVaultSigningKey = sk; } catch (e) {}
            }
            var data = odVaultCollect();
            data.signingKey = odVaultSigningKey || null;
            var enc = await odCryptEncryptState(data, odVaultPass);
            try { localStorage.setItem(OD_VAULT_KEY, JSON.stringify(enc)); } catch (e) { notifyVault(odSessDict()['vault-storage-fail'] || 'Kunne ikke gemme vault (plads?)'); }
        }
        function odVaultSaveDebounced() {
            if (!odVaultEnabled() || !odVaultPass) return;
            clearTimeout(odVaultSaveTmr);
            odVaultSaveTmr = setTimeout(function () { odVaultSaveNow().catch(function () {}); }, 800);
        }
        function notifyVault(msg) { if (typeof odKeysStatus === 'function') odKeysStatus(msg); }
        async function odVaultEnable() {
            var dict = odSessDict();
            if (odVaultEnabled()) { if (!odVaultPass) odVaultUnlock(); return; }
            var odVaultWarn = dict['vault-enable-warn'] || 'ADVARSEL: Adgangskoden kan IKKE gendannes. Glemmer du den, er API-nøgler og signaturnøgle tabt for altid. Tag en backup, lige efter nøgleboksen er aktiveret. Fortsæt?';
            var odVaultOk = window.odAsk ? await window.odAsk(odVaultWarn, { danger: true, title: 'Encrypted key vault' }) : window.confirm(odVaultWarn);
            if (!odVaultOk) return;
            var odVaultPwMsg = dict['vault-pw'] || 'Vælg adgangskode til vault (min. 8 tegn):';
            var p1 = window.odAskPrompt ? await window.odAskPrompt(odVaultPwMsg, '', { password: true, title: 'Choose vault password' }) : window.prompt(odVaultPwMsg);
            if (!p1) return;
            if (p1.length < 8) { notifyVault(dict['vault-short'] || 'Adgangskoden skal være mindst 8 tegn'); return; }
            var odVaultPw2Msg = dict['vault-pw2'] || 'Gentag adgangskoden:';
            var p2 = window.odAskPrompt ? await window.odAskPrompt(odVaultPw2Msg, '', { password: true, title: 'Repeat password' }) : window.prompt(odVaultPw2Msg);
            if (p1 !== p2) { notifyVault(dict['vault-mismatch'] || 'Adgangskoderne matcher ikke'); return; }
            odVaultPass = p1;
            try { var sk = JSON.parse(localStorage.getItem(OD_VAULT_SIGNK) || 'null'); if (sk && sk.privateJwk) odVaultSigningKey = sk; } catch (e) {}
            try { await odVaultSaveNow(true); } catch (e) { odVaultPass = null; notifyVault(dict['vault-wrong'] || 'Kryptering fejlede'); return; }
            try { localStorage.setItem(OD_VAULT_META, JSON.stringify({ enabled: true, autoLockMin: odVaultAutoLockMin() })); } catch (e) {}
            try { localStorage.removeItem('od_api_keys_browser'); localStorage.removeItem(OD_VAULT_SIGNK); } catch (e) {}
            odVaultTouch(); odVaultSync(); odKeysDirtySet(false); if(typeof odKeysPersistSync==='function')odKeysPersistSync();
            notifyVault(dict['vault-enabled'] || 'Krypteret vault aktiveret');
            var odBakMsg = dict['vault-backup-offer'] || 'Tag en krypteret backup af nøgleboksen nu? Den kan gendannes på en anden maskine med samme adgangskode.';
            var odBakOk = window.odAsk ? await window.odAsk(odBakMsg, { title: 'Vault backup' }) : window.confirm(odBakMsg);
            if (odBakOk) odVaultBackupExport();
        }
