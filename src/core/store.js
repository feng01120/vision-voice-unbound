/*!
 * inclusive-layer / core/store
 * localStorage 容错封装：隐私模式、存储被禁用时静默降级到内存。
 */
(function (IL) {
  'use strict';

  function MemoryStore() {
    this.map = {};
  }
  MemoryStore.prototype.get = function (k) { return this.map[k] != null ? this.map[k] : null; };
  MemoryStore.prototype.set = function (k, v) { this.map[k] = v; };
  MemoryStore.prototype.remove = function (k) { delete this.map[k]; };

  function detectLocalStorage() {
    try {
      var k = '__il_probe__';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return true;
    } catch (e) {
      return false;
    }
  }

  function Store(storageKey) {
    this.key = storageKey;
    this.memory = new MemoryStore();
    this.enabled = detectLocalStorage();
  }

  Store.prototype._read = function () {
    var raw = this.enabled ? window.localStorage.getItem(this.key) : this.memory.get(this.key);
    if (!raw) return {};
    try { return JSON.parse(raw) || {}; } catch (e) { return {}; }
  };

  Store.prototype._write = function (data) {
    var raw = JSON.stringify(data);
    if (this.enabled) {
      try { window.localStorage.setItem(this.key, raw); return; } catch (e) { /* fall through */ }
    }
    this.memory.set(this.key, raw);
  };

  Store.prototype.get = function (path) {
    var data = this._read();
    if (!path) return data;
    return path.split('.').reduce(function (acc, p) {
      return acc == null ? undefined : acc[p];
    }, data);
  };

  Store.prototype.set = function (path, value) {
    var data = this._read();
    var parts = path.split('.');
    var node = data;
    for (var i = 0; i < parts.length - 1; i++) {
      if (!isPlain(node[parts[i]])) node[parts[i]] = {};
      node = node[parts[i]];
    }
    node[parts[parts.length - 1]] = value;
    this._write(data);
  };

  Store.prototype.clear = function () {
    if (this.enabled) {
      try { window.localStorage.removeItem(this.key); } catch (e) { /* ignore */ }
    }
    this.memory.remove(this.key);
  };

  /** 整体替换存储内容（用于保存完整设置快照） */
  Store.prototype.replace = function (data) {
    this._write(data || {});
  };

  function isPlain(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  IL.store = { create: function (key) { return new Store(key); } };
})(window.InclusiveLayer = window.InclusiveLayer || {});
