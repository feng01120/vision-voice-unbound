/*!
 * inclusive-layer / modules/captions
 * 实时字幕控制器：管理浮层、Provider 生命周期、临时/落定文本渲染与导出。
 */
(function (IL) {
  'use strict';

  var SIZE_ORDER = ['sm', 'md', 'lg', 'xl'];

  function Captions(ctx, registry) {
    this.ctx = ctx;
    this.cfg = ctx.config.captions;
    this.bus = ctx.bus;
    this.i18n = ctx.i18n;
    this.registry = registry;
    this.shadow = ctx.shadowRoot;

    this.provider = null;
    this.running = false;
    this.history = [];
    this._el = null;
    this._list = null;
    this._empty = null;
    this._interimNode = null;
    this._bound = false;
  }

  /* ---------- DOM ---------- */

  Captions.prototype.attach = function () {
    if (this._el) return;
    var el = document.createElement('div');
    el.className = 'il-cap';
    el.dataset.position = this.cfg.position;
    el.dataset.size = this.cfg.fontSize;
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', this.i18n.t('group.captions'));

    var bar = document.createElement('div');
    bar.className = 'il-cap-bar';

    var self = this;
    var actions = [
      { act: 'position', label: this.i18n.t('captions.position') },
      { act: 'fontsize', label: this.i18n.t('captions.fontSize') },
      { act: 'copy', label: this.i18n.t('captions.copy') },
      { act: 'export', label: this.i18n.t('captions.export') },
      { act: 'clear', label: this.i18n.t('captions.clear') }
    ];
    actions.forEach(function (a) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'il-cap-btn';
      btn.textContent = a.label;
      btn.setAttribute('data-act', a.act);
      btn.addEventListener('click', function () { self._onAction(a.act); });
      bar.appendChild(btn);
    });

    var list = document.createElement('div');
    list.className = 'il-cap-list';
    list.setAttribute('aria-live', 'polite');

    var empty = document.createElement('div');
    empty.className = 'il-cap-empty';
    empty.textContent = this.i18n.t('captions.empty');

    el.appendChild(bar);
    el.appendChild(list);
    el.appendChild(empty);
    this.shadow.appendChild(el);

    this._el = el;
    this._list = list;
    this._empty = empty;
  };

  /* ---------- 生命周期 ---------- */

  Captions.prototype.start = function () {
    if (this.running) return;
    this.attach();

    var provider = this.registry.resolve(this.cfg.provider);
    if (!provider) {
      this._showNotice(this.i18n.t('captions.unsupported'));
      this.bus.emit('captions:state', { running: false, reason: 'unsupported' });
      return;
    }

    this.provider = provider;
    this._bindProvider();
    this.provider.start({ lang: this.cfg.lang || this.ctx.config.lang, interim: this.cfg.showInterim });
    this.running = true;
    this._setRunningUI(true);
    this.bus.emit('captions:state', { running: true });
  };

  Captions.prototype.stop = function () {
    if (this.provider) this.provider.stop();
    this.running = false;
    if (this._interimNode) this._interimNode.remove();
    this._interimNode = null;
    this._setRunningUI(false);
    this.bus.emit('captions:state', { running: false });
  };

  Captions.prototype._bindProvider = function () {
    var self = this;
    this.provider.on('partial', function (p) { self._renderInterim(p.text, p.speaker); });
    this.provider.on('final', function (f) { self._renderFinal(f.text, f.speaker); });
    this.provider.on('error', function (err) { self._onError(err); });
    this.provider.on('state', function (state) {
      if (state === 'error') self._setRunningUI(false);
    });
  };

  /* ---------- 渲染 ---------- */

  Captions.prototype._renderInterim = function (text, speaker) {
    if (!text) return;
    this._hideNotice();
    if (!this._interimNode) {
      this._interimNode = document.createElement('div');
      this._interimNode.className = 'il-cap-interim';
      this._list.appendChild(this._interimNode);
    }
    this._interimNode.textContent = this._format(speaker, text);
  };

  Captions.prototype._renderFinal = function (text, speaker) {
    if (!text) return;
    this.history.push(text);
    if (this.history.length > this.cfg.maxLines) this.history.shift();

    var line = document.createElement('div');
    line.className = 'il-cap-final';
    line.textContent = this._format(speaker, text);
    this._list.appendChild(line);

    while (this._list.querySelectorAll('.il-cap-final').length > this.cfg.maxLines) {
      this._list.removeChild(this._list.querySelector('.il-cap-final'));
    }
    this._list.scrollTop = this._list.scrollHeight;
  };

  Captions.prototype._format = function (speaker, text) {
    return speaker ? '[' + speaker + '] ' + text : text;
  };

  Captions.prototype._onError = function (err) {
    var key = err && err.message === 'no-microphone' ? 'captions.noMicrophone' : 'captions.error';
    var msg = this.i18n.t(key, { message: (err && err.message) || '' });
    this._showNotice(msg);
    IL.logger.warn('captions error', err);
  };

  Captions.prototype._showNotice = function (msg) {
    this._ensureEmpty();
    this._empty.textContent = msg;
    this._empty.classList.add('is-notice');
  };

  Captions.prototype._hideNotice = function () {
    if (this._empty) this._empty.classList.remove('is-notice');
  };

  Captions.prototype._ensureEmpty = function () {
    if (!this._empty) {
      this._empty = document.createElement('div');
      this._empty.className = 'il-cap-empty';
      this._el.appendChild(this._empty);
    }
  };

  /* ---------- 工具动作 ---------- */

  Captions.prototype._onAction = function (act) {
    if (act === 'position') {
      this.cfg.position = this.cfg.position === 'bottom' ? 'top' : 'bottom';
      this._el.dataset.position = this.cfg.position;
    } else if (act === 'fontsize') {
      var idx = SIZE_ORDER.indexOf(this.cfg.fontSize);
      this.cfg.fontSize = SIZE_ORDER[(idx + 1) % SIZE_ORDER.length];
      this._el.dataset.size = this.cfg.fontSize;
    } else if (act === 'copy') {
      this._copyHistory();
    } else if (act === 'export') {
      this._exportHistory();
    } else if (act === 'clear') {
      this.clear();
    }
  };

  Captions.prototype.clear = function () {
    this.history = [];
    if (this._list) this._list.innerHTML = '';
    if (this._interimNode) { this._interimNode = null; }
    this._showNotice(this.i18n.t('captions.empty'));
    this.bus.emit('toast', { message: this.i18n.t('toast.cleared') });
  };

  Captions.prototype._copyHistory = function () {
    var text = this.history.join('\n');
    var self = this;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else { fallback(); }

    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ }
      ta.remove();
    }
    function done() { self.bus.emit('toast', { message: self.i18n.t('toast.copied') }); }
  };

  Captions.prototype._exportHistory = function () {
    var text = this.history.join('\n');
    var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    a.href = url;
    a.download = 'captions-' + stamp + '.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    this.bus.emit('toast', { message: this.i18n.t('toast.exported') });
  };

  /* ---------- 状态 UI ---------- */

  Captions.prototype._setRunningUI = function (running) {
    if (!this._el) return;
    this._el.classList.toggle('is-running', running);
  };

  Captions.prototype.destroy = function () {
    this.stop();
    if (this._el && this._el.parentNode) this._el.parentNode.removeChild(this._el);
    this._el = this._list = this._empty = this._interimNode = null;
  };

  IL.modules = IL.modules || {};
  IL.modules.Captions = Captions;
})(window.InclusiveLayer = window.InclusiveLayer || {});
