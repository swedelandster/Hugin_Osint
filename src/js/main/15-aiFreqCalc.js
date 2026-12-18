        window.aiFreqCalc = aiFreqCalc;

        function aiFreqRun(dict, box, arrayBuf) {
            aiFreqCalc(arrayBuf).then(function (fr) {
                if (!fr) return;
                var wrap = document.createElement('div');
                wrap.style.cssText = 'margin-top:12px;border-top:1px dashed rgba(255,255,255,.15);padding-top:10px;';
                wrap.innerHTML =
                    '<div style="font-weight:700;margin-bottom:4px;">' + (dict['ai-freq-title'] || 'Spektrum') + '</div>' +
                    '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-start;">' +
                    '<img src="' + fr.url + '" alt="spectrum" style="width:180px;height:180px;image-rendering:pixelated;border:1px solid rgba(255,255,255,.15);border-radius:8px;">' +
                    '<div style="flex:1 1 180px;min-width:170px;font-size:12px;color:var(--text-muted,#8b96ad);font-style:italic;">' + (dict['ai-freq-note'] || '') + '</div>' +
                    '</div>';
                box.appendChild(wrap);
            });
        }
        window.aiFreqRun = aiFreqRun;

        /* pHash: 32x32 DCT-II, 8x8 lavfrekvens vs median -> 64-bit hex */
        function aiPhashCalc(arrayBuf) {
            return new Promise(function (resolve) {
                aiDecode(arrayBuf, function (img) {
                    if (!img) return resolve(null);
                    try {
                        var n = 32, g = aiGray(img, n);
                        var C = new Float64Array(n * n), v0, y, x, k, sum, cc;
                        /* rows: DCT-II i x */
                        var T1 = new Float64Array(n * n);
                        for (y = 0; y < n; y++) {
                            for (x = 0; x < n; x++) {
                                sum = 0;
                                for (k = 0; k < n; k++) sum += g[y * n + k] * Math.cos(Math.PI * (2 * k + 1) * x / (2 * n));
                                T1[y * n + x] = sum;
                            }
                        }
                        /* cols: DCT-II i y */
                        for (x = 0; x < n; x++) {
                            for (y = 0; y < n; y++) {
                                sum = 0;
                                for (k = 0; k < n; k++) sum += T1[k * n + x] * Math.cos(Math.PI * (2 * k + 1) * y / (2 * n));
                                C[y * n + x] = sum;
                            }
                        }
                        var vals = [];
                        for (y = 0; y < 8; y++) for (x = 0; x < 8; x++) vals.push(C[y * n + x]);
                        var srt = vals.slice().sort(function (a, b) { return a - b; });
                        var med = (srt[31] + srt[32]) / 2;
                        var hex = '', nib = 0, bits = 0;
                        for (var i3 = 0; i3 < 64; i3++) {
                            nib = (nib << 1) | (vals[i3] > med ? 1 : 0); bits++;
                            if (bits === 4) { hex += '0123456789abcdef'[nib]; nib = 0; bits = 0; }
                        }
                        resolve(hex);
                    } catch (e) { resolve(null); }
                });
            });
        }
        window.aiPhashCalc = aiPhashCalc;

        function aiPhashRun(dict, box, arrayBuf) {
            aiPhashCalc(arrayBuf).then(function (hex) {
                if (!hex) return;
                const wrap = document.createElement('div');
                wrap.style.cssText = 'margin-top:12px;border-top:1px dashed rgba(255,255,255,.15);padding-top:10px;';
                wrap.innerHTML =
                    '<div style="font-weight:700;margin-bottom:4px;">' + (dict['ai-phash-title'] || 'pHash') + '</div>' +
                    '<div style="font-family:monospace;font-size:14px;letter-spacing:1px;">' + hex + '</div>' +
                    '<div style="font-size:12px;color:var(--text-muted,#8b96ad);margin-top:4px;font-style:italic;">' + (dict['ai-phash-note'] || '') + '</div>';
                box.appendChild(wrap);
            });
        }
        window.aiPhashRun = aiPhashRun;

        /* Quick ELA metrics (for batch; no visualisation) */
        function aiElaQuick(arrayBuf) {
            return new Promise(function (resolve) {
                aiDecode(arrayBuf, function (img) {
                    if (!img) return resolve(null);
                    try {
                        var MAX = 320;
                        var scale = Math.min(1, MAX / Math.max(img.width || 1, img.height || 1));
                        var w = Math.max(1, Math.round((img.width || MAX) * scale)), h = Math.max(1, Math.round((img.height || MAX) * scale));
                        var c1 = document.createElement('canvas'); c1.width = w; c1.height = h;
                        var ctx1 = c1.getContext('2d'); ctx1.drawImage(img, 0, 0, w, h);
                        var orig = ctx1.getImageData(0, 0, w, h).data;
                        var ju = c1.toDataURL('image/jpeg', 0.90);
                        var img2 = new Image();
                        img2.onload = function () {
                            try {
                                var c2 = document.createElement('canvas'); c2.width = w; c2.height = h;
                                var ctx2 = c2.getContext('2d'); ctx2.drawImage(img2, 0, 0, w, h);
                                var comp = ctx2.getImageData(0, 0, w, h).data;
                                var sum = 0, hot = 0, n = w * h;
                                for (var i = 0; i < n; i++) {
                                    var p = i * 4;
                                    var d = (Math.abs(orig[p] - comp[p]) + Math.abs(orig[p+1] - comp[p+1]) + Math.abs(orig[p+2] - comp[p+2])) / 3;
                                    sum += d; if (d > 12) hot++;
                                }
                                resolve({ mean: +(sum / n).toFixed(2), hotPct: +(100 * hot / n).toFixed(1) });
                            } catch (e3) { resolve(null); }
                        };
                        img2.onerror = function () { resolve(null); };
                        img2.src = ju;
                    } catch (e) { resolve(null); }
                });
            });
        }
        window.aiElaQuick = aiElaQuick;

        /* Shared coordinator: runs from checkAIImage/checkAIImageUrl after ELA */
        function aiExtraRun(dict, box, arrayBuf, url) {
            try {
                window.__odScore = window.__odScore || {};
                var u8 = new Uint8Array(arrayBuf);
                var r = analyzeImageBytes(u8);
                window.__odScore.verdict = r.verdict;
                window.__odScore.aiKw = (r.aiKeywords || []).length;
                aiEXIFRun(dict, box, u8);
                aiC2PARun(dict, box, u8);
                aiFreqRun(dict, box, arrayBuf);
                aiPhashRun(dict, box, arrayBuf);
                aiScoreUpdate(dict);
            } catch (e) { /* lokal analyse */ }
        }
        window.aiExtraRun = aiExtraRun;

        /* Batch analysis: file by file locally (metadata + ELA metrics + pHash) */
        async function aiBatchRun(input) {
            var out = document.getElementById('ai-batch-out');
            var files = Array.prototype.slice.call((input.files || []));
            if (!files.length) { out.innerHTML = ''; return; }
            var L = (document.getElementById('languageSelect') || {}).value || 'en';
            var dict = translations[L] || translations['en'];
            var H = function (k) { return dict[k] || k; };
            out.innerHTML = '<p style="font-size:12.5px;">&#8987; ' + esc(String(files.length)) + '…</p>';
            var rows = [];
            var all = [];
            for (var i = 0; i < files.length; i++) {
                var f = files[i];
                try {
                    var buf = await f.arrayBuffer();
                    var u8 = new Uint8Array(buf);
                    var r = analyzeImageBytes(u8);
                    var ex = aiExifParse(u8);
                    var verKey = r.verdict === 'ai' ? 'ai-img-verdict-ai' : r.verdict === 'noexif' ? 'ai-img-verdict-noexif' : 'ai-img-verdict-clean';
                    var verCol = r.verdict === 'ai' ? '#f87171' : r.verdict === 'noexif' ? '#fbbf24' : '#4ade80';
                    var ela = await aiElaQuick(buf);
                    var ph = await aiPhashCalc(buf);
                    all.push({
                        name: f.name, size: f.size, exif: ex ? (ex.make || ex.model || ex.dt || 'yes') : '',
                        c2pa: !!(r.hasC2pa || r.hasJumbf), ver: (dict[verKey] || verKey), verCol: verCol,
                        ela: ela ? (ela.mean + ' / ' + ela.hotPct + '%') : '-', phash: ph || '-'
                    });
                } catch (e) { all.push({ name: f.name, size: 0, exif: '?', c2pa: false, ver: 'error', verCol: '#f87171', ela: '-', phash: '-' }); }
                rows.push('<tr><td>' + esc(String(f.name)) + '</td><td style="text-align:right;">' + (f.size / 1024).toFixed(0) + '</td><td>' + esc(String(all[all.length - 1].exif)) + '</td><td>' + (all[all.length - 1].c2pa? '&#9989;': '&#8211;') + '</td><td style="color:' + all[all.length - 1].verCol + ';">' + esc(String(all[all.length - 1].ver)) + '</td><td>' + esc(String(all[all.length - 1].ela)) + '</td><td style="font-family:monospace;">' + esc(String(all[all.length - 1].phash)) + '</td></tr>');
                out.innerHTML = '<table style="border-collapse:collapse;width:100%;min-width:640px;">' +
                    '<thead><tr style="text-align:left;color:var(--text-muted,#8b96ad);">' +
                    '<th>' + H('ai-bc-name') + '</th><th>KB</th><th>EXIF</th><th>C2PA</th><th>' + H('ai-bc-verdict') + '</th><th>' + H('ai-bc-ela') + '</th><th>' + H('ai-bc-phash') + '</th></tr></thead>' +
                    '<tbody>' + rows.join('') + '</tbody></table>';
            }
        }
        window.aiBatchRun = aiBatchRun;

        /* ===== Local image upscaling: AI via the Hugin server, fallback to canvas ===== */
        function odUpscaleClear() {
            var out = document.getElementById('up-out');
            var st = document.getElementById('up-status');
            if (out) out.innerHTML = '';
            if (st) st.textContent = '';
            var inp = document.getElementById('up-input');
            if (inp) inp.value = '';
        }
        window.odUpscaleClear = odUpscaleClear;

        function odUpscaleStatus(msg, isErr) {
            var st = document.getElementById('up-status');
            if (!st) return;
            st.style.color = isErr ? '#f87171' : 'var(--text-muted)';
            st.textContent = msg || '';
        }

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
            var lang = (document.getElementById('languageSelect') || {}).value || 'en';
            var dict = (window.translations && translations[lang]) || translations.en || translations.en || {};
            var file = inp && inp.files && inp.files[0];
            if (!file) { odUpscaleStatus(dict['up-no-file'] || 'Choose an image first.', true); return; }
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
                odUpscaleStatus((reason ? reason + ' ' : '') + (dict['up-canvas-ok'] || 'Canvas upscaling complete (simple, no AI details).'), false);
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
                    odUpscaleStatus(dict['up-ai-ok'] || 'AI upscaling completed locally.', false);
                    return;
                }
                var msg = (data && (data.error || data.message)) || ('HTTP ' + resp.status);
                if (mode === 'ai') {
                    odUpscaleStatus((dict['up-err'] || 'Opskalering fejlede.') + ' ' + msg, true);
                    return;
                }
                await doCanvas((dict['up-ai-missing'] || 'Local AI upscaler unavailable – using canvas fallback.') + ' (' + msg + ')');
            } catch (e) {
                if (mode === 'ai') {
                    odUpscaleStatus((dict['up-err'] || 'Opskalering fejlede.') + ' ' + (e && e.message ? e.message : String(e)), true);
                    return;
                }
                try { await doCanvas(dict['up-ai-missing'] || 'Local AI upscaler unavailable – using canvas fallback.'); }
                catch (e2) { odUpscaleStatus((dict['up-err'] || 'Opskalering fejlede.') + ' ' + (e2 && e2.message ? e2.message : String(e2)), true); }
            }
        }
        window.odUpscaleRun = odUpscaleRun;

        /* ===== v9.202: AI service list - live check at startup + optional dynamic registry ===== */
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
            /* v9.354: the URL used to be inserted into an inline onclick via esc(), which allowed
               code execution from a malicious registry (esc decodes &#39; back to '). Now a data attribute. */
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
                var moment = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e1) {} } fin(false); }, m);
                var o = { mode: 'no-cors' };
                if (ctrl) { o.signal = ctrl.signal; }
                fetch(u, o).then(function () { clearTimeout(moment); fin(true); }).catch(function () { clearTimeout(moment); fin(false); });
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
