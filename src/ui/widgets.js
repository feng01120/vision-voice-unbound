/*!
 * inclusive-layer / ui/widgets
 * 通用控件：按钮、开关、滑块、下拉、分段选择、输入框、折叠分组。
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
    opts = opts || {};
    var btn = h('button', 'il-btn' + (opts.variant ? ' il-btn-' + opts.variant : ''), label);
    btn.type = 'button';
    if (opts.title) btn.title = opts.title;
    if (opts.ariaLabel) btn.setAttribute('aria-label', opts.ariaLabel);
    btn.addEventListener('click', function (e) { e.stopPropagation(); if (onClick) onClick(e); });
    return btn;
  }

  function chip(label, active, onClick) {
    var btn = h('button', 'il-chip' + (active ? ' is-active' : ''), label);
    btn.type = 'button';
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.addEventListener('click', function () { if (onClick) onClick(); });
    return btn;
  }

  function toggle(label, checked, onChange) {
    var wrap = h('label', 'il-toggle');
    var btn = h('button', 'il-switch');
    btn.type = 'button';
    btn.setAttribute('role', 'switch');
    btn.setAttribute('aria-checked', checked ? 'true' : 'false');
    btn.setAttribute('aria-label', label);
    btn.appendChild(h('span', 'il-switch-dot'));
    btn.addEventListener('click', function () {
      var next = btn.getAttribute('aria-checked') !== 'true';
      btn.setAttribute('aria-checked', next ? 'true' : 'false');
      if (onChange) onChange(next);
    });
    wrap.appendChild(btn);
    wrap.appendChild(h('span', 'il-toggle-label', label));
    return wrap;
  }

  function range(label, min, max, step, value, onChange, opts) {
    opts = opts || {};
    var wrap = h('label', 'il-range');
    var head = h('span', 'il-range-head');
    head.appendChild(h('span', 'il-range-label', label));
    var val = h('span', 'il-range-value', format(value, opts));
    head.appendChild(val);
    var input = document.createElement('input');
    input.type = 'range';
    input.min = min; input.max = max; input.step = step;
    input.value = value;
    input.setAttribute('aria-label', label);
    input.addEventListener('input', function () {
      val.textContent = format(input.value, opts);
      if (onChange) onChange(Number(input.value));
    });
    wrap.appendChild(head);
    wrap.appendChild(input);
    return wrap;
  }

  function format(v, opts) {
    var n = Number(v);
    var text = opts && opts.integer ? String(Math.round(n)) : (Math.round(n * 100) / 100).toFixed(opts && opts.digits != null ? opts.digits : 2);
    return text + (opts && opts.unit ? opts.unit : '');
  }

  function select(label, options, value, onChange, opts) {
    opts = opts || {};
    var wrap = h('label', 'il-select');
    if (label) wrap.appendChild(h('span', 'il-select-label', label));
    var sel = document.createElement('select');
    sel.setAttribute('aria-label', label || '');
    options.forEach(function (opt) {
      var o = document.createElement('option');
      o.value = opt.value;
      o.textContent = opt.label;
      if (opt.disabled) { o.disabled = true; o.textContent = opt.label + (opts.unavailable || ''); }
      if (String(opt.value) === String(value)) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () { if (onChange) onChange(sel.value); });
    wrap.appendChild(sel);
    return wrap;
  }

  function input(label, value, placeholder, onChange) {
    var wrap = h('label', 'il-field');
    if (label) wrap.appendChild(h('span', 'il-field-label', label));
    var el = document.createElement('input');
    el.type = 'text';
    el.className = 'il-input';
    el.value = value || '';
    if (placeholder) el.placeholder = placeholder;
    el.setAttribute('aria-label', label || '');
    el.addEventListener('change', function () { if (onChange) onChange(el.value.trim()); });
    wrap.appendChild(el);
    return wrap;
  }

  /** 折叠分组；open 控制初始展开 */
  function section(title, open) {
    var wrap = document.createElement('details');
    wrap.className = 'il-section';
    if (open) wrap.open = true;
    var summary = h('summary', 'il-section-title', title);
    wrap.appendChild(summary);
    var body = h('div', 'il-section-body');
    wrap.appendChild(body);
    return { el: wrap, body: body };
  }

  function row(children) {
    var r = h('div', 'il-row');
    children.forEach(function (c) { if (c) r.appendChild(c); });
    return r;
  }

  IL.ui = IL.ui || {};
  IL.ui.widgets = {
    h: h, button: button, chip: chip, toggle: toggle, range: range,
    select: select, input: input, section: section, row: row, format: format
  };
})(window.InclusiveLayer = window.InclusiveLayer || {});
