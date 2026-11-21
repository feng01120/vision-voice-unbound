/*!
 * inclusive-layer / captions/provider
 * ASR 适配层：Provider 接口契约与注册中心。
 *
 * Provider 需实现：
 *   id / label / supported() / start(opts) / stop() / on(evt, cb) / off(evt, cb)
 * 事件：partial / final / error / state
 * autoEligible === false 的 Provider 不参与 auto 自动选择（如需要显式配置的扩展桥）。
 */
(function (IL) {
  'use strict';

  function Registry() {
    this.providers = {};
    this.order = [];
  }

  Registry.prototype.register = function (provider) {
    if (!provider || !provider.id) throw new Error('Provider 必须包含 id');
    if (!this.providers[provider.id]) this.order.push(provider.id);
    this.providers[provider.id] = provider;
    return provider;
  };

  Registry.prototype.get = function (id) { return this.providers[id] || null; };

  Registry.prototype.has = function (id) { return !!this.providers[id]; };

  Registry.prototype.list = function () {
    var self = this;
    return this.order.map(function (id) { return self.providers[id]; });
  };

  Registry.prototype.resolve = function (prefer) {
    if (prefer && prefer !== 'auto') return this.get(prefer);
    var list = this.list();
    for (var i = 0; i < list.length; i++) {
      if (list[i].autoEligible === false) continue;
      if (list[i].supported()) return list[i];
    }
    return null;
  };

  Registry.prototype.unregister = function (id) {
    delete this.providers[id];
    var idx = this.order.indexOf(id);
    if (idx !== -1) this.order.splice(idx, 1);
  };

  IL.captions = IL.captions || {};
  IL.captions.Registry = Registry;
})(window.InclusiveLayer = window.InclusiveLayer || {});
