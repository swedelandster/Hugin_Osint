/* v9.521: opt-in clipboard auto-clear after 60 seconds. */
(function () {
  'use strict';
  if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') return;
  var orig = navigator.clipboard.writeText.bind(navigator.clipboard), wrapped = false;
  try {
    navigator.clipboard.writeText = function (text) {
      return orig(text).then(function (r) {
        try {
          if (localStorage.getItem('od_clip_clear') === '1' && String(text || '').length) {
            setTimeout(function () {
              try { if (localStorage.getItem('od_clip_clear') === '1' && document.hasFocus()) orig(''); } catch (e) { }
            }, 60000);
          }
        } catch (e) { }
        return r;
      });
    };
    wrapped = true;
  } catch (e) { }
  window.odClipboardWrapped = wrapped;
})();
