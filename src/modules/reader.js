/*!
 * inclusive-layer / modules/reader
 * TTS 朗读：连读（按 DOM 顺序遍历，长文本按句切分）、指读、朗读选中。
 */
(function (IL) {
  'use strict';

  var dom = IL.dom;

  // 只收集承载正文的块级 / 交互元素；不收集 article/section 等容器，避免整段重复朗读
  var BLOCK_SELECTOR = [
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'li', 'blockquote', 'figcaption',
    'dd', 'dt', 'td', 'th', 'summary', 'label', 'button', 'a'
  ].join(',');

  var SENTENCE_RE = /[^。！？!?；;…\n]+[。！？!?；;…\n]?/g;

  function Reader(ctx) {
    this.ctx = ctx;
    this.cfg = ctx.config.reader;
    this.bus = ctx.bus;
    this.i18n = ctx.i18n;

    this.supported = typeof window.speechSynthesis !== 'undefined' &&
      typeof window.SpeechSynthesisUtterance !== 'undefined';

    this.queue = [];
    this.index = 0;
    this.state = 'idle';
    this.stopped = true;
    this.currentEl = null;
    this._chunks = [];
    this._chunkIndex = 0;
    this._utter = null;
    this._origStyle = null;
    this._lastHoverEl = null;
    this._hoverBound = false;
    this._voices = [];
    this._onVoicesChanged = this._loadVoices.bind(this);
    this._warnedNoVoice = false;
    this._bigEl = null;
    this._currentText = '';
    this._wordMap = null;
    this._wordStyleCleanup = null;
    this._currentItem = null;
    this._chunkCursor = 0;
    this._scopeInfo = null;

    if (this.supported) {
      this._bindVoices();
      this._bindWordHighlightStyle();
    }
  }

  Reader.prototype._bindWordHighlightStyle = function () {
    if (typeof CSS === 'undefined' || !CSS.highlights || typeof window.Highlight === 'undefined') return;
    this._wordStyleCleanup = dom.injectHostStyle(
      'il-reader-word',
      '::highlight(il-word){background-color:#ffd54a;color:#111;}'
    );
  };

  /* ---------- 语音包 ---------- */

  Reader.prototype._bindVoices = function () {
    this._loadVoices();
    var synth = window.speechSynthesis;
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', this._onVoicesChanged);
    } else {
      synth.onvoiceschanged = this._onVoicesChanged;
    }
  };

  Reader.prototype._loadVoices = function () {
    try { this._voices = window.speechSynthesis.getVoices() || []; } catch (e) { this._voices = []; }
    if (this.bus) this.bus.emit('reader:voices', this.voices());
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

  Reader.prototype._checkVoice = function () {
    if (this._warnedNoVoice) return;
    var want = (this.ctx.config.lang || 'zh').slice(0, 2);
    if (want !== 'zh') return;
    var hasZh = this._voices.some(function (v) { return /^zh/i.test(v.lang); });
    if (!hasZh && this._voices.length > 0) {
      this._warnedNoVoice = true;
      this.bus.emit('toast', { message: this.i18n.t('reader.noVoice') });
    }
  };

  /* ---------- 基础朗读 ---------- */

  Reader.prototype._speakChunk = function (text, onend, meta) {
    if (!this.supported || !text) { if (onend) onend(); return; }
    var self = this;
    this._currentText = text;
    if (this.cfg.bigText) this._showBigText(text);
    this._clearWordHighlight();
    this._wordMap = meta && meta.el ? this._prepareWordHighlight(meta.el, meta.source, meta.offset, text) : null;

    var utter = new window.SpeechSynthesisUtterance(text);
    utter.rate = clamp(this.cfg.rate, 0.5, 2);
    utter.volume = clamp(this.cfg.volume, 0, 1);
    utter.lang = this.ctx.config.lang;
    var voice = this._resolveVoice();
    if (voice) utter.voice = voice;

    utter.onboundary = function (e) {
      if (self._wordMap && typeof e.charIndex === 'number') {
        self._highlightWordAt(e.charIndex);
      }
    };
    utter.onend = function () { self._clearWordHighlight(); if (onend) onend(); };
    utter.onerror = function (e) {
      var err = e && e.error;
      // interrupted / canceled 属于主动停止，不当作错误
      if (err && err !== 'interrupted' && err !== 'canceled') IL.logger.warn('speech error', err);
      self._clearWordHighlight();
      if (onend) onend();
    };

    // 保留引用，规避部分浏览器因 utterance 被回收而中断朗读
    this._utter = utter;
    window.speechSynthesis.speak(utter);
    if (self.state === 'speaking') this._checkVoice();
  };

  /** 单段文字按句切分，规避浏览器单条朗读长度限制；切出的 chunk 必须是原文的连续片段 */
  Reader.prototype._split = function (text) {
    if (!this.cfg.chunk) return [text];
    var max = Math.max(40, Number(this.cfg.maxChunk) || 160);
    var re = new RegExp(SENTENCE_RE.source, 'g');
    var parts = [];
    var last = 0;
    var m;
    while ((m = re.exec(text)) !== null) {
      if (!m[0].trim()) {
        if (m.index === re.lastIndex) re.lastIndex += 1;
        continue;
      }
      parts.push(text.slice(last, m.index + m[0].length));
      last = m.index + m[0].length;
    }
    if (last < text.length) parts.push(text.slice(last));
    if (!parts.length) parts.push(text);

    var chunks = [];
    var buf = '';
    parts.forEach(function (part) {
      if (!part.trim()) return;
      if (buf && (buf.length + part.length) > max) { chunks.push(buf); buf = part; }
      else buf += part;
    });
    if (buf.trim()) chunks.push(buf);
    return chunks.length ? chunks : [text];
  };

  Reader.prototype.readText = function (text) {
    if (!this.supported) { this.bus.emit('reader:unsupported'); return; }
    text = (text || '').trim();
    if (!text) return;
    var chunks = this._split(text);
    var self = this;
    this.stopped = false;
    this._currentItem = null;
    this._chunkCursor = 0;
    this._setState('speaking');
    this._speakChunk(chunks[0], function next() {
      chunks.shift();
      if (!self.stopped && chunks.length) self._speakChunk(chunks[0], next);
      else if (!self.stopped) self.stop();
    });
  };

  Reader.prototype.readElement = function (el) {
    if (!el || dom.isIgnored(el)) return;
    var text = dom.readableText(el);
    if (!text) return;
    this._highlight(el);
    this.readText(text);
  };

  Reader.prototype.readSelection = function () {
    var sel = window.getSelection ? window.getSelection().toString().trim() : '';
    if (!sel) { this.bus.emit('toast', { message: this.i18n.t('reader.empty') }); return; }
    this.readText(sel);
  };

  /* ---------- 连读 ---------- */

  Reader.prototype._collect = function () {
    var rootEl = document.body;
    if (this.cfg.mainContentOnly !== false && IL.content) {
      var main = IL.content.findMain(true);
      rootEl = main.el || rootEl;
      this._scopeInfo = main;
    } else {
      this._scopeInfo = { el: rootEl, detected: false, length: 0, reason: 'page' };
    }

    var nodes = (rootEl || document).querySelectorAll(BLOCK_SELECTOR);
    var list = [];
    var seen = Object.create(null);

    Array.prototype.forEach.call(nodes, function (el) {
      if (dom.isIgnored(el)) return;
      // 导航、页头、页脚、侧栏不进入连读队列，即使正文识别回退到整页
      if (IL.content && IL.content.isSiteChrome(el)) return;
      if (this.cfg.skipHidden !== false && !dom.isVisible(el)) return;

      // 链接与按钮只读短文本，避免把整块导航读成一段
      if ((el.tagName === 'A' || el.tagName === 'BUTTON') && el.textContent.trim().length > 40) return;

      var text = dom.readableText(el);
      if (!text) return;
      // 父元素若与子元素文本完全一致（单纯的包裹层），只保留最内层
      var inner = el.querySelector && el.querySelector(BLOCK_SELECTOR);
      if (inner) {
        var innerText = dom.readableText(inner);
        if (innerText && innerText.length >= text.length) return;
      }
      if (seen[text]) return;
      seen[text] = true;
      list.push({ el: el, text: text });
    }, this);

    return list;
  };

  Reader.prototype.startSequential = function () {
    if (!this.supported) { this.bus.emit('reader:unsupported'); return; }
    var list = this._collect();
    if (!list.length) { this.bus.emit('toast', { message: this.i18n.t('reader.empty') }); return; }
    this.queue = list;
    this.index = 0;
    this.stopped = false;
    this._setState('speaking');
    this.bus.emit('reader:scope', {
      detected: !!(this._scopeInfo && this._scopeInfo.detected),
      length: this._scopeInfo ? this._scopeInfo.length : 0,
      reason: this._scopeInfo ? this._scopeInfo.reason : '',
      count: list.length
    });
    this._next();
  };

  Reader.prototype._next = function () {
    var self = this;
    if (this.stopped) return;
    if (this.index >= this.queue.length) { this.stop(); return; }

    var item = this.queue[this.index];
    this.index += 1;
    // SPA 换页后旧节点已脱离文档，继续读会把已消失的内容念出来
    if (item.el && !document.contains(item.el)) { this._next(); return; }
    if (this.cfg.skipHidden !== false && !dom.isVisible(item.el)) { this._next(); return; }

    this._highlight(item.el);
    this._scrollIfNeeded(item.el);
    this.bus.emit('reader:advance', { index: this.index, total: this.queue.length, text: item.text });
    this._emitState('speaking');

    this._chunks = this._split(item.text);
    this._chunkIndex = 0;
    this._currentItem = item;
    this._chunkCursor = 0;
    this._speakNextChunk();
  };

  Reader.prototype._speakNextChunk = function () {
    var self = this;
    if (this.stopped) return;
    // 当前条目在朗读途中被 SPA 移除：丢弃剩余 chunk，跳到下一个仍存在的条目
    if (this._currentItem && this._currentItem.el && !document.contains(this._currentItem.el)) {
      this._next();
      return;
    }
    if (this._chunkIndex >= this._chunks.length) { this._next(); return; }
    var chunk = this._chunks[this._chunkIndex];
    this._chunkIndex += 1;

    var meta = null;
    if (this._currentItem && this._currentItem.el) {
      var at = this._currentItem.text.indexOf(chunk, this._chunkCursor);
      if (at < 0) at = this._currentItem.text.indexOf(chunk);
      if (at >= 0) this._chunkCursor = at + chunk.length;
      meta = { el: this._currentItem.el, source: this._currentItem.text, offset: at };
    }
    this._speakChunk(chunk, function () {
      if (!self.stopped) self._speakNextChunk();
    }, meta);
  };

  Reader.prototype.prev = function () {
    if (!this.queue.length) return;
    this.index = Math.max(0, this.index - 2);
    this.stopped = false;
    window.speechSynthesis.cancel();
    this._next();
  };

  Reader.prototype.next = function () {
    if (!this.queue.length) return;
    window.speechSynthesis.cancel();
    this.stopped = false;
    this._next();
  };

  Reader.prototype.pause = function () {
    if (!this.supported || this.state !== 'speaking') return;
    try { window.speechSynthesis.pause(); } catch (e) { /* ignore */ }
    this._setState('paused');
  };

  Reader.prototype.resume = function () {
    if (!this.supported || this.state !== 'paused') return;
    try { window.speechSynthesis.resume(); } catch (e) { /* ignore */ }
    this._setState('speaking');
  };

  Reader.prototype.stop = function () {
    this.stopped = true;
    this._chunks = [];
    this._chunkIndex = 0;
    this._utter = null;
    this._currentItem = null;
    this._chunkCursor = 0;
    this._currentText = '';
    this._clearWordHighlight();
    this._hideBigText();
    if (this.supported) { try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
    this._clearHighlight();
    this._setState('idle');
  };

  /* ---------- 词级高亮（CSS Custom Highlight API） ---------- */

  Reader.prototype._prepareWordHighlight = function (el, source, offset, chunk) {
    if (!el || !source || !chunk) return null;
    if (!document.contains(el)) return null;
    if (typeof CSS === 'undefined' || !CSS.highlights ||
        typeof window.Highlight === 'undefined' || typeof window.Range === 'undefined') return null;
    // readableText 会优先取 aria-label/title，此时无法可靠对应到文本节点
    if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title')) return null;

    var map = buildTextMap(el);
    if (!map) return null;
    // 不要求 map.text 与 readableText 完全一致：innerText 与 textContent 在块级边界
    // 可能相差空白。只要 chunk 能在标准化文本里找到，就按实际位置建 Range。
    var start = typeof offset === 'number' && offset >= 0 ? offset : -1;
    if (start < 0 || map.text.slice(start, start + chunk.length) !== chunk) {
      start = map.text.indexOf(chunk);
    }
    if (start < 0) return null;

    var words = segmentWords(chunk, this.ctx.config.lang);
    var ranges = [];
    var segments = [];
    for (var i = 0; i < words.length; i++) {
      var s = start + words[i].start;
      var e = start + words[i].end;
      if (e > map.normMap.length) continue;
      var rawS = map.normMap[s];
      var rawE = map.normMap[e - 1];
      if (rawS == null || rawE == null) continue;
      var a = map.rawMap[rawS];
      var b = map.rawMap[rawE];
      if (!a || !b) continue;
      try {
        var r = new window.Range();
        r.setStart(a.node, a.offset);
        r.setEnd(b.node, b.offset + 1);
        ranges.push(r);
        segments.push({ start: words[i].start, end: words[i].end });
      } catch (err) { /* 单个词失败不影响整段 */ }
    }
    return ranges.length ? { ranges: ranges, segments: segments } : null;
  };

  Reader.prototype._highlightWordAt = function (charIndex) {
    if (!this._wordMap || !this._wordMap.ranges.length) return;
    var segments = this._wordMap.segments;
    var pick = -1;
    for (var i = 0; i < segments.length; i++) {
      if (charIndex >= segments[i].start && charIndex < segments[i].end) { pick = i; break; }
    }
    if (pick < 0) {
      for (var j = 0; j < segments.length; j++) {
        if (segments[j].start >= charIndex) { pick = j; break; }
      }
    }
    if (pick < 0 || !this._wordMap.ranges[pick]) return;
    try {
      CSS.highlights.set('il-word', new window.Highlight(this._wordMap.ranges[pick]));
    } catch (e) { /* 浏览器实现差异，退回元素高亮 */ }
  };

  Reader.prototype._clearWordHighlight = function () {
    this._wordMap = null;
    try {
      if (typeof CSS !== 'undefined' && CSS.highlights) CSS.highlights.delete('il-word');
    } catch (e) { /* ignore */ }
  };

  /* ---------- 大字幕 ---------- */

  Reader.prototype._ensureBigText = function () {
    if (this._bigEl && this._bigEl.parentNode) return this._bigEl;
    var el = document.createElement('div');
    el.className = 'il-bigtext';
    el.setAttribute('aria-hidden', 'true');
    el.hidden = true;
    el.style.fontSize = clamp(this.cfg.bigTextSize, 20, 56) + 'px';
    this.ctx.shadowRoot.appendChild(el);
    this._bigEl = el;
    return el;
  };

  Reader.prototype._showBigText = function (text) {
    if (!text) return;
    var el = this._ensureBigText();
    el.textContent = text;
    el.style.fontSize = clamp(this.cfg.bigTextSize, 20, 56) + 'px';
    el.hidden = false;
  };

  Reader.prototype._hideBigText = function () {
    if (this._bigEl) {
      this._bigEl.hidden = true;
      this._bigEl.textContent = '';
    }
  };

  Reader.prototype.setBigText = function (on) {
    this.cfg.bigText = !!on;
    if (!on) this._hideBigText();
    else if (this._currentText && (this.state === 'speaking' || this.state === 'paused')) {
      this._showBigText(this._currentText);
    }
  };

  Reader.prototype.setBigTextSize = function (v) {
    this.cfg.bigTextSize = clamp(Number(v), 20, 56);
    if (this._bigEl) this._bigEl.style.fontSize = this.cfg.bigTextSize + 'px';
  };

  Reader.prototype.setMainContentOnly = function (on) {
    this.cfg.mainContentOnly = !!on;
  };

  Reader.prototype.getScope = function () {
    if (IL.content) return IL.content.describe();
    return { detected: false, length: 0, tag: 'body', reason: 'page' };
  };

  /* ---------- 指读（悬停 / 聚焦） ---------- */

  Reader.prototype.setHoverRead = function (enabled) {
    this.cfg.hoverRead = !!enabled;
    if (enabled && !this._hoverBound) this._bindHover();
  };

  Reader.prototype._bindHover = function () {
    var self = this;
    this._hoverBound = true;
    this._onHover = function (e) {
      if (!self.cfg.hoverRead) return;
      // 忽略插件自身 UI 内的移动（composedPath 可穿透 Shadow）
      var path = e.composedPath ? e.composedPath() : [e.target];
      if (path.some(function (n) { return n && n.id === IL.dom.HOST_ID; })) return;
      self._handlePointer(e.target);
    };
    this._onFocus = function (e) {
      if (!self.cfg.hoverRead) return;
      self._handlePointer(e.target);
    };
    document.addEventListener('mouseover', this._onHover, { passive: true });
    document.addEventListener('focusin', this._onFocus);
  };

  Reader.prototype._handlePointer = function (target) {
    var el = target && target.closest ? target.closest(BLOCK_SELECTOR) : null;
    if (!el || dom.isIgnored(el) || !dom.isVisible(el)) return;
    if (el === this._lastHoverEl) return;
    this._lastHoverEl = el;
    this.readElement(el);
    var self = this;
    setTimeout(function () { self._lastHoverEl = null; }, 800);
  };

  /* ---------- 高亮与滚动 ---------- */

  Reader.prototype._highlight = function (el) {
    if (!this.cfg.highlight) return;
    this._clearHighlight();
    this.currentEl = el;
    // 记录原内联样式，退出时精确还魂，避免把站点自身样式清成空值
    this._origStyle = {
      outline: el.style.outline,
      outlineOffset: el.style.outlineOffset,
      backgroundColor: el.style.backgroundColor
    };
    el.style.outline = '3px solid #1a73e8';
    el.style.outlineOffset = '2px';
    el.style.backgroundColor = 'rgba(26,115,232,0.12)';
  };

  Reader.prototype._clearHighlight = function () {
    if (this.currentEl && this._origStyle) {
      this.currentEl.style.outline = this._origStyle.outline;
      this.currentEl.style.outlineOffset = this._origStyle.outlineOffset;
      this.currentEl.style.backgroundColor = this._origStyle.backgroundColor;
    }
    this.currentEl = null;
    this._origStyle = null;
  };

  Reader.prototype._scrollIfNeeded = function (el) {
    var rect = el.getBoundingClientRect();
    var vh = window.innerHeight || 800;
    if (rect.top >= 0 && rect.bottom <= vh) return;
    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* 旧浏览器 */ }
  };

  /* ---------- 设置与状态 ---------- */

  Reader.prototype.setRate = function (v) { this.cfg.rate = clamp(Number(v), 0.5, 2); };
  Reader.prototype.setVolume = function (v) { this.cfg.volume = clamp(Number(v), 0, 1); };
  Reader.prototype.setVoice = function (uri) { this.cfg.voiceURI = uri || ''; };

  Reader.prototype._setState = function (state) {
    this.state = state;
    this._emitState(state);
  };

  Reader.prototype._emitState = function (state) {
    this.bus.emit('reader:state', {
      state: state,
      index: this.index,
      total: this.queue.length
    });
  };

  Reader.prototype.destroy = function () {
    this.stop();
    if (this.supported) {
      var synth = window.speechSynthesis;
      if (typeof synth.removeEventListener === 'function') synth.removeEventListener('voiceschanged', this._onVoicesChanged);
      else synth.onvoiceschanged = null;
      try { synth.cancel(); } catch (e) { /* ignore */ }
    }
    if (this._hoverBound) {
      document.removeEventListener('mouseover', this._onHover);
      document.removeEventListener('focusin', this._onFocus);
    }
    this._clearWordHighlight();
    this._hideBigText();
    if (this._bigEl && this._bigEl.parentNode) this._bigEl.parentNode.removeChild(this._bigEl);
    this._bigEl = null;
    if (this._wordStyleCleanup) { this._wordStyleCleanup(); this._wordStyleCleanup = null; }
    this.queue = [];
  };

  /* ---------- 文本节点映射 ---------- */

  function buildTextMap(el) {
    if (!el || !document.createTreeWalker || !window.NodeFilter) return null;
    var walker = document.createTreeWalker(el, window.NodeFilter.SHOW_TEXT, null, false);
    var raw = '';
    var rawMap = [];
    var node;
    while ((node = walker.nextNode())) {
      var value = node.nodeValue || '';
      for (var i = 0; i < value.length; i++) rawMap.push({ node: node, offset: i });
      raw += value;
    }
    if (!raw.length) return null;

    var text = '';
    var normMap = [];
    var pendingSpace = false;
    for (var j = 0; j < raw.length; j++) {
      var ch = raw.charAt(j);
      if (/\s/.test(ch)) {
        if (text.length) pendingSpace = true;
        continue;
      }
      if (pendingSpace) {
        text += ' ';
        normMap.push(j);
        pendingSpace = false;
      }
      text += ch;
      normMap.push(j);
    }
    return { text: text, normMap: normMap, rawMap: rawMap };
  }

  function segmentWords(text, lang) {
    var out = [];
    if (!text) return out;
    try {
      if (typeof Intl !== 'undefined' && Intl.Segmenter) {
        var seg = new Intl.Segmenter(lang || 'zh', { granularity: 'word' });
        var arr = Array.from(seg.segment(text));
        arr.forEach(function (s) {
          if (s.segment && s.segment.trim()) out.push({ start: s.index, end: s.index + s.segment.length });
        });
        if (out.length) return out;
      }
    } catch (e) { out = []; }
    var re = /[\u3400-\u9FFF\uF900-\uFAFF\u3040-\u30FF]|[A-Za-z0-9]+(?:['’\-][A-Za-z0-9]+)*/g;
    var m;
    while ((m = re.exec(text))) out.push({ start: m.index, end: m.index + m[0].length });
    return out;
  }

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

  IL.modules = IL.modules || {};
  IL.modules.Reader = Reader;
})(window.InclusiveLayer = window.InclusiveLayer || {});
