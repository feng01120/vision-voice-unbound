/*!
 * inclusive-layer / modules/structure
 * 页面结构导航：标题、地标、链接。面向读屏用户与键盘用户，帮助快速跳到政务页面的
 * “办事指南 / 通知公告 / 正文 / 页脚联系方式”，而不是从头 Tab 到尾。
 */
(function (IL) {
  'use strict';

  var LANDMARK_SELECTOR = 'main,header,footer,nav,aside,[role="main"],[role="banner"],[role="contentinfo"],[role="navigation"],[role="complementary"],[role="search"]';
  // 政务模板常用 div 承载文章标题；只认这些明确类名，避免把通用 .title 当成文章标题
  var TITLE_SELECTOR = '.article-title, .article_title, .detail-title, .detail_title, .news-title, .news_title, .content-title, .content_title, .lzy-zn-tt, .wz-title, .wztitle, .zw-title, .zwtitle, [role="heading"]';
  // 政务页面最常见的“马上要办的事”，优先浮到导航区顶部
  var QUICK_RE = /(办事指南|办事流程|办理指南|申请材料|办理材料|受理条件|办理条件|在线办理|网上办理|咨询电话|联系电话|联系方式|联系我们|服务热线|表格下载|常见问题|政策解读|通知公告|预约|申报|缴费|查询|guide|apply|contact|download|notice|policy)/i;
  function textOf(el, max) {
    var t = (el && (el.innerText || el.textContent) || '').replace(/\s+/g, ' ').trim();
    return max && t.length > max ? t.slice(0, max) + '…' : t;
  }

  function labelOf(el) {
    var label = el.getAttribute('aria-label') || el.getAttribute('title') || '';
    if (!label) {
      var by = el.getAttribute('aria-labelledby');
      if (by) {
        var ref = document.getElementById(by.split(/\s+/)[0]);
        if (ref) label = textOf(ref, 40);
      }
    }
    if (!label) {
      var h = el.querySelector('h1,h2,h3,h4,h5,h6');
      if (h) label = textOf(h, 40);
    }
    return label;
  }

  function kindOf(el) {
    var role = el.getAttribute('role');
    if (role && /main|banner|contentinfo|navigation|complementary|search/.test(role)) return role;
    var tag = el.tagName.toLowerCase();
    if (tag === 'main') return 'main';
    if (tag === 'header') return 'banner';
    if (tag === 'footer') return 'contentinfo';
    if (tag === 'nav') return 'navigation';
    if (tag === 'aside') return 'complementary';
    return 'region';
  }

  function usable(el) {
    if (!el || !IL.dom.isVisible(el)) return false;
    if (el.closest && el.closest('#' + IL.dom.HOST_ID)) return false;
    // 页面导航需要包含 header/nav/footer 这些“站点框架”，
    // 因此不能直接复用朗读用的 isIgnored（它会把 NAV/HEADER/FOOTER 跳过）。
    if (el.closest && el.closest('[data-a11y-ignore], .a11y-hide, .a11y-decor, [aria-hidden="true"]')) return false;
    return true;
  }

  function scan() {
    var headings = [];
    Array.prototype.forEach.call(document.querySelectorAll('h1,h2,h3,h4,h5,h6'), function (el) {
      if (!usable(el)) return;
      var text = textOf(el, 80);
      if (!text) return;
      headings.push({ el: el, level: Number(el.tagName.slice(1)), text: text });
    });

    // 政务模板常用 div 承载标题、没有 h1；有正文时补一个页面标题入口
    var hasH1 = headings.some(function (h) { return h.level === 1; });
    if (!hasH1 && IL.content) {
      var main = IL.content.findMain();
      if (main && main.detected) {
        var pageTitle = '';
        Array.prototype.some.call(document.querySelectorAll(TITLE_SELECTOR), function (el) {
          if (!usable(el) || (el.closest && el.closest('nav,footer,#header,.site-header'))) return false;
          var t = textOf(el, 80);
          if (t.length >= 5 && t.length <= 80) { pageTitle = t; return true; }
          return false;
        });
        if (!pageTitle) {
          pageTitle = (document.title || '').replace(/\s+/g, ' ').trim();
          if (pageTitle.length > 80) pageTitle = pageTitle.slice(0, 80) + '…';
        }
        var duplicate = headings.some(function (h) { return h.text === pageTitle; });
        if (pageTitle && !duplicate) {
          headings.unshift({ el: main.el, level: 1, text: pageTitle, synthetic: true });
        }
      }
    }

    var landmarks = [];
    Array.prototype.forEach.call(document.querySelectorAll(LANDMARK_SELECTOR), function (el) {
      if (!usable(el)) return;
      landmarks.push({ el: el, kind: kindOf(el), label: labelOf(el) });
    });

    var links = [];
    var quick = [];
    var quickSeen = Object.create(null);
    Array.prototype.forEach.call(document.querySelectorAll('a[href]'), function (el) {
      if (!usable(el)) return;
      var href = el.getAttribute('href') || '';
      if (/^(javascript:|#$)/i.test(href)) return;
      var text = textOf(el, 60);
      if (!text) return;
      links.push({ el: el, text: text, href: href });
      if (quick.length < 8 && QUICK_RE.test(text) && !quickSeen[text]) {
        quickSeen[text] = true;
        quick.push({ el: el, text: text, href: href });
      }
    });

    return {
      headings: headings,
      landmarks: landmarks,
      links: links.slice(0, 120),
      quick: quick,
      counts: { headings: headings.length, landmarks: landmarks.length, links: links.length, quick: quick.length }
    };
  }

  function jump(el) {
    if (!el || !el.scrollIntoView) return false;
    var hadTabindex = el.hasAttribute('tabindex');
    var oldTabindex = el.getAttribute('tabindex');
    var oldOutline = el.style.outline;
    var oldOffset = el.style.outlineOffset;

    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* 旧浏览器 */ }
    if (!hadTabindex) el.setAttribute('tabindex', '-1');
    try { el.focus({ preventScroll: true }); } catch (e2) { try { el.focus(); } catch (e3) { /* ignore */ } }
    el.style.outline = '3px solid #ffbf00';
    el.style.outlineOffset = '3px';

    setTimeout(function () {
      el.style.outline = oldOutline;
      el.style.outlineOffset = oldOffset;
      if (!hadTabindex) el.removeAttribute('tabindex');
      else if (oldTabindex !== null) el.setAttribute('tabindex', oldTabindex);
    }, 2600);
    return true;
  }

  IL.structure = { scan: scan, jump: jump };

  function Structure(ctx) {
    this.ctx = ctx;
  }
  Structure.prototype.scan = function () { return scan(); };
  Structure.prototype.jump = function (el) { return jump(el); };

  IL.modules = IL.modules || {};
  IL.modules.Structure = Structure;
})(window.InclusiveLayer = window.InclusiveLayer || {});
