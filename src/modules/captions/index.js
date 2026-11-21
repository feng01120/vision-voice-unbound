/*!
 * inclusive-layer / modules/captions
 * 实时字幕控制器：浮层渲染、Provider 生命周期、说话人、字形变换、导出。
 */
(function (IL) {
  'use strict';

  var SIZES = ['sm', 'md', 'lg', 'xl'];
  var MAX_ENTRIES = 2000;

  function Captions(ctx, registry) {
    this.ctx = ctx;
    this.cfg = ctx.config.captions;
    this.bus = ctx.bus;
    this.i18n = ctx.i18n;
    this.registry = registry;
    this.shadow = ctx.shadowRoot;

    this.provider = null;
    this._boundProvider = null;
    this._handlers = [];
    this.running = false;

    this.entries = [];
    this.speakerNames = {};
    this.lastSpeaker = '';

    this._el = null;
    this._list = null;
    this._empty = null;
    this._notice = null;
    this._sr = null;
    this._interimNode = null;
    this._zhHinted = false;
    this._drag = null;
  }

  /* ================= DOM ================= */

  Captions.prototype.attach = function () {
    if (this._el) return;
    var self = this;
    var el = document.createElement('div');
    el.className = 'il-cap';
    el.dataset.position = this.cfg.position;
    el.dataset.size = this.cfg.fontSize;
    el.dataset.mode = this.cfg.displayMode;
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', this.i18n.t('group.captions'));

    var bar = document.createElement('div');
    bar.className = 'il-cap-bar';

    var drag = document.createElement('button');
    drag.type = 'button';
    drag.className = 'il-cap-drag';
    drag.textContent = '⠿';
    drag.title = '拖动字幕';
    drag.setAttribute('aria-label', '拖动字幕');
    if (this.cfg.draggable) drag.addEventListener('pointerdown', function (e) { self._startDrag(e); });
    bar.appendChild(drag);

    [
      { act: 'copy', key: 'captions.copy' },
      { act: 'export', key: 'captions.export' },
      { act: 'clear', key: 'captions.clear' },
      { act: 'stop', key: 'captions.stop' }
    ].forEach(function (a) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'il-cap-btn';
      btn.textContent = self.i18n.t(a.key);
      btn.dataset.act = a.act;
      btn.addEventListener('click', function () { self._onAction(a.act); });
      bar.appendChild(btn);
    });

    var notice = document.createElement('div');
    notice.className = 'il-cap-notice';
    notice.hidden = true;

    var list = document.createElement('div');
    list.className = 'il-cap-list';

    var empty = document.createElement('div');
    empty.className = 'il-cap-empty';
    empty.textContent = this.i18n.t('captions.empty');

    var sr = document.createElement('div');
    sr.className = 'il-sr-only';
    sr.setAttribute('aria-live', 'polite');
    sr.setAttribute('aria-atomic', 'true');

    el.appendChild(bar);
    el.appendChild(notice);
    el.appendChild(list);
    el.appendChild(empty);
    el.appendChild(sr);
    this.shadow.appendChild(el);

    this._el = el;
    this._list = list;
    this._empty = empty;
    this._notice = notice;
    this._sr = sr;
  };

  Captions.prototype.refreshChrome = function () {
    if (!this._el) return;
    this._el.dataset.position = this.cfg.position;
    this._el.dataset.size = this.cfg.fontSize;
    this._el.dataset.mode = this.cfg.displayMode;
    if (this.cfg.displayMode === 'latest') this._renderAll();
  };

  /* ================= 生命周期 ================= */

  Captions.prototype.start = function () {
    if (this.running) return;
    this.attach();

    var provider = this.registry.resolve(this.cfg.provider);
    if (!provider) {
      this._showNotice(this.i18n.t('captions.unsupported'));
      this._emitState(false, 'unsupported');
      return;
    }

    this.provider = provider;
    this._bindProvider(provider);
    this.running = true;
    this._setRunningUI(true);
    this._empty.hidden = false;
    this._clearInterim();
    this._emitState(true);

    try {
      provider.start({
        lang: this.cfg.lang || this.ctx.config.lang || 'zh-CN',
        interim: this.cfg.showInterim,
        source: this.cfg.audioSource
      });
    } catch (e) {
      this._onError({ message: (e && e.message) || 'start-failed' });
    }
  };

  Captions.prototype.stop = function () {
    this._unbindProvider();
    if (this.provider) {
      try { this.provider.stop(); } catch (e) { IL.logger.warn('provider stop', e); }
    }
    this.provider = null;
    this.running = false;
    this._clearInterim();
    this._setRunningUI(false);
    this._emitState(false);
  };

  Captions.prototype._bindProvider = function (provider) {
    var self = this;
    this._unbindProvider();
    this._boundProvider = provider;

    this._addHandler(provider, 'partial', function (p) { self._renderInterim(p.text, p.speaker); });
    this._addHandler(provider, 'final', function (f) { self._renderFinal(f.text, f.speaker); });
    this._addHandler(provider, 'error', function (e) { self._onError(e); });
    this._addHandler(provider, 'state', function (s) { self._onProviderState(s); });
  };

  Captions.prototype._addHandler = function (provider, evt, fn) {
    provider.on(evt, fn);
    this._handlers.push({ provider: provider, evt: evt, fn: fn });
  };

  Captions.prototype._unbindProvider = function () {
    var provider = this._boundProvider;
    if (!provider) return;
    this._handlers.forEach(function (h) {
      try { h.provider.off(h.evt, h.fn); } catch (e) { /* ignore */ }
    });
    this._handlers = [];
    this._boundProvider = null;
  };

  Captions.prototype._onProviderState = function (state) {
    if (state === 'error' || state === 'idle') {
      if (!this.running) return;
      this.running = false;
      this._setRunningUI(false);
      this._emitState(false, state);
    }
  };

  /* ================= 渲染 ================= */

  Captions.prototype._transform = function (text) {
    var t = this.cfg.transform;
    if (!t || t === 'none') return { text: text };
    var api = IL.captions.transforms;
    if (!api.has(t)) {
      this._hintZhPack();
      return { text: text };
    }
    return api.apply(t, text);
  };

  Captions.prototype._hintZhPack = function () {
    if (this._zhHinted) return;
    this._zhHinted = true;
    var self = this;
    this._showNotice(this.i18n.t('captions.zhPackMissing'), this.i18n.t('captions.zhPackMissing'), function () {
      if (!IL.loadZhPack) return;
      IL.loadZhPack().then(function () {
        self._zhHinted = false;
        self._hideNotice();
        self._renderAll();
        self.bus.emit('toast', { message: self.i18n.t('toast.zhLoaded') });
      }).catch(function () {
        self.bus.emit('toast', { message: self.i18n.t('captions.zhPackFailed') });
      });
    });
  };

  Captions.prototype._renderFinal = function (text, speaker) {
    if (!text) return;
    if (!this._el) this.attach();
    // 有些服务会把同一句重复推送，短时间内同文同人只记一次
    var last = this.entries[this.entries.length - 1];
    if (last && last.text === text && last.speaker === (speaker || '') && Date.now() - last.t < 1500) return;
    var result = this._transform(text);
    var entry = {
      text: result.text,
      ruby: result.ruby || null,
      speaker: speaker || '',
      t: Date.now()
    };
    this.entries.push(entry);
    if (this.entries.length > MAX_ENTRIES) this.entries.shift();

    this._clearInterim();
    this._appendEntry(entry, result);
    this._updateSr(entry);
    this._hideEmpty();
    this._setRunningUI(true);

    if (this.cfg.displayMode === 'latest') {
      this._list.innerHTML = '';
      this._appendEntry(entry, result);
    } else {
      this._trimDom();
      this._list.scrollTop = this._list.scrollHeight;
    }
  };

  Captions.prototype._appendEntry = function (entry, result) {
    var self = this;
    var line = document.createElement('div');
    line.className = 'il-cap-final';
    if (entry.speaker) line.dataset.speaker = entry.speaker;

    if (entry.speaker && this.cfg.speakers) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'il-cap-speaker spk' + hashIndex(entry.speaker, 6);
      chip.textContent = this._speakerName(entry.speaker);
      chip.title = this.i18n.t('captions.renameSpeaker');
      if (entry.speaker === this.lastSpeaker) chip.classList.add('is-repeat');
      chip.addEventListener('click', function () { self._renameSpeaker(entry.speaker); });
      line.appendChild(chip);
      this.lastSpeaker = entry.speaker;
    }

    var body = document.createElement('span');
    body.className = 'il-cap-text';
    renderText(body, result || { text: entry.text, ruby: entry.ruby });
    line.appendChild(body);
    this._list.appendChild(line);
  };

  Captions.prototype._renderInterim = function (text, speaker) {
    if (!text) return;
    if (this.cfg.showInterim === false) return;
    if (!this._el) this.attach();
    this._hideEmpty();

    var result = this._transform(text);
    var node = this._interimNode;
    if (!node) {
      node = document.createElement('div');
      node.className = 'il-cap-interim';
      this._list.appendChild(node);
      this._interimNode = node;
    }
    node.textContent = '';
    if (speaker && this.cfg.speakers) {
      var chip = document.createElement('span');
      chip.className = 'il-cap-speaker spk' + hashIndex(speaker, 6);
      chip.textContent = this._speakerName(speaker);
      node.appendChild(chip);
    }
    var body = document.createElement('span');
    body.className = 'il-cap-text';
    renderText(body, result);
    node.appendChild(body);

    if (this.cfg.displayMode === 'latest') this._list.scrollTop = 0;
    else this._list.scrollTop = this._list.scrollHeight;
  };

  Captions.prototype._clearInterim = function () {
    if (this._interimNode) {
      if (this._interimNode.parentNode) this._interimNode.parentNode.removeChild(this._interimNode);
      this._interimNode = null;
    }
  };

  Captions.prototype._trimDom = function () {
    var finals = this._list.querySelectorAll('.il-cap-final');
    var max = Math.max(1, Number(this.cfg.maxLines) || 20);
    while (finals.length > max) {
      finals[0].parentNode.removeChild(finals[0]);
      finals = this._list.querySelectorAll('.il-cap-final');
    }
  };

  Captions.prototype._renderAll = function () {
    if (!this._list) return;
    var self = this;
    this._list.innerHTML = '';
    this._interimNode = null;
    this.lastSpeaker = '';
    var shown = this.entries;
    if (this.cfg.displayMode === 'latest') shown = this.entries.slice(-1);
    else shown = this.entries.slice(-Math.max(1, Number(this.cfg.maxLines) || 20));

    shown.forEach(function (entry) {
      self._appendEntry(entry, { text: entry.text, ruby: entry.ruby });
    });
    if (this.entries.length) this._hideEmpty();
  };

  Captions.prototype._updateSr = function (entry) {
    if (!this._sr) return;
    var name = entry.speaker ? this._speakerName(entry.speaker) + '：' : '';
    this._sr.textContent = name + entry.text;
  };

  Captions.prototype._speakerName = function (id) {
    if (!id) return this.i18n.t('captions.speakerUnknown');
    return this.speakerNames[id] || id;
  };

  Captions.prototype._renameSpeaker = function (id) {
    var current = this._speakerName(id);
    var next = window.prompt(this.i18n.t('captions.renameSpeaker'), current);
    if (next == null) return;
    next = String(next).trim();
    if (!next) return;
    this.speakerNames[id] = next;
    this._renderAll();
  };

  /* ================= 工具动作 ================= */

  Captions.prototype._onAction = function (act) {
    if (act === 'copy') this.copy();
    else if (act === 'export') this.exportTranscript();
    else if (act === 'clear') this.clear();
    else if (act === 'stop') this.stop();
  };

  Captions.prototype._hideEmpty = function () {
    if (this._empty) this._empty.hidden = true;
  };

  Captions.prototype._showEmpty = function () {
    if (this._empty) {
      this._empty.hidden = false;
      this._empty.textContent = this.i18n.t('captions.empty');
      this._empty.classList.remove('is-notice');
    }
  };

  Captions.prototype._showNotice = function (msg, actionLabel, action) {
    if (!this._el) return;
    this._notice.hidden = false;
    this._notice.textContent = '';
    var span = document.createElement('span');
    span.textContent = msg;
    this._notice.appendChild(span);
    if (actionLabel && action) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'il-cap-btn';
      btn.textContent = actionLabel;
      btn.addEventListener('click', action);
      this._notice.appendChild(btn);
    }
  };

  Captions.prototype._hideNotice = function () {
    if (this._notice) { this._notice.hidden = true; this._notice.textContent = ''; }
  };

  Captions.prototype.clear = function () {
    this.entries = [];
    this.speakerNames = {};
    this.lastSpeaker = '';
    this._clearInterim();
    if (this._list) this._list.innerHTML = '';
    if (this._sr) this._sr.textContent = '';
    this._showEmpty();
    this._hideNotice();
    this.bus.emit('toast', { message: this.i18n.t('toast.cleared') });
  };

  Captions.prototype._plainLines = function () {
    var self = this;
    return this.entries.map(function (e) {
      return (e.speaker ? '[' + self._speakerName(e.speaker) + '] ' : '') + e.text;
    });
  };

  Captions.prototype.copy = function () {
    var text = this._plainLines().join('\n');
    var self = this;
    copyText(text).then(function () {
      self.bus.emit('toast', { message: self.i18n.t('toast.copied') });
    }).catch(function () {
      self.bus.emit('toast', { message: self.i18n.t('toast.copied') });
    });
  };

  Captions.prototype.exportTranscript = function () {
    var fmt = (this.cfg.exportFormat || 'txt').toLowerCase();
    var content, ext, mime = 'text/plain;charset=utf-8';
    var stamp = stampOf(new Date());

    if (fmt === 'srt') { content = this._toSrt(); ext = 'srt'; mime = 'application/x-subrip'; }
    else if (fmt === 'vtt') { content = this._toVtt(); ext = 'vtt'; mime = 'text/vtt'; }
    else if (fmt === 'md') {
      content = '# 字幕记录\n\n' + this.entries.map(function (e, i) {
        return '**' + (e.speaker || '—') + '**（' + timeOf(e.t) + '）：' + e.text;
      }, this).join('\n\n');
      ext = 'md';
    } else {
      content = this._plainLines().join('\n');
      ext = 'txt';
    }

    download(content, 'captions-' + stamp + '.' + ext, mime);
    this.bus.emit('toast', { message: this.i18n.t('toast.exported') });
  };

  Captions.prototype._toSrt = function () {
    var self = this;
    if (!this.entries.length) return '';
    var start = this.entries[0].t;
    return this.entries.map(function (e, i) {
      var from = e.t - start;
      var to = (i + 1 < self.entries.length ? self.entries[i + 1].t - start : from + 4000);
      if (to <= from) to = from + 1000; // 连续同时间戳也要有合法时长
      return (i + 1) + '\n' + srtTime(from) + ' --> ' + srtTime(to) + '\n' +
        (e.speaker ? self._speakerName(e.speaker) + '：' : '') + e.text + '\n';
    }).join('\n');
  };

  Captions.prototype._toVtt = function () {
    var self = this;
    if (!this.entries.length) return 'WEBVTT\n';
    var start = this.entries[0].t;
    var body = this.entries.map(function (e, i) {
      var from = e.t - start;
      var to = (i + 1 < self.entries.length ? self.entries[i + 1].t - start : from + 4000);
      if (to <= from) to = from + 1000; // 连续同时间戳也要有合法时长
      return vttTime(from) + ' --> ' + vttTime(to) + '\n' +
        (e.speaker ? self._speakerName(e.speaker) + '：' : '') + e.text + '\n';
    }).join('\n');
    return 'WEBVTT\n\n' + body;
  };

  Captions.prototype._emitState = function (running, reason) {
    this.bus.emit('captions:state', { running: running, reason: reason || '', provider: this.provider ? this.provider.id : '' });
  };

  Captions.prototype._setRunningUI = function (running) {
    if (this._el) this._el.classList.toggle('is-running', running);
    if (running) this._hideEmpty();
  };

  Captions.prototype._onError = function (err) {
    var code = (err && err.message) || 'unknown';
    var msg;
    if (code === 'no-microphone') msg = this.i18n.t('captions.noMicrophone');
    else if (code === 'sherpa-url-missing') msg = this.i18n.t('captions.sherpaNoUrl');
    else if (code === 'ws-reconnecting') msg = this.i18n.t('captions.reconnecting');
    else if (code === 'unsupported') msg = this.i18n.t('captions.unsupported');
    else msg = this.i18n.t('captions.error', { message: code });

    this._showNotice(msg);
    IL.logger.warn('captions error', code);
  };

  /* ================= 拖拽 ================= */

  Captions.prototype._startDrag = function (e) {
    if (!this._el || !this.cfg.draggable) return;
    e.preventDefault();
    var self = this;
    var rect = this._el.getBoundingClientRect();
    var offsetX = e.clientX - rect.left;
    var offsetY = e.clientY - rect.top;

    this._el.style.left = rect.left + 'px';
    this._el.style.top = rect.top + 'px';
    this._el.style.bottom = 'auto';
    this._el.style.right = 'auto';
    this._el.style.transform = 'none';

    var move = function (ev) {
      var maxX = window.innerWidth - self._el.offsetWidth - 8;
      var maxY = window.innerHeight - self._el.offsetHeight - 8;
      self._el.style.left = Math.max(8, Math.min(maxX, ev.clientX - offsetX)) + 'px';
      self._el.style.top = Math.max(8, Math.min(maxY, ev.clientY - offsetY)) + 'px';
    };
    var up = function () {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      self._drag = null;
    };
    this._drag = { move: move, up: up };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  };

  Captions.prototype.destroy = function () {
    this.stop();
    if (this._drag) {
      document.removeEventListener('pointermove', this._drag.move);
      document.removeEventListener('pointerup', this._drag.up);
      this._drag = null;
    }
    if (this._el && this._el.parentNode) this._el.parentNode.removeChild(this._el);
    this._el = this._list = this._empty = this._notice = this._sr = null;
    this.entries = [];
  };

  /* ================= 工具函数 ================= */

  function renderText(el, result) {
    el.textContent = '';
    if (!result || !result.ruby || !result.ruby.length) {
      el.textContent = (result && result.text) || '';
      return;
    }
    result.ruby.forEach(function (item) {
      if (!item.py) {
        el.appendChild(document.createTextNode(item.ch));
        return;
      }
      var ruby = document.createElement('ruby');
      ruby.appendChild(document.createTextNode(item.ch));
      var rt = document.createElement('rt');
      rt.textContent = item.py;
      ruby.appendChild(rt);
      el.appendChild(ruby);
    });
  }

  function hashIndex(str, mod) {
    var h = 0;
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 9973;
    return h % mod;
  }

  function pad(n, len) { n = String(n); while (n.length < len) n = '0' + n; return n; }

  function srtTime(ms) {
    var h = Math.floor(ms / 3600000);
    var m = Math.floor((ms % 3600000) / 60000);
    var s = Math.floor((ms % 60000) / 1000);
    var f = ms % 1000;
    return pad(h, 2) + ':' + pad(m, 2) + ':' + pad(s, 2) + ',' + pad(f, 3);
  }

  function vttTime(ms) {
    return srtTime(ms).replace(',', '.');
  }

  function stampOf(d) {
    return d.getFullYear() + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2) + '-' +
      pad(d.getHours(), 2) + pad(d.getMinutes(), 2);
  }

  function timeOf(t) {
    var d = new Date(t);
    return pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2) + ':' + pad(d.getSeconds(), 2);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy failed')); }
      catch (e) { reject(e); }
      ta.remove();
    });
  }

  function download(content, filename, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  IL.modules = IL.modules || {};
  IL.modules.Captions = Captions;
})(window.InclusiveLayer = window.InclusiveLayer || {});
