
/* ===== OD NET (v8.89): IP & Netværk-hurtigpivot i API-fanen ===== */
(function(){
  function netVal(){
    const el = document.getElementById('od-net-input');
    const v = (el && el.value ? el.value : '').trim();
    if (!v){
      const L = (document.getElementById('languageSelect') || {}).value || 'da';
      const dict = (typeof translations !== 'undefined') ? (translations[L] || translations['en']) : {};
      odToast(dict['net-no-input'] || 'Indtast et domæne eller en IP.', 'warn');
      return null;
    }
    return v;
  }
  window.odNetRun = function(provider){
    const v = netVal(); if (!v) return; histAdd(v);
    const isIp = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(v);
    const query = isIp ? v : ('site:' + v);
    if (typeof window.applyQuickSearch === 'function') window.applyQuickSearch(query);
    const sel = document.getElementById('api-provider-select');
    if (sel) sel.value = provider;
    if (typeof runAdvancedApiSearch === 'function') runAdvancedApiSearch();
  };
  window.odNetGeo = function(){
    const v = netVal(); if (!v) return; histAdd(v);
    const gi = document.getElementById('gt-input'); if (gi) gi.value = v;
    const btn = document.querySelector('[onclick*="geo-tab"]');
    if (typeof skiftFane === 'function' && btn) skiftFane('geo-tab', btn);
    setTimeout(function(){ if (typeof window.gtLookup === 'function') window.gtLookup(); }, 150);
  };
  window.odNetRev = function(){
    const v = netVal(); if (!v) return; histAdd(v);
    const ri = document.getElementById('gt-revdns'); if (ri) ri.value = v;
    const btn = document.querySelector('[onclick*="geo-tab"]');
    if (typeof skiftFane === 'function' && btn) skiftFane('geo-tab', btn);
    setTimeout(function(){ if (typeof window.gtRevDns === 'function') window.gtRevDns(); }, 150);
  };

  /* ===== v8.90: historik, RDAP, CIDR, koer-alle-gratis, resultat-pivot ===== */
  function histGet(){ try { return JSON.parse(odLsGet('od-net-history') || '[]'); } catch(e){ return []; } }
  function histAdd(v){
    let h = histGet().filter(function(x){ return x !== v; });
    h.unshift(v); h = h.slice(0, 5);
    odLsSet('od-net-history', JSON.stringify(h));
    histRender();
  }
  function histRender(){
    const box = document.getElementById('od-net-history'); if (!box) return;
    box.innerHTML = '';
    const h = histGet();
    box.style.display = h.length ? 'flex' : 'none';
    if (!h.length) return;
    const L = (document.getElementById('languageSelect') || {}).value || 'da';
    const dict = (typeof translations !== 'undefined') ? (translations[L] || translations['en']) : {};
    const lab = document.createElement('span'); lab.className = 'tips-label';
    lab.textContent = ' ' + (dict['net-hist'] || 'Seneste:'); box.appendChild(lab);
    h.forEach(function(v){
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tip-chip'; b.textContent = v;
      b.onclick = function(){ const ni = document.getElementById('od-net-input'); if (ni){ ni.value = v; ni.focus(); } };
      box.appendChild(b);
    });
    const x = document.createElement('button'); x.type = 'button'; x.className = 'tips-x'; x.textContent = '';
    x.title = dict['net-hist-clear'] || '';
    x.onclick = function(){ odLsDel('od-net-history'); histRender(); };
    box.appendChild(x);
  }
  window.odNetRunAll = async function(){
    const v = netVal(); if (!v) return; histAdd(v);
    const isIp = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(v);
    const query = isIp ? v : ('site:' + v);
    if (typeof window.applyQuickSearch === 'function') window.applyQuickSearch(query);
    const sel = document.getElementById('api-provider-select');
    window.OD_NET_APPEND = true;
    try {
      if (sel) sel.value = 'crtsh';
      await runAdvancedApiSearch();
      if (sel) sel.value = 'wayback';
      await runAdvancedApiSearch();
    } finally { window.OD_NET_APPEND = false; }
  };
  window.odNetRDAP = function(){
    const v = netVal(); if (!v) return; histAdd(v);
    const di = document.getElementById('dns-input'); if (di) di.value = v;
    if (typeof lookupRDAP === 'function') lookupRDAP();
  };
  window.odNetCIDR = function(){
    const raw = (document.getElementById('od-net-input').value || '').trim();
    const out = document.getElementById('od-net-cidr-out');
    if (!out) return;
    const L = (document.getElementById('languageSelect') || {}).value || 'da';
    const dict = (typeof translations !== 'undefined') ? (translations[L] || translations['en']) : {};
    const err = function(){ out.style.display = 'flex'; out.innerHTML = '';
      const sp = document.createElement('span'); sp.style.color = '#f87171';
      sp.textContent = dict['net-cidr-err'] || 'Ugyldigt CIDR - brug /24 til /32 (fx 192.168.1.0/24).';
      out.appendChild(sp); };
    const m = raw.match(/^(\d{1,3}(?:\.\d{1,3}){3})\/(\d{1,2})$/);
    if (!m || +m[2] < 24 || +m[2] > 32){ err(); return; }
    const base = m[1].split('.').map(Number);
    if (base.some(function(p){ return p > 255; })){ err(); return; }
    const bits = +m[2];
    const start = ((base[0] << 24) | (base[1] << 16) | (base[2] << 8) | base[3]) >>> 0;
    const count = Math.pow(2, 32 - bits);
    const maxIps = Math.min(count, 256);
    out.style.display = 'flex'; out.innerHTML = '';
    for (let i = 0; i < maxIps; i++){
      const a = (start + i) >>> 0;
      const ip = ((a >>> 24) & 255) + '.' + ((a >>> 16) & 255) + '.' + ((a >>> 8) & 255) + '.' + (a & 255);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tip-chip';
      b.style.margin = '2px'; b.textContent = ip;
      b.title = dict['net-cidr-hint'] || '';
      b.onclick = function(){ const ni = document.getElementById('od-net-input'); if (ni){ ni.value = ip; ni.focus(); } };
      out.appendChild(b);
    }
    histAdd(m[1] + '/' + bits);
  };
  /* v8.90: klik paa API-resultat -> IP/hostnamae sendes til netvaerkskortets input */
  const cont = document.getElementById('api-results-container');
  if (cont) cont.addEventListener('click', function(ev){
    if (ev.target && ev.target.closest && ev.target.closest('a')) return;
    const it = ev.target && ev.target.closest ? ev.target.closest('.api-item') : null;
    if (!it) return;
    const txt = it.textContent || '';
    const ipm = txt.match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/);
    let val = null;
    if (ipm) val = ipm[0];
    else { const hm = txt.match(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}\b/i); if (hm) val = hm[0].replace(/^\*\./, ''); }
    if (val){ const ni = document.getElementById('od-net-input'); if (ni){ ni.value = val; ni.focus(); } }
  });
  histRender();
})();
