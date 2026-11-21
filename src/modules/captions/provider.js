/*!
 * inclusive-layer / captions/provider
 * ASR 适配层：Provider 接口契约与注册中心。
 *
 * 一个 Provider 只需实现以下成员即可被字幕模块接入：
 *
 *   id        {string}            唯一标识，如 'web-speech'、'sherpa-onnx-wasm'
 *   label     {string}            展示名
 *   supported {function():boolean} 当前环境是否可用
 *   start     {function(opts)}    开始识别；opts = { lang, interim }
 *   stop      {function()}         停止识别并释放麦克风 / 连接
 *   on        {function(event, cb)}  订阅事件：
 *                                   'partial' -> { text, speaker? }
 *                                   'final'   -> { text, speaker? }
 *                                   'error'   -> { message }
 *                                   'state'   -> 'idle' | 'running' | 'error'
 *   off       {function(event, cb)} 取消订阅
 *
 * 说话人字段 speaker 为预留位：单通道识别可留空；支持声纹分离的 Provider 可填入 'spk1' 等。
 */
(function (IL) {
  'use strict';

  function Registry() {
    this.providers = {};
    this.order = [];
  }

  Registry.prototype.register = function (provider) {
    if (!provider || !provider.id) throw new Error('Provider 必须包含 id');
    this.providers[provider.id] = provider;
    if (this.order.indexOf(provider.id) === -1) this.order.push(provider.id);
    return provider;
  };

  Registry.prototype.get = function (id) {
    return this.providers[id] || null;
  };

  Registry.prototype.list = function () {
    var self = this;
    return this.order.map(function (id) { return self.providers[id]; });
  };

  /** 按名称解析；auto 时返回第一个 supported 的 Provider；都不可用返回 null。 */
  Registry.prototype.resolve = function (prefer) {
    if (prefer && prefer !== 'auto') return this.get(prefer);
    var found = this.list().filter(function (p) { return p.supported(); })[0];
    return found || null;
  };

  IL.captions = IL.captions || {};
  IL.captions.Registry = Registry;
})(window.InclusiveLayer = window.InclusiveLayer || {});
