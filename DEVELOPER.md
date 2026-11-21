# 开发说明（DEVELOPER）

面向想阅读源码、二次开发或贡献代码的开发者。

## 1. 架构概览

```
window.InclusiveLayer (IL)
├── core/        基础设施：配置、持久化、事件总线、DOM 工具、文案、日志
├── modules/     业务模块
│   ├── reader.js        TTS 朗读（指读 / 连读）
│   ├── visual.js        视觉辅助（缩放 / 主题 / 十字线 / 指针 / 阅读模式）
│   └── captions/        实时字幕
│       ├── provider.js      Provider 注册中心与接口契约
│       ├── web-speech.js     内置 Web Speech Provider
│       ├── remote.js         本地 / 私有 ASR WebSocket 骨架
│       └── index.js          字幕浮层控制器
├── ui/          界面：工具条、通用控件、Toast
├── api.js       对外公共 API 与自动初始化
└── inclusive-layer.js   命名空间、版本号、实例工厂
```

### 上下文（ctx）

`createInstance()` 组装出一个上下文对象，传给各模块：

```js
ctx = {
  config,      // 合并后的配置（默认值 <- 本地持久化 <- 用户配置）
  store,       // localStorage 容错封装
  bus,         // 事件总线
  i18n,        // 文案
  shadowRoot   // Shadow DOM 根节点（隔离 UI 挂载点）
}
```

控制器集合 `controllers = { reader, visual, captions }` 与 `toolbar` 由工厂创建并互相持有引用。

### 生命周期

- `init(config?)`：若已有实例先 `destroy()`，再 `_createInstance()` 重建。
- 模块构造函数只保存引用与绑定事件，不做重活；`toolbar.init()` 负责挂载入口与面板。
- `destroy()`：依次销毁 reader / visual / captions / toolbar，移除 Shadow Host 与全部注入样式。

## 2. 配置合并顺序

```
IL.config.DEFAULTS  ←  localStorage 持久化  ←  init(userConfig)
```

`config.resolve()` 深合并；`store` 在存储被禁用时自动降级到内存，不抛异常。

## 3. 构建

零第三方依赖。`scripts/build.js` 按 `MANIFEST` 顺序拼接源码为单文件：

```bash
npm run build
# 产物：dist/inclusive-layer.js（IIFE）、dist/inclusive-layer.css
```

- 源码为普通脚本（非 ES Module），每个文件通过 `window.InclusiveLayer = window.InclusiveLayer || {}` 挂命名空间，便于直接按顺序在页面调试。
- 新增源码文件时，记得同步更新 `scripts/build.js` 的 `MANIFEST` 顺序。

## 4. 扩展点

### 4.1 新增 ASR Provider

实现 [asr-guide.md](docs/asr-guide.md) 第 2 节的接口契约，调用 `InclusiveLayer.registerProvider(provider)` 注册；
配置 `captions.provider` 指定该 Provider，或留 `auto` 让其按 `supported()` 回退。

### 4.2 新增视觉主题

1. 在 `src/modules/visual.js` 的 `THEME_CSS` 增加主题 CSS；
2. 在 `config.js` 的 `visual.theme` 注释与 README 配置表补充取值；
3. 在 `ui/toolbar.js` 的主题下拉选项中加入对应文案（`i18n` 键 `visual.theme.<key>`）。

### 4.3 新增面板控件

在 `ui/widgets.js` 复用现有控件工厂（`button / toggle / range / select`），在对应分组的 `_build*Group()` 中挂载，
读写控制器配置方法；需要持久化的配置在 `config.js` 默认值中声明。

### 4.4 新增事件

通过 `ctx.bus.on/off/emit` 收发；在 README「事件」表登记载荷结构。

## 5. 编码约定

- **无第三方运行时依赖**；如确需引入，优先评估体积、隐私与可离线性。
- DOM 操作需容错：元素可能不存在、属性可能缺失；避免假设浏览器 API 一定可用（先特性检测）。
- 作用于宿主页面的样式必须通过 `dom.injectHostStyle(id, css)` 注入，并在 `destroy()` 中可清理；
  隔离 UI 一律挂到 `shadowRoot`。
- 文案走 `i18n.t(key)`，不要在代码里硬编码中文 / 英文。
- 注释使用中文，复杂逻辑说明「为什么」，而非复述代码。
- 不使用 ES Module `import/export`（构建为拼接单文件）；不使用需要转译的新语法。

## 6. 本地调试

1. `npm run build` 生成 `dist/`；
2. 直接用浏览器打开 `demo/index.html`（file:// 亦可，产物为普通脚本，不受 ES Module CORS 限制）；
3. 控制台可用 `InclusiveLayer.state()` 查看状态，`InclusiveLayer.reset()` 恢复默认。

开发期也可在 HTML 中按 `MANIFEST` 顺序逐个引入 `src/` 下脚本与 `src/inclusive-layer.css`，便于断点调试。

## 7. 自测路径

- [ ] 打开 / 关闭面板，`Esc` 可关闭。
- [ ] 连读：逐段朗读、高亮跟随、停止后清高亮。
- [ ] 视觉：缩放、四套主题、行距、十字线、指针、阅读模式切换生效；destroy 后无残留样式。
- [ ] 字幕：开启 → 临时 / 落定文本区分；复制、导出、清空可用；不支持时给出提示。
- [ ] 刷新页面后持久化设置生效；`reset()` 后回到默认并清空存储。
- [ ] 控制台无报错；无对宿主页面全局变量 / 样式的污染。
