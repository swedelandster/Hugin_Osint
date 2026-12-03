        function odUpscaleCard(title, src, meta, downloadName) {
            var safeTitle = esc(title || '');
            var safeSrc = esc(String(src || ''));
            var safeMeta = esc(meta || '');
            var name = esc(downloadName || 'upscaled.png');
            return '<div style="background:var(--card,#10182b);border:1px solid var(--border,#ffffff1f);border-radius:10px;padding:10px;">'
                + '<div style="font-size:12px;font-weight:700;margin-bottom:6px;">' + safeTitle + '</div>'
                + '<img src="' + safeSrc + '" alt="" style="width:100%;height:auto;border-radius:8px;display:block;background:#0002;">'
                + '<div style="font-size:11px;color:var(--text-muted);margin-top:6px;">' + safeMeta + '</div>'
                + '<a class="btn btn-secondary btn-sm" style="margin-top:8px;display:inline-flex;" href="' + safeSrc + '" download="' + name + '">Download</a>'
                + '</div>';
        }

        function odCanvasUpscale(file, scale) {
            return new Promise(function(resolve, reject) {
                var url = URL.createObjectURL(file);
                var img = new Image();
                img.onload = function () {
                    try {
                        var w = Math.max(1, img.naturalWidth || img.width || 1);
                        var h = Math.max(1, img.naturalHeight || img.height || 1);
                        var cw = Math.max(1, Math.round(w * scale));
                        var ch = Math.max(1, Math.round(h * scale));
                        var c = document.createElement('canvas');
                        c.width = cw; c.height = ch;
                        var ctx = c.getContext('2d');
                        ctx.imageSmoothingEnabled = true;
                        if (ctx.imageSmoothingQuality) ctx.imageSmoothingQuality = 'high';
                        ctx.drawImage(img, 0, 0, cw, ch);
                        c.toBlob(function (blob) {
                            URL.revokeObjectURL(url);
                            if (!blob) { reject(new Error('Canvas export failed')); return; }
                            var outUrl = URL.createObjectURL(blob);
                            resolve({ url: outUrl, width: cw, height: ch, size: blob.size, mime: blob.type || 'image/png', name: (file.name.replace(/\.[^.]+$/, '') || 'image') + '-x' + scale + '-canvas.png' });
                        }, 'image/png');
                    } catch (e) { URL.revokeObjectURL(url); reject(e); }
                };
                img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Image load failed')); };
                img.src = url;
            });
        }

        async function odUpscaleRun() {
            var inp = document.getElementById('up-input');
            var out = document.getElementById('up-out');
            var lang = (document.getElementById('languageSelect') || {}).value || 'da';
            var dict = (window.translations && translations[lang]) || translations.da || translations.en || {};
            var file = inp && inp.files && inp.files[0];
            if (!file) { odUpscaleStatus(dict['up-no-file'] || 'Vælg et billede først.', true); return; }
            var scale = parseInt(((document.getElementById('up-scale') || {}).value || '2'), 10) === 4 ? 4 : 2;
            var mode = ((document.getElementById('up-mode') || {}).value || 'auto');
            odUpscaleStatus(dict['up-working'] || 'Opskalerer…', false);
            if (out) out.innerHTML = '';

            var srcUrl = URL.createObjectURL(file);
            var srcMeta = esc(file.name) + ' · ' + Math.round(file.size / 1024) + ' KB';
            if (out) out.innerHTML += odUpscaleCard('Original', srcUrl, srcMeta, file.name);

            async function doCanvas(reason) {
                var r = await odCanvasUpscale(file, scale);
                if (out) out.innerHTML += odUpscaleCard('Canvas ' + scale + '×', r.url, r.width + '×' + r.height + ' · ' + Math.round(r.size / 1024) + ' KB', r.name);
                odUpscaleStatus((reason ? reason + ' ' : '') + (dict['up-canvas-ok'] || 'Canvas-opskalering fuldført (simpel, ingen AI-detaljer).'), false);
            }

            if (mode === 'canvas') {
                try { await doCanvas(''); } catch (e) { odUpscaleStatus((dict['up-err'] || 'Opskalering fejlede.') + ' ' + esc(e && e.message ? e.message : String(e)), true); }
                return;
            }

            try {
                var base = (typeof odHoleheBase === 'function') ? odHoleheBase() : 'http://127.0.0.1:8666';
                var url = base.replace(/\/+$/, '') + '/upscale?scale=' + encodeURIComponent(scale) + '&name=' + encodeURIComponent(file.name || 'image');
                var resp = await fetch(url, { method: 'POST', mode: 'cors', cache: 'no-store', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file });
                var data = await resp.json().catch(function () { return null; });
                if (resp.ok && data && data.ok && data.image) {
                    var meta = (data.output && data.output.width ? (data.output.width + '×' + data.output.height + ' · ') : '') + Math.round(((data.output && data.output.size) || 0) / 1024) + ' KB · ' + esc(data.backend || 'AI');
                    var name = (file.name.replace(/\.[^.]+$/, '') || 'image') + '-x' + scale + '-ai.png';
                    if (out) out.innerHTML += odUpscaleCard('AI ' + scale + '×', data.image, meta, name);
                    odUpscaleStatus(dict['up-ai-ok'] || 'AI-opskalering fuldført lokalt.', false);
                    return;
                }
                var msg = (data && (data.error || data.message)) || ('HTTP ' + resp.status);
                if (mode === 'ai') {
                    odUpscaleStatus((dict['up-err'] || 'Opskalering fejlede.') + ' ' + msg, true);
                    return;
                }
                await doCanvas((dict['up-ai-missing'] || 'Lokal AI-upscaler ikke tilgængelig – bruger canvas-fallback.') + ' (' + msg + ')');
            } catch (e) {
                if (mode === 'ai') {
                    odUpscaleStatus((dict['up-err'] || 'Opskalering fejlede.') + ' ' + (e && e.message ? e.message : String(e)), true);
                    return;
                }
                try { await doCanvas(dict['up-ai-missing'] || 'Lokal AI-upscaler ikke tilgængelig – bruger canvas-fallback.'); }
                catch (e2) { odUpscaleStatus((dict['up-err'] || 'Opskalering fejlede.') + ' ' + (e2 && e2.message ? e2.message : String(e2)), true); }
            }
        }
        window.odUpscaleRun = odUpscaleRun;

        /* ===== v9.202: AI-tjeneste-liste - live-tjek ved opstart + valgfrit dynamisk register ===== */
        var OD_AI_SVCS = [
            { k: 'gptzero', n: 'GPTZero', u: 'https://gptzero.me', g: 'ai' },
            { k: 'zerogpt', n: 'ZeroGPT', u: 'https://zerogpt.com', g: 'ai' },
            { k: 'copyleaks', n: 'Copyleaks', u: 'https://copyleaks.com', g: 'ai' },
            { k: 'winston', n: 'Winston AI', u: 'https://gowinston.ai', g: 'ai' },
            { k: 'hive', n: 'Hive AI', u: 'https://hivemoderation.com/ai-generated-content-detection', g: 'ai' },
            { k: 'openai', n: 'OpenAI Verify', u: 'https://openai.com/verify', g: 'ai' },
            { k: 'c2pa', n: 'Content Credentials (C2PA)', u: 'https://contentcredentials.org/verify', g: 'ai' },
            { k: 'synthid', n: 'SynthID Detector', u: 'https://synthid.com', g: 'ai' },
            { k: 'aiornot', n: 'AI or Not', u: 'https://aiornot.com', g: 'ai' },
            { k: 'sightengine', n: 'Sightengine', u: 'https://sightengine.com', g: 'ai' },
            { k: 'df-deepware', n: 'Deepware Scanner', u: 'https://scanner.deepware.ai', g: 'df' },
            { k: 'df-sensity', n: 'Sensity', u: 'https://sensity.ai', g: 'df' },
            { k: 'df-invid', n: 'InVID / WeVerify', u: 'https://www.invid-project.eu', g: 'df' },
            { k: 'df-synthid', n: 'SynthID Detector (video/audio)', u: 'https://synthid.com', g: 'df' },
            { k: 'df-openai', n: 'OpenAI Verify (audio)', u: 'https://openai.com/verify', g: 'df' }
        ];
        function odAiRegCache() {
            try { var raw = odLsGet('od-ai-reg-cache'); if (!raw) return null; var j = JSON.parse(raw); return (j && typeof j === 'object') ? j : null; } catch (e) { return null; }
        }
        window.odAiRegCache = odAiRegCache;
        function aiSvcValidList(a) {
            if (!Array.isArray(a)) return null;
            var out = [];
            for (var i = 0; i < a.length; i++) {
                var o = a[i] || {};
                if (o.n && o.u && /^https?:\/\//i.test(String(o.u))) out.push({ n: String(o.n).slice(0, 60), u: String(o.u), g: '' });
            }
            return out.length ? out : null;
        }
        window.aiSvcValidList = aiSvcValidList;
        function odAiList() {
            var reg = odAiRegCache();
            var rAi = (reg && aiSvcValidList(reg.ai)) || null;
            var rDf = (reg && aiSvcValidList(reg.deepfake)) || null;
            var out = [], dfo;
            if (rAi) { rAi.forEach(function (sv, ix) { out.push({ k: 'reg-ai-' + ix, n: sv.n, u: sv.u, g: 'ai' }); }); }
            else { OD_AI_SVCS.forEach(function (sv) { if (sv.g === 'ai') out.push({ k: sv.k, n: sv.n, u: sv.u, g: 'ai' }); }); }
            if (rDf) { dfo = []; rDf.forEach(function (sv, ix) { dfo.push({ k: 'reg-df-' + ix, n: sv.n, u: sv.u, g: 'df' }); }); }
            else { dfo = OD_AI_SVCS.filter(function (sv) { return sv.g === 'df'; }).map(function (sv) { return { k: sv.k, n: sv.n, u: sv.u, g: 'df' }; }); }
            return { ai: out, df: dfo };
        }
        function aiSvcAll() {
            var l = odAiList(), all = l.ai.slice(0);
            l.df.forEach(function (sv) { all.push(sv); });
            return all;
        }
        window.aiSvcAll = aiSvcAll;
        function aiSvcBtn(sv) {
            /* v9.354: URL'en blev foer indsat i en inline onclick via esc(), hvilket gav
               kodeudfoerelse fra et ondt register (esc dekoder &#39; til ' igen). Nu data-attribut. */
            return '<button type="button" class="btn btn-secondary btn-sm" data-svc-u="' + esc(sv.u) + '" data-svc-open="1">' + esc(sv.n) +
                '<span class="od-svc-dot" style="display:inline-block;width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.25);margin-left:6px;vertical-align:middle;"></span></button>';
        }
        if (!window.__odSvcOpenBound) {
            window.__odSvcOpenBound = true;
            document.addEventListener('click', function (e) {
                var b = e.target && e.target.closest ? e.target.closest('[data-svc-open]') : null;
                if (!b) return;
                var u = b.getAttribute('data-svc-u') || '';
                if (/^https?:\/\//i.test(u)) window.open(u, '_blank', 'noopener');
            });
        }
        function odAiRender() {
            var ge = document.getElementById('od-ai-ext-group'), de = document.getElementById('od-ai-df-group');
            var l = odAiList();
            if (ge) ge.innerHTML = l.ai.map(aiSvcBtn).join('');
            if (de) de.innerHTML = l.df.map(aiSvcBtn).join('');
            var ru = document.getElementById('od-ai-reg-url');
            if (ru && !ru.value) { var saved = odLsGet('od-ai-reg-url'); if (saved) ru.value = saved; }
        }
        window.odAiRender = odAiRender;
        function aiSvcPing(u, ms) {
            var m = ms || 8000;
            return new Promise(function (resolve) {
                var fin = function (ok) { resolve({ u: u, ok: !!ok }); };
                var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
                var tid = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e1) {} } fin(false); }, m);
                var o = { mode: 'no-cors' };
                if (ctrl) { o.signal = ctrl.signal; }
                fetch(u, o).then(function () { clearTimeout(tid); fin(true); }).catch(function () { clearTimeout(tid); fin(false); });
            });
        }
        window.aiSvcPing = aiSvcPing;
        window.odAiDots = function (res) {
            try {
                var btns = document.querySelectorAll('[data-svc-u]');
                for (var i = 0; i < btns.length; i++) {
                    var dot = btns[i].querySelector('.od-svc-dot'); if (!dot) continue;
                    var u = btns[i].getAttribute('data-svc-u');
                    var r = null;
                    for (var jx = 0; jx < (res || []).length; jx++) { if (res[jx] && res[jx].u === u) { r = res[jx]; break; } }
                    dot.style.background = r ? (r.ok ? '#4ade80' : '#f87171') : 'rgba(255,255,255,.25)';
                }
            } catch (e) {}
        };
        async function aiRegFetch() {
            var st = document.getElementById('od-ai-reg-status');
            var uEl = document.getElementById('od-ai-reg-url');
            var u = uEl ? String(uEl.value || '').trim() : '';
            var L = (document.getElementById('languageSelect') || {}).value || 'en';
            var dict = translations[L] || translations['en'];
            var status = function (t) { if (st) st.textContent = t; };
            if (!/^https?:\/\//i.test(u)) { status(dict['ai-reg-err'] || ''); return; }
            odLsSet('od-ai-reg-url', u);
            status('');
            var pu = document.getElementById('api-proxy-url');
            var px = pu ? String(pu.value || '').trim() : '';
            var target = px ? px + encodeURIComponent(u) : u;
            try {
                var resp = await odFetch(target);
                if (!resp.ok) throw new Error('HTTP ' + resp.status);
                var j = await resp.json();
                var ai = aiSvcValidList(j.ai), df = aiSvcValidList(j.deepfake);
                if (!ai && !df) throw new Error('format');
                odLsSet('od-ai-reg-cache', JSON.stringify({ ai: ai || [], deepfake: df || [] }));
                odAiRender();
                var res = await Promise.all(aiSvcAll().map(function (sv) { return aiSvcPing(sv.u, 9000); }));
                window.odAiDots(res);
                status((dict['ai-reg-ok'] || '').replace('%d', String((ai || []).length + (df || []).length)));
            } catch (e) {
                status(dict['ai-reg-err'] || '');
            }
        }
        window.aiRegFetch = aiRegFetch;

        /* v9.207 + v9.499: versions-register mod GitHub.
           JSON-format: { "v": "9.499", "url": "https://.../Hugin.html", "note": "valgfri" } */
        function verRegValid(j) {
            return (j && typeof j === 'object' && typeof j.v === 'string' && /^v?\d+\.\d+$/.test(j.v) &&
                    typeof j.url === 'string' && /^https?:\/\//i.test(j.url))
                ? { v: j.v, url: j.url, note: (typeof j.note === 'string' ? j.note.slice(0, 200) : '') }
                : null;
        }
        window.verRegValid = verRegValid;
        function verNum(v) { var m = /v?(\d+)\.(\d+)/.exec(String(v || '')); return m ? (parseInt(m[1], 10) * 100 + parseInt(m[2], 10)) : 0; }
        window.verNum = verNum;
        function verRegIsNewer(v) { return verNum(v) > verNum('v' + String(HUGIN_VERSION)); }
        function verRegTarget(u, fresh) {
            var target = String(u || '');
            if (fresh) target += (target.indexOf('?') >= 0 ? '&' : '?') + '_=' + Date.now();
            var pu = document.getElementById('api-proxy-url');
            var px = pu ? String(pu.value || '').trim() : '';
            return px ? px + encodeURIComponent(target) : target;
        }
        function verRegDict() {
            var L = (document.getElementById('languageSelect') || {}).value || 'da';
            return (typeof translations !== 'undefined' && (translations[L] || translations.en)) || {};
        }
        function verRegApply(j) {
            var st = document.getElementById('od-ver-reg-status');
            var get = document.getElementById('od-ver-get');
            var dl = document.getElementById('od-ver-download');
            var dict = verRegDict();
            var ny = verRegIsNewer(j.v);
            var badge = document.getElementById('od-ver-logo-badge');
            if (badge) {
                badge.style.display = ny ? 'inline-flex' : 'none';
                if (ny) badge.setAttribute('data-ver', j.v);
            }
            if (dl) {
                dl.style.display = ny ? 'inline-flex' : 'none';
                if (ny) { dl.setAttribute('data-url', j.url); dl.setAttribute('data-ver', j.v); }
            }
            if (get) {
                get.style.display = ny ? 'inline-flex' : 'none';
                if (ny) { get.setAttribute('href', j.url); get.setAttribute('title', j.url); }
            }
            if (st) {
                st.textContent = ny
                    ? (' ' + String(dict['ver-new-avail'] || '').replace('%v', String(j.v).replace(/^v/, '')) + (j.note ? ' · ' + j.note : ''))
                    : String(dict['ver-up-to-date'] || '');
            }
        }
        window.verRegApply = verRegApply;
        async function verRegFetch() {
            var st = document.getElementById('od-ver-reg-status');
            var uEl = document.getElementById('od-ver-reg-url');
            var u = uEl ? String(uEl.value || '').trim() : '';
            var dict = verRegDict();
            var status = function (t) { if (st) st.textContent = t; };
            if (!/^https?:\/\//i.test(u)) { status(dict['ver-reg-no-url'] || ''); return; }
            odLsSet('od-ver-reg-url', u);
            status(dict['ver-checking'] || '');
            try {
                var resp = await odFetch(verRegTarget(u, true), { cache: 'no-store' });
                if (!resp.ok) throw new Error('HTTP ' + resp.status);
                var v = verRegValid(await resp.json());
                if (!v) throw new Error('format');
                odLsSet('od-ver-reg-cache', JSON.stringify(v));
                odLsSet('od-ver-reg-checked-at', String(Date.now()));
                verRegApply(v);
            } catch (e) {
                status(dict['ver-reg-err'] || '');
            }
        }
        window.verRegFetch = verRegFetch;
        async function verRegDownload() {
            var st = document.getElementById('od-ver-reg-status');
            var dict = verRegDict();
            var status = function (t) { if (st) st.textContent = t; };
            var c = null;
            try { c = verRegValid(JSON.parse(odLsGet('od-ver-reg-cache') || 'null')); } catch (e) {}
            if (!c) {
                await verRegFetch();
                try { c = verRegValid(JSON.parse(odLsGet('od-ver-reg-cache') || 'null')); } catch (e2) {}
            }
            if (!c) { status(dict['ver-reg-err'] || ''); return; }
            if (!verRegIsNewer(c.v)) { status(dict['ver-up-to-date'] || ''); return; }
            status(dict['ver-dl-wait'] || '');
            try {
                var resp = await odFetch(verRegTarget(c.url, false));
                if (!resp.ok) throw new Error('HTTP ' + resp.status);
                var blob = await resp.blob();
                if (blob.size < 10000) throw new Error('too small');
                var head = await blob.slice(0, 2048).text();
                if (!/<(!doctype html|html)/i.test(head)) throw new Error('format');
                var name = 'Hugin-v' + String(c.v).replace(/^v/, '') + '.html';
                var url = URL.createObjectURL(blob);
                var a = document.createElement('a');
                a.href = url; a.download = name; a.style.display = 'none';
                document.body.appendChild(a); a.click(); a.remove();
                setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
                status(String(dict['ver-dl-ok'] || '').replace('%f', name));
            } catch (e) {
                status(dict['ver-dl-err'] || dict['ver-reg-err'] || '');
            }
        }
        window.verRegDownload = verRegDownload;
        /* genskab URL + cache-status ved boot; auto-tjek kun mod standard-GitHub-URL, max hver 6. time */
        (function () {
            var uEl = document.getElementById('od-ver-reg-url');
            var def = uEl ? String(uEl.getAttribute('data-od-default-url') || '') : '';
            var saved = odLsGet('od-ver-reg-url');
            if (saved && /hugin-osint\/hugin/i.test(saved)) { saved = ''; odLsSet('od-ver-reg-url', ''); }
            if (uEl && !uEl.value) uEl.value = saved || def;
            var c = null;
            try { c = verRegValid(JSON.parse(odLsGet('od-ver-reg-cache') || 'null')); } catch (e) {}
            setTimeout(function () { if (c) verRegApply(c); }, 0);
            setTimeout(function () {
                try {
                    var u = uEl ? String(uEl.value || '').trim() : '';
                    if (!def || u !== def) return;
                    var last = Number(odLsGet('od-ver-reg-checked-at') || 0);
                    if (Date.now() - last < 6 * 60 * 60 * 1000) return;
                    verRegFetch();
                } catch (e2) {}
            }, 1800);
        })();
        odAiRender();

        function runTool(action) {
            const input = document.getElementById('tool-input').value;
            const output = document.getElementById('tool-output');
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];

            try {
                odCaseLog('Værktøj', action, input.slice(0, 600));
                if (action === 'urlEncode') {
                    output.value = encodeURIComponent(input);
                } else if (action === 'urlDecode') {
                    output.value = decodeURIComponent(input);
                } else if (action === 'base64Encode') {
                    output.value = b64EncodeUnicode(input);
                } else if (action === 'base64Decode') {
                    output.value = b64DecodeUnicode(input.trim());
                } else if (action === 'jwtDecode') {
                    const parts = input.trim().split('.');
                    if (parts.length < 2) { output.value = dict["msg-invalid-jwt"] || "Ugyldigt JWT-format."; return; }
                    const decode = (str) => b64DecodeUnicode(str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - str.length % 4) % 4));
                    output.value = `HEADER:\n${JSON.stringify(JSON.parse(decode(parts[0])), null, 2)}\n\nPAYLOAD:\n${JSON.stringify(JSON.parse(decode(parts[1])), null, 2)}`;
                } else if (action === 'extractIPs') {
                    const ipRegex = /\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b/g;
                    const matches = input.match(ipRegex) || [];
                    const uniqueMatches = [...new Set(matches)];
                    output.value = uniqueMatches.length > 0 
                        ? uniqueMatches.join('\n') 
                        : (dict["msg-no-ips"] || "Ingen IP-adresser fundet.");
                } else if (action === 'extractEmails') {
                    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
                    const matches = input.match(emailRegex) || [];
                    const uniqueMatches = [...new Set(matches)];
                    output.value = uniqueMatches.length > 0 
                        ? uniqueMatches.join('\n') 
                        : (dict["msg-no-emails"] || "Ingen e-mailadresser fundet.");
                } else if (action === 'extractSubdomains') {
                    const domainRegex = /\b(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,6}\b/g;
                    const matches = input.match(domainRegex) || [];
                    const uniqueMatches = [...new Set(matches)];
                    output.value = uniqueMatches.length > 0 
                        ? uniqueMatches.join('\n') 
                        : (dict["msg-no-subs"] || "Ingen subdomæner eller domæner fundet.");
                } else if (action === 'hexEncode') {
                    output.value = Array.from(new TextEncoder().encode(input)).map(b => b.toString(16).padStart(2, '0')).join('');
                } else if (action === 'hexDecode') {
                    const hex = input.trim().replace(/0x/gi, '').replace(/[\s,]/g, '');
                    if (!hex || /[^0-9a-fA-F]/.test(hex) || hex.length % 2) { output.value = dict["msg-error"] || 'Ugyldig hex-streng.'; return; }
                    const bytes = new Uint8Array((hex.match(/.{2}/g) || []).map(h => parseInt(h, 16)));
                    output.value = new TextDecoder().decode(bytes);
                } else if (action === 'htmlEncode') {
                    output.value = input.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
                } else if (action === 'htmlDecode') {
                    output.value = input.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
                } else if (action === 'rot13') {
                    output.value = input.replace(/[a-zA-Z]/g, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b); });
                } else if (action === 'punycode') {
                    output.value = input.split(/[\s\n]+/).filter(Boolean).map(t => {
                        try { return new URL(/^[a-z]+:\/\//i.test(t) ? t : 'http://' + t).hostname; }
                        catch (e) { return t; }
                    }).join('\n');
                } else if (action === 'defang') {
                    output.value = input.replace(/\bhttps?:\/\/[^\s"'<>]+/gi, u => u.replace(/http/gi, 'hxxp').replace(/:/g, '[:]').replace(/\./g, '[.]'));
                } else if (action === 'refang') {
                    output.value = input.replace(/\[\.\]|\(\.\)/g, '.').replace(/\[:\]|\(:\)/g, ':').replace(/hxxp/gi, 'http');
                } else if (action === 'sortLines') {
                    output.value = input.split('\n').map(l => l.trim()).filter(Boolean).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' })).join('\n');
                } else if (action === 'dedupeLines') {
                    output.value = [...new Set(input.split('\n').map(l => l.trim()).filter(Boolean))].join('\n');
                } else if (action === 'stats') {
                    const words = (input.match(/\S+/g) || []).length;
                    const lines = input.split('\n');
                    const nonEmpty = lines.filter(l => l.trim());
                    output.value = (dict["st-chars"] || 'Tegn') + ': ' + input.length + ' (' + (dict["st-chars-ns"] || 'uden mellemrum') + ': ' + input.replace(/\s/g, '').length + ')\n'
                        + (dict["st-words"] || 'Ord') + ': ' + words + '\n'
                        + (dict["st-lines"] || 'Linjer') + ': ' + lines.length + ' (' + (dict["st-uniq"] || 'unikke') + ': ' + new Set(nonEmpty).size + ')';
                } else if (action === 'extractCustom') {
                    const pattern = document.getElementById('tool-custom-regex').value.trim();
                    if (!pattern) { output.value = (dict["msg-no-match"] || "Ingen match fundet."); return; }
                    const re = new RegExp(pattern.replace(/^\/(.*)\/[a-z]*$/, '$1'), 'g');
                    const matches = input.match(re) || [];
                    const uniqueMatches = [...new Set(matches)];
                    output.value = uniqueMatches.length > 0
                        ? uniqueMatches.join('\n')
                        : (dict["msg-no-match"] || "Ingen match fundet.");
                } else if (EXTRACTOR_TOOLS[action]) {
                    const [re, emptyMsg, filterFn] = EXTRACTOR_TOOLS[action];
                    const matches = input.match(re) || [];
                    let uniqueMatches = [...new Set(matches)];
                    if (filterFn) uniqueMatches = uniqueMatches.filter(filterFn);
                    output.value = uniqueMatches.length > 0
                        ? uniqueMatches.join('\n')
                        : (dict[emptyMsg] || dict["msg-no-match"] || "Ingen match fundet.");
                }
            } catch (e) { 
                output.value = (dict["msg-error"] || "Fejl: ") + e.message; 
            }
        }

        /* ===== GEO-LOKATION SEKTION ===== */
