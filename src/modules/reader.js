/*!
 * inclusive-layer / modules/reader
 * TTS 朗读：指读（悬停/聚焦）与连读（按 DOM 顺序遍历）。
 * 基于浏览器原生 SpeechSynthesis，无网络、无第三方依赖。
 */
(function (IL) {
  'use strict';

  var dom = IL.dom;

  // 连读时优先遍历的块级 / 交互元素
  var BLOCK_SELECTOR = [
    'p', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'td', 'th',
    'blockquote', 'figcaption', 'dd', 'dt', 'button', 'a', 'label',
    'summary', 'article', 'section', 'figcaption'
  ].join(',');

  function Reader(ctx) {
    this.ctx = ctx;
    this.cfg = ctx.config.reader;
    this.bus = ctx.bus;
    this.i18n = ctx.i18n;

    this.supported = typeof window.speechSynthesis !== 'undefined' &&
      typeof window.SpeechSynthesisUtterance !== 'undefined';

    this.queue = [];
    this.index = 0;
    this.currentEl = null;
    this.state = 'idle';
    this.stopped = true;
    this._lastHoverEl = null;
    this._hoverBound = false;
    this._voices = [];
    this._onVoicesChanged = this._loadVoices.bind(this);

    if (this.supported) this._bindVoices();
  }

  /* ---------- 语音包 ---------- */

  Reader.prototype._bindVoices = function () {
    this._loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = this._onVoicesChanged;
    }
  };

  Reader.prototype._loadVoices = function () {
    this._voices = window.speechSynthesis.getVoices() || [];
  };

  Reader.prototype.voices = function () {
    return this._voices.map(function (v) {
      return { uri: v.voiceURI, name: v.name, lang: v.lang, default: v.default };
    });
  };

  Reader.prototype._resolveVoice = function () {
    var uri = this.cfg.voiceURI;
    if (!uri) return null;
    for (var i = 0; i < this._voices.length; i++) {
      if (this._voices[i].voiceURI === uri) return this._voices[i];
    }
    return null;
  };

  /* ---------- 基础朗读 ---------- */

  Reader.prototype.speak = function (text, onend) {
    if (!this.supported) {
      this.bus.emit('reader:unsupported');
      if (onend) onend();
      return;
    }
    if (!text) { if (onend) onend(); return; }

    var self = this;
    var utter = new window.SpeechSynthesisUtterance(text);
    utter.rate = clamp(this.cfg.rate, 0.5, 2);
    utter.volume = clamp(this.cfg.volume, 0, 1);
    utter.lang = this.ctx.config.lang;
    var voice = this._resolveVoice();
    if (voice) utter.voice = voice;

    utter.onend = function () { if (onend) onend(); };
    utter.onerror = function (e) {
      IL.logger.warn('speech error', e && e.error);
      if (onend) onend();
    };

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  };

  Reader.prototype.readElement = function (el) {
    if (dom.isIgnored(el)) return;
    var text = dom.readableText(el);
    if (!text) return;
    this._highlight(el);
    this.speak(text);
  };

  /* ---------- 连读 ---------- */

  Reader.prototype._collect = function () {
    var nodes = document.querySelectorAll(BLOCK_SELECTOR);
    var list = [];
    Array.prototype.forEach.call(nodes, function (el) {
      if (dom.isIgnored(el) || !dom.isVisible(el)) return;
      var text = dom.readableText(el);
      if (!text) return;
      // 若祖先节点已在队列中，跳过嵌套子节点，避免重复朗读
      var ancestorQueued = list.some(function (item) { return item.contains(el); });
      if (!ancestorQueued) list.push(el);
    });
    return list;
  };

  Reader.prototype.startSequential = function () {
    if (!this.supported) { this.bus.emit('reader:unsupported'); return; }
    this.queue = this._collect();
    this.index = 0;
    this.stopped = false;
    this._setState('speaking');
    this._next();
  };

  Reader.prototype._next = function () {
    var self = this;
    if (this.stopped) return;
    if (this.index >= this.queue.length) { this.stop(); return; }

    var el = this.queue[this.index];
    this.index += 1;
    if (!dom.isVisible(el)) { this._next(); return; }

    var text = dom.readableText(el);
    if (!text) { this._next(); return; }

    this._highlight(el);
    this._scrollIntoView(el);
    this.bus.emit('reader:advance', { index: this.index, total: this.queue.length, text: text });

    this.speak(text, function () {
      if (!self.stopped) self._next();
    });
  };

  Reader.prototype.stop = function () {
    this.stopped = true;
    if (this.supported) window.speechSynthesis.cancel();
    this._clearHighlight();
    this._setState('idle');
  };

  /* ---------- 指读（悬停 / 聚焦） ---------- */

  Reader.prototype.setHoverRead = function (enabled) {
    this.cfg.hoverRead = !!enabled;
    if (enabled && !this._hoverBound) this._bindHover();
  };

  Reader.prototype._bindHover = function () {
    var self = this;
    this._hoverBound = true;
    document.addEventListener('mouseover', this._onHover = function (e) {
      if (!self.cfg.hoverRead) return;
      self._handlePointer(e.target);
    });
    document.addEventListener('focusin', this._onFocus = function (e) {
      if (!self.cfg.hoverRead) return;
      self._handlePointer(e.target);
    });
  };

  Reader.prototype._handlePointer = function (target) {
    var el = target && target.closest ? target.closest(BLOCK_SELECTOR) : null;
    if (!el || dom.isIgnored(el) || !dom.isVisible(el)) return;
    if (el === this._lastHoverEl) return;
    this._lastHoverEl = el;
    this.readElement(el);
    var self = this;
    setTimeout(function () { self._lastHoverEl = null; }, 600);
  };

  /* ---------- 高亮与滚动 ---------- */

  Reader.prototype._highlight = function (el) {
    if (!this.cfg.highlight) return;
    this._clearHighlight();
    this.currentEl = el;
    el.style.outline = '3px solid #1a73e8';
    el.style.outlineOffset = '2px';
    el.style.backgroundColor = 'rgba(26,115,232,0.12)';
  };

  Reader.prototype._clearHighlight = function () {
    if (this.currentEl) {
      this.currentEl.style.outline = '';
      this.currentEl.style.outlineOffset = '';
      this.currentEl.style.backgroundColor = '';
      this.currentEl = null;
    }
  };

  Reader.prototype._scrollIntoView = function (el) {
    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* older browsers */ }
  };

  /* ---------- 设置 ---------- */

  Reader.prototype.setRate = function (v) { this.cfg.rate = clamp(Number(v), 0.5, 2); };
  Reader.prototype.setVolume = function (v) { this.cfg.volume = clamp(Number(v), 0, 1); };
  Reader.prototype.setVoice = function (uri) { this.cfg.voiceURI = uri || ''; };

  Reader.prototype._setState = function (state) {
    this.state = state;
    this.bus.emit('reader:state', { state: state });
  };

  Reader.prototype.destroy = function () {
    this.stop();
    if (this.supported) {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    }
    if (this._hoverBound) {
      document.removeEventListener('mouseover', this._onHover);
      document.removeEventListener('focusin', this._onFocus);
    }
  };

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

  IL.modules = IL.modules || {};
  IL.modules.Reader = Reader;
})(window.InclusiveLayer = window.InclusiveLayer || {});
