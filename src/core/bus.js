/*!
 * inclusive-layer / core/bus
 * 极简事件总线：on / off / emit。
 */
(function (IL) {
  'use strict';

  function Bus() {
    this.map = {};
  }

  Bus.prototype.on = function (event, handler) {
    if (typeof handler !== 'function') return this;
    (this.map[event] = this.map[event] || []).push(handler);
    return this;
  };

  Bus.prototype.off = function (event, handler) {
    if (!this.map[event]) return this;
    if (!handler) { delete this.map[event]; return this; }
    this.map[event] = this.map[event].filter(function (h) { return h !== handler; });
    return this;
  };

  Bus.prototype.emit = function (event, payload) {
    var handlers = this.map[event];
    if (!handlers) return this;
    handlers.slice().forEach(function (h) {
      try { h(payload); } catch (e) { if (IL.logger) IL.logger.error('bus handler', event, e); }
    });
    return this;
  };

  IL.bus = { create: function () { return new Bus(); } };
})(window.InclusiveLayer = window.InclusiveLayer || {});
