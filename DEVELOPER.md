# 启明通听开发说明

面向要读源码、改行为或提 PR 的开发者。用户向文档见 [README](README.md) 与 [docs/](docs/)。

产品显示名为 **启明通听（Vision & Voice Unbound）**；源码目录、文件名与全局 API 仍沿用 `inclusive-layer`，以保持兼容。

## 1. 运行与构建

```bash
npm install                 # 仅开发依赖：jsdom、puppeteer-core、ws、拼音/简繁数据
node scripts/build.js       # dist/inclusive-layer.js（内联 CSS）
node scripts/build-zh.js    # dist/inclusive-layer-zh.js（可选中文包）
node scripts/serve.js       # 静态服务 + demo，默认 8099
npm test                    # jsdom 单测 + 服务端单测
npm run test:asr            # Node ↔ Python mock WebSocket 集成
npm run test:e2e            # Edge 无头 + 假麦克风
```

Node ≥ 18。Windows 上 `python` 可用即可；Linux/macOS 可用 `python3`，命令按环境替换。

## 2. 目录

```
src/
  inclusive-layer.js     命名空间、版本、实例工厂、hash 应用
  api.js                 公共 API 与自动初始化
  core/
    logger.js            调试日志
    config.js            默认配置、深合并、deepFreeze
    store.js             localStorage 容错封装
    bus.js               实例事件总线
    dom.js               Shadow host、样式注入、可忽略节点判断
    i18n.js              中英文案
    hash.js              #il= 解析/生成与白名单
    shortcuts.js         Alt+A/R/C
  modules/
    content.js           正文识别：候选扫描、链接密度、分数与保守回退
    reader.js            TTS：收集、分句、连读、指读、选区、句/词高亮、大字幕
    visual.js            缩放/主题/间距/阅读尺/纯文本/大指针
    structure.js         页面导航：标题/地标/链接/便民入口与跳转定位
    page-watch.js        SPA 跟随：history 钩子 + 正文候选 MutationObserver + 防抖/节流
    presets.js           预设组合
    audit.js             11 条静态检查与 Markdown 报告
    captions/
      provider.js        Provider 契约 + 注册中心（注册顺序即 auto 优先级）
      transforms.js      拼音/简繁（依赖中文包数据）
      audio.js           getUserMedia → AudioContext → PCM16
      web-speech.js      浏览器 SpeechRecognition
      sherpa-ws.js       本地/私有 WebSocket + 重连
      external.js        扩展 postMessage 桥
      index.js           字幕控制器：渲染、导出、说话人、去重
  ui/
    widgets.js           按钮/开关/滑块/下拉等无框架控件
    toast.js             轻提示
    toolbar.js           面板、分组、预设、分享、自检入口
  zh/pack.js             中文包入口（注册 transforms 数据）
  inclusive-layer.css    Shadow UI 样式（构建时内联）
```

`scripts/build.js` 的 `MANIFEST` 决定拼接顺序，新增源文件必须插到依赖之前（例如 Provider 要在 `index.js` 前）。

## 3. 一次初始化的调用链

```text
script load
  → api.js autoInit()
  → IL.init(cfg)
  → createInstance(userConfig)
      store 读取持久化 → config.resolve(saved + userConfig)
      IL.configNow = config
      dom.ensureShadowHost()          固定 id=inclusive-layer-host
      new Registry() + 注册 sherpa/web-speech/extension
      new Reader / Visual / Structure / Captions
      ctx.registry = registry         ← 面板渲染字幕区需要
      new Toolbar + init()
      applyHashConfig()
      visual.applyAll()
      new PageWatch(ctx, controllers, toolbar) + start()
```

要点：

- **默认配置必须深拷贝**：`config.resolve` 基于冻结的 `DEFAULTS`，任何运行时修改都落到副本；否则“复位”会回到被污染的值。
- **UI 只通过 `ctx` 拿依赖**：面板渲染时 registry 不在 controllers 里，必须挂到 `ctx`。
- **字幕渲染前惰性 `attach()`**：面板没打开时 `_list` 还不存在。
- **页面观察器必须最后启动**：`PageWatch` 依赖 `ctx.bus`、`Toolbar.refreshPageViews()` 和 `IL.content.invalidate()`；启动前要先完成 hash 配置与视觉应用，避免把初始化自身当成页面变化。
- **PageWatch 的边界**：监听 URL 变化（popstate/hashchange/pushState/replaceState）、正文候选/标题的 `childList` 变动，以及 `main` / `[role=main]` / 政务主容器的 `hidden` / `aria-hidden` / `class` / `style` 属性切换；不扫描整页，也不进入 iframe / Shadow DOM。`check(manual)` 是唯一刷新入口，`now()` 供手动刷新；`stop()` 恢复 history 原方法并断开 observer。
- **销毁顺序**：reader → visual → captions → toolbar，再移除 host；`destroy()` 必须释放麦克风、TTS、定时器与事件监听。

## 4. 样式注入（为什么一条脚本就够）

`build.js` 把 `src/inclusive-layer.css` 读成字符串，生成：

```js
IL.css = "..."   // JSON.stringify 后的整份样式
```

`dom.applyShadowStyles(shadowRoot)`：

1. 优先 `new CSSStyleSheet()` + `replaceSync(IL.css)`，塞进 `shadowRoot.adoptedStyleSheets`；
2. 不支持时创建 `<style>`，设置 `textContent`，必要时带 `styleNonce`；
3. 宿主页面的 `<link>` 样式表**不会**穿过 Shadow 边界，这是 0.1 的真实缺陷，不要再引外部 CSS。

修改 `src/inclusive-layer.css` 后必须重新 `build`，否则 dist 里的内联副本不会变。`dist/inclusive-layer.css` 仅作阅读/差异参考。

## 5. 字幕 Provider 开发

契约、事件与协议见 [docs/asr-guide.md](docs/asr-guide.md)。代码侧约束：

- `Registry.register()` 顺序决定 `auto` 优先级；`autoEligible === false` 的 Provider 不会被 `auto` 选中。
- `Captions._bindProvider()` 每次启动都先解绑旧回调；Provider 自己不要重复 `on()`。
- `start(opts)` 的 `opts = { lang, interim, source }`；`source` 为 `mic` 或 `external`。
- `final` 只追加新句；`Captions` 会对同文同人 1.5 秒内去重。
- 失败分支必须释放采集：`SherpaProvider` 在 WS 错误、麦克风失败、`error` 消息时都会 `_stopCapture()`。
- 服务端 `error`/`origin-not-allowed` 会先停采集再提示，避免“报错了还在录”。

## 6. 本地服务

`server/asr_server.py` 不依赖第三方 WebSocket 库，自己实现 RFC6455：

- 握手：校验 `Upgrade: websocket`、`Sec-WebSocket-Key`，回 101；
- 帧：支持分片、掩码解析、ping/pong、close；
- 每连接一个有界发送队列，广播只入队不阻塞 accept；
- 默认最大 32 连接、文本消息 64 KB、Origin 白名单；
- `MockEngine` 按音频时长推进示例文本；`SherpaEngine` 懒加载模型，`SpeakerTracker` 做在线聚类（上限 6）。

新增引擎：实现 `start(sample_rate)`、`accept(frame)`、`finish()` 风格的最小接口即可，参考现有两个类。

## 7. 扩展

MV3 链路：

```text
点击扩展图标
  → background: 注入 content.js（幂等）→ 注入 vendor/inclusive-layer.js
  → executeScript bootPage：若页面在跑别的 Provider 先 stop，再切 extension/external
  → chrome.tabCapture.getMediaStreamId → offscreen
  → offscreen: getUserMedia(tab) → AudioContext → PCM16 → WS
  → WS final/partial → offscreen → background → content → window.postMessage
  → 页面 ExternalProvider → 字幕 UI
```

注意：

- `content.js` 用 `window.__IL_CONTENT_READY__` 防重复注入；
- `bootPage` 必须等增强层真正初始化成功再开采集，失败要关 offscreen 并把 badge 置 `!`；
- offscreen 等 `ready` 最多 5 秒；停止时延迟 300 ms 关 WS，避免丢最后一句；
- `extension/vendor/` 需手动放构建产物，详见 `extension/README.md`。

## 8. 测试结构

| 文件 | 作用 |
| --- | --- |
| `tests/helpers.js` | jsdom 环境、语音/媒体/权限桩、加载 dist |
| `tests/unit.test.js` | 38 项行为测试（使用 dist，改源码后先 build） |
| `tests/gov-regression.test.js` | 3 项真实政务页回归：中国政府网 UCAP、云南 TRS、短页回退 |
| `tests/fixtures/gov/` | 政务页静态快照与来源说明，不执行页面脚本 |
| `server/test_units.py` | Origin、说话人上限、mock 推进 |
| `tests/sherpa-mock.test.mjs` | 启 Python mock + Node WS 客户端，验证协议 |
| `tests/sherpa-real.test.mjs` | 有模型才跑；验证真实识别与说话人 |
| `tests/e2e.test.mjs` | Edge 无头 + 假麦克风，跑页面→采集→WS→字幕 DOM |

单测直接读 `dist/`，所以**改 `src/` 后先 `npm run build` 再跑测试**，否则测的是旧包。E2E 需要本机 Edge 路径与
`--use-fake-device-for-media-stream`，页面 origin 必须是 localhost/127.0.0.1 才被服务端 Origin 放行。

## 9. 代码约定

- 原生 ES5 风格 IIFE（`var`/`prototype`），不引入运行时框架；构建只拼接、不转译。
- 所有用户可见文案走 `i18n.t()`，中英各一份；新增键两边都补。
- 所有注入样式带 `il-` 前缀或限定在 Shadow 内；宿主页面样式只通过 `[data-il-style]` 单点注入并在销毁时移除。
- 可忽略节点统一用 `IL.dom.isIgnored()`：`data-a11y-ignore`、`.a11y-hide`、`aria-hidden="true"` 祖先、工具条自身。
- 事件名用 `模块:动作`（`reader:state`、`captions:state`），载荷保持可序列化。
- 新增配置项必须进 `DEFAULTS`，并考虑持久化白名单（`ctx.saveConfig`）。

## 10. 发布检查

```bash
npm run build:all
node --check dist/inclusive-layer.js
node --check dist/inclusive-layer-zh.js
npm test
npm run test:asr
# 有模型时：IL_MODEL_DIR=... npm run test:asr:real
npm run test:e2e
```

再手动确认：一条脚本接入无 CSS、Shadow 样式生效、分享链接不抢麦克风、扩展停止后麦克风指示灯熄灭。
