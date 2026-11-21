const DEFAULTS = { wsUrl: 'ws://127.0.0.1:8765', lang: 'zh-CN', autoOpen: true };

async function load() {
  const saved = await chrome.storage.local.get(DEFAULTS);
  document.getElementById('ws').value = saved.wsUrl;
  document.getElementById('lang').value = saved.lang;
  document.getElementById('autoOpen').checked = saved.autoOpen !== false;
}

function setStatus(text, ok) {
  const el = document.getElementById('status');
  el.textContent = text;
  el.style.color = ok ? '#1a7f37' : '#b42318';
}

document.getElementById('save').addEventListener('click', async () => {
  const wsUrl = document.getElementById('ws').value.trim() || DEFAULTS.wsUrl;
  await chrome.storage.local.set({
    wsUrl,
    lang: document.getElementById('lang').value,
    autoOpen: document.getElementById('autoOpen').checked
  });
  setStatus('已保存', true);
});

document.getElementById('test').addEventListener('click', () => {
  const url = document.getElementById('ws').value.trim() || DEFAULTS.wsUrl;
  setStatus('连接中…', true);
  let done = false;
  const ws = new WebSocket(url);
  const timer = setTimeout(() => {
    if (done) return;
    done = true;
    try { ws.close(); } catch (_) {}
    setStatus('超时：服务没启动，或地址不对', false);
  }, 4000);

  ws.addEventListener('open', () => {
    ws.send(JSON.stringify({ type: 'config', lang: document.getElementById('lang').value, sampleRate: 16000, format: 'pcm16', channels: 1 }));
  });
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.type === 'ready' && !done) {
      done = true;
      clearTimeout(timer);
      setStatus(`连接成功（${msg.engine || 'unknown'}）`, true);
      ws.send(JSON.stringify({ type: 'stop' }));
      ws.close();
    }
  });
  ws.addEventListener('error', () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    setStatus('连接失败：请确认服务已启动', false);
  });
});

load();
