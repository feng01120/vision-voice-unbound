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
    // 产品显示名为「启明通听 / Vision & Voice Unbound」；存储键保持旧名以兼容已有设置
    storageKey: 'inclusive-layer:settings',
    // 调试日志
    debug: false,
    // 中文增强包地址；留空按脚本目录推导 inclusive-layer-zh.js
    zhPackUrl: '',
    // 严格 CSP 站点可指定 nonce，注入的 <style> 会带上该值
    styleNonce: '',
    // 是否在 DOMContentLoaded 后自动初始化
    autoInit: true,

    shortcuts: {
      enabled: true,
      open: 'alt+a',
      read: 'alt+r',
      captions: 'alt+c'
    },

    reader: {
      enabled: true,
      // 悬停/聚焦即朗读（默认关闭，避免误触）
      hoverRead: false,
      // 选中文字后按快捷键 / 点击「朗读选中」朗读选区
      selectionRead: true,
      rate: 1,
      volume: 1,
      voiceURI: '',
      highlight: true,
      // 长文本按句切分，规避浏览器单条朗读被截断
      chunk: true,
      maxChunk: 160,
      // 跳过不可见节点
      skipHidden: true,
      // 自动识别正文，连读时跳过导航/页头/页脚/侧栏；识别把握不足时自动回退整页
      mainContentOnly: true,
      // 低视力大字幕：朗读时在页面顶部显示当前句子
      bigText: false,
      bigTextSize: 32
    },

    visual: {
      // page：整页 zoom；text：逐元素字号缩放（不改变 fixed 定位）
      zoomMode: 'page',
      zoom: 1,
      theme: 'default',
      // 文本间距（WCAG 1.4.12）：开启后按下列值统一应用
      textSpacing: false,
      lineHeight: 1.6,
      letterSpacing: 0,
      wordSpacing: 0,
      paragraphSpacing: 0,
      textAlignLeft: false,
      dyslexiaFont: false,
      readingRuler: false,
      rulerHeight: 34,
      linkHighlight: false,
      hideImages: false,
      pauseAnimations: false,
      largeCursor: false,
      crosshair: false,
      readingMode: false
    },

    captions: {
      enabled: true,
      provider: 'auto',
      position: 'bottom',
      fontSize: 'md',
      maxLines: 20,
      showInterim: true,
      lang: '',
      // none | s2t | t2s | pinyin（后三者需中文增强包）
      transform: 'none',
      // history：保留历史；latest：只显示最新一句
      displayMode: 'history',
      speakers: true,
      draggable: true,
      exportFormat: 'txt',
      // mic：插件自己采集麦克风；external：由外部（浏览器扩展）推送
      audioSource: 'mic'
    },

    sherpa: {
      url: '',
      reconnect: true,
      maxRetries: 4,
      sampleRate: 16000
    },

    audit: { enabled: true },
    presets: { enabled: true }
  };

  function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  // 深拷贝，确保运行时配置不会反向引用（并污染）默认值
  function clone(v) {
    if (Array.isArray(v)) return v.map(clone);
    if (isPlainObject(v)) {
      var o = {};
      Object.keys(v).forEach(function (k) { o[k] = clone(v[k]); });
      return o;
    }
    return v;
  }

  function deepMerge(base, override) {
    if (!isPlainObject(override)) return clone(base);
    var out = clone(base);
    Object.keys(override).forEach(function (key) {
      var ov = override[key];
      if (isPlainObject(ov) && isPlainObject(out[key])) {
        out[key] = deepMerge(out[key], ov);
      } else if (ov !== undefined) {
        out[key] = clone(ov);
      }
    });
    return out;
  }

  function deepFreeze(obj) {
    if (!isPlainObject(obj) && !Array.isArray(obj)) return obj;
    Object.keys(obj).forEach(function (k) { deepFreeze(obj[k]); });
    return Object.freeze(obj);
  }

  function resolve(overrides) {
    return deepMerge(DEFAULTS, overrides || {});
  }

  deepFreeze(DEFAULTS);
  IL.config = { DEFAULTS: DEFAULTS, resolve: resolve, deepMerge: deepMerge, clone: clone };
})(window.InclusiveLayer = window.InclusiveLayer || {});
