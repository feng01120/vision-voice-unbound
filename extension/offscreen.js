/**
 * offscreen 文档：抓取标签页音频 -> 降采样 -> PCM16 -> 本地 WS。
 * 这里没有界面，所有事件通过 runtime 消息转发给 service worker。
 */

const TARGET_RATE = 16000;
let session = null;

function report(event, tabId) {
  chrome.runtime.sendMessage({ type: 'il-caption', tabId, event }).catch(() => {});
}

function downsampleBuffer(buffer, inRate, outRate) {
  if (outRate === inRate) return buffer;
  const ratio = inRate / outRate;
  const length = Math.floor(buffer.length / ratio);
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const a = buffer[idx] || 0;
    const b = buffer[idx + 1] || a;
    out[i] = a + (b - a) * frac;
  }
  return out;
}

function toPcm16(float32) {
  const buf = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buf);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buf;
}

function closeWs(ws, waitMs) {
  try {
    if (ws && ws.readyState <= 1) {
      ws.send(JSON.stringify({ type: 'stop' }));
      setTimeout(function () {
        try { ws.close(); } catch (_) {}
      }, waitMs || 0);
    }
  } catch (_) {}
}

async function start(msg) {
  await stop(true);

  const tabId = msg.tabId;
  const sessionObj = { tabId, ws: null, ctx: null, stream: null, node: null, ready: false, closed: false };
  session = sessionObj;

  let ws;
  try {
    ws = new WebSocket(msg.wsUrl);
  } catch (e) {
    report({ type: 'error', code: 'extension-ws-invalid', message: '字幕服务地址无效' }, tabId);
    return;
  }
  sessionObj.ws = ws;

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('连接超时')), 5000);
    ws.addEventListener('open', () => {
      clearTimeout(timer);
      resolve();
    });
    ws.addEventListener('error', () => {
      clearTimeout(timer);
      reject(new Error('连接失败'));
    });
  }).catch((e) => {
    report({ type: 'error', code: 'extension-ws-failed', message: e.message + '：请确认本地字幕服务已启动' }, tabId);
  });

  if (!sessionObj.ws || sessionObj.ws.readyState !== 1) return;

  ws.addEventListener('message', (ev) => {
    let data;
    try { data = JSON.parse(ev.data); } catch (_) { return; }
    if (data.type === 'ready') {
      sessionObj.ready = true;
      if (sessionObj.readyTimer) { clearTimeout(sessionObj.readyTimer); sessionObj.readyTimer = null; }
    }
    if (['ready', 'partial', 'final', 'error', 'stopped'].includes(data.type)) {
      report(data, tabId);
    }
  });
  ws.addEventListener('close', () => {
    if (!sessionObj.closed && sessionObj.started) {
      report({ type: 'error', code: 'extension-ws-closed', message: '字幕服务连接断开' }, tabId);
    }
  });

  ws.send(JSON.stringify({
    type: 'config',
    lang: msg.lang || 'zh-CN',
    sampleRate: TARGET_RATE,
    format: 'pcm16',
    channels: 1
  }));

  // 服务不回 ready 时不要“静默无声”：明确提示并释放会话
  sessionObj.readyTimer = setTimeout(() => {
    if (sessionObj.ready || sessionObj.closed) return;
    report({ type: 'error', code: 'extension-not-ready', message: '字幕服务未返回 ready，请检查模型是否加载成功' }, tabId);
    stop(true);
  }, 5000);

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        mandatory: {
          chromeMediaSource: 'tab',
          chromeMediaSourceId: msg.streamId
        }
      },
      video: false
    });
  } catch (e) {
    report({ type: 'error', code: 'extension-capture-failed', message: '无法采集标签页音频：' + (e.message || e) }, tabId);
    closeWs(ws);
    return;
  }

  sessionObj.stream = stream;
  const ctx = new AudioContext();
  sessionObj.ctx = ctx;
  const source = ctx.createMediaStreamSource(stream);

  // 让用户继续听见标签页的声音（tabCapture 默认会把标签页静音）
  source.connect(ctx.destination);

  const node = ctx.createScriptProcessor(4096, 1, 1);
  sessionObj.node = node;
  node.onaudioprocess = (e) => {
    if (!sessionObj.ws || sessionObj.ws.readyState !== 1 || !sessionObj.ready) return;
    const input = e.inputBuffer.getChannelData(0);
    const pcm = toPcm16(downsampleBuffer(input, ctx.sampleRate, TARGET_RATE));
    try { sessionObj.ws.send(pcm); } catch (_) {}
  };

  const mute = ctx.createGain();
  mute.gain.value = 0;
  source.connect(node);
  node.connect(mute);
  mute.connect(ctx.destination);

  sessionObj.started = true;
  report({ type: 'state', running: true }, tabId);
}

async function stop(silent) {
  const s = session;
    session = null;
  if (!s) return;
  s.closed = true;
  if (s.node) {
    try { s.node.disconnect(); } catch (_) {}
  }
  if (s.stream) {
    s.stream.getTracks().forEach((t) => { try { t.stop(); } catch (_) {} });
  }
  if (s.ctx) {
    try { await s.ctx.close(); } catch (_) {}
  }
  if (s.ws) {
    closeWs(s.ws, 300); // 留出时间让服务端把最后一句 final 发回来
  }
  if (!silent) report({ type: 'state', running: false }, s.tabId);
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.target !== 'offscreen') return;
  if (msg.type === 'start') {
    start(msg).catch((e) => report({ type: 'error', code: 'extension-start-failed', message: String(e && e.message || e) }, msg.tabId));
    sendResponse({ ok: true });
  } else if (msg.type === 'stop') {
    stop(false).then(() => sendResponse({ ok: true }));
    return true;
  }
});
