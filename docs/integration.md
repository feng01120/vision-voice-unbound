# 站点接入指南

面向站点开发与内容方：如何引入 **启明通听（Vision & Voice Unbound）**、覆盖配置、调用 API，以及让朗读/字幕更准确需要配合的页面标注。包名、文件名与全局 API 仍沿用 `inclusive-layer`。

## 1. 引入

```html
<script src="/assets/inclusive-layer/inclusive-layer.js"></script>
```

- **不需要**单独引 CSS。`scripts/build.js` 会把 `src/inclusive-layer.css` 内联成 `IL.css`，运行时用
  `adoptedStyleSheets` 注入 Shadow DOM；不支持构造样式表时回退 `<style>`。
- 脚本默认在 `DOMContentLoaded` 后自动初始化。要覆盖配置，在脚本**之前**设置 `window.InclusiveLayerConfig`。
- 同一脚本重复注入会跳过第二次初始化（`IL._instance` 守卫）；扩展注入也走同一入口。
- 已有入口按钮时用 `entrySelector` 复用；没有则自动生成右下角悬浮入口。

```html
<script>
  window.InclusiveLayerConfig = {
    lang: 'zh-CN',
    entrySelector: '#a11yToggle, .a11y-entry',
    captions: { provider: 'auto', audioSource: 'mic' }
  };
</script>
<script src="/assets/inclusive-layer/inclusive-layer.js"></script>
```

严格 CSP（禁止 `unsafe-inline`）的站点：给 `styleNonce` 传当前页面的 nonce，注入的 `<style>` 会带上该属性；
若浏览器支持 `adoptedStyleSheets`，通常不触发 CSP 的内联样式限制，但仍建议设置。

## 2. 配置项

所有键可只写需要覆盖的部分，内部做深合并；默认值被冻结，运行时修改不会污染下一次初始化。

| 键 | 默认 | 说明 |
| --- | --- | --- |
| `lang` | `'zh-CN'` | 界面语言与识别/朗读语言偏好；支持 `zh-CN` / `en` |
| `entrySelector` | `'#a11yToggle, .a11y-entry, [data-a11y-entry]'` | 复用页面已有入口；命中多个取第一个 |
| `persist` | `true` | 是否把设置写入 `localStorage` |
| `storageKey` | `'inclusive-layer:settings'` | 存储键；多实例/多站点可分别设置 |
| `zhPackUrl` | `''` | 中文增强包地址；留空按脚本目录推导 `inclusive-layer-zh.js` |
| `styleNonce` | `''` | 严格 CSP 的 nonce |
| `autoInit` | `true` | 设 `false` 后需手动 `InclusiveLayer.init()` |
| `debug` | `false` | 输出调试日志 |
| `shortcuts.enabled` | `true` | 是否启用快捷键 |
| `shortcuts.open/read/captions` | `alt+a` / `alt+r` / `alt+c` | 组合键；输入框内不触发 |
| `reader.hoverRead` | `false` | 悬停/聚焦即朗读，默认关闭避免误触 |
| `reader.selectionRead` | `true` | 允许朗读选区 |
| `reader.rate` / `volume` / `voiceURI` | `1` / `1` / `''` | 语速、音量、系统语音 URI |
| `reader.chunk` / `maxChunk` | `true` / `160` | 长文本按句切分，规避单条朗读被截断 |
| `reader.skipHidden` | `true` | 跳过不可见节点 |
| `reader.mainContentOnly` | `true` | 连读只读识别出的正文；识别没把握时自动回退整页 |
| `reader.bigText` | `false` | 朗读跟随大字幕浮层；适合政务大厅、老年用户 |
| `reader.bigTextSize` | `32` | 大字幕字号，运行时限制 `20–56px` |
| `visual.zoomMode` | `'page'` | `page` 整页缩放；`text` 逐元素字号（不改 fixed 定位） |
| `visual.zoom` | `1` | `0.8–2` |
| `visual.theme` | `'default'` | `default` / `contrast` / `dark` / `yellow` / `grayscale` |
| `visual.textSpacing` | `false` | 一键应用 WCAG 1.4.12 文本间距 |
| `visual.lineHeight` / `letterSpacing` / `wordSpacing` / `paragraphSpacing` | `1.6` / `0` / `0` / `0` | 手动微调 |
| `visual.textAlignLeft` | `false` | 强制左对齐，降低阅读障碍用户的跳行 |
| `visual.dyslexiaFont` | `false` | 易读字体栈 |
| `visual.readingRuler` / `rulerHeight` | `false` / `34` | 阅读尺与高度 |
| `visual.linkHighlight` | `false` | 链接高亮 |
| `visual.hideImages` | `false` | 隐藏图片，降低干扰 |
| `visual.pauseAnimations` | `false` | 暂停 CSS 动画/过渡 |
| `visual.largeCursor` / `crosshair` | `false` / `false` | 大指针 / 十字线 |
| `visual.readingMode` | `false` | 纯文本阅读模式 |
| `captions.provider` | `'auto'` | `auto` / `web-speech` / `sherpa-ws` / `extension` / 自定义 id |
| `captions.audioSource` | `'mic'` | `mic` 自己采集；`external` 由扩展推送 |
| `captions.position` / `fontSize` | `'bottom'` / `'md'` | 字幕位置与字号 |
| `captions.maxLines` | `20` | 历史保留行数 |
| `captions.showInterim` | `true` | 显示识别中的临时文本 |
| `captions.displayMode` | `'history'` | `history` / `latest` |
| `captions.transform` | `'none'` | `none` / `s2t` / `t2s` / `pinyin`（后三者需中文包） |
| `captions.speakers` | `true` | 显示说话人标签（Provider 提供时） |
| `captions.draggable` | `true` | 字幕可拖拽 |
| `captions.exportFormat` | `'txt'` | `txt` / `srt` / `vtt` / `md` |
| `sherpa.url` | `''` | 本地服务地址，如 `ws://127.0.0.1:8765` |
| `sherpa.reconnect` / `maxRetries` / `sampleRate` | `true` / `4` / `16000` | 断线重连与采样率 |
| `audit.enabled` / `presets.enabled` | `true` | 关闭自检/预设模块 |

`provider: 'auto'` 按注册顺序选第一个可用项：已配置 `sherpa.url` 时优先本地 sherpa，
否则回退浏览器 `web-speech`。扩展 Provider 的 `autoEligible=false`，不会因为页面里存在桥就被自动选中；
扩展启动时会显式把页面配置切到 `provider='extension'`、`audioSource='external'`。

## 3. 公共 API

全局对象：`window.InclusiveLayer`。

```js
InclusiveLayer.init(config)      // 重建实例并返回 public API
InclusiveLayer.open()            // 打开面板
InclusiveLayer.close()
InclusiveLayer.toggle()
InclusiveLayer.state()           // { initialized, panelOpen, reader, content, scope, bigText, captionsRunning, provider, theme, zoom, preset, zhPack, ... }
InclusiveLayer.speak(text)       // 朗读任意文本（不依赖页面 DOM）
InclusiveLayer.stopSpeaking()
InclusiveLayer.findMain()        // { el, detected, length, reason }；detected=false 时 el=body
InclusiveLayer.describeContent() // { detected, length, tag, reason }，适合埋点/提示
InclusiveLayer.readMain()        // 从识别出的正文开始朗读
InclusiveLayer.setMainContentOnly(on)
InclusiveLayer.setBigText(on)
InclusiveLayer.scanStructure()   // { headings, landmarks, links, quick, counts }
InclusiveLayer.jumpTo(el)        // 滚动到元素、临时聚焦并显示 2.6 秒定位描边
InclusiveLayer.refreshPage()     // 立即重扫正文与页面导航；返回是否执行了刷新
InclusiveLayer.startCaptions()   // 供页面按钮/扩展调用
InclusiveLayer.stopCaptions()
InclusiveLayer.getTranscript()   // [{ text, speaker, time }]
InclusiveLayer.audit()           // 结构化自检结果
InclusiveLayer.loadZhPack()      // Promise；加载拼音/简繁数据
InclusiveLayer.setTheme(name)
InclusiveLayer.setPreset(name)   // none/lowVision/dyslexia/senior/gov/deaf/photosensitive
InclusiveLayer.reset()
InclusiveLayer.destroy()
InclusiveLayer.registerProvider(provider)
InclusiveLayer.unregisterProvider(id)
InclusiveLayer.on(event, handler) / off(event, handler)
InclusiveLayer.version
```

`init()` 会先销毁旧实例再重建；重复调用不会叠加 DOM。`destroy()` 移除 Shadow host 并释放麦克风/TTS。

## 4. 事件

`InclusiveLayer.on(name, fn)` 监听实例总线事件：

| 事件 | 载荷 | 时机 |
| --- | --- | --- |
| `toolbar:open` | `boolean` | 面板开合 |
| `preset:applied` | `{ name }` | 预设套用后 |
| `reset` | — | 一键复位后 |
| `visual:change` | `{ ... }` | 任一视觉项变化 |
| `visual:zoom` | `{ zoom }` | 缩放变化 |
| `visual:theme` | `{ theme }` | 主题变化 |
| `reader:state` | `{ state, index, total }` | 朗读开始/暂停/结束 |
| `reader:scope` | `{ detected, length, reason, count }` | 开始连读、确定正文范围后 |
| `reader:advance` | `{ index, total, text }` | 读到下一段 |
| `page:change` | `{ url, source }` | SPA 路由或正文候选变化后；`source` 为 `navigation` / `history` / `mutation` / `manual` |
| `reader:voices` | 语音列表 | 系统语音就绪 |
| `reader:unsupported` | — | 浏览器无 `speechSynthesis` |
| `captions:state` | `{ running, reason, provider }` | 字幕启动/停止/错误 |
| `zh:ready` | — | 中文包加载完成 |
| `toast` | `{ message }` | 需要提示用户时 |

`zh:ready` 同时会以 `window` 上的 `CustomEvent('inclusive-layer:zh-ready')` 派发一次，方便非实例代码监听。

## 5. 分享链接

格式：`https://example.com/page#il=preset:lowVision,theme:contrast,zoom:1.3,caps:1`

白名单键：`preset`、`theme`、`zoom`、`zoomMode`、`caps`、`size`、`pos`、`transform`、`display`、`ruler`。
值逐个校验（主题/预设/字号/位置/变换均是固定枚举，`zoom` 限制 `0.8–2`），未知键直接丢弃。
预设新增 `gov`（政务便民），分享 `#il=preset:gov` 即可让老人打开正文优先、大字幕与放慢语速。

隐私设计：`caps:1` 不再静默申请麦克风。扩展桥可直接启动；其他 Provider 只有
`navigator.permissions.query({name:'microphone'})` 返回 `granted` 时才自动开始，否则只打开面板并提示用户点击。

## 6. 页面标注约定

| 标记 | 作用 |
| --- | --- |
| `alt` / `aria-label` / `<label for>` | 朗读与自检的主要名称来源 |
| `alt=""` | 明确声明装饰图；自检不会误报 |
| `aria-hidden="true"` | 朗读、自检、字幕取样都会跳过整棵子树 |
| `data-a11y-ignore` | 同上，适合广告、推荐位、第三方挂件 |
| `.a11y-hide` | 兼容旧约定，作用同上 |
| `lang` | 页面/局部语言，影响语音选择与自检 |
| `<main>` / `<article>` / `#zoom` / `.TRS_Editor` | 帮助正文识别定位；识别不确定时仍回退整页 |
| `h1–h6` 层级 | 页面导航按层级列出；只用加粗段落会缺失导航项 |
| `aria-label` / `title` | 作为地标、链接的可读名称；朗读这些元素时优先读它 |
| 链接文本写清目的 | “下载申请表”比“点击这里”更利于页面导航与自检 |

政务站点建议：正文容器保留语义标签或模板自带的 `.TRS_Editor` / `#UCAP-CONTENT` / `.pages_content`；
页脚“咨询电话 / 联系我们”使用真实链接文本；正文中的“申请材料 / 办理条件 / 在线办理”等入口会被
“便民入口”优先浮出。

工具条不能替站点补语义。图片、图标按钮、非语义容器仍需内容方按上表标注。

## 7. 框架接入

- **React/Vue/Svelte**：在应用挂载后引入脚本即可；不需要把工具条塞进组件树。卸载页面时调 `destroy()`。
- **SPA 路由**：路由切换后 Shadow host 仍在，无需重新初始化；若页面整体替换了 `<body>`，调用 `init()` 重建。
  页面观察器会监听 `popstate` / `hashchange`、包装 `pushState` / `replaceState`，并用 `MutationObserver`
  观察正文候选与标题的增删/文本变化，以及 `main`、`[role="main"]`、`.TRS_Editor` 等主容器的 `hidden` / `aria-hidden` / `class` / `style`
  切换；变化后 450ms 防抖、1.5 秒内最多刷新一次，自动重扫正文范围和页面导航，并发
  `page:change`。框架在异步渲染完成得比防抖更晚时，在渲染后调 `InclusiveLayer.refreshPage()` 立即重扫。
  不监听 iframe / Shadow DOM 内的正文；若换页既不改变 URL、也不改变 DOM 结构或主容器属性（纯内存渲染），观察器无法感知，需手动 `refreshPage()`。
- **多实例**：同一页面只支持一个实例（固定 host id）；需要多套配置时用不同页面或 iframe。
- **iframe**：工具条只作用于当前文档；跨域 iframe 需各自接入。

## 8. 自检结果

```js
const issues = InclusiveLayer.audit();
// [{ rule, label, count, samples: [{ tag, path, text }], extra }]
```

`rule` 是 11 条规则 id；`label` 是 i18n 键。面板中的「复制报告」把同类问题汇总成 Markdown，便于贴进 issue。
自检只覆盖常见 11 条，不能替代读屏与人工测试。
