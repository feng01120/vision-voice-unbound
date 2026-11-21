# 本地实时字幕服务（server/）

把浏览器采集到的音频变成字幕，**识别在本机完成，不经过云端**。

- `--engine mock`：**零依赖**，按音频时长吐出示例字幕，用来验证「页面 → 扩展 → WebSocket → 字幕」整条链路。
- `--engine sherpa`：使用 [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) 做真正的离线流式识别，可选声纹编号。

## 快速开始（mock）

```bash
python3 server/asr_server.py
# 输出：[ready] ws://127.0.0.1:8765  engine=mock
```

浏览器里打开 demo，字幕来源选「本地 sherpa 服务」，地址填 `ws://127.0.0.1:8765`，点开始即可看到示例字幕。

## 真实识别（sherpa）

```bash
python3 -m pip install -r server/requirements.txt

# 14M 中文流式模型（约 71 MB，解压后可直接用）
curl -L -o zh.tar.bz2 \
  https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-streaming-zipformer-zh-14M-2023-02-23.tar.bz2
tar xf zh.tar.bz2

python3 server/asr_server.py \
  --engine sherpa \
  --model-dir sherpa-onnx-streaming-zipformer-zh-14M-2023-02-23
```

模型目录里只要有 `tokens.txt` 和 `encoder/decoder/joiner` 三类 onnx 即可；服务会自动识别官方 `encoder-epoch-99-avg-1.int8.onnx` 这类命名，并优先使用 int8。

> 实测（云主机 CPU）：5.6 秒中文音频，识别耗时约 0.24 秒。
> 模型只支持中文；需要中英混说可换 `sherpa-onnx-streaming-zipformer-bilingual-zh-en-2023-02-20`。

### 可选：说话人编号

```bash
curl -L -o campplus.onnx \
  https://github.com/k2-fsa/sherpa-onnx/releases/download/speaker-recongition-models/3dspeaker_speech_campplus_sv_zh-cn_16k-common.onnx

python3 server/asr_server.py --engine sherpa \
  --model-dir <模型目录> \
  --speaker-model campplus.onnx
```

每个落定句会带 `speaker: "1" / "2" …`。这是**在线声纹聚类**（余弦相似度 + 质心更新），不是严格的离线 diarization：音质差、说话人音色接近时可能串号。字幕本身不受影响，关掉 `--speaker-model` 即可。

## 协议

客户端 → 服务端：

```json
{"type":"config","lang":"zh-CN","sampleRate":16000,"format":"pcm16","channels":1}
```

随后发送二进制帧（PCM16LE、单声道、16 kHz），结束时发送 `{"type":"stop"}`。

服务端 → 客户端：

```json
{"type":"ready","engine":"mock","sampleRate":16000}
{"type":"partial","text":"识别中","speaker":"1"}
{"type":"final","text":"落定的一句","speaker":"1"}
{"type":"error","code":"...","message":"..."}
```

- `partial` 可能多次，`final` 落定后前端会清除临时文本。
- 音频在 `config` 之前到达会先缓存（最多 32 帧），收到 `config` 后回放。

## 安全与隐私

- 默认只监听 `127.0.0.1`。改成 `0.0.0.0` 等于把麦克风/标签页音频入口暴露到局域网，请自行加防火墙或反向代理鉴权。
- 服务不落盘音频，也不保存文本；日志只有连接信息（`--verbose`）。
- 浏览器扩展只在你点击图标后采集**当前标签页**声音，停止即释放音轨。

## 常见问题

| 现象 | 处理 |
| --- | --- |
| `engine-init-failed` | 模型目录缺少 tokens/encoder/decoder/joiner；看错误信息里的路径 |
| 一直没有 `ready` | 端口被占用；换 `--port`，并同步改扩展/页面里的地址 |
| 识别结果为空 | 确认发送的是 16 kHz PCM16LE 单声道；模型语言是否匹配 |
| 声音变小/静音 | 扩展已把音轨接回 `AudioContext.destination`；若页面本身用了 DRM/受保护媒体，可能无法采集 |
| 说话人总是 1 | 只有一路音色；或句段太短，声纹模型 `is_ready` 未满足 |

## 测试

```bash
# mock 协议（无需模型）
node tests/sherpa-mock.test.mjs

# 真实模型（没有模型会自动跳过）
IL_MODEL_DIR=/path/to/model node tests/sherpa-real.test.mjs
```
