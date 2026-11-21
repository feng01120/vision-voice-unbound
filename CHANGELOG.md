# Changelog

本项目遵循 [语义化版本](https://semver.org/lang/zh-CN/) 与 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。

## [0.1.0] - 2026-11-21

首个公开版本。

### 新增
- **工具条骨架**：入口按钮 + 分组面板，Shadow DOM 样式隔离，设置本地持久化，退出时清理全部注入样式与状态。
- **TTS 朗读（reader）**：基于浏览器 SpeechSynthesis；指读（悬停/聚焦朗读）、连读（按 DOM 顺序遍历）、语速/音量/语音选择、当前元素高亮与滚动跟随。
- **视觉辅助（visual）**：整页字号缩放、四套高对比主题、行距/字距调节、十字准线、放大指针、纯文本阅读模式。
- **实时字幕（captions）**：可插拔 ASR 适配层；首版内置 Web Speech Provider；字幕浮层支持临时/落定文本、字号、位置、复制与导出 TXT、清空；说话人字段预留。
- **对外 API**：`init / open / close / on / off / registerProvider / setTheme / reset / destroy`。
- **文档**：接入指南、ASR 接入指南、WCAG 2.1 AA 对照、参考开源项目清单。

### 已知边界
- Web Speech 识别仅采集麦克风输入，无法抓取系统/视频音频；无说话人分离；Firefox Android 不支持；跨浏览器识别行为不一致。详见 `docs/asr-guide.md` 与 README「能力边界」。
- TTS 语音音色与可用性取决于浏览器与系统已安装语音包。
