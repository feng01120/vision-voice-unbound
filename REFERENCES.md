# 参考项目与文献

本项目在设计与实现中借鉴、参考了以下开源项目、标准与文档。按方向分类，附借鉴要点与链接。
链接只保留可核查的官方仓库、标准或文档；营销博客一类不作为依据。

## 一、网页无障碍工具条 / 朗读增强

| 项目 | 链接 | 借鉴要点 |
| --- | --- | --- |
| muzihuaner/assist（网站无障碍工具条） | Gitee 镜像：https://gitee.com/ljcQD/assist ；演示：https://muzihuaner.github.io/assist/example/index.html | 功能边界（朗读/缩放/大鼠标/十字线/大字幕/指读）；入口按钮绑定；页面标注约定（`alt`/`title`/`role`）；隐藏节点与长文本约定；状态订阅 API 思路 |
| web-a11y-toolbar | https://gitee.com/sourcezero/web-a11y-toolbar | 静态资源接入；指读/连读；高对比主题与 CSS 变量；工具条固定/随页；设置持久化；前缀隔离 |
| a11y-control | https://www.npmjs.com/package/a11y-control | 原生 Web Component、零依赖、零 Cookie/遥测的隐私定位；WCAG/EAA 对照思路 |
| lantun（@lantun/core） | https://www.npmjs.com/package/@lantun/core ；仓库：https://github.com/rizkianakbar/lantun | Shadow Root 隔离样式、抵御宿主 CSS 与严格 CSP；句/词高亮跟随；从悬停段落或选中文本开始朗读 |
| Read Aloud | https://github.com/ken107/read-aloud | 浏览器 TTS 扩展形态：按页面内容朗读、多语音选择、面向阅读障碍与学习者 |

## 二、实时字幕 / 语音识别（ASR）

| 项目 / 资料 | 链接 | 借鉴要点 |
| --- | --- | --- |
| sherpa-onnx | https://github.com/k2-fsa/sherpa-onnx ；文档：https://k2-fsa.github.io/sherpa/onnx/ | 离线 ASR/TTS/VAD/说话人识别；多语言、多端；本地流式服务形态 |
| sherpa-onnx 预编译应用 | https://k2-fsa.github.io/sherpa/onnx/tauri/pre-built-app.html | 桌面端实时转写、时间戳、SRT 导出、分段音频导出的产品参考 |
| sherpa-onnx 模型发布页 | https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models | 14M 中文流式模型与中英双语模型的下载来源 |
| 3D-Speaker / campplus 声纹模型 | https://github.com/modelscope/3D-Speaker ；模型：https://github.com/k2-fsa/sherpa-onnx/releases/tag/speaker-recongition-models | 说话人 embedding 与在线聚类；campplus 16k 中文通用模型 |
| TalkSee（语见，实时字幕桌面应用） | 需求中描述的参考项目；公开检索未定位到固定仓库 | “声音 → 看得见的字”产品方向；离线、隐私友好、低成本场景；可插拔识别引擎与说话人字段 |
| WhisperLive 类浏览器字幕扩展 | 参考形态：浏览器内浮层实时字幕、临时/落定文本、历史与导出 | 字幕浮层交互：临时文本弱化、落定加粗、滚动跟随、复制/导出 |

> 说明：TalkSee 仅参考其技术路线与场景定位，未复制代码；未找到稳定公开仓库，故不强行给出链接。

## 三、标准、规范与 API 文档

| 资料 | 链接 | 用途 |
| --- | --- | --- |
| WCAG 2.1（中文译本） | https://www.w3.org/Translations/WCAG21-zh/ | 无障碍准则对照（可感知/可操作/可理解/健壮） |
| WCAG 2.2 | https://www.w3.org/TR/WCAG22/ | 2.4.11 焦点不被遮挡、2.5.8 目标尺寸（最小 24px）等新增 AA 要求 |
| WCAG 2.2 Quickref | https://www.w3.org/WAI/WCAG22/quickref/ | 成功标准等级与自测要点 |
| WAI-ARIA Authoring Practices | https://www.w3.org/WAI/ARIA/apg/ | 开关、对话框、状态消息等模式 |
| MDN：SpeechRecognition | https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition | Web Speech 识别接口与兼容性 |
| MDN：SpeechSynthesis | https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis | TTS 语音、语速、事件 |
| MDN：CSS Custom Highlight API | https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API | 词级朗读高亮；不支持时退回整段描边 |
| MDN：Intl.Segmenter | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter | 中文词级切分；缺失时回退汉字/拉丁词正则 |
| MDN：History API | https://developer.mozilla.org/en-US/docs/Web/API/History_API | SPA `pushState`/`replaceState` 不触发 `popstate`，需自行包装通知 |
| MDN：MutationObserver | https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver | 只观察正文候选与标题的 `childList`，避免整页变动刷屏 |
| MDN：Web Audio API | https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API | `AudioContext`、`ScriptProcessor`、PCM 转换 |
| Chrome：tabCapture | https://developer.chrome.com/docs/extensions/reference/api/tabCapture | 标签页音频采集与 offscreen 文档 |
| Chrome：Offscreen API | https://developer.chrome.com/docs/extensions/reference/api/offscreen | MV3 后台页不能直接采集时的替代 |
| RFC 6455（WebSocket） | https://www.rfc-editor.org/rfc/rfc6455 | 握手、帧、分片、ping/pong、close |
| Can I use：Speech Recognition | https://caniuse.com/speech-recognition | 跨浏览器支持差异 |
| axe-core | https://github.com/dequelabs/axe-core | 自检规则的工程参考；本项目只做轻量 11 条 |

## 四、中文数据

| 项目 | 链接 | 用途 |
| --- | --- | --- |
| pinyin-pro | https://github.com/zh-lx/pinyin-pro | 带声调拼音与多音字数据（构建期生成） |
| opencc-js | https://github.com/nk2028/opencc-js | 简繁转换数据（构建期生成） |

## 五、设计原则

- **一次集成，惠及所有访问者**：增强层不要求重建整站，接入成本低，访问者按需开启。
- **隐私优先**：默认不采集、不遥测；音频是否出本机由所选 Provider 决定，本地 ASR 作为可选路线。
- **务实降级**：能力不可用时给出明确提示与替代路径，而不是静默失效或卡死流程。
- **自身可访问**：键盘可达、焦点可见、文本可缩放、对比可读，是工具条自己的底线。
