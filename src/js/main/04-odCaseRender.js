        function odCaseRender() {
            var l = odCases(); var activeId = odLsGet('od-case-active');
            var listEl = document.getElementById('od-case-list');
            var detEl = document.getElementById('od-case-detail');
            var selEl = document.getElementById('od-case-sel');
            var statEl = document.getElementById('od-case-status');
            if (!listEl || !detEl) return;
            /* v9.138: dropdown + status label in load/save style */
            if (selEl) {
                selEl.innerHTML = l.map(function (c) {
                    return '<option value="' + esc(c.id) + '"' + (c.id === activeId ? ' selected' : '') + '>' + esc(c.name) + (c.target? ' (' + esc(c.target) + ')': '') + ' [' + c.log.length + ']</option>';
                }).join('');
            }
            if (statEl) {
                var a = odCaseFind(activeId);
                statEl.textContent = a ? ' ' + a.name + (a.target ? ' ·  ' + a.target : '') + ' (' + a.log.length + ')' : odCaseI18N('case-none', 'No case selected.');
            }
            if (!l.length) { listEl.innerHTML = ''; detEl.innerHTML = '<p style="color:var(--text-muted);font-size:13px;">' + esc(odCaseI18N('case-none', 'No case selected.')) + '</p>'; return; }
            listEl.innerHTML = l.map(function (c) {
                var isActive = c.id === activeId;
                return '<div style="border:1px solid var(--border,#334155);border-radius:8px;padding:8px 10px;margin-bottom:6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;' + (isActive ? 'background:var(--bg-card,#111a2e);' : '') + '">'
                    + '<strong style="font-size:13px;">' + esc(c.name) + '</strong>'
                    + (isActive ? ' <span style="font-size:11px;color:var(--ok,#22c55e);">' + esc(odCaseI18N('case-active', ' Active')) + '</span>' : '')
                    + (c.target ? ' <span style="font-size:12px;color:var(--text-muted);">' + esc(c.target) + '</span>' : '')
                    + ' <span style="font-size:12px;color:var(--text-muted);">' + c.log.length + '</span>'
                    + '<span style="flex:1;"></span>'
                    + (isActive ? '' : '<button type="button" class="dash-btn" style="font-size:11px;" data-odc-activate="' + c.id + '">' + esc(odCaseI18N('case-activate', 'Make active')) + '</button>')
                    + '<button type="button" class="dash-btn" style="font-size:11px;" data-odc-delete="' + c.id + '">' + esc(odCaseI18N('case-del-btn', ' Delete setup')) + '</button>'
                    + '</div>';
            }).join('');
            Array.prototype.forEach.call(listEl.querySelectorAll('[data-odc-activate]'), function (b) { b.onclick = function () { odCaseActivate(b.getAttribute('data-odc-activate')); }; });
            Array.prototype.forEach.call(listEl.querySelectorAll('[data-odc-delete]'), function (b) { b.onclick = function () { odCaseDeleteArm(b.getAttribute('data-odc-delete'), b); }; });
            var c = odCaseFind(activeId);
            if (!c) { detEl.innerHTML = '<p style="color:var(--text-muted);font-size:13px;">' + esc(odCaseI18N('case-none', 'No case selected.')) + '</p>'; return; }
            var logShow = odCaseLogFilter ? c.log.filter(function (e) { return e.source === odCaseLogFilter; }) : c.log;
            var logHtml = logShow.length ? logShow.map(function (e) {
                var d = new Date(e.ts); var moment = d.toISOString().slice(0, 16).replace('T', ' ');
                return '<div style="border-left:2px solid var(--accent,#0e7490);padding:4px 8px;margin-bottom:4px;font-size:12px;">'
                    + '<span style="color:var(--text-muted);">' + esc(moment) + '</span> <strong>[' + esc(e.source) + ']</strong> ' + esc(e.text)
                    + (e.detail ? '<details style="margin-top:2px;"><summary style="display:flex;align-items:center;gap:8px;justify-content:flex-start; cursor:pointer;color:var(--text-muted);">…</summary><pre style="white-space:pre-wrap;word-break:break-all;margin:4px 0;">' + esc(e.detail) + '</pre></details>' : '')
                    + '</div>';
            }).join('') : '<p style="color:var(--text-muted);font-size:12px;">' + esc(odCaseI18N('case-log-empty', 'No events logged yet.')) + '</p>';
            var logFilterHtml = (function(){ var ks = []; c.log.forEach(function (e) { var k = e.source || ''; if (k && ks.indexOf(k) < 0) ks.push(k); }); if (!ks.length) return ''; var opts = '<option value="">' + esc(odCaseI18N('case-log-all', 'All sources')) + '</option>' + ks.map(function (k) { return '<option value="' + esc(k) + '"' + (k === odCaseLogFilter ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join(''); return '<div style="margin:6px 0 4px;"><label style="font-size:12px;color:var(--text-muted);margin-right:6px;">' + esc(odCaseI18N('case-log-filter', 'Filter by source:')) + '</label><select onchange="odCaseLogFilterSet(this.value)" style="font-size:12px;padding:2px 6px;background:var(--bg,#0f1115);color:var(--text,#e2e8f0);border:1px solid var(--border,#334155);border-radius:6px;">' + opts + '</select></div>'; })();
            detEl.innerHTML = '<div style="border-top:1px solid var(--border,#334155);padding-top:10px;">'
                + '<div style="font-size:13px;font-weight:600;margin-bottom:6px;">' + esc(odCaseI18N('case-target', 'Target')) + ': ' + esc(c.target || '-') + '</div>'
                + '<textarea onchange="odCaseNotesSave(this.value)" placeholder="' + esc(odCaseI18N('case-notes', 'Notes')) + '" style="width:100%;min-height:54px;font-size:12px;padding:6px 8px;background:var(--bg,#0f1115);color:var(--text,#e2e8f0);border:1px solid var(--border,#334155);border-radius:6px;box-sizing:border-box;">' + esc(c.notes || '') + '</textarea>'
                + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0;">'
                + '<button type="button" class="dash-btn" style="font-size:11px;" onclick="odCaseExport()" data-key="case-export"> ' + esc(odCaseI18N('case-export', 'Export case (JSON)')) + '</button>'
                + '<button type="button" class="dash-btn" style="font-size:11px;" onclick="odCaseRapport()" data-key="case-report">' + esc(odCaseI18N('case-report', 'Report (Markdown)')) + '</button>'
                + '<button type="button" class="dash-btn" style="font-size:11px;" onclick="odCaseClearLog()" data-key="case-clear-log">' + esc(odCaseI18N('case-clear-log', 'Clear log')) + '</button>'
                + '</div>'
                + logFilterHtml + '<div style="font-size:13px;font-weight:600;margin:6px 0;">' + esc(odCaseI18N('case-log', 'Event log')) + ' (' + logShow.length + '/' + c.log.length + ')</div>'
                + logHtml + '</div>';
        }
        window.odCaseRender = odCaseRender;
        setTimeout(odCaseRender, 0); /* v9.136: the case tab is ready from the start; deferred like odLogoVerRender because translations are declared later in the block */
        /* v9.698: internal diagnostics are opt-in only (localStorage hugin_case_diag=1,
           ?diag=1 or window.OD_CASE_DIAG=true) so normal users never see developer
           toasts when they open a tab. */
        function odCaseDiagEnabled() {
            try {
                if (window.OD_CASE_DIAG === true) return true;
                if (/[?&]diag=1(?:&|$)/.test(window.location.search || '')) return true;
                return window.localStorage && localStorage.getItem('hugin_case_diag') === '1';
            } catch (e) { return false; }
        }
        /* ===== v9.139: CASE DIAGNOSTICS - if the fields are 'dead' in the browser, the cause is shown here as a toast ===== */
        function odCaseDiag() {
            if (!odCaseDiagEnabled()) return;
            try {
                var n = document.getElementById('od-case-name');
                if (!n) return;
                if (typeof n.scrollIntoView === 'function') { try { n.scrollIntoView({ block: 'nearest' }); } catch (e2) {} }
                if (typeof document.elementFromPoint === 'function') {
                    var r = n.getBoundingClientRect();
                    var x = r.left + r.width / 2, y = r.top + r.height / 2;
                    var top = (r.width > 0 && r.height > 0) ? document.elementFromPoint(x, y) : null;
                    if (top && top !== n && !(n.contains && n.contains(top)) && !(top.contains && top.contains(n))) {
                        var coverDesc = '<' + top.tagName + (top.id ? '#' + top.id : ((top.className && typeof top.className === 'string' && top.className) ? '.' + top.className.split(/\s+/)[0] : ''));
                        if (typeof odToast === 'function') odToast(odCaseI18N('case-diag-cover', 'Case: the field is covered by ') + coverDesc + '>', 'warn');
                    }
                }
                var issues = [];
                if (n.disabled || n.readOnly) issues.push(odCaseI18N('case-diag-lock', 'name field locked'));
                var t = document.getElementById('od-case-target');
                if (t && (t.disabled || t.readOnly)) issues.push(odCaseI18N('case-diag-lock2', 'target field locked'));
                if (issues.length && typeof odToast === 'function') odToast(odCaseI18N('case-diag-prefix', 'Setup: ') + issues.join(', '), 'warn');
            } catch (e) {}
        }
        window.odCaseDiag = odCaseDiag;
        /* ===== v9.142: live character counter + dialog fallback input ===== */
        function odCaseCountUpdate() {
            var n = document.getElementById('od-case-name'), t = document.getElementById('od-case-target');
            var c = document.getElementById('od-case-cnt');
            if (!c) return;
            var total = ((n && n.value) ? n.value.length : 0) + ((t && t.value) ? t.value.length : 0);
            c.textContent = '' + total;
        }
        window.odCaseCountUpdate = odCaseCountUpdate;
        Array.prototype.forEach.call(['od-case-name', 'od-case-target'], function (idf) {
            var input = document.getElementById(idf);
            if (!input) return;
            ['input', 'keyup', 'change'].forEach(function (hnd) {
                input.addEventListener(hnd, function () { odCaseCountUpdate(); });
            });
        });
        async function odCaseCreateDialog() {
            var nEl = document.getElementById('od-case-name');
            var tEl = document.getElementById('od-case-target');
            var odNameMsg = odCaseI18N('case-prompt-name', 'Case name:');
            var label = window.odAskPrompt ? await window.odAskPrompt(odNameMsg, (nEl && nEl.value) || '', { title: 'New case' }) : window.prompt(odNameMsg, (nEl && nEl.value) || '');
            if (label === null) return;
            var odTargetMsg = odCaseI18N('case-prompt-target', 'Target – domain/person/username (optional):');
            var goal = window.odAskPrompt ? await window.odAskPrompt(odTargetMsg, (tEl && tEl.value) || '', { title: 'New case' }) : window.prompt(odTargetMsg, (tEl && tEl.value) || '');
            if (goal === null) return;
            if (nEl) { nEl.value = String(label); }
            if (tEl) { tEl.value = String(goal); }
            odCaseCountUpdate();
            odCaseCreate();
        }
        window.odCaseCreateDialog = odCaseCreateDialog;
        /* ===== v9.145: self-test - diagnostics written PERMANENTLY into the Case card, not as a disappearing toast ===== */
        function odCaseSelfTest() {
            var ud = document.getElementById('od-case-selftest');
            if (!ud) return;
            var lin = [];
            var T = function (k, drop, r, r2) { var t = odCaseI18N(k, drop); if (r !== undefined) t = t.replace('{r}', String(r)); if (r2 !== undefined) t = t.replace('{r2}', String(r2)); return t; };
            var n = document.getElementById('od-case-name');
            var t2 = document.getElementById('od-case-target');
            lin.push(T('case-st-fields', 'Fields found: {r}', (n && t2) ? odCaseI18N('case-st-yes', 'YES') : 'NO - the case is missing!'));
            if (n) lin.push(T('case-st-lock', 'Name field locked (disabled/readOnly): {r}', (n.disabled || n.readOnly) ? odCaseI18N('case-st-lockyes', 'YES - PROBLEM') : odCaseI18N('case-st-no', 'no')));
            if (n) {
                try { n.focus(); var ae = document.activeElement; lin.push(T('case-st-focus', 'Focus can be set in the field: {r}', (ae === n) ? odCaseI18N('case-st-yes', 'YES') : T('case-st-stolen', 'NO - stolen by <{r}>', ((ae && ae.tagName) || '?') + ((ae && ae.id) ? '#' + ae.id : '')))); } catch (e) { lin.push(T('case-st-focus', 'Focus can be set in the field: {r}', T('case-st-err', 'error: {r}', e.message))); }
            }
            if (n && typeof document.elementFromPoint === 'function' && typeof n.getBoundingClientRect === 'function') {
                try {
                    var r = n.getBoundingClientRect();
                    var top = (r.width > 0 && r.height > 0) ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
                    lin.push(T('case-st-cover', 'The field is on top at the click point: {r}', (!top || top === n || (n.contains && n.contains(top))) ? odCaseI18N('case-st-yes', 'YES') : T('case-st-covered', 'NO - covered by <{r}>', top.tagName + (top.id ? '#' + top.id : ''))));
                } catch (e) { lin.push(T('case-st-cover', 'The field is on top at the click point: {r}', T('case-st-err', 'error: {r}', e.message))); }
            }
            if (n && typeof getComputedStyle === 'function') {
                try { var cs = getComputedStyle(n); lin.push(T('case-st-color', 'Text color: {r} | Background: {r2}', cs.color, cs.backgroundColor)); } catch (e) { lin.push(T('case-st-color', 'Text color: {r} | Background: {r2}', T('case-st-err', 'error: {r}', e.message), '')); }
            }
            if (n) {
                try {
                    var ga = 0;
                    n.addEventListener('input', function () { ga++; });
                    var forrig = n.value;
                    n.value = 'x';
                    if (typeof n.dispatchEvent === 'function' && typeof Event === 'function') n.dispatchEvent(new Event('input'));
                    lin.push(T('case-st-event', 'Input event reaches the page: {r}', (ga > 0) ? odCaseI18N('case-st-yes', 'YES') : odCaseI18N('case-st-eventno', 'NO - PROBLEM')));
                    n.value = forrig;
                    if (typeof odCaseCountUpdate === 'function') odCaseCountUpdate();
                } catch (e) { lin.push(T('case-st-event', 'Input event reaches the page: {r}', T('case-st-err', 'error: {r}', e.message))); }
            }
            try {
                var records = odCases();
                lin.push(T('case-st-cases', 'Saved setups: {r}', String(records.length) + (records.length ? ' (' + records.map(function (c) { return c.name; }).join(', ') + ')' : odCaseI18N('case-st-none', ' - none yet'))));
            } catch (e) { lin.push(T('case-st-cases', 'Saved setups: {r}', T('case-st-err', 'error: {r}', e.message))); }
            ud.innerHTML = '<div style="border:1px solid var(--border,#334155);border-radius:8px;padding:10px;margin-top:10px;font-size:12px;line-height:1.8;white-space:pre-wrap;background:var(--bg,#0f1115);">' + lin.map(function (l) { return '\u2022 ' + l; }).join('\n') + '</div>';
            if (typeof odToast === 'function') odToast(odCaseI18N('case-selftest-done', 'Self-test done – the result now stays in the Case card'), 'ok');
        }
        window.odCaseSelfTest = odCaseSelfTest;
        /* v9.140: sharp additional tests in odCaseDiag - focus stealing, invisible text, and one-shot receipt on input */
        var odCaseDiagBase = odCaseDiag;
        odCaseDiag = function () {
            if (!odCaseDiagEnabled()) return;
            odCaseDiagBase();
            try {
                var n = document.getElementById('od-case-name');
                if (!n) return;
                try { n.focus(); } catch (e3) {}
                var activeId = document.activeElement;
                if (activeId !== n) {
                    if (typeof odToast === 'function') odToast(odCaseI18N('case-diag-focus', 'Case: focus was stolen by <' + ((activeId && activeId.tagName) || '?') + ((activeId && activeId.id) ? '#' + activeId.id : '') + '>. Click directly in the field and type immediately.'), 'warn');
                    return;
                }
                if (typeof getComputedStyle === 'function') {
                    var cs = getComputedStyle(n);
                    var ft = (cs.color || '').match(/\d+/g), bg = (cs.backgroundColor || '').match(/\d+/g);
                    if (ft && ft.length >= 3 && bg && bg.length >= 3) {
                        var af = Math.abs((+ft[0]) - (+bg[0])) + Math.abs((+ft[1]) - (+bg[1])) + Math.abs((+ft[2]) - (+bg[2]));
                        if (af < 60 && typeof odToast === 'function') odToast(odCaseI18N('case-diag-invis', 'Case: text color is nearly the same as the background – possibly invisible (text ') + cs.color + ', background ' + cs.backgroundColor + ')', 'warn');
                    }
                }
            } catch (e) {}
        };
        window.odCaseDiag = odCaseDiag;
        /* v9.140: one-shot receipt - the first keystroke in a case field gives a green toast, otherwise the key never reaches the field */
        Array.prototype.forEach.call(['od-case-name', 'od-case-target'], function (idf) {
            var input = document.getElementById(idf);
            if (!input) return;
            input.addEventListener('input', function () {
                if (!odCaseDiagEnabled() || window.__odCaseInputSet) return;
                window.__odCaseInputSet = true;
                try { if (typeof odToast === 'function') odToast(odCaseI18N('case-diag-typed', 'Case: input works – text registered'), 'ok'); } catch (e) {}
            });
        });
        /* v9.139: self-test 800 ms after boot - detects missing/removed fields and a misplaced section */
        setTimeout(function () {
            if (!odCaseDiagEnabled()) return;
            try {
                var sec = document.getElementById('od-case-card'); /* v9.159: the card has moved to the dashboard */
                var label = document.getElementById('od-case-name');
                var goal = document.getElementById('od-case-target');
                var sel = document.getElementById('od-case-sel');
                var issues = [];
                if (!sec) issues.push(odCaseI18N('case-diag-nosec', 'section missing'));
                if (!label || !goal || !sel) issues.push(odCaseI18N('case-diag-nofield', 'fields missing'));
                if (sec && document.querySelector('main.workspace') && !document.querySelector('main.workspace').contains(sec)) issues.push(odCaseI18N('case-diag-outside', 'section is outside main'));
                if (issues.length && typeof odToast === 'function') odToast(odCaseI18N('case-diag-prefix', 'Setup: ') + issues.join(', '), 'warn');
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
            var lang = (document.getElementById('languageSelect') && document.getElementById('languageSelect').value) || 'en';
            var tr = (typeof translations !== 'undefined' && translations[lang]) || {};
            var key = (mode === 'batch') ? 'mode-single' : 'mode-batch';
            btn.setAttribute('data-key', key);
            btn.textContent = tr[key] || ((mode === 'batch') ? 'Single Search' : 'Batch Search (Multi-target)');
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
                    if (allinCount > 1) warnings.push(dict["warn-allin"] || "Warning: use only one allin operator at a time – only the first is applied");
                    if (dateInvalid) warnings.push(dict["warn-dates"] || "Warning: 'After date' is after 'Before date'");
                    const dorkWords = fullDork.split(/\s+/).length;
                    if (dorkWords > 32 || fullDork.length > 256) {
                        warnings.push((dict["warn-length"] || "Warning: the dork is very long and may be truncated by Google") + ` (${fullDork.length} / 256 chars, ${dorkWords} / 32 words)`);
                    }
                    [site, ...splitExclusions(excludeSite)].forEach(d => {
                        if (d && !isValidDomain(d)) warnings.push((dict["warn-domain"] || "Warning: invalid domain format") + `: "${d}"`);
                    });
                    setHealthTooltip(healthBox, warnings);
                    if (warnings.length) {
                        healthBox.innerText = warnings[0];
                        healthBox.style.color = "#f59e0b";
                        healthBox.classList.remove("od-waiting");
                    } else {
                        healthBox.innerText = dict["status-precise"] || "Status: targeted and precise";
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
                    /* v8.64: batch list visible + collapsible */
                    resultBox.hidden = false;
                    resultBox.style.maxHeight = '300px';
                    resultBox.style.overflowY = 'auto';
                    resultBox.style.resize = 'vertical';
                    const warnings = [];
                    const dateInvalid = after && before && after > before;
                    if (dateInvalid) warnings.push(dict["warn-dates"] || "Warning: 'After date' is after 'Before date'");
                    const invalidDomains = sites.filter(s => !isValidDomain(s));
                    if (invalidDomains.length) warnings.push((dict["warn-domain"] || "Warning: invalid domain format") + `: ${invalidDomains.join(', ')}`);
                    const longestDork = Math.max(...batchDorks.map(d => d.length));
                    if (longestDork > 256) warnings.push((dict["warn-length"] || "Warning: the dork is very long and may be truncated by Google") + ` (${longestDork} / 256 chars)`);
                    setHealthTooltip(healthBox, warnings);
                    if (warnings.length) {
                        healthBox.innerText = warnings.join(' · ');
                        healthBox.style.color = "#f59e0b";
                        healthBox.classList.remove("od-waiting");
                    } else {
                        healthBox.innerText = (dict["status-batch"] || "Status: Batch mode active") + ` (${sites.length})`;
                        healthBox.style.color = "#4ade80";
                        healthBox.classList.remove("od-waiting");
                    }
                } else {
                    resetOutputState(healthBox, resultBox);
                }
            }
            try { if (window.odPluginEmit) window.odPluginEmit('dork-update', { dork: resultBox ? String(resultBox.textContent || '').trim() : '' }); } catch (e) {}
        }

        /* Show all warnings as a tooltip on the status line – the text shows only the first */
        function setHealthTooltip(healthBox, warnings) {
            if (warnings && warnings.length) {
                healthBox.classList.add('has-tip');
                healthBox.setAttribute('data-tip', warnings.join('  •  '));
            } else {
                healthBox.classList.remove('has-tip');
                healthBox.removeAttribute('data-tip');
            }
        }

