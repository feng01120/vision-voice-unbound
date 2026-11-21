/*!
 * inclusive-layer / captions/remote
 * 预留 Provider：对接本地 / 私有流式 ASR 服务（如本地 sherpa-onnx WebSocket 服务、
 * 企业私有转写网关）。首版提供 WebSocket 文本通道骨架，音频采集与声纹分离可在此扩展。
 *
 * 服务端消息契约（JSON 文本帧）：
 *   { "type": "partial", "text": "识别中…", "speaker": "spk1" }
 *   { "type": "final",   "text": "落定文本",  "speaker": "spk1" }
 *   { "type": "error",   "message": "错误说明" }
 *
 * 客户端可向服务端发送：{ "type": "start", "lang": "zh-CN" } / { "type": "stop" }。
 *
 * 用法（二次开发）：
 *   var remote = IL.captions.createRemoteProvider('ws://127.0.0.1:8080/asr');
 *   IL.api.registerProvider(remote);
 */
(function (IL) {
  'use strict';

  function RemoteProvider(url) {
    this.id = 'remote-stream';
    this.label = '本地 / 私有 ASR 服务';
    this.url = url || '';
    this.ws = null;
    this.handlers = {};
    this.stopped = true;
  }

  RemoteProvider.prototype.supported = function () {
    // 仅在显式配置了服务地址时视为可用；未配置不参与 auto 回退
    return !!this.url && typeof WebSocket !== 'undefined';
  };

  RemoteProvider.prototype.on = function (event, cb) {
    (this.handlers[event] = this.handlers[event] || []).push(cb);
    return this;
  };

  RemoteProvider.prototype.off = function (event, cb) {
    if (!this.handlers[event]) return;
    this.handlers[event] = this.handlers[event].filter(function (h) { return h !== cb; });
  };

  RemoteProvider.prototype._emit = function (event, payload) {
    (this.handlers[event] || []).slice().forEach(function (cb) {
      try { cb(payload); } catch (e) { IL.logger.error('remote provider', event, e); }
    });
  };

  RemoteProvider.prototype.start = function (opts) {
    var self = this;
    if (!this.url) { this._emit('error', { message: 'remote-url-not-configured' }); return; }

    try {
      this.ws = new WebSocket(this.url);
    } catch (e) {
      this._emit('error', { message: e && e.message });
      return;
    }

    this.ws.onopen = function () {
      self.stopped = false;
      self._emit('state', 'running');
      self.ws.send(JSON.stringify({ type: 'start', lang: (opts && opts.lang) || 'zh-CN' }));
    };

    this.ws.onmessage = function (ev) {
      var msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (msg.type === 'partial') self._emit('partial', { text: msg.text || '', speaker: msg.speaker || '' });
      else if (msg.type === 'final') self._emit('final', { text: msg.text || '', speaker: msg.speaker || '' });
      else if (msg.type === 'error') self._emit('error', { message: msg.message || 'remote error' });
    };

    this.ws.onerror = function () { self._emit('error', { message: 'ws-error' }); self._emit('state', 'error'); };
    this.ws.onclose = function () { if (!self.stopped) self._emit('state', 'idle'); };
  };

  RemoteProvider.prototype.stop = function () {
    this.stopped = true;
    if (this.ws) {
      try { this.ws.send(JSON.stringify({ type: 'stop' })); } catch (e) { /* ignore */ }
      try { this.ws.close(); } catch (e) { /* ignore */ }
      this.ws = null;
    }
    this._emit('state', 'idle');
  };

  IL.captions = IL.captions || {};
  IL.captions.RemoteProvider = RemoteProvider;
  IL.captions.createRemoteProvider = function (url) { return new RemoteProvider(url); };
})(window.InclusiveLayer = window.InclusiveLayer || {});
