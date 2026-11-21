/*!
 * inclusive-layer / modules/presets
 * 常用模式预设：低视力、读写障碍、长者关怀、听障字幕、减少动效。
 * 每个预设先复位相关分组，再批量套用，避免上一次预设的残留设置互相干扰。
 */
(function (IL) {
  'use strict';

  var PRESETS = {
    none: {
      visual: {},
      reader: {},
      captions: {}
    },
    lowVision: {
      visual: {
        theme: 'contrast', zoom: 1.4, zoomMode: 'page', textSpacing: true,
        lineHeight: 1.8, largeCursor: true, crosshair: false, linkHighlight: true
      },
      reader: { rate: 0.95 },
      captions: { fontSize: 'lg' }
    },
    dyslexia: {
      visual: {
        dyslexiaFont: true, textSpacing: true, lineHeight: 1.9,
        letterSpacing: 0.14, wordSpacing: 0.2, paragraphSpacing: 2.2,
        readingRuler: true, textAlignLeft: true, zoom: 1.15, zoomMode: 'text'
      },
      reader: { rate: 0.9 },
      captions: { fontSize: 'lg' }
    },
    senior: {
      visual: { zoom: 1.3, zoomMode: 'text', largeCursor: true, textSpacing: true, theme: 'default' },
      reader: { rate: 0.85, volume: 1 },
      captions: { fontSize: 'xl' }
    },
    gov: {
      visual: {
        theme: 'default', zoom: 1.15, zoomMode: 'text', textSpacing: true,
        lineHeight: 1.7, linkHighlight: true, largeCursor: true
      },
      reader: { rate: 0.9, mainContentOnly: true, bigText: true, bigTextSize: 34 },
      captions: { fontSize: 'xl' }
    },
    deaf: {
      visual: {},
      reader: {},
      captions: { fontSize: 'xl', position: 'bottom', displayMode: 'history', speakers: true }
    },
    photosensitive: {
      visual: { pauseAnimations: true, hideImages: false, theme: 'default' },
      reader: {},
      captions: {}
    }
  };

  function applyGroup(defaults, targetCfg, values, beforeApply) {
    Object.keys(defaults).forEach(function (k) { targetCfg[k] = defaults[k]; });
    if (beforeApply) beforeApply();
    Object.keys(values || {}).forEach(function (k) {
      if (k in defaults) targetCfg[k] = values[k];
    });
  }

  function apply(name, ctx, controllers) {
    var preset = PRESETS[name];
    if (!preset) return false;

    var visual = controllers.visual;
    applyGroup(IL.config.DEFAULTS.visual, visual.cfg, preset.visual, function () {
      visual._restoreTextScale();
    });
    // 预设里只打开 textSpacing 时，也要补到 WCAG 1.4.12 的建议下限
    if (visual.cfg.textSpacing) {
      if (visual.cfg.lineHeight < 1.5) visual.cfg.lineHeight = 1.6;
      if (visual.cfg.letterSpacing < 0.12) visual.cfg.letterSpacing = 0.12;
      if (visual.cfg.wordSpacing < 0.16) visual.cfg.wordSpacing = 0.16;
      if (visual.cfg.paragraphSpacing < 2) visual.cfg.paragraphSpacing = 2;
    }
    visual.applyAll();

    var reader = controllers.reader;
    Object.keys(IL.config.DEFAULTS.reader).forEach(function (k) { reader.cfg[k] = IL.config.DEFAULTS.reader[k]; });
    Object.keys(preset.reader || {}).forEach(function (k) {
      if (k in IL.config.DEFAULTS.reader) reader.cfg[k] = preset.reader[k];
    });

    var captions = controllers.captions;
    Object.keys(IL.config.DEFAULTS.captions).forEach(function (k) { captions.cfg[k] = IL.config.DEFAULTS.captions[k]; });
    Object.keys(preset.captions || {}).forEach(function (k) {
      if (k in IL.config.DEFAULTS.captions) captions.cfg[k] = preset.captions[k];
    });
    if (captions.refreshChrome) captions.refreshChrome();

    if (ctx.saveConfig) ctx.saveConfig();
    ctx.bus.emit('preset:applied', { name: name });
    return true;
  }

  function list(i18n) {
    return Object.keys(PRESETS).map(function (k) {
      return { id: k, label: i18n.t('preset.' + k), hint: k === 'none' ? '' : i18n.t('preset.hint') };
    });
  }

  IL.modules = IL.modules || {};
  IL.modules.presets = { PRESETS: PRESETS, apply: apply, list: list };
})(window.InclusiveLayer = window.InclusiveLayer || {});
