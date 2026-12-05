        /* v9.526: IOC Pivot – klassificér en selector og pivotér til de relevante værktøjer.
           Ren offline-klassificering; åbner kun eksterne værktøjer i nye faner på brugerens klik. */
        var OD_IOC_ENGINES = {
            ip:       ['shodan', 'censys', 'abuseipdb', 'otx', 'maltiverse', 'virustotal', 'greynoise', 'ipinfo', 'netlas', 'criminalip', 'onyphe', 'binaryedge'],
            domain:   ['crtsh', 'securitytrails', 'virustotal', 'otx', 'urlscan', 'builtwith', 'wappalyzer', 'netcraft', 'dnsviz', 'intelx', 'hunter', 'netlas', 'dnsdumpster', 'viewdns'],
            url:      ['urlscan', 'virustotal', 'otx', 'urlhaus', 'intelx', 'wayback'],
            email:    ['emailrep', 'gravatar', 'epieos', 'socialsearcher', 'hibp', 'usersearch'],
            username: ['whatsmyname', 'idcrawl', 'socialsearcher', 'namechk', 'usersearch'],
            hash:     ['virustotal', 'malwarebazaar', 'threatfox', 'otx', 'pulsedive'],
            cve:      ['exploitdb', 'intelx'],
            asn:      ['ripestat'],
            coords:   ['nominatim', 'overpass'],
            phone:    ['truecaller', 'socialsearcher'],
            btc:      [],
            eth:      [],
            text:     ['google', 'duckduckgo', 'intelx']
        };
        var OD_IOC_EXTRA = {
            email: [{ n: 'Social Scan', u: function () { return 'https://github.com/pyupio/socialscan'; } }],
            phone: [{ n: 'Dead Trap', u: function () { return 'https://github.com/kaan-44/DeadTrap'; } }],
            btc:   [{ n: 'mempool.space', u: function (c) { return 'https://mempool.space/address/' + encodeURIComponent(c.v); } }],
            eth:   [{ n: 'Etherscan', u: function (c) { return 'https://etherscan.io/address/' + encodeURIComponent(c.v); } }],
            coords: [{ n: 'OpenStreetMap', u: function (c) { return 'https://www.openstreetmap.org/?mlat=' + encodeURIComponent(c.lat) + '&mlon=' + encodeURIComponent(c.lon) + '#map=12/' + encodeURIComponent(c.lat) + '/' + encodeURIComponent(c.lon); } }]
        };

        function odIocEsc(s) {
            return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
                return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
            });
        }

        function odIocClassify(raw) {
            var v = String(raw || '').trim();
            if (!v) return null;
            if (/^https?:\/\//i.test(v)) return { type: 'url', v: v };
            if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return { type: 'email', v: v };
            if (/^CVE-\d{4}-\d{4,}$/i.test(v)) return { type: 'cve', v: v.toUpperCase() };
            if (/^AS\d+$/i.test(v)) return { type: 'asn', v: v.toUpperCase() };
            if (/^0x[a-f0-9]{40}$/i.test(v)) return { type: 'eth', v: v };
            if (/^[a-f0-9]{32}$/i.test(v) || /^[a-f0-9]{40}$/i.test(v) || /^[a-f0-9]{64}$/i.test(v)) return { type: 'hash', v: v.toLowerCase() };
            if (/^(bc1[a-z0-9]{11,71}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/i.test(v)) return { type: 'btc', v: v };
            var ip4 = v.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
            if (ip4 && [+ip4[1], +ip4[2], +ip4[3], +ip4[4]].every(function (o) { return o <= 255; })) return { type: 'ip', v: v };
            if (/^[0-9a-f:]+$/i.test(v) && v.indexOf(':') >= 0 && v.length <= 45) return { type: 'ip', v: v };
            var co = v.match(/^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/);
            if (co && Math.abs(+co[1]) <= 90 && Math.abs(+co[2]) <= 180) return { type: 'coords', v: v, lat: co[1], lon: co[2] };
            if (/^\+?[\d\s().\/-]{7,20}$/.test(v) && v.replace(/\D/g, '').length >= 7) return { type: 'phone', v: v };
            if (/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,64}$/i.test(v)) return { type: 'domain', v: v };
            if (/^[a-z0-9._-]{1,64}$/i.test(v)) return { type: 'username', v: v };
            return { type: 'text', v: v };
        }

        function odIocEngineLabel(key) {
            var b = document.querySelector('#search-engine-list .engine-btn[data-engine="' + key + '"]');
            return b ? (b.textContent || key).trim() : key;
        }

        function odIocPivotRun() {
            var inp = document.getElementById('od-ioc-input');
            var out = document.getElementById('od-ioc-out');
            if (!inp || !out) return;
            var c = odIocClassify(inp.value);
            if (!c) {
                out.innerHTML = '<p style="color:var(--text-muted);font-size:12px;margin:0;">' + odIocEsc(socT('ioc-empty')) + '</p>';
                return;
            }
            var parts = [];
            (OD_IOC_ENGINES[c.type] || []).forEach(function (k) {
                var url = '';
                try { url = buildEngineUrl(k, c.v); } catch (e) { }
                if (!url) return;
                parts.push('<a class="btn btn-sm" href="' + odIocEsc(url) + '" target="_blank" rel="noopener noreferrer">' + odIocEsc(odIocEngineLabel(k)) + '</a>');
            });
            (OD_IOC_EXTRA[c.type] || []).forEach(function (x) {
                var url = '';
                try { url = x.u(c); } catch (e) { }
                if (!url) return;
                parts.push('<a class="btn btn-sm" href="' + odIocEsc(url) + '" target="_blank" rel="noopener noreferrer">' + odIocEsc(x.n) + '</a>');
            });
            var typeLabel = socT('ioc-t-' + c.type) || c.type;
            out.innerHTML = '<p style="margin:0 0 8px;font-size:13px;"><b>' + odIocEsc(typeLabel) + '</b> · <code>' + odIocEsc(c.v) + '</code></p>'
                + (parts.length
                    ? '<div style="display:flex;flex-wrap:wrap;gap:6px;">' + parts.join('') + '</div>'
                    : '<p style="color:var(--text-muted);font-size:12px;margin:0;">' + odIocEsc(socT('ioc-none')) + '</p>');
        }
        window.odIocPivotRun = odIocPivotRun;
        window.odIocClassify = odIocClassify;
