/*!
 * 启明通听 · Vision & Voice Unbound
 * 面向视障、听障、读写障碍、肢体障碍及老年人群的可嵌入网页无障碍增强工具条。
 *
 * 产品显示名：启明通听 / Vision & Voice Unbound。
 * 内部命名空间、文件名与全局 API 仍沿用 inclusive-layer，以保持已有接入兼容。
 *
 * 源码按依赖顺序拆分在 src/ 下；scripts/build.js 按 manifest 合并为单文件
 * dist/inclusive-layer.js（IIFE），并把 Shadow UI 样式内联为 IL.css（一条脚本即可接入）。
 */
(function (global, IL) {
  'use strict';

  IL.version = '0.3.2';
  IL.productName = '启明通听';
  IL.productNameEn = 'Vision & Voice Unbound';
  IL._instance = null;

  // 记录脚本自身地址，供中文增强包按相对路径加载
  try {
    var current = document.currentScript;
    IL._baseUrl = current && current.src ? current.src.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : '';
  } catch (e) { IL._baseUrl = ''; }

  function createInstance(userConfig) {
    var store = IL.store.create(IL.config.DEFAULTS.storageKey);
    var saved = store.get() || {};
    var config = IL.config.resolve(IL.config.deepMerge(saved, userConfig || {}));
    IL.configNow = config;
    IL.logger.enable(!!config.debug);

    var ctx = {
      config: config,
      store: store,
      bus: IL.bus.create(),
      i18n: IL.i18n.create(config.lang),
      shadowRoot: IL.dom.ensureShadowHost(),
      currentPreset: null
    };

    // 保存配置到 localStorage（节流，避免滑块高频写入）
    var saveTimer = null;
    ctx.saveConfig = function () {
      if (!config.persist) return;
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        saveTimer = null;
        try {
          store.replace({
            lang: config.lang,
            shortcuts: config.shortcuts,
            reader: config.reader,
            visual: config.visual,
            captions: config.captions,
            sherpa: config.sherpa
          });
        } catch (e) {
          IL.logger.warn('persist failed', e);
        }
      }, 150);
    };

    // ASR Provider 注册中心
    var registry = new IL.captions.Registry();
    // 注册顺序即 auto 的优先顺序：已配置的本地 sherpa 优先于浏览器识别，
    // 扩展桥需要显式启动（autoEligible=false），避免页面悄悄走外部采集。
    registry.register(new IL.captions.SherpaProvider(ctx));
    registry.register(new IL.captions.WebSpeechProvider());
    registry.register(new IL.captions.ExternalProvider(ctx));

    var controllers = {
      reader: new IL.modules.Reader(ctx),
      visual: new IL.modules.Visual(ctx),
      structure: new IL.modules.Structure(ctx),
      captions: new IL.modules.Captions(ctx, registry)
    };
    ctx.registry = registry;

    var toolbar = new IL.ui.Toolbar(ctx, controllers);
    ctx.toolbar = toolbar;
    toolbar.init();

    ctx.bus.on('toast', function (p) {
      IL.ui.toast.show(ctx.shadowRoot, p && p.message);
    });

    // 应用 URL hash 里的分享配置（预设优先，再由具体项覆盖）
    applyHashConfig(ctx, controllers, registry);

    controllers.visual.applyAll();

    // SPA 跟随：路由变化或正文候选 DOM 变动后，刷新正文范围与页面导航。
    var pageWatch = new IL.modules.PageWatch(ctx, controllers, toolbar);
    ctx.pageWatch = pageWatch;
    pageWatch.start();

    return { ctx: ctx, controllers: controllers, toolbar: toolbar, registry: registry, pageWatch: pageWatch };
  }

  function applyHashConfig(ctx, controllers, registry) {
    var h = IL.hash.read();
    if (!h) return;

    if (h.preset) {
      IL.modules.presets.apply(h.preset, ctx, controllers);
      ctx.currentPreset = h.preset;
    }
    if (h.theme) controllers.visual.setTheme(h.theme);
    if (h.zoomMode) controllers.visual.setZoomMode(h.zoomMode);
    if (h.zoom) controllers.visual.setZoom(h.zoom);
    if (h.ruler != null) controllers.visual.setReadingRuler(h.ruler);
    if (h.size) ctx.config.captions.fontSize = h.size;
    if (h.pos) ctx.config.captions.position = h.pos;
    if (h.transform) ctx.config.captions.transform = h.transform;
    if (h.display) ctx.config.captions.displayMode = h.display;
    controllers.captions.refreshChrome();
    // 分享链接里已经指定拼音/简繁时预加载中文包，避免用户等到第一句字幕才看到“需要加载”的提示
    if (h.transform && h.transform !== 'none' && IL.loadZhPack) {
      IL.loadZhPack().then(function () {
        controllers.captions.refreshChrome();
      }).catch(function () { /* 提示由字幕模块在渲染时给出 */ });
    }
    if (h.caps) {
      // 分享链接不再“静默抢麦克风”：扩展桥没有页面采集，可以直接开；
      // 其余 Provider 只有在权限已授予时才自动启动，否则只打开面板等用户点击。
      var providerId = ctx.config.captions.provider;
      var begin = function () { setTimeout(function () { controllers.captions.start(); }, 300); };
      if (providerId === 'extension') {
        begin();
      } else if (navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({ name: 'microphone' }).then(function (st) {
          if (st.state === 'granted') begin();
          else {
            ctx.toolbar.openPanel();
            ctx.bus.emit('toast', { message: ctx.i18n.t('toast.capsManual') });
          }
        }).catch(function () { ctx.toolbar.openPanel(); });
      } else {
        ctx.toolbar.openPanel();
      }
    }
  }

  IL._createInstance = createInstance;
})(window, window.InclusiveLayer = window.InclusiveLayer || {});
