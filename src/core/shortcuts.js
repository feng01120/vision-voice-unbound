/*!
 * inclusive-layer / core/shortcuts
 * 键盘快捷键：Alt+A 开合面板、Alt+R 朗读/停止、Alt+C 字幕。
 * 在输入框、可编辑区域与宿主自定义输入中不触发，避免干扰打字。
 */
(function (IL) {
  'use strict';

  var ALIASES = { esc: 'escape', space: ' ', del: 'delete', left: 'arrowleft', right: 'arrowright' };

  function parseCombo(combo) {
    if (!combo) return null;
    var parts = String(combo).toLowerCase().split('+');
    var out = { alt: false, ctrl: false, shift: false, meta: false, key: '' };
    parts.forEach(function (p) {
      p = p.trim();
      if (p === 'alt') out.alt = true;
      else if (p === 'ctrl' || p === 'control') out.ctrl = true;
      else if (p === 'shift') out.shift = true;
      else if (p === 'meta' || p === 'cmd') out.meta = true;
      else out.key = ALIASES[p] || p;
    });
    return out.key ? out : null;
  }

  function isTyping(target) {
    if (!target || target.nodeType !== 1) return false;
    var tag = target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (target.isContentEditable) return true;
    var role = target.getAttribute && target.getAttribute('role');
    return role === 'textbox' || role === 'searchbox' || role === 'combobox';
  }

  function matches(e, combo) {
    if (!combo) return false;
    var key = (e.key || '').toLowerCase();
    if (ALIASES[key]) key = ALIASES[key];
    if (key !== combo.key) return false;
    return !!e.altKey === combo.alt && !!e.ctrlKey === combo.ctrl &&
      !!e.shiftKey === combo.shift && !!e.metaKey === combo.meta;
  }

  function Shortcuts(cfg, handlers) {
    this.cfg = cfg || {};
    this.handlers = handlers || {};
    this.combos = {
      open: parseCombo(this.cfg.open),
      read: parseCombo(this.cfg.read),
      captions: parseCombo(this.cfg.captions)
    };
    this._onKey = this._onKey.bind(this);
  }

  Shortcuts.prototype.bind = function () {
    document.addEventListener('keydown', this._onKey);
    return this;
  };

  Shortcuts.prototype._onKey = function (e) {
    if (this.cfg.enabled === false) return;
    if (e.defaultPrevented) return;
    if (isTyping(e.target)) return;

    var combo = null;
    var action = null;
    if (matches(e, this.combos.open)) { action = 'open'; combo = this.combos.open; }
    else if (matches(e, this.combos.read)) { action = 'read'; combo = this.combos.read; }
    else if (matches(e, this.combos.captions)) { action = 'captions'; combo = this.combos.captions; }
    if (!action) return;

    e.preventDefault();
    if (typeof this.handlers[action] === 'function') this.handlers[action]();
  };

  Shortcuts.prototype.unbind = function () {
    document.removeEventListener('keydown', this._onKey);
  };

  Shortcuts.prototype.list = function () {
    return [
      { action: 'open', combo: this.cfg.open },
      { action: 'read', combo: this.cfg.read },
      { action: 'captions', combo: this.cfg.captions }
    ];
  };

  IL.shortcuts = { create: function (cfg, handlers) { return new Shortcuts(cfg, handlers); }, parseCombo: parseCombo };
})(window.InclusiveLayer = window.InclusiveLayer || {});
