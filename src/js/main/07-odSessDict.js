        function odSessDict() {
            const sel = document.getElementById('languageSelect');
            return translations[(sel && sel.value) || 'da'] || translations['en'];
        }
        function odB64(u8) { let t = ''; for (let i = 0; i < u8.length; i++) t += String.fromCharCode(u8[i]); return btoa(t); }
        function odB64d(str) { const t = atob(str); const u8 = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u8[i] = t.charCodeAt(i); return u8; }
        async function odCryptKey(pass, salt) {
            const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
            return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 150000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
        }
        async function odCryptEncryptState(state, pass) {
            const salt = crypto.getRandomValues(new Uint8Array(16));
            const iv = crypto.getRandomValues(new Uint8Array(12));
            const key = await odCryptKey(pass, salt);
            const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(JSON.stringify(state)));
            return { krypteret: true, salt: odB64(salt), iv: odB64(iv), payload: odB64(new Uint8Array(ct)) };
        }
        async function odCryptDecryptState(en, pass) {
            const key = await odCryptKey(pass, odB64d(en.salt));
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
            const tid = setTimeout(function () { ctrl.abort(); }, 20000);
            try {
                return await fetch(url, Object.assign({}, opts || {}, { signal: ctrl.signal }));
            } finally { clearTimeout(tid); }
        }
        window.odFetch = odFetch;

        /* ===== v9.63: API-noegler - AES-GCM-krypteret fil, INGEN localStorage ===== */
        var OD_API_KEY_IDS = ['api-proxy-url','api-key-github','api-key-shodan','api-key-censys','api-key-securitytrails','api-key-fofa','api-key-zoomeye','api-key-leakix','api-key-virustotal','api-key-deepseek','api-key-googlecse','api-key-googlecse-cx','api-key-brave','api-key-hunter','api-key-hibp','api-key-dehashed','api-key-urlscan','api-key-greynoise','api-key-ipinfo','api-key-visualping','api-visualping-workspace'];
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
            var pw = window.prompt(dict['keys-pw'] || 'Adgangskode til noeglefilen:');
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
                var pw = window.prompt(dict['keys-pw2'] || 'Adgangskode til noeglefilen:');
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
        }
        function odKeysPersistToggle() {
            var dict = odSessDict();
            if (typeof odVaultEnabled === 'function' && odVaultEnabled()) { notifyVault(dict['vault-active'] || 'Krypteret vault er aktiv – slå den fra først'); return; }
            if (odKeysPersistEnabled()) {
                try { localStorage.removeItem(OD_KEYS_PERSIST_KEY); } catch (e) { }
                odKeysPersistSync();
                odKeysStatus(dict['keys-persist-off-msg'] || 'Browser-lagring fra – nøgler nulstilles ved refresh');
                return;
            }
            var warn = dict['keys-persist-confirm'] || 'ADVARSEL: Nøgler gemmes i klar tekst i denne browser. Brug kun på en privat, betroet maskine. Fortsæt?';
            if (!window.confirm(warn)) return;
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
            if (!window.confirm(dict['vault-enable-warn'] || 'ADVARSEL: Adgangskoden kan IKKE gendannes. Glemmer du den, er API-nøgler og signaturnøgle tabt for altid. Tag en backup, lige efter nøgleboksen er aktiveret. Fortsæt?')) return;
            var p1 = window.prompt(dict['vault-pw'] || 'Vælg adgangskode til vault (min. 8 tegn):');
            if (!p1) return;
            if (p1.length < 8) { notifyVault(dict['vault-short'] || 'Adgangskoden skal være mindst 8 tegn'); return; }
            var p2 = window.prompt(dict['vault-pw2'] || 'Gentag adgangskoden:');
            if (p1 !== p2) { notifyVault(dict['vault-mismatch'] || 'Adgangskoderne matcher ikke'); return; }
            odVaultPass = p1;
            try { var sk = JSON.parse(localStorage.getItem(OD_VAULT_SIGNK) || 'null'); if (sk && sk.privateJwk) odVaultSigningKey = sk; } catch (e) {}
            try { await odVaultSaveNow(true); } catch (e) { odVaultPass = null; notifyVault(dict['vault-wrong'] || 'Kryptering fejlede'); return; }
            try { localStorage.setItem(OD_VAULT_META, JSON.stringify({ enabled: true, autoLockMin: odVaultAutoLockMin() })); } catch (e) {}
            try { localStorage.removeItem('od_api_keys_browser'); localStorage.removeItem(OD_VAULT_SIGNK); } catch (e) {}
            odVaultTouch(); odVaultSync(); odKeysDirtySet(false); if(typeof odKeysPersistSync==='function')odKeysPersistSync();
            notifyVault(dict['vault-enabled'] || 'Krypteret vault aktiveret');
            if (window.confirm(dict['vault-backup-offer'] || 'Tag en krypteret backup af nøgleboksen nu? Den kan gendannes på en anden maskine med samme adgangskode.')) odVaultBackupExport();
        }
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
                if (odVaultEnabled() && !window.confirm(dict['vault-backup-overwrite'] || 'Der findes allerede en nøgleboks i denne browser. Erstat den med backuppen?')) return;
                var pw = window.prompt(dict['vault-unlock-pw'] || 'Adgangskode til vault:');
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
            var pw = window.prompt(dict['vault-unlock-pw'] || 'Adgangskode til vault:');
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
            if (!window.confirm(dict['vault-disable-confirm'] || 'Slå krypteret vault fra? Nøglerne fjernes fra browseren.')) return;
            if (odVaultPass) await odVaultSaveNow().catch(function () {});
            try { if (odVaultSigningKey) localStorage.setItem(OD_VAULT_SIGNK, JSON.stringify(odVaultSigningKey)); } catch (e) {}
            try { localStorage.removeItem(OD_VAULT_KEY); localStorage.removeItem(OD_VAULT_META); } catch (e) {}
            odVaultPass = null; odVaultSigningKey = null; clearTimeout(odVaultTimer); clearTimeout(odVaultSaveTmr);
            odVaultSync(); if(typeof odKeysPersistSync==='function')odKeysPersistSync(); notifyVault(dict['vault-disabled'] || 'Vault slået fra');
        }
