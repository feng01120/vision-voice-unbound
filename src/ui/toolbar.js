/*!
 * inclusive-layer / ui/toolbar
 * 工具条：入口按钮 + 分组面板。入口优先复用宿主页面已有按钮，否则在 Shadow 内生成悬浮入口。
 */
(function (IL) {
  'use strict';

  var w = IL.ui.widgets;

  function Toolbar(ctx, controllers) {
    this.ctx = ctx;
    this.bus = ctx.bus;
    this.i18n = ctx.i18n;
    this.c = controllers;
    this.panel = null;
    this.open = false;
    this._existingEntry = null;
    this._floatEntry = null;
    this._onKey = this._onKey.bind(this);
  }

  Toolbar.prototype.init = function () {
    this._bindExistingEntry();
    if (!this._existingEntry) this._createFloatEntry();
    this._buildPanel();
    document.addEventListener('keydown', this._onKey);
  };

  /* ---------- 入口 ---------- */

  Toolbar.prototype._bindExistingEntry = function () {
    var sel = this.ctx.config.entrySelector;
    var el = sel && document.querySelector(sel);
    if (el) {
      this._existingEntry = el;
      var self = this;
      el.addEventListener('click', function (e) { e.preventDefault(); self.toggle(); });
    }
  };

  Toolbar.prototype._createFloatEntry = function () {
    var btn = w.button(this.i18n.t('entry.label'), this.toggle.bind(this), { title: this.i18n.t('app.title') });
    btn.className = 'il-float-entry';
    btn.setAttribute('aria-haspopup', 'dialog');
    this.ctx.shadowRoot.appendChild(btn);
    this._floatEntry = btn;
  };

  /* ---------- 面板 ---------- */

  Toolbar.prototype._buildPanel = function () {
    var panel = w.h('div', 'il-panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', this.i18n.t('app.title'));
    panel.hidden = true;

    panel.appendChild(this._buildReaderGroup());
    panel.appendChild(this._buildVisualGroup());
    panel.appendChild(this._buildCaptionsGroup());
    panel.appendChild(this._buildHelpGroup());

    this.ctx.shadowRoot.appendChild(panel);
    this.panel = panel;
  };

  Toolbar.prototype._section = function (title) {
    var sec = w.h('section', 'il-section');
    var h = w.h('h2', 'il-section-title', title);
    sec.appendChild(h);
    return sec;
  };

  /* 朗读组 */
  Toolbar.prototype._buildReaderGroup = function () {
    var self = this;
    var sec = this._section(this.i18n.t('group.read'));
    var reader = this.c.reader;

    sec.appendChild(w.button(this.i18n.t('reader.start'), function () { reader.startSequential(); }));
    sec.appendChild(w.button(this.i18n.t('reader.stop'), function () { reader.stop(); }));

    sec.appendChild(w.toggle(this.i18n.t('reader.hover'), reader.cfg.hoverRead, function (v) {
      reader.setHoverRead(v);
    }));

    sec.appendChild(w.range(this.i18n.t('reader.rate'), 0.5, 2, 0.1, reader.cfg.rate, function (v) {
      reader.setRate(v);
    }));
    sec.appendChild(w.range(this.i18n.t('reader.volume'), 0, 1, 0.1, reader.cfg.volume, function (v) {
      reader.setVolume(v);
    }));

    // 语音下拉：默认项 + 系统语音包
    var voiceWrap = w.h('div', 'il-field');
    var voiceLabel = w.h('span', 'il-field-label', this.i18n.t('reader.voice'));
    var voiceSel = document.createElement('select');
    var def = document.createElement('option');
    def.value = ''; def.textContent = this.i18n.t('reader.voiceDefault');
    voiceSel.appendChild(def);
    voiceSel.addEventListener('change', function () { reader.setVoice(voiceSel.value); });
    voiceWrap.appendChild(voiceLabel);
    voiceWrap.appendChild(voiceSel);
    sec.appendChild(voiceWrap);

    // 语音包异步就绪后回填
    setTimeout(function () {
      reader.voices().forEach(function (v) {
        var o = document.createElement('option');
        o.value = v.uri; o.textContent = v.name + ' (' + v.lang + ')';
        voiceSel.appendChild(o);
      });
    }, 300);

    if (!reader.supported) {
      sec.appendChild(w.h('p', 'il-notice', this.i18n.t('captions.unsupported')));
    }
    return sec;
  };

  /* 视觉组 */
  Toolbar.prototype._buildVisualGroup = function () {
    var self = this;
    var sec = this._section(this.i18n.t('group.visual'));
    var visual = this.c.visual;

    var zoomRow = w.h('div', 'il-row');
    zoomRow.appendChild(w.button(this.i18n.t('visual.zoomOut'), function () { visual.setZoom(visual.cfg.zoom - 0.1); }));
    zoomRow.appendChild(w.button(this.i18n.t('visual.zoomIn'), function () { visual.setZoom(visual.cfg.zoom + 0.1); }));
    sec.appendChild(zoomRow);

    var themeOptions = ['default', 'contrast', 'dark', 'yellow', 'grayscale'].map(function (k) {
      return { value: k, label: self_i18n(self.i18n, k) };
    });
    sec.appendChild(w.select(this.i18n.t('visual.theme'), themeOptions, visual.cfg.theme, function (v) {
      visual.setTheme(v);
    }));

    sec.appendChild(w.range(this.i18n.t('visual.lineHeight'), 1.4, 2.2, 0.1, visual.cfg.lineHeight, function (v) {
      visual.setLineHeight(v);
    }));

    sec.appendChild(w.toggle(this.i18n.t('visual.crosshair'), visual.cfg.crosshair, function (v) {
      visual.setCrosshair(v);
    }));
    sec.appendChild(w.toggle(this.i18n.t('visual.largeCursor'), visual.cfg.largeCursor, function (v) {
      visual.setLargeCursor(v);
    }));
    sec.appendChild(w.toggle(this.i18n.t('visual.readingMode'), visual.cfg.readingMode, function (v) {
      visual.setReadingMode(v);
    }));

    return sec;
  };

  /* 字幕组 */
  Toolbar.prototype._buildCaptionsGroup = function () {
    var sec = this._section(this.i18n.t('group.captions'));
    var captions = this.c.captions;

    var startBtn = w.button(this.i18n.t('captions.start'), function () { captions.start(); });
    var stopBtn = w.button(this.i18n.t('captions.stop'), function () { captions.stop(); });
    var row = w.h('div', 'il-row');
    row.appendChild(startBtn);
    row.appendChild(stopBtn);
    sec.appendChild(row);

    sec.appendChild(w.button(this.i18n.t('captions.clear'), function () { captions.clear(); }));
    sec.appendChild(w.button(this.i18n.t('captions.copy'), function () { captions._copyHistory(); }));
    sec.appendChild(w.button(this.i18n.t('captions.export'), function () { captions._exportHistory(); }));

    var hint = w.h('p', 'il-notice', this.i18n.t('captions.empty'));
    sec.appendChild(hint);
    return sec;
  };

  /* 帮助组 */
  Toolbar.prototype._buildHelpGroup = function () {
    var sec = this._section(this.i18n.t('group.help'));
    sec.appendChild(w.h('p', 'il-help-text', this.i18n.t('help.text')));

    var row = w.h('div', 'il-row');
    row.appendChild(w.button(this.i18n.t('common.reset'), function () {
      self_resetAll(this);
    }.bind(this)));
    row.appendChild(w.button(this.i18n.t('common.close'), this.closePanel.bind(this)));
    sec.appendChild(row);
    return sec;
  };

  /* ---------- 开合 ---------- */

  Toolbar.prototype.openPanel = function () {
    this.open = true;
    if (this.panel) this.panel.hidden = false;
    this.bus.emit('toolbar:open', true);
  };

  Toolbar.prototype.closePanel = function () {
    this.open = false;
    if (this.panel) this.panel.hidden = true;
    this.bus.emit('toolbar:open', false);
  };

  Toolbar.prototype.toggle = function () {
    this.open ? this.closePanel() : this.openPanel();
  };

  Toolbar.prototype._onKey = function (e) {
    if (e.key === 'Escape') this.closePanel();
  };

  Toolbar.prototype.destroy = function () {
    document.removeEventListener('keydown', this._onKey);
    if (this._floatEntry && this._floatEntry.parentNode) this._floatEntry.parentNode.removeChild(this._floatEntry);
    if (this.panel && this.panel.parentNode) this.panel.parentNode.removeChild(this.panel);
  };

  function self_i18n(i18n, key) {
    return i18n.t('visual.theme.' + key);
  }

  function self_resetAll(toolbar) {
    var c = toolbar.c;
    c.reader.stop();
    c.visual.reset();
    c.captions.stop();
    toolbar.ctx.store.clear();
    toolbar.bus.emit('reset');
  }

  IL.ui = IL.ui || {};
  IL.ui.Toolbar = Toolbar;
})(window.InclusiveLayer = window.InclusiveLayer || {});
