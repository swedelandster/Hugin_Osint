        function odExifUpload(inp){
            var f = inp && inp.files && inp.files[0];
            if (!f) return;
            if (f.size > 50 * 1024 * 1024) { odToast(socT('exif-err'), 'warn'); return; }
            var s = document.getElementById('od-exif-status'), out = document.getElementById('od-exif-out');
            if (s) s.textContent = socT('exif-wait');
            if (out) { out.style.display = 'none'; out.innerHTML = ''; }
            fetch(odHoleheBase() + '/exif?name=' + encodeURIComponent(f.name), {
                method: 'POST', body: f, headers: { 'Content-Type': 'application/octet-stream' }, mode: 'cors', cache: 'no-store'
            }).then(function(r){ return r.json(); }).then(function(j){
                if (!j || !j.ok) { if (s) s.textContent = (j && j.error) || socT('exif-err'); return; }
                if (s) s.textContent = '';
                OD_EXIF_LAST = j; OD_EXIF_ALL = false; odExifRender(j);
            }).catch(function(){ if (s) s.textContent = socT('exif-err'); });
        }
        function odExifToggle(){ OD_EXIF_ALL = !OD_EXIF_ALL; if (OD_EXIF_LAST) odExifRender(OD_EXIF_LAST); }
        function odExifRender(j){
            var out = document.getElementById('od-exif-out');
            if (!out) return;
            out.style.display = 'block';
            var html = '<p style="margin:0 0 6px;">' + esc(socT('exif-ok').replace('{n}', j.count).replace('{f}', j.file).replace('{s}', j.size)) + '</p>';
            var tags = j.tags || [];
            if (!tags.length) { out.innerHTML = html + '<p style="font-size:12px;color:var(--text-muted);">' + esc(socT('exif-empty')) + '</p>'; return; }
            var pats = { gps: /gps|latitude|longitude|altitude/i, camera: /make|model|lens|camera|serial/i,
                         date: /date|time/i, software: /software|artist|creator|author|copyright/i };
            Object.keys(pats).forEach(function(k){
                var hit = tags.filter(function(t){ return pats[k].test(t.tag + ' ' + t.group); }).slice(0, 20);
                if (!hit.length) return;
                html += '<p style="margin:8px 0 3px;font-size:12px;"><b>' + esc(socT('exif-' + k)) + '</b></p><div style="font-size:12px;line-height:1.5;">';
                hit.forEach(function(t){ html += esc(t.tag) + ': ' + esc(t.value) + '<br>'; });
                html += '</div>';
            });
            var lim = OD_EXIF_ALL ? tags.length : Math.min(tags.length, 40);
            html += '<p style="margin:8px 0 3px;font-size:12px;"><b>' + esc(socT('exif-all').replace('{n}', tags.length)) + '</b></p><div style="font-size:12px;line-height:1.5;">';
            for (var i = 0; i < lim; i++) html += esc(tags[i].group ? tags[i].group + ':' : '') + esc(tags[i].tag) + ': ' + esc(tags[i].value) + '<br>';
            html += '</div>';
            if (tags.length > 40) html += '<button type="button" class="btn btn-sm" style="margin-top:6px;" onclick="odExifToggle()">' + esc(OD_EXIF_ALL? socT('th-hide'): socT('th-more').replace('{n}', tags.length)) + '</button>';
            out.innerHTML = html;
        }

        var OD_WB_LAST = null, OD_WB_FULL = null, OD_WB_QUERY = null, OD_WB_FILTER = '', OD_WB_SEQ = 0;
        function odWayback(){
            var u = ((document.getElementById('od-wb-url') || {}).value || '').trim();
            if (!u) { var d = ((document.getElementById('od-th-domain') || {}).value || '').trim(); u = d ? ('https://' + d.replace(/^https?:\/\//i, '')) : ''; }
            if (!u) { odToast(socT('need-q'), 'warn'); return; }
            var f = ((document.getElementById('od-wb-from') || {}).value || '').trim();
            var t = ((document.getElementById('od-wb-to') || {}).value || '').trim();
            var s = document.getElementById('od-wb-status'), out = document.getElementById('od-wb-out');
            if (s) s.textContent = socT('wb-wait');
            if (out) { out.style.display = 'none'; out.innerHTML = ''; }
            fetch(odHoleheBase() + '/wayback?url=' + encodeURIComponent(u) + '&from=' + encodeURIComponent(f) + '&to=' + encodeURIComponent(t), { mode: 'cors', cache: 'no-store' })
                .then(function(r){ return r.json(); }).then(function(j){
                    if (!j || !j.ok) { if (s) s.textContent = (j && j.error) || socT('wb-err'); return; }
                    if (s) s.textContent = '';
                    OD_WB_LAST = j; OD_WB_FULL = j; OD_WB_QUERY = { u: u, f: f, t: t }; OD_WB_FILTER = ''; OD_WB_SEQ++; odWaybackRender(j); odCaseLog('Wayback', u, (f || '*') + ' → ' + (t || '*'));
                }).catch(function(){ if (s) s.textContent = socT('wb-err'); });
        }
        function odWaybackClearYear(){ OD_WB_FILTER = ''; OD_WB_SEQ++; if (OD_WB_FULL) { OD_WB_LAST = OD_WB_FULL; odWaybackRender(OD_WB_LAST); } }
        function odWaybackYear(y){
            if (OD_WB_FILTER === y) { odWaybackClearYear(); return; }
            if (!OD_WB_FULL || !OD_WB_QUERY) return;
            OD_WB_FILTER = y;
            var seq = ++OD_WB_SEQ;
            var s = document.getElementById('od-wb-status');
            if (s) s.textContent = socT('wb-wait');
            fetch(odHoleheBase() + '/wayback?url=' + encodeURIComponent(OD_WB_QUERY.u) + '&from=' + encodeURIComponent(y) + '&to=' + encodeURIComponent(y) + '&limit=500', { mode: 'cors', cache: 'no-store' })
                .then(function(r){ return r.json(); })
                .then(function(j){
                    if (seq !== OD_WB_SEQ) return;
                    if (s) s.textContent = '';
                    if (!j || !j.ok) { odToast(socT('wb-err'), 'warn'); odWaybackClearYear(); return; }
                    OD_WB_LAST = Object.assign({}, OD_WB_FULL, { snapshots: j.snapshots || [], count: j.count, first: j.first || '', last: j.last || '' });
                    odWaybackRender(OD_WB_LAST);
                })
                .catch(function(){ if (seq !== OD_WB_SEQ) return; if (s) s.textContent = ''; odToast(socT('wb-err'), 'warn'); odWaybackClearYear(); });
        }
        function odWaybackTime(v){
            var m = /^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})/.exec(String(v || ''));
            return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : NaN;
        }
        function odWaybackYearsChart(rows, sel){
            if (!rows || !rows.length) return '';
            var W = 760, H = 170, L = 42, R = 12, T = 14, B = 30;
            var pw = W - L - R, ph = H - T - B;
            var max = Math.max.apply(null, rows.map(function(r){ return +r.count || 0; })) || 1;
            var gap = pw / rows.length, bw = Math.max(3, Math.min(30, gap * 0.72));
            var out = '<svg class="od-wb-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(socT('wb-years')) + '">';
            [0, 0.5, 1].forEach(function(f){
                var y = T + ph - ph * f;
                out += '<line class="od-wb-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/>';
                out += '<text class="od-wb-axis" x="' + (L - 6) + '" y="' + (y + 3) + '" text-anchor="end">' + Math.round(max * f) + '</text>';
            });
            rows.forEach(function(r, i){
                var n = +r.count || 0, h = Math.max(1, n / max * ph);
                var x = L + i * gap + (gap - bw) / 2, y = T + ph - h;
                var tip = socT('wb-year-tip').replace('{y}', r.year).replace('{n}', n);
                out += '<rect class="od-wb-bar' + (sel === String(r.year) ? ' od-wb-sel' : '') + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) +
                    '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2" data-year="' + esc(String(r.year)) + '" data-tip="' + esc(tip) + '"><title>' + esc(tip) + '</title></rect>';
                if (rows.length <= 30 || i % 2 === 0)
                    out += '<text class="od-wb-axis' + (sel === String(r.year) ? ' od-wb-axis-sel' : '') + '" x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle">' + esc(String(r.year).slice(-4)) + '</text>';
            });
            return out + '</svg>';
        }
        function odWaybackTypes(rows){
            rows = (rows || []).slice().sort(function(a, b){ return (+b.count || 0) - (+a.count || 0); }).slice(0, 8);
            if (!rows.length) return '';
            var max = Math.max.apply(null, rows.map(function(r){ return +r.count || 0; })) || 1;
            var out = '<div class="od-wb-types">';
            var tgt = (typeof OD_WB_QUERY !== 'undefined' && OD_WB_QUERY && OD_WB_QUERY.u) ? String(OD_WB_QUERY.u) : '';
            var wbBase = 'https://web.archive.org/web/*/' + tgt;
            rows.forEach(function(r){
                var n = +r.count || 0, pct = Math.max(2, n / max * 100);
                out += '<div class="od-wb-type"><span class="od-wb-type-l" title="' + esc(r.mime) + '">' + esc(r.mime) +
 '</span><div class="od-wb-type-track"><div class="od-wb-type-fill" style="width:' + pct.toFixed(1) + '%"></div></div><span class="od-wb-type-n">' + n + '</span><button type="button" class="od-case-cap" data-case-capture="1" data-case-src="Wayback" data-case-q="' + esc(tgt) + '" data-case-title="' + esc(r.mime + ' × ' + n) + '" data-case-url="' + esc(wbBase) + '"></button></div>';
            });
            return out + '</div>';
        }
        function odWaybackDots(snaps){
            var pts = (snaps || []).map(function(x){ var t = odWaybackTime(x.date); return isNaN(t) ? null : { t: t, s: x }; }).filter(Boolean);
            if (!pts.length) return '';
            var W = 760, H = 132, L = 10, R = 10, T = 10, lanes = 8, lh = (H - T - 24) / lanes;
            var min = Math.min.apply(null, pts.map(function(p){ return p.t; }));
            var max = Math.max.apply(null, pts.map(function(p){ return p.t; }));
            var span = max - min || 1;
            var out = '<svg class="od-wb-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(socT('wb-timeline')) + '">';
            var base = T + lanes * lh;
            out += '<line class="od-wb-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + base + '" y2="' + base + '"/>';
            var y1 = new Date(min).getUTCFullYear(), y2 = new Date(max).getUTCFullYear();
            var step = Math.max(1, Math.ceil((y2 - y1 + 1) / 12));
            for (var yr = y1; yr <= y2; yr += step) {
                var tt = Date.UTC(yr, 0, 1);
                if (tt < min || tt > max) continue;
                var gx = L + (tt - min) / span * (W - L - R);
                out += '<line class="od-wb-grid" x1="' + gx.toFixed(1) + '" x2="' + gx.toFixed(1) + '" y1="' + T + '" y2="' + base + '"/>';
                out += '<text class="od-wb-axis" x="' + gx.toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + yr + '</text>';
            }
            pts.forEach(function(p, i){
                var x = L + (p.t - min) / span * (W - L - R), y = T + (i % lanes) * lh + lh / 2;
                var tip = socT('wb-dot-tip').replace('{d}', p.s.date || '').replace('{s}', p.s.status || '').replace('{m}', p.s.mime || '').replace('{u}', p.s.original || '');
                var cls = String(p.s.status) === '200' ? 'od-wb-dot' : 'od-wb-dot od-wb-dot-warn';
                out += '<a href="' + esc(p.s.url || '') + '" target="_blank" rel="noopener noreferrer" data-tip="' + esc(tip) + '"><circle class="' + cls + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3"><title>' + esc(tip) + '</title></circle></a>';
            });
            return out + '</svg>';
        }
        function odWaybackTipMove(e, wrap, tip){
            var r = wrap.getBoundingClientRect();
            var x = e.clientX - r.left + 12, y = e.clientY - r.top - 30;
            x = Math.max(6, Math.min(x, r.width - tip.offsetWidth - 6));
            y = Math.max(4, Math.min(y, r.height - tip.offsetHeight - 4));
            tip.style.left = x + 'px'; tip.style.top = y + 'px';
        }
        function odWaybackTips(){
            var wrap = document.getElementById('od-wb-chart-wrap');
            if (!wrap) return;
            var tip = wrap.querySelector('.od-wb-tip');
            if (!tip) return;
            wrap.querySelectorAll('[data-tip]').forEach(function(el){
                el.addEventListener('mouseenter', function(e){ tip.textContent = el.getAttribute('data-tip') || ''; tip.style.display = 'block'; odWaybackTipMove(e, wrap, tip); });
                el.addEventListener('mousemove', function(e){ odWaybackTipMove(e, wrap, tip); });
                el.addEventListener('mouseleave', function(){ tip.style.display = 'none'; });
                if (el.getAttribute('data-year')) el.addEventListener('click', function(){
                    odWaybackYear(el.getAttribute('data-year'));
                });
            });
        }
        function odWaybackRender(j){
            var out = document.getElementById('od-wb-out');
            if (!out) return;
            out.style.display = 'block';
            var html = '<p style="margin:0 0 6px;"><b>' + esc(j.target) + '</b> — ' + esc(socT('wb-snapshots')) + ': ' + j.count;
            if (j.first) html += ' · ' + esc(socT('wb-first')) + ': ' + esc(j.first);
            if (j.last) html += ' · ' + esc(socT('wb-last')) + ': ' + esc(j.last);
            html += '</p>';
            html += '<button type="button" class="od-case-cap" style="margin-left:10px;" data-case-capture="1" data-case-src="Wayback" data-case-q="' + esc(j.target) + '" data-case-title="' + esc(socT('wb-snapshots')) + ': ' + j.count + '" data-case-url="' + esc('https://web.archive.org/web/*/' + String(j.target || '')) + '"></button>';
            if (!j.count) { out.innerHTML = html + '<p style="font-size:12px;color:var(--text-muted);">' + esc(socT('wb-none')) + '</p>'; return; }
            var snaps = (j.snapshots || []).filter(function(x){ return !OD_WB_FILTER || String(x.date || '').slice(0, 4) === OD_WB_FILTER; });
            html += '<div id="od-wb-chart-wrap" style="position:relative;">';
            html += '<p style="margin:6px 0 3px;font-size:12px;"><b>' + esc(socT('wb-years')) + '</b>' +
                (OD_WB_FILTER ? ' · <button type="button" class="btn btn-sm" onclick="odWaybackClearYear()">' + esc(socT('wb-all-years')) + '</button>' : '') + '</p>';
            html += odWaybackYearsChart(j.years || [], OD_WB_FILTER);
            html += '<p style="margin:8px 0 3px;font-size:12px;"><b>' + esc(socT('wb-timeline')) + '</b> (' + snaps.length + ') · <span style="color:var(--accent);">● 200</span> <span style="color:#f59e0b;">● ≠200</span></p>';
            html += odWaybackDots(snaps);
            html += '<p style="margin:8px 0 3px;font-size:12px;"><b>' + esc(socT('wb-types')) + '</b></p>' + odWaybackTypes(j.types);
            html += '<p style="margin:6px 0 0;font-size:11px;color:var(--text-muted);">' + esc(socT('wb-chart-hint')) + '</p>';
            html += '<div class="od-wb-tip" style="display:none;"></div></div>';
            out.innerHTML = html;
            odWaybackTips();
        }

        var OD_BATCH_ROWS = [], OD_BATCH_BUSY = false;
        function odBatchValues(){
            var el = document.getElementById('od-batch-input');
            var raw = ((el && el.value) || '').split(/[\r\n,;]+/).map(function(x){ return x.trim(); }).filter(Boolean);
            var seen = {}, out = [];
            raw.forEach(function(x){ var k = x.toLowerCase(); if (!seen[k]) { seen[k] = 1; out.push(x); } });
            return out.slice(0, 100);
        }
        function odBatchStartUrl(mode, val){
            if (mode === 'email') return odHoleheBase() + '/scan?email=' + encodeURIComponent(val);
            if (mode === 'domain') return odHoleheBase() + '/domain_scan?domain=' + encodeURIComponent(val);
            return odHoleheBase() + '/user_scan?tool=' + encodeURIComponent(mode === 'maigret' ? 'maigret' : 'sherlock') + '&username=' + encodeURIComponent(val);
        }
        async function odBatchRun(){
            if (OD_BATCH_BUSY) return;
            var vals = odBatchValues();
            if (!vals.length) { odToast(socT('batch-empty'), 'warn'); return; }
            var mode = ((document.getElementById('od-batch-mode') || {}).value) || 'email';
            var s = document.getElementById('od-batch-status'), out = document.getElementById('od-batch-out');
            OD_BATCH_BUSY = true; OD_BATCH_ROWS = [];
            if (s) s.textContent = socT('batch-wait').replace('{n}', vals.length);
            if (out) { out.style.display = 'block'; out.innerHTML = ''; }
            for (var i = 0; i < vals.length; i++) {
                var v = vals[i];
                if (s) s.textContent = socT('batch-progress').replace('{n}', i + 1).replace('{m}', vals.length).replace('{v}', v);
                var row = { target: v, tool: mode, found: '', checked: '', state: '', detail: '' };
                try {
                    var j = await (await fetch(odBatchStartUrl(mode, v), { mode: 'cors', cache: 'no-store' })).json();
                    if (!j || !j.ok || !j.job) { row.state = socT('batch-fail'); row.detail = (j && j.error) || ''; }
                    else {
                        var st = null;
                        for (var tries = 0; tries < 400; tries++) {
                            await new Promise(function(r){ setTimeout(r, 1200); });
                            st = await (await fetch(odHoleheBase() + '/job?id=' + encodeURIComponent(j.job) + '&t=' + tries, { mode: 'cors', cache: 'no-store' })).json();
                            if (st && st.done) break;
                        }
                        if (!st) { row.state = socT('batch-fail'); }
                        else {
                            var hits = (st.results || []).filter(function(r){ return r.status === 'yes' || r.status === 'maybe'; });
                            row.found = hits.length; row.checked = st.checked || 0; row.state = socT('batch-ok');
                            row.detail = hits.slice(0, 20).map(function(r){ return r.site || r.value || ''; }).filter(Boolean).join(' | ');
                        }
                    }
                } catch (e) { row.state = socT('batch-fail'); row.detail = String(e); }
                OD_BATCH_ROWS.push(row); odBatchRender();
            }
            OD_BATCH_BUSY = false;
            if (s) s.textContent = socT('batch-done').replace('{n}', OD_BATCH_ROWS.filter(function(r){ return r.state === socT('batch-ok'); }).length).replace('{m}', vals.length);
        }
        function odBatchRender(){
            var out = document.getElementById('od-batch-out');
            if (!out) return;
            var html = '<table style="width:100%;border-collapse:collapse;font-size:12px;"><tr><th>' + esc(socT('batch-target')) + '</th><th>' + esc(socT('batch-tool')) + '</th><th>' + esc(socT('batch-found')) + '</th><th>' + esc(socT('batch-state')) + '</th></tr>';
            OD_BATCH_ROWS.forEach(function(r){
                html += '<tr style="border-bottom:1px solid var(--border);"><td style="padding:3px;">' + esc(r.target) + '</td><td>' + esc(r.tool) + '</td><td>' + esc(r.found) + ' / ' + esc(r.checked) + '</td><td>' + esc(r.state) +
                    (r.detail ? '<br><span style="color:var(--text-muted);">' + esc(String(r.detail).slice(0, 180)) + '</span>' : '') + '</td></tr>';
            });
            out.innerHTML = html + '</table>';
        }
        function odBatchCsv(){
            if (!OD_BATCH_ROWS.length) { odToast(socT('batch-empty'), 'warn'); return; }
            var q = function(x){ return '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"'; };
            var lines = [['target','tool','found','checked','state','detail'].map(q).join(';')];
            OD_BATCH_ROWS.forEach(function(r){ lines.push([r.target, r.tool, r.found, r.checked, r.state, r.detail].map(q).join(';')); });
            var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob); a.download = 'hugin-batch.csv';
            document.body.appendChild(a); a.click(); document.body.removeChild(a);
            setTimeout(function(){ URL.revokeObjectURL(a.href); }, 1000);
        }

        /* v9.294: kompakte værktøjsgrupper, menuer og lokalt OSINT-accordion */
        var OD_TOOL_GROUP = 'text', OD_LOCAL_TOOL = 'th';
        function odToolsSetGroup(g){
            if (!document.querySelector('#od-tool-nav [data-od-tool-group="' + g + '"]')) g = 'text';
            OD_TOOL_GROUP = g;
            try { odLsSet('od_tools_group', g); } catch (e) {}
            document.querySelectorAll('#tools-tab .card[data-od-tool-group]').forEach(function(c){
                if (c.getAttribute('data-od-tool-group') === g) c.removeAttribute('data-od-hidden');
                else c.setAttribute('data-od-hidden', '1');
            });
            document.querySelectorAll('#od-tool-nav [data-od-tool-group]').forEach(function(b){
                if (b.getAttribute('data-od-tool-group') === g) b.classList.add('od-tool-active');
                else b.classList.remove('od-tool-active');
            });
        }
        function odLocalSet(p){
            if (!document.querySelector('#od-local-tabs [data-od-local="' + p + '"]')) p = 'th';
            OD_LOCAL_TOOL = p;
            try { odLsSet('od_local_tool', p); } catch (e) {}
            document.querySelectorAll('#od-tools-card [data-od-local-panel]').forEach(function(el){
                if (el.getAttribute('data-od-local-panel') === p) el.removeAttribute('data-od-local-hidden');
                else el.setAttribute('data-od-local-hidden', '1');
            });
            document.querySelectorAll('#od-local-tabs [data-od-local]').forEach(function(b){
                if (b.getAttribute('data-od-local') === p) b.classList.add('od-local-active');
                else b.classList.remove('od-local-active');
            });
        }
        (function(){
            function init(){
                try { OD_TOOL_GROUP = odLsGet('od_tools_group') || 'text'; } catch (e) {}
                try { OD_LOCAL_TOOL = odLsGet('od_local_tool') || 'th'; } catch (e) {}
                odToolsSetGroup(OD_TOOL_GROUP); odLocalSet(OD_LOCAL_TOOL);
                var nav = document.getElementById('od-tool-nav');
                if (nav) nav.addEventListener('click', function(e){
                    var b = e.target.closest('[data-od-tool-group]');
                    if (b) odToolsSetGroup(b.getAttribute('data-od-tool-group'));
                });
                var lt = document.getElementById('od-local-tabs');
                if (lt) lt.addEventListener('click', function(e){
                    var b = e.target.closest('[data-od-local]');
                    if (b) odLocalSet(b.getAttribute('data-od-local'));
                });
                /* v9.290: hover skifter underkategori/panel - samme 100 ms moenster som hovedmenuen; klik virker stadig */
                function odAddHoverSwitch(root, sel, attr, fn){
                    if (!root) return;
                    var tmr = null;
                    Array.prototype.forEach.call(root.querySelectorAll(sel), function(b){
                        b.addEventListener('mouseenter', function(){
                            clearTimeout(tmr);
                            var v = b.getAttribute(attr);
                            tmr = setTimeout(function(){ fn(v); }, 100);
                        });
                    });
                    root.addEventListener('mouseleave', function(){ clearTimeout(tmr); });
                }
                odAddHoverSwitch(nav, '[data-od-tool-group]', 'data-od-tool-group', odToolsSetGroup);
                odAddHoverSwitch(lt, '[data-od-local]', 'data-od-local', odLocalSet);
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(init, 0); });
            else setTimeout(init, 0);
        })();

        setTimeout(function(){ try { odHolehePing(); } catch (e) {} }, 600);

        async function odSocSearch(src){
            odSocSetLast(src);
            var qEl = document.getElementById('od-soc-q');
            var q = (qEl && qEl.value || '').trim();
            if (!q) { odToast(socT('need-q'), 'warn'); return; }
            var out = document.getElementById('od-soc-out');
            /* v9.172: live statuslinje - viser hvilken rute der prøves og forloebne sekunder, saa en frossen soegning kan skelnes fra en travl */
            var socStepTxt = socT('searching');
            var socStart = Date.now();
            var socStat = function(){ out.innerHTML = '<p> ' + esc(socStepTxt) + ' · ' + Math.floor((Date.now() - socStart) / 1000) + ' s</p>'; };
            socStat();
            var socTimer = setInterval(socStat, 500);
            var socStep = function(n, m, label){ socStepTxt = socT('trying').replace('{n}', n).replace('{m}', m).replace('{label}', label); socStat(); };
            var rows = [];
            var rateInfo = '';
            try {
                var r, j;
                if (src === 'reddit'){
                    r = await odSocFetch('https://www.reddit.com/search.json?q=' + encodeURIComponent(q) + '&limit=25&sort=relevance&raw_json=1', socStep);
                    if (!r.ok) throw new Error('HTTP ' + r.status);
                    j = JSON.parse(await r.text());
                    ((j.data && j.data.children) || []).forEach(function(c){ var d = c.data || {};
                        rows.push({ t: d.title || '', u: 'https://www.reddit.com' + (d.permalink || ''), m: 'r/' + (d.subreddit || '?') + ' ·  ' + (d.ups || 0) + '·' + (d.num_comments || 0) }); });
                } else if (src === 'mastodon'){
                    r = await odSocFetch('https://mastodon.social/api/v2/search?q=' + encodeURIComponent(q) + '&type=statuses&limit=20', socStep);
                    if (!r.ok) throw new Error('HTTP ' + r.status);
                    j = JSON.parse(await r.text());
                    ((j.statuses) || []).forEach(function(st){
                        var txt = String((st && st.content) || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
                        rows.push({ t: txt.slice(0, 160) || '(opslag)', u: st.url || '', m: '@' + ((st.account && st.account.acct) || '?') + ' · ' + new Date(st.created_at).toLocaleDateString() }); });
                } else if (src === 'bluesky'){ /* v9.175: Bluesky-opslagsoegning via offentligt API - ingen noegle */
                    r = await odFetch('https://public.api.bsky.app/xrpc/app.bsky.feed.searchPosts?q=' + encodeURIComponent(q) + '&limit=20');
                    if (!r.ok) throw new Error('HTTP ' + r.status);
                    j = JSON.parse(await r.text());
                    ((j.posts) || []).forEach(function(p){ var po = (p && p.post) || {}; var rec = po.record || {}; var au = po.author || {};
                        var pid = String(po.uri || '').split('/').pop();
                        rows.push({ t: String(rec.text || '').slice(0, 160) || '(opslag)', u: 'https://bsky.app/profile/' + (au.handle || '') + '/post/' + pid, m: '@' + (au.handle || '?') + ' · ' + String(rec.createdAt || po.indexedAt || '').slice(0, 10) }); });
                } else if (src === 'lemmy'){
                    r = await odSocFetch('https://lemmy.world/api/v3/search?q=' + encodeURIComponent(q) + '&type_=Posts&sort=TopAll&limit=20', socStep);
                    if (!r.ok) throw new Error('HTTP ' + r.status);
                    j = JSON.parse(await r.text());
                    ((j.posts) || []).forEach(function(p){ var po = (p && p.post) || {}, co = (p && p.community) || {}, cr = (p && p.creator) || {}, cnt = (p && p.counts) || {};
                        var host = String(co.actor_id || '').replace(/^https?:\/\//, '').split('/')[0];
                        rows.push({ t: po.name || '(indlæg)', u: po.ap_id || po.url || '',
                            m: '!' + (co.name || '?') + (host ? '@' + host : '') + ' · @' + (cr.name || '?') + ' ·  ' + (cnt.upvotes || 0) + '·' + (cnt.comments || 0) + ' · ' + odSocDate(po.published) }); });
                } else if (src === 'hn'){
                    r = await odSocFetch('https://hn.algolia.com/api/v1/search?query=' + encodeURIComponent(q) + '&tags=story&hitsPerPage=20', socStep);
                    if (!r.ok) throw new Error('HTTP ' + r.status);
                    j = JSON.parse(await r.text());
                    ((j.hits) || []).forEach(function(h){ h = h || {};
                        rows.push({ t: h.title || '', u: h.url || ('https://news.ycombinator.com/item?id=' + (h.objectID || '')),
                            m: 'HN · @' + (h.author || '?') + ' ·  ' + (h.points || 0) + '·' + (h.num_comments || 0) + ' · ' + odSocDate(h.created_at) }); });
                } else if (src === 'se'){
                    var seSites = ['stackoverflow', 'superuser', 'serverfault'];
                    var seQuota = null;
                    for (var si = 0; si < seSites.length; si++){
                        try {
                            r = await odSocFetch('https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&q=' + encodeURIComponent(q) + '&site=' + seSites[si] + '&pagesize=10&filter=default', socStep);
                            if (!r.ok) continue;
                            j = JSON.parse(await r.text());
                            if (j && typeof j.quota_remaining === 'number' && (!seQuota || j.quota_remaining < seQuota.rem)) seQuota = { rem: j.quota_remaining, max: j.quota_max || 0 };
                            ((j.items) || []).forEach(function(it){ it = it || {};
                                rows.push({ t: it.title || '', u: it.link || '',
                                    m: seSites[si] + ' · @' + ((it.owner && it.owner.display_name) || '?') + ' ·  ' + (it.score || 0) + '·' + (it.answer_count || 0) + ' · ' + odSocDate((it.creation_date || 0) * 1000) }); });
                        } catch(eSite){ /* et enkelt site maa gerne fejle */ }
                    }
                    if (seQuota) rateInfo = socT('rate-se').replace('{n}', seQuota.rem).replace('{max}', seQuota.max);
                } else if (src === 'github'){
                    r = await odSocFetch('https://api.github.com/search/users?q=' + encodeURIComponent(q) + '&per_page=20', socStep);
                    if (!r.ok) {
                        if (r.status === 403 || r.status === 429) rateInfo = socT('rate-exceeded');
                        throw new Error('HTTP ' + r.status);
                    }
                    var ghRem = r.headers && r.headers.get ? r.headers.get('x-ratelimit-remaining') : '';
                    var ghLim = r.headers && r.headers.get ? r.headers.get('x-ratelimit-limit') : '';
                    var ghRst = r.headers && r.headers.get ? r.headers.get('x-ratelimit-reset') : '';
                    if (ghRem !== null && ghRem !== undefined && ghRem !== '') {
                        rateInfo = socT('rate-github').replace('{n}', ghRem).replace('{max}', ghLim || '?');
                        var ghTime = parseInt(ghRst, 10);
                        if (ghTime) {
                            var gd = new Date(ghTime * 1000);
                            rateInfo += ' · ' + socT('rate-reset').replace('{time}', ('0' + gd.getHours()).slice(-2) + ':' + ('0' + gd.getMinutes()).slice(-2));
                        }
                    }
                    j = JSON.parse(await r.text());
                    ((j.items) || []).forEach(function(it){ it = it || {};
                        rows.push({ t: it.login || '', u: it.html_url || '', m: 'GitHub · ' + (it.type || 'User') + ' · score ' + (it.score || 0) }); });
                } else if (src === 'telegram'){
                    var ch = q.replace(/^@/, '').replace(/^https?:\/\/(?:www\.)?t\.me\//i, '').replace(/^s\//, '').replace(/\?.*$/, '').replace(/\/.*$/, '').trim();
                    if (!/^[A-Za-z0-9_]{4,32}$/.test(ch)) {
                        out.innerHTML = '<p>' + esc(socT('tg-need-channel')) + '</p>';
                        odToast(socT('tg-need-channel'), 'warn');
                        return;
                    }
                    r = await odSocFetch('https://t.me/s/' + encodeURIComponent(ch), socStep);
                    if (!r.ok) throw new Error('HTTP ' + r.status);
                    var tgHtml = await r.text();
                    var tgChunks = tgHtml.split(/<div class="tgme_widget_message_wrap/).slice(1);
                    tgChunks.slice(0, 20).forEach(function(chunk){
                        var tm = chunk.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
                        if (!tm) return;
                        var hm = chunk.match(/<a class="tgme_widget_message_date"[^>]*href="([^"]+)"/i);
                        var dm = chunk.match(/<time[^>]*datetime="([^"]+)"/i);
                        rows.push({ t: odSocStrip(tm[1]).slice(0, 160) || '(opslag)', u: (hm ? hm[1] : ('https://t.me/' + ch)),
                            m: '@' + ch + ' · ' + odSocDate(dm ? dm[1] : '') }); });
                } else if (src === 'disqus'){
                    var forum = q.replace(/^https?:\/\/(?:www\.)?disqus\.com\//i, '').replace(/^by\//, '').replace(/\?.*$/, '').replace(/\/.*$/, '').trim();
                    if (!/^[A-Za-z0-9_-]{1,60}$/.test(forum)) {
                        out.innerHTML = '<p>' + esc(socT('dq-need-forum')) + '</p>';
                        odToast(socT('dq-need-forum'), 'warn');
                        return;
                    }
                    r = await odSocFetch('https://' + encodeURIComponent(forum) + '.disqus.com/latest.rss', socStep);
                    if (!r.ok) throw new Error('HTTP ' + r.status);
                    var dqXml = await r.text();
                    var dqItems = dqXml.match(/<item[\s\S]*?<\/item>/gi) || [];
                    dqItems.slice(0, 20).forEach(function(block){
                        var title = odSocRssTag(block, 'title');
                        var desc = odSocRssTag(block, 'description');
                        rows.push({ t: title || desc.slice(0, 160) || '(kommentar)', u: odSocRssTag(block, 'link'),
                            m: 'DISQUS · ' + forum + ' · @' + (odSocRssTag(block, 'dc:creator') || '?') + ' · ' + odSocRssTag(block, 'pubDate').slice(0, 22) }); });
                } else if (src === 'threads'){
                    var thUser = q.replace(/^@/, '').replace(/^https?:\/\/(?:www\.)?threads\.(?:net|com)\//i, '').replace(/\?.*$/, '').replace(/\/.*$/, '').trim();
                    if (!/^[A-Za-z0-9._]{1,30}$/.test(thUser)) {
                        out.innerHTML = '<p>' + esc(socT('th-need-user')) + '</p>';
                        odToast(socT('th-need-user'), 'warn');
                        return;
                    }
                    r = await odSocFetch('https://r.jina.ai/https://www.threads.net/@' + encodeURIComponent(thUser), socStep);
                    if (!r.ok) throw new Error('HTTP ' + r.status);
                    var thTxt = await r.text();
                    if (!/Markdown Content:/.test(thTxt)
                        || /^Title:\s*Threads\s*[\u2022\u00b7]\s*Log in/im.test(thTxt)
                        || /requiring CAPTCHA/i.test(thTxt)) throw new Error(socT('th-notfound'));
                    var thName = ((thTxt.match(/^Title:\s*([^\n]+)/m) || [])[1] || ('@' + thUser)).replace(/\s*\(@[^)]+\)\s*•.*$/, '').trim();
                    var thFollow = ((thTxt.match(/([\d.,]+[KMB]?)\s+followers/i) || [])[1] || '');
                    var thLines = thTxt.split('\n').map(function(x){ return x.trim(); }).filter(Boolean);
                    var thBio = '';
                    for (var ti = 0; ti < thLines.length - 1; ti++){
                        if (/^!\[Image 1:/.test(thLines[ti]) && !/^(\[|!\[|#|Title:|URL Source:|Final URL:|Markdown Content:)/.test(thLines[ti + 1])) {
                            thBio = thLines[ti + 1].slice(0, 160); break;
                        }
                    }
                    rows.push({ t: thName + ' (@' + thUser + ')', u: 'https://www.threads.net/@' + thUser,
                        m: 'Threads · @' + thUser + (thFollow ? ' · ' + thFollow + ' followers' : '') + (thBio ? ' · ' + thBio : '') });
                    var thBlocks = thTxt.split(/\n(?=\[[^\]]+\]\(https:\/\/www\.threads\.(?:net|com)\/[^)]+\/post\/)/);
                    thBlocks.slice(1, 13).forEach(function(block){
                        var pm = block.match(/^\[([^\]]+)\]\((https:\/\/www\.threads\.(?:net|com)\/[^)]+\/post\/[^)]+)\)/);
                        if (!pm) return;
                        var ls = block.split('\n').map(function(x){ return x.trim(); }).filter(Boolean);
                        var body = '';
                        for (var k = 1; k < ls.length; k++){
                            if (/^!\[/.test(ls[k]) || /^\[[^\]]+\]\(/.test(ls[k]) || /^[\d.,]+[KMB]?$/.test(ls[k])) continue;
                            body = ls[k].replace(/^\[([^\]]+)\]\([^)]+\)$/, '$1'); if (body) break;
                        }
                        rows.push({ t: (body || pm[1]).slice(0, 160), u: pm[2], m: 'Threads · @' + thUser + ' · ' + pm[1] });
                    });
                } else if (src === 'pinterest'){
                    rows.push({ t: socT('p-open') + ': ' + q, u: 'https://www.pinterest.com/search/pins/?q=' + encodeURIComponent(q), m: 'Pinterest · ' + socT('p-note') });
                } else if (src === 'youtube'){
                    var kEl = document.getElementById('od-soc-ytkey');
                    var key = (kEl && kEl.value || '').trim();
                    odLsSet('od-soc-ytkey', key);
                    if (!key) {
                        /* v9.299: laeser-proxy kan vise offentlige soegeresultater uden API-nøgle */
                        try {
                            var yf = await odSocFetch('https://r.jina.ai/https://www.youtube.com/results?search_query=' + encodeURIComponent(q), socStep);
                            if (yf.ok) {
                                var ytTxt = await yf.text();
                                var ytSeen = {};
                                ytTxt.split(/\n(?=### \[)/).slice(1).forEach(function(block){
                                    var hm = block.match(/^### \[([^\]]+)\]\((https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11}))/);
                                    if (!hm || ytSeen[hm[3]]) return;
                                    ytSeen[hm[3]] = 1;
                                    var cm = block.match(/\[([^\]]+)\]\(https:\/\/www\.youtube\.com\/(?:@|c\/|user\/)[^)]+\)/);
                                    rows.push({ t: hm[1], u: 'https://www.youtube.com/watch?v=' + hm[3],
                                        m: 'YouTube · ' + socT('yt-nolkey') + (cm ? ' · ' + cm[1] : '') });
                                });
                            }
                        } catch(eYtFb) { /* falder tilbage til nøglebeskeden */ }
                    }
                    if (!rows.length){
                        if (!key) {
                            out.innerHTML = '<p>' + esc(socT('need-ytkey')) + '</p>'
                                + '<p style="margin:4px 0;"><small>' + esc(socT('ytkey-howto')) + '</small></p>'
                                + '<p style="margin:4px 0;"><a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noopener">Google Cloud Console → YouTube Data API v3</a></p>';
                            odToast(' ' + socT('need-ytkey'), 'warn');
                            return;
                        }
                        r = await odFetch('https://www.googleapis.com/youtube/v3/search?part=snippet&q=' + encodeURIComponent(q) + '&type=video&maxResults=20&key=' + encodeURIComponent(key));
                        if (!r.ok) throw new Error('HTTP ' + r.status);
                        j = JSON.parse(await r.text());
                        ((j.items) || []).forEach(function(it){ var sn = it.snippet || {}; var id = (it.id && it.id.videoId) || '';
                            rows.push({ t: sn.title || '', u: 'https://www.youtube.com/watch?v=' + id, m: (sn.channelTitle || '?') + ' · ' + String(sn.publishedAt || '').slice(0, 10) }); });
                    }
                }
                if (!rows.length){ out.innerHTML = '<p>' + esc(socT('nores')) + '</p>'; }
                else {
                    out.innerHTML = '<h4 style="margin:6px 0 4px;">' + rows.length + ' ' + esc(socT('results')) + '</h4>'
                        + rows.map(function(x){ return '<div class="od-soc-res"><a href="' + esc(x.u) + '" target="_blank" rel="noopener">' + esc(x.t) + '</a><span>' + esc(x.m) + '</span><button type="button" class="od-case-cap" data-case-capture="1" data-case-src="' + esc('Sociale data: ' + src) + '" data-case-q="' + esc(q) + '" data-case-title="' + esc(x.t) + '" data-case-url="' + esc(x.u) + '" title="' + esc(odCaseI18N('case-send',' Til sag')) + '"></button></div>'; }).join('');
                    odCaseLog('Sociale data', src + ': ' + rows.length + ' ' + socT('results'), q);
                    odToast(' ' + rows.length + ' ' + socT('results'), 'ok');
                }
                if (rateInfo) out.innerHTML += '<p style="color:var(--text-muted);font-size:11px;margin:6px 0 0;">' + esc(rateInfo) + '</p>';
            } catch(e) {
                var thFb = '';
                if (src === 'threads') {
                    var fu = String(q).replace(/^@/, '').replace(/^https?:\/\/(?:www\.)?threads\.(?:net|com)\//i, '').replace(/\?.*$/, '').replace(/\/.*$/, '').trim();
                    if (/^[A-Za-z0-9._]{1,30}$/.test(fu)) thFb = '<br><small><a href="https://www.threads.net/@' + encodeURIComponent(fu) + '" target="_blank" rel="noopener">' + esc(socT('th-open')) + '</a></small>';
                }
                out.innerHTML = '<p> ' + esc(String(e.message || e)) + '<br><small>' + esc(socT('proxy-hint')) + '</small>' + thFb
                    + (rateInfo ? '<br><small> ' + esc(rateInfo) + '</small>' : '') + '</p>';
                odToast(socT('err') + ': ' + (e.message || e), 'warn');
            } finally { clearInterval(socTimer); }
        }
        (function(){
            try {
                odSocApply();
                var kEl = document.getElementById('od-soc-ytkey');
                var key = odLsGet('od-soc-ytkey');
                if (kEl && key) kEl.value = key;
                var sel = document.getElementById('languageSelect');
                if (sel) sel.addEventListener('change', odSocApply);
            } catch(e) { console.warn('odSoc init fejlede:', e); }
        })();

        /* ===== OPDATERINGS- & SUNDHEDSTJEK (Update-tab) ===== */
