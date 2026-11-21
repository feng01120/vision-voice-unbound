/*!
 * inclusive-layer / captions/sherpa-ws
 * 本地 / 私有流式 ASR 服务接入（WebSocket + PCM16 单声道）。
 *
 * 协议：
 *   客户端 -> {"type":"config","lang":"zh-CN","sampleRate":16000,"format":"pcm16"}  + 二进制 PCM 帧
 *   服务端 -> {"type":"ready"} / {"type":"partial","text":...,"speaker":...}
 *            / {"type":"final","text":...,"speaker":...} / {"type":"error","message":...}
 *
 * 连接断开时按指数退避重连（可配置），重连成功后重新开始采集。
 */
(function (IL) {
  'use strict';

  function SherpaProvider(ctx) {
    this.ctx = ctx;
    this.id = 'sherpa-ws';
    this.label = '本地 sherpa 服务';
    this.handlers = {};
    this.ws = null;
    this.capture = null;
    this.stopped = true;
    this.retries = 0;
    this.timer = null;
    this._opts = null;
    this._startedAt = 0;
  }

  SherpaProvider.prototype.supported = function () {
    var c = this.ctx.config.sherpa || {};
    return !!c.url && typeof window.WebSocket !== 'undefined' &&
      !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  };

  SherpaProvider.prototype.on = function (evt, cb) {
    (this.handlers[evt] = this.handlers[evt] || []).push(cb);
    return this;
  };

  SherpaProvider.prototype.off = function (evt, cb) {
    if (!this.handlers[evt]) return;
    this.handlers[evt] = this.handlers[evt].filter(function (h) { return h !== cb; });
  };

  SherpaProvider.prototype._emit = function (evt, payload) {
    (this.handlers[evt] || []).slice().forEach(function (cb) {
      try { cb(payload); } catch (e) { IL.logger.error('sherpa emit', evt, e); }
    });
  };

  SherpaProvider.prototype.start = function (opts) {
    var c = this.ctx.config.sherpa || {};
    if (!c.url) {
      this._emit('error', { message: 'sherpa-url-missing' });
      this._emit('state', 'error');
      return;
    }
    this.stop(true);
    this._opts = opts || {};
    this.stopped = false;
    this.retries = 0;
    this._connect();
  };

  SherpaProvider.prototype._connect = function () {
    var self = this;
    var cfg = this.ctx.config.sherpa || {};
    var ws;
    try {
      ws = new window.WebSocket(cfg.url);
    } catch (e) {
      this._emit('error', { message: 'ws-invalid-url' });
      this._emit('state', 'error');
      return;
    }
    ws.binaryType = 'arraybuffer';
    this.ws = ws;

    ws.onopen = function () {
      if (self.stopped) { try { ws.close(); } catch (e) { /* ignore */ } return; }
      self.retries = 0;
      self._startedAt = Date.now();
      try {
        ws.send(JSON.stringify({
          type: 'config',
          lang: (self._opts && self._opts.lang) || self.ctx.config.lang || 'zh-CN',
          sampleRate: Number(cfg.sampleRate) || 16000,
          format: 'pcm16',
          channels: 1
        }));
      } catch (e) { /* ignore */ }
      self._emit('state', 'running');
      self._startCapture();
    };

    ws.onmessage = function (ev) {
      var msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (msg.type === 'partial') self._emit('partial', { text: msg.text || '', speaker: msg.speaker || '' });
      else if (msg.type === 'final') self._emit('final', { text: msg.text || '', speaker: msg.speaker || '' });
      else if (msg.type === 'error') {
        // 服务端拒绝/识别失败时先释放麦克风，避免“看着报错、其实还在录”
        self._stopCapture();
        self._emit('error', { message: msg.message || 'asr-error' });
        self._emit('state', 'error');
      } else if (msg.type === 'ready') IL.logger.debug('sherpa ready');
    };

    ws.onerror = function () {
      // 具体错误由 onclose 统一处理，避免重复提示
      IL.logger.warn('sherpa ws error');
    };

    ws.onclose = function () {
      self._stopCapture();
      if (self.stopped) return;
      var max = Number(cfg.maxRetries) || 0;
      if (cfg.reconnect !== false && self.retries < max) {
        var delay = Math.min(8000, 500 * Math.pow(2, self.retries));
        self.retries += 1;
        if (self.retries === 1) self._emit('error', { message: 'ws-reconnecting' });
        else self._emit('state', 'reconnecting');
        self.timer = setTimeout(function () {
          self.timer = null;
          if (!self.stopped) self._connect();
        }, delay);
        return;
      }
      self.stopped = true;
      self._emit('error', { message: 'ws-closed' });
      self._emit('state', 'error');
    };
  };

  SherpaProvider.prototype._startCapture = function () {
    var self = this;
    var cfg = this.ctx.config.sherpa || {};
    var opts = this._opts || {};
    if (opts.capture === 'none') return; // 由外部推送音频

    IL.captions.audio.mic().then(function (stream) {
      if (self.stopped) {
        try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { /* ignore */ }
        return;
      }
      var capture;
      try {
        capture = IL.captions.audio.create(stream, {
          sampleRate: Number(cfg.sampleRate) || 16000,
          chunkMs: 100,
          onFrame: function (buf) {
            if (self.ws && self.ws.readyState === 1) {
              try { self.ws.send(buf); } catch (e) { /* ignore */ }
            }
          }
        });
      } catch (e) {
        try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e2) { /* ignore */ }
        self._emit('error', { message: 'audio-init-failed' });
        self._emit('state', 'error');
        return;
      }
      self.capture = capture;
      var started = capture.start();
      if (started && started.catch) started.catch(function (e) {
        self._stopCapture();
        self._emit('error', { message: (e && e.message) || 'audio-init-failed' });
        self._emit('state', 'error');
      });
    }).catch(function (err) {
      var name = err && err.name;
      self._stopCapture();
      self._emit('error', { message: name === 'NotAllowedError' ? 'no-microphone' : 'mic-error' });
      self._emit('state', 'error');
    });
  };

  SherpaProvider.prototype._stopCapture = function () {
    if (this.capture) {
      try { this.capture.stop(); } catch (e) { /* ignore */ }
      this.capture = null;
    }
  };

  SherpaProvider.prototype.stop = function (silent) {
    this.stopped = true;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    this._stopCapture();
    if (this.ws) {
      try { this.ws.close(); } catch (e) { /* ignore */ }
      this.ws = null;
    }
    if (!silent) this._emit('state', 'idle');
  };

  IL.captions = IL.captions || {};
  IL.captions.SherpaProvider = SherpaProvider;
})(window.InclusiveLayer = window.InclusiveLayer || {});
