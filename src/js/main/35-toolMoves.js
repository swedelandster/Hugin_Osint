/* v9.515: flyt fejlplacerede værktøjer fra Hurtige Værktøjer til de rigtige faner. */
(function () {
  'use strict';
  function cardOf(id) { var e = document.getElementById(id); return e ? e.closest('.card') : null; }
  function move() {
    var net = document.getElementById('bc-net-tab'), id = document.getElementById('bc-id-tab');
    var tools = document.getElementById('tools-tab');
    if (!net || !id || !tools) return;
    var netGrid = net.querySelector('.grid-2');
    var idGrid = id.querySelector('.grid-2');
    var emlCard = cardOf('od-eml-card');
    if (emlCard) {
      var h4 = emlCard.querySelector('h4');
      if (h4 && !emlCard.querySelector('h3')) {
        var h3 = document.createElement('h3');
        h3.innerHTML = h4.innerHTML;
        var key = h4.getAttribute('data-soc-key');
        if (key) h3.setAttribute('data-soc-key', key);
        h4.replaceWith(h3);
      }
    }
    var moves = [
      [cardOf('rep-target'), netGrid],
      [cardOf('dns-input'), netGrid],
      [cardOf('url-analyzer-input'), netGrid],
      [document.getElementById('od-soc-card'), idGrid],
      [cardOf('od-eml-card'), idGrid]
    ];
    moves.forEach(function (m) {
      var c = m[0], parent = m[1];
      if (!c || !parent) return;
      c.removeAttribute('data-od-tool-group');
      c.removeAttribute('data-od-hidden');
      parent.appendChild(c);
    });
    document.querySelectorAll('#od-tool-nav [data-od-tool-group="net"], #od-tool-nav [data-od-tool-group="id"]').forEach(function (b) { b.remove(); });
    var active = document.querySelector('#od-tool-nav .od-tool-active');
    if (!active) { var first = document.querySelector('#od-tool-nav [data-od-tool-group]'); if (first) first.classList.add('od-tool-active'); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', move); else move();
})();
