/*!
 * inclusive-layer / core/config
 * 默认配置与用户配置合并。
 */
(function (IL) {
  'use strict';

  var DEFAULTS = {
    // 全局语言，影响界面文案与 ASR/TTS 语言偏好
    lang: 'zh-CN',
    // 宿主页面已有入口按钮的选择器；命中则复用，否则插件自动生成悬浮入口
    entrySelector: '#a11yToggle, .a11y-entry, [data-a11y-entry]',
    // 是否把设置持久化到 localStorage
    persist: true,
    storageKey: 'inclusive-layer:settings',

    reader: {
      enabled: true,
      // 悬停/聚焦即朗读（默认关闭，避免误触；开启后指读更顺手）
      hoverRead: false,
      // 语速 0.5 - 2，音量 0 - 1
      rate: 1,
      volume: 1,
      // 语音包 URI，留空使用浏览器默认
      voiceURI: '',
      // 朗读时高亮当前元素并滚动跟随
      highlight: true
    },

    visual: {
      // 整页字号缩放系数 0.8 - 2
      zoom: 1,
      // default | contrast | dark | yellow | grayscale
      theme: 'default',
      // 行距 1.4 - 2.2，字距 px
      lineHeight: 1.6,
      letterSpacing: 0,
      largeCursor: false,
      crosshair: false,
      readingMode: false
    },

    captions: {
      enabled: true,
      // auto | web-speech | 自定义注册名；auto 时按可用性回退
      provider: 'auto',
      // bottom | top
      position: 'bottom',
      // sm | md | lg | xl
      fontSize: 'md',
      // 浮层内保留的最大落定条数
      maxLines: 20,
      // 是否显示识别中的临时文本
      showInterim: true,
      // 识别语言，留空跟随全局 lang
      lang: ''
    }
  };

  function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  function deepMerge(base, override) {
    if (!isPlainObject(override)) return base;
    var out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    Object.keys(override).forEach(function (key) {
      var ov = override[key];
      if (isPlainObject(ov) && isPlainObject(out[key])) {
        out[key] = deepMerge(out[key], ov);
      } else if (ov !== undefined) {
        out[key] = ov;
      }
    });
    return out;
  }

  function resolve(overrides) {
    return deepMerge(DEFAULTS, overrides || {});
  }

  IL.config = { DEFAULTS: DEFAULTS, resolve: resolve, deepMerge: deepMerge };
})(window.InclusiveLayer = window.InclusiveLayer || {});
