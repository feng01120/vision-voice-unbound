/**
 * 与 Python mock 字幕服务的端到端协议测试。
 * 不依赖浏览器：Node 原生 WebSocket（无则回退 ws 包）。
 *
 * 运行：node tests/sherpa-mock.test.mjs
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = process.env.IL_TEST_PORT || '8807';
const WS = globalThis.WebSocket || (await import('ws')).default;
const PY = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');

function waitReady(child, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('server start timeout')), timeoutMs);
    child.stdout.on('data', (buf) => {
      if (buf.toString().includes('[ready]')) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.stderr.on('data', (buf) => process.stderr.write(buf));
    child.on('exit', (code) => reject(new Error('server exited: ' + code)));
  });
}

const server = spawn(PY, [path.join(ROOT, 'server', 'asr_server.py'), '--engine', 'mock', '--port', PORT], {
  cwd: ROOT,
  stdio: ['ignore', 'pipe', 'pipe']
});

try {
  await waitReady(server);

  const events = [];
  await new Promise((resolve, reject) => {
    const ws = new WS(`ws://127.0.0.1:${PORT}`);
    const timer = setTimeout(() => reject(new Error('timed out waiting for captions')), 12000);
    let feeder = null;

    ws.addEventListener('open', () => {
      ws.send(JSON.stringify({ type: 'config', lang: 'zh-CN', sampleRate: 16000, format: 'pcm16', channels: 1 }));
    });

    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      events.push(msg);
      if (msg.type === 'ready') {
        // 以 40ms 一帧推进：3200 字节 = 0.1s @16k/16bit
        feeder = setInterval(() => {
          ws.send(new Uint8Array(3200));
        }, 40);
        setTimeout(() => {
          clearInterval(feeder);
          ws.send(JSON.stringify({ type: 'stop' }));
        }, 5200);
      }
      if (msg.type === 'stopped') {
        clearTimeout(timer);
        clearInterval(feeder);
        ws.close();
        resolve();
      }
    });
    ws.addEventListener('error', (e) => reject(new Error('ws error: ' + (e.message || e.type))));
  });

  const ready = events.find((e) => e.type === 'ready');
  const partials = events.filter((e) => e.type === 'partial');
  const finals = events.filter((e) => e.type === 'final');

  assert.ok(ready && ready.engine === 'mock', '应收到 ready');
  assert.ok(partials.length > 0, '应收到临时字幕');
  assert.ok(finals.length >= 2, '应至少落定两句');
  assert.ok(finals.every((f) => f.text && f.speaker), 'final 应包含文本与说话人');
  assert.ok(!events.some((e) => e.type === 'error'), '不应有错误事件');
  assert.ok(partials.every((p) => p.text.length > 0), 'partial 文本不应为空');

  console.log(`PASS mock 协议：ready=${ready.engine} partial=${partials.length} final=${finals.length}`);
  console.log('样例：', finals[0].text, '| speaker', finals[0].speaker);
} finally {
  server.kill('SIGTERM');
}
