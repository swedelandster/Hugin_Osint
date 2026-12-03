        window.aiScoreUpdate = aiScoreUpdate;

        function aiRevOpen(svc) {
            var u = (document.getElementById('ai-img-url').value || '').trim();
            var m = {
                lens: ['https://lens.google.com/uploadbyurl?url=', 'https://lens.google.com/'],
                yandex: ['https://yandex.com/images/search?rpt=imageview&url=', 'https://yandex.com/images/'],
                bing: ['https://www.bing.com/images/search?view=detailv2&iss=sbi&q=imgurl:', 'https://www.bing.com/images'],
                tineye: ['https://tineye.com/?url=', 'https://tineye.com/']
            };
            var p = m[svc] || m.lens;
            if (u && /^https?:\/\//i.test(u)) window.open(p[0] + encodeURIComponent(u), '_blank', 'noopener');
            else window.open(p[1], '_blank', 'noopener');
        }
        window.aiRevOpen = aiRevOpen;

        /* EXIF: find 'Exif\0\0-nytte' og parse TIFF IFD0 (+GPS), 100% lokalt */
        function aiExifParse(u8) {
            try {
                var lim = Math.min(u8.length, 2097152);
                var T = -1;
                for (var i = 0; i + 5 < lim; i++) {
                    if (u8[i] === 0x45 && u8[i+1] === 0x78 && u8[i+2] === 0x69 && u8[i+3] === 0x66 && u8[i+4] === 0) { T = i + 6; break; }
                }
                if (T < 0 || T + 8 > u8.length) return null;
                var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
                var le = dv.getUint16(T) === 0x4949;
                var ifdOff = T + dv.getUint32(T + 4, le);
                if (ifdOff <= T || ifdOff + 2 > u8.length) return null;
                function readIFD(off) {
                    var m = {};
                    var n = dv.getUint16(off, le);
                    if (n > 200 || off < 0 || off + 2 + n * 12 > u8.length) return m;
                    for (var k = 0; k < n; k++) {
                        var e = off + 2 + k * 12;
                        var tag = dv.getUint16(e, le), typ = dv.getUint16(e + 2, le), cnt = dv.getUint32(e + 4, le);
                        var sz = {1:1,2:1,3:2,4:4,5:8,7:1,9:4,10:8}[typ] || 0;
                        if (!sz) continue;
                        m[tag] = { type: typ, cnt: cnt, off: (sz * cnt <= 4) ? e + 8 : T + dv.getUint32(e + 8, le) };
                    }
                    return m;
                }
                function fx(fe) { var v = ''; for (var j = 0; j < fe.cnt && fe.off + j < u8.length; j++) { var c = u8[fe.off + j]; if (!c) break; v += String.fromCharCode(c); } return v.trim(); }
                function rat(o) { try { return dv.getUint32(o, le) / (dv.getUint32(o + 4, le) || 1); } catch (e2) { return 0; } }
                var ifd0 = readIFD(ifdOff);
                var out = { fields: 0 };
                function set(k, v) { if (v) { out[k] = v; out.fields++; } }
                if (ifd0[271]) set('make', fx(ifd0[271]));
                if (ifd0[272]) set('model', fx(ifd0[272]));
                if (ifd0[305]) set('software', fx(ifd0[305]));
                if (ifd0[306]) set('dt', fx(ifd0[306]));
                if (ifd0[315]) set('artist', fx(ifd0[315]));
                if (ifd0[33432]) set('copyright', fx(ifd0[33432]));
                if (ifd0[34855]) set('iso', String(dv.getUint16(ifd0[34855].off, le)));
                if (ifd0[33434]) set('exp', rat(ifd0[33434].off).toFixed(3) + ' s');
                if (ifd0[33437]) set('fnum', 'f/' + rat(ifd0[33437].off).toFixed(1));
                if (ifd0[34853]) {
                    var g = readIFD(ifd0[34853].off);
                    if (g[2] && g[4]) {
                        var lat = (rat(g[2].off) + rat(g[2].off + 8) / 60 + rat(g[2].off + 16) / 3600) || 0;
                        var lon = (rat(g[4].off) + rat(g[4].off + 8) / 60 + rat(g[4].off + 16) / 3600) || 0;
                        if (g[1] && fx(g[1]) === 'S') lat = -lat;
                        if (g[3] && fx(g[3]) === 'W') lon = -lon;
                        if (lat || lon) set('gps', lat.toFixed(6) + ', ' + lon.toFixed(6));
                    }
                }
                return out.fields ? out : null;
            } catch (e) { return null; }
        }
        window.aiExifParse = aiExifParse;

        function aiEXIFRun(dict, box, u8) {
            var wrap = document.createElement('div');
            wrap.style.cssText = 'margin-top:12px;border-top:1px dashed rgba(255,255,255,.15);padding-top:10px;';
            var ex = aiExifParse(u8);
            var rows = '';
            if (ex) {
                var lb = { make: 'Make', model: 'Model', software: 'Software', dt: 'Date/Time', artist: 'Artist', copyright: '(c)', iso: 'ISO', exp: 'Exposure', fnum: 'Aperture', gps: 'GPS' };
                for (var k in lb) { if (ex[k]) rows += '<div>' + lb[k] + ': <b>' + esc(String(ex[k])) + '</b></div>'; }
                if (ex.gps) rows += '<div style="margin-top:4px;"><a href="https://www.google.com/maps?q=' + encodeURIComponent(ex.gps) + '" target="_blank" rel="noopener">&#128205; Google Maps</a></div>';
                if (window.__odScore) window.__odScore.exif = true;
            } else {
                rows = '<div style="color:var(--text-muted,#8b96ad);font-style:italic;">' + (dict['ai-exif-none'] || '') + '</div>';
                if (window.__odScore) window.__odScore.exif = false;
            }
            wrap.innerHTML = '<div style="font-weight:700;margin-bottom:4px;">' + (dict['ai-exif-title'] || 'EXIF') + '</div><div style="font-size:12.5px;">' + rows + '</div>';
            box.appendChild(wrap);
        }
        window.aiEXIFRun = aiEXIFRun;

        /* C2PA-manifest-tjek: bytescan efter 'c2pa' / 'jumbf' */
        function aiC2PARun(dict, box, u8) {
            var lim = Math.min(u8.length, 1048576);
            var hasC = false, hasJ = false;
            for (var i = 0; i + 4 < lim; i++) {
                var b0 = u8[i];
                if (b0 === 0x63 && u8[i+1] === 0x32 && u8[i+2] === 0x70 && u8[i+3] === 0x61) { hasC = true; break; }
                if (b0 === 0x6a && u8[i+1] === 0x75 && u8[i+2] === 0x6d && u8[i+3] === 0x62) { hasJ = true; }
            }
            var wrap = document.createElement('div');
            wrap.style.cssText = 'margin-top:12px;border-top:1px dashed rgba(255,255,255,.15);padding-top:10px;';
            wrap.innerHTML = '<div style="font-weight:700;margin-bottom:4px;">' + (dict['ai-c2pa-title'] || 'C2PA') + '</div>' +
                '<div style="font-size:12.5px;color:' + ((hasC || hasJ) ? '#4ade80' : 'var(--text-muted,#8b96ad)') + ';">' +
                ((hasC || hasJ) ? (dict['ai-c2pa-found'] || '') : (dict['ai-c2pa-none'] || '')) + '</div>';
            box.appendChild(wrap);
            if (window.__odScore) window.__odScore.c2pa = !!(hasC || hasJ);
        }
        window.aiC2PARun = aiC2PARun;

        /* Faelles decode-hjaelper: Image fra ArrayBuffer */
        function aiDecode(arrayBuf, cb) {
            try {
                var objURL = URL.createObjectURL(new Blob([arrayBuf], { type: 'image/*' }));
                var img = new Image();
                img.onload = function () { try { cb(img); } finally { try { URL.revokeObjectURL(objURL); } catch (e2) {} } };
                img.onerror = function () { try { URL.revokeObjectURL(objURL); } catch (e3) {} };
                img.src = objURL;
            } catch (e) {}
        }
        window.aiDecode = aiDecode;

        /* Grayscale n x n matrix */
        function aiGray(img, n) {
            var c = document.createElement('canvas'); c.width = n; c.height = n;
            var ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, n, n);
            var d = ctx.getImageData(0, 0, n, n).data, g = new Float64Array(n * n);
            for (var i = 0; i < n * n; i++) { var p = i * 4; g[i] = 0.299 * d[p] + 0.587 * d[p+1] + 0.114 * d[p+2]; }
            return g;
        }
        window.aiGray = aiGray;

        /* Frekvensanalyse: 2D-DFT 64x64 (to buffer-pass, korrekt kompleks), log-magnitude heat-kort */
        function aiFreqCalc(arrayBuf) {
            return new Promise(function (resolve) {
                aiDecode(arrayBuf, function (img) {
                    if (!img) return resolve(null);
                    try {
                        var n = 64, g = aiGray(img, n);
                        var F = new Float64Array(n * n), G = new Float64Array(n * n);
                        var x, y, k, a, sr, si, cs, sn;
                        for (y = 0; y < n; y++) {
                            for (x = 0; x < n; x++) {
                                sr = 0; si = 0;
                                for (k = 0; k < n; k++) {
                                    a = 2 * Math.PI * k * x / n; cs = Math.cos(a); sn = Math.sin(a);
                                    sr += g[y * n + k] * cs; si -= g[y * n + k] * sn;
                                }
                                F[y * n + x] = sr; G[y * n + x] = si;
                            }
                        }
                        var R = new Float64Array(n * n), I = new Float64Array(n * n);
                        var sr2, si2, cs2, sn2, ar, ai2;
                        for (x = 0; x < n; x++) {
                            for (y = 0; y < n; y++) {
                                sr2 = 0; si2 = 0;
                                for (k = 0; k < n; k++) {
                                    a = 2 * Math.PI * k * y / n; cs2 = Math.cos(a); sn2 = Math.sin(a);
                                    ar = F[k * n + x]; ai2 = G[k * n + x];
                                    sr2 += ar * cs2 + ai2 * sn2;
                                    si2 += ai2 * cs2 - ar * sn2;
                                }
                                R[y * n + x] = sr2; I[y * n + x] = si2;
                            }
                        }
                        var mag = new Float64Array(n * n), mx = 0, half = n / 2, u, v, su, sv, m;
                        for (v = 0; v < n; v++) for (u = 0; u < n; u++) {
                            m = Math.log(1 + Math.sqrt(R[v * n + u] * R[v * n + u] + I[v * n + u] * I[v * n + u]));
                            su = (u + half) % n; sv = (v + half) % n;
                            mag[sv * n + su] = m; if (m > mx) mx = m;
                        }
                        var c = document.createElement('canvas'); c.width = n; c.height = n;
                        var ctx = c.getContext('2d'), out = ctx.createImageData(n, n), o = out.data;
                        for (var i2 = 0; i2 < n * n; i2++) {
                            var t = mx ? Math.min(1, mag[i2] / mx) : 0, p2 = i2 * 4;
                            o[p2] = Math.round(255 * Math.min(1, t * 2));
                            o[p2+1] = Math.round(255 * Math.max(0, Math.min(1, t * 2 - 0.3)));
                            o[p2+2] = Math.round(255 * Math.max(0, t - 0.55));
                            o[p2+3] = 255;
                        }
                        ctx.putImageData(out, 0, 0);
                        resolve({ url: c.toDataURL('image/png'), peak: mx.toFixed(2) });
                    } catch (e) { resolve(null); }
                });
            });
        }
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

        /* Hurtig-ELA metrics (til batch; ingen visualisering) */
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

        /* Faelles koordinator: koeres fra checkAIImage/checkAIImageUrl efter ELA */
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

        /* Batch-analyse: fil for fil lokalt (metadata + ELA-metrics + pHash) */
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
                        name: f.name, size: f.size, exif: ex ? (ex.make || ex.model || ex.dt || 'ja') : '',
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

        /* ===== Lokal billed-opskalering: AI via Hugin-server, fallback til canvas ===== */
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
