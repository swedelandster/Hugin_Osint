        window.odCaseRender = odCaseRender;
        setTimeout(odCaseRender, 0); /* v9.136: sag-fanen er klar fra start; udskudt som odLogoVerRender, fordi translations deklareres senere i blokken */
        /* ===== v9.139: SAG-DIAGNOSTIK - hvis felterne er 'doede' i browseren, ses aarsagen her som toast ===== */
        function odCaseDiag() {
            try {
                var n = document.getElementById('od-case-name');
                if (!n) return;
                if (typeof n.scrollIntoView === 'function') { try { n.scrollIntoView({ block: 'nearest' }); } catch (e2) {} }
                if (typeof document.elementFromPoint === 'function') {
                    var r = n.getBoundingClientRect();
                    var x = r.left + r.width / 2, y = r.top + r.height / 2;
                    var top = (r.width > 0 && r.height > 0) ? document.elementFromPoint(x, y) : null;
                    if (top && top !== n && !(n.contains && n.contains(top)) && !(top.contains && top.contains(n))) {
                        var besk = '<' + top.tagName + (top.id ? '#' + top.id : ((top.className && typeof top.className === 'string' && top.className) ? '.' + top.className.split(/\s+/)[0] : ''));
                        if (typeof odToast === 'function') odToast(odCaseI18N('case-diag-cover', 'Sag: feltet er daekket af ') + besk + '>', 'warn');
                    }
                }
                var problemer = [];
                if (n.disabled || n.readOnly) problemer.push(odCaseI18N('case-diag-lock', 'navn-felt lasst'));
                var t = document.getElementById('od-case-target');
                if (t && (t.disabled || t.readOnly)) problemer.push(odCaseI18N('case-diag-lock2', 'maal-felt lasst'));
                if (problemer.length && typeof odToast === 'function') odToast(odCaseI18N('case-diag-prefix', 'Opsætning: ') + problemer.join(', '), 'warn');
            } catch (e) {}
        }
        window.odCaseDiag = odCaseDiag;
        /* ===== v9.142: levende tegn-taeller + dialog-fallback-indtastning ===== */
        function odCaseCntOpdater() {
            var n = document.getElementById('od-case-name'), t = document.getElementById('od-case-target');
            var c = document.getElementById('od-case-cnt');
            if (!c) return;
            var antal = ((n && n.value) ? n.value.length : 0) + ((t && t.value) ? t.value.length : 0);
            c.textContent = '' + antal;
        }
        window.odCaseCntOpdater = odCaseCntOpdater;
        Array.prototype.forEach.call(['od-case-name', 'od-case-target'], function (idf) {
            var felt = document.getElementById(idf);
            if (!felt) return;
            ['input', 'keyup', 'change'].forEach(function (hnd) {
                felt.addEventListener(hnd, function () { odCaseCntOpdater(); });
            });
        });
        function odCaseOpretDialog() {
            var nEl = document.getElementById('od-case-name');
            var tEl = document.getElementById('od-case-target');
            var navn = window.prompt(odCaseI18N('case-prompt-name', 'Sag-navn (indtastes i browserens dialogboks):'), (nEl && nEl.value) || '');
            if (navn === null) return;
            var maal = window.prompt(odCaseI18N('case-prompt-target', 'Mål - domæne/person/brugernavn (kan være tom):'), (tEl && tEl.value) || '');
            if (maal === null) return;
            if (nEl) { nEl.value = String(navn); }
            if (tEl) { tEl.value = String(maal); }
            odCaseCntOpdater();
            odCaseOpret();
        }
        window.odCaseOpretDialog = odCaseOpretDialog;
        /* ===== v9.145: selvtest - diagnose skrevet FAST ind i Sag-kortet, ikke som forsvindende toast ===== */
        function odCaseSelvtest() {
            var ud = document.getElementById('od-case-selftest');
            if (!ud) return;
            var lin = [];
            var T = function (k, fald, r, r2) { var t = odCaseI18N(k, fald); if (r !== undefined) t = t.replace('{r}', String(r)); if (r2 !== undefined) t = t.replace('{r2}', String(r2)); return t; };
            var n = document.getElementById('od-case-name');
            var t2 = document.getElementById('od-case-target');
            lin.push(T('case-st-fields', 'Felter fundet: {r}', (n && t2) ? odCaseI18N('case-st-yes', 'JA') : 'NEJ - sigen mangler!'));
            if (n) lin.push(T('case-st-lock', 'Navn-felt laast (disabled/readOnly): {r}', (n.disabled || n.readOnly) ? odCaseI18N('case-st-lockyes', 'JA - PROBLEM') : odCaseI18N('case-st-no', 'nej')));
            if (n) {
                try { n.focus(); var ae = document.activeElement; lin.push(T('case-st-focus', 'Fokus kan saettes i feltet: {r}', (ae === n) ? odCaseI18N('case-st-yes', 'JA') : T('case-st-stolen', 'NEJ - stjaelet af <{r}>', ((ae && ae.tagName) || '?') + ((ae && ae.id) ? '#' + ae.id : '')))); } catch (e) { lin.push(T('case-st-focus', 'Fokus kan saettes i feltet: {r}', T('case-st-err', 'fejl: {r}', e.message))); }
            }
            if (n && typeof document.elementFromPoint === 'function' && typeof n.getBoundingClientRect === 'function') {
                try {
                    var r = n.getBoundingClientRect();
                    var top = (r.width > 0 && r.height > 0) ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
                    lin.push(T('case-st-cover', 'Feltet ligger oeverst ved klik-punkt: {r}', (!top || top === n || (n.contains && n.contains(top))) ? odCaseI18N('case-st-yes', 'JA') : T('case-st-covered', 'NEJ - daekket af <{r}>', top.tagName + (top.id ? '#' + top.id : ''))));
                } catch (e) { lin.push(T('case-st-cover', 'Feltet ligger oeverst ved klik-punkt: {r}', T('case-st-err', 'fejl: {r}', e.message))); }
            }
            if (n && typeof getComputedStyle === 'function') {
                try { var cs = getComputedStyle(n); lin.push(T('case-st-color', 'Tekstfarve: {r} | Baggrund: {r2}', cs.color, cs.backgroundColor)); } catch (e) { lin.push(T('case-st-color', 'Tekstfarve: {r} | Baggrund: {r2}', T('case-st-err', 'fejl: {r}', e.message), '')); }
            }
            if (n) {
                try {
                    var ga = 0;
                    n.addEventListener('input', function () { ga++; });
                    var forrig = n.value;
                    n.value = 'x';
                    if (typeof n.dispatchEvent === 'function' && typeof Event === 'function') n.dispatchEvent(new Event('input'));
                    lin.push(T('case-st-event', 'Input-event rammer siden: {r}', (ga > 0) ? odCaseI18N('case-st-yes', 'JA') : odCaseI18N('case-st-eventno', 'NEJ - PROBLEM')));
                    n.value = forrig;
                    if (typeof odCaseCntOpdater === 'function') odCaseCntOpdater();
                } catch (e) { lin.push(T('case-st-event', 'Input-event rammer siden: {r}', T('case-st-err', 'fejl: {r}', e.message))); }
            }
            try {
                var sager = odCases();
                lin.push(T('case-st-cases', 'Gemte sager: {r}', String(sager.length) + (sager.length ? ' (' + sager.map(function (c) { return c.navn; }).join(', ') + ')' : odCaseI18N('case-st-none', ' - ingen endnu'))));
            } catch (e) { lin.push(T('case-st-cases', 'Gemte sager: {r}', T('case-st-err', 'fejl: {r}', e.message))); }
            ud.innerHTML = '<div style="border:1px solid var(--border,#334155);border-radius:8px;padding:10px;margin-top:10px;font-size:12px;line-height:1.8;white-space:pre-wrap;background:var(--bg,#0f1115);">' + lin.map(function (l) { return '\u2022 ' + l; }).join('\n') + '</div>';
            if (typeof odToast === 'function') odToast(odCaseI18N('case-selftest-done', 'Selvtest faerdig - resultatet staaer nu fast i Sag-kortet'), 'ok');
        }
        window.odCaseSelvtest = odCaseSelvtest;
        /* v9.140: skarpe additional tests i odCaseDiag - fokus-stjaeling, usynlig tekst, og engangs-kvittering pa input */
        var odCaseDiagBase = odCaseDiag;
        odCaseDiag = function () {
            odCaseDiagBase();
            try {
                var n = document.getElementById('od-case-name');
                if (!n) return;
                try { n.focus(); } catch (e3) {}
                var akt = document.activeElement;
                if (akt !== n) {
                    if (typeof odToast === 'function') odToast(odCaseI18N('case-diag-focus', 'Sag: fokus blev stjaelet af <' + ((akt && akt.tagName) || '?') + ((akt && akt.id) ? '#' + akt.id : '') + '>. Klik direkte i feltet og skriv straks.'), 'warn');
                    return;
                }
                if (typeof getComputedStyle === 'function') {
                    var cs = getComputedStyle(n);
                    var ft = (cs.color || '').match(/\d+/g), bg = (cs.backgroundColor || '').match(/\d+/g);
                    if (ft && ft.length >= 3 && bg && bg.length >= 3) {
                        var af = Math.abs((+ft[0]) - (+bg[0])) + Math.abs((+ft[1]) - (+bg[1])) + Math.abs((+ft[2]) - (+bg[2]));
                        if (af < 60 && typeof odToast === 'function') odToast(odCaseI18N('case-diag-invis', 'Sag: teksten er naesten samme farve som baggrunden - muligvis usynlig (tekst ') + cs.color + ', baggrund ' + cs.backgroundColor + ')', 'warn');
                    }
                }
            } catch (e) {}
        };
        window.odCaseDiag = odCaseDiag;
        /* v9.140: engangs-kvittering - forste tastetryk i et sag-felt giver en groen toast, ellers naar tasten aldrig feltet */
        Array.prototype.forEach.call(['od-case-name', 'od-case-target'], function (idf) {
            var felt = document.getElementById(idf);
            if (!felt) return;
            felt.addEventListener('input', function () {
                if (window.__odCaseInputSet) return;
                window.__odCaseInputSet = true;
                try { if (typeof odToast === 'function') odToast(odCaseI18N('case-diag-typed', 'Sag: input virker - tekst registreret'), 'ok'); } catch (e) {}
            });
        });
        /* v9.139: selvtest 800 ms efter boot - opdager manglende/beroevede felter og fejl-placeret sektion */
        setTimeout(function () {
            try {
                var sec = document.getElementById('od-case-card'); /* v9.159: kortet er flyttet til dashboard */
                var navn = document.getElementById('od-case-name');
                var maal = document.getElementById('od-case-target');
                var sel = document.getElementById('od-case-sel');
                var problemer = [];
                if (!sec) problemer.push(odCaseI18N('case-diag-nosec', 'sektion mangler'));
                if (!navn || !maal || !sel) problemer.push(odCaseI18N('case-diag-nofield', 'felter mangler'));
                if (sec && document.querySelector('main.workspace') && !document.querySelector('main.workspace').contains(sec)) problemer.push(odCaseI18N('case-diag-outside', 'sektion ligger udenfor main'));
                if (problemer.length && typeof odToast === 'function') odToast(odCaseI18N('case-diag-prefix', 'Opsætning: ') + problemer.join(', '), 'warn');
            } catch (e) {}
        }, 800);

        function switchMode(mode) {
            currentMode = mode;
            document.getElementById('section-single').style.display = (mode === 'single') ? 'block' : 'none';
            document.getElementById('section-batch').style.display = (mode === 'batch') ? 'block' : 'none';
            updateDork();
        }

        function odSetMode(mode) {
            switchMode(mode);
            var btn = document.getElementById('od-mode-btn');
            if (!btn) return;
            var lang = (document.getElementById('languageSelect') && document.getElementById('languageSelect').value) || 'da';
            var tr = (typeof translations !== 'undefined' && translations[lang]) || {};
            var key = (mode === 'batch') ? 'mode-single' : 'mode-batch';
            btn.setAttribute('data-key', key);
            btn.textContent = tr[key] || ((mode === 'batch') ? 'Enkelt Søgning (Single)' : 'Batch-søgning (Multi-target)');
        }

        function toggleSearchMode(btn) {
            odSetMode(currentMode === 'batch' ? 'single' : 'batch');
            if (currentMode === 'batch') {
                var host = document.getElementById('section-batch');
                var det = host ? host.closest('details') : null;
                if (det) det.setAttribute('open', '');
                if (host) { host.scrollIntoView({behavior: 'smooth', block: 'center'}); var ta = document.getElementById('dork-batch-sites'); if (ta) setTimeout(function(){ ta.focus(); }, 350); }
            }
        }

        function insertLogicalOp(op) {
            const kw = document.getElementById('dork-keywords');
            const current = kw.value.replace(/\s+$/, '');
            const lastToken = current.split(/\s+/).pop();
            if (lastToken === op) { kw.focus(); updateDork(); return; }
            kw.value = current ? `${current} ${op} ` : `${op} `;
            kw.focus();
            updateDork();
        }

        function insertInurlPattern(pattern) {
            const inurl = document.getElementById('dork-inurl');
            inurl.value = inurl.value.trim() ? `${inurl.value.trim()} ${pattern}` : pattern;
            inurl.focus();
            updateDork();
        }

        function updateDork() {
            const excludeSite = document.getElementById('dork-exclude-site').value.trim();
            const excludeInurl = document.getElementById('dork-exclude-inurl').value.trim();
            const excludeIntitle = document.getElementById('dork-exclude-intitle').value.trim();
            const excludeIntext = document.getElementById('dork-exclude-intext').value.trim();
            const excludeFiletype = document.getElementById('dork-exclude-filetype').value.trim();
            const excludeWords = document.getElementById('dork-exclude-words') ? document.getElementById('dork-exclude-words').value.trim() : '';
            const orRaw = document.getElementById('dork-or').value.trim();
            const subdomains = document.getElementById('dork-subdomains').checked;
            const filetype = document.getElementById('dork-filetype').value.trim();
            const inurl = document.getElementById('dork-inurl').value.trim();
            const intitle = document.getElementById('dork-intitle').value.trim();
            const intext = document.getElementById('dork-intext').value.trim();
            const keywords = document.getElementById('dork-keywords').value.trim();
            const inanchor = document.getElementById('dork-inanchor').value.trim();
            const numrange = document.getElementById('dork-numrange').value.trim();
            const after = document.getElementById('dork-after').value.trim();
            const before = document.getElementById('dork-before').value.trim();
            const allintitle = document.getElementById('dork-allintitle').value.trim();
            const allinurl = document.getElementById('dork-allinurl').value.trim();
            const allintext = document.getElementById('dork-allintext').value.trim();
            const imgsize = document.getElementById('dork-imgsize') ? document.getElementById('dork-imgsize').value.trim() : '';
            const licenseSel = document.getElementById('dork-license');
            const license = licenseSel ? licenseSel.value : '';

            const allinPrefix = allintitle ? `allintitle:${allintitle}`
                : allinurl ? `allinurl:${allinurl}`
                : allintext ? `allintext:${allintext}`
                : '';

            const resultBox = document.getElementById('dork-output');
            const healthBox = document.getElementById('dork-health');
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];

            if (currentMode === 'single') {
                const site = document.getElementById('dork-site').value.trim();
                let parts = [];
                if (site) parts.push(`site:${subdomains ? '*.' + site : site}`);
                splitExclusions(excludeSite).forEach(d => parts.push(`-site:${d}`));
                splitExclusions(excludeInurl).forEach(d => parts.push(`-inurl:${d}`));
                splitExclusions(excludeIntitle).forEach(d => parts.push(`-intitle:${d}`));
                splitExclusions(excludeIntext).forEach(d => parts.push(`-intext:${d}`));
                splitExclusions(excludeFiletype).forEach(d => parts.push(`-filetype:${d}`));
                splitExclusions(excludeWords).forEach(d => parts.push(`-${d}`));
                if (imgsize) parts.push(`imgsize:${imgsize}`);
                if (license) parts.push(`license:${license}`);
                if (filetype) parts.push(`filetype:${filetype}`);
                if (inurl) parts.push(`inurl:${inurl}`);
                if (intitle) parts.push(`intitle:"${intitle}"`);
                if (intext) parts.push(`intext:"${intext}"`);
                if (keywords) parts.push(cleanQuery(keywords));
                const orList = splitExclusions(orRaw).map(t => t.includes(':') ? t : `"${t}"`);
                if (orList.length) parts.push(orList.join(' OR '));
                if (inanchor) parts.push(`inanchor:"${inanchor}"`);
                if (numrange) parts.push(`numrange:${numrange}`);
                if (after) parts.push(`after:${after}`);
                if (before) parts.push(`before:${before}`);

                if (parts.length > 0) {
                    const fullDork = allinPrefix ? `${allinPrefix} ${parts.join(' ')}` : parts.join(' ');
                    resultBox.textContent = fullDork;
                    resultBox.setAttribute('data-active', 'true');
                    resultBox.hidden = false;
                    const allinCount = [allintitle, allinurl, allintext].filter(Boolean).length;
                    const dateInvalid = after && before && after > before;
                    const warnings = [];
                    if (allinCount > 1) warnings.push(dict["warn-allin"] || "Advarsel: Brug kun én allin-operator ad gangen – kun den første anvendes");
                    if (dateInvalid) warnings.push(dict["warn-dates"] || "Advarsel: 'Efter dato' ligger efter 'Før dato'");
                    const dorkWords = fullDork.split(/\s+/).length;
                    if (dorkWords > 32 || fullDork.length > 256) {
                        warnings.push((dict["warn-length"] || "Advarsel: Dorken er meget lang og kan blive afkortet af Google") + ` (${fullDork.length} / 256 tegn, ${dorkWords} / 32 ord)`);
                    }
                    [site, ...splitExclusions(excludeSite)].forEach(d => {
                        if (d && !isValidDomain(d)) warnings.push((dict["warn-domain"] || "Advarsel: Ugyldigt domæneformat") + `: "${d}"`);
                    });
                    setHealthTooltip(healthBox, warnings);
                    if (warnings.length) {
                        healthBox.innerText = warnings[0];
                        healthBox.style.color = "#f59e0b";
                        healthBox.classList.remove("od-waiting");
                    } else {
                        healthBox.innerText = dict["status-precise"] || "Status: Målrettet og præcis";
                        healthBox.style.color = "#4ade80";
                        healthBox.classList.remove("od-waiting");
                    }
                } else {
                    resetOutputState(healthBox, resultBox);
                }
            } else {
                const batchText = document.getElementById('dork-batch-sites').value.trim();
                const sites = batchText.split('\n').map(s => s.trim()).filter(s => s.length > 0);
                if (sites.length > 0) {
                    const commonParts = [];
                    splitExclusions(excludeSite).forEach(d => commonParts.push(`-site:${d}`));
                    splitExclusions(excludeInurl).forEach(d => commonParts.push(`-inurl:${d}`));
                    splitExclusions(excludeIntitle).forEach(d => commonParts.push(`-intitle:${d}`));
                    splitExclusions(excludeIntext).forEach(d => commonParts.push(`-intext:${d}`));
                    splitExclusions(excludeFiletype).forEach(d => commonParts.push(`-filetype:${d}`));
                    splitExclusions(excludeWords).forEach(d => commonParts.push(`-${d}`));
                    if (imgsize) commonParts.push(`imgsize:${imgsize}`);
                    if (license) commonParts.push(`license:${license}`);
                    if (filetype) commonParts.push(`filetype:${filetype}`);
                    if (inurl) commonParts.push(`inurl:${inurl}`);
                    if (intitle) commonParts.push(`intitle:"${intitle}"`);
                    if (intext) commonParts.push(`intext:"${intext}"`);
                    if (keywords) commonParts.push(cleanQuery(keywords));
                    const orList = splitExclusions(orRaw).map(t => t.includes(':') ? t : `"${t}"`);
                    if (orList.length) commonParts.push(orList.join(' OR '));
                    if (inanchor) commonParts.push(`inanchor:"${inanchor}"`);
                    if (numrange) commonParts.push(`numrange:${numrange}`);
                    if (after) commonParts.push(`after:${after}`);
                    if (before) commonParts.push(`before:${before}`);
                    const suffix = commonParts.length ? ' ' + commonParts.join(' ') : '';
                    const batchDorks = sites.map(s => `${allinPrefix ? allinPrefix + ' ' : ''}site:${subdomains ? '*.' + s : s}${suffix}`);
                    resultBox.textContent = batchDorks.join('\n');
                    resultBox.setAttribute('data-active', 'true');
                    /* v8.64: batchliste synlig + udvidelig */
                    resultBox.hidden = false;
                    resultBox.style.maxHeight = '300px';
                    resultBox.style.overflowY = 'auto';
                    resultBox.style.resize = 'vertical';
                    const warnings = [];
                    const dateInvalid = after && before && after > before;
                    if (dateInvalid) warnings.push(dict["warn-dates"] || "Advarsel: 'Efter dato' ligger efter 'Før dato'");
                    const invalidDomains = sites.filter(s => !isValidDomain(s));
                    if (invalidDomains.length) warnings.push((dict["warn-domain"] || "Advarsel: Ugyldigt domæneformat") + `: ${invalidDomains.join(', ')}`);
                    const longestDork = Math.max(...batchDorks.map(d => d.length));
                    if (longestDork > 256) warnings.push((dict["warn-length"] || "Advarsel: Dorken er meget lang og kan blive afkortet af Google") + ` (${longestDork} / 256 tegn)`);
                    setHealthTooltip(healthBox, warnings);
                    if (warnings.length) {
                        healthBox.innerText = warnings.join(' · ');
                        healthBox.style.color = "#f59e0b";
                        healthBox.classList.remove("od-waiting");
                    } else {
                        healthBox.innerText = (dict["status-batch"] || "Status: Batch mode aktiv") + ` (${sites.length})`;
                        healthBox.style.color = "#4ade80";
                        healthBox.classList.remove("od-waiting");
                    }
                } else {
                    resetOutputState(healthBox, resultBox);
                }
            }
        }

        /* Vis alle advarsler som tooltip på statuslinjen – teksten viser kun den første */
        function setHealthTooltip(healthBox, warnings) {
            if (warnings && warnings.length) {
                healthBox.classList.add('has-tip');
                healthBox.setAttribute('data-tip', warnings.join('  •  '));
            } else {
                healthBox.classList.remove('has-tip');
                healthBox.removeAttribute('data-tip');
            }
        }

        function resetOutputState(healthBox, resultBox) {
            resultBox.removeAttribute('data-active');
            resultBox.hidden = true;
            setHealthTooltip(healthBox, []);
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];
            healthBox.innerText = dict["status-waiting"] || "Status: Afventer input";
            /* v9.49: ryd inline-farven, så .od-waiting's røde puls vises */
            healthBox.style.color = "";
            healthBox.classList.add("od-waiting");
            resultBox.innerText = dict["default-result"] || "Indtast søgekriterier...";
        }

        function setPresetField(id, value) {
            const field = document.getElementById(id);
            const additive = document.getElementById('preset-additive').checked;
            const current = field.value.trim();
            if (additive && current) {
                const tokens = current.split(/\s+/);
                if (!tokens.includes(value)) field.value = `${current} ${value}`;
            } else {
                field.value = value;
            }
        }

        var OD_PRESET_SEEN_KEY = 'od-preset-count-seen-v1';
        function odPresetBadgeRender(cats, subs){
          var b=document.getElementById('od-preset-count'); if(!b) return;
          b.innerHTML='<span class="od-pc-cats">'+cats+'</span><span class="od-pc-sep">/</span><span class="od-pc-presets">'+subs+'</span>';
          b.classList.add('od-pc-split');
          b.setAttribute('aria-label', cats+' / '+subs);
          var seen=0; try{ seen=parseInt(odLsGet(OD_PRESET_SEEN_KEY)||'0',10)||0; }catch(e){}
          b.classList.toggle('od-pc-new', subs>seen);
        }
        function odPresetSeenMark(){
          var sel=document.getElementById('dork-preset-category'); if(!sel) return;
          var subs=sel.querySelectorAll('option[value]:not([value=""])').length;
          try{ odLsSet(OD_PRESET_SEEN_KEY, String(subs)); }catch(e){}
          var b=document.getElementById('od-preset-count'); if(b) b.classList.remove('od-pc-new');
        }
        function odPresetBadgeInit(){
          var sel=document.getElementById('dork-preset-category'); if(!sel || sel.getAttribute('data-od-pc-bound')==='1') return;
          sel.setAttribute('data-od-pc-bound','1');
          var card=sel.closest('details.card');
          if(card) card.addEventListener('toggle', function(){ if(card.open) odPresetSeenMark(); });
          sel.addEventListener('change', odPresetSeenMark);
          sel.addEventListener('focus', odPresetSeenMark);
          if(card && card.open) odPresetSeenMark();
        }
        function odPresetCountUpdate(){
          var sel=document.getElementById('dork-preset-category'); if(!sel) return;
          var cats=sel.querySelectorAll('optgroup').length;
          var subs=sel.querySelectorAll('option[value]:not([value=""])').length;
          odPresetBadgeRender(cats,subs);
          odPresetBadgeInit();
        }
