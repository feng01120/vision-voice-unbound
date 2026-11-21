/*!
 * inclusive-layer / captions/external
 * 外部推送 Provider：由浏览器扩展采集标签页音频、识别后通过 postMessage 推送到页面。
 * 该 Provider 不参与 auto 自动选择，需显式配置 captions.provider = 'extension'。
 */
(function (IL) {
  'use strict';

  var CHANNEL = 'inclusive-layer';

  function ExternalProvider(ctx) {
    this.ctx = ctx;
    this.id = 'extension';
    this.label = '浏览器扩展';
    this.autoEligible = false;
    this.handlers = {};
    this.running = false;
    this._bound = false;
    this._onMessage = this._handleMessage.bind(this);
  }

  ExternalProvider.prototype.supported = function () {
    return typeof window.postMessage === 'function';
  };

  ExternalProvider.prototype.on = function (evt, cb) {
    (this.handlers[evt] = this.handlers[evt] || []).push(cb);
    return this;
  };

  ExternalProvider.prototype.off = function (evt, cb) {
    if (!this.handlers[evt]) return;
    this.handlers[evt] = this.handlers[evt].filter(function (h) { return h !== cb; });
  };

  ExternalProvider.prototype._emit = function (evt, payload) {
    (this.handlers[evt] || []).slice().forEach(function (cb) {
      try { cb(payload); } catch (e) { IL.logger.error('external emit', evt, e); }
    });
  };

  ExternalProvider.prototype._post = function (payload) {
    try {
      window.postMessage(Object.assign({ channel: CHANNEL, from: 'page' }, payload), window.location.origin || '*');
    } catch (e) {
      try { window.postMessage(Object.assign({ channel: CHANNEL, from: 'page' }, payload), '*'); } catch (e2) { /* ignore */ }
    }
  };

  ExternalProvider.prototype._handleMessage = function (event) {
    if (event.source !== window) return;
    var data = event.data;
    if (!data || data.channel !== CHANNEL || data.from !== 'extension') return;

    // 扩展可能在页面点“开始”之前就已经在采集，状态消息不能因为 !running 丢掉
    if (data.type === 'state') {
      var st = data.state || (data.running === false ? 'idle' : 'running');
      this._emit('state', st);
      return;
    }
    if (!this.running) return;

    if (data.type === 'partial') this._emit('partial', { text: data.text || '', speaker: data.speaker || '' });
    else if (data.type === 'final') this._emit('final', { text: data.text || '', speaker: data.speaker || '' });
    else if (data.type === 'error') {
      this._emit('error', { message: data.message || 'extension-error' });
      this._emit('state', 'error');
    }
  };

  ExternalProvider.prototype.start = function (opts) {
    if (!this._bound) {
      window.addEventListener('message', this._onMessage);
      this._bound = true;
    }
    this.running = true;
    this._emit('state', 'running');
    this._post({ type: 'start', lang: (opts && opts.lang) || this.ctx.config.lang || 'zh-CN' });
  };

  ExternalProvider.prototype.stop = function () {
    this.running = false;
    this._post({ type: 'stop' });
    if (this._bound) {
      window.removeEventListener('message', this._onMessage);
      this._bound = false;
    }
    this._emit('state', 'idle');
  };

  IL.captions = IL.captions || {};
  IL.captions.ExternalProvider = ExternalProvider;
})(window.InclusiveLayer = window.InclusiveLayer || {});
