/*!
 * inclusive-layer / 中文增强包
 * 由 src/data/zh-data.js + 本文件打包为 dist/inclusive-layer-zh.js。
 * 提供：简→繁、繁→简、汉字加拼音（带声调，多音字按常用读音）。
 */
(function (IL) {
  'use strict';

  var data = IL.zhData || null;
  var pyMap = null;
  var s2tMap = null;
  var t2sMap = null;

  function buildPinyin() {
    pyMap = Object.create(null);
    (data.pinyinIndex || []).forEach(function (entry) {
      var idx = entry.indexOf(':');
      if (idx === -1) return;
      var py = entry.slice(0, idx);
      var chars = entry.slice(idx + 1);
      for (var i = 0; i < chars.length; i++) pyMap[chars[i]] = py;
    });
  }

  function buildPairs(str, target) {
    target = Object.create(null);
    for (var i = 0; i + 1 < str.length; i += 2) target[str[i]] = str[i + 1];
    return target;
  }

  function ensure() {
    if (!data) { data = IL.zhData || null; }
    if (!data) return false;
    if (!pyMap) buildPinyin();
    if (!s2tMap) s2tMap = buildPairs(data.s2t, s2tMap);
    if (!t2sMap) t2sMap = buildPairs(data.t2s, t2sMap);
    return true;
  }

  function mapText(text, map) {
    var out = '';
    for (var i = 0; i < text.length; i++) out += map[text[i]] || text[i];
    return out;
  }

  IL.zh = {
    ready: true,
    s2t: function (text) { return ensure() ? mapText(text, s2tMap) : text; },
    t2s: function (text) { return ensure() ? mapText(text, t2sMap) : text; },
    toPinyin: function (text) {
      if (!ensure()) return [];
      var out = [];
      for (var i = 0; i < text.length; i++) {
        var ch = text[i];
        var py = pyMap[ch];
        out.push({ ch: ch, py: py || '' });
      }
      return out;
    }
  };

  IL.captions = IL.captions || {};
  var t = IL.captions.transforms;
  if (t) {
    t.register('s2t', function (text) { return { text: IL.zh.s2t(text) }; });
    t.register('t2s', function (text) { return { text: IL.zh.t2s(text) }; });
    t.register('pinyin', function (text) {
      return { text: text, ruby: IL.zh.toPinyin(text) };
    });
  }

  // 通知宿主：增强包已就绪（实例总线 + window 事件，两种接入方式都能收到）
  if (IL._instance && IL._instance.ctx && IL._instance.ctx.bus) {
    IL._instance.ctx.bus.emit('zh:ready', {});
  }
  try {
    window.dispatchEvent(new CustomEvent('inclusive-layer:zh-ready'));
  } catch (e) { /* ignore */ }
})(window.InclusiveLayer = window.InclusiveLayer || {});
