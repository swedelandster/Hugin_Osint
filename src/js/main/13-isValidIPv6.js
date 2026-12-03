        function isValidIPv6(s) {
            if (/^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/.test(s)) return false; /* MAC-adresse */
            const parts = s.split(':');
            if (parts.length < 2 || parts.length > 8) return false;
            const dc = s.match(/::/g); if (dc && dc.length > 1) return false;
            if (!parts.every(p => p === '' || /^[0-9A-Fa-f]{1,4}$/.test(p))) return false;
            return /::/.test(s) || parts.some(p => /^[0-9A-Fa-f]{3,4}$/.test(p));
        }
        function isNotDateLike(m) {
            if (/^\d{4}-\d{2}-\d{2}$/.test(m) || /^\d{2}\.\d{2}\.\d{4}$/.test(m)) return false;
            /* v9.289-fix: afvis også årstal-agtige strenge (fx CVE-2024-1234 / 2024-1234) */
            if (/^(?:19|20)\d{2}[-.]\d{1,4}$/.test(m)) return false;
            if (!m.includes('+') && m.replace(/\D/g, '').length > 8) return false;
            return true;
        }
        const EXTRACTOR_TOOLS = {
            extractURLs:      [/\bhttps?:\/\/[^\s"'<>\\]+/gi, "msg-no-match"],
            extractIPv6:      [/\b[A-Fa-f0-9:]*:[A-Fa-f0-9:]*\b/g, "msg-no-match", isValidIPv6],
            extractCIDRs:     [/\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\/(?:[0-9]|[12][0-9]|3[0-2])\b/g, "msg-no-match"],
            extractMACs:      [/\b[0-9A-Fa-f]{2}(?::[0-9A-Fa-f]{2}){5}\b|\b[0-9A-Fa-f]{2}(?:-[0-9A-Fa-f]{2}){5}\b/g, "msg-no-match"],
            extractHashes:    [/\b[A-Fa-f0-9]{32}\b|\b[A-Fa-f0-9]{40}\b|\b[A-Fa-f0-9]{64}\b|\b[A-Fa-f0-9]{128}\b/g, "msg-no-match"],
            extractJWTs:      [/\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\b/g, "msg-no-match"],
            extractAPIKeys:   [/\b(?:AKIA[0-9A-Z]{16}|ASIA[0-9A-Z]{16}|AIza[0-9A-Za-z_\-]{35}|xox[baprs]-[0-9A-Za-z\-]{10,}|ghp_[0-9A-Za-z]{36}|gho_[0-9A-Za-z]{36}|sk_live_[0-9a-zA-Z]{24,}|sk-[0-9a-zA-Z]{20,})\b/g, "msg-no-match"],
            extractUUIDs:     [/\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b/g, "msg-no-match"],
            extractBase64:    [/\b[A-Za-z0-9+\/]{24,}={0,2}\b/g, "msg-no-match"],
            extractPaths:     [/(?<=^|[\s"'=(])(?:[A-Za-z]:\\[\w.\-]+(?:\\[\w.\-]+)*|\/[A-Za-z][\w.\-]*(?:\/[\w.\-]+)*|~\/[\w.\-]+(?:\/[\w.\-]+)*)/g, "msg-no-match"],
            extractPhones:    [/\b(?:\+\d{1,3}[ .-]?)?(?:\d{2}[ .-]?){3}\d{2}\b|\+\d{1,3}[ .-]?(?:\d[ .-]?){7,12}\d\b/g, "msg-no-match", isNotDateLike],
            extractDates:     [/\b\d{4}-\d{2}-\d{2}\b|\b\d{2}\/\d{2}\/\d{4}\b|\b\d{2}\.\d{2}\.\d{4}\b|\b\d{4}\/\d{2}\/\d{2}\b/g, "msg-no-match"],
            extractIBANs:     [/\b[A-Z]{2}\d{2}[A-Z0-9]{10,30}\b/g, "msg-no-match"],
            extractBitcoin:   [/\b(?:bc1[a-z0-9]{20,39}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})\b/g, "msg-no-match"],
            extractOnion:     [/\b[a-z2-7]{16,56}\.onion\b/gi, "msg-no-match"],
            extractETH:       [/\b0x[a-fA-F0-9]{40}\b/g, "msg-no-match"],
            extractCoords:    [/-?\d{1,3}\.\d{1,8},\s*-?\d{1,3}\.\d{1,8}/g, "msg-no-match"],
            extractCVE:       [/\bCVE-\d{4}-\d{4,7}\b/gi, "msg-no-match"]
        };

        /* ===== AI-billedanalyse: lokal C2PA/EXIF/metadata-scanning ===== */
        const AI_IMG_KEYWORDS = ['made with google ai', 'c2pa', 'jumbf', 'dall-e', 'dall·e', 'midjourney',
            'stable diffusion', 'adobe firefly', 'firefly', 'openai', 'gemini', 'imagen', 'craiyon', 'runwayml',
            'flux.1', 'synthid', 'contentcredentials', 'adobe stock id'];

        function analyzeImageBytes(bytes) {
            // ASCII-scan af bytes som latin1-streng
            let str = '';
            const CH = 8192;
            for (let i = 0; i < bytes.length; i += CH) {
                str += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
            }
            const lower = str.toLowerCase();
            const found = AI_IMG_KEYWORDS.filter(k => lower.includes(k));
            const hasExif = str.includes('Exif\u0000') || str.startsWith('Exif\u0000\u004d\u004d');
            const hasJumbf = lower.includes('jumbf');
            const hasC2pa = lower.includes('c2pa');
            const hasXmp = lower.includes('http://ns.adobe.com/xap') || lower.includes('<x:xmpmeta') || lower.includes('ns.adobe.com');
            const isJpeg = bytes[0] === 0xFF && bytes[1] === 0xD8;
            const isPng = bytes[0] === 0x89 && bytes[1] === 0x50;
            const isWebp = str.startsWith('RIFF') && lower.includes('webp');
            return {
                size: bytes.length, type: isJpeg ? 'JPEG' : isPng ? 'PNG' : isWebp ? 'WebP' : 'andet',
                hasExif, hasJumbf, hasC2pa, hasXmp,
                aiKeywords: found.filter(k => ['c2pa','jumbf','synthid','contentcredentials'].indexOf(k) < 0),
                credKeywords: found.filter(k => ['c2pa','jumbf','synthid','contentcredentials'].indexOf(k) >= 0),
                verdict: (hasC2pa || hasJumbf || found.length) ? 'ai' : (!hasExif && !hasXmp) ? 'noexif' : (hasExif || hasXmp) ? 'clean' : 'noexif'
            };
        }

        function checkAIImage(input) {
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations.en;
            const box = document.getElementById('ai-img-result');
            const file = input.files && input.files[0];
            if (!file) { box.innerHTML = ''; return; }
            const reader = new FileReader();
            reader.onload = () => {
                const r = analyzeImageBytes(new Uint8Array(reader.result));
                aiImgRender(dict, r, box);
                aiELARun(dict, box, reader.result);
                aiExtraRun(dict, box, reader.result, null);
            };
            reader.readAsArrayBuffer(file);
        }
        window.checkAIImage = checkAIImage;

        /* v9.82: faelles render af billedresultat (fil + URL) */
        function aiImgRender(dict, r, box) {
            const kb = (r.size / 1024).toFixed(0);
            const verdictKey = r.verdict === 'ai' ? 'ai-img-verdict-ai' : r.verdict === 'noexif' ? 'ai-img-verdict-noexif' : 'ai-img-verdict-clean';
            const color = r.verdict === 'ai' ? '#f87171' : r.verdict === 'noexif' ? '#fbbf24' : '#4ade80';
            const row = (k, v) => '<div>' + (dict[k] || k) + ' <b>' + v + '</b></div>';
            box.innerHTML =
                    '<div style="background:var(--card,#10182b);border:1px solid var(--border,#ffffff1f);border-radius:10px;padding:12px 14px;color:var(--text);text-align:left;line-height:1.55;">' +
                    '<div style="font-weight:700;color:' + color + ';">' + (dict[verdictKey] || verdictKey) + '</div>' +
                    '<div style="margin-top:6px;color:var(--text);">' +
                    row('ai-img-type', r.type) +
                    row('ai-img-size', kb + ' KB') +
                    row('ai-img-exif', r.hasExif ? (dict['lbl-yes'] || 'Ja') : (dict['lbl-no'] || 'Nej')) +
                    row('ai-img-c2pa', (r.hasC2pa || r.hasJumbf) ? (dict['lbl-yes'] || 'Ja') : (dict['lbl-no'] || 'Nej')) +
                    (r.credKeywords.length ? row('ai-img-kw', r.credKeywords.join(', ')) : '') +
                    (r.aiKeywords.length ? row('ai-img-kw', r.aiKeywords.join(', ')) : '') +
                    '</div>' +
                    '<div style="font-size:12px;color:var(--text-muted,#8b96ad);margin-top:8px;font-style:italic;text-align:left;">' + (dict['ai-img-note'] || '') + '</div>' +
                    '</div>';
        }
        window.aiImgRender = aiImgRender;

        /* v9.82: billedanalyse direkte fra URL (via CORS-proxy fra API & Proxy-fanen) */
        async function checkAIImageUrl() {
            const url = (document.getElementById('ai-img-url').value || '').trim();
            const box = document.getElementById('ai-img-result');
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations.en;
            if (!url) { box.innerHTML = '<p style="font-size:13px;color:var(--danger,#f87171);">Inds\u00e6t en billed-URL.</p>'; return; }
            if (!/^https?:\/\//i.test(url)) { box.innerHTML = '<p style="font-size:13px;color:var(--danger,#f87171);">Ugyldig URL \u2013 brug http:// eller https://.</p>'; return; }
            box.innerHTML = '<p style="font-size:13px;">Henter billedet\u2026</p>';
            const proxyEl = document.getElementById('api-proxy-url');
            const proxy = (proxyEl && proxyEl.value) ? proxyEl.value.trim() : '';
            const target = proxy ? proxy + encodeURIComponent(url) : url;
            try {
                const resp = await odFetch(target);
                if (!resp.ok) throw new Error('HTTP ' + resp.status);
                const buf = await resp.arrayBuffer();
                const r = analyzeImageBytes(new Uint8Array(buf));
                aiImgRender(dict, r, box);
                aiELARun(dict, box, buf);
                aiExtraRun(dict, box, buf, url);
            } catch (e) {
                box.innerHTML = '<p style="font-size:13px;color:var(--danger,#f87171);">Kunne ikke hente billedet: ' + esc(e.message || e) + (proxy? '': ' \u2013 pr\u00f8v en CORS-proxy i API & Proxy-fanen.') + '</p>';
            }
        }
        window.checkAIImageUrl = checkAIImageUrl;

        /* v9.200: lokal ELA (Error Level Analysis) - JPEG-gemmeafvigelse viser redigeringszoner, 100% lokalt */
        function aiELARun(dict, box, arrayBuf) {
            try {
                var objURL = (typeof URL !== 'undefined' && URL.createObjectURL) ? URL.createObjectURL(new Blob([arrayBuf], { type: 'image/*' })) : null;
                if (!objURL) return;
                var img = new Image();
                img.onload = function () {
                    try { if (URL.revokeObjectURL) URL.revokeObjectURL(objURL); } catch (e2) {}
                    try {
                        var MAX = 700;
                        var scale = Math.min(1, MAX / Math.max(img.width || 1, img.height || 1));
                        var w = Math.max(1, Math.round((img.width || MAX) * scale));
                        var h = Math.max(1, Math.round((img.height || MAX) * scale));
                        var c1 = document.createElement('canvas'); c1.width = w; c1.height = h;
                        var ctx1 = c1.getContext('2d'); ctx1.drawImage(img, 0, 0, w, h);
                        var orig = ctx1.getImageData(0, 0, w, h).data;
                        var jpegUrl = c1.toDataURL('image/jpeg', 0.90);
                        var img2 = new Image();
                        img2.onload = function () {
                            try {
                                var c2 = document.createElement('canvas'); c2.width = w; c2.height = h;
                                var ctx2 = c2.getContext('2d'); ctx2.drawImage(img2, 0, 0, w, h);
                                var comp = ctx2.getImageData(0, 0, w, h).data;
                                var out = ctx1.createImageData(w, h), o = out.data;
                                var sum = 0, hot = 0, n = w * h;
                                for (var i = 0; i < n; i++) {
                                    var p = i * 4;
                                    var d1 = orig[p] - comp[p], d2 = orig[p+1] - comp[p+1], d3 = orig[p+2] - comp[p+2];
                                    var d = (Math.abs(d1) + Math.abs(d2) + Math.abs(d3)) / 3;
                                    sum += d;
                                    if (d > 12) hot++;
                                    var a = d > 11 ? Math.min(255, Math.round((d - 11) * 16)) : Math.round(d * 3);
                                    o[p] = a; o[p+1] = a; o[p+2] = a; o[p+3] = 255;
                                }
                                ctx1.putImageData(out, 0, 0);
                                var mean = (sum / n).toFixed(2);
                                var hotPct = (100 * hot / n).toFixed(1);
                                window.__odElas = { mean: parseFloat(mean), hot: parseFloat(hotPct) };
                                aiScoreUpdate(dict);
                                var elaUrl = c1.toDataURL('image/png');
                                var wrap = document.createElement('div');
                                wrap.style.cssText = 'margin-top:12px;border-top:1px dashed rgba(255,255,255,.15);padding-top:10px;';
                                wrap.innerHTML =
                                    '<div style="font-weight:700;margin-bottom:4px;">' + (dict['ai-ela-title'] || 'ELA') + '</div>' +
                                    '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-start;">' +
                                    '<img src="' + elaUrl + '" alt="ELA" style="max-width:100%;width:280px;border:1px solid rgba(255,255,255,.15);border-radius:8px;">' +
                                    '<div style="flex:1 1 180px;min-width:170px;font-size:12.5px;">' +
                                    '<div>' + (dict['ai-ela-mean'] || 'Gennemsnitligt fejlniveau') + ': <b>' + mean + '</b></div>' +
                                    '<div>' + (dict['ai-ela-pct'] || 'Pixler over tvaerskel') + ': <b>' + hotPct + ' %</b></div>' +
                                    '<div style="color:var(--text-muted,#8b96ad);margin-top:6px;font-style:italic;">' + (dict['ai-ela-note'] || '') + '</div>' +
                                    '</div></div>';
                                box.appendChild(wrap);
                            } catch (e3) { /* canvas utilglaengelig */ }
                        };
                        img2.onerror = function () {};
                        img2.src = jpegUrl;
                    } catch (e4) { /* canvas utilglaengelig */ }
                };
                img.onerror = function () { try { if (URL.revokeObjectURL) URL.revokeObjectURL(objURL); } catch (e5) {} };
                img.src = objURL;
            } catch (e) { /* Blob/Image utilglaengelig */ }
        }
        window.aiELARun = aiELARun;

        /* ===== v9.201: komplet lokal teknisk billedanalyse (EXIF, C2PA, spektrum, pHash, score, batch) ===== */
        function aiScoreUpdate(dictIn) {
            try {
                var L = (document.getElementById('languageSelect') || {}).value || 'en';
                var dict = dictIn || translations[L] || translations['en'];
                var sc = window.__odScore = window.__odScore || {};
                if (window.__odElas) { sc.elaMean = window.__odElas.mean; sc.elaHot = window.__odElas.hot; }
                var cl = document.querySelectorAll('#ai-cl-list input[type=checkbox]');
                var checked = 0; for (var i = 0; i < cl.length; i++) if (cl[i].checked) checked++;
                sc.checklist = checked;
                var pts = 0;
                if (sc.verdict === 'ai') pts += 35; else if (sc.verdict === 'noexif') pts += 10;
                if (sc.aiKw) pts += Math.min(20, sc.aiKw * 5);
                if (sc.c2pa === false) pts += 10;
                if (sc.exif === false) pts += 10;
                if (typeof sc.elaHot === 'number' && sc.elaHot > 15) pts += 10;
                pts += Math.min(12, checked * 3);
                sc.score = Math.max(0, Math.min(100, pts));
                var box = document.getElementById('ai-score-card');
                if (box) {
                    var col = sc.score < 30 ? '#4ade80' : sc.score < 65 ? '#fbbf24' : '#f87171';
                    var lbl = sc.score < 30 ? (dict['ai-score-low'] || '') : sc.score < 65 ? (dict['ai-score-med'] || '') : (dict['ai-score-high'] || '');
                    box.innerHTML =
                        '<div style="border-top:1px dashed rgba(255,255,255,.15);padding-top:10px;color:var(--text);text-align:left;line-height:1.55;">' +
                        '<div style="font-weight:700;color:var(--text);">' + (dict['ai-score-heading'] || 'AI-score') + ': <span style="color:' + col + ';">' + sc.score + '/100</span></div>' +
                        '<div style="background:rgba(255,255,255,.08);border-radius:999px;height:8px;margin:8px 0;overflow:hidden;">' +
                        '<div style="background:' + col + ';width:' + sc.score + '%;height:8px;border-radius:999px;"></div></div>' +
                        '<div style="font-size:12px;color:' + col + ';text-align:left;">' + lbl + '</div>' +
                        '<div style="font-size:11.5px;color:var(--text-muted,#8b96ad);margin-top:4px;font-style:italic;text-align:left;">' + (dict['ai-score-desc'] || '') + '</div>' +
                        '</div>';
                }
            } catch (e) { /* scoreutil */ }
        }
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
