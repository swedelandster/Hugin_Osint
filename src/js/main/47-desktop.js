/* v9.525: Electron desktop bridge – open .hugin backups. */
(function () {
  'use strict';
  if (!window.huginDesktop || typeof window.huginDesktop.onOpenBackup !== 'function') return;
  window.huginDesktop.onOpenBackup(function (text) {
    try {
      if (typeof window.odFullRestore !== 'function') return;
      if (!window.confirm('Restore the opened Hugin backup? Current data will be overwritten.')) return;
      var file = new File([text], 'desktop-open.hugin', { type: 'application/json' });
      window.odFullRestore({ files: [file] });
    } catch (e) { }
  });
})();
