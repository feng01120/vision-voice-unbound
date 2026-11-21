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
