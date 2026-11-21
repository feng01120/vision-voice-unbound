/**
 * inclusive-layer 扩展 service worker
 * ------------------------------------
 * 一次点击：注入页面增强层 → 抓取当前标签页音频 → 交给 offscreen 采集并推送到本地 WS。
 * 再次点击同一标签页：停止采集并关闭 offscreen。
 */

const OFFSCREEN_PATH = 'offscreen.html';
const DEFAULTS = {
  wsUrl: 'ws://127.0.0.1:8765',
  lang: 'zh-CN',
  autoOpen: true
};

let activeTabId = null;

async function getSettings() {
  const saved = await chrome.storage.local.get(DEFAULTS);
  return Object.assign({}, DEFAULTS, saved);
}

async function ensureOffscreen() {
  if (chrome.offscreen.hasDocument && (await chrome.offscreen.hasDocument())) return;
  try {
    await chrome.offscreen.createDocument({
      url: OFFSCREEN_PATH,
      reasons: ['USER_MEDIA'],
      justification: '在当前标签页采集音频并生成实时字幕'
    });
  } catch (e) {
    // 已存在时忽略
    if (!String(e && e.message).includes('single offscreen')) throw e;
  }
}

async function closeOffscreen() {
  try {
    if (chrome.offscreen.hasDocument && (await chrome.offscreen.hasDocument())) {
      await chrome.offscreen.closeDocument();
    }
  } catch (_) {}
}

/** 在页面主世界执行：确保增强层已初始化并打开面板、开始字幕 */
function bootPage(cfg) {
  if (!window.InclusiveLayer) return { ok: false, reason: 'bundle-missing' };
  const IL = window.InclusiveLayer;
  try {
    if (!IL._instance) {
      IL.init({
        captions: {
          provider: 'extension',
          audioSource: 'external',
          draggable: true,
          showInterim: true
        },
        autoInit: false
      });
    } else {
      // 页面可能已经自己初始化过：强制切到扩展桥，避免又去抢麦克风
      const c = IL._instance.ctx.config.captions;
      if (IL.state().captionsRunning && IL.state().provider !== 'extension') IL.stopCaptions();
      c.provider = 'extension';
      c.audioSource = 'external';
    }
    if (cfg.autoOpen) IL.open();
    if (!IL.state().captionsRunning) IL.startCaptions();
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: String(e && e.message || e) };
  }
}

async function startForTab(tab) {
  const settings = await getSettings();

  // 1) 取 streamId（必须紧跟用户手势）
  const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id });

  // 2) 注入页面桥（幂等）与增强层（主世界，绕过页面 CSP）
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['content.js']
  });
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['vendor/inclusive-layer.js'],
    world: 'MAIN'
  });

  // 3) 初始化 + 打开面板 + 启动字幕
  const [res] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: bootPage,
    args: [{ autoOpen: settings.autoOpen }],
    world: 'MAIN'
  });

  if (!res || !res.result || !res.result.ok) {
    throw new Error('page boot failed: ' + (res && res.result ? res.result.reason : 'no-result'));
  }

  // 4) offscreen 采集 + WS
  await ensureOffscreen();
  await chrome.runtime.sendMessage({
    target: 'offscreen',
    type: 'start',
    streamId,
    wsUrl: settings.wsUrl,
    lang: settings.lang,
    tabId: tab.id
  });

  activeTabId = tab.id;
  await chrome.action.setBadgeText({ tabId: tab.id, text: 'ON' });
  await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: '#2f6fed' });
}

async function stopForTab(tabId) {
  try {
    await chrome.runtime.sendMessage({ target: 'offscreen', type: 'stop' });
  } catch (_) {}
  await closeOffscreen();
  activeTabId = null;
  try {
    await chrome.action.setBadgeText({ tabId, text: '' });
  } catch (_) {}
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'il-caption', event: { type: 'state', running: false } });
  } catch (_) {}
}

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab || tab.id == null) return;
  try {
    if (activeTabId === tab.id) {
      await stopForTab(tab.id);
    } else {
      if (activeTabId != null) await stopForTab(activeTabId);
      await startForTab(tab);
    }
  } catch (e) {
    console.error('[il] action failed', e);
    activeTabId = null;
    await closeOffscreen();
    try {
      await chrome.action.setBadgeText({ tabId: tab.id, text: '!' });
    } catch (_) {}
  }
});

// offscreen -> 页面
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'il-caption' && msg.event) {
    const tabId = msg.tabId != null ? msg.tabId : activeTabId;
    if (tabId != null) {
      chrome.tabs.sendMessage(tabId, { type: 'il-caption', event: msg.event }).catch(() => {});
    }
    return;
  }
  if (msg && msg.type === 'il-status') {
    sendResponse({ activeTabId });
  }
  // 页面 -> 扩展：面板里的「停止」同时释放标签页采集
  if (msg && msg.type === 'il-page' && msg.payload && sender.tab) {
    const tabId = sender.tab.id;
    if (msg.payload.type === 'stop' && tabId === activeTabId) {
      stopForTab(tabId).catch(() => {});
    }
    return;
  }
});

chrome.runtime.onInstalled.addListener(() => {
  chrome.action.setBadgeText({ text: '' });
});
