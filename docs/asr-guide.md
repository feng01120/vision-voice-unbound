# ASR 接入指南（语音 → 可见字幕）

inclusive-layer 把「声音转文字」抽象成可插拔的 **Provider 适配层**。首版内置浏览器 Web Speech Provider；
需要离线、隐私友好、可区分说话人或对接私有转写网关时，按本文实现并注册一个自定义 Provider 即可，字幕浮层与导出能力无需改动。

## 1. 为什么需要适配层

浏览器原生 Web Speech API 上手最快，但存在明确边界（详见 README「能力边界」）：

- 只采集默认麦克风，无法抓取系统 / 视频音轨；
- 无说话人分离；
- 识别质量与跨浏览器行为由厂商决定，不可固定版本复现；
- 移动端支持不一致（Firefox Android 不支持，Safari iOS 后台标签页不稳定）。

对成本敏感、要求数据不出本机的公益 / 课堂 / 会议场景，通常需要本地 ASR（如 [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx)，基于 onnxruntime，支持离线流式识别、VAD、说话人识别）或私有转写服务。适配层让这两种路线可以互换。

## 2. Provider 接口契约

一个 Provider 是一个普通对象，实现以下成员：

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `string` | 唯一标识，如 `'sherpa-onnx-wasm'`、`'private-gateway'` |
| `label` | `string` | 展示名 |
| `supported()` | `() => boolean` | 当前环境是否可用 |
| `start(opts)` | `(opts: { lang, interim }) => void` | 开始识别 |
| `stop()` | `() => void` | 停止并释放麦克风 / 连接 |
| `on(event, cb)` | `(event, cb) => this` | 订阅事件 |
| `off(event, cb)` | `(event, cb) => this` | 取消订阅 |

事件回调载荷：

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `partial` | `{ text, speaker? }` | 识别中的临时文本 |
| `final` | `{ text, speaker? }` | 落定文本 |
| `error` | `{ message }` | 错误；`message === 'no-microphone'` 表示权限被拒 |
| `state` | `'idle' \| 'running' \| 'error'` | 运行状态 |

`speaker` 为预留字段：单通道识别留空；支持声纹分离的 Provider 可填入 `'spk1'` 等标识，字幕浮层会以 `[spk1] 文本` 显示。

## 3. 内置 Web Speech Provider 兼容现状

> 以下为公开资料整理的大致现状，具体以目标浏览器实测为准。

| 浏览器 | 识别支持 | 备注 |
| --- | --- | --- |
| Chrome（桌面 / Android） | 支持 | `webkitSpeechRecognition`；139 起支持无前缀 |
| Edge（桌面） | 支持 | Chromium 内核；个别旧版本曾出现网络识别故障 |
| Safari 14.1+（macOS）/ 14.5+（iOS） | 部分支持 | 仅 `webkit` 前缀；iOS 后台标签页不稳定 |
| Firefox 160+（桌面） | 支持 | 端侧识别；Firefox Android 不支持 |
| Opera | 支持 | Chromium 内核 |

共性限制：仅麦克风输入；无说话人分离；标点 / 停顿 / 大小写行为跨浏览器不一致。

## 4. 对接本地 sherpa-onnx WebSocket 服务

### 4.1 服务端

参考 [sherpa-onnx 官方文档](https://k2-fsa.github.io/sherpa/onnx/) 启动一个流式识别 WebSocket 服务（支持中文流式模型、Silero VAD、可选说话人识别 / 声纹分离）。服务端需能接收客户端音频帧，并回推 JSON 文本帧。

### 4.2 客户端协议约定

服务端推送的文本帧（JSON）：

```json
{ "type": "partial", "text": "识别中…", "speaker": "spk1" }
{ "type": "final",   "text": "落定文本",  "speaker": "spk1" }
{ "type": "error",   "message": "错误说明" }
```

客户端可发送：

```json
{ "type": "start", "lang": "zh-CN" }
{ "type": "stop" }
```

### 4.3 注册 Provider

仓库已内置一个 WebSocket 骨架 `RemoteProvider`，指向你的本地服务即可：

```js
// 在 inclusive-layer 初始化之后
var remote = InclusiveLayer.registerProvider
  ? null
  : null;

// 方式一：使用内置骨架
var provider = IL.captions.createRemoteProvider('ws://127.0.0.1:8080/asr');
InclusiveLayer.registerProvider(provider);

// 方式二：把字幕 provider 指定为该 Provider
InclusiveLayer.init({ captions: { provider: 'remote-stream' } });
```

> `IL.captions` 为内部命名空间；对外推荐通过 `InclusiveLayer.registerProvider(provider)` 注册。
> 若需要在浏览器内直接跑离线模型，可参考 sherpa-onnx 的 WASM / Web 示例，把识别结果按上述契约桥接到 Provider。

### 4.4 自定义 Provider 示例

```js
var myProvider = {
  id: 'my-local-asr',
  label: '我的本地识别服务',
  supported: function () { return true; },
  _handlers: {},
  on: function (ev, cb) { (this._handlers[ev] = this._handlers[ev] || []).push(cb); return this; },
  off: function (ev, cb) { /* 按需实现 */ },
  _emit: function (ev, p) { (this._handlers[ev] || []).forEach(function (cb) { cb(p); }); },

  start: function (opts) {
    // 1. 采集麦克风 / 音频流
    // 2. 送入本地模型或私有服务
    // 3. 收到结果后：
    //    this._emit('partial', { text: '临时文本' });
    //    this._emit('final',   { text: '落定文本', speaker: 'spk1' });
  },
  stop: function () { /* 释放资源 */ }
};

InclusiveLayer.registerProvider(myProvider);
InclusiveLayer.init({ captions: { provider: 'my-local-asr' } });
```

## 5. 离线、隐私与说话人分离要点

- **音频不出本机**：优先选择端侧模型（本地 sherpa-onnx / WASM），避免音频经过第三方云转写。
- **说话人分离**：单通道 Web Speech 无法提供；需要区分谁说什么时，在 Provider 侧接入声纹 /  diarization 能力，并在 `final` 载荷中回填 `speaker`。
- **降噪与远场**：嘈杂环境建议配合 VAD、降噪与近讲麦克风；字幕准确率受口音、距离、背景噪声影响明显。
- **容量与延迟**：本地模型在低端设备上的实时率（RTF）需实测；多人场景注意并发与模型内存占用。

## 6. 验证清单

- [ ] 不授予麦克风权限时，浮层给出明确提示，不卡死。
- [ ] 识别中断 / 网络断开后，停止按钮可正常释放资源。
- [ ] 切换 Provider 后旧连接 / 麦克风已释放，无重复采集。
- [ ] 落定文本可复制、可导出 TXT，临时文本不进入历史记录。
- [ ] 目标场景（课堂 / 会议 / 一对一）下实测准确率与延迟可接受。
