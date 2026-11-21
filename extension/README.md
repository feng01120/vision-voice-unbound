# 启明通听浏览器扩展（extension/）

**启明通听 · Vision & Voice Unbound** 的 Chromium MV3 扩展：给任意网页加一层无障碍工具条，并把**当前标签页的声音**变成本地实时字幕。

## 它解决什么问题

网页里的音频（网课、会议回放、视频、语音直播间）通常没有字幕。系统级字幕工具要么收费，要么把音频传到云端。这个扩展：

1. 用 `chrome.tabCapture` 抓当前标签页的声音（不是麦克风，不监听环境）；
2. 在 `offscreen` 文档里降采样为 16 kHz PCM16；
3. 推到本机 `ws://127.0.0.1:8765`，由 sherpa-onnx 离线识别；
4. 识别结果经 `content script` 桥接回页面，显示在无障碍字幕浮层里。

音频不出本机（除非你把服务地址改成远端）。

## 安装（开发者模式）

1. 在仓库根目录构建并复制页面脚本：
   ```bash
   node scripts/build.js
   mkdir -p extension/vendor
   cp dist/inclusive-layer.js extension/vendor/
   cp dist/inclusive-layer-zh.js extension/vendor/   # 可选，拼音/简繁
   ```
2. 启动本地字幕服务：
   ```bash
   python3 server/asr_server.py --engine mock        # 先验证链路
   # 或 --engine sherpa --model-dir <模型目录>
   ```
3. 打开 `chrome://extensions`（Edge 为 `edge://extensions`），开启「开发者模式」；
4. 「加载已解压的扩展程序」，选择本目录 `extension/`；
5. 打开任意有声音的网页，点击工具栏里的扩展图标。

第一次点击会：注入工具条 → 打开面板 → 开始字幕。再点一次停止并释放音轨。

## 设置

扩展选项页可改：

- 本地字幕服务地址（默认 `ws://127.0.0.1:8765`）
- 识别语言
- 是否自动打开无障碍面板

「测试连接」会真的握手并等待 `ready`，不是只 ping 端口。

## 权限说明

| 权限 | 用途 |
| --- | --- |
| `tabCapture` | 抓当前标签页音频（仅点击图标后） |
| `offscreen` | 在后台文档里跑音频采集，MV3 service worker 不能直接开 AudioContext |
| `scripting` | 把增强层注入页面主世界（绕过页面 CSP） |
| `activeTab` | 只在你点击时访问当前标签页 |
| `storage` | 保存服务地址等设置 |
| `host_permissions` | 向任意 http/https 页面注入工具条；不读取页面数据上传 |

## 已知限制

- `chrome://`、扩展商店、PDF 内置查看器等受保护页面不允许注入。
- DRM（Widevine）保护的音视频可能抓不到声音。
- 只抓标签页整体声音，无法区分「哪个播放器」；同一标签页多个声音会混在一起。
- 说话人编号依赖服务端 `--speaker-model`，且为在线聚类，不保证 100% 准确。
- Firefox 的扩展 API 不同，本目录只适配 Chromium（Chrome / Edge / Brave）。

## 手动验收清单

1. 打开一个有语音的网页（例如公开网课），点击图标；
2. 面板出现，字幕浮层出现「…」或示例字幕；
3. 5 秒内出现 `partial`，随后 `final`；
4. 点击面板「停止」，标签页声音恢复、字幕停止；
5. 关闭标签页后，offscreen 文档自动消失（可在 `chrome://extensions` 的「检查视图」确认）；
6. 把服务停掉再点图标，面板应提示连接失败，而不是静默无反应。

> 自动化测试覆盖到「服务端协议」与「页面增强层」，浏览器扩展的 `tabCapture` 需要真实用户手势与音频，无法在无头环境稳定自动化，故保留手动清单。
