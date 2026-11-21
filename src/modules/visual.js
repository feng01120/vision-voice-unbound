/*!
 * inclusive-layer / modules/visual
 * 视觉与阅读辅助：缩放（整页 / 仅文字）、配色主题、文本间距、易读字体、阅读尺、
 * 十字准线、放大指针、链接高亮、隐藏图片、暂停动画、纯文本模式。
 * 作用于宿主页面的样式均通过可移除的 <style> 注入，退出时精确还原。
 */
(function (IL) {
  'use strict';

  var STYLE_ID = 'il-host-visual';
  var dom = IL.dom;

  var THEME_CSS = {
    contrast: [
      'html.il-theme-contrast body{background:#000 !important;color:#fff !important;}',
      'html.il-theme-contrast :is(h1,h2,h3,h4,h5,h6,p,li,td,th,blockquote,span,div,strong,em){color:#fff !important;}',
      'html.il-theme-contrast a{color:#ffff00 !important;text-decoration:underline !important;}',
      'html.il-theme-contrast :is(button,input,select,textarea){background:#000 !important;color:#fff !important;border:2px solid #fff !important;}',
      'html.il-theme-contrast ::placeholder{color:#ddd !important;}',
      'html.il-theme-contrast :is(button,a,input,select,textarea):focus-visible{outline:3px solid #ffff00 !important;outline-offset:2px !important;}',
      'html.il-theme-contrast img{filter:contrast(1.15);}'
    ].join('\n'),
    dark: [
      'html.il-theme-dark{color-scheme:dark;}',
      'html.il-theme-dark body{background:#121212 !important;color:#eee !important;}',
      'html.il-theme-dark :is(h1,h2,h3,h4,h5,h6,p,li,td,th,blockquote,span,div,strong,em){color:#eee !important;}',
      'html.il-theme-dark a{color:#8ab4f8 !important;}',
      'html.il-theme-dark :is(button,input,select,textarea){background:#1e1e1e !important;color:#eee !important;border-color:#555 !important;}',
      'html.il-theme-dark ::placeholder{color:#aaa !important;}'
    ].join('\n'),
    yellow: [
      'html.il-theme-yellow body{background:#fff8c6 !important;color:#000 !important;}',
      'html.il-theme-yellow :is(h1,h2,h3,h4,h5,h6,p,li,td,th,blockquote,span,div,strong,em){color:#000 !important;}',
      'html.il-theme-yellow a{color:#6b3f00 !important;text-decoration:underline !important;}',
      'html.il-theme-yellow :is(button,input,select,textarea){background:#fffdf0 !important;color:#000 !important;border-color:#6b3f00 !important;}'
    ].join('\n'),
    grayscale: 'html.il-theme-grayscale{filter:grayscale(1) !important;}'
  };

  // 48px 大指针（内联 SVG，无需外部资源）
  var LARGE_CURSOR = 'url("data:image/svg+xml;utf8,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">' +
      '<path d="M8 4 L8 40 L18 31 L25 45 L32 42 L25 28 L38 27 Z" fill="#fff" stroke="#000" stroke-width="3"/></svg>') +
    '") 8 4, auto';

  function Visual(ctx) {
    this.ctx = ctx;
    this.cfg = ctx.config.visual;
    this.bus = ctx.bus;
    this.shadow = ctx.shadowRoot;

    this._removeStyle = null;
    this._tracker = null;
    this._lineH = null;
    this._lineV = null;
    this._dot = null;
    this._ruler = null;
    this._pointerBound = false;
    this._lastX = 0;
    this._lastY = 0;

    this._scaledEls = [];
    this._scaledFonts = null;
    this._textObserver = null;
    this._textDebounce = null;
  }

  /* ---------- 统一应用 ---------- */

  Visual.prototype.applyAll = function () {
    this._applyHostStyle();
    this._applyZoomMode();
    this._applyTracker();
    this._applyRuler();
    this._applyPointer();
    this._syncRootAttrs();
  };

  Visual.prototype._syncRootAttrs = function () {
    var root = document.documentElement;
    ['contrast', 'dark', 'yellow', 'grayscale'].forEach(function (t) {
      root.classList.toggle('il-theme-' + t, t === this.cfg.theme);
    }, this);
    root.setAttribute('data-il-theme', this.cfg.theme || 'default');
  };

  /* ---------- 宿主样式 ---------- */

  Visual.prototype._buildCss = function () {
    var css = [];
    var c = this.cfg;

    if (c.zoomMode !== 'text') {
      css.push('html{zoom:' + clamp(c.zoom, 0.8, 2) + ' !important;}');
    }

    if (c.textSpacing || c.dyslexiaFont) {
      css.push([
        'body :is(p,li,blockquote,dd,dt,h1,h2,h3,h4,h5,h6,td,th,figcaption,summary,label)',
        '{line-height:' + clamp(c.lineHeight, 1.2, 2.6) + ' !important;',
        'letter-spacing:' + clamp(c.letterSpacing, 0, 0.3) + 'em !important;',
        'word-spacing:' + clamp(c.wordSpacing, 0, 0.4) + 'em !important;}',
        ':is(p,li,blockquote,dd,dt){margin-bottom:' + clamp(c.paragraphSpacing, 0, 4) + 'em !important;}'
      ].join(''))
    }

    if (c.dyslexiaFont) {
      css.push('body,body *{font-family:"OpenDyslexic","Comic Sans MS","Trebuchet MS",Verdana,system-ui,sans-serif !important;}');
      css.push('body *{letter-spacing:.12em !important;word-spacing:.16em !important;line-height:1.8 !important;}');
    }

    if (c.textAlignLeft) css.push('body *{text-align:left !important;}');

    if (c.linkHighlight) {
      css.push('body a{outline:2px dashed #ff9800 !important;outline-offset:2px !important;background:rgba(255,193,7,.18) !important;}');
    }

    if (c.hideImages) css.push('body img,body picture,body figure>img,body video{visibility:hidden !important;}');

    if (c.pauseAnimations) {
      css.push('html{scroll-behavior:auto !important;}');
      css.push('body *,body *::before,body *::after{animation:none !important;transition:none !important;}');
    }

    if (c.readingMode) {
      css.push([
        'body :is(.a11y-decor,[data-a11y-decor],nav,aside,[role="complementary"],[role="banner"]){display:none !important;}',
        'body{max-width:72ch !important;margin-left:auto !important;margin-right:auto !important;}'
      ].join(''));
    }

    if (c.largeCursor) css.push('body,body *{cursor:' + LARGE_CURSOR + ' !important;}');

    var themeCss = THEME_CSS[c.theme];
    if (themeCss) css.push(themeCss);

    return css.join('\n');
  };

  Visual.prototype._applyHostStyle = function () {
    var css = this._buildCss();
    if (!css) css = '/* noop */';
    if (this._removeStyle) { this._removeStyle(); this._removeStyle = null; }
    try {
      this._removeStyle = dom.injectHostStyle(STYLE_ID, css);
    } catch (e) {
      IL.logger.warn('inject host style failed', e);
    }
  };

  /* ---------- 文字缩放 ---------- */

  Visual.prototype._applyZoomMode = function () {
    if (this.cfg.zoomMode === 'text') this._applyTextScale();
    else this._restoreTextScale();
  };

  Visual.prototype._applyTextScale = function () {
    this._restoreTextScale();
    var z = clamp(this.cfg.zoom, 0.8, 2);
    if (z === 1) return;

    var limit = 1500;
    var count = 0;
    this._scaledFonts = new WeakMap();
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode()) && count < limit) {
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      var parent = node.parentNode;
      if (!parent || parent.nodeType !== 1) continue;
      if (dom.isIgnored(parent)) continue;
      if (this._scaledFonts.has(parent)) continue;

      var cs = null;
      try { cs = window.getComputedStyle(parent); } catch (e) { continue; }
      if (!cs || cs.display === 'none' || cs.visibility === 'hidden') continue;
      var base = parseFloat(cs.fontSize);
      if (!base || isNaN(base)) continue;

      this._scaledFonts.set(parent, parent.style.fontSize || '');
      this._scaledEls.push(parent);
      parent.style.fontSize = (base * z) + 'px';
      count++;
    }
    this._observeText();
  };

  Visual.prototype._restoreTextScale = function () {
    if (!this._scaledEls.length) return;
    for (var i = 0; i < this._scaledEls.length; i++) {
      var el = this._scaledEls[i];
      el.style.fontSize = (this._scaledFonts && this._scaledFonts.get(el)) || '';
    }
    this._scaledEls = [];
    this._scaledFonts = null;
  };

  Visual.prototype._observeText = function () {
    if (this._textObserver || typeof MutationObserver === 'undefined') return;
    var self = this;
    this._textObserver = new MutationObserver(function () {
      if (self.cfg.zoomMode !== 'text') return;
      if (self._textDebounce) return;
      self._textDebounce = setTimeout(function () {
        self._textDebounce = null;
        self._applyTextScale();
      }, 350);
    });
    this._textObserver.observe(document.body, { childList: true, subtree: true });
  };

  /* ---------- 十字准线与放大指针 ---------- */

  Visual.prototype._ensureTracker = function () {
    if (this._tracker) return;
    var wrap = document.createElement('div');
    wrap.className = 'il-tracker';
    wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;';

    this._lineH = document.createElement('div');
    this._lineV = document.createElement('div');
    this._dot = document.createElement('div');
    this._lineH.className = 'il-line-h';
    this._lineV.className = 'il-line-v';
    this._dot.className = 'il-cursor-dot';

    wrap.appendChild(this._lineV);
    wrap.appendChild(this._lineH);
    wrap.appendChild(this._dot);
    this.shadow.appendChild(wrap);
    this._tracker = wrap;
  };

  Visual.prototype._applyTracker = function () {
    this._ensureTracker();
    this._lineH.style.display = this.cfg.crosshair ? 'block' : 'none';
    this._lineV.style.display = this.cfg.crosshair ? 'block' : 'none';
  };

  /* ---------- 阅读尺 ---------- */

  Visual.prototype._ensureRuler = function () {
    if (this._ruler) return;
    var ruler = document.createElement('div');
    ruler.className = 'il-ruler';
    ruler.style.cssText = 'position:fixed;left:0;right:0;pointer-events:none;' +
      'background:rgba(255,214,0,.32);border-top:1px solid rgba(0,0,0,.18);border-bottom:1px solid rgba(0,0,0,.18);';
    this.shadow.appendChild(ruler);
    this._ruler = ruler;
  };

  Visual.prototype._applyRuler = function () {
    this._ensureRuler();
    var h = clamp(Number(this.cfg.rulerHeight) || 34, 16, 90);
    this._ruler.style.height = h + 'px';
    this._ruler.style.display = this.cfg.readingRuler ? 'block' : 'none';
    if (this.cfg.readingRuler) this._positionRuler();
  };

  Visual.prototype._positionRuler = function () {
    if (!this._ruler) return;
    var h = this._ruler.offsetHeight || 34;
    this._ruler.style.top = Math.max(0, this._lastY - h / 2) + 'px';
  };

  /* ---------- 指针事件 ---------- */

  Visual.prototype._applyPointer = function () {
    this._ensureTracker();
    var need = !!(this.cfg.crosshair || this.cfg.readingRuler || this.cfg.largeCursor);
    if (need && !this._pointerBound) {
      this._pointerBound = true;
      this._onMove = this._handleMove.bind(this);
      document.addEventListener('pointermove', this._onMove, { passive: true });
    } else if (!need && this._pointerBound) {
      this._pointerBound = false;
      document.removeEventListener('pointermove', this._onMove);
    }
    this._dot.style.display = this.cfg.largeCursor ? 'block' : 'none';
  };

  Visual.prototype._handleMove = function (e) {
    this._lastX = e.clientX;
    this._lastY = e.clientY;
    if (this.cfg.crosshair) {
      this._lineH.style.top = this._lastY + 'px';
      this._lineV.style.left = this._lastX + 'px';
    }
    if (this.cfg.largeCursor) {
      this._dot.style.left = this._lastX + 'px';
      this._dot.style.top = this._lastY + 'px';
    }
    if (this.cfg.readingRuler) this._positionRuler();
  };

  /* ---------- 设置接口 ---------- */

  Visual.prototype._changed = function (payload) {
    this.bus.emit('visual:change', payload || {});
    if (this.ctx.saveConfig) this.ctx.saveConfig();
  };

  Visual.prototype.setZoom = function (v) {
    this.cfg.zoom = clamp(Number(v), 0.8, 2);
    this._applyHostStyle();
    this._applyZoomMode();
    this.bus.emit('visual:zoom', { zoom: this.cfg.zoom });
    this._changed();
  };
  Visual.prototype.setZoomMode = function (mode) {
    this.cfg.zoomMode = mode === 'text' ? 'text' : 'page';
    this._applyHostStyle();
    this._applyZoomMode();
    this._changed();
  };
  Visual.prototype.setTheme = function (theme) {
    var valid = !!THEME_CSS[theme] || theme === 'default';
    this.cfg.theme = valid ? theme : 'default';
    this._applyHostStyle();
    this._syncRootAttrs();
    this.bus.emit('visual:theme', { theme: this.cfg.theme });
    this._changed();
  };
  Visual.prototype.setTextSpacing = function (on) {
    on = !!on;
    // 单独开启时补到 WCAG 1.4.12 的建议下限（1.5 行距、0.12em 字距、0.16em 词距、2em 段距），
    // 已有更大的自定义值则保留；关闭后不强制回滚，用户可继续微调。
    if (on) {
      if (this.cfg.lineHeight < 1.5) this.cfg.lineHeight = 1.6;
      if (this.cfg.letterSpacing < 0.12) this.cfg.letterSpacing = 0.12;
      if (this.cfg.wordSpacing < 0.16) this.cfg.wordSpacing = 0.16;
      if (this.cfg.paragraphSpacing < 2) this.cfg.paragraphSpacing = 2;
    }
    this.cfg.textSpacing = on;
    this._applyHostStyle();
    this._changed();
  };
  Visual.prototype.setLineHeight = function (v) { this.cfg.lineHeight = clamp(Number(v), 1.2, 2.6); this._applyHostStyle(); this._changed(); };
  Visual.prototype.setLetterSpacing = function (v) { this.cfg.letterSpacing = clamp(Number(v), 0, 0.3); this._applyHostStyle(); this._changed(); };
  Visual.prototype.setWordSpacing = function (v) { this.cfg.wordSpacing = clamp(Number(v), 0, 0.4); this._applyHostStyle(); this._changed(); };
  Visual.prototype.setParagraphSpacing = function (v) { this.cfg.paragraphSpacing = clamp(Number(v), 0, 4); this._applyHostStyle(); this._changed(); };
  Visual.prototype.setTextAlignLeft = function (on) { this.cfg.textAlignLeft = !!on; this._applyHostStyle(); this._changed(); };
  Visual.prototype.setDyslexiaFont = function (on) { this.cfg.dyslexiaFont = !!on; this._applyHostStyle(); this._changed(); };
  Visual.prototype.setReadingRuler = function (on) { this.cfg.readingRuler = !!on; this._applyRuler(); this._applyPointer(); this._changed(); };
  Visual.prototype.setRulerHeight = function (v) { this.cfg.rulerHeight = clamp(Number(v), 16, 90); this._applyRuler(); this._changed(); };
  Visual.prototype.setLinkHighlight = function (on) { this.cfg.linkHighlight = !!on; this._applyHostStyle(); this._changed(); };
  Visual.prototype.setHideImages = function (on) { this.cfg.hideImages = !!on; this._applyHostStyle(); this._changed(); };
  Visual.prototype.setPauseAnimations = function (on) { this.cfg.pauseAnimations = !!on; this._applyHostStyle(); this._changed(); };
  Visual.prototype.setCrosshair = function (on) { this.cfg.crosshair = !!on; this._applyTracker(); this._applyPointer(); this._changed(); };
  Visual.prototype.setLargeCursor = function (on) { this.cfg.largeCursor = !!on; this._applyHostStyle(); this._applyPointer(); this._changed(); };
  Visual.prototype.setReadingMode = function (on) { this.cfg.readingMode = !!on; this._applyHostStyle(); this._changed(); };

  Visual.prototype.reset = function () {
    var d = IL.config.DEFAULTS.visual;
    Object.keys(d).forEach(function (k) { this.cfg[k] = d[k]; }, this);
    this._restoreTextScale();
    this.applyAll();
    this.bus.emit('visual:theme', { theme: this.cfg.theme });
    this.bus.emit('visual:zoom', { zoom: this.cfg.zoom });
    this._changed({ reset: true });
  };

  Visual.prototype.destroy = function () {
    this._restoreTextScale();
    if (this._textObserver) { this._textObserver.disconnect(); this._textObserver = null; }
    if (this._textDebounce) { clearTimeout(this._textDebounce); this._textDebounce = null; }
    if (this._removeStyle) { this._removeStyle(); this._removeStyle = null; }
    dom.removeHostStyle(STYLE_ID);
    if (this._pointerBound) {
      document.removeEventListener('pointermove', this._onMove);
      this._pointerBound = false;
    }
    if (this._tracker && this._tracker.parentNode) this._tracker.parentNode.removeChild(this._tracker);
    if (this._ruler && this._ruler.parentNode) this._ruler.parentNode.removeChild(this._ruler);
    this._tracker = this._ruler = null;
    var root = document.documentElement;
    ['contrast', 'dark', 'yellow', 'grayscale'].forEach(function (t) { root.classList.remove('il-theme-' + t); });
    root.removeAttribute('data-il-theme');
  };

  function clamp(n, min, max) {
    n = Number(n);
    if (isNaN(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  IL.modules = IL.modules || {};
  IL.modules.Visual = Visual;
})(window.InclusiveLayer = window.InclusiveLayer || {});
