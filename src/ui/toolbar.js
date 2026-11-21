/*!
 * inclusive-layer / ui/toolbar
 * 工具条：入口按钮 + 分组面板（常用模式、朗读、视觉、字幕、页面自检、帮助）。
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
    this._closeBtn = null;
    this._progress = null;
    this._auditIssues = null;
    this._shortcuts = null;
    this._onKey = this._onKey.bind(this);
  }

  Toolbar.prototype.init = function () {
    this._bindExistingEntry();
    if (!this._existingEntry) this._createFloatEntry();
    this._buildPanel();
    this._bindShortcuts();
    this._bindBus();
    document.addEventListener('keydown', this._onKey);
  };

  /* ---------- 入口 ---------- */

  Toolbar.prototype._bindExistingEntry = function () {
    var sel = this.ctx.config.entrySelector;
    var el = sel && document.querySelector(sel);
    if (!el) return;
    this._existingEntry = el;
    var self = this;
    el.addEventListener('click', function (e) { e.preventDefault(); self.toggle(); });
    if (!el.hasAttribute('aria-controls')) el.setAttribute('aria-controls', 'il-panel');
    el.setAttribute('aria-expanded', 'false');
    el.setAttribute('aria-haspopup', 'dialog');
  };

  Toolbar.prototype._createFloatEntry = function () {
    var self = this;
    var btn = w.button('', function () { self.toggle(); });
    btn.className = 'il-float-entry';
    btn.setAttribute('aria-label', this.i18n.t('entry.open'));
    btn.setAttribute('aria-controls', 'il-panel');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.appendChild(w.h('span', 'il-float-icon', '◎'));
    btn.appendChild(w.h('span', 'il-float-text', this.i18n.t('entry.label')));
    this.ctx.shadowRoot.appendChild(btn);
    this._floatEntry = btn;
  };

  /* ---------- 面板 ---------- */

  Toolbar.prototype._buildPanel = function () {
    var panel = w.h('div', 'il-panel');
    panel.id = 'il-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', this.i18n.t('app.title'));
    panel.hidden = true;
    this.ctx.shadowRoot.appendChild(panel);
    this.panel = panel;
  };

  Toolbar.prototype.render = function () {
    if (!this.panel) return;
    this.panel.innerHTML = '';
    this._progress = null;
    this._structureEl = null;

    this.panel.appendChild(this._buildHeader());
    this.panel.appendChild(this._buildPresets());
    this.panel.appendChild(this._buildReaderSection());
    this._structureEl = this._buildStructureSection();
    this.panel.appendChild(this._structureEl);
    this.panel.appendChild(this._buildVisualSection());
    this.panel.appendChild(this._buildCaptionsSection());
    this.panel.appendChild(this._buildAuditSection());
    this.panel.appendChild(this._buildHelpSection());
  };

  Toolbar.prototype._buildHeader = function () {
    var self = this;
    var head = w.h('div', 'il-head');
    var text = w.h('div', 'il-head-text');
    text.appendChild(w.h('div', 'il-title', this.i18n.t('app.title')));
    text.appendChild(w.h('div', 'il-subtitle', this.i18n.t('app.subtitle')));
    head.appendChild(text);

    var close = w.button('×', function () { self.closePanel(); }, { ariaLabel: this.i18n.t('common.close') });
    close.className = 'il-close';
    this._closeBtn = close;
    head.appendChild(close);
    return head;
  };

  Toolbar.prototype._buildPresets = function () {
    var self = this;
    var sec = w.section(this.i18n.t('group.presets'), true);
    var chips = w.h('div', 'il-chips');
    IL.modules.presets.list(this.i18n).forEach(function (p) {
      chips.appendChild(w.chip(p.label, self.ctx.currentPreset === p.id, function () {
        IL.modules.presets.apply(p.id, self.ctx, self.c);
        self.ctx.currentPreset = p.id;
        self.render();
        self.bus.emit('toast', { message: self.i18n.t('toast.presetApplied', { name: p.label }) });
      }));
    });
    sec.body.appendChild(chips);
    sec.body.appendChild(w.h('p', 'il-hint', this.i18n.t('preset.hint')));
    return sec.el;
  };

  /* ---------- 朗读 ---------- */

  Toolbar.prototype._buildReaderSection = function () {
    var self = this;
    var sec = w.section(this.i18n.t('group.read'));
    var reader = this.c.reader;

    if (!reader.supported) {
      sec.body.appendChild(w.h('p', 'il-notice', this.i18n.t('reader.unsupported')));
      return sec.el;
    }

    var row1 = w.row([
      w.button(this.i18n.t('reader.start'), function () { reader.startSequential(); }, { variant: 'primary' }),
      w.button(this.i18n.t('reader.pause'), function () { reader.pause(); }),
      w.button(this.i18n.t('reader.resume'), function () { reader.resume(); }),
      w.button(this.i18n.t('reader.stop'), function () { reader.stop(); })
    ]);
    sec.body.appendChild(row1);

    var row2 = w.row([
      w.button('‹ ' + this.i18n.t('reader.prev'), function () { reader.prev(); }),
      w.button(this.i18n.t('reader.next') + ' ›', function () { reader.next(); }),
      w.button(this.i18n.t('reader.selection'), function () { reader.readSelection(); })
    ]);
    sec.body.appendChild(row2);

    this._progress = w.h('p', 'il-progress', '');
    sec.body.appendChild(this._progress);

    this._scopeHint = w.h('p', 'il-hint', '');
    this._updateScopeHint();
    sec.body.appendChild(this._scopeHint);

    sec.body.appendChild(w.toggle(this.i18n.t('reader.mainContent'), reader.cfg.mainContentOnly !== false, function (on) {
      reader.setMainContentOnly(on);
      self._updateScopeHint();
      self.ctx.saveConfig();
    }));

    sec.body.appendChild(w.toggle(this.i18n.t('reader.bigText'), reader.cfg.bigText, function (on) {
      reader.setBigText(on);
      self.ctx.saveConfig();
    }));

    sec.body.appendChild(w.range(this.i18n.t('reader.bigTextSize'), 20, 56, 2, reader.cfg.bigTextSize, function (v) {
      reader.setBigTextSize(v);
      self.ctx.saveConfig();
    }, { integer: true, unit: 'px' }));

    sec.body.appendChild(w.toggle(this.i18n.t('reader.hover'), reader.cfg.hoverRead, function (v) {
      reader.setHoverRead(v);
      self.ctx.saveConfig();
    }));

    sec.body.appendChild(w.range(this.i18n.t('reader.rate'), 0.5, 2, 0.05, reader.cfg.rate, function (v) {
      reader.setRate(v);
      self.ctx.saveConfig();
    }, { digits: 2, unit: '×' }));

    sec.body.appendChild(w.range(this.i18n.t('reader.volume'), 0, 1, 0.05, reader.cfg.volume, function (v) {
      reader.setVolume(v);
      self.ctx.saveConfig();
    }, { digits: 2 }));

    var voiceWrap = w.select(this.i18n.t('reader.voice'), this._voiceOptions(), reader.cfg.voiceURI, function (v) {
      reader.setVoice(v);
      self.ctx.saveConfig();
    });
    voiceWrap.className = 'il-select il-voice';
    sec.body.appendChild(voiceWrap);

    this._voiceHost = voiceWrap;

    return sec.el;
  };

  Toolbar.prototype._voiceOptions = function () {
    var opts = [{ value: '', label: this.i18n.t('reader.voiceDefault') }];
    this.c.reader.voices().forEach(function (v) {
      opts.push({ value: v.uri, label: v.name + '（' + v.lang + '）' });
    });
    return opts;
  };

  Toolbar.prototype._updateScopeHint = function () {
    if (!this._scopeHint) return;
    var scope = this.c.reader.getScope();
    this._scopeHint.textContent = scope.detected
      ? this.i18n.t('reader.scopeMain', { n: scope.length })
      : this.i18n.t('reader.scopePage');
  };

  /** SPA 换页或正文变化后，刷新正文范围提示和页面导航（面板打开时）。 */
  Toolbar.prototype.refreshPageViews = function () {
    this._updateScopeHint();
    if (this.open) this._refreshStructureSection();
  };

  Toolbar.prototype._refreshStructureSection = function () {
    if (!this._structureEl || !this._structureEl.parentNode) return;
    var wasOpen = this._structureEl.open;
    var next = this._buildStructureSection();
    next.open = wasOpen;
    this._structureEl.parentNode.replaceChild(next, this._structureEl);
    this._structureEl = next;
  };

  /* ---------- 页面导航 ---------- */

  Toolbar.prototype._buildStructureSection = function () {
    var self = this;
    var sec = w.section(this.i18n.t('group.structure'), false);
    if (!IL.structure) return sec.el;
    var data = IL.structure.scan();

    var actions = w.h('div', 'il-structure-actions');
    actions.appendChild(w.button(this.i18n.t('structure.refresh'), function () {
      self._refreshStructureSection();
      self._updateScopeHint();
    }, { title: this.i18n.t('structure.refreshHint') }));
    sec.body.appendChild(actions);

    if (!data.headings.length && !data.landmarks.length && !data.links.length) {
      sec.body.appendChild(w.h('p', 'il-notice', this.i18n.t('structure.none')));
      return sec.el;
    }

    sec.body.appendChild(w.h('p', 'il-structure-summary',
      this.i18n.t('structure.summary', { h: data.counts.headings, l: data.counts.landmarks, k: data.counts.links })));

    var main = IL.content ? IL.content.findMain() : null;
    if (data.quick && data.quick.length) {
      var quickWrap = w.h('div', 'il-quick-links');
      quickWrap.appendChild(w.h('span', 'il-quick-label', this.i18n.t('structure.quick')));
      data.quick.forEach(function (item) {
        var q = w.h('button', 'il-quick', item.text);
        q.type = 'button';
        q.addEventListener('click', function () { IL.structure.jump(item.el); });
        quickWrap.appendChild(q);
      });
      sec.body.appendChild(quickWrap);
    }
    if (main && main.detected) {
      sec.body.appendChild(w.row([
        w.button(this.i18n.t('structure.jumpMain'), function () { IL.structure.jump(main.el); })
      ]));
    } else {
      sec.body.appendChild(w.h('p', 'il-hint', this.i18n.t('structure.noMain')));
    }

    if (data.headings.length) {
      var hWrap = w.h('div', 'il-nav-list');
      data.headings.forEach(function (h) {
        var row = w.h('div', 'il-nav-item');
        var jump = w.h('button', 'il-nav-jump');
        jump.type = 'button';
        jump.setAttribute('aria-label', self.i18n.t('structure.jumpTo', { text: h.text }));
        jump.appendChild(w.h('span', 'il-nav-level', h.synthetic ? self.i18n.t('structure.pageLabel') : 'H' + h.level));
        jump.appendChild(w.h('span', 'il-nav-text', h.text));
        jump.addEventListener('click', function () { IL.structure.jump(h.el); });
        row.appendChild(jump);
        var play = w.button('▶', function () { self.c.reader.readElement(h.el); }, {
          ariaLabel: self.i18n.t('structure.play', { text: h.text })
        });
        play.className = 'il-nav-play';
        row.appendChild(play);
        hWrap.appendChild(row);
      });
      sec.body.appendChild(hWrap);
    }

    if (data.landmarks.length) {
      var lm = w.h('div', 'il-landmarks');
      data.landmarks.forEach(function (item) {
        var label = self.i18n.t('structure.landmark.' + item.kind);
        if (item.label && item.label !== label) label += ' · ' + item.label.slice(0, 18);
        var b = w.h('button', 'il-landmark', label);
        b.type = 'button';
        b.addEventListener('click', function () { IL.structure.jump(item.el); });
        lm.appendChild(b);
      });
      sec.body.appendChild(lm);
    }

    if (data.links.length) {
      var det = document.createElement('details');
      det.className = 'il-nav-details';
      var sum = w.h('summary', '', this.i18n.t('structure.links', { n: data.links.length }));
      det.appendChild(sum);
      var list = w.h('div', 'il-link-list');
      data.links.slice(0, 40).forEach(function (item) {
        var b = w.h('button', 'il-link-item', item.text);
        b.type = 'button';
        b.addEventListener('click', function () { IL.structure.jump(item.el); });
        list.appendChild(b);
      });
      det.appendChild(list);
      sec.body.appendChild(det);
    }

    return sec.el;
  };

  /* ---------- 视觉 ---------- */

  Toolbar.prototype._buildVisualSection = function () {
    var self = this;
    var sec = w.section(this.i18n.t('group.visual'));
    var v = this.c.visual;

    sec.body.appendChild(w.select(this.i18n.t('visual.zoomMode'), [
      { value: 'page', label: this.i18n.t('visual.zoomMode.page') },
      { value: 'text', label: this.i18n.t('visual.zoomMode.text') }
    ], v.cfg.zoomMode, function (mode) { v.setZoomMode(mode); }));

    var zoomVal = w.h('span', 'il-zoom-value', this.i18n.t('visual.zoomValue', { n: Math.round(v.cfg.zoom * 100) }));
    var dec = w.button('−', function () { v.setZoom(Math.round((v.cfg.zoom - 0.1) * 10) / 10); self.render(); }, { ariaLabel: this.i18n.t('visual.zoomOut') });
    var inc = w.button('+', function () { v.setZoom(Math.round((v.cfg.zoom + 0.1) * 10) / 10); self.render(); }, { ariaLabel: this.i18n.t('visual.zoomIn') });
    var reset = w.button(this.i18n.t('visual.zoomReset'), function () { v.setZoom(1); self.render(); });
    var zoomRow = w.h('div', 'il-row il-zoom-row');
    zoomRow.appendChild(dec); zoomRow.appendChild(zoomVal); zoomRow.appendChild(inc); zoomRow.appendChild(reset);
    sec.body.appendChild(zoomRow);

    sec.body.appendChild(w.select(this.i18n.t('visual.theme'), [
      { value: 'default', label: this.i18n.t('visual.theme.default') },
      { value: 'contrast', label: this.i18n.t('visual.theme.contrast') },
      { value: 'dark', label: this.i18n.t('visual.theme.dark') },
      { value: 'yellow', label: this.i18n.t('visual.theme.yellow') },
      { value: 'grayscale', label: this.i18n.t('visual.theme.grayscale') }
    ], v.cfg.theme, function (t) { v.setTheme(t); self.ctx.saveConfig(); }));

    sec.body.appendChild(w.toggle(this.i18n.t('visual.textSpacing'), v.cfg.textSpacing, function (on) {
      v.setTextSpacing(on);
      self.render();
      self.ctx.saveConfig();
    }));

    if (v.cfg.textSpacing || v.cfg.dyslexiaFont) {
      sec.body.appendChild(w.range(this.i18n.t('visual.lineHeight'), 1.2, 2.6, 0.05, v.cfg.lineHeight, function (n) { v.setLineHeight(n); }, { digits: 2 }));
      sec.body.appendChild(w.range(this.i18n.t('visual.letterSpacing'), 0, 0.3, 0.01, v.cfg.letterSpacing, function (n) { v.setLetterSpacing(n); }, { digits: 2, unit: 'em' }));
      sec.body.appendChild(w.range(this.i18n.t('visual.wordSpacing'), 0, 0.4, 0.01, v.cfg.wordSpacing, function (n) { v.setWordSpacing(n); }, { digits: 2, unit: 'em' }));
      sec.body.appendChild(w.range(this.i18n.t('visual.paragraphSpacing'), 0, 4, 0.1, v.cfg.paragraphSpacing, function (n) { v.setParagraphSpacing(n); }, { digits: 1, unit: 'em' }));
    }

    var toggles = [
      ['textAlignLeft', 'setTextAlignLeft'],
      ['dyslexiaFont', 'setDyslexiaFont'],
      ['linkHighlight', 'setLinkHighlight'],
      ['hideImages', 'setHideImages'],
      ['pauseAnimations', 'setPauseAnimations'],
      ['readingRuler', 'setReadingRuler'],
      ['crosshair', 'setCrosshair'],
      ['largeCursor', 'setLargeCursor'],
      ['readingMode', 'setReadingMode']
    ];
    toggles.forEach(function (pair) {
      var key = pair[0], setter = pair[1];
      sec.body.appendChild(w.toggle(self.i18n.t('visual.' + key), v.cfg[key], function (on) {
        v[setter](on);
        if (key === 'dyslexiaFont') self.render();
        self.ctx.saveConfig();
      }));
    });

    if (v.cfg.readingRuler) {
      sec.body.appendChild(w.range(this.i18n.t('visual.readingRuler'), 16, 90, 2, v.cfg.rulerHeight, function (n) {
        v.setRulerHeight(n);
      }, { integer: true, unit: 'px' }));
    }

    return sec.el;
  };

  /* ---------- 字幕 ---------- */

  Toolbar.prototype._buildCaptionsSection = function () {
    var self = this;
    var sec = w.section(this.i18n.t('group.captions'));
    var cap = this.c.captions;

    var providerOptions = [
      { value: 'auto', label: this.i18n.t('captions.provider.auto') },
      { value: 'web-speech', label: this.i18n.t('captions.provider.webSpeech') },
      { value: 'sherpa-ws', label: this.i18n.t('captions.provider.sherpa') },
      { value: 'extension', label: this.i18n.t('captions.provider.extension') }
    ];
    var registry = this.ctx.registry;
    providerOptions.forEach(function (opt) {
      if (opt.value === 'auto') return;
      var p = registry.get(opt.value);
      if (!p || (p.supported && !p.supported())) opt.disabled = true;
    });
    registry.list().forEach(function (p) {
      if (['web-speech', 'sherpa-ws', 'extension'].indexOf(p.id) === -1) {
        providerOptions.push({ value: p.id, label: p.label || p.id });
      }
    });

    sec.body.appendChild(w.select(this.i18n.t('captions.provider'), providerOptions, this.ctx.config.captions.provider, function (v) {
      self.ctx.config.captions.provider = v;
      self.ctx.saveConfig();
    }, { unavailable: this.i18n.t('captions.providerUnavailable') }));

    sec.body.appendChild(w.select(this.i18n.t('captions.source'), [
      { value: 'mic', label: this.i18n.t('captions.source.mic') },
      { value: 'external', label: this.i18n.t('captions.source.external') }
    ], this.ctx.config.captions.audioSource, function (v) {
      self.ctx.config.captions.audioSource = v;
      self.ctx.saveConfig();
    }));

    var row = w.row([
      w.button(this.i18n.t('captions.start'), function () { cap.start(); }, { variant: 'primary' }),
      w.button(this.i18n.t('captions.stop'), function () { cap.stop(); })
    ]);
    sec.body.appendChild(row);

    sec.body.appendChild(w.select(this.i18n.t('captions.position'), [
      { value: 'bottom', label: this.i18n.t('captions.position.bottom') },
      { value: 'top', label: this.i18n.t('captions.position.top') }
    ], this.ctx.config.captions.position, function (v) {
      self.ctx.config.captions.position = v; cap.refreshChrome(); self.ctx.saveConfig();
    }));

    sec.body.appendChild(w.select(this.i18n.t('captions.fontSize'), [
      { value: 'sm', label: this.i18n.t('captions.size.sm') },
      { value: 'md', label: this.i18n.t('captions.size.md') },
      { value: 'lg', label: this.i18n.t('captions.size.lg') },
      { value: 'xl', label: this.i18n.t('captions.size.xl') }
    ], this.ctx.config.captions.fontSize, function (v) {
      self.ctx.config.captions.fontSize = v; cap.refreshChrome(); self.ctx.saveConfig();
    }));

    sec.body.appendChild(w.select(this.i18n.t('captions.displayMode'), [
      { value: 'history', label: this.i18n.t('captions.displayMode.history') },
      { value: 'latest', label: this.i18n.t('captions.displayMode.latest') }
    ], this.ctx.config.captions.displayMode, function (v) {
      self.ctx.config.captions.displayMode = v; cap.refreshChrome(); self.ctx.saveConfig();
    }));

    sec.body.appendChild(w.toggle(this.i18n.t('captions.speakers'), this.ctx.config.captions.speakers, function (on) {
      self.ctx.config.captions.speakers = on; cap.refreshChrome(); self.ctx.saveConfig();
    }));

    sec.body.appendChild(w.select(this.i18n.t('captions.transform'), [
      { value: 'none', label: this.i18n.t('captions.transform.none') },
      { value: 's2t', label: this.i18n.t('captions.transform.s2t') },
      { value: 't2s', label: this.i18n.t('captions.transform.t2s') },
      { value: 'pinyin', label: this.i18n.t('captions.transform.pinyin') }
    ], this.ctx.config.captions.transform, function (v) {
      self.ctx.config.captions.transform = v;
      cap.refreshChrome();
      self.ctx.saveConfig();
      if (v !== 'none' && !IL.captions.transforms.has(v) && IL.loadZhPack) {
        IL.loadZhPack().then(function () { cap.refreshChrome(); })
          .catch(function () { /* 提示由字幕模块处理 */ });
      }
    }));

    sec.body.appendChild(w.select(this.i18n.t('captions.exportFormat'), [
      { value: 'txt', label: 'TXT' },
      { value: 'srt', label: 'SRT' },
      { value: 'vtt', label: 'VTT' },
      { value: 'md', label: 'Markdown' }
    ], this.ctx.config.captions.exportFormat, function (v) {
      self.ctx.config.captions.exportFormat = v;
      self.ctx.saveConfig();
    }));

    sec.body.appendChild(w.row([
      w.button(this.i18n.t('captions.copy'), function () { cap.copy(); }),
      w.button(this.i18n.t('captions.export'), function () { cap.exportTranscript(); }),
      w.button(this.i18n.t('captions.clear'), function () { cap.clear(); })
    ]));

    sec.body.appendChild(w.input(this.i18n.t('captions.sherpaUrl'), this.ctx.config.sherpa.url, this.i18n.t('captions.sherpaUrlHint'), function (val) {
      self.ctx.config.sherpa.url = val;
      self.ctx.saveConfig();
    }));

    if (!registry.get('web-speech') || !registry.get('web-speech').supported()) {
      sec.body.appendChild(w.h('p', 'il-hint', this.i18n.t('captions.unsupported')));
    }

    return sec.el;
  };

  /* ---------- 页面自检 ---------- */

  Toolbar.prototype._buildAuditSection = function () {
    var self = this;
    var sec = w.section(this.i18n.t('group.audit'));
    var out = w.h('div', 'il-audit');

    sec.body.appendChild(w.h('p', 'il-hint', this.i18n.t('audit.empty')));
    sec.body.appendChild(w.button(this.i18n.t('audit.run'), function () {
      var issues = IL.modules.audit.run();
      self._auditIssues = issues;
      self._renderAudit(out, issues);
    }));

    sec.body.appendChild(out);
    return sec.el;
  };

  Toolbar.prototype._renderAudit = function (container, issues) {
    var self = this;
    container.innerHTML = '';
    var total = issues.reduce(function (sum, i) { return sum + i.count; }, 0);

    if (!issues.length) {
      container.appendChild(w.h('p', 'il-ok', this.i18n.t('audit.ok')));
      return;
    }

    container.appendChild(w.h('p', 'il-audit-summary', this.i18n.t('audit.summary', { n: issues.length, m: total })));

    var list = w.h('div', 'il-audit-list');
    issues.forEach(function (item) {
      var rowEl = w.h('div', 'il-audit-item');
      var title = w.h('div', 'il-audit-title', self.i18n.t(item.label) + '（' + item.count + '）');
      rowEl.appendChild(title);
      item.samples.forEach(function (s) {
        rowEl.appendChild(w.h('div', 'il-audit-sample', '· ' + s.tag + '  ' + (s.text ? s.text : s.path)));
      });
      list.appendChild(rowEl);
    });
    container.appendChild(list);

    container.appendChild(w.button(this.i18n.t('audit.copy'), function () {
      copyText(IL.modules.audit.toMarkdown(issues, self.i18n));
      self.bus.emit('toast', { message: self.i18n.t('toast.auditCopied') });
    }));
  };

  /* ---------- 帮助 ---------- */

  Toolbar.prototype._buildHelpSection = function () {
    var self = this;
    var sec = w.section(this.i18n.t('group.help'));

    sec.body.appendChild(w.h('p', 'il-help-text', this.i18n.t('help.text')));

    var sc = this.ctx.config.shortcuts;
    sec.body.appendChild(w.toggle(this.i18n.t('help.shortcuts'), sc.enabled, function (on) {
      sc.enabled = on;
      self._bindShortcuts();
      self.ctx.saveConfig();
    }));

    var table = w.h('div', 'il-shortcuts');
    [
      ['open', 'help.shortcut.open', sc.open],
      ['read', 'help.shortcut.read', sc.read],
      ['captions', 'help.shortcut.captions', sc.captions]
    ].forEach(function (item) {
      var rowEl = w.h('div', 'il-shortcut-row');
      rowEl.appendChild(w.h('kbd', 'il-kbd', prettyCombo(item[2])));
      rowEl.appendChild(w.h('span', 'il-shortcut-label', self.i18n.t(item[1])));
      table.appendChild(rowEl);
    });
    sec.body.appendChild(table);

    sec.body.appendChild(w.h('p', 'il-hint', this.i18n.t('help.shareHint')));
    sec.body.appendChild(w.row([
      w.button(this.i18n.t('help.share'), function () { self._copyShareLink(); }),
      w.button(this.i18n.t('help.reset'), function () { self.resetAll(); })
    ]));

    sec.body.appendChild(w.h('p', 'il-version', this.i18n.t('help.version', { v: IL.version })));
    return sec.el;
  };

  Toolbar.prototype._copyShareLink = function () {
    var cfg = this.ctx.config;
    var hash = IL.hash.build({
      preset: this.ctx.currentPreset,
      theme: cfg.visual.theme,
      zoom: cfg.visual.zoom,
      zoomMode: cfg.visual.zoomMode,
      caps: this.c.captions.running,
      size: cfg.captions.fontSize,
      pos: cfg.captions.position,
      transform: cfg.captions.transform,
      display: cfg.captions.displayMode,
      ruler: cfg.visual.readingRuler
    });
    var url = location.href.split('#')[0] + hash;
    copyText(url);
    this.bus.emit('toast', { message: this.i18n.t('toast.shareCopied') });
  };

  /* ---------- 快捷键 / 总线 ---------- */

  Toolbar.prototype._bindShortcuts = function () {
    if (this._shortcuts) this._shortcuts.unbind();
    var self = this;
    this._shortcuts = IL.shortcuts.create(this.ctx.config.shortcuts, {
      open: function () { self.toggle(); },
      read: function () { self.c.reader.state === 'speaking' || self.c.reader.state === 'paused' ? self.c.reader.stop() : self.c.reader.startSequential(); },
      captions: function () { self.c.captions.running ? self.c.captions.stop() : self.c.captions.start(); }
    });
    this._shortcuts.bind();
  };

  Toolbar.prototype._bindBus = function () {
    var self = this;
    this.bus.on('reader:state', function (p) {
      if (!self._progress) return;
      if (p && p.state === 'idle') self._progress.textContent = '';
      else if (p && p.total) self._progress.textContent = self.i18n.t('reader.progress', { index: p.index, total: p.total });
    });
    this.bus.on('reader:advance', function (p) {
      if (!self._progress) return;
      self._progress.textContent = self.i18n.t('reader.progress', { index: p.index, total: p.total });
    });
    this.bus.on('reader:voices', function () {
      if (!self._voiceHost) return;
      var sel = self._voiceHost.querySelector('select');
      if (!sel) return;
      var current = self.c.reader.cfg.voiceURI;
      sel.innerHTML = '';
      self._voiceOptions().forEach(function (o) {
        var opt = document.createElement('option');
        opt.value = o.value; opt.textContent = o.label;
        if (String(o.value) === String(current)) opt.selected = true;
        sel.appendChild(opt);
      });
    });
  };

  /* ---------- 开合 ---------- */

  Toolbar.prototype.openPanel = function () {
    if (!this.panel) return;
    this.render();
    this.panel.hidden = false;
    this.open = true;
    this._setEntryState(true);
    this.bus.emit('toolbar:open', true);
    if (this._closeBtn) {
      try { this._closeBtn.focus(); } catch (e) { /* ignore */ }
    }
  };

  Toolbar.prototype.closePanel = function () {
    if (!this.panel) return;
    this.panel.hidden = true;
    this.open = false;
    this._setEntryState(false);
    this.bus.emit('toolbar:open', false);
    var entry = this._existingEntry || this._floatEntry;
    if (entry) { try { entry.focus(); } catch (e) { /* ignore */ } }
  };

  Toolbar.prototype.toggle = function () {
    this.open ? this.closePanel() : this.openPanel();
  };

  Toolbar.prototype._setEntryState = function (open) {
    [this._existingEntry, this._floatEntry].forEach(function (el) {
      if (el) el.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  };

  Toolbar.prototype._onKey = function (e) {
    if (e.key === 'Escape' && this.open) {
      e.preventDefault();
      this.closePanel();
    }
  };

  /* ---------- 重置与销毁 ---------- */

  Toolbar.prototype.resetAll = function () {
    var d = IL.config.DEFAULTS;
    var cfg = this.ctx.config;
    ['reader', 'visual', 'captions', 'sherpa', 'audit', 'presets', 'shortcuts'].forEach(function (group) {
      if (!d[group]) return;
      Object.keys(d[group]).forEach(function (k) { cfg[group][k] = d[group][k]; });
    });
    cfg.lang = d.lang;
    this.ctx.currentPreset = null;

    this.c.reader.stop();
    this.c.captions.stop();
    this.c.visual.applyAll();
    this.c.captions.refreshChrome();
    this.ctx.store.clear();
    this.ctx.saveConfig();
    this.render();
    this.bus.emit('toast', { message: this.i18n.t('toast.resetDone') });
    this.bus.emit('reset');
  };

  Toolbar.prototype.destroy = function () {
    document.removeEventListener('keydown', this._onKey);
    if (this._shortcuts) this._shortcuts.unbind();
    if (this._floatEntry && this._floatEntry.parentNode) this._floatEntry.parentNode.removeChild(this._floatEntry);
    if (this.panel && this.panel.parentNode) this.panel.parentNode.removeChild(this.panel);
    this.panel = null;
  };

  /* ---------- 工具函数 ---------- */

  function prettyCombo(combo) {
    if (!combo) return '';
    return String(combo).split('+').map(function (p) {
      p = p.trim();
      return p.length === 1 ? p.toUpperCase() : p.charAt(0).toUpperCase() + p.slice(1);
    }).join('+');
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () { fallback(); });
      return;
    }
    fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) { /* ignore */ }
      ta.remove();
    }
  }

  IL.ui = IL.ui || {};
  IL.ui.Toolbar = Toolbar;
})(window.InclusiveLayer = window.InclusiveLayer || {});
