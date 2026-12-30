/* Native dialog helpers for odSay, odAsk and odAskPrompt. */
(function () {
  'use strict';
  window.odSay = function (message) {
    try { window.alert(message); } catch (e) {}
    return Promise.resolve();
  };
  window.odAsk = function (message) {
    try { return Promise.resolve(window.confirm(message)); }
    catch (e) { return Promise.resolve(false); }
  };
  window.odAskPrompt = function (message, value, opts) {
    opts = opts || {};
    if (value && typeof value === 'object') { opts = value; value = opts.value; }
    try { return Promise.resolve(window.prompt(message, value == null ? '' : String(value))); }
    catch (e) { return Promise.resolve(null); }
  };
})();
