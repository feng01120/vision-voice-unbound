/*!
 * inclusive-layer / core/dom
 * DOM 工具：Shadow Host 挂载、宿主样式注入与清理、可见性判断、可读文本提取。
 */
(function (IL) {
  'use strict';

  var HOST_ID = 'inclusive-layer-host';
  var STYLE_ATTR = 'data-il-style';

  /**
   * 在 document.body 下创建（或复用）Shadow Host，返回 shadowRoot。
   * 工具条、面板、字幕浮层、十字线等隔离 UI 全部挂到 Shadow 内，避免被宿主 CSS 污染。
   */
  function ensureShadowHost() {
    var host = document.getElementById(HOST_ID);
    if (host && host.shadowRoot) return host.shadowRoot;
    if (host) host.remove();

    host = document.createElement('div');
    host.id = HOST_ID;
    host.setAttribute('aria-hidden', 'false');
    // 不参与宿主页面布局，不拦截宿主页面鼠标事件（除内部控件外）
    host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483000;';
    var root = host.attachShadow({ mode: 'open' });
    document.body.appendChild(host);
    return root;
  }

  /**
   * 向宿主文档注入一段样式（作用于宿主页面，如整页缩放、主题、行距）。
   * 返回移除函数；退出/重置时调用，保证不残留。
   */
  function injectHostStyle(id, cssText) {
    var style = document.createElement('style');
    style.setAttribute(STYLE_ATTR, id);
    style.textContent = cssText;
    document.head.appendChild(style);
    return function remove() {
      if (style.parentNode) style.parentNode.removeChild(style);
    };
  }

  function removeHostStyle(id) {
    var nodes = document.head.querySelectorAll('[' + STYLE_ATTR + '="' + id + '"]');
    Array.prototype.forEach.call(nodes, function (n) { n.parentNode && n.parentNode.removeChild(n); });
  }

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.hidden) return false;
    var rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return false;
    var cs = window.getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
  }

  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, NAV: 1, HEADER: 1, FOOTER: 1 };

  /** 节点是否应被朗读/字幕流程忽略 */
  function isIgnored(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.closest && el.closest('#' + HOST_ID)) return true;
    if (el.hasAttribute('data-a11y-ignore')) return true;
    if (el.classList && el.classList.contains('a11y-hide')) return true;
    return !!SKIP_TAGS[el.tagName];
  }

  /** 提取元素的可读文本：优先 aria-label / title / alt，其次 innerText / textContent。 */
  function readableText(el) {
    if (!el) return '';
    if (el.getAttribute && el.getAttribute('aria-label')) return el.getAttribute('aria-label');
    if (el.tagName === 'IMG') return el.getAttribute('alt') || '';
    if (el.getAttribute && el.getAttribute('title')) return el.getAttribute('title');
    var text = '';
    if (typeof el.innerText === 'string') text = el.innerText;
    if (!text) text = el.textContent || '';
    return text.replace(/\s+/g, ' ').trim();
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  IL.dom = {
    HOST_ID: HOST_ID,
    ensureShadowHost: ensureShadowHost,
    injectHostStyle: injectHostStyle,
    removeHostStyle: removeHostStyle,
    isVisible: isVisible,
    isIgnored: isIgnored,
    readableText: readableText,
    escapeHtml: escapeHtml
  };
})(window.InclusiveLayer = window.InclusiveLayer || {});
