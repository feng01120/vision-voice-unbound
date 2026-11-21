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

  function textOf(el) {
    if (!el) return '';
    var raw = typeof el.innerText === 'string' ? el.innerText : (el.textContent || '');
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
    if (el.tagName === 'MAIN' || el.getAttribute('role') === 'main') base += 900;
    else if (el.tagName === 'ARTICLE') base += 700;
    else if (/content|article|post|detail|news|zoom|gov|ucap|trs|pages|zw/i.test(el.id + ' ' + (el.className || ''))) base += 300;
    return { el: el, text: text, score: base, linkRatio: linkRatio, paras: paras };
  }

  /**
   * 返回 { el, detected, length, reason }。
   * detected=false 时 el=document.body，调用方可继续整页朗读。
   */
  function findMain() {
    var body = document.body;
    var best = null;
    var nodes = document.querySelectorAll(CANDIDATES);
    Array.prototype.forEach.call(nodes, function (el) {
      if (!el || !visible(el)) return;
      var s = score(el);
      if (!s) return;
      if (s.text.length < 500) return;
      if (!best || s.score > best.score) best = s;
    });

    if (!best || best.score < 1000) {
      return { el: body, detected: false, length: textOf(body).length, reason: 'fallback' };
    }
    return {
      el: best.el,
      detected: true,
      length: best.text.length,
      reason: best.el.tagName.toLowerCase() + (best.el.id ? '#' + best.el.id : '')
    };
  }

  function describe() {
    var main = findMain();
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

  IL.content = { findMain: findMain, describe: describe, isSiteChrome: isSiteChrome, CHROME: CHROME };
})(window.InclusiveLayer = window.InclusiveLayer || {});
