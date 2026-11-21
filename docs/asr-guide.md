# 接入自己的实时字幕引擎

字幕层不绑定任何一家 ASR。页面只认一个很薄的 Provider 契约，浏览器识别、本地 sherpa、扩展推送都按同一套事件工作。
本文面向想接私有网关、其他离线模型或自研 diarization 的开发者。

## 1. 先选路线

| 路线 | 采集来源 | 识别位置 | 适用 |
| --- | --- | --- | --- |
| `web-speech` | 默认麦克风 | 浏览器/系统 | 零部署试用；跨浏览器差异大，无说话人 |
| `sherpa-ws` | 麦克风（浏览器采集） | 本机 Python 服务 | 离线、隐私友好、可加声纹；推荐 |
| `extension` | 当前标签页音轨 | 本机 Python 服务 | 听视频/会议回放，不采集环境音 |
| 自定义 Provider | 由你决定 | 由你决定 | 私有网关、其他模型、云端 |

`captions.provider='auto'` 只会在 `autoEligible !== false` 的 Provider 中按注册顺序取第一个 `supported()` 为真者：
本地 `sherpa` 配了 `url` 就优先它，否则回退 `web-speech`。扩展桥需要显式指定或由扩展启动。

## 2. Provider 契约

```js
{
  id: 'my-asr',                 // 唯一 id，配置里用 captions.provider
  label: '我的识别服务',
  autoEligible: false,          // 可选；false 时不被 auto 选中
  supported(): boolean,         // 当前浏览器/配置是否可用
  start(opts): void,            // opts = { lang, interim, source }
  stop(): void,
  on(evt, cb): void,            // partial | final | error | state
  off(evt, cb): void
}
```

事件载荷：

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `partial` | `{ text, speaker? }` | 识别中的临时文本，可多次；为空表示清空 |
| `final` | `{ text, speaker? }` | 落定句；前端写入历史并清除临时文本 |
| `error` | `{ message }` | 显示为可读提示；`message` 建议用稳定英文码，前端做映射 |
| `state` | `'running' \| 'idle' \| 'error' \| 'reconnecting'` | 驱动按钮与状态点 |

约定：

- `start()` 后必须先发 `state: 'running'`，失败发 `error` + `state: 'error'`；
- `stop()` 必须释放麦克风/WebSocket/定时器，并发 `state: 'idle'`；
- 同一个 Provider 实例可能被多次 start/stop，回调不能重复绑定；
- 不要在 `final` 里重复发送已经落定的整段历史，前端只追加新句。

注册：

```js
InclusiveLayer.registerProvider({
  id: 'my-asr',
  label: '我的识别服务',
  autoEligible: false,
  supported() { return !!window.MyAsr; },
  start(opts) {
    this._unsub = MyAsr.start({ lang: opts.lang, onText: (text, speaker) => {
      this._emit('final', { text, speaker });
    }});
    this._emit('state', 'running');
  },
  stop() { if (this._unsub) this._unsub(); this._emit('state', 'idle'); },
  // on/off/_emit 可用一个简单事件表实现
  on(e, cb) { (this._h[e] = this._h[e] || []).push(cb); },
  off(e, cb) { this._h[e] = (this._h[e] || []).filter((f) => f !== cb); },
  _emit(e, p) { (this._h[e] || []).slice().forEach((f) => f(p)); }
});
InclusiveLayer.init({ captions: { provider: 'my-asr' } });
```

## 3. 本地 WebSocket 协议（sherpa 路线）

这是 `server/asr_server.py` 与 `src/modules/captions/sherpa-ws.js` 共同实现的协议；自定义网关照此实现即可复用前端。

### 连接

```text
ws://127.0.0.1:8765
```

### 客户端 → 服务端

```json
{"type":"config","lang":"zh-CN","sampleRate":16000,"format":"pcm16","channels":1}
```

随后发送二进制帧：**PCM16 little-endian、单声道、16 kHz**。每帧建议 20–100 ms（640–3200 字节）。
结束时发送：

```json
{"type":"stop"}
```

### 服务端 → 客户端

```json
{"type":"ready","engine":"sherpa","sampleRate":16000}
{"type":"partial","text":"识别中","speaker":"1"}
{"type":"final","text":"落定的一句","speaker":"1"}
{"type":"error","code":"engine-init-failed","message":"..."}
```

- `ready` 在 `config` 校验通过后发送；前端不等 `ready` 就开始推流，服务端会缓存最多 32 帧。
- `partial` 可多次；`final` 后前端清除临时文本。
- `speaker` 可选，字符串编号；前端按编号着色并允许改名。
- `error` 后前端会停止采集；服务端可选择关闭连接。

### 保活与关闭

服务端实现标准 WebSocket ping/pong；客户端断线后按 `sherpa.reconnect` 与 `maxRetries` 指数退避（0.5s 起，封顶 8s）。

## 4. 音频采集参数

浏览器侧用 `AudioContext` 取样，`ScriptProcessor`（兼容性优先）把浮点样本转成 PCM16：

```js
const ctx = new AudioContext({ sampleRate: 16000 });
const src = ctx.createMediaStreamSource(stream);
const node = ctx.createScriptProcessor(1024, 1, 1);
node.onaudioprocess = (e) => {
  const f32 = e.inputBuffer.getChannelData(0);
  const pcm = new Int16Array(f32.length);
  for (let i = 0; i < f32.length; i++) {
    const s = Math.max(-1, Math.min(1, f32[i]));
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  ws.send(pcm.buffer);
};
src.connect(node); node.connect(ctx.destination);
```

注意：

- `AudioContext` 的采样率不一定等于请求值，服务端需按 `config.sampleRate` 解释流；不一致会变调/识别率下降。
- 标签页采集（扩展）用 `chrome.tabCapture` + offscreen，保留原标签页可听播放（把音轨再接回 `destination`）。
- 停止时依次断开节点、停 track、关 AudioContext，避免麦克风指示灯常亮。

## 5. 说话人

`sherpa` 服务可加载 `campplus.onnx` 做在线声纹聚类：每个落定句提取 embedding，和已有质心比较，超过阈值归入同一人，否则新建（上限 6 人，超出归到最接近者）。
这是**在线聚类**，不是离线全局 diarization：

- 句段太短、噪声大时 embedding 不稳，容易串号；
- 两人音色接近时可能合并；
- 编号只在一场会话内有效，不跨连接持久化。

若要更准，可在自己的 Provider 里接完整的离线 diarization，把结果放在 `final.speaker`。

## 6. 延迟与模型选择

| 模型 | 体积 | 特点 |
| --- | --- | --- |
| `streaming-zipformer-zh-14M` | 约 71 MB | 轻、启动快；准确率一般，适合演示/低配机 |
| `streaming-zipformer-bilingual-zh-en` | 更大 | 中英混说 |
| 其他 sherpa 流式模型 | — | 只要目录含 `tokens.txt` + encoder/decoder/joiner 即可 |

延迟主要来自：帧大小（20–100 ms）、模型 lookahead、端点检测。演示环境实测 5.6 秒音频约 0.24 秒识别完成（云主机 CPU），
实时流式场景端到端通常在数百毫秒级，取决于机器与模型。

## 7. 安全

- 服务默认只监听 `127.0.0.1`；不要直接暴露公网。
- Origin 白名单默认允许：空 Origin（本机非浏览器客户端）、`chrome-extension://`、`moz-extension://`、`localhost`、`127.0.0.1`；
  需要别的来源用 `--allow-origin` 显式追加，不要用通配放过任意网页。
- 单连接文本消息上限 64 KB，最大并发连接 32；超限会拒绝，避免慢客户端拖垮服务。
- 服务不落盘音频/文本；生产环境仍建议加反向代理鉴权与 TLS（`wss://`）。

## 8. 调试清单

| 现象 | 排查 |
| --- | --- |
| 一直无字幕 | 服务是否 `ready`？地址是否 `ws://`？页面 origin 是否被白名单拒绝？ |
| `origin-not-allowed` | 用 `--allow-origin http://your-host:port`，或从 localhost 打开页面 |
| 有 `partial` 无 `final` | 是否发了 `stop`？端点检测是否触发？音频是否持续静音？ |
| 字幕乱码/变调 | 采样率不一致；确认 16 kHz、单声道、PCM16LE |
| 首个字延迟大 | 模型首次推理加载；预热一次或换更小模型 |
| 说话人乱 | 关掉声纹，或换更稳的 speaker embedding 模型 |
