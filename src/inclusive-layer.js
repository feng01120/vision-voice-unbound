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
