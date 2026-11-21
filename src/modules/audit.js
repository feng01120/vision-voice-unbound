/*!
 * inclusive-layer / modules/audit
 * 页面无障碍自检：只做静态、可解释的常见问题检查，不替代专业审计工具。
 */
(function (IL) {
  'use strict';

  var VAGUE = {
    '点击这里': 1, '点击此处': 1, '这里': 1, '更多': 1, '详情': 1, '查看': 1, '了解更多': 1,
    'click here': 1, 'here': 1, 'more': 1, 'read more': 1, 'learn more': 1, 'details': 1
  };

  var RULES = {
    imgAlt: 'audit.rule.imgAlt',
    controlName: 'audit.rule.controlName',
    formLabel: 'audit.rule.formLabel',
    headingOrder: 'audit.rule.headingOrder',
    lang: 'audit.rule.lang',
    duplicateId: 'audit.rule.duplicateId',
    vagueLink: 'audit.rule.vagueLink',
    iframeTitle: 'audit.rule.iframeTitle',
    tableHeader: 'audit.rule.tableHeader',
    positiveTabindex: 'audit.rule.positiveTabindex',
    autoplay: 'audit.rule.autoplay'
  };

  function pathOf(el) {
    if (!el || el.nodeType !== 1) return '';
    var parts = [];
    var node = el;
    var depth = 0;
    while (node && node.nodeType === 1 && depth < 4) {
      var tag = node.tagName.toLowerCase();
      var idx = 1;
      var sib = node.previousElementSibling;
      while (sib) { if (sib.tagName === node.tagName) idx++; sib = sib.previousElementSibling; }
      parts.unshift(tag + ':nth-of-type(' + idx + ')');
      node = node.parentElement;
      depth++;
    }
    return parts.join(' > ');
  }

  function textWithoutHidden(el) {
    var out = [];
    var skip = function (node) {
      if (!node || node.nodeType !== 1) return false;
      if (node.getAttribute('aria-hidden') === 'true') return true;
      if (node.getAttribute('data-a11y-ignore') !== null) return true;
      var cls = ' ' + (node.className || '') + ' ';
      return cls.indexOf(' a11y-hide ') !== -1 || cls.indexOf(' a11y-decor ') !== -1;
    };
    var walk = function (node) {
      for (var child = node.firstChild; child; child = child.nextSibling) {
        if (child.nodeType === 3) { out.push(child.nodeValue); continue; }
        if (child.nodeType !== 1) continue;
        if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(child.tagName)) continue;
        if (skip(child)) continue;
        walk(child);
      }
    };
    walk(el);
    return out.join('');
  }

  function sample(el) {
    var text = (el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('alt'))) || '';
    if (!text) text = textWithoutHidden(el);
    text = text.replace(/\s+/g, ' ').trim().slice(0, 60);
    return { tag: el.tagName.toLowerCase(), path: pathOf(el), text: text };
  }

  function accessibleName(el) {
    if (el.getAttribute('aria-label')) return el.getAttribute('aria-label').trim();
    var labelledby = el.getAttribute('aria-labelledby');
    if (labelledby) {
      var ref = document.getElementById(labelledby.split(/\s+/)[0]);
      if (ref) return (ref.textContent || '').trim();
    }
    if (el.getAttribute('title')) return el.getAttribute('title').trim();
    var text = textWithoutHidden(el).replace(/\s+/g, ' ').trim();
    if (text) return text;
    var img = el.querySelector && el.querySelector('img[alt]');
    if (img && !img.closest('[aria-hidden="true"]') && img.getAttribute('alt').trim()) return img.getAttribute('alt').trim();
    var svgTitle = el.querySelector && el.querySelector('svg title');
    if (svgTitle && !svgTitle.closest('[aria-hidden="true"]')) return (svgTitle.textContent || '').trim();
    return '';
  }

  function hasLabel(el) {
    var id = el.getAttribute('id');
    if (id) {
      var labels = document.querySelectorAll('label[for="' + cssEscape(id) + '"]');
      if (labels.length && (labels[0].textContent || '').trim()) return true;
    }
    if (el.closest && el.closest('label')) return true;
    if (el.getAttribute('aria-label') && el.getAttribute('aria-label').trim()) return true;
    if (el.getAttribute('aria-labelledby')) return true;
    if (el.getAttribute('title') && el.getAttribute('title').trim()) return true;
    return false;
  }

  function cssEscape(str) {
    return String(str).replace(/["\\]/g, '\\$&');
  }

  function run() {
    var issues = [];
    var push = function (rule, nodes, extra) {
      if (!nodes || !nodes.length) return;
      // 跳过 data-a11y-ignore / aria-hidden / 装饰类，避免把“故意隐藏”的内容报成问题
      nodes = Array.prototype.filter.call(nodes, function (n) {
        return !IL.dom.isIgnored(n) && !(n.closest && n.closest('[aria-hidden="true"]'));
      });
      if (!nodes.length) return;
      issues.push({
        rule: rule,
        label: RULES[rule],
        count: nodes.length,
        samples: Array.prototype.slice.call(nodes, 0, 3).map(sample),
        extra: extra || ''
      });
    };

    // 1. 图片替代文本
    push('imgAlt', document.querySelectorAll('img:not([alt])'));

    // 2. 控件可读名称
    var unnamed = [];
    Array.prototype.forEach.call(document.querySelectorAll('button, a, [role="button"], [role="link"]'), function (el) {
      if (IL.dom.isIgnored(el)) return;
      if (!accessibleName(el)) unnamed.push(el);
    });
    push('controlName', unnamed);

    // 3. 表单标签
    var unlabeled = [];
    Array.prototype.forEach.call(document.querySelectorAll('input, select, textarea'), function (el) {
      var type = (el.getAttribute('type') || '').toLowerCase();
      if (/^(hidden|submit|button|reset|image)$/.test(type)) return;
      if (!hasLabel(el)) unlabeled.push(el);
    });
    push('formLabel', unlabeled);

    // 4. 标题层级跳跃
    var headings = document.querySelectorAll('h1,h2,h3,h4,h5,h6');
    var jumps = [];
    var lastLevel = 0;
    Array.prototype.forEach.call(headings, function (h) {
      var level = Number(h.tagName.slice(1));
      if (lastLevel && level > lastLevel + 1) jumps.push(h);
      lastLevel = level;
    });
    push('headingOrder', jumps);

    // 5. 页面语言
    var lang = document.documentElement.getAttribute('lang');
    if (!lang || !lang.trim()) {
      issues.push({ rule: 'lang', label: RULES.lang, count: 1, samples: [{ tag: 'html', path: 'html', text: '' }] });
    }

    // 6. 重复 id
    var idMap = Object.create(null);
    Array.prototype.forEach.call(document.querySelectorAll('[id]'), function (el) {
      var id = el.id;
      if (!id) return;
      (idMap[id] = idMap[id] || []).push(el);
    });
    var dupes = [];
    Object.keys(idMap).forEach(function (id) {
      if (idMap[id].length > 1) dupes = dupes.concat(idMap[id].slice(1));
    });
    push('duplicateId', dupes);

    // 7. 模糊链接名
    var vague = [];
    Array.prototype.forEach.call(document.querySelectorAll('a'), function (a) {
      var name = accessibleName(a).toLowerCase().replace(/[：:，,。.\s]/g, '');
      if (VAGUE[name]) vague.push(a);
    });
    push('vagueLink', vague);

    // 8. iframe 标题
    push('iframeTitle', document.querySelectorAll('iframe:not([title])'));

    // 9. 表格表头
    var noHeader = [];
    Array.prototype.forEach.call(document.querySelectorAll('table'), function (t) {
      if (t.querySelectorAll('tr').length < 2) return;
      if (!t.querySelector('th')) noHeader.push(t);
    });
    push('tableHeader', noHeader);

    // 10. 正数 tabindex
    var positive = [];
    Array.prototype.forEach.call(document.querySelectorAll('[tabindex]'), function (el) {
      var v = Number(el.getAttribute('tabindex'));
      if (v > 0) positive.push(el);
    });
    push('positiveTabindex', positive);

    // 11. 自动播放媒体
    var autoplay = [];
    Array.prototype.forEach.call(document.querySelectorAll('video[autoplay], audio[autoplay]'), function (m) {
      if (!m.hasAttribute('muted')) autoplay.push(m);
    });
    push('autoplay', autoplay);

    return issues;
  }

  function toMarkdown(issues, i18n) {
    if (!issues.length) return i18n.t('audit.ok');
    var lines = ['# 页面无障碍自检报告', '', 'URL: ' + location.href, '时间: ' + new Date().toLocaleString(), ''];
    var total = 0;
    issues.forEach(function (item) {
      total += item.count;
      lines.push('## ' + i18n.t(item.label) + '（' + item.count + '）');
      item.samples.forEach(function (s) {
        lines.push('- `' + s.path + '`' + (s.text ? ' — ' + s.text : ''));
      });
      lines.push('');
    });
    lines.splice(4, 0, '合计：' + issues.length + ' 类 / ' + total + ' 处', '');
    return lines.join('\n');
  }

  IL.modules = IL.modules || {};
  IL.modules.audit = { run: run, toMarkdown: toMarkdown, RULES: RULES };
})(window.InclusiveLayer = window.InclusiveLayer || {});
