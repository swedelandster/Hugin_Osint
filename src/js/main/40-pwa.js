/* v9.519: PWA registration when served over http(s); file:// keeps working. */
(function () {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', function () {
    try { navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () { }); } catch (e) { }
  });
})();
