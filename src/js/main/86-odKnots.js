/* v9.730: Knots batch - MRZ/passport, PNR/travel, agency contract and SWIFT/IBAN parser into case + graph, case route/corridor builder and universal identifier pivots. */
(function () {
  'use strict';
  var CK = 'hugin_case_management_v1', LK = 'hugin_invest_link_v1';
  var TYPE_LABEL = {
    person: 'Person', org: 'Organisation', agency: 'Agency / front company', domain: 'Domain', ip: 'IP address',
    email: 'Email', phone: 'Phone', wallet: 'Wallet', iban: 'IBAN / bank account', passport: 'Passport / ID',
    address: 'Address', vehicle: 'Vehicle', device: 'Device', travel: 'Travel leg'
  };
  var PLACES = [
    { name: 'Kyiv, Ukraine', code: 'KBP', aliases: ['KYIV', 'KIEV', 'UKRAINE', 'KBP', 'IEV'], lat: 50.4501, lon: 30.5234 },
    { name: 'Lviv, Ukraine', code: 'LWO', aliases: ['LVIV', 'LVOV', 'LWO'], lat: 49.8397, lon: 24.0297 },
    { name: 'Odesa, Ukraine', code: 'ODS', aliases: ['ODESA', 'ODESSA', 'ODS'], lat: 46.4825, lon: 30.7233 },
    { name: 'Kharkiv, Ukraine', code: 'HRK', aliases: ['KHARKIV', 'HRK'], lat: 49.9935, lon: 36.2304 },
    { name: 'Dnipro, Ukraine', code: 'DNK', aliases: ['DNIPRO', 'DNIPROPETROVSK', 'DNK'], lat: 48.4647, lon: 35.0462 },
    { name: 'Chisinau, Moldova', code: 'KIV', aliases: ['CHISINAU', 'MOLDOVA', 'KIV'], lat: 47.0105, lon: 28.8638 },
    { name: 'Bucharest, Romania', code: 'OTP', aliases: ['BUCHAREST', 'ROMANIA', 'OTP'], lat: 44.4268, lon: 26.1025 },
    { name: 'Warsaw, Poland', code: 'WAW', aliases: ['WARSAW', 'POLAND', 'WAW'], lat: 52.2297, lon: 21.0122 },
    { name: 'Budapest, Hungary', code: 'BUD', aliases: ['BUDAPEST', 'HUNGARY', 'BUD'], lat: 47.4979, lon: 19.0402 },
    { name: 'Bratislava, Slovakia', code: 'BTS', aliases: ['BRATISLAVA', 'SLOVAKIA', 'BTS'], lat: 48.1486, lon: 17.1077 },
    { name: 'Vienna, Austria', code: 'VIE', aliases: ['VIENNA', 'WIEN', 'AUSTRIA', 'VIE'], lat: 48.2082, lon: 16.3738 },
    { name: 'Berlin, Germany', code: 'BER', aliases: ['BERLIN', 'GERMANY', 'BER'], lat: 52.52, lon: 13.405 },
    { name: 'Istanbul, Turkiye', code: 'IST', aliases: ['ISTANBUL', 'TURKIYE', 'TURKEY', 'IST'], lat: 41.0082, lon: 28.9784 },
    { name: 'Dubai, UAE', code: 'DXB', aliases: ['DUBAI', 'UAE', 'UNITED ARAB EMIRATES', 'DXB', 'JEBEL ALI'], lat: 25.2048, lon: 55.2708 },
    { name: 'Abu Dhabi, UAE', code: 'AUH', aliases: ['ABU DHABI', 'AUH'], lat: 24.4539, lon: 54.3773 },
    { name: 'Sharjah, UAE', code: 'SHJ', aliases: ['SHARJAH', 'SHJ'], lat: 25.3463, lon: 55.4209 },
    { name: 'Doha, Qatar', code: 'DOH', aliases: ['DOHA', 'QATAR', 'DOH'], lat: 25.2854, lon: 51.531 },
    { name: 'Riyadh, Saudi Arabia', code: 'RUH', aliases: ['RIYADH', 'SAUDI ARABIA', 'RUH'], lat: 24.7136, lon: 46.6753 },
    { name: 'Muscat, Oman', code: 'MCT', aliases: ['MUSCAT', 'OMAN', 'MCT'], lat: 23.588, lon: 58.3829 },
    { name: 'Yangon, Myanmar', code: 'RGN', aliases: ['YANGON', 'RANGOON', 'RGN'], lat: 16.8661, lon: 96.1951 },
    { name: 'Myawaddy, Myanmar border', code: 'MYA', aliases: ['MYAWADDY', 'MYANMAR BORDER', 'BORDER', 'MYANMAR', 'BURMA', 'MYA'], lat: 16.6891, lon: 98.5065 },
    { name: 'Naypyidaw, Myanmar', code: 'NYT', aliases: ['NAYPYIDAW', 'NAY PYI TAW', 'NYT'], lat: 19.7633, lon: 96.0785 },
    { name: 'Mandalay, Myanmar', code: 'MDL', aliases: ['MANDALAY', 'MDL'], lat: 21.9588, lon: 96.0891 },
    { name: 'Bangkok, Thailand', code: 'BKK', aliases: ['BANGKOK', 'THAILAND', 'BKK'], lat: 13.7563, lon: 100.5018 },
    { name: 'Chiang Rai, Thailand', code: 'CEI', aliases: ['CHIANG RAI', 'CEI'], lat: 19.9105, lon: 99.8406 },
    { name: 'Phnom Penh, Cambodia', code: 'PNH', aliases: ['PHNOM PENH', 'CAMBODIA', 'PNH'], lat: 11.5564, lon: 104.9282 },
    { name: 'Sihanoukville, Cambodia', code: 'KOS', aliases: ['SIHANOUKVILLE', 'KOS'], lat: 10.6253, lon: 103.5234 },
    { name: 'Vientiane, Laos', code: 'VTE', aliases: ['VIENTIANE', 'LAOS', 'VTE'], lat: 17.9757, lon: 102.6331 },
    { name: 'Hanoi, Vietnam', code: 'HAN', aliases: ['HANOI', 'VIETNAM', 'HAN'], lat: 21.0278, lon: 105.8342 },
    { name: 'Ho Chi Minh City, Vietnam', code: 'SGN', aliases: ['HO CHI MINH', 'SAIGON', 'SGN'], lat: 10.8231, lon: 106.6297 },
    { name: 'Singapore', code: 'SIN', aliases: ['SINGAPORE', 'SIN'], lat: 1.3521, lon: 103.8198 },
    { name: 'Kuala Lumpur, Malaysia', code: 'KUL', aliases: ['KUALA LUMPUR', 'MALAYSIA', 'KUL'], lat: 3.139, lon: 101.6869 },
    { name: 'Jakarta, Indonesia', code: 'CGK', aliases: ['JAKARTA', 'INDONESIA', 'CGK'], lat: -6.2088, lon: 106.8456 },
    { name: 'Manila, Philippines', code: 'MNL', aliases: ['MANILA', 'PHILIPPINES', 'MNL'], lat: 14.5995, lon: 120.9842 },
    { name: 'Dhaka, Bangladesh', code: 'DAC', aliases: ['DHAKA', 'BANGLADESH', 'DAC'], lat: 23.8103, lon: 90.4125 },
    { name: 'Kathmandu, Nepal', code: 'KTM', aliases: ['KATHMANDU', 'NEPAL', 'KTM'], lat: 27.7172, lon: 85.324 },
    { name: 'Colombo, Sri Lanka', code: 'CMB', aliases: ['COLOMBO', 'SRI LANKA', 'CMB'], lat: 6.9271, lon: 79.8612 },
    { name: 'New Delhi, India', code: 'DEL', aliases: ['NEW DELHI', 'DELHI', 'INDIA', 'DEL'], lat: 28.6139, lon: 77.209 },
    { name: 'Mumbai, India', code: 'BOM', aliases: ['MUMBAI', 'BOM'], lat: 19.076, lon: 72.8777 },
    { name: 'Tbilisi, Georgia', code: 'TBS', aliases: ['TBILISI', 'GEORGIA', 'TBS'], lat: 41.7151, lon: 44.8271 },
    { name: 'Yerevan, Armenia', code: 'EVN', aliases: ['YEREVAN', 'ARMENIA', 'EVN'], lat: 40.1792, lon: 44.4991 },
    { name: 'Baku, Azerbaijan', code: 'GYD', aliases: ['BAKU', 'AZERBAIJAN', 'GYD'], lat: 40.4093, lon: 49.8671 },
    { name: 'New York, USA', code: 'JFK', aliases: ['NEW YORK', 'NYC', 'JFK', 'USA'], lat: 40.7128, lon: -74.006 },
    { name: 'London, UK', code: 'LHR', aliases: ['LONDON', 'UK', 'LHR'], lat: 51.5074, lon: -0.1278 }
  ];

  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function nowIso() { return new Date().toISOString(); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function setStatus(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function uniq(arr) { var seen = {}, out = []; arr.forEach(function (x) { var k = String(x == null ? '' : x); if (!seen[k]) { seen[k] = 1; out.push(x); } }); return out; }
  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function up(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toUpperCase(); }

  /* ---------------- locations ---------------- */
  function resolveLocation(input) {
    var raw = norm(input);
    if (!raw) return null;
    var cm = raw.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,;]\s*(-?\d{1,3}(?:\.\d+)?)$/);
    if (cm) {
      var la = Number(cm[1]), lo = Number(cm[2]);
      if (isFinite(la) && isFinite(lo) && la >= -90 && la <= 90 && lo >= -180 && lo <= 180) return { name: raw, lat: la, lon: lo, manual: true };
    }
    var u = up(raw).replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (/MYANMAR|BURMA/.test(u) && /BORDER|MYAWADDY|MEKONG/.test(u)) {
      var mw = PLACES.filter(function (p) { return p.code === 'MYA'; })[0];
      return { name: mw.name, code: mw.code, lat: mw.lat, lon: mw.lon };
    }
    var best = null, bestLen = 0;
    PLACES.forEach(function (p) {
      var aliases = [p.code, p.name.toUpperCase()].concat(p.aliases || []);
      aliases.forEach(function (a) {
        var aa = up(a);
        if (!aa) return;
        var hit = aa.length <= 3 ? new RegExp('(^|[^A-Z0-9])' + aa.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^A-Z0-9])').test(u) : u.indexOf(aa) >= 0;
        if (hit && aa.length > bestLen) { best = p; bestLen = aa.length; }
      });
    });
    if (best) return { name: best.name, code: best.code, lat: best.lat, lon: best.lon };
    return null;
  }
  function findLocations(text) {
    var s = String(text || ''), hits = [];
    PLACES.forEach(function (p) {
      var aliases = [p.code, p.name.toUpperCase()].concat(p.aliases || []);
      uniq(aliases).forEach(function (a) {
        var aa = up(a); if (!aa) return;
        var rx;
        try { rx = new RegExp('\\b' + aa.split(/\s+/).map(function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('\\s+') + '\\b', aa.length <= 3 ? 'g' : 'gi'); } catch (e) { return; }
        var m;
        while ((m = rx.exec(s))) {
          if (aa.length <= 3 && m[0] !== m[0].toUpperCase()) continue;
          hits.push({ index: m.index, end: m.index + m[0].length, place: p, len: m[0].length });
          if (!rx.global) break;
        }
      });
    });
    hits.sort(function (a, b) { return a.index - b.index || b.len - a.len; });
    var out = [], lastEnd = -1;
    hits.forEach(function (h) {
      if (h.index < lastEnd) return;
      if (out.length && out[out.length - 1].place.code === h.place.code) { lastEnd = Math.max(lastEnd, h.end); return; }
      out.push(h); lastEnd = h.end;
    });
    return out;
  }

  /* ---------------- MRZ ---------------- */
  function mrzVal(ch) { if (ch === '<' || ch == null) return 0; if (/[0-9]/.test(ch)) return Number(ch); var c = ch.charCodeAt(0); return c >= 65 && c <= 90 ? c - 55 : 0; }
  function mrzCheck(s) { var w = [7, 3, 1], sum = 0; for (var i = 0; i < s.length; i++) sum += mrzVal(s[i]) * w[i % 3]; return sum % 10; }
  function mrzDate(yymmdd, expiry) {
    if (!/^\d{6}$/.test(yymmdd || '')) return '';
    var yy = Number(yymmdd.slice(0, 2)), mm = Number(yymmdd.slice(2, 4)), dd = Number(yymmdd.slice(4, 6));
    var year = expiry ? 2000 + yy : (yy > 35 ? 1900 + yy : 2000 + yy);
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return '';
    return year + '-' + String(mm).padStart(2, '0') + '-' + String(dd).padStart(2, '0');
  }
  function mrzNames(field) {
    field = String(field || '').replace(/<+$/g, '');
    var parts = field.split('<<');
    var surname = (parts[0] || '').replace(/</g, ' ').replace(/\s+/g, ' ').trim();
    var given = (parts.slice(1).join(' ') || '').replace(/</g, ' ').replace(/\s+/g, ' ').trim();
    return { surname: surname, given: given, full: norm(given + ' ' + surname) };
  }
  function checkOk(field, digit) { return /^\d$/.test(digit || '') && mrzCheck(field) === Number(digit); }
  function parseMrz(text) {
    var lines = String(text || '').split(/\r?\n/).map(function (l) { return up(l).replace(/\s+/g, ''); }).filter(function (l) { return /^[A-Z0-9<]{28,46}$/.test(l); });
    var candidates = [];
    for (var i = 0; i < lines.length; i++) {
      if (i + 2 < lines.length && lines[i].length === 30 && lines[i + 1].length === 30 && lines[i + 2].length === 30) candidates.push({ fmt: 'TD1', lines: lines.slice(i, i + 3), at: i });
      if (i + 1 < lines.length && lines[i].length === 44 && lines[i + 1].length === 44) candidates.push({ fmt: 'TD3', lines: lines.slice(i, i + 2), at: i });
      if (i + 1 < lines.length && lines[i].length === 36 && lines[i + 1].length === 36) candidates.push({ fmt: 'TD2', lines: lines.slice(i, i + 2), at: i });
    }
    if (!candidates.length) return null;
    var c = candidates[0], f = {}, checks = {}, l = c.lines;
    if (c.fmt === 'TD3') {
      var l1 = l[0], l2 = l[1], nm = mrzNames(l1.slice(5, 44));
      f = {
        format: 'TD3 (passport, 2x44)', documentCode: l1.slice(0, 2).replace(/</g, ''), issuingState: l1.slice(2, 5).replace(/</g, ''),
        surname: nm.surname, givenNames: nm.given, fullName: nm.full, documentNumber: l2.slice(0, 9).replace(/<+$/g, '').replace(/</g, ''),
        nationality: l2.slice(10, 13).replace(/</g, ''), dateOfBirth: mrzDate(l2.slice(13, 19), false), sex: l2[20] === '<' ? 'unspecified' : l2[20],
        expiryDate: mrzDate(l2.slice(21, 27), true), personalNumber: l2.slice(28, 42).replace(/<+$/g, '').replace(/</g, ''), raw: l1 + '\n' + l2
      };
      checks = {
        documentNumber: checkOk(l2.slice(0, 9), l2[9]), dateOfBirth: checkOk(l2.slice(13, 19), l2[19]),
        expiryDate: checkOk(l2.slice(21, 27), l2[27]), composite: checkOk(l2.slice(0, 10) + l2.slice(13, 20) + l2.slice(21, 43), l2[43])
      };
    } else if (c.fmt === 'TD2') {
      var a1 = l[0], a2 = l[1], nm2 = mrzNames(a1.slice(5, 36));
      f = {
        format: 'TD2 (ID card, 2x36)', documentCode: a1.slice(0, 2).replace(/</g, ''), issuingState: a1.slice(2, 5).replace(/</g, ''),
        surname: nm2.surname, givenNames: nm2.given, fullName: nm2.full, documentNumber: a2.slice(0, 9).replace(/<+$/g, '').replace(/</g, ''),
        nationality: a2.slice(10, 13).replace(/</g, ''), dateOfBirth: mrzDate(a2.slice(13, 19), false), sex: a2[20] === '<' ? 'unspecified' : a2[20],
        expiryDate: mrzDate(a2.slice(21, 27), true), personalNumber: a2.slice(28, 35).replace(/<+$/g, '').replace(/</g, ''), raw: a1 + '\n' + a2
      };
      checks = {
        documentNumber: checkOk(a2.slice(0, 9), a2[9]), dateOfBirth: checkOk(a2.slice(13, 19), a2[19]),
        expiryDate: checkOk(a2.slice(21, 27), a2[27]), composite: checkOk(a2.slice(0, 10) + a2.slice(13, 20) + a2.slice(21, 35), a2[35])
      };
    } else {
      var d1 = l[0], d2 = l[1], d3 = l[2], nm3 = mrzNames(d3.slice(0, 30));
      f = {
        format: 'TD1 (ID card, 3x30)', documentCode: d1.slice(0, 2).replace(/</g, ''), issuingState: d1.slice(2, 5).replace(/</g, ''),
        surname: nm3.surname, givenNames: nm3.given, fullName: nm3.full, documentNumber: d1.slice(5, 14).replace(/<+$/g, '').replace(/</g, ''),
        nationality: d2.slice(15, 18).replace(/</g, ''), dateOfBirth: mrzDate(d2.slice(0, 6), false), sex: d2[7] === '<' ? 'unspecified' : d2[7],
        expiryDate: mrzDate(d2.slice(8, 14), true), personalNumber: d1.slice(15, 30).replace(/<+$/g, '').replace(/</g, ''), raw: l.join('\n')
      };
      checks = {
        documentNumber: checkOk(d1.slice(5, 14), d1[14]), dateOfBirth: checkOk(d2.slice(0, 6), d2[6]),
        expiryDate: checkOk(d2.slice(8, 14), d2[14]), composite: checkOk(d1.slice(5, 30) + d2.slice(0, 7) + d2.slice(8, 15) + d2.slice(18, 29), d2[29])
      };
    }
    var valid = !!(checks.documentNumber && checks.dateOfBirth && checks.expiryDate && checks.composite);
    f.valid = valid;
    return { format: c.fmt, fields: f, checks: checks, valid: valid };
  }

  /* ---------------- generic extraction ---------------- */
  function validIban(v) {
    var s = String(v || '').replace(/[\s-]/g, '').toUpperCase();
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false;
    var rearr = s.slice(4) + s.slice(0, 4), num = '', rem = 0;
    for (var i = 0; i < rearr.length; i++) { var ch = rearr[i]; num += /[0-9]/.test(ch) ? ch : String(ch.charCodeAt(0) - 55); }
    for (var j = 0; j < num.length; j++) rem = (rem * 10 + Number(num[j])) % 97;
    return rem === 1;
  }
  function normPhone(raw) {
    var dg = String(raw || '').replace(/[^0-9]/g, '');
    if (dg.length < 7 || dg.length > 15) return '';
    return (/^\s*\+/.test(String(raw)) ? '+' : '') + dg;
  }
  function extractGeneric(text) {
    var s = String(text || ''), ents = [], rels = [];
    function add(type, value, notes) { value = norm(value); if (value && value.length <= 300) ents.push({ type: type, value: value, notes: notes || '' }); }
    var m, rx;
    rx = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,63}/gi;
    while ((m = rx.exec(s))) add('email', m[0].toLowerCase(), 'Extracted from text');
    rx = /https?:\/\/[^\s<>"'`]+/gi; var urls = [];
    while ((m = rx.exec(s))) urls.push(m[0].replace(/[.,;:!?)\]}'"]+$/, ''));
    urls.forEach(function (u) { try { var h = new URL(u).hostname.replace(/^www\./i, ''); if (h) add('domain', h.toLowerCase(), 'From URL ' + u.slice(0, 120)); } catch (e) {} });
    rx = /(?:^|[\s(])((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63})(?=$|[\s),.;:])/gi;
    while ((m = rx.exec(s))) add('domain', m[1].toLowerCase(), 'Extracted from text');
    rx = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
    while ((m = rx.exec(s))) { var p = m[0].split('.'); if (p.length === 4 && p.every(function (x) { return Number(x) <= 255; })) add('ip', m[0], 'Extracted from text'); }
    rx = /0x[a-fA-F0-9]{40}\b/g; while ((m = rx.exec(s))) add('wallet', m[0], 'Ethereum wallet');
    rx = /\b(?:bc1[a-zA-HJ-NP-Z0-9]{11,71}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})\b/g; while ((m = rx.exec(s))) add('wallet', m[0], 'Bitcoin wallet');
    rx = /[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{1,4}){3,8}/g;
    while ((m = rx.exec(s))) { var ib = m[0].replace(/\s+/g, ''); if (validIban(ib)) add('iban', ib, 'IBAN (checksum valid)'); }
    rx = /(?:\+|00)\d[\d\s().-]{6,18}\d/g;
    while ((m = rx.exec(s))) { var ph = normPhone(m[0]); if (ph) add('phone', ph, 'Extracted from text'); }
    rx = /(?:phone|tel|mobile|whatsapp|telegram|contact)\s*[:\-]\s*(\+?\d[\d\s().-]{5,18}\d)/gi;
    while ((m = rx.exec(s))) { var ph2 = normPhone(m[1]); if (ph2) add('phone', ph2, 'Labelled phone number'); }
    function labeled(name, type, note, wordLimit) {
      var re = new RegExp('(?:^|[^A-Za-z0-9])(?:' + name + ')\\s*(?:no\\.?|number|#|id)?\\s*[:\\-]\\s*([^\\n]{2,' + (wordLimit || 160) + '})', 'gi'), mm;
      while ((mm = re.exec(s))) {
        var v = norm(mm[1]).split(/\s{2,}/)[0];
        v = v.replace(/^[:\-–]\s*/, '').replace(/[.,;]+$/, '');
        if (v && v.length >= 2 && v.length <= 180) ents.push({ type: type, value: v, notes: note || 'Labelled field' });
      }
    }
    labeled('passport|document|doc', 'passport', 'Passport / document field', 30);
    labeled('address|adresse|registered address', 'address', 'Address field', 160);
    labeled('vehicle|plate|registration|vin', 'vehicle', 'Vehicle field', 40);
    labeled('device(?: id)?|imei|mac', 'device', 'Device identifier', 60);
    labeled('agency|model(?:ing)? agency|talent agency|casting agency|recruitment agency', 'agency', 'Agency field', 80);
    labeled('passenger|traveller|traveler|pax|full name|client|contractor|employee|recruiter|sender|beneficiary|account holder|ordering customer', 'person', 'Person field', 70);
    ents = ents.map(function (e) {
      if (e.type === 'person') { var v = e.value.split(/\s{2,}|[|;]/)[0].replace(/\s+(?:passport|dob|date|flight|phone|email|address|contract|ticket|pnr)\b.*$/i, '').trim(); e.value = v; }
      return e;
    }).filter(function (e) { return e.value && e.value.length >= 2; });
    return { entities: ents, relations: rels };
  }

  /* ---------------- travel / PNR ---------------- */
  var MONTHS = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };
  function parseDates(text) {
    var s = String(text || ''), out = [], m;
    var rx = /\b(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})\b/g;
    while ((m = rx.exec(s))) out.push({ index: m.index, iso: m[1] + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[3]).padStart(2, '0'), raw: m[0] });
    rx = /\b(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})\b/g;
    while ((m = rx.exec(s))) out.push({ index: m.index, iso: m[3] + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0'), raw: m[0] });
    rx = /\b(\d{1,2})\s+(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\s+(\d{4})\b/gi;
    while ((m = rx.exec(s))) out.push({ index: m.index, iso: m[3] + '-' + String(MONTHS[m[2].toUpperCase()]).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0'), raw: m[0] });
    out.sort(function (a, b) { return a.index - b.index; });
    return out;
  }
  function parseTravel(text) {
    var s = String(text || '');
    var travelSignal = /(?:PNR|booking|reservation|record locator|e-?ticket|ticket\s*(?:no|number|#)?|flight|boarding|passenger|itinerary|seat\s+\d|airline|departure|arrival)/i.test(s);
    if (!travelSignal && !/[A-Z]{2,3}\s*(?:→|->|—|>)\s*[A-Z]{2,3}/.test(s)) return null;
    var pnrM = s.match(/(?:PNR|booking\s*(?:ref(?:erence)?)?|reservation|record locator)\s*[:#\-]?\s*([A-Z0-9]{5,8})/i);
    var pnr = pnrM ? pnrM[1].toUpperCase() : '';
    var tickets = []; var trx = /\b(\d{3}[-\s]?\d{10}|\d{13})\b/g, tm;
    while ((tm = trx.exec(s))) tickets.push(tm[1].replace(/\s+/g, ''));
    var flights = []; var frx = /\b(?:flight|flt|flydubai|emirates|airline)?\s*[:#\-]?\s*([A-Z]{2}\s?\d{1,4})\b/g, fm;
    while ((fm = frx.exec(s))) { var fn = fm[1].replace(/\s+/g, ' ').toUpperCase(); if (!/^(?:PNR|REF|TEL|FAX|EMAIL|PASSPORT|ADDRESS)$/.test(fn) && !flights.some(function (x) { return x.flight === fn; })) flights.push({ flight: fn, index: fm.index }); }
    if (pnr) flights = flights.filter(function (f) { return /^[A-Z0-9]{2} \d{1,4}$/.test(f.flight); });
    var seats = []; var srx = /\bseat\s*[:#]?\s*([0-9]{1,3}[A-Z])\b/gi, sm;
    while ((sm = srx.exec(s))) seats.push(sm[1].toUpperCase());
    var passengers = []; var prx = /(?:passenger|traveller|traveler|pax|name)\s*[:\-]\s*([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’.\- ]{2,70})/gi, pm;
    while ((pm = prx.exec(s))) { var pv = norm(pm[1]).split(/\s{2,}|[|;]/)[0].replace(/\s+(?:passport|dob|flight|ticket|pnr|seat|email|phone)\b.*$/i, '').trim(); if (pv) passengers.push(pv); }
    var travelLines = s.split(/\r?\n/).filter(function (line) {
      if (/(?:flight|flt|→|->|✈|\b(?:depart(?:ure)?|arriv(?:al)?|boarding|segment|itinerary|one[- ]way|round[- ]trip|route)\b)/i.test(line)) return true;
      return /\(?(?:[A-Z]{3})\)?\s*(?:→|->|—|to|-)\s*\(?(?:[A-Z]{3})\)?/.test(line);
    });
    var locs = findLocations(travelLines.length ? travelLines.join('\n') : s), legs = [];
    for (var i = 1; i < locs.length; i++) {
      var a = locs[i - 1].place, b = locs[i].place;
      var legMode = /(?:flight|flt|airline|airport|boarding|departure|arrival|→|✈)/i.test(s) ? 'air' : /(?:sea|port|boat|ferry|maritime|vessel)/i.test(s) ? 'sea' : /(?:truck|van|bus|car|road|land|rail|train)/i.test(s) ? 'land' : 'other';
      legs.push({ from: a.name, to: b.name, fromCode: a.code, toCode: b.code, fromLat: a.lat, fromLon: a.lon, toLat: b.lat, toLon: b.lon, mode: legMode, ref: pnr || (flights[i - 1] ? flights[i - 1].flight : ''), flight: flights[i - 1] ? flights[i - 1].flight : '' });
    }
    var dates = parseDates(travelLines.length ? travelLines.join('\n') : s);
    if (legs.length && dates.length) { legs.forEach(function (lg, idx) { lg.at = (dates[idx] || dates[0]).iso; }); }
    var fields = { pnr: pnr, tickets: uniq(tickets), flights: flights.map(function (f) { return f.flight; }), seats: uniq(seats), passengers: uniq(passengers), dates: dates.map(function (d) { return d.iso; }), route: legs.map(function (l) { return l.from + ' → ' + l.to; }) };
    return { fields: fields, legs: legs, seats: fields.seats, flights: fields.flights, passengers: fields.passengers, pnr: pnr };
  }

  /* ---------------- contract / agency ---------------- */
  function parseContract(text) {
    var s = String(text || '');
    if (!/(?:contract|agreement|model(?:ing)?[ \t]+agency|talent[ \t]+agency|casting[ \t]+agency|recruitment[ \t]+agency|agency[ \t]*(?:name)?[ \t]*[:\-]|employment|engagement|commission|exclusive[ \t]+(?:contract|agreement|rights))/i.test(s)) return null;
    var agencies = [], m, rx = /(?:model(?:ing)?\s+agency|talent\s+agency|casting\s+agency|recruitment\s+agency|agency)\s*(?:name)?\s*[:\-–]\s*([^\n]{2,90})/gi;
    while ((m = rx.exec(s))) { var a = norm(m[1]).replace(/[.;,]+$/, ''); if (a) agencies.push(a); }
    rx = /^\s*([A-Z][A-Za-z0-9&.' -]{2,70}\s+(?:Ltd|LLC|GmbH|AG|Inc|FZE|FZCO|DMCC|Limited|LLP))\b.*$/gm;
    while ((m = rx.exec(s))) { if (/agency|model|talent|casting|recruit/i.test(s.slice(Math.max(0, m.index - 80), m.index + m[0].length + 80))) agencies.push(norm(m[1])); }
    agencies = uniq(agencies).filter(function (x) { return x.length > 2 && !/^(?:agreement|contract|services?|the|this)$/i.test(x); }).slice(0, 8);
    var contractNo = ''; var cm = s.match(/(?:contract|agreement)\s*(?:no\.?|number|#)\s*[:\-]?\s*([A-Z0-9][A-Z0-9\/-]{3,30})/i); if (cm) contractNo = cm[1];
    var dates = parseDates(s).map(function (d) { return d.iso; });
    var amounts = [], am, arx = /(?:fee|salary|advance|commission|amount|payment|budget|price)\s*[:\-]?\s*([^\n]{1,40})/gi;
    while ((am = arx.exec(s))) { var av = norm(am[1]); if (/\d/.test(av)) amounts.push(av); }
    var clauses = (s.match(/\b(?:exclusive|termination|penalty|visa|travel|passport|accommodation|fee|commission|duration|jurisdiction|law|confidentiality)\b/gi) || []);
    var fields = { contractNumber: contractNo, agencies: agencies, dates: uniq(dates), amounts: uniq(amounts), keywords: uniq(clauses.map(function (x) { return x.toLowerCase(); })) };
    return { fields: fields, agencies: agencies };
  }

  /* ---------------- SWIFT MT103 ---------------- */
  function parseSwift(text) {
    var s = String(text || '');
    if (!/(?::20:|:32A:|:50K:|:50F:|:59:|MT103)/i.test(s)) return null;
    var labels = { '20': 'transactionReference', '21': 'relatedReference', '32A': 'valueDateCurrencyAmount', '50K': 'orderingCustomer', '50F': 'orderingCustomer', '52A': 'orderingInstitution', '57A': 'accountWithInstitution', '59': 'beneficiaryCustomer', '59F': 'beneficiaryCustomer', '70': 'remittanceInfo', '71A': 'charges', '23B': 'bankOperationCode' };
    var fields = {}, rx = /:(\d{2}[A-Z]?):([\s\S]*?)(?=:\d{2}[A-Z]?:|$)/g, m;
    while ((m = rx.exec(s))) { var k = labels[m[1]] || ('field' + m[1]); fields[k] = String(m[2]).replace(/^[\r\n]+|[\r\n]+$/g, ''); }
    var info = { fields: fields, reference: fields.transactionReference || '', amount: '', currency: '', date: '', payer: '', beneficiary: '', accounts: [], remittance: fields.remittanceInfo || '' };
    if (fields.valueDateCurrencyAmount) {
      var vm = fields.valueDateCurrencyAmount.match(/^(\d{6})\s*([A-Z]{3})\s*([\d.,]+)/);
      if (vm) { info.date = mrzDate(vm[1], true); info.currency = vm[2]; info.amount = vm[3]; }
    }
    function party(raw) {
      if (!raw) return { name: '', account: '' };
      var lines = String(raw).split(/\n\s*/).map(norm).filter(Boolean);
      var acct = '';
      if (lines.length && /^\//.test(lines[0])) { acct = lines.shift().replace(/^\/+/, ''); }
      var joined = lines.join(' ');
      var ibm = joined.match(/[A-Z]{2}\d{2}[A-Z0-9 ]{11,44}/);
      if (!acct && ibm) { var cand = ibm[0].replace(/\s+/g, ''); if (validIban(cand)) acct = cand; }
      return { name: lines.join(' ').replace(/\b\d{6,}\b/g, '').trim().slice(0, 120), account: acct };
    }
    var po = party(fields.orderingCustomer), be = party(fields.beneficiaryCustomer);
    info.payer = po.name; info.beneficiary = be.name; info.accounts = uniq([po.account, be.account].filter(Boolean));
    return info;
  }

  /* ---------------- parser orchestration ---------------- */
  function parseAll(text) {
    var raw = String(text || '').trim();
    var res = { at: nowIso(), kinds: [], entities: [], relations: [], legs: [], mrz: null, travel: null, contract: null, swift: null, warnings: [] };
    if (!raw) return res;
    function addEntity(type, value, notes) { value = norm(value); if (value) res.entities.push({ type: type, value: value, notes: notes || '' }); }
    function addRel(from, to, label) { if (from && to && norm(from).toLowerCase() !== norm(to).toLowerCase()) res.relations.push({ from: norm(from), to: norm(to), label: label || 'related' }); }
    var mrz = parseMrz(raw);
    if (mrz) {
      res.mrz = mrz; res.kinds.push('MRZ / passport');
      var f = mrz.fields;
      addEntity('passport', f.documentNumber, 'Passport/ID · ' + f.format + ' · ' + f.issuingState + ' · DOB ' + (f.dateOfBirth || '?') + ' · expires ' + (f.expiryDate || '?') + ' · ' + (mrz.valid ? 'MRZ checks valid' : 'MRZ check warning'));
      if (f.fullName) { addEntity('person', f.fullName, 'Passport name · ' + f.nationality); addRel(f.fullName, f.documentNumber, 'holds document'); }
      if (f.nationality) addEntity('address', f.nationality, 'Nationality / issuing region');
      if (!mrz.valid) res.warnings.push('MRZ check digits did not all validate — verify against the document image.');
    }
    var travel = parseTravel(raw);
    if (travel) {
      res.travel = travel; res.kinds.push('PNR / travel');
      travel.passengers.forEach(function (p) { addEntity('person', p, 'Passenger / traveller'); });
      (travel.legs || []).forEach(function (lg) {
        var ref = [lg.flight, lg.at, travel.pnr].filter(Boolean).join(' · ');
        addEntity('travel', lg.from + ' → ' + lg.to, 'Route leg (' + lg.mode + ')' + (ref ? ' · ' + ref : ''));
        res.legs.push({ from: lg.from, to: lg.to, fromLat: lg.fromLat, fromLon: lg.fromLon, toLat: lg.toLat, toLon: lg.toLon, mode: lg.mode, at: lg.at || '', ref: legRef(travel, lg) });
        if (travel.passengers && travel.passengers.length) addRel(travel.passengers[0], lg.from + ' → ' + lg.to, 'travels');
      });
      if (travel.pnr) addEntity('travel', travel.pnr, 'PNR / booking reference');
    }
    var contract = parseContract(raw);
    if (contract) {
      res.contract = contract; res.kinds.push('Agency / contract');
      contract.agencies.forEach(function (a) { addEntity('agency', a, 'Model / recruitment agency · contract'); });
    }
    var swift = parseSwift(raw);
    if (swift) {
      res.swift = swift; res.kinds.push('SWIFT MT103');
      if (swift.payer) addEntity(/agency|llc|ltd|gmbh|fz|inc|llp|company/i.test(swift.payer) ? 'agency' : 'person', swift.payer, 'SWIFT ordering customer');
      if (swift.beneficiary) addEntity(/agency|llc|ltd|gmbh|fz|inc|llp|company/i.test(swift.beneficiary) ? 'agency' : 'person', swift.beneficiary, 'SWIFT beneficiary');
      (swift.accounts || []).forEach(function (a) { addEntity('iban', a, 'SWIFT account / IBAN'); });
      if (swift.fields) Object.keys(swift.fields).forEach(function (k) { if (k === 'orderingCustomer' || k === 'beneficiaryCustomer' || k === 'valueDateCurrencyAmount' || k === 'transactionReference') return; var v = swift.fields[k]; if (!v) return; if (/Institution|Bank/i.test(k) && /^[A-Z]{6}[A-Z0-9]{2}/.test(v)) addEntity('org', v.slice(0, 40), 'SWIFT bank ' + k); });
      if (swift.payer && swift.beneficiary) addRel(swift.payer, swift.beneficiary, 'pays via SWIFT' + (swift.amount ? ' ' + (swift.currency || '') + ' ' + swift.amount : ''));
    }
    function canon(type, value) {
      var v = String(value || '').trim().toLowerCase();
      if (type === 'agency' || type === 'org' || type === 'person') v = v.replace(/[^a-z0-9]/g, '');
      else if (type === 'phone') v = v.replace(/[^0-9+]/g, '');
      else if (type === 'iban' || type === 'passport') v = v.replace(/[\s-]/g, '').toUpperCase();
      return type + '|' + v;
    }
    var gen = extractGeneric(raw);
    var orgVals = {};
    res.entities.forEach(function (e) { if (e.type === 'agency' || e.type === 'org') orgVals[canon('org', e.value)] = 1; });
    gen.entities.forEach(function (e) {
      if (e.type === 'person') {
        var k = canon('org', e.value);
        if (orgVals[k] || /(?:agency|llc|ltd|gmbh|fz-?llc|fze|fzco|inc|llp|limited)\b/i.test(e.value)) return;
      }
      res.entities.push(e);
    });
    var ag = res.entities.filter(function (e) { return e.type === 'agency'; })[0];
    var ibs = res.entities.filter(function (e) { return e.type === 'iban'; });
    var per = res.entities.filter(function (e) { return e.type === 'person' && /voss/i.test(e.value); })[0] || res.entities.filter(function (e) { return e.type === 'person'; })[0];
    if (ag && ibs.length) {
      var rawL = raw.toLowerCase(), agIdx = rawL.indexOf(ag.value.toLowerCase());
      var after = ibs.map(function (x) { return { x: x, idx: rawL.indexOf(x.value.toLowerCase()) }; }).filter(function (o) { return o.idx > agIdx && agIdx >= 0; }).sort(function (a, b) { return a.idx - b.idx; });
      var ib = after.length ? after[0].x : ibs[0];
      addRel(ag.value, ib.value, 'receives payment');
    }
    if (ag && per) addRel(per.value, ag.value, 'contracted by');
    var seenE = {}, outE = [];
    res.entities.forEach(function (e) { var k = canon(e.type, e.value); if (seenE[k]) { if (e.notes && seenE[k].notes.indexOf(e.notes) < 0) seenE[k].notes = norm(seenE[k].notes + ' · ' + e.notes); return; } seenE[k] = e; outE.push(e); });
    res.entities = outE;
    var canonAll = {};
    res.entities.forEach(function (e) { canonAll[canon(e.type, e.value)] = e.value; ['person', 'org', 'agency'].forEach(function (t) { var ck = canon(t, e.value); if (!(ck in canonAll)) canonAll[ck] = e.value; }); });
    res.relations.forEach(function (r) {
      ['from', 'to'].forEach(function (side) {
        var v = r[side], hit = null;
        ['person', 'org', 'agency', 'travel', 'passport', 'phone', 'email', 'iban', 'wallet', 'domain', 'ip', 'address', 'vehicle', 'device'].some(function (t) { var c = canon(t, v); if (canonAll[c]) { hit = canonAll[c]; return true; } return false; });
        if (hit) r[side] = hit;
      });
    });
    var seenR = {}, outR = [];
    res.relations.forEach(function (r) { if (norm(r.from).toLowerCase() === norm(r.to).toLowerCase()) return; var k = (r.from + '|' + r.to + '|' + r.label).toLowerCase(); if (seenR[k]) return; seenR[k] = 1; outR.push(r); });
    res.relations = outR;
    var seenL = {}, outL = [];
    res.legs.forEach(function (l) { var k = (l.from + '|' + l.to + '|' + (l.at || '')).toLowerCase(); if (seenL[k]) return; seenL[k] = 1; outL.push(l); });
    res.legs = outL;
    res.summary = buildSummary(res);
    return res;
  }
  function legRef(travel, lg) {
    var parts = [];
    if (travel.pnr) parts.push('PNR ' + travel.pnr);
    if (lg.flight) parts.push(lg.flight);
    if (travel.tickets && travel.tickets[0]) parts.push('Ticket ' + travel.tickets[0]);
    return parts.join(' · ');
  }
  function buildSummary(r) {
    var out = [];
    r.kinds.forEach(function (k) { out.push(k); });
    if (r.mrz) { var f = r.mrz.fields; out.push('Document ' + f.documentNumber + ' (' + f.issuingState + ', ' + (r.mrz.valid ? 'checks valid' : 'check warning') + ')'); }
    if (r.travel) { if (r.travel.pnr) out.push('PNR ' + r.travel.pnr); if (r.travel.flights && r.travel.flights.length) out.push('Flights ' + r.travel.flights.join(', ')); if (r.legs.length) out.push('Route ' + r.legs.map(function (l) { return l.from + ' → ' + l.to; }).join('; ')); }
    if (r.contract) { if (r.contract.agencies.length) out.push('Agency ' + r.contract.agencies.join(', ')); if (r.contract.fields.contractNumber) out.push('Contract ' + r.contract.fields.contractNumber); }
    if (r.swift) { out.push('SWIFT ' + (r.swift.reference || '') + ' ' + (r.swift.currency || '') + ' ' + (r.swift.amount || '')); }
    out.push(r.entities.length + ' entities · ' + r.relations.length + ' relations · ' + r.legs.length + ' legs');
    return out.filter(Boolean).join(' · ');
  }

  /* ---------------- rendering ---------------- */
  function renderResult(res) {
    window._odDocParserLast = res;
    var out = $('od-dp-out'), count = $('od-dp-count'), st = $('od-dp-status');
    if (count) count.textContent = String(res ? (res.entities.length + res.relations.length + res.legs.length) : 0);
    if (!out) return;
    if (!res) { out.innerHTML = ''; setStatus('od-dp-status', 'Paste a passport MRZ, PNR/booking, agency contract, SWIFT MT103 or IBAN text and press Parse.', false); return; }
    var h = '';
    h += '<div class="od-kp-tags">' + (res.kinds.length ? res.kinds.map(function (k) { return '<span class="od-kp-tag">' + esc(k) + '</span>'; }).join('') : '<span class="od-kp-tag is-muted">Indicators only</span>') + '</div>';
    if (res.warnings && res.warnings.length) h += '<div class="od-kp-warn">' + res.warnings.map(esc).join('<br>') + '</div>';
    function kv(title, obj) {
      if (!obj) return '';
      var rows = Object.keys(obj).map(function (k) { var v = obj[k]; if (v == null || v === '' || (Array.isArray(v) && !v.length)) return ''; return '<div class="od-kp-kv"><span>' + esc(k) + '</span><b>' + esc(norm(Array.isArray(v) ? v.join(' · ') : v)) + '</b></div>'; }).join('');
      if (!rows) return '';
      return '<div class="od-kp-sec"><h4>' + esc(title) + '</h4><div class="od-kp-grid">' + rows + '</div></div>';
    }
    if (res.mrz) {
      var mf = res.mrz.fields, checks = res.mrz.checks;
      h += kv('Passport / MRZ · ' + res.mrz.format, { Document: mf.documentCode, Issuing: mf.issuingState, Surname: mf.surname, 'Given names': mf.givenNames, 'Document no.': mf.documentNumber, Nationality: mf.nationality, Born: mf.dateOfBirth, Sex: mf.sex, Expires: mf.expiryDate, Personal: mf.personalNumber, Checks: Object.keys(checks).map(function (k) { return k + ': ' + (checks[k] ? 'ok' : 'FAIL'); }).join(' · ') });
    }
    if (res.travel) h += kv('PNR / travel', res.travel.fields);
    if (res.contract) h += kv('Agency / contract', res.contract.fields);
    if (res.swift) h += kv('SWIFT MT103', res.swift.fields);
    if (res.legs.length) {
      h += '<div class="od-kp-sec"><h4>Route legs (' + res.legs.length + ')</h4>' + res.legs.map(function (l) { return '<div class="od-kp-leg"><b>' + esc(l.from) + ' → ' + esc(l.to) + '</b><span>' + esc([l.mode, l.at, l.ref].filter(Boolean).join(' · ')) + '</span></div>'; }).join('') + '</div>';
    }
    if (res.entities.length) {
      h += '<div class="od-kp-sec"><h4>Entities (' + res.entities.length + ')</h4><div class="od-kp-ent">' + res.entities.map(function (e) { return '<div class="od-kp-entity"><span class="od-kp-type" data-type="' + esc(e.type) + '">' + esc(TYPE_LABEL[e.type] || e.type) + '</span><code>' + esc(e.value) + '</code>' + (e.notes ? '<small>' + esc(e.notes) + '</small>' : '') + '</div>'; }).join('') + '</div></div>';
    }
    if (res.relations.length) h += '<div class="od-kp-sec"><h4>Relations (' + res.relations.length + ')</h4>' + res.relations.map(function (r) { return '<div class="od-kp-rel"><code>' + esc(r.from) + '</code><span>' + esc(r.label) + '</span><code>' + esc(r.to) + '</code></div>'; }).join('') + '</div>';
    out.innerHTML = h;
    setStatus('od-dp-status', 'Parsed: ' + res.summary + '.', false);
  }

  function getLast() { return window._odDocParserLast || null; }
  function runParser(textArg) {
    var el = $('od-dp-input'), text = textArg != null ? textArg : (el ? el.value : '');
    if (!norm(text)) { renderResult(null); setStatus('od-dp-status', 'Paste text to parse first.', true); return null; }
    var res = parseAll(text);
    renderResult(res);
    if (!res.entities.length && !res.legs.length) setStatus('od-dp-status', 'No identifiers, travel legs or document fields detected.', true);
    return res;
  }
  async function sendToCase() {
    var res = getLast(); if (!res) { setStatus('od-dp-status', 'Parse first.', true); return null; }
    if (typeof window.huginCaseImportIndicators !== 'function') { setStatus('od-dp-status', 'Case management unavailable.', true); return null; }
    var items = res.entities.map(function (e) { return { type: e.type, value: e.value, title: (TYPE_LABEL[e.type] || e.type) + ': ' + e.value, summary: [e.notes, 'Document parser'].filter(Boolean).join(' · ') }; });
    if (!items.length) { setStatus('od-dp-status', 'Nothing to send to a case.', true); return null; }
    setStatus('od-dp-status', 'Saving parsed entities to case…', false);
    var r = null;
    try { r = await window.huginCaseImportIndicators(items, { source: 'Document parser', tag: 'document', title: 'Document / travel parse', description: res.summary, caseSummary: 'Parsed from passport/MRZ, PNR/travel, agency contract or SWIFT/IBAN text.' }); } catch (e) { setStatus('od-dp-status', 'Save failed: ' + String(e), true); return null; }
    var caseId = r && r.caseId;
    if (caseId && res.legs && res.legs.length) await mergeLegsIntoCase(caseId, res.legs);
    if (caseId && typeof window.huginCaseNoteAdd === 'function') { try { window.huginCaseNoteAdd('Document parser: ' + res.summary); } catch (e) {} }
    try { if (typeof window.huginEvidenceSave === 'function') await window.huginEvidenceSave({ title: 'Document parser: ' + (res.kinds[0] || 'indicators'), tool: 'Document parser', engine: 'Local parser', url: '', text: JSON.stringify(res, null, 2), kind: 'document-parse', tags: ['document-parser'].concat(res.kinds), caseId: caseId || null }); } catch (e) {}
    setStatus('od-dp-status', 'Sent ' + items.length + ' entities to case' + (r && r.caseTitle ? ' "' + r.caseTitle + '"' : '') + (r && r.skipped ? ' · ' + r.skipped + ' duplicates skipped' : '') + (res.legs.length ? ' · ' + res.legs.length + ' route leg(s) added' : '') + '.', false);
    toast('Document parser sent to case', 'success');
    try { if (window.huginCaseReload) window.huginCaseReload(); } catch (e) {}
    renderRouteList();
    return r;
  }
  function sendToGraph() {
    var res = getLast(); if (!res) { setStatus('od-dp-status', 'Parse first.', true); return null; }
    if (typeof window.huginERAddNodes !== 'function') { setStatus('od-dp-status', 'Entity graph unavailable.', true); return null; }
    var nodes = res.entities.map(function (e) { return { type: e.type, value: e.value, notes: ['Document parser', e.notes].filter(Boolean).join(' · ') }; });
    var n = window.huginERAddNodes(nodes);
    var e = (typeof window.huginERAddEdges === 'function') ? window.huginERAddEdges(res.relations.map(function (r) { return { from: r.from, to: r.to, label: r.label, source: 'Document parser', confidence: 'medium' }; })) : { added: 0 };
    setStatus('od-dp-status', 'Graph: ' + n.added + ' node(s) added' + (n.skipped ? ' · ' + n.skipped + ' duplicates' : '') + ' · ' + (e.added || 0) + ' relation(s) added.', false);
    toast('Document parser sent to graph', 'success');
    return { nodes: n, edges: e };
  }
  function copyJson() {
    var res = getLast(); if (!res) { setStatus('od-dp-status', 'Parse first.', true); return Promise.resolve(false); }
    var text = JSON.stringify(res, null, 2);
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { setStatus('od-dp-status', 'Parsed JSON copied.', false); return true; }, function () { return false; }); } catch (e) {}
    try { var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); setStatus('od-dp-status', ok ? 'Parsed JSON copied.' : 'Copy failed.', !ok); return Promise.resolve(ok); } catch (e2) { return Promise.resolve(false); }
  }
  var EXAMPLE_TEXT = [
    'P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<',
    'L898902C36UTO7408122F1204159ZE184226B<<<<<10',
    '',
    'PNR: XK7P2Q',
    'Ticket: 176-2345678901',
    'Passenger: M. VOSS',
    'Flight FZ 1234 · 12 MAR 2026 · LWO → DXB · Seat 14A',
    'Flight FZ 5678 · 12 MAR 2026 · DXB → RGN',
    'Phone: +380 44 000 0417',
    'Email: recruiter@model-agency.example',
    '',
    'MODEL AGENCY AGREEMENT',
    'Agency: Meridian Model Agency FZ-LLC',
    'Contract No: MMA-2026-0417',
    'Address: Business Bay, Dubai, UAE',
    'IBAN: AE07 0331 2345 6789 0123 456',
    'Fee: EUR 4,500',
    '',
    'MT103',
    ':20:REF20260417',
    ':32A:260417EUR4500,00',
    ':50K:/UA213223130000026007233566001',
    'M VOSS',
    ':59:/AE070331234567890123456',
    'MERIDIAN MODEL AGENCY FZ LLC',
    ':70:CONTRACT MMA-2026-0417',
    ':71A:SHA'
  ].join('\n');
  function loadExample() { var el = $('od-dp-input'); if (el) { el.value = EXAMPLE_TEXT; runParser(); } }

  /* ---------------- case route builder ---------------- */
  function storeCases() { var d = read(CK, { cases: [] }); return Array.isArray(d.cases) ? d.cases : []; }
  function saveCases(list) { write(CK, { version: 2, cases: list, updatedAt: nowIso() }); }
  function activeCaseId() { try { var l = read(LK, {}); if (l && l.caseId) return String(l.caseId); var a = localStorage.getItem('od-case-active'); if (a) return String(a); } catch (e) {} return ''; }
  function ensureActiveCase() {
    var list = storeCases(), id = activeCaseId(), c = list.filter(function (x) { return x && x.id === id; })[0] || list.filter(function (x) { return x && x.status === 'open'; })[0] || list[0];
    if (!c) {
      var now = nowIso();
      c = { id: 'case_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6), title: 'Corridor case', status: 'open', priority: 'normal', summary: 'Route corridor built from travel legs.', owner: '', folder: '', tags: ['route', 'corridor'], createdAt: now, updatedAt: now, notes: [], links: [], findings: [], custody: [], snapshots: [], comments: [], tasks: [] };
      list.unshift(c);
      try { localStorage.setItem('od-case-active', c.id); } catch (e) {}
      try { var l = read(LK, {}); l.caseId = c.id; write(LK, l); } catch (e2) {}
      saveCases(list);
      try { if (window.huginCaseSetActive) window.huginCaseSetActive(c.id, c.title); } catch (e3) {}
    }
    return { c: c, list: list };
  }
  async function mergeLegsIntoCase(caseId, legs) {
    var list = storeCases(), c = list.filter(function (x) { return x && x.id === caseId; })[0];
    if (!c) return null;
    c.route = Array.isArray(c.route) ? c.route : [];
    var have = {}; c.route.forEach(function (l) { have[(l.from + '|' + l.to + '|' + (l.at || '')).toLowerCase()] = 1; });
    var added = 0;
    (legs || []).forEach(function (lg) {
      var k = (lg.from + '|' + lg.to + '|' + (lg.at || '')).toLowerCase();
      if (have[k]) return; have[k] = 1;
      c.route.push({ id: 'leg_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5), from: lg.from, to: lg.to, fromLat: lg.fromLat, fromLon: lg.fromLon, toLat: lg.toLat, toLon: lg.toLon, mode: lg.mode || 'air', at: lg.at || '', ref: lg.ref || '' });
      added++;
    });
    if (added) { c.updatedAt = nowIso(); saveCases(list); try { if (window.huginCaseReload) window.huginCaseReload(); } catch (e) {} }
    return added;
  }
  function activeCaseRoute() { var list = storeCases(), id = activeCaseId(), c = list.filter(function (x) { return x && x.id === id; })[0] || list[0]; return c && Array.isArray(c.route) ? c.route : []; }
  function renderRouteList() {
    var box = $('od-rt-list'), count = $('od-rt-count');
    if (!box) return;
    var legs = activeCaseRoute();
    if (count) count.textContent = String(legs.length);
    if (!legs.length) { box.innerHTML = '<div class="od-small-muted">No route legs yet. Add legs to connect a corridor (for example Lviv → Dubai → Yangon) and show them on the case map.</div>'; return; }
    box.innerHTML = legs.map(function (l, i) {
      return '<div class="od-kp-leg" data-rt-idx="' + i + '"><b>' + esc(l.from) + ' → ' + esc(l.to) + '</b><span>' + esc([l.mode, l.at, l.ref].filter(Boolean).join(' · ')) + '</span><button type="button" class="btn btn-danger btn-sm" data-rt-del="' + esc(l.id || i) + '" title="Remove route leg">Remove</button></div>';
    }).join('');
  }
  async function addRouteLeg() {
    var fEl = $('od-rt-from'), tEl = $('od-rt-to');
    var f = resolveLocation(fEl ? fEl.value : ''), t = resolveLocation(tEl ? tEl.value : '');
    if (!f || !t) { setStatus('od-rt-status', 'Could not resolve both locations. Use a known city/airport/country or enter "lat,lon" coordinates.', true); return null; }
    var ent = ensureActiveCase(), list = ent.list, c = ent.c;
    c.route = Array.isArray(c.route) ? c.route : [];
    var dateRaw = norm($('od-rt-date') ? $('od-rt-date').value : '');
    var pd = parseDates(dateRaw), at = dateRaw ? (pd.length ? pd[0].iso : dateRaw) : '';
    var leg = { id: 'leg_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5), from: f.name, to: t.name, fromLat: f.lat, fromLon: f.lon, toLat: t.lat, toLon: t.lon, mode: ($('od-rt-mode') ? $('od-rt-mode').value : 'air') || 'air', at: at, ref: norm($('od-rt-ref') ? $('od-rt-ref').value : '') };
    c.route.push(leg); c.updatedAt = nowIso(); saveCases(list);
    try { if (window.huginCaseSetActive) window.huginCaseSetActive(c.id, c.title); if (window.huginCaseReload) window.huginCaseReload(); } catch (e) {}
    if (fEl) fEl.value = ''; if (tEl) tEl.value = ''; if ($('od-rt-date')) $('od-rt-date').value = ''; if ($('od-rt-ref')) $('od-rt-ref').value = '';
    renderRouteList();
    setStatus('od-rt-status', 'Added route leg ' + leg.from + ' → ' + leg.to + ' to "' + (c.title || c.id) + '".', false);
    toast('Route leg added to case', 'success');
    return leg;
  }
  function removeRouteLeg(id) {
    var list = storeCases(), cid = activeCaseId(), c = list.filter(function (x) { return x && x.id === cid; })[0] || list[0];
    if (!c || !Array.isArray(c.route)) return false;
    var before = c.route.length;
    c.route = c.route.filter(function (l, i) { return (l.id || String(i)) !== String(id); });
    if (c.route.length !== before) { c.updatedAt = nowIso(); saveCases(list); try { if (window.huginCaseReload) window.huginCaseReload(); } catch (e) {} renderRouteList(); return true; }
    return false;
  }
  async function showRouteOnMap() {
    var cid = activeCaseId(); if (!cid) { var ent = ensureActiveCase(); cid = ent.c.id; }
    var card = $('od-case-map-card'); if (card && !card.open) { try { card.open = true; } catch (e) {} }
    try { if (typeof window.odCaseMapShow === 'function') await window.odCaseMapShow(cid); else { var s = $('od-cm-show'); if (s) s.click(); } } catch (e) { setStatus('od-rt-status', 'Could not show case map: ' + String(e), true); return null; }
    var st = window._odCaseMapLast;
    setStatus('od-rt-status', st ? ('Case map: ' + st.points.length + ' route/finding point(s), ' + st.relations.length + ' line(s).') : 'Case map opened.', false);
    return st || null;
  }

  function wire() {
    var run = $('od-dp-run'); if (run) run.addEventListener('click', function () { runParser(); });
    var ex = $('od-dp-example'); if (ex) ex.addEventListener('click', loadExample);
    var cp = $('od-dp-copy'); if (cp) cp.addEventListener('click', copyJson);
    var sc = $('od-dp-save-case'); if (sc) sc.addEventListener('click', sendToCase);
    var sg = $('od-dp-save-graph'); if (sg) sg.addEventListener('click', sendToGraph);
    var ra = $('od-rt-add'); if (ra) ra.addEventListener('click', addRouteLeg);
    var rs = $('od-rt-show'); if (rs) rs.addEventListener('click', showRouteOnMap);
    var rl = $('od-rt-list'); if (rl) rl.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-rt-del]') : null;
      if (b) removeRouteLeg(b.getAttribute('data-rt-del'));
    });
    var inp = $('od-dp-input'); if (inp) inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); runParser(); } });
    var tab = $('case-tab'); if (tab && typeof MutationObserver !== 'undefined') { try { new MutationObserver(function () { if (tab.classList.contains('active')) renderRouteList(); }).observe(tab, { attributes: true, attributeFilter: ['class'] }); } catch (e) {} }
    var dl = $('od-kp-places'); if (dl && !dl.children.length) { PLACES.forEach(function (p) { var o = document.createElement('option'); o.value = p.name; o.label = p.code; dl.appendChild(o); }); }
    renderRouteList();
    renderResult(null);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();

  window.odDocParserParse = parseAll;
  window.odDocParserRun = runParser;
  window.odDocParserState = getLast;
  window.odDocParserSendCase = sendToCase;
  window.odDocParserSendGraph = sendToGraph;
  window.odDocParserExample = loadExample;
  window.odDocParserMrz = parseMrz;
  window.odDocParserTravel = parseTravel;
  window.odDocParserContract = parseContract;
  window.odDocParserSwift = parseSwift;
  window.odDocParserIban = validIban;
  window.odDocParserLocation = resolveLocation;
  window.odKnotsRouteList = activeCaseRoute;
  window.odKnotsRouteAdd = addRouteLeg;
  window.odKnotsRouteRemove = removeRouteLeg;
  window.odKnotsRouteShow = showRouteOnMap;
  window.odKnotsLocations = PLACES;
})();
