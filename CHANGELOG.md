# Changelog

本项目遵循 [语义化版本](https://semver.org/lang/zh-CN/) 与 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。

## [0.2.0] - 2026-11-21

从“能跑的工具条”升级为可长期维护的无障碍增强层：样式真正进 Shadow DOM、实时字幕三条路线打通、加入中文包/自检/预设，并用自动化测试与三轮缺陷清理固定行为。

### 破坏性变更

- **不再需要也不应再引 `inclusive-layer.css`**。0.1 的 `<link>` 样式表进不了 Shadow DOM，工具条在多数页面其实没有样式；0.2 构建时把 CSS 内联为 `IL.css`，运行时用 `adoptedStyleSheets` 注入，失败回退 `<style>`。
- 接入从“CSS + 脚本”变为**一条脚本**；仍兼容 `window.InclusiveLayerConfig`。
- `IL.version` 升为 `0.2.0`；`dist/inclusive-layer.js` 体积约 168 KiB（gzip 44.7 KiB，内联样式）。

### 新增

- **中文增强包**：`dist/inclusive-layer-zh.js`，27,494 字拼音（带声调）、2,737/2,970 简繁单字对；按需加载，未加载时给出可点击提示。
- **本地字幕服务** `server/asr_server.py`：零依赖 mock + sherpa-onnx 流式识别 + 可选 campplus 声纹聚类；手写 RFC6455 WebSocket（握手、分片、ping/pong/close、掩码）。
- **浏览器扩展** `extension/`（MV3）：一次点击注入增强层、`tabCapture` + offscreen 采集标签页音频、WebSocket 推流、页面桥回传字幕；保留标签页可听播放。
- **第三条 Provider** `extension`：页面通过 `postMessage` 接收扩展字幕；`audioSource='external'`。
- **页面自检**：11 条规则（图片 alt、控件名称、表单标签、标题跳级、语言、重复 id、模糊链接、iframe 标题、表头、正 tabindex、自动播放），输出可复制 Markdown。
- **预设**：低视力、读写障碍、长者关怀、听障字幕、减少动效；先复位再套用，避免不同预设叠加污染。
- **字幕增强**：历史/最新模式、字号/位置/拖拽、说话人标签与改名、TXT/SRT/VTT/Markdown 导出、独立 `aria-live` 播报、重复终句 1.5 秒去重。
- **视觉增强**：逐元素字号缩放（减少 fixed 布局错位）、WCAG 1.4.12 文本间距一键达标、易读字体、阅读尺、链接高亮、隐藏图片、暂停动画、纯文本模式、SVG 大指针。
- **朗读增强**：分句（避免长文被浏览器截断）、暂停/继续/上一段/下一段、朗读选区、精确高亮还原、跳过 `aria-hidden` 子树。
- **分享链接**：`#il=` 白名单键与取值校验；`caps:1` 不再静默抢麦克风。
- **测试**：jsdom 26 项、服务端 6 项、mock WS 集成、真实 14M 模型集成、Edge 无头 E2E（假麦克风）。

### 修复（三轮清理摘要，逐条见 `docs/qa-log.md`）

- 默认配置对象被运行时直接引用，改主题会污染默认值，复位永远回到“上一次的值”——深拷贝 + `deepFreeze`。
- 面板渲染时 registry 未挂到 ctx，字幕区构建直接崩溃——补 `ctx.registry`。
- 字幕未 attach 时渲染报 `appendChild of null`——渲染前惰性 attach。
- 中文包就绪事件因无效 `IL.bus` 判断从不触发——实例总线 + `window` CustomEvent 双通道。
- 分享 hash `caps:1` 自动申请麦克风——改为权限已授予才自动启动，否则只开面板。
- 扩展已开始采集时 `state` 消息被 `!running` 丢弃——state 永远处理。
- 连续同时间戳产生 0 时长 SRT/VTT cue——强制至少 1 秒。
- 音频/WS 失败后麦克风仍采集——各失败分支释放音轨。
- WebSocket 握手把 `Upgrade` 检查写在请求行——改查 headers。
- sherpa 模型文件名带 `epoch-99-avg-1` 前缀找不到——前缀+后缀匹配并优先 int8。
- `stop()` 落定句 speaker 硬编码 None——复用句段声纹。
- 服务端接受任意 Origin——默认白名单 + `--allow-origin`。
- 说话人聚类无上限——最多 6 人，超出归最近质心。
- 扩展 content script 重复注入导致字幕重复——幂等守卫。
- 页面 boot 失败仍启动采集——抛错并关闭 offscreen、badge 置 `!`。
- offscreen 等不到 `ready` 静默无字幕——5 秒超时并停止。
- 停止立即关 WS 丢最后一句——延迟 300 ms 关闭。
- 扩展启动时页面还在用别的 Provider——强制切 `extension`/`external` 并先停旧 Provider。
- 服务端并发/文本无上限——最大 32 连接、64 KB 文本，广播改为每连接队列。
- options 保存后不重测、`http://` 地址无法连 WS——保存后自动握手、协议归一化。
- Provider 下拉列出浏览器不支持项且无反馈——禁用并标注“当前浏览器不可用”。
- 审计把 `aria-hidden` / 装饰节点误报——统一过滤，朗读同样跳过。
- **auto 选择顺序错误**：已配置本地 sherpa 时仍先选浏览器识别——注册顺序改为 sherpa → web-speech，扩展不参与 auto。
- **“文本间距”单独开启不达标**：字距/词距/段距默认 0——开启时补到 WCAG 1.4.12 下限。
- **分享链接指定拼音/简繁不预加载**：要等第一句字幕才提示——初始化时预加载中文包。

### 已知边界

- 浏览器识别只采默认麦克风、无说话人分离、跨浏览器行为不一致。
- sherpa 14M 模型轻快但准确率有限；声纹是在线聚类，不是离线 diarization。
- 扩展只适配 Chromium；DRM/`chrome://` 页面无法注入或采集。
- 自检是静态启发式，不能替代 axe/读屏/人工测试。
- 仓库尚未推送远端；`package.json` 不含 repository 字段，避免指向不存在的地址。

## [0.1.0] - 2026-11-21

首个可运行版本：Shadow DOM 工具条、TTS 朗读、基础视觉辅助、Web Speech 字幕、接入/ASR/WCAG 文档。
已知问题：CSS 以 `<link>` 引入但 UI 在 Shadow DOM 内，页面样式表无法生效；由 0.2.0 修复。
