/* v9.697: JSON formatter / validator in Quick Tools. */
(function () {
  'use strict';
  function el(id) { return document.getElementById(id); }
  function parse() {
    var t = (el('od-json-in') || {}).value || '';
    if (!t.trim()) throw new Error('Paste some JSON first.');
    return JSON.parse(t);
  }
  function out(msg, color) {
    var o = el('od-json-out');
    if (!o) return;
    o.textContent = msg;
    o.style.color = color || '';
  }
  window.odJsonFormat = function () {
    try { out(JSON.stringify(parse(), null, 2)); } catch (e) { out('Invalid JSON: ' + e.message, '#ef4444'); }
  };
  window.odJsonMinify = function () {
    try { out(JSON.stringify(parse())); } catch (e) { out('Invalid JSON: ' + e.message, '#ef4444'); }
  };
  window.odJsonValidate = function () {
    try { var v = parse(); out('Valid JSON ✓ (' + (Array.isArray(v) ? 'array' : typeof v) + ')', '#16a34a'); }
    catch (e) { out('Invalid JSON: ' + e.message, '#ef4444'); }
  };
  window.odJsonCopy = function () {
    var o = el('od-json-out');
    var t = o ? o.textContent : '';
    if (!t) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(function () { if (window.odToast) window.odToast('Copied', 'success'); });
      } else if (window.odToast) window.odToast('Clipboard unavailable', 'warn');
    } catch (e) { if (window.odToast) window.odToast('Copy failed', 'warn'); }
  };
})();
