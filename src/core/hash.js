/*!
 * inclusive-layer / core/hash
 * 通过 URL hash 分享一套无障碍配置，便于机构把「已调好的阅读设置」直接发给用户。
 * 格式：#il=theme:contrast,zoom:1.3,caps:1,preset:lowVision
 * 仅接受白名单键与校验后的取值，避免被注入任意配置。
 */
(function (IL) {
  'use strict';

  var KEYS = ['preset', 'theme', 'zoom', 'zoomMode', 'caps', 'size', 'pos', 'transform', 'display', 'ruler'];
  var THEMES = { default: 1, contrast: 1, dark: 1, yellow: 1, grayscale: 1 };
  var ZOOM_MODES = { page: 1, text: 1 };
  var SIZES = { sm: 1, md: 1, lg: 1, xl: 1 };
  var POS = { bottom: 1, top: 1 };
  var TRANSFORMS = { none: 1, s2t: 1, t2s: 1, pinyin: 1 };
  var DISPLAY = { history: 1, latest: 1 };
  var PRESETS = { none: 1, lowVision: 1, dyslexia: 1, senior: 1, deaf: 1, photosensitive: 1, gov: 1 };

  function parse(hash) {
    if (!hash) return null;
    var raw = String(hash).replace(/^#/, '');
    if (raw.indexOf('il=') !== 0) return null;
    var out = {};
    raw.slice(3).split(',').forEach(function (pair) {
      var idx = pair.indexOf(':');
      if (idx === -1) return;
      var k = pair.slice(0, idx).trim();
      var v = decodeURIComponent(pair.slice(idx + 1).trim());
      if (KEYS.indexOf(k) === -1) return;

      if (k === 'theme' && THEMES[v]) out.theme = v;
      else if (k === 'zoomMode' && ZOOM_MODES[v]) out.zoomMode = v;
      else if (k === 'size' && SIZES[v]) out.size = v;
      else if (k === 'pos' && POS[v]) out.pos = v;
      else if (k === 'transform' && TRANSFORMS[v]) out.transform = v;
      else if (k === 'display' && DISPLAY[v]) out.display = v;
      else if (k === 'preset' && PRESETS[v]) out.preset = v;
      else if (k === 'caps') out.caps = v === '1' || v === 'true';
      else if (k === 'ruler') out.ruler = v === '1' || v === 'true';
      else if (k === 'zoom') {
        var n = Number(v);
        if (isFinite(n) && n >= 0.8 && n <= 2) out.zoom = Math.round(n * 100) / 100;
      }
    });
    return Object.keys(out).length ? out : null;
  }

  function build(state) {
    var parts = [];
    if (state.preset) parts.push('preset:' + state.preset);
    if (state.theme && state.theme !== 'default') parts.push('theme:' + state.theme);
    if (state.zoom && state.zoom !== 1) parts.push('zoom:' + state.zoom);
    if (state.zoomMode && state.zoomMode !== 'page') parts.push('zoomMode:' + state.zoomMode);
    if (state.caps) parts.push('caps:1');
    if (state.size && state.size !== 'md') parts.push('size:' + state.size);
    if (state.pos && state.pos !== 'bottom') parts.push('pos:' + state.pos);
    if (state.transform && state.transform !== 'none') parts.push('transform:' + state.transform);
    if (state.display && state.display !== 'history') parts.push('display:' + state.display);
    if (state.ruler) parts.push('ruler:1');
    return '#il=' + parts.join(',');
  }

  function read() {
    try { return parse(window.location.hash); } catch (e) { return null; }
  }

  IL.hash = { parse: parse, build: build, read: read };
})(window.InclusiveLayer = window.InclusiveLayer || {});
