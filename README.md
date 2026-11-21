# inclusive-layer · 网页无障碍增强工具条

> 面向**视障、听障、读写障碍、肢体障碍及老年人群**的可嵌入网页增强层。
> 不重建整站，一条脚本即可为所有访问者叠加：语音朗读、视觉辅助、可插拔实时字幕。

- **零运行时依赖**：原生 JavaScript + CSS，无需构建即可在任意页面引入。
- **隐私优先**：设置仅存本机浏览器；朗读走浏览器本地 TTS；识别引擎可插拔，可完全离线对接本地 ASR。
- **样式隔离**：工具条 / 面板 / 字幕浮层挂在 Shadow DOM 内，不被宿主站点 CSS 污染，也不污染宿主页面。
- **可二次开发**：ASR Provider、朗读策略、视觉主题均留有扩展点。

---

## 功能一览

### 朗读（TTS，基于浏览器 SpeechSynthesis）
- **连读**：按页面 DOM 顺序逐段朗读，当前段落高亮并滚动跟随。
- **指读**：悬停或键盘聚焦即朗读该元素（默认关闭，可在面板开启，避免误触）。
- 语速、音量可调；可选择系统已安装语音包。
- 自动跳过脚本、样式、工具条自身及标注 `data-a11y-ignore` / `.a11y-hide` 的节点。

### 视觉辅助
- 整页字号缩放（0.8–2 倍）。
- 四套高对比 / 深色 / 黄底 / 灰度主题。
- 行距、字距调节；十字准线；放大指针；纯文本阅读模式。
- 所有注入样式在退出 / 重置时自动清理，不在页面残留。

### 实时字幕（可插拔 ASR 适配层）
- 首版内置 **Web Speech Provider**（浏览器内置识别）。
- 字幕浮层：临时（识别中）/ 落定文本区分显示，字号、位置可调，支持复制、导出 TXT、清空。
- **预留本地 / 私有 ASR 接入点**：可对接本地 sherpa-onnx 服务、企业私有转写网关，实现离线、隐私友好的离线字幕（见 [docs/asr-guide.md](docs/asr-guide.md)）。
- 说话人字段已预留，支持声纹分离的 Provider 可填入说话人标识。

### 工程与体验
- 设置持久化到 `localStorage`（禁用存储时自动降级到内存）。
- 键盘可达：所有控件可 Tab 操作，`Esc` 关闭面板，焦点可见。
- 事件总线对外暴露状态变化，便于站点做联动。

---

## 快速开始

### 方式一：直接使用构建产物

把 `dist/inclusive-layer.js` 与 `dist/inclusive-layer.css` 放到你的站点静态目录，在页面引入：

```html
<head>
  <!-- CSS 在前 -->
  <link rel="stylesheet" href="/assets/inclusive-layer/inclusive-layer.css">
</head>
<body>
  <!-- 可选：复用你已有的入口按钮（选择器见配置 entrySelector） -->
  <button type="button" id="a11yToggle">无障碍浏览</button>

  <!-- 页面底部引入脚本；引入后自动初始化 -->
  <script src="/assets/inclusive-layer/inclusive-layer.js"></script>
</body>
```

未提供入口按钮时，插件会在右下角自动生成悬浮入口。

### 方式二：从源码构建

```bash
npm install        # 本项目无运行时依赖，仅为脚本占位
npm run build      # 产物输出到 dist/
```

### 显式初始化与配置覆盖

```html
<script>
  window.InclusiveLayerConfig = {
    lang: 'zh-CN',
    reader: { hoverRead: false, rate: 1, volume: 1 },
    visual: { theme: 'default' },
    captions: { provider: 'auto', position: 'bottom', fontSize: 'md', maxLines: 20 }
  };
</script>
<script src="/assets/inclusive-layer/inclusive-layer.js"></script>
```

也可以在脚本加载后手动调用：

```js
InclusiveLayer.init({ lang: 'zh-CN' });
```

完整接入约定（标注规范、隐藏节点、长文本处理）见 [docs/integration.md](docs/integration.md)。

---

## 配置项

| 路径 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | `zh-CN` | 界面文案与 TTS / 识别语言偏好 |
| `entrySelector` | string | `#a11yToggle, .a11y-entry, [data-a11y-entry]` | 复用宿主已有入口按钮的选择器 |
| `persist` | boolean | `true` | 是否把设置写入 localStorage |
| `reader.enabled` | boolean | `true` | 朗读总开关 |
| `reader.hoverRead` | boolean | `false` | 悬停 / 聚焦指读 |
| `reader.rate` | number | `1` | 语速 0.5–2 |
| `reader.volume` | number | `1` | 音量 0–1 |
| `reader.voiceURI` | string | `''` | 指定语音包 URI，空为系统默认 |
| `reader.highlight` | boolean | `true` | 朗读时高亮当前元素 |
| `visual.zoom` | number | `1` | 整页字号缩放 0.8–2 |
| `visual.theme` | string | `default` | `default` / `contrast` / `dark` / `yellow` / `grayscale` |
| `visual.lineHeight` | number | `1.6` | 行距 1.4–2.2 |
| `visual.letterSpacing` | number | `0` | 字距（px） |
| `visual.crosshair` | boolean | `false` | 十字准线 |
| `visual.largeCursor` | boolean | `false` | 放大指针 |
| `visual.readingMode` | boolean | `false` | 纯文本模式（隐藏 `.a11y-decor` 节点） |
| `captions.provider` | string | `auto` | `auto` / `web-speech` / 自定义 Provider 名 |
| `captions.position` | string | `bottom` | `bottom` / `top` |
| `captions.fontSize` | string | `md` | `sm` / `md` / `lg` / `xl` |
| `captions.maxLines` | number | `20` | 浮层保留的最大落定条数 |
| `captions.showInterim` | boolean | `true` | 是否显示识别中的临时文本 |

---

## 公共 API

```js
InclusiveLayer.init(config?)      // 创建 / 重建实例
InclusiveLayer.open()            // 打开面板
InclusiveLayer.close()           // 关闭面板
InclusiveLayer.toggle()          // 切换面板
InclusiveLayer.on(event, handler)// 订阅事件
InclusiveLayer.off(event, handler)
InclusiveLayer.registerProvider(provider) // 注册自定义 ASR Provider
InclusiveLayer.setTheme(theme)   // 切换视觉主题
InclusiveLayer.reset()           // 恢复默认并清空本地持久化
InclusiveLayer.destroy()         // 销毁实例并清理全部注入
InclusiveLayer.state()           // 读取当前状态快照
InclusiveLayer.version           // 版本号
```

### 事件

| 事件 | 回调载荷 | 说明 |
| --- | --- | --- |
| `toolbar:open` | `boolean` | 面板开合状态 |
| `reader:state` | `{ state: 'speaking' \| 'idle' }` | 朗读状态 |
| `reader:advance` | `{ index, total, text }` | 连读推进到第几条 |
| `captions:state` | `{ running, reason? }` | 字幕运行状态 |
| `visual:zoom` | `{ zoom }` | 缩放变化 |
| `visual:theme` | `{ theme }` | 主题变化 |
| `toast` | `{ message }` | 轻提示 |
| `reset` | — | 已恢复默认 |

---

## 能力边界（请务必阅读）

本项目是**务实的增强层**，不是读屏器，也不承诺替代系统级辅助技术。以下边界受浏览器与底层能力约束：

- **Web Speech 识别**
  - 仅采集**默认麦克风输入**，无法抓取系统音频或页面视频 / 音频音轨；
  - **无说话人分离**（多人对话无法区分谁说的）；
  - 识别质量由浏览器厂商决定，跨浏览器行为、标点、停顿处理可能不一致；
  - Firefox Android 不支持；Safari iOS 在后台标签页行为不稳定；
  - 若需要离线、隐私友好、可区分说话人，应接入本地 sherpa-onnx 或私有 ASR 服务（见 [docs/asr-guide.md](docs/asr-guide.md)）。
- **TTS 语音**：可用音色与语音包取决于浏览器与操作系统已安装的语音数据。
- **整页缩放**：基于 CSS `zoom`；个别使用绝对定位、固定高度的老旧布局在放大后可能错位，需站点自行适配。
- 工具条**不修复**站点本身的语义化缺陷：图片缺 `alt`、按钮无标签、表格无序等问题仍需内容方补全（见接入指南标注规范）。

## 隐私说明

- 不写入 Cookie，不发送分析 / 遥测数据；设置仅保存在本机 `localStorage`（存储被禁用时降级到内存）。
- 内置 Web Speech 识别的音频处理路径由浏览器厂商实现，其隐私策略以所用浏览器为准；如需音频不出本机，请接入本地 ASR Provider。

## 兼容性

- 现代浏览器：Chrome / Edge / Safari 14.1+ / Firefox 160+（桌面）。
- TTS（SpeechSynthesis）兼容性优于语音识别；识别能力以 `docs/asr-guide.md` 的兼容表为准。
- 不支持 Internet Explorer。

## 文档索引

- [docs/integration.md](docs/integration.md) — 站点接入与标注规范
- [docs/asr-guide.md](docs/asr-guide.md) — 接入本地 / 私有 ASR 服务指南
- [docs/wcag-map.md](docs/wcag-map.md) — 与 WCAG 2.1 AA 的对照
- [DEVELOPER.md](DEVELOPER.md) — 架构与二次开发说明
- [REFERENCES.md](REFERENCES.md) — 参考的开源项目与文献清单

## 许可

[MIT](LICENSE) © inclusive-layer contributors
