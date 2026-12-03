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
        const OPENDORK_VERSION = '9.496';
        /* v9.135: foerste gang en ny version aabnes, staar der 'Opdateret' (paa aktuelt sprog) i fanen ved siden af versionsnummeret */
        const OD_OPDATERET_I18N = { da: 'Opdateret', en: 'Updated', de: 'Aktualisiert', es: 'Actualizado', zh: '已更新', ru: 'Обновлено' };
        var OD_NY_VER_I_DRIFT = odLsGet('od-version-seen') !== OPENDORK_VERSION;
        function odTitelOpdateret() {
            var lang = (document.getElementById('languageSelect') || {}).value || odLsGet('dork_engine_lang') || (navigator.language || 'da').slice(0, 2);
            document.title = 'Hugin v' + OPENDORK_VERSION + (OD_NY_VER_I_DRIFT ? ' · ' + (OD_OPDATERET_I18N[lang] || OD_OPDATERET_I18N.en) : '');
            odLsSet('od-version-seen', OPENDORK_VERSION);
        }
        odTitelOpdateret(); /* v9.114-behov: browsertitlen viser altid den koerte version, saaa en gammel fil afgoeres paa et blik */
        setTimeout(function () { if (typeof odLogoVerRender === 'function') odLogoVerRender(); }, 0); /* v9.77: vis version + 'Opdaterer…' under logoet fra start (udskudt: UPD_I18N deklareres senere i blokken) */
        /* v9.354: gendan automatisk opdateringstjek ved boot (som foer audit). Korer i baggrunden
           uden at blokere UI'en; statuslinjen opdateres naar tjekket er faerdigt. */
        /* v9.439: sikr baggrundsglobus paa alle sider, ogsaa hvis boot-overlay ikke vises */
        try { if (typeof odBootCardEl === 'function') odBootCardEl(); } catch (e) {}
        /* v9.354: gendan automatisk opdateringstjek ved boot (kortere timeouts), men luk overlayet
           automatisk bagefter saa UI'en ikke blokeres. */
        setTimeout(async function () {
            if (typeof kørOpdateringstjek !== 'function') return;
            try { await kørOpdateringstjek(); } catch (e) {}
            if (typeof odBootForceClose === 'function') setTimeout(odBootForceClose, 1600);
        }, 1500);

        /* Oversættelser til sundhedstjekket (fallback: engelsk, derefter nøgle selv) */
        const UPD_I18N = {
            da: {
                'ok-latest': 'OK – indlæser altid nyeste version', 'latest': 'nyeste: v', 'unknown': 'ukendt', 'no-ver': 'kunne ikke hente versionsinfo',
                'leaflet-upd': ' ny version findes', 'file-uses': 'filen bruger v', 'cosmetic': '(kosmetisk – virker fint)', 'ok-updated': 'OK – opdateret',
                'all-upd': ' Alt er opdateret', 'upd-avail': ' Opdatering tilgængelig: ',
                'open-tab': 'Tjek i ny fane',
                'already-running': ' Et tjek kører allerede – vent et øjeblik',
                'issues': 'Der er problemer – se rækkerne nedenfor',
                'v968-warn': 'En eller flere valgfri API-udbydere svarer ikke:',
                'upd-ai-det-name': "AI-detektorer (eksterne)", 'upd-ai-df-name': "Deepfake-scannere", 'upd-ai-live': "%d/%n i live", 'upd-ai-down': "nede: ", 'upd-ai-sub': "Knapperne i AI-fanen prikkes grønt/rødt. Nej betyder blokeret eller offline (no-cors-tjek kan ikke aflæse HTTP-status).",
                'upd-badge-ok': 'Opdateret', 'ver-updating': 'Opdaterer…',
                'logo-upd': 'Opdaterer logo og maskiner…',
                'phase-libs': 'biblioteker',
                'phase-map': 'kortfliser',
                'phase-geo': 'geolokation',
                'phase-api': 'API-endpoints',
                'prog-step': 'Tjekker – status',
                'esri-name': 'Esri World Street Map (primært kortlag)', 'ok-tiles': 'OK – fliser svarer', 'no-reply': 'ingen svar', 'used-by-both': 'bruges af begge kort',
                'osm-name': 'OpenStreetMap (fallback-fliser)', 'blocked-down': ' blokeret/nede', 'fallback-only': 'kun fallback',
                'ipwho-name': 'ipwho.is (primær geolokation)', 'dns-name': 'dns.google (DNS-opslag)', 'domain-ip': 'domæne- og IP-opslag', 'dns-detail': 'A/AAAA/PTR-opslag',
                'crt-name': 'CRT.sh (certifikat-transparens)', 'free-nokey': 'gratis, ingen nøgle', 'crt-unstable': 'crt.sh er ofte ustabil – prøv igen senere', 'timeout': 'timeout/netværk',
                'wb-name': 'Wayback Machine CDX', 'wb-down': ' Internet Archive er nede lige nu (HTTP 503)', 'wb-proxy': 'gratis – kræver proxy-feltet i API-fanen',
                'censys-name': 'Censys Platform API', 'shodan-name': 'Shodan API', 'ok-active': 'OK – aktiv', 'pat': 'kræver Personal Access Token', 'apikey': 'kræver API-nøgle',
                'cors': 'kan ikke testes fra browseren (CORS-blokering)', 'err-check': 'Tjek-fejl: ', 'retry': ' – prøv igen, eller tjek din internetforbindelse.'
            },
            en: {
                'ok-latest': 'OK – always loads the latest version', 'latest': 'latest: v', 'unknown': 'unknown', 'no-ver': 'could not fetch version info',
                'leaflet-upd': ' a newer version exists', 'file-uses': 'the file uses v', 'cosmetic': '(cosmetic – works fine)', 'ok-updated': 'OK – up to date',
                'all-upd': 'Everything is up to date', 'upd-avail': ' Update available: ',
                'open-tab': 'Check in new tab',
                'already-running': ' A check is already running – please wait',
                'issues': 'Issues found – see the rows below',
                'v968-warn': 'One or more optional API providers did not respond:',
                'upd-ai-det-name': "AI detectors (external)", 'upd-ai-df-name': "Deepfake scanners", 'upd-ai-live': "%d/%n live", 'upd-ai-down': "down: ", 'upd-ai-sub': "The AI tab buttons get green/red dots. No reply means blocked or offline (a no-cors ping cannot read the HTTP status).",
                'upd-badge-ok': 'Up to date', 'ver-updating': 'Updating…',
                'logo-upd': 'Updating logo and engines…',
                'phase-libs': 'libraries',
                'phase-map': 'map tiles',
                'phase-geo': 'geolocation',
                'phase-api': 'API endpoints',
                'prog-step': 'Checking – progress',
                'esri-name': 'Esri World Street Map (primary map layer)', 'ok-tiles': 'OK – tiles respond', 'no-reply': 'no response', 'used-by-both': 'used by both maps',
                'osm-name': 'OpenStreetMap (fallback tiles)', 'blocked-down': ' blocked/down', 'fallback-only': 'fallback only',
                'ipwho-name': 'ipwho.is (primary geolocation)', 'dns-name': 'dns.google (DNS lookups)', 'domain-ip': 'domain and IP lookups', 'dns-detail': 'A/AAAA/PTR lookups',
                'crt-name': 'CRT.sh (certificate transparency)', 'free-nokey': 'free, no key required', 'crt-unstable': 'crt.sh is often unstable – try again later', 'timeout': 'timeout/network',
                'wb-name': 'Wayback Machine CDX', 'wb-down': ' Internet Archive is down right now (HTTP 503)', 'wb-proxy': 'free – requires the proxy field in the API tab',
                'censys-name': 'Censys Platform API', 'shodan-name': 'Shodan API', 'ok-active': 'OK – active', 'pat': 'requires a Personal Access Token', 'apikey': 'requires an API key',
                'cors': 'cannot be tested from the browser (CORS block)', 'err-check': 'Check error: ', 'retry': ' – try again or check your internet connection.'
            },
            de: {
                'ok-latest': 'OK – lädt immer die neueste Version', 'latest': 'neueste: v', 'unknown': 'unbekannt', 'no-ver': 'Versionsinfo konnte nicht geladen werden',
                'leaflet-upd': ' neuere Version verfügbar', 'file-uses': 'Datei nutzt v', 'cosmetic': '(kosmetisch – funktioniert einwandfrei)', 'ok-updated': 'OK – aktuell',
                'all-upd': 'Alles ist auf dem neuesten Stand', 'upd-avail': ' Update verfügbar: ',
                'open-tab': 'In neuem Tab prüfen',
                'already-running': ' Ein Test läuft bereits – bitte warten',
                'issues': 'Probleme gefunden – siehe Zeilen unten',
                'v968-warn': 'Ein oder mehrere optionale API-Anbieter antworteten nicht:',
                'upd-ai-det-name': "KI-Detektoren (extern)", 'upd-ai-df-name': "Deepfake-Scanner", 'upd-ai-live': "%d/%n erreichbar", 'upd-ai-down': "nicht erreichbar: ", 'upd-ai-sub': "Die Buttons im KI-Tab erhalten grüne/rote Punkte. Keine Antwort heißt blockiert oder offline (No-Cors-Ping kann den HTTP-Status nicht lesen).",
                'upd-badge-ok': 'Aktuell', 'ver-updating': 'Wird aktualisiert…',
                'logo-upd': 'Aktualisiere Logo und Maschinen…',
                'phase-libs': 'Bibliotheken',
                'phase-map': 'Kartenkacheln',
                'phase-geo': 'Geolokation',
                'phase-api': 'API-Endpunkte',
                'prog-step': 'Prüfung läuft – Fortschritt',
                'esri-name': 'Esri World Street Map (primäre Kartenebene)', 'ok-tiles': 'OK – Kacheln antworten', 'no-reply': 'keine Antwort', 'used-by-both': 'von beiden Karten genutzt',
                'osm-name': 'OpenStreetMap (Fallback-Kacheln)', 'blocked-down': ' blockiert/nicht erreichbar', 'fallback-only': 'nur Fallback',
                'ipwho-name': 'ipwho.is (primäre Geolokalisierung)', 'dns-name': 'dns.google (DNS-Abfragen)', 'domain-ip': 'Domain- und IP-Abfragen', 'dns-detail': 'A/AAAA/PTR-Abfragen',
                'crt-name': 'CRT.sh (Zertifikatstransparenz)', 'free-nokey': 'kostenlos, kein Schlüssel nötig', 'crt-unstable': 'crt.sh ist oft instabil – später erneut versuchen', 'timeout': 'Timeout/Netzwerk',
                'wb-name': 'Wayback Machine CDX', 'wb-down': ' Internet Archive ist gerade offline (HTTP 503)', 'wb-proxy': 'kostenlos – erfordert das Proxy-Feld im API-Tab',
                'censys-name': 'Censys Platform API', 'shodan-name': 'Shodan API', 'ok-active': 'OK – aktiv', 'pat': 'erfordert Personal Access Token', 'apikey': 'erfordert API-Schlüssel',
                'cors': 'kann nicht im Browser getestet werden (CORS-Sperre)', 'err-check': 'Prüffehler: ', 'retry': ' – erneut versuchen oder Internetverbindung prüfen.'
            },
            es: {
                'ok-latest': 'OK – siempre carga la última versión', 'latest': 'última: v', 'unknown': 'desconocido', 'no-ver': 'no se pudo obtener la versión',
                'leaflet-upd': ' existe una versión más reciente', 'file-uses': 'el archivo usa v', 'cosmetic': '(cosmético – funciona bien)', 'ok-updated': 'OK – actualizado',
                'all-upd': 'Todo está actualizado', 'upd-avail': ' Actualización disponible: ',
                'open-tab': 'Comprobar en nueva pestaña',
                'already-running': ' Ya se está ejecutando una comprobación – espera un momento',
                'issues': 'Se encontraron problemas – consulta las filas abajo',
                'v968-warn': 'Uno o más proveedores API opcionales no respondieron:',
                'upd-ai-det-name': "Detectores de IA (externos)", 'upd-ai-df-name': "Escáneres de deepfake", 'upd-ai-live': "%d/%n activos", 'upd-ai-down': "caídos: ", 'upd-ai-sub': "Los botones de la pestaña de IA reciben puntos verdes/rojos. Sin respuesta significa bloqueado o desconectado (el ping no-cors no puede leer el código HTTP).",
                'upd-badge-ok': 'Al día', 'ver-updating': 'Actualizando…',
                'logo-upd': 'Actualizando logo y motores…',
                'phase-libs': 'bibliotecas',
                'phase-map': 'teselas del mapa',
                'phase-geo': 'geolocalización',
                'phase-api': 'endpoints de API',
                'prog-step': 'Comprobando – progreso',
                'esri-name': 'Esri World Street Map (capa principal)', 'ok-tiles': 'OK – las teselas responden', 'no-reply': 'sin respuesta', 'used-by-both': 'usado por ambos mapas',
                'osm-name': 'OpenStreetMap (teselas de respaldo)', 'blocked-down': ' bloqueado/caído', 'fallback-only': 'solo respaldo',
                'ipwho-name': 'ipwho.is (geolocalización principal)', 'dns-name': 'dns.google (consultas DNS)', 'domain-ip': 'búsquedas de dominio e IP', 'dns-detail': 'consultas A/AAAA/PTR',
                'crt-name': 'CRT.sh (transparencia de certificados)', 'free-nokey': 'gratis, sin clave', 'crt-unstable': 'crt.sh suele ser inestable – inténtalo más tarde', 'timeout': 'tiempo de espera/red',
                'wb-name': 'Wayback Machine CDX', 'wb-down': ' Internet Archive está caído ahora (HTTP 503)', 'wb-proxy': 'gratis – requiere el campo proxy en la pestaña API',
                'censys-name': 'Censys Platform API', 'shodan-name': 'Shodan API', 'ok-active': 'OK – activo', 'pat': 'requiere Personal Access Token', 'apikey': 'requiere clave API',
                'cors': 'no se puede probar desde el navegador (bloqueo CORS)', 'err-check': 'Error de comprobación: ', 'retry': ' – inténtalo de nuevo o revisa tu conexión.'
            },
            zh: {
                'ok-latest': 'OK – 始终加载最新版本', 'latest': '最新：v', 'unknown': '未知', 'no-ver': '无法获取版本信息',
                'leaflet-upd': ' 有更新版本', 'file-uses': '文件使用 v', 'cosmetic': '（仅外观 – 功能正常）', 'ok-updated': 'OK – 已是最新',
                'all-upd': '所有内容均为最新', 'upd-avail': ' 有可用更新：',
                'open-tab': '在新标签页中检查',
                'already-running': ' 检查已在进行中 – 请稍候',
                'issues': '发现问题 – 请查看下方条目',
                'v968-warn': '一个或多个可选 API 提供商无响应：',
                'upd-ai-det-name': "AI 检测器（外部）", 'upd-ai-df-name': "深度伪造扫描器", 'upd-ai-live': "%d/%n 在线", 'upd-ai-down': "不可用：", 'upd-ai-sub': "AI 页面的按钮会显示绿/红圆点。无响应表示被屏蔽或离线（no-cors ping 无法读取 HTTP 状态码）。",
                'upd-badge-ok': '已更新', 'ver-updating': '更新中…',
                'logo-upd': '正在更新标志与引擎…',
                'phase-libs': '库',
                'phase-map': '地图图块',
                'phase-geo': '地理定位',
                'phase-api': 'API 端点',
                'prog-step': '正在检查 – 进度',
                'esri-name': 'Esri World Street Map（主地图图层）', 'ok-tiles': 'OK – 切片正常响应', 'no-reply': '无响应', 'used-by-both': '两个地图都在使用',
                'osm-name': 'OpenStreetMap（备用切片）', 'blocked-down': ' 被屏蔽/不可用', 'fallback-only': '仅备用',
                'ipwho-name': 'ipwho.is（主要地理定位）', 'dns-name': 'dns.google（DNS 查询）', 'domain-ip': '域名和 IP 查询', 'dns-detail': 'A/AAAA/PTR 查询',
                'crt-name': 'CRT.sh（证书透明度）', 'free-nokey': '免费，无需密钥', 'crt-unstable': 'crt.sh 经常不稳定 – 稍后再试', 'timeout': '超时/网络',
                'wb-name': 'Wayback Machine CDX', 'wb-down': ' Internet Archive 目前离线（HTTP 503）', 'wb-proxy': '免费 – 需在 API 标签填写代理',
                'censys-name': 'Censys Platform API', 'shodan-name': 'Shodan API', 'ok-active': 'OK – 活跃', 'pat': '需要 Personal Access Token', 'apikey': '需要 API 密钥',
                'cors': '无法从浏览器测试（CORS 限制）', 'err-check': '检查错误：', 'retry': ' – 请重试或检查网络连接。'
            },
            ru: {
                'ok-latest': 'OK – всегда загружает последнюю версию', 'latest': 'новейшая: v', 'unknown': 'неизвестно', 'no-ver': 'не удалось получить версию',
                'leaflet-upd': ' есть более новая версия', 'file-uses': 'файл использует v', 'cosmetic': '(косметика – работает нормально)', 'ok-updated': 'OK – обновлено',
                'all-upd': 'Всё обновлено', 'upd-avail': ' Доступно обновление: ',
                'open-tab': 'Проверить в новой вкладке',
                'already-running': ' Проверка уже выполняется – подождите',
                'issues': 'Обнаружены проблемы – см. строки ниже',
                'v968-warn': 'Один или несколько необязательных API-провайдеров не отвечают:',
                'upd-ai-det-name': "ИИ-детекторы (внешние)", 'upd-ai-df-name': "Сканеры дипфейков", 'upd-ai-live': "%d/%n доступны", 'upd-ai-down': "недоступны: ", 'upd-ai-sub': "Кнопки во вкладке ИИ получают зелёные/красные точки. Нет ответа значит заблокировано или офлайн (no-cors-пинг не может прочитать HTTP-статус).",
                'upd-badge-ok': 'Обновлено', 'ver-updating': 'Обновление…',
                'logo-upd': 'Обновляем логотип и машины…',
                'phase-libs': 'библиотеки',
                'phase-map': 'карточные флажки',
                'phase-geo': 'геолокация',
                'phase-api': 'API-эндпоинты',
                'prog-step': 'Проверка – прогресс',
                'esri-name': 'Esri World Street Map (основной слой карты)', 'ok-tiles': 'OK – плитки отвечают', 'no-reply': 'нет ответа', 'used-by-both': 'используется обеими картами',
                'osm-name': 'OpenStreetMap (резервные плитки)', 'blocked-down': ' заблокирован/недоступен', 'fallback-only': 'только резерв',
                'ipwho-name': 'ipwho.is (основная геолокация)', 'dns-name': 'dns.google (DNS-запросы)', 'domain-ip': 'запросы доменов и IP', 'dns-detail': 'запросы A/AAAA/PTR',
                'crt-name': 'CRT.sh (прозрачность сертификатов)', 'free-nokey': 'бесплатно, без ключа', 'crt-unstable': 'crt.sh часто нестабилен – попробуйте позже', 'timeout': 'таймаут/сеть',
                'wb-name': 'Wayback Machine CDX', 'wb-down': ' Internet Archive сейчас недоступен (HTTP 503)', 'wb-proxy': 'бесплатно – нужно поле прокси во вкладке API',
                'censys-name': 'Censys Platform API', 'shodan-name': 'Shodan API', 'ok-active': 'OK – активен', 'pat': 'нужен Personal Access Token', 'apikey': 'нужен API-ключ',
                'cors': 'нельзя проверить из браузера (блокировка CORS)', 'err-check': 'Ошибка проверки: ', 'retry': ' – попробуйте снова или проверьте соединение.'
            }
        };

