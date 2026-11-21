/**
 * 页面桥：只做 postMessage <-> chrome.runtime 的转发，不碰页面 DOM。
 * 页面侧由 src/modules/captions/external.js 监听。
 *
 * 注意：扩展可能在已打开的标签页里被再次注入（保证安装后无需刷新），
 * 因此用全局标记避免重复注册监听器导致字幕重复显示。
 */
(function () {
  if (window.__IL_CONTENT_READY__) return;
  window.__IL_CONTENT_READY__ = true;

  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data) return;
    const d = e.data;
    if (d.channel !== 'inclusive-layer' || d.from !== 'page') return;
    // 页面 -> 扩展（例如用户点击“停止”）
    try {
      chrome.runtime.sendMessage({ type: 'il-page', payload: d, href: location.href });
    } catch (_) {}
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (!msg || msg.type !== 'il-caption' || !msg.event) return;
    window.postMessage(
      Object.assign({ channel: 'inclusive-layer', from: 'extension' }, msg.event),
      '*'
    );
  });
})();
