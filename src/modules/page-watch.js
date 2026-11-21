/*!
 * inclusive-layer / modules/page-watch
 * SPA 页面跟随：pushState/popstate/hashchange + 正文候选的 DOM 变化与主容器显隐。
 * 只关心“可能换页/换正文”的变动，轮播、广告、字幕自身 UI 不触发刷新。
 */
(function (IL) {
  'use strict';

  var HOST_SELECTOR = '#' + IL.dom.HOST_ID;
  var IGNORE_SELECTOR = '[data-a11y-ignore], .a11y-hide, .a11y-decor, [aria-hidden="true"]';
  var HEADING_SELECTOR = 'h1,h2,h3,h4,h5,h6';
  // 只对“正文主容器”的显隐/类名变化做跟随；通用 article 卡片、.content 的动画类名不触发
  var PRIMARY_SELECTOR = 'main,[role="main"],#UCAP-CONTENT,#zoom,.pages_content,.TRS_Editor,.article_content,.news_content,.detail_content,.wzcon,.zwcontent,.content_main';

  function contentSelector() {
    return (IL.content && IL.content.CANDIDATES) || 'main,article,[role="main"]';
  }

  function inHost(el) {
    return !!(el && el.closest && el.closest(HOST_SELECTOR));
  }

  function contentNode(node) {
    if (!node) return false;
    if (node.nodeType !== 1) return false;
    if (inHost(node) || (node.closest && node.closest(IGNORE_SELECTOR))) return false;
    var selector = contentSelector();
    var hint = selector + ',' + HEADING_SELECTOR;
    try {
      if (node.matches(hint) || node.querySelector(hint)) return true;
    } catch (e) { /* 选择器异常时按普通元素处理 */ }
    return false;
  }

  function mutationRelevant(records) {
    for (var i = 0; i < records.length; i++) {
      var rec = records[i];
      var target = rec.target;
      if (inHost(target)) continue;
      if (target && target.closest) {
        if (target.closest(IGNORE_SELECTOR)) continue;
        if (rec.type === 'attributes') {
          try {
            if (target.matches(PRIMARY_SELECTOR) &&
                /^(hidden|aria-hidden|class|style)$/.test(rec.attributeName || '')) return true;
          } catch (e) { /* ignore */ }
          continue;
        }
        try {
          if (target.closest(contentSelector())) return true;
        } catch (e) { /* ignore */ }
      }
      var nodes = rec.addedNodes || [];
      for (var j = 0; j < nodes.length; j++) {
        if (contentNode(nodes[j])) return true;
      }
      var removed = rec.removedNodes || [];
      for (var k = 0; k < removed.length; k++) {
        if (contentNode(removed[k])) return true;
      }
    }
    return false;
  }

  function PageWatch(ctx, controllers, toolbar) {
    this.ctx = ctx;
    this.controllers = controllers;
    this.toolbar = toolbar;
    this.observer = null;
    this._timer = null;
    this._dirty = false;
    this._source = 'mutation';
    this._lastUrl = '';
    this._lastCheck = 0;
    this._started = false;
    this._onNav = this._schedule.bind(this, 'navigation');
  }

  PageWatch.prototype.start = function () {
    if (this._started) return;
    this._started = true;
    var self = this;
    this._lastUrl = location.href;
    window.addEventListener('popstate', this._onNav);
    window.addEventListener('hashchange', this._onNav);
    // 很多 SPA 只调用 pushState/replaceState 而不触发 popstate，需要包一层通知
    if (window.history && window.history.pushState) {
      this._origPush = window.history.pushState;
      this._origReplace = window.history.replaceState;
      var notify = function () {
        if (!self._started) return; // 宿主页面可能保留了旧包装引用，销毁后不再触发
        self._schedule('history');
      };
      this._wrappedPush = function () {
        var ret = self._origPush.apply(this, arguments);
        notify();
        return ret;
      };
      this._wrappedReplace = function () {
        var ret = self._origReplace.apply(this, arguments);
        notify();
        return ret;
      };
      window.history.pushState = this._wrappedPush;
      window.history.replaceState = this._wrappedReplace;
    }
    if (typeof window.MutationObserver !== 'undefined') {
      this.observer = new window.MutationObserver(function (records) {
        if (!mutationRelevant(records)) return;
        self._dirty = true;
        self._schedule('mutation');
      });
      var target = document.body || document.documentElement;
      if (target) this.observer.observe(target, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['hidden', 'aria-hidden', 'class', 'style']
      });
    }
  };

  PageWatch.prototype.stop = function () {
    this._started = false;
    if (this._timer) { clearTimeout(this._timer); this._timer = null; }
    window.removeEventListener('popstate', this._onNav);
    window.removeEventListener('hashchange', this._onNav);
    if (window.history) {
      if (this._wrappedPush && window.history.pushState === this._wrappedPush) {
        window.history.pushState = this._origPush;
      }
      if (this._wrappedReplace && window.history.replaceState === this._wrappedReplace) {
        window.history.replaceState = this._origReplace;
      }
    }
    this._wrappedPush = null;
    this._wrappedReplace = null;
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    this._dirty = false;
  };

  PageWatch.prototype._schedule = function (source) {
    var self = this;
    this._source = source || 'mutation';
    if (this._timer) clearTimeout(this._timer);
    // 合并抖动的 DOM 变动；1.5 秒内最多刷新一次，避免长页轮播把面板刷花
    var since = Date.now() - this._lastCheck;
    var delay = 450;
    if (since < 1500) delay = 1500 - since + 50;
    this._timer = setTimeout(function () {
      self._timer = null;
      self.check(false);
    }, delay);
  };

  /**
   * 立即检查并刷新。返回是否执行了刷新。
   * manual=true 时不看 dirty 标记，强制重扫。
   */
  PageWatch.prototype.check = function (manual, source) {
    var url = location.href;
    var changedUrl = url !== this._lastUrl;
    if (!manual && !changedUrl && !this._dirty) return false;

    this._dirty = false;
    this._lastUrl = url;
    this._lastCheck = Date.now();
    if (IL.content && IL.content.invalidate) IL.content.invalidate();

    this.ctx.bus.emit('page:change', {
      url: url,
      source: source || this._source || 'mutation'
    });
    if (this.toolbar && this.toolbar.refreshPageViews) this.toolbar.refreshPageViews();
    return true;
  };

  PageWatch.prototype.now = function (source) {
    if (this._timer) { clearTimeout(this._timer); this._timer = null; }
    return this.check(true, source || 'manual');
  };

  IL.modules = IL.modules || {};
  IL.modules.PageWatch = PageWatch;
})(window.InclusiveLayer = window.InclusiveLayer || {});
