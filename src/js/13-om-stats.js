
/* ===== ABOUT-STATS (v8.93): hero statistics + donut in the About tab ===== */
(function(){
  function aboutCountTools(){
    var root=document.getElementById('tools-tab'); if(!root)return 0;
    var uniq=new Set();
    root.querySelectorAll('[onclick*="runTool("]').forEach(function(el){var m=/runTool\('([^']+)'\)/.exec(el.getAttribute('onclick')||'');if(m)uniq.add('run:'+m[1]);});
    root.querySelectorAll('select[onchange]').forEach(function(sel){
      var oc=sel.getAttribute('onchange')||'';
      sel.querySelectorAll('option[value]').forEach(function(o){
        if(!o.value)return;
        if(/runTool\(/.test(oc))uniq.add('run:'+o.value);
        else if(/huginRepOpen\(/.test(oc))uniq.add('rep:'+o.value);
        else if(/generateHash\(/.test(oc))uniq.add('hash:'+o.value);
        else if(/window\[this\.value\]/.test(oc))uniq.add('ts:'+o.value);
      });
    });
    root.querySelectorAll('[onclick*="odSocSearch("]').forEach(function(el){var m=/odSocSearch\('([^']+)'\)/.exec(el.getAttribute('onclick')||'');if(m)uniq.add('soc:'+m[1]);});
    var bm=document.getElementById('od-batch-mode'); if(bm)bm.querySelectorAll('option[value]').forEach(function(o){if(o.value)uniq.add('batch:'+o.value);});
    var skip={copyToolOutput:1,odSocQuickLink:1,odEmlOpenAll:1,odHolehePing:1,odHoleheGet:1,odBatchCsv:1,odBatchRun:1};
    root.querySelectorAll('[onclick]').forEach(function(el){
      var oc=el.getAttribute('onclick')||'',m=/^([a-zA-Z_$][\w$]*)\(/.exec(oc); if(!m)return;
      var fn=m[1]; if(fn==='runTool'||fn==='odSocSearch'||skip[fn])return;
      var arg=/odUserStart\('([^']+)'\)/.exec(oc);
      uniq.add(arg?('user:'+arg[1]):('fn:'+fn));
    });
    return uniq.size;
  }
  function aboutFill(){
    try {
      const chip = document.getElementById('om-verchip');
      if (chip && typeof HUGIN_VERSION !== 'undefined') chip.textContent = 'v' + HUGIN_VERSION;
      const set = function(id, v){ const el = document.getElementById(id); if (el) el.textContent = v; };
      /* v9.630: same definition as the Dork generator badge – engines + SearX instances. */
      const engineBtns = document.querySelectorAll('#search-engine-list .engine-btn').length;
      const searxInst = document.querySelectorAll('#od-searx-instance option[value^="https://"]').length;
      const engines = engineBtns + searxInst;
      const presets = Math.max(0, document.querySelectorAll('#dork-preset-category option').length - 1);
      const cats = document.querySelectorAll('#dork-preset-category optgroup').length;
      const langs = document.querySelectorAll('#languageSelect option').length;
      const apis = document.querySelectorAll('#api-provider-select option').length;
      const tools = aboutCountTools();
      /* v9.217: Panels & modules – curated id list, only ids that exist in the DOM are counted */
      const ABOUT_PANEL_IDS = ['od-eml-card','od-soc-card','od-net-card','od-gs-card','gt-input','hc-search','er-node-form','od-case-card','od-sess-wrap'];
      const panels = ABOUT_PANEL_IDS.filter(function(id){ return !!document.getElementById(id); }).length;
      set('om-n-engines', engines); set('om-n-presets', presets); set('om-n-cats', cats);
      set('om-n-langs', langs); set('om-n-api', apis);
      const segs = [
        ['#4ade80', engines, 'om-s-engines'],
        ['#38bdf8', presets, 'om-s-presets'],
        ['#f472b6', apis, 'om-s-api'],
        ['#facc15', tools, 'om-s-tools'],
        ['#a78bfa', panels, 'om-s-mods']
      ];
      const total = segs.reduce(function(a, x){ return a + x[1]; }, 0) || 1;
      let acc = 0; const parts = [];
      segs.forEach(function(sg){
        const from = acc / total * 100; acc += sg[1]; const to = acc / total * 100;
        parts.push(sg[0] + ' ' + from.toFixed(2) + '% ' + to.toFixed(2) + '%');
      });
      const d = document.getElementById('om-donut');
      if (d) d.style.background = 'conic-gradient(' + parts.join(',') + ')';
      const leg = document.getElementById('om-legend');
      if (leg){
        leg.innerHTML = '';
        const L = (document.getElementById('languageSelect') || {}).value || 'en';
        const dict = (typeof translations !== 'undefined') ? (translations[L] || translations['en']) : {};
        segs.forEach(function(sg){
          const row = document.createElement('div'); row.className = 'om-leg-row';
          const dot = document.createElement('span'); dot.className = 'om-leg-dot'; dot.style.background = sg[0];
          const t = document.createElement('span'); t.textContent = (dict[sg[2]] || '') + ': ' + sg[1];
          row.appendChild(dot); row.appendChild(t); leg.appendChild(row);
        });
      }
    } catch(e){ /* stats failed silently */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aboutFill); else aboutFill();
  const _osk = window.switchLanguage;
  if (typeof _osk === 'function') window.switchLanguage = function(l){ _osk(l); aboutFill(); };
})();
