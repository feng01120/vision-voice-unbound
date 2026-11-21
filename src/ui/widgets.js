/*!
 * inclusive-layer / ui/widgets
 * 通用控件工厂：按钮、开关、滑块、下拉选择。全部返回原生元素，由工具条挂载到 Shadow 内。
 */
(function (IL) {
  'use strict';

  function h(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function button(label, onClick, opts) {
    var btn = h('button', 'il-btn', label);
    btn.type = 'button';
    if (opts && opts.title) btn.title = opts.title;
    btn.addEventListener('click', function (e) { e.stopPropagation(); onClick && onClick(); });
    return btn;
  }

  function toggle(label, checked, onChange) {
    var wrap = h('label', 'il-toggle');
    var btn = h('button', 'il-toggle-btn', checked ? '●' : '○');
    btn.type = 'button';
    btn.setAttribute('role', 'switch');
    btn.setAttribute('aria-checked', checked ? 'true' : 'false');
    btn.addEventListener('click', function () {
      var next = !(btn.getAttribute('aria-checked') === 'true');
      btn.setAttribute('aria-checked', next ? 'true' : 'false');
      btn.textContent = next ? '●' : '○';
      onChange && onChange(next);
    });
    var span = h('span', 'il-toggle-label', label);
    wrap.appendChild(btn);
    wrap.appendChild(span);
    return wrap;
  }

  function range(label, min, max, step, value, onChange) {
    var wrap = h('label', 'il-range');
    var span = h('span', 'il-range-label', label);
    var input = document.createElement('input');
    input.type = 'range';
    input.min = min; input.max = max; input.step = step; input.value = value;
    var val = h('span', 'il-range-value', String(value));
    input.addEventListener('input', function () {
      val.textContent = input.value;
      onChange && onChange(Number(input.value));
    });
    wrap.appendChild(span);
    wrap.appendChild(input);
    wrap.appendChild(val);
    return wrap;
  }

  function select(label, options, value, onChange) {
    var wrap = h('label', 'il-select');
    var span = h('span', 'il-select-label', label);
    var sel = document.createElement('select');
    options.forEach(function (opt) {
      var o = document.createElement('option');
      o.value = opt.value;
      o.textContent = opt.label;
      if (opt.value === value) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () { onChange && onChange(sel.value); });
    wrap.appendChild(span);
    wrap.appendChild(sel);
    return wrap;
  }

  IL.ui = IL.ui || {};
  IL.ui.widgets = { button: button, toggle: toggle, range: range, select: select, h: h };
})(window.InclusiveLayer = window.InclusiveLayer || {});
