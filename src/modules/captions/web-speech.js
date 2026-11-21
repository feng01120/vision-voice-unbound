/*!
 * inclusive-layer / captions/web-speech
 * 内置 Provider：浏览器 Web Speech 识别（webkitSpeechRecognition / SpeechRecognition）。
 *
 * 边界（详见 docs/asr-guide.md）：
 * - 仅采集默认麦克风输入，无法抓取系统音频或视频音轨；
 * - 无说话人分离；识别质量受浏览器厂商与网络影响；
 * - Firefox Android 不支持；Safari iOS 后台标签页行为不稳定。
 */
(function (IL) {
  'use strict';

  function WebSpeechProvider() {
    this.id = 'web-speech';
    this.label = 'Web Speech（浏览器内置）';
    this.recognition = null;
    this.stopped = true;
    this.handlers = {};
    this._restartTimer = null;
  }

  WebSpeechProvider.prototype.supported = function () {
    return typeof window.SpeechRecognition !== 'undefined' ||
      typeof window.webkitSpeechRecognition !== 'undefined';
  };

  WebSpeechProvider.prototype.on = function (event, cb) {
    (this.handlers[event] = this.handlers[event] || []).push(cb);
    return this;
  };

  WebSpeechProvider.prototype.off = function (event, cb) {
    if (!this.handlers[event]) return;
    this.handlers[event] = this.handlers[event].filter(function (h) { return h !== cb; });
  };

  WebSpeechProvider.prototype._emit = function (event, payload) {
    (this.handlers[event] || []).slice().forEach(function (cb) {
      try { cb(payload); } catch (e) { IL.logger.error('provider emit', event, e); }
    });
  };

  WebSpeechProvider.prototype.start = function (opts) {
    var Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) { this._emit('error', { message: 'unsupported' }); return; }

    this.stop();
    var rec = new Ctor();
    rec.lang = (opts && opts.lang) || 'zh-CN';
    rec.continuous = true;
    rec.interimResults = !(opts && opts.interim === false);
    rec.maxAlternatives = 1;

    var self = this;

    rec.onresult = function (event) {
      var interim = '';
      for (var i = event.resultIndex; i < event.results.length; i++) {
        var result = event.results[i];
        var text = result[0] ? result[0].transcript : '';
        if (result.isFinal) {
          if (text.trim()) self._emit('final', { text: text.trim(), speaker: '' });
        } else {
          interim += text;
        }
      }
      if (interim) self._emit('partial', { text: interim, speaker: '' });
    };

    rec.onerror = function (event) {
      var message = event && event.error ? event.error : 'unknown';
      if (message === 'not-allowed' || message === 'service-not-allowed') {
        self._emit('error', { message: 'no-microphone' });
      } else {
        self._emit('error', { message: message });
      }
      self._emit('state', 'error');
    };

    rec.onend = function () {
      // continuous 模式下部分浏览器会在静音后自动结束；未主动停止则自动重启续上
      if (!self.stopped) {
        self._restartTimer = setTimeout(function () {
          if (!self.stopped) { try { rec.start(); } catch (e) { /* ignore */ } }
        }, 200);
      }
    };

    this.recognition = rec;
    this.stopped = false;
    this._emit('state', 'running');
    try { rec.start(); } catch (e) { this._emit('error', { message: e && e.message }); }
  };

  WebSpeechProvider.prototype.stop = function () {
    this.stopped = true;
    if (this._restartTimer) { clearTimeout(this._restartTimer); this._restartTimer = null; }
    if (this.recognition) {
      try { this.recognition.abort(); } catch (e) { /* ignore */ }
      this.recognition = null;
    }
    this._emit('state', 'idle');
  };

  IL.captions = IL.captions || {};
  IL.captions.WebSpeechProvider = WebSpeechProvider;
})(window.InclusiveLayer = window.InclusiveLayer || {});
