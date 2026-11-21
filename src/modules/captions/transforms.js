/*!
 * inclusive-layer / captions/transforms
 * 字幕字形变换注册表。内置「原文」；简繁与拼音由中文增强包注册。
 * 变换函数返回 { text, ruby? }，ruby 为 [{ ch, py }]，用于逐字注音渲染。
 */
(function (IL) {
  'use strict';

  var registry = {
    none: function (text) { return { text: text }; }
  };

  function register(name, fn) {
    if (typeof fn === 'function') registry[name] = fn;
  }

  function get(name) {
    return registry[name] || registry.none;
    }

  function apply(name, text) {
    if (!text) return { text: '' };
    try {
      var out = get(name)(text);
      if (typeof out === 'string') return { text: out };
      return out || { text: text };
    } catch (e) {
      IL.logger.warn('transform failed', name, e);
      return { text: text };
    }
  }

  IL.captions = IL.captions || {};
  IL.captions.transforms = { register: register, get: get, apply: apply, has: function (n) { return !!registry[n] && n !== 'none'; } };
})(window.InclusiveLayer = window.InclusiveLayer || {});
