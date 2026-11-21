/*!
 * inclusive-layer / ui/toast
 * 轻量临时提示条，挂在 Shadow 内，若干秒后自动消失。
 */
(function (IL) {
  'use strict';

  var timers = {};

  function show(shadowRoot, message, duration) {
    if (!shadowRoot) return;
    var tip = document.createElement('div');
    tip.className = 'il-toast';
    tip.textContent = message;
    shadowRoot.appendChild(tip);

    setTimeout(function () { tip.classList.add('is-show'); }, 10);

    var key = 't';
    if (timers[key]) clearTimeout(timers[key]);
    timers[key] = setTimeout(function () {
      tip.classList.remove('is-show');
      setTimeout(function () { tip.parentNode && tip.parentNode.removeChild(tip); }, 300);
    }, duration || 2200);
  }

  IL.ui = IL.ui || {};
  IL.ui.toast = { show: show };
})(window.InclusiveLayer = window.InclusiveLayer || {});
