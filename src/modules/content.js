/*!
 * inclusive-layer / modules/content
 * 正文识别：为长文章、政务公开页挑出主内容，避免连读把导航、页脚、推荐位一起读完。
 * 只做保守的启发式判断：没有足够把握时返回 body，不牺牲“整页可读”。
 */
(function (IL) {
  'use strict';

  var CANDIDATES = [
    'main', '[role="main"]', 'article', '#content', '#main', '#article',
    '.content', '.main-content', '.article', '.post', '.entry-content',
    '.article-content', '.detail-content', '.news-content', '.text-content',
    // 政务网站常见的正文容器（中国政府网、地方政务公开、TRS/UCAP 建站）
    '#zoom', '.TRS_Editor', '#UCAP-CONTENT', '.pages_content',
    '.article_content', '.news_content', '.detail_content', '.wzcon',
    '.zwcontent', '.content_main'
  ].join(',');

  var CHROME = 'nav,header,footer,aside,[role="navigation"],[role="banner"],[role="contentinfo"],[role="complementary"]';
  // 政务建站系统的专用正文容器，比通用的 .content 包裹层更可信
  var GOV_TOKENS = /(^|\s)(zoom|ucap-content|pages_content|trs_editor|trs_editor_view|trs_ueditor|article_content|news_content|detail_content|wzcon|zwcontent|content_main)(\s|$)/i;
  var cache = null;

  function textOf(el) {
    if (!el) return '';
    var raw = typeof el.innerText === 'string' ? el.innerText : '';
    if (!raw && document.createTreeWalker) {
      // jsdom / 老浏览器没有 innerText 时，用文本节点遍历并排除 script/style，
      // 否则政务页 TRS_Editor 内嵌的排版 CSS 会被当成正文长度。
      var walker = document.createTreeWalker(el, 4, null);
      var parts = [];
      var node;
      while ((node = walker.nextNode())) {
        var parent = node.parentNode;
        var tag = parent && parent.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEMPLATE') continue;
        parts.push(node.nodeValue || '');
      }
      raw = parts.join(' ');
    }
    if (!raw) raw = el.textContent || '';
    return raw.replace(/\s+/g, ' ').trim();
  }

  function isChrome(el) {
    return !!(el && el.closest && el.closest(CHROME));
  }

  function linkTextLength(el) {
    var total = 0;
    Array.prototype.forEach.call(el.querySelectorAll('a'), function (a) {
      total += textOf(a).length;
    });
    return total;
  }

  function visible(el) {
    if (!el || !IL.dom.isVisible(el)) return false;
    if (isChrome(el)) return false;
    return true;
  }

  function score(el) {
    var text = textOf(el);
    if (!text) return null;
    var linkLen = linkTextLength(el);
    var linkRatio = text.length ? linkLen / text.length : 1;
    // 链接密度高的多半是导航/聚合页，不当作正文
    if (linkRatio > 0.42) return null;
    var paras = el.querySelectorAll('p,li,dd,blockquote').length;
    var heads = el.querySelectorAll('h1,h2,h3,h4,h5,h6').length;
    var base = text.length * (1 - linkRatio * 0.8) + paras * 70 + heads * 15;
    var tokens = (el.id || '') + ' ' + (el.className || '');
    if (el.tagName === 'MAIN' || el.getAttribute('role') === 'main') base += 900;
    else if (el.tagName === 'ARTICLE') base += 700;
    else if (GOV_TOKENS.test(tokens)) base += 600;
    else if (/content|article|post|detail|news|zoom|gov|ucap|trs|pages|zw/i.test(tokens)) base += 300;
    return { el: el, text: text, score: base, linkRatio: linkRatio, paras: paras };
  }

  /**
   * 返回 { el, detected, length, reason }。
   * detected=false 时 el=document.body，调用方可继续整页朗读。
   */
  function findMain(force) {
    var body = document.body;
    var url = typeof location !== 'undefined' ? location.href : '';
    if (!force && cache && cache.url === url && cache.body === body &&
      (cache.result.el === body || document.contains(cache.result.el))) {
      return cache.result;
    }

    var best = null;
    var nodes = document.querySelectorAll(CANDIDATES);
    Array.prototype.forEach.call(nodes, function (el) {
      if (!el || !visible(el)) return;
      var s = score(el);
      if (!s) return;
      if (s.text.length < 500) return;
      if (!best || s.score > best.score) best = s;
    });

    var result;
    if (!best || best.score < 1000) {
      result = { el: body, detected: false, length: textOf(body).length, reason: 'fallback' };
    } else {
      result = {
        el: best.el,
        detected: true,
        length: best.text.length,
        reason: best.el.tagName.toLowerCase() + (best.el.id ? '#' + best.el.id : '')
      };
    }
    cache = { url: url, body: body, result: result };
    return result;
  }

  function invalidate() { cache = null; }

  function describe() {
    var main = findMain(true);
    return {
      detected: main.detected,
      length: main.length,
      tag: main.el && main.el.tagName ? main.el.tagName.toLowerCase() : 'body',
      reason: main.reason
    };
  }

  /** 连读时是否应跳过站点框架（导航/页头/页脚/侧栏） */
  function isSiteChrome(el) {
    return isChrome(el);
  }

  IL.content = { findMain: findMain, describe: describe, isSiteChrome: isSiteChrome, CHROME: CHROME, CANDIDATES: CANDIDATES, invalidate: invalidate };
})(window.InclusiveLayer = window.InclusiveLayer || {});
