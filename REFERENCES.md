# 参考项目与文献

本项目在设计与实现中借鉴、参考了以下开源项目、标准与文档。按方向分类，附借鉴要点与链接。

## 一、网页无障碍工具条 / 朗读增强

| 项目 | 链接 | 借鉴要点 |
| --- | --- | --- |
| muzihuaner/assist（网站无障碍工具条） | Gitee 镜像：https://gitee.com/ljcQD/assist ；演示：https://muzihuaner.github.io/assist/example/index.html | 功能边界划分（朗读 / 缩放 / 大鼠标 / 十字线 / 大字幕 / 指读）；入口按钮绑定方式；页面标注约定（`alt` / `title` / `role`）；隐藏节点与长文本类名约定；状态订阅 API 思路 |
| web-a11y-toolbar | https://gitee.com/sourcezero/web-a11y-toolbar | 两条静态资源接入；指读 / 连读；高对比主题与 CSS 变量；工具条固定 / 随页；设置持久化；与关怀模式协同钩子；前缀隔离避免与宿主冲突 |
| a11y-control | https://www.npmjs.com/package/a11y-control | 原生 Web Component、零依赖、零 Cookie / 遥测的隐私优先定位；WCAG / EAA 合规对照思路 |
| lantun（@lantun/core） | https://www.npmjs.com/package/@lantun/core ；仓库：https://github.com/rizkianakbar/lantun | Shadow Root 隔离样式、抵御宿主 CSS 与严格 CSP；句 / 词高亮跟随；从悬停段落或选中文本开始朗读；双语界面 |
| Read Aloud | https://github.com/ken107/read-aloud | 浏览器侧 TTS 朗读扩展的产品形态：按页面内容朗读、多语音包选择、面向阅读障碍与学习者 |

## 二、实时字幕 / 语音识别（ASR）

| 项目 / 资料 | 链接 | 借鉴要点 |
| --- | --- | --- |
| sherpa-onnx | https://github.com/k2-fsa/sherpa-onnx ；文档：https://k2-fsa.github.io/sherpa/onnx/ | 离线本地 ASR / TTS / VAD / 说话人识别；无网络依赖；多语言、多端（含 WASM、Tauri、Flutter）；本地流式识别服务端形态 |
| sherpa-onnx Tauri 示例（麦克风 / 文件识别） | https://k2-fsa.github.io/sherpa/onnx/tauri/pre-built-app.html | 桌面端实时转写、时间戳、SRT 导出、分段音频导出的产品参考 |
| TalkSee（语见，实时字幕桌面应用） | 依据需求描述：本地流式 ASR（sherpa-onnx）+ LLM 整理 + 说话人区分，Tauri 构建 | “声音 → 看得见的字”产品方向；离线、隐私友好、低成本的公益场景约束；可插拔识别引擎与说话人字段预留 |
| WhisperLive 类浏览器字幕扩展 | 参考形态：浏览器内浮层实时字幕、临时 / 落定文本、历史保留与导出 | 字幕浮层交互：临时文本斜体弱化、落定文本加粗、滚动跟随、复制 / 导出 |

> 说明：TalkSee 为需求中描述的参考项目，公开检索未定位到固定仓库链接；本项目仅参考其技术路线与场景定位，未复制其代码。

## 三、标准、规范与 API 文档

| 资料 | 链接 | 用途 |
| --- | --- | --- |
| WCAG 2.1（中文译本） | https://www.w3.org/Translations/WCAG21-zh/ | 无障碍准则对照（可感知 / 可操作 / 可理解 / 健壮） |
| WCAG 2.1 Quickref | https://www.w3.org/WAI/WCAG22/quickref/?versions=2.1 | 成功标准等级与自测要点 |
| MDN：SpeechRecognition | https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition | Web Speech 识别接口与浏览器兼容 |
| Web Speech API 限制分析 | https://assemblyai-new.webflow.io/blog/speech-recognition-javascript-web-speech-api ；https://vocafuse.com/blog/web-speech-api-vs-cloud-apis/ ；https://micdrop.dev/blog/web-speech-api | 识别边界：仅麦克风、无说话人分离、跨浏览器不一致、移动端支持差异 |

## 四、设计原则参考

- **一次集成，惠及所有访问者**：增强层不要求重建整站，站点方接入成本低，访问者按需开启。
- **隐私优先**：默认不采集、不遥测；音频是否出本机由所选 Provider 决定，本地 ASR 路线作为可选扩展。
- **务实降级**：能力不可用时给出明确提示与替代路径，而不是静默失效或卡死流程。
- **可访问性自测**：键盘可达、焦点可见、文本可缩放、对比可读，是工具条自身必须满足的底线。
