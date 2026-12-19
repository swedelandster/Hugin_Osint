        /* v9.291: maigret + sherlock via the same local server */
        var OD_USER_POLL = null;
        var OD_USER_LAST = null;
        function odUserTarget(){
            var u = ((document.getElementById('od-user-input') || {}).value || '').trim();
            if (!u) {
                var e = ((document.getElementById('od-eml-input') || {}).value || '').trim().toLowerCase();
                u = e.split('@')[0];
            }
            if (!/^[A-Za-z0-9_.-]{2,40}$/.test(u)) { odToast(socT('user-invalid'), 'warn'); return null; }
            return u;
        }
        function odUserStart(tool){
            var user = odUserTarget();
            if (!user) return;
            var u = odHoleheBase();
            var s = document.getElementById('od-holehe-status');
            if (OD_USER_POLL) { clearInterval(OD_USER_POLL); OD_USER_POLL = null; }
            if (OD_HH_POLL) { clearInterval(OD_HH_POLL); OD_HH_POLL = null; }
            OD_HH_LAST = null;
            OD_USER_LAST = null;
            if (s) s.textContent = socT('user-start').replace('{t}', tool);
            fetch(u + '/user_scan?tool=' + encodeURIComponent(tool) + '&username=' + encodeURIComponent(user), { mode: 'cors', cache: 'no-store' })
                .then(function(r){ return r.json(); })
                .then(function(j){
                    if (!j || !j.ok || !j.job) { if (s) s.textContent = socT('hh-err'); return; }
                    var out = document.getElementById('od-holehe-out');
                    if (out) { out.style.display = 'block'; out.innerHTML = '<p>\u23f3 ' + esc(socT('user-run').replace('{t}', tool).replace('{n}', '0')) + '</p>'; }
                    var tick = 0;
                    OD_USER_POLL = setInterval(function(){
                        tick++;
                        fetch(u + '/job?id=' + encodeURIComponent(j.job) + '&t=' + tick, { mode: 'cors', cache: 'no-store' })
                            .then(function(r){ return r.json(); })
                            .then(function(st){ odUserRender(tool, user, st); })
                            .catch(function(){ clearInterval(OD_USER_POLL); OD_USER_POLL = null;
                                var s2 = document.getElementById('od-holehe-status');
                                if (s2) s2.textContent = socT('hh-err'); });
                    }, 1300);
                })
                .catch(function(){ if (s) s.textContent = socT('hh-err'); });
        }
        function odUserRender(tool, user, st){
            var s = document.getElementById('od-holehe-status');
            var out = document.getElementById('od-holehe-out');
            if (!st || !st.ok) { if (s) s.textContent = socT('hh-err'); return; }
            OD_USER_LAST = { tool: tool, target: user, st: st };
            var dir = OD_HH_ONLY === true;
            var found = st.results.filter(function(r){ return r.status === 'yes' || r.status === 'maybe'; });
            var rows = [];
            found.forEach(function(r){
                var maybe = r.status === 'maybe';
                var label = maybe ? socT('user-maybe') : socT('hh-reg');
                var name = r.url
                    ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer"><b>' + esc(r.site) + '</b></a>'
                    : '<b>' + esc(r.site) + '</b>';
                rows.push('<div style="padding:2px 0;">' + (maybe ? '\u26a0' : '\u2705') + ' ' + name +
                    ' <span style="color:#4ade80;">' + esc(label) + '</span></div>');
            });
            if (!dir) {
                st.results.filter(function(r){ return r.status === 'no'; }).forEach(function(r){
                    rows.push('<div style="padding:2px 0;color:var(--text-muted);">\u274c ' + esc(r.site) +
                        ' <span style="opacity:.7;">' + esc(socT('hh-noreg')) + '</span></div>');
                });
            }
            var head = st.done
                ? socT('user-done').replace('{t}', tool).replace('{y}', found.length).replace('{n}', st.checked)
                : socT('user-run').replace('{t}', tool).replace('{n}', st.checked) + ' \u00b7 ' + esc(String(st.elapsed)) + ' s';
            var headHtml = '<p style="margin:0 0 6px;"> ' + esc(user) + ' \u2014 ' + esc(head) +
                ' <button type="button" class="btn btn-sm" style="margin-left:8px;" onclick="OD_HH_ONLY=!OD_HH_ONLY;odHoleheRefresh()">' +
 (dir? socT('hh-all'): socT('hh-only')) + '</button></p>';
            if (st.error) headHtml += '<p style="color:#f87171;font-size:12px;">\u26a0 ' + esc(st.error) + '</p>';
            if (st.done && st.checked === 0 && !st.error) headHtml += '<p style="color:var(--text-muted);font-size:12px;">\u2139 ' + esc(socT('soc-nores').replace('{t}', tool)) + '</p>';
            if (s) s.textContent = '';
            if (out) { out.style.display = 'block'; out.innerHTML = headHtml + rows.join(''); }
            if (st.done && OD_USER_POLL) { clearInterval(OD_USER_POLL); OD_USER_POLL = null; }
        }

        /* v9.292: public YouTube channel via the same local server */
        var OD_YT_LAST = null;
        function odYoutubeLookup(){
            var el = document.getElementById('od-yt-input');
            var q = ((el && el.value) || '').trim();
            if (!q) {
                var em = ((document.getElementById('od-eml-input') || {}).value || '').trim().toLowerCase();
                q = em.split('@')[0];
            }
            if (!q || q.length > 200) { odToast(socT('yt-invalid'), 'warn'); return; }
            var s = document.getElementById('od-yt-status');
            var out = document.getElementById('od-yt-out');
            if (s) s.textContent = socT('yt-wait');
            if (out) { out.style.display = 'none'; out.innerHTML = ''; }
            fetch(odHoleheBase() + '/youtube?q=' + encodeURIComponent(q), { mode: 'cors', cache: 'no-store' })
                .then(function(r){ return r.json(); })
                .then(function(j){
                    if (!j || !j.ok) { if (s) s.textContent = (j && j.error) ? j.error : socT('yt-err'); return; }
                    if (s) s.textContent = '';
                    OD_YT_LAST = j;
                    odYoutubeRender(j);
                    odCaseLog('YouTube', q, q);
                })
                .catch(function(){ if (s) s.textContent = socT('yt-err'); });
        }
        function odYoutubeRender(j){
            var out = document.getElementById('od-yt-out');
            if (!out || !j) return;
            var a = function(u, t){ return '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(t) + '</a>'; };
            var rows = [];
            rows.push('<p style="margin:0 0 6px;">\u2705 ' + esc(socT('yt-found')) + ': <b>' + esc(j.name) + '</b>' +
                (j.handle ? ' (' + esc(j.handle) + ')' : '') + '</p>');
            rows.push('<div style="font-size:12px;line-height:1.7;">');
            rows.push(esc(socT('yt-channel')) + ': ' + a(j.channelUrl, j.channelId) +
                (j.rss ? ' \u00b7 ' + a(j.rss, 'RSS') : '') + '<br>');
            rows.push(esc(socT('yt-blade')) + ': ' + a(j.socialBlade, 'Social Blade') + '<br>');
            rows.push('</div>');
            rows.push('<p style="margin:8px 0 4px;font-size:12px;"><b>' + esc(socT('yt-videos')) + '</b> (' +
                (j.videos || []).length + ')</p>');
            (j.videos || []).forEach(function(v){
                rows.push('<div style="padding:2px 0;font-size:12px;">' + a(v.url, v.title) +
                    ' <span style="color:var(--text-muted);">' + esc(v.published) + '</span>' +
                    ' <button type="button" class="od-case-cap" data-case-capture="1" data-case-src="' + esc(socT('yt-videos')) + '" data-case-q="' + esc(v.title) + '" data-case-title="' + esc(v.title) + '" data-case-url="' + esc(v.url) + '"></button></div>');
            });
            rows.push('<p style="margin:8px 0 4px;font-size:12px;"><b>' + esc(socT('yt-links')) + '</b></p>');
            if ((j.links || []).length) {
                (j.links || []).forEach(function(u){
                    rows.push('<div style="padding:2px 0;font-size:12px;">' + a(u, u.replace(/^https?:\/\/(www\.)?/, '')) +
                        ' <button type="button" class="od-case-cap" data-case-capture="1" data-case-src="' + esc(socT('yt-links')) + '" data-case-q="' + esc(u) + '" data-case-title="' + esc(u) + '" data-case-url="' + esc(u) + '"></button></div>');
                });
            } else {
                rows.push('<p style="font-size:12px;color:var(--text-muted);">' + esc(socT('yt-none')) + '</p>');
            }
            out.style.display = 'block';
            out.innerHTML = rows.join('');
        }

        /* ===== v9.293: theHarvester / exiftool / Wayback / batch ===== */
        var OD_TH_POLL = null, OD_TH_LAST = null, OD_TH_ALL = false;
        function odDomainScan(){
            var el = document.getElementById('od-th-domain');
            var d = ((el && el.value) || '').trim().replace(/^https?:\/\//i, '').split('/')[0].replace(/[:\d]+$/, '');
            if (!/^[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,}$/.test(d)) { odToast(socT('eml-invalid'), 'warn'); return; }
            odCaseLog('Domain-scan', d, ((document.getElementById('od-th-sources') || {}).value || '').trim() || '*');
            var src = ((document.getElementById('od-th-sources') || {}).value || '').trim();
            var s = document.getElementById('od-th-status'), out = document.getElementById('od-th-out');
            if (OD_TH_POLL) { clearInterval(OD_TH_POLL); OD_TH_POLL = null; }
            OD_TH_LAST = null; OD_TH_ALL = false;
            if (s) s.textContent = socT('th-wait');
            if (out) { out.style.display = 'none'; out.innerHTML = ''; }
            fetch(odHoleheBase() + '/domain_scan?domain=' + encodeURIComponent(d) + '&sources=' + encodeURIComponent(src), { mode: 'cors', cache: 'no-store' })
                .then(function(r){ return r.json(); })
                .then(function(j){
                    if (!j || !j.ok || !j.job) { if (s) s.textContent = socT('th-err'); return; }
                    var tick = 0;
                    OD_TH_POLL = setInterval(function(){
                        tick++;
                        fetch(odHoleheBase() + '/job?id=' + encodeURIComponent(j.job) + '&t=' + tick, { mode: 'cors', cache: 'no-store' })
                            .then(function(r){ return r.json(); })
                            .then(function(st){ odDomainRender(d, st); })
                            .catch(function(){ if (OD_TH_POLL) { clearInterval(OD_TH_POLL); OD_TH_POLL = null; } if (s) s.textContent = socT('th-err'); });
                    }, 1500);
                })
                .catch(function(){ if (s) s.textContent = socT('th-err'); });
        }
        function odDomainToggle(){ OD_TH_ALL = !OD_TH_ALL; if (OD_TH_LAST) odDomainRender(OD_TH_LAST.domain, OD_TH_LAST.st); }
        function odDomainRender(domain, st){
            var s = document.getElementById('od-th-status'), out = document.getElementById('od-th-out');
            if (!st || !st.ok) { if (s) s.textContent = socT('th-err'); return; }
            OD_TH_LAST = { domain: domain, st: st };
            if (st.done && OD_TH_POLL) { clearInterval(OD_TH_POLL); OD_TH_POLL = null; }
            if (s) s.textContent = '';
            if (!out) return;
            out.style.display = 'block';
            var groups = {};
            (st.results || []).forEach(function(r){ (groups[r.type] = groups[r.type] || []).push(r.value); });
            var names = { hosts: 'th-group-hosts', ips: 'th-group-ips', emails: 'th-group-emails', people: 'th-group-people', asns: 'th-group-asns', urls: 'th-group-urls', shodan: 'th-group-shodan' };
            var html = '<p style="margin:0 0 6px;"><b>' + esc(domain) + '</b> — ' +
                (st.done ? esc(socT('th-done').replace('{t}', 'theHarvester').replace('{n}', st.checked).replace('{c}', Object.keys(groups).length))
                         : esc(socT('th-run').replace('{n}', st.checked))) + '</p>';
            if (st.error) html += '<p style="color:#f87171;font-size:12px;"> ' + esc(st.error) + '</p>';
            var keys = Object.keys(groups);
            if (!keys.length && st.done) html += '<p style="font-size:12px;color:var(--text-muted);">' + esc(socT('th-empty')) + '</p>';
            keys.forEach(function(k){
                var vals = groups[k], lim = OD_TH_ALL ? vals.length : Math.min(vals.length, 80);
                html += '<p style="margin:8px 0 3px;font-size:12px;"><b>' + esc(socT(names[k] || k)) + '</b> (' + vals.length + ')</p><div style="font-size:12px;line-height:1.5;">';
                for (var i = 0; i < lim; i++) html += esc(vals[i]) + '<br>';
                html += '</div>';
            });
            if (keys.some(function(k){ return groups[k].length > 80; }))
                html += '<button type="button" class="btn btn-sm" style="margin-top:6px;" onclick="odDomainToggle()">' + esc(OD_TH_ALL? socT('th-hide'): socT('th-more').replace('{n}', Math.max.apply(null, keys.map(function(k){ return groups[k].length; })))) + '</button>';
            out.innerHTML = html;
        }

        var OD_EXIF_LAST = null, OD_EXIF_ALL = false;
        function odExifUpload(inp){
            var files = inp && inp.files ? Array.prototype.slice.call(inp.files) : [];
            if (!files.length) return;
            var s = document.getElementById('od-exif-status'), out = document.getElementById('od-exif-out');
            if (s) s.textContent = socT('exif-wait');
            if (out) { out.style.display = 'none'; out.innerHTML = ''; }
            /* v9.606: batch – each file is read by the local server, results are collected */
            var merged = { count: 0, file: '', size: 0, tags: [] }, done = 0, errors = [];
            files.forEach(function(f){
                if (f.size > 50 * 1024 * 1024) { errors.push(f.name); done++; return; }
                fetch(odHoleheBase() + '/exif?name=' + encodeURIComponent(f.name), {
                    method: 'POST', body: f, headers: { 'Content-Type': 'application/octet-stream' }, mode: 'cors', cache: 'no-store'
                }).then(function(r){ return r.json(); }).then(function(j){
                    if (!j || !j.ok) { errors.push(f.name); return; }
                    merged.count += j.count || 0; merged.size += j.size || 0;
                    merged.file += (merged.file ? ', ' : '') + f.name;
                    (j.tags || []).forEach(function(t){ merged.tags.push(Object.assign({ file: f.name }, t)); });
                }).catch(function(){ errors.push(f.name); }).then(function(){
                    done++;
                    if (done < files.length) return;
                    if (!merged.count) { if (s) s.textContent = socT('exif-err'); return; }
                    if (s) s.textContent = errors.length ? errors.length + ' failed · ' : '';
                    OD_EXIF_LAST = merged; OD_EXIF_ALL = false; odExifRender(merged);
                });
            });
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
