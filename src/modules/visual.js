/*!
 * inclusive-layer / modules/visual
 * 视觉辅助：整页缩放、高对比主题、行距/字距、十字准线、放大指针、纯文本模式。
 * 作用于宿主页面的样式通过可移除的 <style> 注入；追踪层挂在 Shadow 内。
 */
(function (IL) {
  'use strict';

  var STYLE_ID = 'il-host-visual';

  var THEME_CSS = {
    contrast: [
      'html.il-theme-contrast body{background:#000 !important;color:#fff !important;}',
      'html.il-theme-contrast a{color:#ffff00 !important;}',
      'html.il-theme-contrast button,html.il-theme-contrast a,html.il-theme-contrast input{outline:2px solid #fff !important;}',
      'html.il-theme-contrast :is(h1,h2,h3,h4,h5,h6,th){color:#fff !important;}'
    ].join('\n'),
    dark: [
      'html.il-theme-dark body{background:#121212 !important;color:#eee !important;}',
      'html.il-theme-dark a{color:#8ab4f8 !important;}',
      'html.il-theme-dark :is(p,li,td,th,blockquote){color:#eee !important;}'
    ].join('\n'),
    yellow: [
      'html.il-theme-yellow body{background:#fff8c6 !important;color:#000 !important;}',
      'html.il-theme-yellow a{color:#7a4f00 !important;}'
    ].join('\n'),
    grayscale: 'html.il-theme-grayscale{filter:grayscale(1) !important;}'
  };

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
    this._onMove = this._handleMove.bind(this);
    this._bound = false;
  }

  /* ---------- 宿主样式 ---------- */

  Visual.prototype.applyAll = function () {
    this._applyHostStyle();
    this._applyTracker();
  };

  Visual.prototype._applyHostStyle = function () {
    var css = [];
    var z = clamp(this.cfg.zoom, 0.8, 2);
    // zoom 在 Chromium / Safari / Firefox 126+ 可用；旧版 Firefox 会被忽略（见文档边界）
    css.push('html{zoom:' + z + ';}');
    css.push('body{line-height:' + clamp(this.cfg.lineHeight, 1.4, 2.2) + ' !important;');
    css.push('letter-spacing:' + clamp(this.cfg.letterSpacing, 0, 4) + 'px !important;}');

    var themeCss = THEME_CSS[this.cfg.theme];
    if (themeCss) css.push(themeCss);

    if (this.cfg.readingMode) {
      css.push([
        '.a11y-decor,[data-a11y-decor]{display:none !important;}',
        'body{max-width:72ch !important;margin-left:auto;margin-right:auto;}'
      ].join('\n'));
    }

    if (this._removeStyle) this._removeStyle();
    this._removeStyle = IL.dom.injectHostStyle(STYLE_ID, css.join('\n'));

    // 主题类挂到 <html>，供主题 CSS 选择器命中
    var root = document.documentElement;
    root.classList.remove('il-theme-contrast', 'il-theme-dark', 'il-theme-yellow', 'il-theme-grayscale');
    if (THEME_CSS[this.cfg.theme]) root.classList.add('il-theme-' + this.cfg.theme);
  };

  /* ---------- 追踪层（十字线 / 放大指针） ---------- */

  Visual.prototype._ensureTracker = function () {
    if (this._tracker) return;
    var wrap = document.createElement('div');
    wrap.setAttribute('class', 'il-tracker');
    wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;';

    this._lineH = document.createElement('div');
    this._lineV = document.createElement('div');
    this._dot = document.createElement('div');
    this._lineH.style.cssText = 'position:absolute;left:0;right:0;height:2px;background:rgba(26,115,232,.35);display:none;';
    this._lineV.style.cssText = 'position:absolute;top:0;bottom:0;width:2px;background:rgba(26,115,232,.35);display:none;';
    this._dot.style.cssText = 'position:absolute;width:28px;height:28px;border:3px solid #1a73e8;border-radius:50%;transform:translate(-50%,-50%);display:none;';

    wrap.appendChild(this._lineV);
    wrap.appendChild(this._lineH);
    wrap.appendChild(this._dot);
    this.shadow.appendChild(wrap);
    this._tracker = wrap;
  };

  Visual.prototype._applyTracker = function () {
    this._ensureTracker();
    var showCross = this.cfg.crosshair;
    var showDot = this.cfg.largeCursor;
    this._lineH.style.display = showCross ? 'block' : 'none';
    this._lineV.style.display = showCross ? 'block' : 'none';
    this._dot.style.display = showDot ? 'block' : 'none';

    if ((showCross || showDot) && !this._bound) {
      this._bound = true;
      document.addEventListener('mousemove', this._onMove, { passive: true });
    } else if (!showCross && !showDot && this._bound) {
      this._bound = false;
      document.removeEventListener('mousemove', this._onMove);
    }
  };

  Visual.prototype._handleMove = function (e) {
    var x = e.clientX, y = e.clientY;
    if (this._lineH) this._lineH.style.top = y + 'px';
    if (this._lineV) this._lineV.style.left = x + 'px';
    if (this._dot) { this._dot.style.left = x + 'px'; this._dot.style.top = y + 'px'; }
  };

  /* ---------- 配置写入 ---------- */

  Visual.prototype.setZoom = function (v) { this.cfg.zoom = clamp(Number(v), 0.8, 2); this._applyHostStyle(); this.bus.emit('visual:zoom', { zoom: this.cfg.zoom }); };
  Visual.prototype.setTheme = function (theme) { this.cfg.theme = theme || 'default'; this._applyHostStyle(); this.bus.emit('visual:theme', { theme: this.cfg.theme }); };
  Visual.prototype.setLineHeight = function (v) { this.cfg.lineHeight = clamp(Number(v), 1.4, 2.2); this._applyHostStyle(); };
  Visual.prototype.setLetterSpacing = function (v) { this.cfg.letterSpacing = clamp(Number(v), 0, 4); this._applyHostStyle(); };
  Visual.prototype.setCrosshair = function (v) { this.cfg.crosshair = !!v; this._applyTracker(); };
  Visual.prototype.setLargeCursor = function (v) { this.cfg.largeCursor = !!v; this._applyTracker(); };
  Visual.prototype.setReadingMode = function (v) { this.cfg.readingMode = !!v; this._applyHostStyle(); };

  Visual.prototype.reset = function () {
    var d = IL.config.DEFAULTS.visual;
    Object.keys(d).forEach(function (k) { this.cfg[k] = d[k]; }, this);
    this.applyAll();
  };

  Visual.prototype.destroy = function () {
    if (this._removeStyle) this._removeStyle();
    IL.dom.removeHostStyle(STYLE_ID);
    if (this._bound) document.removeEventListener('mousemove', this._onMove);
    if (this._tracker && this._tracker.parentNode) this._tracker.parentNode.removeChild(this._tracker);
    document.documentElement.classList.remove('il-theme-contrast', 'il-theme-dark', 'il-theme-yellow', 'il-theme-grayscale');
  };

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

  IL.modules = IL.modules || {};
  IL.modules.Visual = Visual;
})(window.InclusiveLayer = window.InclusiveLayer || {});
