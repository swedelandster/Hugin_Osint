
const OD_TIP_I18N = {"search-type":{"en":"Choose whether to search one domain or several (batch: one domain per line)."},"quick-title":{"en":"Ordinary search box without operators – can be combined with the engine buttons."},"lbl-result":{"en":"Your finished dork is assembled here – copy, share or export it."},"regex-title":{"en":"Filter the result list with a regular expression (RegEx)."},"dash-engine-title":{"en":"Statistics on which search engines your dorks target."},"dash-top-title":{"en":"Your 5 most used dorks in this session."},"dns-heading":{"en":"Look up DNS records and domain owner (RDAP) live."},"hash-heading":{"en":"Generate MD5, SHA-1 and SHA-256 hashes of any text."},"url-heading":{"en":"Analyse and decode URLs – parameters, encoding etc."},"geo-sec-lookup":{"en":"Look up one IP or domain – with map and ASN."},"geo-sec-map":{"en":"All found locations are shown together on one map."},"geo-sec-batch":{"en":"Paste several IPs/domains – one per line."},"geo-sec-revdns":{"en":"Find PTR records (reverse DNS) for IP addresses."},"geo-sec-cidr":{"en":"Calculate IP count, range and netmask for a CIDR."},"geo-sec-dist":{"en":"Calculate the distance in km between two coordinates."},"geo-sec-overpass":{"en":"Run OpenStreetMap/Overpass queries and view results or open in Overpass Turbo."},"upd-title":{"en":"Check for a newer version and that all systems respond."},"changelog-title":{"en":"All version changes – click the arrow next to a version for details."}};
const OD_TIP_DOC = {"target-params":"targets","adv-operators":"oper","presets-cat":"presets","api-title":"api","dash-title":"dash","geo-heading":"geo","tools-io":"tools","tools-modules":"tools","extractor-title":"tools"};
/* v8.35: Tooltip on the arrow - hover the arrow (left 26px) on a collapsible field */
function odApplyHeaderTips(lang) {
  const dl = (o) => (typeof o === 'object') ? (o[lang] || o.en || o.en || '') : o;
  document.querySelectorAll('summary[data-key]').forEach(el => {
    const k = el.getAttribute('data-key');
    let t = '';
    if (OD_TIP_I18N[k]) t = dl(OD_TIP_I18N[k]);
    else if (OD_TIP_DOC[k]) {
      try { const sec = OD_DOC.find(d => d.id === OD_TIP_DOC[k]); if (sec) t = dl(sec.desc); } catch (e) {}
    }
    let z = el.querySelector('.od-tipzone');
    if (!t) { if (z) z.remove(); return; }
    if (!z) { z = document.createElement('span'); z.className = 'od-tipzone'; el.appendChild(z); }
    z.setAttribute('data-tip', t);
  });
}
try {
  const _odSS = switchLanguage;
  switchLanguage = function(l) { _odSS(l); try { odApplyHeaderTips(l); } catch (e) {} };
  odApplyHeaderTips((typeof currentLang !== 'undefined' && currentLang) || 'en');
} catch (e) { console.warn('od tips init:', e); }
