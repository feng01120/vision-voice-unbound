/*!
 * inclusive-layer / core/logger
 * 统一日志包装；生产环境可通过 config.debug 关闭。
 */
(function (IL) {
  'use strict';

  var enabled = false;

  function fmt(args) {
    return ['[inclusive-layer]'].concat(Array.prototype.slice.call(args));
  }

  IL.logger = {
    enable: function (v) { enabled = !!v; },
    debug: function () { if (enabled) console.log.apply(console, fmt(arguments)); },
    info: function () { if (enabled) console.info.apply(console, fmt(arguments)); },
    warn: function () { console.warn.apply(console, fmt(arguments)); },
    error: function () { console.error.apply(console, fmt(arguments)); }
  };
})(window.InclusiveLayer = window.InclusiveLayer || {});
