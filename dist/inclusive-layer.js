/*! inclusive-layer v0.1.0 | MIT | 面向视障、听障、读写障碍、肢体障碍及老年人群的可嵌入网页无障碍增强工具条：TTS 朗读、视觉辅助、可插拔实时字幕（ASR 适配层）。零运行时依赖，一行脚本接入。 */

/* ===== inclusive-layer.js ===== */
/*!
 * inclusive-layer
 * 面向视障、听障、读写障碍、肢体障碍及老年人群的可嵌入网页无障碍增强工具条。
 *
 * 源码按依赖顺序拆分在 src/ 下；构建脚本按 manifest 合并为 dist/inclusive-layer.js（IIFE）。
 * 本文件负责：命名空间、版本号与实例工厂组装。
 */
(function (global, IL) {
  'use strict';

  IL.version = '0.1.0';
  IL._instance = null;

  /**
   * 创建一个工具条实例。
   * @param {object} [userConfig] 用户配置，与默认值、本地持久化设置深合并。
   * @returns {{ctx:object, controllers:object, toolbar:object, registry:object}}
   */
  function createInstance(userConfig) {
    var store = IL.store.create(IL.config.DEFAULTS.storageKey);
    var saved = store.get() || {};
    var config = IL.config.resolve(IL.config.deepMerge(saved, userConfig || {}));

    var ctx = {
      config: config,
      store: store,
      bus: IL.bus.create(),
      i18n: IL.i18n.create(config.lang),
      shadowRoot: IL.dom.ensureShadowHost()
    };

    // ASR Provider 注册中心：内置 Web Speech；可通过 registerProvider 扩展本地/私有 ASR
    var registry = new IL.captions.Registry();
    registry.register(new IL.captions.WebSpeechProvider());

    var controllers = {
      reader: new IL.modules.Reader(ctx),
      visual: new IL.modules.Visual(ctx),
      captions: new IL.modules.Captions(ctx, registry)
    };

    var toolbar = new IL.ui.Toolbar(ctx, controllers);
    toolbar.init();

    ctx.bus.on('toast', function (p) {
      IL.ui.toast.show(ctx.shadowRoot, p && p.message);
    });

    return { ctx: ctx, controllers: controllers, toolbar: toolbar, registry: registry };
  }

  IL._createInstance = createInstance;
})(window, window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== core/logger.js ===== */
/*!
 * inclusive-layer / core/logger
 * 统一日志包装；生产环境可通过 config.debug 关闭。
 */
(function (IL) {
  'use strict';

  var enabled = false;

  function fmt(args) {
    return ['[inclusive-layer]'].concat(Array.prototype.slice.call(args));
  }

  IL.logger = {
    enable: function (v) { enabled = !!v; },
    debug: function () { if (enabled) console.log.apply(console, fmt(arguments)); },
    info: function () { if (enabled) console.info.apply(console, fmt(arguments)); },
    warn: function () { console.warn.apply(console, fmt(arguments)); },
    error: function () { console.error.apply(console, fmt(arguments)); }
  };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== core/config.js ===== */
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


/* ===== core/store.js ===== */
/*!
 * inclusive-layer / core/store
 * localStorage 容错封装：隐私模式、存储被禁用时静默降级到内存。
 */
(function (IL) {
  'use strict';

  function MemoryStore() {
    this.map = {};
  }
  MemoryStore.prototype.get = function (k) { return this.map[k] != null ? this.map[k] : null; };
  MemoryStore.prototype.set = function (k, v) { this.map[k] = v; };
  MemoryStore.prototype.remove = function (k) { delete this.map[k]; };

  function detectLocalStorage() {
    try {
      var k = '__il_probe__';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return true;
    } catch (e) {
      return false;
    }
  }

  function Store(storageKey) {
    this.key = storageKey;
    this.memory = new MemoryStore();
    this.enabled = detectLocalStorage();
  }

  Store.prototype._read = function () {
    var raw = this.enabled ? window.localStorage.getItem(this.key) : this.memory.get(this.key);
    if (!raw) return {};
    try { return JSON.parse(raw) || {}; } catch (e) { return {}; }
  };

  Store.prototype._write = function (data) {
    var raw = JSON.stringify(data);
    if (this.enabled) {
      try { window.localStorage.setItem(this.key, raw); return; } catch (e) { /* fall through */ }
    }
    this.memory.set(this.key, raw);
  };

  Store.prototype.get = function (path) {
    var data = this._read();
    if (!path) return data;
    return path.split('.').reduce(function (acc, p) {
      return acc == null ? undefined : acc[p];
    }, data);
  };

  Store.prototype.set = function (path, value) {
    var data = this._read();
    var parts = path.split('.');
    var node = data;
    for (var i = 0; i < parts.length - 1; i++) {
      if (!isPlain(node[parts[i]])) node[parts[i]] = {};
      node = node[parts[i]];
    }
    node[parts[parts.length - 1]] = value;
    this._write(data);
  };

  Store.prototype.clear = function () {
    if (this.enabled) {
      try { window.localStorage.removeItem(this.key); } catch (e) { /* ignore */ }
    }
    this.memory.remove(this.key);
  };

  function isPlain(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  IL.store = { create: function (key) { return new Store(key); } };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== core/bus.js ===== */
/*!
 * inclusive-layer / core/bus
 * 极简事件总线：on / off / emit。
 */
(function (IL) {
  'use strict';

  function Bus() {
    this.map = {};
  }

  Bus.prototype.on = function (event, handler) {
    if (typeof handler !== 'function') return this;
    (this.map[event] = this.map[event] || []).push(handler);
    return this;
  };

  Bus.prototype.off = function (event, handler) {
    if (!this.map[event]) return this;
    if (!handler) { delete this.map[event]; return this; }
    this.map[event] = this.map[event].filter(function (h) { return h !== handler; });
    return this;
  };

  Bus.prototype.emit = function (event, payload) {
    var handlers = this.map[event];
    if (!handlers) return this;
    handlers.slice().forEach(function (h) {
      try { h(payload); } catch (e) { if (IL.logger) IL.logger.error('bus handler', event, e); }
    });
    return this;
  };

  IL.bus = { create: function () { return new Bus(); } };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== core/dom.js ===== */
/*!
 * inclusive-layer / core/dom
 * DOM 工具：Shadow Host 挂载、宿主样式注入与清理、可见性判断、可读文本提取。
 */
(function (IL) {
  'use strict';

  var HOST_ID = 'inclusive-layer-host';
  var STYLE_ATTR = 'data-il-style';

  /**
   * 在 document.body 下创建（或复用）Shadow Host，返回 shadowRoot。
   * 工具条、面板、字幕浮层、十字线等隔离 UI 全部挂到 Shadow 内，避免被宿主 CSS 污染。
   */
  function ensureShadowHost() {
    var host = document.getElementById(HOST_ID);
    if (host && host.shadowRoot) return host.shadowRoot;
    if (host) host.remove();

    host = document.createElement('div');
    host.id = HOST_ID;
    host.setAttribute('aria-hidden', 'false');
    // 不参与宿主页面布局，不拦截宿主页面鼠标事件（除内部控件外）
    host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483000;';
    var root = host.attachShadow({ mode: 'open' });
    document.body.appendChild(host);
    return root;
  }

  /**
   * 向宿主文档注入一段样式（作用于宿主页面，如整页缩放、主题、行距）。
   * 返回移除函数；退出/重置时调用，保证不残留。
   */
  function injectHostStyle(id, cssText) {
    var style = document.createElement('style');
    style.setAttribute(STYLE_ATTR, id);
    style.textContent = cssText;
    document.head.appendChild(style);
    return function remove() {
      if (style.parentNode) style.parentNode.removeChild(style);
    };
  }

  function removeHostStyle(id) {
    var nodes = document.head.querySelectorAll('[' + STYLE_ATTR + '="' + id + '"]');
    Array.prototype.forEach.call(nodes, function (n) { n.parentNode && n.parentNode.removeChild(n); });
  }

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.hidden) return false;
    var rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return false;
    var cs = window.getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
  }

  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, NAV: 1, HEADER: 1, FOOTER: 1 };

  /** 节点是否应被朗读/字幕流程忽略 */
  function isIgnored(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.closest && el.closest('#' + HOST_ID)) return true;
    if (el.hasAttribute('data-a11y-ignore')) return true;
    if (el.classList && el.classList.contains('a11y-hide')) return true;
    return !!SKIP_TAGS[el.tagName];
  }

  /** 提取元素的可读文本：优先 aria-label / title / alt，其次 innerText / textContent。 */
  function readableText(el) {
    if (!el) return '';
    if (el.getAttribute && el.getAttribute('aria-label')) return el.getAttribute('aria-label');
    if (el.tagName === 'IMG') return el.getAttribute('alt') || '';
    if (el.getAttribute && el.getAttribute('title')) return el.getAttribute('title');
    var text = '';
    if (typeof el.innerText === 'string') text = el.innerText;
    if (!text) text = el.textContent || '';
    return text.replace(/\s+/g, ' ').trim();
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  IL.dom = {
    HOST_ID: HOST_ID,
    ensureShadowHost: ensureShadowHost,
    injectHostStyle: injectHostStyle,
    removeHostStyle: removeHostStyle,
    isVisible: isVisible,
    isIgnored: isIgnored,
    readableText: readableText,
    escapeHtml: escapeHtml
  };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== core/i18n.js ===== */
/*!
 * inclusive-layer / core/i18n
 * 界面文案：简体中文 / English。回退顺序：当前语言 -> 英文 -> 键名。
 */
(function (IL) {
  'use strict';

  var dict = {
    'zh-CN': {
      'app.title': '无障碍增强',
      'entry.label': '无障碍',
      'group.read': '朗读',
      'group.visual': '视觉',
      'group.captions': '实时字幕',
      'group.help': '帮助',

      'reader.start': '开始连读',
      'reader.stop': '停止朗读',
      'reader.hover': '悬停指读',
      'reader.rate': '语速',
      'reader.volume': '音量',
      'reader.voice': '语音',
      'reader.voiceDefault': '系统默认',

      'visual.zoomOut': '缩小字体',
      'visual.zoomIn': '放大字体',
      'visual.theme': '配色',
      'visual.theme.default': '默认',
      'visual.theme.contrast': '高对比',
      'visual.theme.dark': '深色',
      'visual.theme.yellow': '黄底',
      'visual.theme.grayscale': '灰度',
      'visual.lineHeight': '行距',
      'visual.crosshair': '十字准线',
      'visual.largeCursor': '放大指针',
      'visual.readingMode': '纯文本模式',

      'captions.start': '开启字幕',
      'captions.stop': '关闭字幕',
      'captions.clear': '清空',
      'captions.copy': '复制',
      'captions.export': '导出 TXT',
      'captions.position': '位置',
      'captions.position.bottom': '底部',
      'captions.position.top': '顶部',
      'captions.fontSize': '字号',
      'captions.unsupported': '当前浏览器不支持语音识别，可接入本地或私有 ASR 服务（见文档）。',
      'captions.error': '识别出错：{message}',
      'captions.noMicrophone': '未获得麦克风权限，无法开启字幕。',
      'captions.empty': '开启后，说话内容将实时显示在这里。',

      'common.reset': '恢复默认',
      'common.close': '关闭',
      'common.on': '开',
      'common.off': '关',

      'help.text':
        '本工具条在不改动原网站的前提下提供增强：朗读页面文字、放大与调整配色、把现场声音转成可见字幕。' +
        '设置仅保存在本机浏览器。朗读与识别能力受浏览器与系统语音包限制，详见文档「能力边界」。',

      'state.opened': '无障碍面板已开启',
      'state.closed': '无障碍面板已关闭',
      'toast.copied': '已复制到剪贴板',
      'toast.exported': '字幕文件已导出',
      'toast.cleared': '字幕已清空'
    },
    en: {
      'app.title': 'Accessibility Layer',
      'entry.label': 'A11Y',
      'group.read': 'Read',
      'group.visual': 'Visual',
      'group.captions': 'Live Captions',
      'group.help': 'Help',

      'reader.start': 'Read aloud',
      'reader.stop': 'Stop',
      'reader.hover': 'Hover to read',
      'reader.rate': 'Rate',
      'reader.volume': 'Volume',
      'reader.voice': 'Voice',
      'reader.voiceDefault': 'System default',

      'visual.zoomOut': 'Smaller text',
      'visual.zoomIn': 'Larger text',
      'visual.theme': 'Theme',
      'visual.theme.default': 'Default',
      'visual.theme.contrast': 'High contrast',
      'visual.theme.dark': 'Dark',
      'visual.theme.yellow': 'Yellow',
      'visual.theme.grayscale': 'Grayscale',
      'visual.lineHeight': 'Line height',
      'visual.crosshair': 'Crosshair',
      'visual.largeCursor': 'Large cursor',
      'visual.readingMode': 'Reading mode',

      'captions.start': 'Start captions',
      'captions.stop': 'Stop captions',
      'captions.clear': 'Clear',
      'captions.copy': 'Copy',
      'captions.export': 'Export TXT',
      'captions.position': 'Position',
      'captions.position.bottom': 'Bottom',
      'captions.position.top': 'Top',
      'captions.fontSize': 'Font size',
      'captions.unsupported': 'Speech recognition is not supported in this browser. A local or private ASR service can be plugged in (see docs).',
      'captions.error': 'Recognition error: {message}',
      'captions.noMicrophone': 'Microphone permission was not granted.',
      'captions.empty': 'When started, speech will appear here in real time.',

      'common.reset': 'Reset',
      'common.close': 'Close',
      'common.on': 'On',
      'common.off': 'Off',

      'help.text':
        'This layer enhances the site without modifying it: read text aloud, adjust size and contrast, and turn speech into visible captions. ' +
        'Settings stay on this device. TTS and recognition depend on browser and system voice packs; see "Limitations" in the docs.',

      'state.opened': 'Accessibility panel opened',
      'state.closed': 'Accessibility panel closed',
      'toast.copied': 'Copied to clipboard',
      'toast.exported': 'Captions exported',
      'toast.cleared': 'Captions cleared'
    }
  };

  function I18n(lang) {
    this.lang = normalize(lang);
  }

  function normalize(lang) {
    if (!lang) return 'zh-CN';
    if (dict[lang]) return lang;
    var base = String(lang).split('-')[0];
    return base === 'zh' ? 'zh-CN' : 'en';
  }

  I18n.prototype.setLang = function (lang) { this.lang = normalize(lang); };

  I18n.prototype.t = function (key, vars) {
    var source = dict[this.lang] || dict['en'];
    var str = source[key] != null ? source[key] : (dict['en'][key] != null ? dict['en'][key] : key);
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
      });
    }
    return str;
  };

  IL.i18n = { create: function (lang) { return new I18n(lang); } };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/reader.js ===== */
/*!
 * inclusive-layer / modules/reader
 * TTS 朗读：指读（悬停/聚焦）与连读（按 DOM 顺序遍历）。
 * 基于浏览器原生 SpeechSynthesis，无网络、无第三方依赖。
 */
(function (IL) {
  'use strict';

  var dom = IL.dom;

  // 连读时优先遍历的块级 / 交互元素
  var BLOCK_SELECTOR = [
    'p', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'td', 'th',
    'blockquote', 'figcaption', 'dd', 'dt', 'button', 'a', 'label',
    'summary', 'article', 'section', 'figcaption'
  ].join(',');

  function Reader(ctx) {
    this.ctx = ctx;
    this.cfg = ctx.config.reader;
    this.bus = ctx.bus;
    this.i18n = ctx.i18n;

    this.supported = typeof window.speechSynthesis !== 'undefined' &&
      typeof window.SpeechSynthesisUtterance !== 'undefined';

    this.queue = [];
    this.index = 0;
    this.currentEl = null;
    this.state = 'idle';
    this.stopped = true;
    this._lastHoverEl = null;
    this._hoverBound = false;
    this._voices = [];
    this._onVoicesChanged = this._loadVoices.bind(this);

    if (this.supported) this._bindVoices();
  }

  /* ---------- 语音包 ---------- */

  Reader.prototype._bindVoices = function () {
    this._loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = this._onVoicesChanged;
    }
  };

  Reader.prototype._loadVoices = function () {
    this._voices = window.speechSynthesis.getVoices() || [];
  };

  Reader.prototype.voices = function () {
    return this._voices.map(function (v) {
      return { uri: v.voiceURI, name: v.name, lang: v.lang, default: v.default };
    });
  };

  Reader.prototype._resolveVoice = function () {
    var uri = this.cfg.voiceURI;
    if (!uri) return null;
    for (var i = 0; i < this._voices.length; i++) {
      if (this._voices[i].voiceURI === uri) return this._voices[i];
    }
    return null;
  };

  /* ---------- 基础朗读 ---------- */

  Reader.prototype.speak = function (text, onend) {
    if (!this.supported) {
      this.bus.emit('reader:unsupported');
      if (onend) onend();
      return;
    }
    if (!text) { if (onend) onend(); return; }

    var self = this;
    var utter = new window.SpeechSynthesisUtterance(text);
    utter.rate = clamp(this.cfg.rate, 0.5, 2);
    utter.volume = clamp(this.cfg.volume, 0, 1);
    utter.lang = this.ctx.config.lang;
    var voice = this._resolveVoice();
    if (voice) utter.voice = voice;

    utter.onend = function () { if (onend) onend(); };
    utter.onerror = function (e) {
      IL.logger.warn('speech error', e && e.error);
      if (onend) onend();
    };

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  };

  Reader.prototype.readElement = function (el) {
    if (dom.isIgnored(el)) return;
    var text = dom.readableText(el);
    if (!text) return;
    this._highlight(el);
    this.speak(text);
  };

  /* ---------- 连读 ---------- */

  Reader.prototype._collect = function () {
    var nodes = document.querySelectorAll(BLOCK_SELECTOR);
    var list = [];
    Array.prototype.forEach.call(nodes, function (el) {
      if (dom.isIgnored(el) || !dom.isVisible(el)) return;
      var text = dom.readableText(el);
      if (!text) return;
      // 若祖先节点已在队列中，跳过嵌套子节点，避免重复朗读
      var ancestorQueued = list.some(function (item) { return item.contains(el); });
      if (!ancestorQueued) list.push(el);
    });
    return list;
  };

  Reader.prototype.startSequential = function () {
    if (!this.supported) { this.bus.emit('reader:unsupported'); return; }
    this.queue = this._collect();
    this.index = 0;
    this.stopped = false;
    this._setState('speaking');
    this._next();
  };

  Reader.prototype._next = function () {
    var self = this;
    if (this.stopped) return;
    if (this.index >= this.queue.length) { this.stop(); return; }

    var el = this.queue[this.index];
    this.index += 1;
    if (!dom.isVisible(el)) { this._next(); return; }

    var text = dom.readableText(el);
    if (!text) { this._next(); return; }

    this._highlight(el);
    this._scrollIntoView(el);
    this.bus.emit('reader:advance', { index: this.index, total: this.queue.length, text: text });

    this.speak(text, function () {
      if (!self.stopped) self._next();
    });
  };

  Reader.prototype.stop = function () {
    this.stopped = true;
    if (this.supported) window.speechSynthesis.cancel();
    this._clearHighlight();
    this._setState('idle');
  };

  /* ---------- 指读（悬停 / 聚焦） ---------- */

  Reader.prototype.setHoverRead = function (enabled) {
    this.cfg.hoverRead = !!enabled;
    if (enabled && !this._hoverBound) this._bindHover();
  };

  Reader.prototype._bindHover = function () {
    var self = this;
    this._hoverBound = true;
    document.addEventListener('mouseover', this._onHover = function (e) {
      if (!self.cfg.hoverRead) return;
      self._handlePointer(e.target);
    });
    document.addEventListener('focusin', this._onFocus = function (e) {
      if (!self.cfg.hoverRead) return;
      self._handlePointer(e.target);
    });
  };

  Reader.prototype._handlePointer = function (target) {
    var el = target && target.closest ? target.closest(BLOCK_SELECTOR) : null;
    if (!el || dom.isIgnored(el) || !dom.isVisible(el)) return;
    if (el === this._lastHoverEl) return;
    this._lastHoverEl = el;
    this.readElement(el);
    var self = this;
    setTimeout(function () { self._lastHoverEl = null; }, 600);
  };

  /* ---------- 高亮与滚动 ---------- */

  Reader.prototype._highlight = function (el) {
    if (!this.cfg.highlight) return;
    this._clearHighlight();
    this.currentEl = el;
    el.style.outline = '3px solid #1a73e8';
    el.style.outlineOffset = '2px';
    el.style.backgroundColor = 'rgba(26,115,232,0.12)';
  };

  Reader.prototype._clearHighlight = function () {
    if (this.currentEl) {
      this.currentEl.style.outline = '';
      this.currentEl.style.outlineOffset = '';
      this.currentEl.style.backgroundColor = '';
      this.currentEl = null;
    }
  };

  Reader.prototype._scrollIntoView = function (el) {
    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* older browsers */ }
  };

  /* ---------- 设置 ---------- */

  Reader.prototype.setRate = function (v) { this.cfg.rate = clamp(Number(v), 0.5, 2); };
  Reader.prototype.setVolume = function (v) { this.cfg.volume = clamp(Number(v), 0, 1); };
  Reader.prototype.setVoice = function (uri) { this.cfg.voiceURI = uri || ''; };

  Reader.prototype._setState = function (state) {
    this.state = state;
    this.bus.emit('reader:state', { state: state });
  };

  Reader.prototype.destroy = function () {
    this.stop();
    if (this.supported) {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    }
    if (this._hoverBound) {
      document.removeEventListener('mouseover', this._onHover);
      document.removeEventListener('focusin', this._onFocus);
    }
  };

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

  IL.modules = IL.modules || {};
  IL.modules.Reader = Reader;
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/visual.js ===== */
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


/* ===== modules/captions/provider.js ===== */
/*!
 * inclusive-layer / captions/provider
 * ASR 适配层：Provider 接口契约与注册中心。
 *
 * 一个 Provider 只需实现以下成员即可被字幕模块接入：
 *
 *   id        {string}            唯一标识，如 'web-speech'、'sherpa-onnx-wasm'
 *   label     {string}            展示名
 *   supported {function():boolean} 当前环境是否可用
 *   start     {function(opts)}    开始识别；opts = { lang, interim }
 *   stop      {function()}         停止识别并释放麦克风 / 连接
 *   on        {function(event, cb)}  订阅事件：
 *                                   'partial' -> { text, speaker? }
 *                                   'final'   -> { text, speaker? }
 *                                   'error'   -> { message }
 *                                   'state'   -> 'idle' | 'running' | 'error'
 *   off       {function(event, cb)} 取消订阅
 *
 * 说话人字段 speaker 为预留位：单通道识别可留空；支持声纹分离的 Provider 可填入 'spk1' 等。
 */
(function (IL) {
  'use strict';

  function Registry() {
    this.providers = {};
    this.order = [];
  }

  Registry.prototype.register = function (provider) {
    if (!provider || !provider.id) throw new Error('Provider 必须包含 id');
    this.providers[provider.id] = provider;
    if (this.order.indexOf(provider.id) === -1) this.order.push(provider.id);
    return provider;
  };

  Registry.prototype.get = function (id) {
    return this.providers[id] || null;
  };

  Registry.prototype.list = function () {
    var self = this;
    return this.order.map(function (id) { return self.providers[id]; });
  };

  /** 按名称解析；auto 时返回第一个 supported 的 Provider；都不可用返回 null。 */
  Registry.prototype.resolve = function (prefer) {
    if (prefer && prefer !== 'auto') return this.get(prefer);
    var found = this.list().filter(function (p) { return p.supported(); })[0];
    return found || null;
  };

  IL.captions = IL.captions || {};
  IL.captions.Registry = Registry;
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/captions/web-speech.js ===== */
/*!
 * inclusive-layer / captions/web-speech
 * 内置 Provider：浏览器 Web Speech 识别（webkitSpeechRecognition / SpeechRecognition）。
 *
 * 边界（详见 docs/asr-guide.md）：
 * - 仅采集默认麦克风输入，无法抓取系统音频或视频音轨；
 * - 无说话人分离；识别质量受浏览器厂商与网络影响；
 * - Firefox Android 不支持；Safari iOS 后台标签页行为不稳定。
 */
(function (IL) {
  'use strict';

  function WebSpeechProvider() {
    this.id = 'web-speech';
    this.label = 'Web Speech（浏览器内置）';
    this.recognition = null;
    this.stopped = true;
    this.handlers = {};
    this._restartTimer = null;
  }

  WebSpeechProvider.prototype.supported = function () {
    return typeof window.SpeechRecognition !== 'undefined' ||
      typeof window.webkitSpeechRecognition !== 'undefined';
  };

  WebSpeechProvider.prototype.on = function (event, cb) {
    (this.handlers[event] = this.handlers[event] || []).push(cb);
    return this;
  };

  WebSpeechProvider.prototype.off = function (event, cb) {
    if (!this.handlers[event]) return;
    this.handlers[event] = this.handlers[event].filter(function (h) { return h !== cb; });
  };

  WebSpeechProvider.prototype._emit = function (event, payload) {
    (this.handlers[event] || []).slice().forEach(function (cb) {
      try { cb(payload); } catch (e) { IL.logger.error('provider emit', event, e); }
    });
  };

  WebSpeechProvider.prototype.start = function (opts) {
    var Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) { this._emit('error', { message: 'unsupported' }); return; }

    this.stop();
    var rec = new Ctor();
    rec.lang = (opts && opts.lang) || 'zh-CN';
    rec.continuous = true;
    rec.interimResults = !(opts && opts.interim === false);
    rec.maxAlternatives = 1;

    var self = this;

    rec.onresult = function (event) {
      var interim = '';
      for (var i = event.resultIndex; i < event.results.length; i++) {
        var result = event.results[i];
        var text = result[0] ? result[0].transcript : '';
        if (result.isFinal) {
          if (text.trim()) self._emit('final', { text: text.trim(), speaker: '' });
        } else {
          interim += text;
        }
      }
      if (interim) self._emit('partial', { text: interim, speaker: '' });
    };

    rec.onerror = function (event) {
      var message = event && event.error ? event.error : 'unknown';
      if (message === 'not-allowed' || message === 'service-not-allowed') {
        self._emit('error', { message: 'no-microphone' });
      } else {
        self._emit('error', { message: message });
      }
      self._emit('state', 'error');
    };

    rec.onend = function () {
      // continuous 模式下部分浏览器会在静音后自动结束；未主动停止则自动重启续上
      if (!self.stopped) {
        self._restartTimer = setTimeout(function () {
          if (!self.stopped) { try { rec.start(); } catch (e) { /* ignore */ } }
        }, 200);
      }
    };

    this.recognition = rec;
    this.stopped = false;
    this._emit('state', 'running');
    try { rec.start(); } catch (e) { this._emit('error', { message: e && e.message }); }
  };

  WebSpeechProvider.prototype.stop = function () {
    this.stopped = true;
    if (this._restartTimer) { clearTimeout(this._restartTimer); this._restartTimer = null; }
    if (this.recognition) {
      try { this.recognition.abort(); } catch (e) { /* ignore */ }
      this.recognition = null;
    }
    this._emit('state', 'idle');
  };

  IL.captions = IL.captions || {};
  IL.captions.WebSpeechProvider = WebSpeechProvider;
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/captions/remote.js ===== */
/*!
 * inclusive-layer / captions/remote
 * 预留 Provider：对接本地 / 私有流式 ASR 服务（如本地 sherpa-onnx WebSocket 服务、
 * 企业私有转写网关）。首版提供 WebSocket 文本通道骨架，音频采集与声纹分离可在此扩展。
 *
 * 服务端消息契约（JSON 文本帧）：
 *   { "type": "partial", "text": "识别中…", "speaker": "spk1" }
 *   { "type": "final",   "text": "落定文本",  "speaker": "spk1" }
 *   { "type": "error",   "message": "错误说明" }
 *
 * 客户端可向服务端发送：{ "type": "start", "lang": "zh-CN" } / { "type": "stop" }。
 *
 * 用法（二次开发）：
 *   var remote = IL.captions.createRemoteProvider('ws://127.0.0.1:8080/asr');
 *   IL.api.registerProvider(remote);
 */
(function (IL) {
  'use strict';

  function RemoteProvider(url) {
    this.id = 'remote-stream';
    this.label = '本地 / 私有 ASR 服务';
    this.url = url || '';
    this.ws = null;
    this.handlers = {};
    this.stopped = true;
  }

  RemoteProvider.prototype.supported = function () {
    // 仅在显式配置了服务地址时视为可用；未配置不参与 auto 回退
    return !!this.url && typeof WebSocket !== 'undefined';
  };

  RemoteProvider.prototype.on = function (event, cb) {
    (this.handlers[event] = this.handlers[event] || []).push(cb);
    return this;
  };

  RemoteProvider.prototype.off = function (event, cb) {
    if (!this.handlers[event]) return;
    this.handlers[event] = this.handlers[event].filter(function (h) { return h !== cb; });
  };

  RemoteProvider.prototype._emit = function (event, payload) {
    (this.handlers[event] || []).slice().forEach(function (cb) {
      try { cb(payload); } catch (e) { IL.logger.error('remote provider', event, e); }
    });
  };

  RemoteProvider.prototype.start = function (opts) {
    var self = this;
    if (!this.url) { this._emit('error', { message: 'remote-url-not-configured' }); return; }

    try {
      this.ws = new WebSocket(this.url);
    } catch (e) {
      this._emit('error', { message: e && e.message });
      return;
    }

    this.ws.onopen = function () {
      self.stopped = false;
      self._emit('state', 'running');
      self.ws.send(JSON.stringify({ type: 'start', lang: (opts && opts.lang) || 'zh-CN' }));
    };

    this.ws.onmessage = function (ev) {
      var msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (msg.type === 'partial') self._emit('partial', { text: msg.text || '', speaker: msg.speaker || '' });
      else if (msg.type === 'final') self._emit('final', { text: msg.text || '', speaker: msg.speaker || '' });
      else if (msg.type === 'error') self._emit('error', { message: msg.message || 'remote error' });
    };

    this.ws.onerror = function () { self._emit('error', { message: 'ws-error' }); self._emit('state', 'error'); };
    this.ws.onclose = function () { if (!self.stopped) self._emit('state', 'idle'); };
  };

  RemoteProvider.prototype.stop = function () {
    this.stopped = true;
    if (this.ws) {
      try { this.ws.send(JSON.stringify({ type: 'stop' })); } catch (e) { /* ignore */ }
      try { this.ws.close(); } catch (e) { /* ignore */ }
      this.ws = null;
    }
    this._emit('state', 'idle');
  };

  IL.captions = IL.captions || {};
  IL.captions.RemoteProvider = RemoteProvider;
  IL.captions.createRemoteProvider = function (url) { return new RemoteProvider(url); };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/captions/index.js ===== */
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


/* ===== ui/widgets.js ===== */
/*!
 * inclusive-layer / ui/widgets
 * 通用控件工厂：按钮、开关、滑块、下拉选择。全部返回原生元素，由工具条挂载到 Shadow 内。
 */
(function (IL) {
  'use strict';

  function h(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function button(label, onClick, opts) {
    var btn = h('button', 'il-btn', label);
    btn.type = 'button';
    if (opts && opts.title) btn.title = opts.title;
    btn.addEventListener('click', function (e) { e.stopPropagation(); onClick && onClick(); });
    return btn;
  }

  function toggle(label, checked, onChange) {
    var wrap = h('label', 'il-toggle');
    var btn = h('button', 'il-toggle-btn', checked ? '●' : '○');
    btn.type = 'button';
    btn.setAttribute('role', 'switch');
    btn.setAttribute('aria-checked', checked ? 'true' : 'false');
    btn.addEventListener('click', function () {
      var next = !(btn.getAttribute('aria-checked') === 'true');
      btn.setAttribute('aria-checked', next ? 'true' : 'false');
      btn.textContent = next ? '●' : '○';
      onChange && onChange(next);
    });
    var span = h('span', 'il-toggle-label', label);
    wrap.appendChild(btn);
    wrap.appendChild(span);
    return wrap;
  }

  function range(label, min, max, step, value, onChange) {
    var wrap = h('label', 'il-range');
    var span = h('span', 'il-range-label', label);
    var input = document.createElement('input');
    input.type = 'range';
    input.min = min; input.max = max; input.step = step; input.value = value;
    var val = h('span', 'il-range-value', String(value));
    input.addEventListener('input', function () {
      val.textContent = input.value;
      onChange && onChange(Number(input.value));
    });
    wrap.appendChild(span);
    wrap.appendChild(input);
    wrap.appendChild(val);
    return wrap;
  }

  function select(label, options, value, onChange) {
    var wrap = h('label', 'il-select');
    var span = h('span', 'il-select-label', label);
    var sel = document.createElement('select');
    options.forEach(function (opt) {
      var o = document.createElement('option');
      o.value = opt.value;
      o.textContent = opt.label;
      if (opt.value === value) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () { onChange && onChange(sel.value); });
    wrap.appendChild(span);
    wrap.appendChild(sel);
    return wrap;
  }

  IL.ui = IL.ui || {};
  IL.ui.widgets = { button: button, toggle: toggle, range: range, select: select, h: h };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== ui/toast.js ===== */
/*!
 * inclusive-layer / ui/toast
 * 轻量临时提示条，挂在 Shadow 内，若干秒后自动消失。
 */
(function (IL) {
  'use strict';

  var timers = {};

  function show(shadowRoot, message, duration) {
    if (!shadowRoot) return;
    var tip = document.createElement('div');
    tip.className = 'il-toast';
    tip.textContent = message;
    shadowRoot.appendChild(tip);

    setTimeout(function () { tip.classList.add('is-show'); }, 10);

    var key = 't';
    if (timers[key]) clearTimeout(timers[key]);
    timers[key] = setTimeout(function () {
      tip.classList.remove('is-show');
      setTimeout(function () { tip.parentNode && tip.parentNode.removeChild(tip); }, 300);
    }, duration || 2200);
  }

  IL.ui = IL.ui || {};
  IL.ui.toast = { show: show };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== ui/toolbar.js ===== */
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


/* ===== api.js ===== */
/*!
 * inclusive-layer / api
 * 对外公共 API，挂载到 window.InclusiveLayer。
 */
(function (global, IL) {
  'use strict';

  function instance() { return IL._instance; }

  function ensure() {
    if (!IL._instance) IL.init({});
    return IL._instance;
  }

  IL.init = function (config) {
    if (IL._instance) IL.destroy();
    IL._instance = IL._createInstance(config || {});
    return IL.publicAPI();
  };

  IL.open = function () { ensure().toolbar.openPanel(); };
  IL.close = function () { ensure().toolbar.closePanel(); };
  IL.toggle = function () { ensure().toolbar.toggle(); };

  IL.on = function (event, handler) { ensure().ctx.bus.on(event, handler); return IL; };
  IL.off = function (event, handler) { ensure().ctx.bus.off(event, handler); return IL; };

  /** 注册自定义 ASR Provider（本地 sherpa-onnx / 私有转写网关等），见 docs/asr-guide.md。 */
  IL.registerProvider = function (provider) { ensure().registry.register(provider); return IL; };

  IL.setTheme = function (theme) { ensure().controllers.visual.setTheme(theme); return IL; };

  /** 恢复默认视觉/朗读/字幕设置，并清空本地持久化。 */
  IL.reset = function () {
    var inst = ensure();
    inst.controllers.reader.stop();
    inst.controllers.visual.reset();
    inst.controllers.captions.stop();
    inst.ctx.store.clear();
    inst.ctx.bus.emit('reset');
    return IL;
  };

  IL.destroy = function () {
    if (!IL._instance) return;
    var inst = IL._instance;
    try {
      inst.controllers.reader.destroy();
      inst.controllers.visual.destroy();
      inst.controllers.captions.destroy();
      inst.toolbar.destroy();
    } catch (e) { IL.logger.error('destroy', e); }
    var host = document.getElementById(IL.dom.HOST_ID);
    if (host && host.parentNode) host.parentNode.removeChild(host);
    IL._instance = null;
  };

  IL.state = function () {
    if (!IL._instance) return { initialized: false };
    var c = IL._instance.controllers;
    return {
      initialized: true,
      panelOpen: IL._instance.toolbar.open,
      reader: c.reader.state,
      captionsRunning: c.captions.running,
      theme: c.visual.cfg.theme,
      zoom: c.visual.cfg.zoom
    };
  };

  IL.publicAPI = function () {
    return {
      init: IL.init, open: IL.open, close: IL.close, toggle: IL.toggle,
      on: IL.on, off: IL.off, registerProvider: IL.registerProvider,
      setTheme: IL.setTheme, reset: IL.reset, destroy: IL.destroy,
      state: IL.state, version: IL.version
    };
  };

  // 自动初始化：页面可通过 window.InclusiveLayerConfig 覆盖默认配置；
  // 显式调用 InclusiveLayer.init(config) 会覆盖自动配置。
  function autoInit() {
    var cfg = global.InclusiveLayerConfig || {};
    if (cfg.autoInit !== false) IL.init(cfg);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }
})(window, window.InclusiveLayer = window.InclusiveLayer || {});

