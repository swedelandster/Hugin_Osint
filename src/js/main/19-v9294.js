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
        const HUGIN_VERSION = '9.501';
        var odBootOverlayOn = window.odBootOverlayOn || false, odBootShownAt = window.odBootShownAt || 0, odBootClosePending = window.odBootClosePending || false;
        window.odBootOverlayOn = odBootOverlayOn; window.odBootShownAt = odBootShownAt; window.odBootClosePending = odBootClosePending;
        var updT = (typeof window.updT === 'function') ? window.updT : function(key){
            var lang = (document.getElementById('languageSelect') || {}).value || 'da';
            var d = (window.UPD_I18N && (window.UPD_I18N[lang] || window.UPD_I18N.en)) || {};
            return d[key] || (window.UPD_I18N && window.UPD_I18N.en && window.UPD_I18N.en[key]) || (typeof translations !== 'undefined' && translations[lang] && translations[lang][key]) || (typeof translations !== 'undefined' && translations.en && translations.en[key]) || key;
        };
        window.updT = updT;
        const OD_BOOT_PHASES = window.OD_BOOT_PHASES || [
            { p: 40,  k: 'phase-libs', c: 'Chart.js / Leaflet' },
            { p: 60,  k: 'phase-map',  c: 'Esri / OSM' },
            { p: 80,  k: 'phase-geo',  c: 'ipwho.is / dns.google' },
            { p: 101, k: 'phase-api',  c: 'crt.sh / Wayback / Censys / Shodan + 9 API' }
        ];
        window.OD_BOOT_PHASES = OD_BOOT_PHASES;
        function odRingHue(pct){
            var p = Math.max(0, Math.min(100, Number(pct) || 0)) / 100;
            var from = [255,59,92], mid = [255,176,32], to = [61,255,154];
            var a, b, t;
            if (p <= 0.5) { a = from; b = mid; t = p / 0.5; } else { a = mid; b = to; t = (p - 0.5) / 0.5; }
            var c = a.map(function(v, i){ return Math.round(v + (b[i] - v) * t); });
            return { css: 'rgb(' + c.join(',') + ')', rgb: c.join(','), pct: Math.round(p * 100) };
        }
        var odRingLocked = window.odRingLocked || false, odRingLastPct = (typeof window.odRingLastPct==='number') ? window.odRingLastPct : -1;
        function odRingApply(pct, force){
            if (odRingLocked && !force) return;
            if (!force && odRingLastPct > pct) pct = odRingLastPct;
            odRingLastPct = pct; window.odRingLastPct = pct;
            var scr = document.getElementById('od-bootscreen');
            if (scr) {
                var c = odRingHue(pct);
                scr.style.setProperty('--ring', c.css);
                scr.style.setProperty('--ring-rgb', c.rgb);
                var s0 = scr.querySelector('#odbsRingStop0'), s1 = scr.querySelector('#odbsRingStop1');
                if (s0) s0.setAttribute('stop-color', c.css);
                if (s1) s1.setAttribute('stop-color', c.css);
                var fg = scr.querySelector('.od-bs-ring-fg');
                if (fg) fg.style.stroke = 'url(#odbsRingGrad)';
                var pctEl = scr.querySelector('.od-bs-ring-pct');
                if (pctEl) pctEl.style.color = '';
                scr.style.setProperty('--hud-ring-color', c.css);
            }
            var cc2 = odRingHue(pct);
            var footFill = document.querySelector('#od-bootscreen .obc-fill');
            if (footFill) { footFill.style.setProperty('background', cc2.css, 'important'); footFill.style.setProperty('box-shadow', '0 0 18px rgba(' + cc2.rgb + ',.6)', 'important'); }
            var footPct = document.querySelector('#od-bootscreen .obc-pct');
            if (footPct) footPct.style.setProperty('color', cc2.css, 'important');
            var pctBig = document.querySelector('#od-bootscreen .od-bs-ring-pct small');
            if (pctBig) pctBig.style.setProperty('color', cc2.css, 'important');
            var dots = document.querySelectorAll('#od-bootscreen .od-core-orbit i');
            dots.forEach(function(d){ d.style.setProperty('background', cc2.css, 'important'); d.style.setProperty('box-shadow', '0 0 10px ' + cc2.css + ',0 0 24px rgba(' + cc2.rgb + ',.62)', 'important'); });
        }
        window.odRingApply = odRingApply;
        window.odRingLock = function(v){ odRingLocked = !!v; window.odRingLocked = odRingLocked; if (!v) { odRingLastPct = -1; window.odRingLastPct = -1; } };
        function odBootCardEl() {
            let screen = document.getElementById('od-bootscreen');
            if (!screen) {
                screen = document.createElement('div');
                screen.id = 'od-bootscreen';
                screen.className = 'od-bootscreen';
                document.body.appendChild(screen);
            }
            const globeSvg = '<svg viewBox="0 0 500 500" fill="none"><defs><radialGradient id="odgGlow" cx="50%" cy="45%" r="50%"><stop offset="0%" stop-color="rgba(34,211,238,.18)"/><stop offset="70%" stop-color="rgba(34,211,238,.05)"/><stop offset="100%" stop-color="rgba(34,211,238,0)"/></radialGradient></defs><circle cx="250" cy="250" r="235" fill="url(#odgGlow)"/><circle class="g-ring" cx="250" cy="250" r="210"/><circle class="g-ring" cx="250" cy="250" r="170" style="stroke:rgba(34,211,238,.12)"/><g class="g-spin"><ellipse class="g-grid" cx="250" cy="250" rx="210" ry="70"/><ellipse class="g-grid" cx="250" cy="250" rx="210" ry="120"/><ellipse class="g-grid" cx="250" cy="250" rx="210" ry="170"/><ellipse class="g-grid" cx="250" cy="250" rx="70" ry="210"/><ellipse class="g-grid" cx="250" cy="250" rx="120" ry="210"/><ellipse class="g-grid" cx="250" cy="250" rx="170" ry="210"/><line class="g-grid" x1="40" y1="250" x2="460" y2="250"/><line class="g-grid" x1="250" y1="40" x2="250" y2="460"/></g><g class="g-spin-rev"><path class="g-net" d="M95 210 C150 170, 210 165, 250 190 S350 235, 405 205"/><path class="g-net" d="M110 290 C165 325, 220 330, 265 305 S360 270, 400 295"/><path class="g-net2" d="M250 60 C300 110, 330 170, 320 250 S285 390, 250 440"/><path class="g-net2" d="M250 60 C200 110, 170 170, 180 250 S215 390, 250 440"/><path class="g-net" d="M130 150 C190 190, 310 190, 370 150"/><path class="g-net2" d="M130 350 C190 310, 310 310, 370 350"/><circle class="g-node" cx="95" cy="210" r="3.5"/><circle class="g-node c" cx="250" cy="190" r="3.5"/><circle class="g-node" cx="405" cy="205" r="3.5"/><circle class="g-node c" cx="110" cy="290" r="3.5"/><circle class="g-node" cx="265" cy="305" r="3.5"/><circle class="g-node c" cx="400" cy="295" r="3.5"/><circle class="g-node" cx="250" cy="60" r="3.5"/><circle class="g-node c" cx="320" cy="250" r="3.5"/><circle class="g-node" cx="250" cy="440" r="3.5"/><circle class="g-pulse" cx="250" cy="190" r="8"/><circle class="g-pulse" cx="320" cy="250" r="8" style="animation-delay:1s"/><circle class="g-pulse" cx="265" cy="305" r="8" style="animation-delay:1.8s"/></g></svg>';
            let globe = screen.querySelector('.od-bs-globe');
            if (!globe) {
                globe = document.createElement('div');
                globe.className = 'od-bs-globe';
                globe.setAttribute('aria-hidden', 'true');
                globe.innerHTML = globeSvg;
                screen.appendChild(globe);
            }
            let bgGlobe = document.getElementById('od-bg-globe');
            if (!bgGlobe) {
                bgGlobe = document.createElement('div');
                bgGlobe.id = 'od-bg-globe';
                bgGlobe.className = 'od-bg-globe';
                bgGlobe.setAttribute('aria-hidden', 'true');
                bgGlobe.innerHTML = globeSvg.replace(/odgGlow/g, 'odgGlowBg');
                document.body.appendChild(bgGlobe);
            }
            let box = screen.querySelector('.od-bs-box');
            if (!box) {
                box = document.createElement('div');
                box.className = 'od-bs-box';
                screen.appendChild(box);
            }
            let deco = box.querySelector('.od-bs-deco');
            if (!deco) {
                deco = document.createElement('div');
                deco.className = 'od-bs-deco';
                deco.setAttribute('aria-hidden', 'true');
                deco.innerHTML = '<span class="od-hud-corner tl"></span><span class="od-hud-corner tr"></span><span class="od-hud-corner bl"></span><span class="od-hud-corner br"></span>' +
                    '<div class="od-hud-rail left"></div><div class="od-hud-rail right"></div>' +
                    '<span class="od-hud-vlabel left">SIGINT</span><span class="od-hud-vlabel right">TRACE</span>' +
                    '<div class="od-hud-scan"></div>';
                box.insertBefore(deco, box.firstChild);
            }
            let brand = box.querySelector('.od-bs-brand');
            if (!brand) {
                brand = document.createElement('div');
                brand.className = 'od-bs-brand';
                const _lg = document.getElementById('od-logo-img');
                let src = '';
                if (_lg) {
                    src = _lg.getAttribute('data-src') || _lg.src || '';
                    if (!src && _lg.querySelector) {
                        const im = _lg.querySelector('image');
                        if (im) src = im.getAttribute('href') || im.getAttributeNS('http://www.w3.org/1999/xlink', 'href') || '';
                    }
                }
                let logoHtml = '';
                if (_lg && _lg.cloneNode) {
                    const clone = _lg.cloneNode(true);
                    const idMap = {};
                    clone.removeAttribute('id');
                    clone.removeAttribute('tabindex');
                    clone.setAttribute('aria-hidden', 'true');
                    clone.setAttribute('class', 'od-bs-logo-svg');
                    clone.querySelectorAll('[id]').forEach(function (n) { const old = n.id; idMap[old] = old + '-boot'; n.id = idMap[old]; });
                    clone.querySelectorAll('[clip-path],[fill],[stroke],[mask],[filter]').forEach(function (n) {
                        ['clip-path', 'fill', 'stroke', 'mask', 'filter'].forEach(function (attr) {
                            const v = n.getAttribute(attr);
                            if (v && v.indexOf('#') >= 0) n.setAttribute(attr, v.replace(/#([\w-]+)/g, function (m, id) { return idMap[id] ? '#' + idMap[id] : m; }));
                        });
                    });
                    logoHtml = '<span class="od-bs-logo">' + clone.outerHTML + '</span>';
                } else if (src) {
                    logoHtml = '<img src="' + src + '" alt="Hugin">';
                }
                if (src) { try { box.style.setProperty('--od-boot-logo', 'url("' + src + '")'); } catch (e) {} }
                brand.innerHTML = logoHtml +
                    '<div class="od-bs-meta">HUGIN // OSINT CORE</div>' +
                    '<div class="od-bs-ver"><span class="obc-dim">' + esc((typeof updT === 'function' ? updT('ver-updating') : 'MODULE INTEGRITY')) + '</span> <span class="od-bs-dot">·</span> <strong>v' + esc(String(HUGIN_VERSION || '')) + '</strong></div>' +
                    '<div class="od-bs-badge-wrap"><div class="od-bs-badge"><i></i><span class="od-bs-badge-txt">SCANNING</span></div></div>';
                box.appendChild(brand);

                let ticks = '';
                for (let t = 0; t < 36; t++) {
                    const a = (t * 10) * Math.PI / 180;
                    const r1 = 94, r2 = (t % 3 === 0) ? 86 : 90;
                    ticks += '<line x1="' + (110 + Math.cos(a) * r1).toFixed(1) + '" y1="' + (110 + Math.sin(a) * r1).toFixed(1) + '" x2="' + (110 + Math.cos(a) * r2).toFixed(1) + '" y2="' + (110 + Math.sin(a) * r2).toFixed(1) + '" opacity="' + (t % 3 === 0 ? '.55' : '.22') + '"/>';
                }
                const stage = document.createElement('div');
                stage.className = 'od-bs-stage';
                stage.innerHTML =
                    '<div class="od-bs-core" aria-hidden="true">' +
                    '<svg class="od-core-svg" viewBox="0 0 220 220" fill="none">' +
                    '<defs><linearGradient id="odbsRingGrad" gradientUnits="userSpaceOnUse" x1="110" y1="22" x2="110" y2="198">' +
                    '<stop id="odbsRingStop0" offset="0" stop-color="#ff3b5c"/>' +
                    '<stop id="odbsRingStop1" offset="1" stop-color="#ff3b5c"/>' +
                    '</linearGradient></defs>' +
                    '<circle class="od-core-dash" cx="110" cy="110" r="104"/>' +
                    '<circle class="od-core-dash rev" cx="110" cy="110" r="99"/>' +
                    '<circle class="od-core-ring-bg" cx="110" cy="110" r="88"/>' +
                    '<circle class="od-bs-ring-fg" cx="110" cy="110" r="88" stroke="url(#odbsRingGrad)" stroke-dasharray="552.92" stroke-dashoffset="552.92" transform="rotate(-90 110 110)"/>' +
                    '<g class="od-core-cross"><line x1="18" y1="110" x2="202" y2="110"/><line x1="110" y1="18" x2="110" y2="202"/></g>' +
                    '<g class="od-core-ticks">' + ticks + '</g>' +
                    '<g class="od-core-sweep"><line x1="110" y1="22" x2="110" y2="84" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity=".55"/></g>' +
                    '</svg>' +
                    '<div class="od-core-grid"></div>' +
                    '<div class="od-core-orbit o1"><i></i><i></i><i></i></div>' +
                    '<div class="od-core-orbit o2"><i></i><i></i></div>' +
                    '<div class="od-core-scan"></div>' +
                    '<div class="od-bs-ring"><span class="od-bs-ring-pct">0<small>%</small></span><span class="od-core-label">OSINT CORE</span><span class="od-core-sub">MODULE INTEGRITY</span></div>' +
                    '</div>' +
                    '<div class="od-bs-body"></div>';
                box.appendChild(stage);

                const footer = document.createElement('div');
                footer.className = 'od-bs-footer';
                footer.innerHTML =
                    '<div class="obc-bar"><div class="obc-fill" style="width:0%"></div></div>' +
                    '<div class="obc-foot"><span class="obc-foot-label">' + esc((typeof updT === 'function' ? updT('prog-step') : 'CHECKING')) + '</span>' +
                    '<span class="obc-hud-right"><span class="obc-clock"></span><span class="obc-pct">0%</span><span class="obc-cursor">●</span></span></div>';
                box.appendChild(footer);
            }
            let body = box.querySelector('.od-bs-body');
            if (!body) {
                body = document.createElement('div');
                body.className = 'od-bs-body';
                const stageEl = box.querySelector('.od-bs-stage');
                (stageEl || box).appendChild(body);
            }
            return body;
        }        window.odBootCardEl = odBootCardEl;

