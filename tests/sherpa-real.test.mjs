/**
 * 真实 sherpa 引擎的 WebSocket 端到端测试。
 * 需要先下载模型（见 server/README.md），通过 IL_MODEL_DIR 指定。
 * 模型不存在时自动跳过，不阻塞 CI。
 *
 * 运行：IL_MODEL_DIR=models/xxx node tests/sherpa-real.test.mjs
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MODEL = process.env.IL_MODEL_DIR || path.join(ROOT, 'models', 'sherpa-onnx-streaming-zipformer-zh-14M-2023-02-23');
const PORT = process.env.IL_TEST_PORT || '8808';
const WS = globalThis.WebSocket || (await import('ws')).default;
const PY = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');

if (!fs.existsSync(path.join(MODEL, 'tokens.txt'))) {
  console.log('SKIP 未找到模型：' + MODEL);
  process.exit(0);
}

function wavPcm(file) {
  const buf = fs.readFileSync(file);
  let off = 12;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === 'data') return buf.subarray(off + 8, off + 8 + size);
    off += 8 + size + (size % 2);
  }
  return buf.subarray(44);
}

function waitReady(child, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('model load timeout')), timeoutMs);
    let err = '';
    child.stdout.on('data', (b) => {
      if (b.toString().includes('[ready]')) { clearTimeout(timer); resolve(); }
    });
    child.stderr.on('data', (b) => { err += b.toString(); });
    child.on('exit', (c) => reject(new Error(`server exited ${c}: ${err.slice(-400)}`)));
  });
}

const pcm = wavPcm(path.join(MODEL, 'test_wavs', '0.wav'));
const server = spawn(PY, [path.join(ROOT, 'server', 'asr_server.py'), '--engine', 'sherpa', '--model-dir', MODEL, '--port', PORT], {
  cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe']
});

try {
  await waitReady(server);
  const events = [];
  await new Promise((resolve, reject) => {
    const ws = new WS(`ws://127.0.0.1:${PORT}`);
    const timer = setTimeout(() => reject(new Error('caption timeout')), 30000);
    let idx = 0;
    ws.addEventListener('open', () => {
      ws.send(JSON.stringify({ type: 'config', lang: 'zh-CN', sampleRate: 16000, format: 'pcm16', channels: 1 }));
    });
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      events.push(msg);
      if (msg.type === 'ready') {
        // 按 0.1s 一帧推送，模拟实时麦克风
        const timerFeed = setInterval(() => {
          if (idx >= pcm.length) {
            clearInterval(timerFeed);
            ws.send(JSON.stringify({ type: 'stop' }));
            return;
          }
          ws.send(pcm.subarray(idx, idx + 3200));
          idx += 3200;
        }, 60);
      }
      if (msg.type === 'stopped') {
        clearTimeout(timer);
        ws.close();
        resolve();
      }
      if (msg.type === 'error') {
        clearTimeout(timer);
        reject(new Error(msg.code + ': ' + msg.message));
      }
    });
    ws.addEventListener('error', (e) => reject(new Error('ws error: ' + (e.message || e.type))));
  });

  const finals = events.filter((e) => e.type === 'final');
  const partials = events.filter((e) => e.type === 'partial');
  assert.ok(finals.length >= 1, '应有落定结果');
  const text = finals.map((f) => f.text).join('');
  assert.ok(text.length >= 6, '识别文本不应为空：' + text);
  assert.ok(partials.length >= 1, '应有中间结果');
  console.log(`PASS sherpa 端到端：partial=${partials.length} final=${finals.length}`);
  console.log('识别结果：' + text.slice(0, 80));
} finally {
  server.kill('SIGTERM');
}
