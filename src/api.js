/*!
 * inclusive-layer / api
 * 对外公共 API，挂载到 window.InclusiveLayer。
 */
(function (global, IL) {
  'use strict';

  var zhPromise = null;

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

  /** 注册自定义 ASR Provider（本地 sherpa / 私有网关 / 扩展桥），见 docs/asr-guide.md。 */
  IL.registerProvider = function (provider) {
    ensure().registry.register(provider);
    return IL;
  };

  IL.unregisterProvider = function (id) {
    if (IL._instance) IL._instance.registry.unregister(id);
    return IL;
  };

  IL.setTheme = function (theme) { ensure().controllers.visual.setTheme(theme); return IL; };
  IL.setPreset = function (name) {
    var inst = ensure();
    IL.modules.presets.apply(name, inst.ctx, inst.controllers);
    inst.ctx.currentPreset = name;
    inst.toolbar.render();
    return IL;
  };

  IL.reset = function () {
    var inst = ensure();
    inst.toolbar.resetAll();
    return IL;
  };

  IL.destroy = function () {
    if (!IL._instance) return;
    var inst = IL._instance;
    try {
      if (inst.pageWatch) inst.pageWatch.stop();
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
    var inst = IL._instance;
    var c = inst.controllers;
    return {
      initialized: true,
      panelOpen: inst.toolbar.open,
      reader: c.reader.state,
      readerProgress: { index: c.reader.index, total: c.reader.queue.length },
      captionsRunning: c.captions.running,
      captionsCount: c.captions.entries.length,
      provider: c.captions.provider ? c.captions.provider.id : '',
      theme: c.visual.cfg.theme,
      zoom: c.visual.cfg.zoom,
      zoomMode: c.visual.cfg.zoomMode,
      preset: inst.ctx.currentPreset,
      content: IL.describeContent(),
      scope: c.reader.getScope ? c.reader.getScope() : null,
      bigText: !!(c.reader.cfg && c.reader.cfg.bigText),
      zhPack: !!(IL.zh && IL.zh.ready)
    };
  };

  /** 朗读一段外部文本（不依赖页面 DOM） */
  IL.speak = function (text) { ensure().controllers.reader.readText(text); return IL; };
  IL.stopSpeaking = function () { if (IL._instance) IL._instance.controllers.reader.stop(); return IL; };

  /** 正文识别：返回 { detected, length, tag, reason }，供接入方做埋点/提示 */
  IL.describeContent = function () { return IL.content ? IL.content.describe() : { detected: false, length: 0, tag: 'body', reason: 'no-content-module' }; };
  IL.findMain = function () { return IL.content ? IL.content.findMain(true) : { el: document.body, detected: false, length: 0, reason: 'no-content-module' }; };
  IL.readMain = function () {
    var main = IL.findMain();
    if (main && main.el) ensure().controllers.reader.readElement(main.el);
    return IL;
  };
  IL.setMainContentOnly = function (on) { ensure().controllers.reader.setMainContentOnly(on); return IL; };
  IL.setBigText = function (on) { ensure().controllers.reader.setBigText(on); return IL; };

  /** 页面结构导航：标题 / 地标 / 链接，返回纯数据列表（元素引用供 jump 使用） */
  IL.scanStructure = function () { return IL.structure ? IL.structure.scan() : { headings: [], landmarks: [], links: [], quick: [], counts: { headings: 0, landmarks: 0, links: 0, quick: 0 } }; };
  IL.jumpTo = function (el) { return IL.structure ? IL.structure.jump(el) : false; };

  /** SPA / 长页内容变化后立即刷新正文范围与页面导航；返回是否执行了刷新。 */
  IL.refreshPage = function () {
    var inst = ensure();
    if (inst.pageWatch) return inst.pageWatch.now('manual');
    if (inst.toolbar.open) inst.toolbar.refreshPageViews();
    return false;
  };

  /** 字幕：启动 / 停止（供扩展注入、页面自定义按钮调用） */
  IL.startCaptions = function () { ensure().controllers.captions.start(); return IL; };
  IL.stopCaptions = function () { if (IL._instance) IL._instance.controllers.captions.stop(); return IL; };

  /** 字幕：导出当前记录（不触发下载时可用 plainText） */
  IL.getTranscript = function () {
    if (!IL._instance) return [];
    return IL._instance.controllers.captions.entries.map(function (e) {
      return { text: e.text, speaker: e.speaker, time: e.t };
    });
  };

  /** 页面自检，返回结构化结果（不打开面板也可调用） */
  IL.audit = function () { return IL.modules.audit.run(); };

  /**
   * 加载中文增强包（拼音 / 简繁）。已加载则直接 resolve。
   * 地址优先取 config.zhPackUrl，其次按脚本目录推导。
   */
  IL.loadZhPack = function () {
    if (IL.zh && IL.zh.ready) return Promise.resolve();
    if (zhPromise) return zhPromise;

    var cfg = IL.configNow || {};
    var url = cfg.zhPackUrl;
    if (!url && IL._baseUrl) url = IL._baseUrl + 'inclusive-layer-zh.js';
    if (!url) url = 'inclusive-layer-zh.js';

    zhPromise = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = url;
      script.async = true;
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        script.onload = script.onerror = null;
        if (script.parentNode) script.parentNode.removeChild(script);
        reject(new Error('zh-pack-timeout'));
      }, 8000);
      script.onload = function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (IL.zh && IL.zh.ready) resolve();
        else reject(new Error('zh-pack-empty'));
      };
      script.onerror = function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(new Error('zh-pack-load-failed'));
      };
      document.head.appendChild(script);
    }).catch(function (err) {
      zhPromise = null;
      throw err;
    });

    return zhPromise;
  };

  IL.publicAPI = function () {
    return {
      init: IL.init, open: IL.open, close: IL.close, toggle: IL.toggle,
      on: IL.on, off: IL.off,
      registerProvider: IL.registerProvider, unregisterProvider: IL.unregisterProvider,
      setTheme: IL.setTheme, setPreset: IL.setPreset,
      reset: IL.reset, destroy: IL.destroy, state: IL.state,
      speak: IL.speak, stopSpeaking: IL.stopSpeaking,
      describeContent: IL.describeContent, findMain: IL.findMain, readMain: IL.readMain,
      setMainContentOnly: IL.setMainContentOnly, setBigText: IL.setBigText,
      scanStructure: IL.scanStructure, jumpTo: IL.jumpTo, refreshPage: IL.refreshPage,
      startCaptions: IL.startCaptions, stopCaptions: IL.stopCaptions,
      getTranscript: IL.getTranscript, audit: IL.audit,
      loadZhPack: IL.loadZhPack,
      version: IL.version
    };
  };

  // 自动初始化：页面可通过 window.InclusiveLayerConfig 覆盖默认配置。
  // 若页面已显式调用 init，或同一脚本被重复注入，则跳过，避免重复挂载与状态丢失。
  function autoInit() {
    if (IL._instance) return;
    var cfg = global.InclusiveLayerConfig || {};
    if (cfg.autoInit === false) return;
    IL.init(cfg);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }
})(window, window.InclusiveLayer = window.InclusiveLayer || {});
