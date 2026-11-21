/*!
 * inclusive-layer / core/dom
 * DOM 工具：Shadow Host、样式注入（CSP 友好）、可见性判断、可读文本提取。
 */
(function (IL) {
  'use strict';

  var HOST_ID = 'inclusive-layer-host';
  var STYLE_ATTR = 'data-il-style';
  var shadowSheet = null;

  /**
   * 创建（或复用）Shadow Host。UI 样式在 Shadow 内注入，避免被宿主 CSS 污染。
   */
  function ensureShadowHost() {
    var host = document.getElementById(HOST_ID);
    if (host && host.shadowRoot) return host.shadowRoot;
    if (host) host.remove();

    host = document.createElement('div');
    host.id = HOST_ID;
    host.setAttribute('aria-hidden', 'false');
    host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483000;';
    var root = host.attachShadow({ mode: 'open' });
    document.body.appendChild(host);
    applyShadowStyles(root);
    return root;
  }

  /**
   * 把构建时内联的 CSS 应用到 shadowRoot。
   * 优先构造样式表（不受 style-src 'unsafe-inline' 限制），失败回退 <style>。
   */
  function applyShadowStyles(root) {
    var css = IL.css || '';
    if (!css) return;
    try {
      if (typeof CSSStyleSheet !== 'undefined' && 'adoptedStyleSheets' in root) {
        if (!shadowSheet) {
          shadowSheet = new CSSStyleSheet();
          shadowSheet.replaceSync(css);
        }
        root.adoptedStyleSheets = [shadowSheet];
        return;
      }
    } catch (e) { /* 回退 */ }
    var style = document.createElement('style');
    if (IL.configNow && IL.configNow.styleNonce) style.setAttribute('nonce', IL.configNow.styleNonce);
    style.textContent = css;
    root.appendChild(style);
  }

  /**
   * 向宿主文档注入样式；返回移除函数。退出/重置时调用，保证不残留。
   */
  function injectHostStyle(id, cssText) {
    var cfg = IL.configNow || {};
    var style = document.createElement('style');
    style.setAttribute(STYLE_ATTR, id);
    if (cfg.styleNonce) style.setAttribute('nonce', cfg.styleNonce);
    style.textContent = cssText;
    document.head.appendChild(style);
    return function remove() {
      if (style.parentNode) style.parentNode.removeChild(style);
    };
  }

  function removeHostStyle(id) {
    var nodes = (document.head || document.documentElement).querySelectorAll('[' + STYLE_ATTR + '="' + id + '"]');
    Array.prototype.forEach.call(nodes, function (n) { n.parentNode && n.parentNode.removeChild(n); });
  }

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.hidden) return false;
    if (el.closest && el.closest('#' + HOST_ID)) return false;
    var rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return false;
    var cs = window.getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
  }

  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, NAV: 1, HEADER: 1, FOOTER: 1, SVG: 1 };

  function isIgnored(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.closest && el.closest('#' + HOST_ID)) return true;
    // 忽略标记要覆盖整棵子树，而不是只看元素自身
    if (el.closest && el.closest('[data-a11y-ignore], .a11y-hide, .a11y-decor')) return true;
    if (el.closest && el.closest('[aria-hidden="true"]')) return true;
    return !!SKIP_TAGS[el.tagName];
  }

  /** 提取可读文本：aria-label / alt / title 优先，其次 innerText。 */
  function readableText(el) {
    if (!el) return '';
    if (el.getAttribute && el.getAttribute('aria-label')) return el.getAttribute('aria-label').trim();
    if (el.tagName === 'IMG') return (el.getAttribute('alt') || '').trim();
    if (el.getAttribute && el.getAttribute('title')) return el.getAttribute('title').trim();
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

  /** 判断节点是否为可聚焦的交互元素（用于审计） */
  function isInteractive(el) {
    if (!el || el.nodeType !== 1) return false;
    var tag = el.tagName;
    if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return true;
    var role = el.getAttribute && el.getAttribute('role');
    return !!role && /^(button|link|checkbox|radio|switch|tab|menuitem)$/.test(role);
  }

  IL.dom = {
    HOST_ID: HOST_ID,
    ensureShadowHost: ensureShadowHost,
    applyShadowStyles: applyShadowStyles,
    injectHostStyle: injectHostStyle,
    removeHostStyle: removeHostStyle,
    isVisible: isVisible,
    isIgnored: isIgnored,
    readableText: readableText,
    escapeHtml: escapeHtml,
    isInteractive: isInteractive
  };
})(window.InclusiveLayer = window.InclusiveLayer || {});
