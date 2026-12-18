
        /* v8.96: Dashboard import & sammenligning */
        var odCompareSets = [];
        function odCmpMetrics(d) {
            var hist = (d && Array.isArray(d.history)) ? d.history : [];
            var eng = (d && d.engineUsage && typeof d.engineUsage === 'object') ? d.engineUsage : {};
            var total = 0, top = null, topN = 0, first = null, last = null;
            hist.forEach(function (h) {
                total += (Number(h.count) || 0);
                var t = h.ts ? new Date(h.ts).getTime() : null;
                if (t) { if (first === null || t < first) first = t; if (last === null || t > last) last = t; }
            });
            Object.keys(eng).forEach(function (k) { if (eng[k] > topN) { topN = eng[k]; top = k; } });
            return { searches: hist.length, results: total, engines: Object.keys(eng).length, top: top, topN: topN, first: first, last: last };
        }
        function odFmtT(tm) { if (!tm) return '–'; var dt = new Date(tm); return dt.toLocaleDateString() + ' ' + dt.toLocaleTimeString().slice(0, 5); }
        function odImpName(d, n) {
            var g = (d && d.generated) ? String(d.generated).slice(0, 16).replace('T', ' ') : ('#' + n);
            return 'Import ' + n + ' (' + g + ')';
        }
        function odImportDashData(input) {
            var f = input.files && input.files[0];
            if (!f) return;
            var reader = new FileReader();
            reader.onload = function () {
                var dict = translations[document.getElementById('languageSelect').value] || translations['en'];
                try {
                    var d = JSON.parse(reader.result);
                    if (!(Array.isArray(d.history) || (d.engineUsage && typeof d.engineUsage === 'object'))) {
                        odToast(dict['cmp-invalid'] || 'The file does not contain valid dashboard data.', 'err');
                        return;
                    }
                    odCompareSets.push({ name: odImpName(d, odCompareSets.length + 1), data: d });
                    odRenderCmpOptions();
                    odCompareCurrent();
                } catch (e) {
                    odToast(dict['cmp-invalid'] || 'The file could not be read as dashboard JSON.', 'err');
                }
                input.value = '';
            };
            reader.readAsText(f);
        }
        function odRenderCmpOptions() {
            var sel = document.getElementById('dash-compare-select');
            if (!sel) return;
            var dict = translations[document.getElementById('languageSelect').value] || translations['en'];
            var prev = sel.value;
            sel.innerHTML = '';
            var opt0 = document.createElement('option');
            opt0.value = ''; opt0.textContent = dict['dash-cmp-select-ph'] || 'Select a dataset…';
            sel.appendChild(opt0);
            odCompareSets.forEach(function (c, i) {
                var o = document.createElement('option');
                o.value = String(i); o.textContent = c.name;
                sel.appendChild(o);
            });
            if (prev) sel.value = prev;
        }
        function odDelta(a, b) {
            var d = a - b;
            if (d === 0) return '<span class="od-cmp-same">=</span>';
            var cls = d > 0 ? 'od-cmp-up' : 'od-cmp-down';
            var sign = d > 0 ? '+' : '';
            return '<span class="' + cls + '">' + sign + d + '</span>';
        }
        function odCompareCurrent() {
            var box = document.getElementById('dash-compare-results');
            if (!box) return;
            var dict = translations[document.getElementById('languageSelect').value] || translations['en'];
            if (!odCompareSets.length) {
                box.innerHTML = '<p style="color:var(--text-muted);font-size:13px;margin-top:10px;" data-key="dash-cmp-empty">' + esc(dict['dash-cmp-empty'] || '') + '</p>';
                return;
            }
            var sel = document.getElementById('dash-compare-select');
            var idx = sel ? sel.value : '';
            if (idx === '') { sel.selectedIndex = odCompareSets.length - 1 ? odCompareSets.length - 1 : 0; idx = sel.value; if (idx === '') idx = '0'; }
            var d = odCompareSets[Number(idx)];
            if (!d) return;
            var cur = odCmpMetrics({ history: dashboardHistory, engineUsage: engineUsage, queries: dashQueryUsage });
            var imp = odCmpMetrics(d.data);
            function row(label, a, b, delta, num) {
                return '<tr><td>' + label + '</td>' + (num ? '<td class="num">' : '<td>') + a + '</td>' + (num ? '<td class="num">' : '<td>') + b + '</td><td class="num">' + delta + '</td></tr>';
            }
            var topCur = cur.top ? esc(cur.top) + ' (' + cur.topN + ')' : '–';
            var topImp = imp.top ? esc(imp.top) + ' (' + imp.topN + ')' : '–';
            var html = '<table class="od-cmp-table"><thead><tr><th></th><th>' + esc(dict['cmp-current'] || 'Current') + '</th><th>' + esc(d.name) + '</th><th>' + esc(dict['cmp-delta'] || 'Change') + '</th></tr></thead><tbody>'
                + row(esc(dict['cmp-searches'] || ''), cur.searches, imp.searches, odDelta(cur.searches, imp.searches), true)
                + row(esc(dict['cmp-results'] || ''), cur.results, imp.results, odDelta(cur.results, imp.results), true)
                + row(esc(dict['cmp-engines'] || ''), cur.engines, imp.engines, odDelta(cur.engines, imp.engines), true)
                + row(esc(dict['cmp-top'] || ''), topCur, topImp, '', false)
                + row(esc(dict['cmp-period'] || ''), odFmtT(cur.first) + ' – ' + odFmtT(cur.last), odFmtT(imp.first) + ' – ' + odFmtT(imp.last), '', false)
                + '</tbody></table>';
            box.innerHTML = html;
        }
        function odClearCompare() {
            odCompareSets = [];
            odRenderCmpOptions();
            var box = document.getElementById('dash-compare-results');
            var dict = translations[document.getElementById('languageSelect').value] || translations['en'];
            if (box) box.innerHTML = '<p style="color:var(--text-muted);font-size:13px;margin-top:10px;">' + esc(dict['dash-cmp-empty'] || '') + '</p>';
        }
        (function () {
            var prev = window.switchLanguage;
            if (typeof prev === 'function') {
                window.switchLanguage = function (v) {
                    prev(v);
                    try { odRenderCmpOptions(); var box = document.getElementById('dash-compare-results'); if (box && box.querySelector('table')) odCompareCurrent(); else if (box && odCompareSets.length === 0) odClearCompare(); } catch (e) { }
                };
            }
        })();
 