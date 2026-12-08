# 启明通听 · Vision & Voice Unbound

> **作者 / Maintainer：@烬羽鱼** · MIT License · 中文优先的无障碍增强层

[![CI](https://github.com/feng01120/vision-voice-unbound/actions/workflows/ci.yml/badge.svg)](https://github.com/feng01120/vision-voice-unbound/actions/workflows/ci.yml)

**启明通听（Vision & Voice Unbound）给任意网页加一层无障碍能力：正文识别、SPA 自动跟随的页面导航、词级朗读高亮、大字幕，以及不经过云端的实时字幕。**

一条脚本接入，样式封装在 Shadow DOM 里，不改造原网站；听障场景可以接浏览器自带识别、本机
[sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) 离线识别，或抓取标签页声音的浏览器扩展。

> 中文名：**启明通听**；英文名：**Vision & Voice Unbound**。内部模块、文件名与 `window.InclusiveLayer` API 仍沿用 `inclusive-layer`，以保持已有接入兼容。

> 当前版本 `0.3.2`。公开仓库：[github.com/feng01120/vision-voice-unbound](https://github.com/feng01120/vision-voice-unbound) · [下载 v0.3.2](https://github.com/feng01120/vision-voice-unbound/releases/tag/v0.3.2)；接口与协议已用自动化测试固定。

![demo](docs/demo.gif)

> 上面这段是 `demo/` 页面的真实录制（开面板 → 套「政务便民」预设 → 连读高亮 → 字幕 → 收起），
> 由 `python3 scripts/capture_demo_gif.py` 可重跑生成，不是拼图。

---

## 为什么做这个

两件事在真实场景里经常被拆开：

1. **网页无障碍工具条**（[muzihuaner/assist](https://gitee.com/ljcQD/assist) 这类项目）：一次集成，
   让低视力、读写障碍、肢体障碍用户可以朗读、放大、换配色、开十字线。价值在“站点不用重写”。
2. **听障实时字幕**（TalkSee 这类桌面应用）：把现场声音变成本地识别出的字，隐私友好、无云成本。

这个项目把两者合成一个**可嵌入的增强层**，并且把字幕做成**可插拔 Provider**：浏览器识别只是兜底，
真正的离线识别可以放在本机 WebSocket 服务里，浏览器扩展负责抓标签页声音。三条路线共用同一套字幕 UI、
导出、拼音/简繁与说话人标签。

## 能力一览

| 模块 | 能做什么 | 面向谁 |
| --- | --- | --- |
| 朗读 | 悬停/聚焦指读、整页连读、朗读选中、暂停/继续/上一段/下一段、按句切分、句/词级高亮跟随、大字幕、高亮还原 | 视障、读写障碍、长者 |
| 正文 | 自动识别 `main` / `article` / 政务站常见的 `#zoom`、`.TRS_Editor`、`#UCAP-CONTENT` 等正文容器；识别不确定时保守回退整页，不丢内容 | 长文章、政策解读、办事指南 |
| 导航 | 扫描标题、地标、链接；一键“跳到正文”；无 `h1` 的政务页从文章标题栏补“页面”入口；政务页优先浮出“办事指南 / 申请材料 / 在线办理 / 咨询电话”等便民入口，跳转后黄框定位 | 键盘用户、读屏用户、办事群众 |
| 视觉 | 整页 / 逐元素两种缩放、四套主题、文本间距（WCAG 1.4.12）、易读字体、阅读尺、链接高亮、隐藏图片、暂停动画、纯文本模式、大指针、十字线 | 低视力、读写障碍、前庭敏感 |
| 字幕 | 三种 Provider、临时/落定文本、历史/最新模式、字号位置、拖拽、说话人标签与改名、TXT/SRT/VTT/Markdown 导出、独立 `aria-live` 播报 | 听障 |
| 字形 | 拼音注音（带声调）、简→繁、繁→简（独立中文包，按需加载） | 中文读写障碍、繁体用户 |
| 自检 | 11 条常见问题：图片替代文本、控件名称、表单标签、标题跳级、语言、重复 id、模糊链接、iframe 标题、表头、正 tabindex、自动播放；输出可复制 Markdown | 站点维护者 |
| 预设 | 低视力、读写障碍、长者关怀、**政务便民**、听障字幕、减少动效；先复位再套用 | 所有访问者 |
| 分享 | `#il=preset:gov,theme:contrast,zoom:1.3,caps:1`，白名单校验 | 老师/客服发给用户 |

快捷键：`Alt+A` 开合面板、`Alt+R` 连读、`Alt+C` 字幕、`Esc` 关闭并回到入口。输入框内不触发。

## 快速开始

```html
<script src="/path/to/inclusive-layer.js"></script>
```

就这一条。CSS 已内联进包，运行时通过 `adoptedStyleSheets` 注入 Shadow DOM（老浏览器回退 `<style>`）。
不需要单独引 `<link>`，也不会把样式漏到宿主页面。

想看效果：

```bash
node scripts/serve.js --port 8099
# 打开 http://127.0.0.1:8099/demo/
```

显式初始化与配置：

```html
<script>
  window.InclusiveLayerConfig = {
    lang: 'zh-CN',
    entrySelector: '#a11yToggle, .a11y-entry',
    zhPackUrl: '/path/to/inclusive-layer-zh.js',
    captions: { provider: 'auto', audioSource: 'mic' },
    styleNonce: '...' // 严格 CSP 站点可选
  };
</script>
<script src="/path/to/inclusive-layer.js"></script>
```

完整配置、API、事件与 hash 规则见 [docs/integration.md](docs/integration.md)。

## 政务页面怎么用

政务长页的问题通常不是“字看不清”，而是**找不到、读不完、跳不准**。推荐的默认组合：

1. 点“政务便民”预设：正文优先、语速放慢、字号 1.15、行距 1.7、链接高亮、大字幕 34px；
2. 打开“页面导航”：顶部是办事入口，下面是标题、地标、链接；先点“跳到正文”，再按标题逐段读；
   页面换路由或正文被框架重新渲染时，导航会自动跟随；也可以点“刷新导航”或调 `refreshPage()` 手动重扫；
3. 只剩正文时再开“仅读正文”，连读不会把页头、导航、页脚和推荐位读进来；
4. 听不清或离屏幕远时开“大字幕”，朗读到哪句，浮层就显示哪句；词级高亮在支持
   `CSS Custom Highlight API` 的浏览器上逐词标黄，不支持时自动退回整段描边。

给站点维护者的三条建议：正文容器用 `<main>` / `<article>`，政务建站模板保留 `#zoom`、`.TRS_Editor`
这类语义；标题按层级写，不要用加粗段落冒充标题；页脚“咨询电话 / 联系我们”用可读链接文本，
不要只写“点击这里”。这些标注会让正文识别、快捷入口和自检同时受益。

## 三条字幕路线

### 1. 浏览器识别（兜底，零部署）

`captions.provider = 'web-speech'`（或 `auto` 且未配置本地服务时回退到它）。使用浏览器 `SpeechRecognition` 抓默认麦克风。
优点是开箱即用；缺点是**只能麦克风、无说话人分离、跨浏览器行为不一致**（Firefox 桌面端支持端侧识别，
移动端差异更大）。适合快速试用，不适合作为唯一方案。

### 2. 本机 sherpa-onnx（推荐，离线）

```bash
python -m pip install -r server/requirements.txt

curl -L -o zh.tar.bz2 \
  https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-streaming-zipformer-zh-14M-2023-02-23.tar.bz2
tar xf zh.tar.bz2

python server/asr_server.py --engine sherpa \
  --model-dir sherpa-onnx-streaming-zipformer-zh-14M-2023-02-23 \
  --speaker-model campplus.onnx   # 可选
```

服务默认只监听 `127.0.0.1:8765`，把 16 kHz PCM16 流转成 `partial` / `final`。
`--engine mock` 可零依赖验证整条链路。协议、模型下载、声纹说明见 [server/README.md](server/README.md)。

实测（云主机 CPU，14M 中文模型）：5.6 秒音频识别耗时约 0.24 秒；识别结果与模型自带测试音频一致。

### 3. 浏览器扩展（抓标签页声音）

```
extension/  ← MV3：tabCapture + offscreen + WebSocket + postMessage 桥
```

一次点击完成：注入增强层 → 抓当前标签页声音 → 推到本机服务 → 字幕回到页面。
安装步骤与权限说明见 [extension/README.md](extension/README.md)。

> 注意：扩展只抓**标签页**声音，不监听环境麦克风；DRM 页面、`chrome://` 页面无法注入。

## 中文增强包（可选）

```bash
node scripts/gen-zh-data.js   # 由 pinyin-pro + opencc-js 生成数据
node scripts/build-zh.js      # 输出 dist/inclusive-layer-zh.js
```

- 拼音覆盖 27,494 个汉字、7,878 个音节分组，带声调（多音字取常用读音）。
- 简繁单字对 2,737 / 2,970。
- 按需加载，不拖慢主包；未加载时字形变换会退化为原文并给出提示。

## 自带无障碍，而不是只给别人做无障碍

- 面板是 `role="dialog"`，开合同步 `aria-expanded`，关闭后焦点回到入口；
- 字幕有独立 `aria-live="polite"` 区域，视觉滚动与读屏播报分离，避免重复朗读；
- 所有开关是 `role="switch"` + `aria-checked`，滑块带当前值文本；
- `:focus-visible` 高亮、`Esc` 关闭、输入框内不劫持快捷键；
- `prefers-reduced-motion` 下自动减少过渡；主题与字号只作用于当前页面，可一键复位。

## 质量与测试

| 套件 | 覆盖 | 运行 |
| --- | --- | --- |
| jsdom 单测 38 项 | 初始化/销毁、面板焦点、预设复位、朗读切分与高亮还原、正文识别与政务容器、页面结构扫描与跳转、词级高亮 Range、大字幕、SPA 换页/隐藏切换与脱离节点、字幕临时/落定、拼音/简繁、SRT/VTT、Provider 切换与 auto 优先级、文本间距下限、审计跳过隐藏子树、持久化、hash、快捷键、中文包事件、分享链接隐私、重复句去重 | `npm run test:unit` |
| 真实政务页 3 项 | 中国政府网 `#UCAP-CONTENT` 优先、云南 `TRS_Editor` 内嵌 CSS 排除、短页保守回退 | `npm run test:gov` |
| 服务端单测 6 项 | Origin 白名单、说话人聚类上限、mock 引擎推进 | `python -m unittest discover -s server` |
| 协议集成 | Node ↔ Python mock：ready/partial/final/说话人/stop | `npm run test:asr` |
| 真实模型集成 | 14M 中文流式模型 + 完整 WebSocket 链路 | `IL_MODEL_DIR=... npm run test:asr:real` |
| 浏览器 E2E | Edge 无头 + 假麦克风：单脚本、Shadow 样式、面板、预设、政务模式、页面导航、SPA 自动刷新、390/320px 窄屏与触控目标、大字幕/字幕布局、自检、中文包、本地字幕全链路 | `npm run test:e2e` |

缺陷清理记录（3 轮 × 10 项）见 [docs/qa-log.md](docs/qa-log.md)；与同类项目的对比见
[docs/comparison.md](docs/comparison.md)。

## 兼容性

- Chromium 系（Chrome / Edge / Brave）：完整功能，含扩展、`tabCapture`、词级高亮与大字幕。
- Firefox：工具条、朗读、正文识别、页面导航、大字幕可用；词级高亮取决于 `CSS Custom Highlight API`，
  缺失时退回整段高亮；扩展未适配。
- Safari：基础工具条与朗读可用；语音识别/音频采集行为随系统版本差异较大，需实测。
- 不支持 IE；需要 `Element.closest`、`ShadowRoot`、`SpeechSynthesis`（缺失时对应模块会明确提示而不是报错）。

## 隐私

- 默认零遥测、零网络请求；只有显式加载中文包或连接你配置的字幕服务时才有网络。
- 麦克风只在点击「开始字幕」后申请；分享链接不会静默抢麦克风（未授权时只打开面板）。
- 本地服务不落盘音频与文本；浏览器扩展停止即释放音轨。
- 服务端默认只允许本机页面与浏览器扩展连接（Origin 白名单）。

## 目录

```
src/            # 源码（core / modules / captions / ui / zh）
dist/           # 构建产物：主包、参考 CSS、中文包
demo/           # 演示页
docs/           # 接入、ASR、WCAG、缺陷记录、对比
server/         # Python 本地字幕服务（mock / sherpa）
extension/      # Chromium MV3 扩展
tests/          # jsdom / 协议 / 真实模型 / Edge E2E
scripts/        # 构建、中文数据、静态服务
```

## 已知局限

- 正文识别是**保守的启发式**：优先 `main` / `article` / 常见政务容器，拿不准就回退整页；深度嵌套、
  纯 JS 渲染、正文被拆成多个兄弟容器的页面可能识别不到，此时“仅读正文”不会省掉多少内容。
- 页面导航与正文识别会**自动跟随 SPA 变化**：监听 `popstate` / `hashchange`，包装 `pushState` /
  `replaceState`，并用 `MutationObserver` 观察正文候选与标题，以及主容器的显隐/类名切换；450ms 防抖、1.5 秒节流。框架在异步渲染完成得太晚时，
  可在渲染后调用 `refreshPage()` 立即重扫。若页面整体替换 `<body>`、正文在 iframe / Shadow DOM 内，或换页既不改变 URL、也不改 DOM 结构或主容器属性，观察器无法感知，需要重新 `init()` 或手动刷新。
- 词级高亮依赖浏览器 `CSS Custom Highlight API` 与 `SpeechSynthesis` 的 `boundary` 事件；不同语音引擎
  触发粒度不同，缺失时退回整段描边，不保证逐词。
- 大字幕是**朗读跟随**，不是语音识别字幕；听障场景请用实时字幕模块。
- 字幕质量取决于模型；14M 模型轻快但准确率有限，正式场景建议换更大的流式模型。
- 说话人是**在线声纹聚类**，不是严格的离线 diarization；音色接近时会串号。
- 拼音多音字按常用读音，不结合上下文分词。
- 工具条无法修复站点本身的语义错误；自检只覆盖常见 11 条，仍需读屏实测。
- 移动端已做 390×844 与 320×568 窄屏与触控目标自动化（面板/大字幕/字幕不横向溢出，目标最小边 ≥24px）；iOS Safari、
  Android 各厂商浏览器的语音与音频采集仍未做实机矩阵。
- 扩展只适配 Chromium；Firefox 需要另一套 API 适配。
- 主包因新增正文/结构/词级高亮/SPA 跟随增长到 215.0 KiB（gzip 57.1 KiB）；接受“稍大一点”以换取政务长页可用性。

## 作者

- **@烬羽鱼** — 项目发起与维护
- 欢迎通过 Issue / Pull Request 参与；贡献指南见 [CONTRIBUTING.md](CONTRIBUTING.md)

## 许可与参考

MIT。参考项目、标准与 API 文档见 [REFERENCES.md](REFERENCES.md)。
