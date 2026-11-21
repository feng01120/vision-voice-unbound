#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
inclusive-layer 本地实时字幕服务
=================================

一个尽量零依赖的 WebSocket 服务：浏览器把 16k / 单声道 / PCM16 音频流推上来，
服务端返回 partial / final 文本，可选带说话人编号。

两种引擎：
  --engine mock    无需模型，按音频时长吐出示例字幕，用来验证整条链路与 UI。
  --engine sherpa  使用 sherpa-onnx 的流式模型做真正的离线识别（需安装依赖与模型）。

协议（与 src/modules/captions/sherpa-ws.js 对齐）
------------------------------------------------
客户端 -> 服务端
  {"type":"config","lang":"zh-CN","sampleRate":16000,"format":"pcm16","channels":1}
  二进制帧：PCM16LE 单声道
  {"type":"stop"}

服务端 -> 客户端
  {"type":"ready","engine":"mock"}
  {"type":"partial","text":"...","speaker":"1"}
  {"type":"final","text":"...","speaker":"1"}
  {"type":"error","code":"...","message":"..."}

用法：
  python3 asr_server.py --engine mock
  python3 asr_server.py --engine sherpa --model-dir models/zh-14M
  python3 asr_server.py --engine sherpa --model-dir models/zh-14M --speaker-model models/campplus.onnx

安全：默认只监听 127.0.0.1，避免把麦克风音频暴露到局域网。
"""

import argparse
import asyncio
import base64
import fnmatch
import hashlib
import json
import math
import os
import struct
import sys
import time
from urllib.parse import urlparse

GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
MAX_MESSAGE = 8 * 1024 * 1024


def origin_allowed(origin, extra_patterns):
    """默认只允许本机页面与浏览器扩展连接，降低任意网站连本机 WS 的风险。"""
    if not origin:
        return True  # 非浏览器客户端（命令行 / 自动化测试）
    if origin == "null":
        return False
    for pat in extra_patterns or []:
        if pat == "*" or fnmatch.fnmatch(origin, pat):
            return True
    if origin.startswith("chrome-extension://") or origin.startswith("moz-extension://"):
        return True
    try:
        host = urlparse(origin).hostname or ""
    except ValueError:
        return False
    return host in ("127.0.0.1", "localhost", "::1", "0.0.0.0")


# ---------------------------------------------------------------------------
# 极简 WebSocket（RFC 6455），只为本项目的文本/二进制小帧服务
# ---------------------------------------------------------------------------

class WebSocket:
    def __init__(self, reader, writer):
        self.reader = reader
        self.writer = writer
        self.closed = False
        self.origin = ""

    async def handshake(self):
        request = await self.reader.readuntil(b"\r\n\r\n")
        lines = request.decode("latin-1").split("\r\n")
        if not lines:
            raise ValueError("empty request")
        headers = {}
        for line in lines[1:]:
            if ":" in line:
                k, v = line.split(":", 1)
                headers[k.strip().lower()] = v.strip()
        if headers.get("upgrade", "").lower() != "websocket":
            raise ValueError("not a websocket upgrade request")
        key = headers.get("sec-websocket-key")
        self.origin = headers.get("origin", "")
        if not key:
            raise ValueError("missing Sec-WebSocket-Key")
        accept = base64.b64encode(
            hashlib.sha1((key + GUID).encode("ascii")).digest()
        ).decode("ascii")
        self.writer.write(
            (
                "HTTP/1.1 101 Switching Protocols\r\n"
                "Upgrade: websocket\r\n"
                "Connection: Upgrade\r\n"
                f"Sec-WebSocket-Accept: {accept}\r\n\r\n"
            ).encode("ascii")
        )
        await self.writer.drain()

    async def _read_frame(self):
        b1, b2 = await self.reader.readexactly(2)
        fin = bool(b1 & 0x80)
        opcode = b1 & 0x0F
        masked = bool(b2 & 0x80)
        length = b2 & 0x7F
        if length == 126:
            (length,) = struct.unpack("!H", await self.reader.readexactly(2))
        elif length == 127:
            (length,) = struct.unpack("!Q", await self.reader.readexactly(8))
        if length > MAX_MESSAGE:
            raise ValueError("frame too large")
        mask = await self.reader.readexactly(4) if masked else None
        payload = await self.reader.readexactly(length) if length else b""
        if mask:
            payload = bytes(payload[i] ^ mask[i % 4] for i in range(len(payload)))
        return fin, opcode, payload

    async def recv(self):
        """返回 (opcode, payload)。自动处理分片、ping/pong/close。"""
        frag_opcode = None
        frag_buf = b""
        while True:
            fin, opcode, payload = await self._read_frame()
            if opcode == 0x8:  # close
                await self._send_frame(0x8, payload[:125])
                self.closed = True
                return 0x8, b""
            if opcode == 0x9:  # ping
                await self._send_frame(0xA, payload[:125])
                continue
            if opcode == 0xA:
                continue
            if opcode in (0x1, 0x2):
                if fin:
                    return opcode, payload
                frag_opcode = opcode
                frag_buf = payload
                continue
            if opcode == 0x0:
                frag_buf += payload
                if fin:
                    return frag_opcode or 0x1, frag_buf
                continue

    async def _send_frame(self, opcode, payload=b""):
        if self.closed and opcode != 0x8:
            return
        header = bytearray([0x80 | opcode])
        n = len(payload)
        if n < 126:
            header.append(n)
        elif n < 65536:
            header.append(126)
            header.extend(struct.pack("!H", n))
        else:
            header.append(127)
            header.extend(struct.pack("!Q", n))
        self.writer.write(bytes(header) + payload)
        await self.writer.drain()

    async def send_text(self, text):
        await self._send_frame(0x1, text.encode("utf-8"))

    async def send_json(self, obj):
        await self.send_text(json.dumps(obj, ensure_ascii=False))

    async def close(self, code=1000, reason=""):
        if self.closed:
            return
        self.closed = True
        try:
            await self._send_frame(0x8, struct.pack("!H", code) + reason.encode("utf-8")[:123])
        except Exception:
            pass
        try:
            self.writer.close()
        except Exception:
            pass


# ---------------------------------------------------------------------------
# 引擎
# ---------------------------------------------------------------------------

MOCK_LINES = [
    ("1", "大家好，这是一条本地生成的实时字幕。"),
    ("2", "它不经过云端，音频只在你的电脑里。"),
    ("1", "右边可以切换拼音注音，也可以一键转成繁体。"),
    ("2", "按 Alt 加 C 可以随时打开或关闭字幕。"),
    ("1", "如果你听见声音，却看不清字，希望它能帮上忙。"),
    ("2", "下面重复一遍，方便你观察断句和说话人标签。"),
]


class MockEngine:
    """按“已接收音频时长”推进示例文本，用于端到端验证。"""

    name = "mock"
    chars_per_second = 4.5

    def __init__(self, sample_rate=16000):
        self.sample_rate = sample_rate or 16000
        self.bytes_per_second = self.sample_rate * 2
        self.seconds = 0.0
        self.line_index = 0
        self.last_len = 0
        self.current = ""
        self.speaker = MOCK_LINES[0][0]

    def start(self):
        return []

    def _line(self):
        return MOCK_LINES[self.line_index % len(MOCK_LINES)]

    def feed(self, pcm):
        if not pcm:
            return []
        self.seconds += len(pcm) / float(self.bytes_per_second)
        speaker, line = self._line()
        target = int(self.seconds * self.chars_per_second)
        target = min(target, len(line))
        events = []
        if target > self.last_len:
            self.last_len = target
            self.current = line[:target]
            self.speaker = speaker
            if target >= len(line):
                events.append({"type": "final", "text": line, "speaker": speaker})
                self.line_index += 1
                self.seconds = 0.0
                self.last_len = 0
                self.current = ""
            else:
                events.append({"type": "partial", "text": self.current, "speaker": speaker})
        return events

    def stop(self):
        events = []
        if self.current:
            events.append({"type": "final", "text": self.current, "speaker": self.speaker})
        self.current = ""
        self.last_len = 0
        self.seconds = 0.0
        return events


class SpeakerTracker:
    """轻量在线声纹聚类：余弦相似度 + 质心更新。

    没有声纹模型时返回 None，不影响字幕本身。
    """

    def __init__(self, threshold=0.55, max_speakers=6):
        self.threshold = threshold
        self.max_speakers = max(1, int(max_speakers))
        self.centroids = []
        self.counts = []

    @staticmethod
    def _norm(v):
        n = math.sqrt(sum(x * x for x in v))
        return [x / n for x in v] if n else v

    def assign(self, embedding):
        if not embedding:
            return None
        vec = self._norm(list(embedding))
        best, best_score = -1, -1.0
        for i, c in enumerate(self.centroids):
            score = sum(a * b for a, b in zip(vec, c))
            if score > best_score:
                best, best_score = i, score
        if best >= 0 and best_score >= self.threshold:
            n = self.counts[best]
            self.centroids[best] = self._norm(
                [(c * n + v) / (n + 1) for c, v in zip(self.centroids[best], vec)]
            )
            self.counts[best] = n + 1
            return str(best + 1)
        if len(self.centroids) >= self.max_speakers:
            # 已达到上限：归到最接近的说话人，避免 UI 出现第 7 种颜色
            return str(best + 1) if best >= 0 else "1"
        self.centroids.append(vec)
        self.counts.append(1)
        return str(len(self.centroids))


class SherpaEngine:
    """sherpa-onnx 流式识别；模型目录需包含 tokens/encoder/decoder/joiner。"""

    name = "sherpa"

    def __init__(self, model_dir, speaker_model=None, sample_rate=16000, threads=2):
        try:
            import sherpa_onnx  # noqa: F401
        except ImportError as e:
            raise RuntimeError(
                "未安装 sherpa-onnx，请先 pip install -r server/requirements.txt"
            ) from e

        self.sherpa_onnx = sherpa_onnx
        self.sample_rate = sample_rate or 16000
        self.threads = threads
        self.model_dir = model_dir
        self.last_text = ""
        self.segment = []
        self.tracker = SpeakerTracker() if speaker_model else None
        self.extractor = None

        tokens = self._pick("tokens.txt", "tokens")
        encoder = self._pick("encoder.onnx", "encoder.int8.onnx", "encoder")
        decoder = self._pick("decoder.onnx", "decoder")
        joiner = self._pick("joiner.onnx", "joiner.int8.onnx", "joiner")
        if not (tokens and encoder and decoder and joiner):
            raise RuntimeError(
                f"模型目录缺少文件：{model_dir}（需要 tokens.txt / encoder.onnx / decoder.onnx / joiner.onnx）"
            )

        self.recognizer = sherpa_onnx.OnlineRecognizer.from_transducer(
            tokens=tokens,
            encoder=encoder,
            decoder=decoder,
            joiner=joiner,
            num_threads=threads,
            sample_rate=self.sample_rate,
            feature_dim=80,
            decoding_method="greedy_search",
            enable_endpoint_detection=True,
            rule1_min_trailing_silence=2.4,
            rule2_min_trailing_silence=1.2,
            rule3_min_utterance_length=20.0,
        )
        self.stream = self.recognizer.create_stream()

        if speaker_model:
            cfg = sherpa_onnx.SpeakerEmbeddingExtractorConfig(
                model=speaker_model, num_threads=threads, provider="cpu"
            )
            if not cfg.validate():
                raise RuntimeError(f"声纹模型无效：{speaker_model}")
            self.extractor = sherpa_onnx.SpeakerEmbeddingExtractor(config=cfg)

        self.np = None

    def _pick(self, *names):
        # 先精确匹配，再兼容 sherpa 官方模型的 encoder-epoch-xx.onnx / *.int8.onnx 命名
        for n in names:
            p = os.path.join(self.model_dir, n)
            if os.path.isfile(p):
                return p
        try:
            files = os.listdir(self.model_dir)
        except OSError:
            return None
        for n in names:
            stem = n[:-5] if n.endswith(".onnx") else n
            if stem not in ("encoder", "decoder", "joiner"):
                continue
            cands = [
                f for f in files
                if f.startswith(stem) and f.endswith(".onnx")
            ]
            int8 = [f for f in cands if ".int8." in f]
            if int8:
                return os.path.join(self.model_dir, sorted(int8)[0])
            if cands:
                return os.path.join(self.model_dir, sorted(cands)[0])
        return None

    def _numpy(self):
        if self.np is None:
            import numpy as np

            self.np = np
        return self.np

    def start(self):
        return []

    def feed(self, pcm):
        np = self._numpy()
        samples = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0
        if samples.size == 0:
            return []
        self.segment.append(samples)
        self.stream.accept_waveform(self.sample_rate, samples)
        while self.recognizer.is_ready(self.stream):
            self.recognizer.decode_stream(self.stream)

        text = (self.recognizer.get_result(self.stream) or "").strip()
        events = []
        if text and text != self.last_text:
            self.last_text = text
            events.append({"type": "partial", "text": text})

        if self.recognizer.is_endpoint(self.stream):
            if text:
                events.append(
                    {
                        "type": "final",
                        "text": text,
                        "speaker": self._speaker_for_segment(),
                    }
                )
            self.recognizer.reset(self.stream)
            self.last_text = ""
            self.segment = []
        return events

    def _speaker_for_segment(self):
        if not self.extractor or not self.segment:
            return None
        np = self._numpy()
        audio = np.concatenate(self.segment)
        try:
            stream = self.extractor.create_stream()
            stream.accept_waveform(self.sample_rate, audio)
            stream.input_finished()
            if not self.extractor.is_ready(stream):
                return None
            emb = self.extractor.compute(stream)
            return self.tracker.assign(emb)
        except Exception:
            return None

    def stop(self):
        events = []
        text = (self.recognizer.get_result(self.stream) or "").strip()
        if text:
            events.append({"type": "final", "text": text, "speaker": self._speaker_for_segment()})
        self.last_text = ""
        self.segment = []
        return events


def make_engine(args, cfg):
    if args.engine == "mock":
        return MockEngine(cfg.get("sampleRate", 16000))
    return SherpaEngine(
        args.model_dir,
        args.speaker_model,
        cfg.get("sampleRate", 16000),
        args.threads,
    )


# ---------------------------------------------------------------------------
# 连接处理
# ---------------------------------------------------------------------------

async def handle_connection(reader, writer, args):
    ws = WebSocket(reader, writer)
    try:
        await ws.handshake()
    except Exception:
        writer.close()
        return

    if not origin_allowed(ws.origin, args.allow_origin):
        try:
            await ws.send_json(
                {"type": "error", "code": "origin-not-allowed", "message": f"来源不被允许：{ws.origin}"}
            )
            await ws.close(1008, "origin not allowed")
        except Exception:
            pass
        writer.close()
        return

    engine = None
    cfg = {}
    queued_audio = []
    peer = writer.get_extra_info("peername")
    if args.verbose:
        print(f"[conn] {peer}", flush=True)

    try:
        while not ws.closed:
            opcode, payload = await ws.recv()
            if opcode == 0x8:
                break
            if opcode == 0x1:
                try:
                    msg = json.loads(payload.decode("utf-8"))
                except Exception:
                    await ws.send_json({"type": "error", "code": "bad-json", "message": "消息不是合法 JSON"})
                    continue
                mtype = msg.get("type")
                if mtype == "config":
                    cfg = msg
                    try:
                        engine = make_engine(args, cfg)
                    except Exception as e:
                        await ws.send_json(
                            {"type": "error", "code": "engine-init-failed", "message": str(e)}
                        )
                        continue
                    for chunk in queued_audio:
                        for ev in engine.feed(chunk):
                            await ws.send_json(ev)
                    queued_audio = []
                    await ws.send_json(
                        {"type": "ready", "engine": engine.name, "sampleRate": cfg.get("sampleRate", 16000)}
                    )
                elif mtype == "stop":
                    if engine:
                        for ev in engine.stop():
                            await ws.send_json(ev)
                    await ws.send_json({"type": "stopped"})
                elif mtype == "ping":
                    await ws.send_json({"type": "pong", "t": msg.get("t")})
                else:
                    await ws.send_json(
                        {"type": "error", "code": "unknown-type", "message": f"未知消息类型：{mtype}"}
                    )
            elif opcode == 0x2:
                if engine is None:
                    if len(queued_audio) < 32:
                        queued_audio.append(payload)
                    continue
                try:
                    for ev in engine.feed(payload):
                        await ws.send_json(ev)
                except Exception as e:
                    await ws.send_json(
                        {"type": "error", "code": "decode-failed", "message": str(e)}
                    )
    except (asyncio.IncompleteReadError, ConnectionResetError):
        pass
    except Exception as e:
        if args.verbose:
            print(f"[error] {peer}: {e}", flush=True)
    finally:
        try:
            await ws.close()
        except Exception:
            pass
        if args.verbose:
            print(f"[close] {peer}", flush=True)


async def amain(args):
    server = await asyncio.start_server(
        lambda r, w: handle_connection(r, w, args), args.host, args.port
    )
    addrs = ", ".join(str(s.getsockname()) for s in server.sockets)
    print(f"[ready] ws://{addrs}  engine={args.engine}", flush=True)
    if args.engine == "mock":
        print("[hint] mock 模式按音频时长输出示例字幕；真实识别请加 --engine sherpa", flush=True)
    async with server:
        await server.serve_forever()


def main():
    p = argparse.ArgumentParser(description="inclusive-layer 本地实时字幕服务")
    p.add_argument("--host", default="127.0.0.1", help="监听地址，默认只允许本机")
    p.add_argument("--port", type=int, default=8765)
    p.add_argument("--engine", choices=["mock", "sherpa"], default="mock")
    p.add_argument("--model-dir", default="", help="sherpa 流式模型目录")
    p.add_argument("--speaker-model", default="", help="可选：声纹 embedding 模型（onnx）")
    p.add_argument("--threads", type=int, default=2)
    p.add_argument(
        "--allow-origin",
        action="append",
        default=[],
        help="额外允许的 Origin（可重复，支持通配符；* 表示不限制）",
    )
    p.add_argument("--verbose", action="store_true")
    args = p.parse_args()

    if args.engine == "sherpa" and not args.model_dir:
        p.error("--engine sherpa 需要 --model-dir")

    try:
        asyncio.run(amain(args))
    except KeyboardInterrupt:
        print("\n[bye]", flush=True)


if __name__ == "__main__":
    main()
