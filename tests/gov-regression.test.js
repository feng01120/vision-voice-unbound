/**
 * 真实政务页面回归：中国政府网 UCAP 模板 + 云南省生态环境厅 TRS 模板。
 * 运行：node --test tests/gov-regression.test.js
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { makeEnv } = require('./helpers');

const FIXTURES = path.join(__dirname, 'fixtures', 'gov');

function load(name) {
  return fs.readFileSync(path.join(FIXTURES, name), 'utf8');
}

test('中国政府网 UCAP 模板：优先内层正文，导航不进入连读', () => {
  const { w, d, IL } = makeEnv(load('govcn-article-ucap.html'));
  IL.init({});

  const main = IL.findMain();
  assert.strictEqual(main.detected, true, '应识别到正文');
  assert.strictEqual(main.el.id, 'UCAP-CONTENT', '应优先政务专用容器，而不是外层 .content');
  assert.ok(main.length > 2500, '正文长度应覆盖完整文章：' + main.length);
  assert.ok(d.querySelector('.content .BreadcrumbNav'), '快照应保留面包屑，验证它不进入正文');

  const structure = IL.scanStructure();
  assert.ok(structure.headings.length >= 1, '应有文章标题');
  assert.ok(structure.links.length >= 30, '应扫描到政策导航与正文链接');
  assert.ok(structure.quick.some((item) => item.text === '联系我们'),
    '应浮出「联系我们」便民入口：' + structure.quick.map((item) => item.text).join(' / '));

  const reader = w.InclusiveLayer._instance.controllers.reader;
  const list = reader._collect();
  assert.strictEqual(reader._scopeInfo.detected, true);
  assert.strictEqual(reader._scopeInfo.reason, 'div#UCAP-CONTENT');
  assert.ok(list.length >= 5, '应收集到多段正文：' + list.length);
  assert.ok(list.every((item) => !item.el.closest('header,nav,footer')),
    '页头、导航、页脚不得进入连读队列');
  assert.ok(list.every((item) => !/网站地图|京ICP备|政府网站找错/.test(item.text)),
    '站点框架文字不得进入连读队列');

  IL.destroy();
});

test('云南生态环境厅 TRS 模板：双层 TRS_Editor、内嵌 CSS 不计入正文', () => {
  const { w, d, IL } = makeEnv(load('sthjt-article-trs.html'));
  IL.init({});

  const main = IL.findMain();
  assert.strictEqual(main.detected, true, '应识别到正文');
  assert.ok(main.el.className.indexOf('TRS_Editor') !== -1, '应命中 TRS_Editor：' + main.reason);
  assert.ok(main.length > 400, '正文长度应排除样式表：' + main.length);
  assert.ok(main.length < 900, '内嵌 CSS 不应被计入正文：' + main.length);

  const raw = d.querySelector('.TRS_Editor');
  assert.ok(raw.querySelector('style'), '快照应保留内嵌样式，才能验证 CSS 排除');

  const structure = IL.scanStructure();
  assert.ok(structure.headings.length >= 1, '应有页面标题入口');
  assert.strictEqual(structure.headings[0].synthetic, true, '无 h1 的政务模板应回退到标题栏');
  assert.ok(/关于印发/.test(structure.headings[0].text), '页面标题应来自文章标题栏：' + structure.headings[0].text);
  assert.ok(structure.links.length >= 40, '应扫描到大量导航与附件链接：' + structure.links.length);
  assert.ok(structure.links.some((item) => /附件|时间进度安排表/.test(item.text)),
    '应保留附件下载入口');

  IL.open();
  IL.refreshPage();
  const root = d.getElementById('inclusive-layer-host').shadowRoot;
  assert.ok(Array.from(root.querySelectorAll('.il-nav-text')).some((el) => /关于印发/.test(el.textContent)),
    '工具栏应显示合成页面标题');
  assert.ok(Array.from(root.querySelectorAll('.il-nav-level')).some((el) => el.textContent === '页面'),
    '合成标题应标为“页面”，而不是伪造 H1');

  const reader = w.InclusiveLayer._instance.controllers.reader;
  const list = reader._collect();
  assert.ok(list.length >= 4, '应收集到多段正文：' + list.length);
  assert.ok(list.every((item) => main.el.contains(item.el)), '连读条目必须位于识别出的正文内');
  assert.ok(list.every((item) => !/TRS_Editor P\{|font-family|line-height/.test(item.text)),
    '内嵌 CSS 不得进入朗读文本');

  IL.destroy();
});

test('政务短页：正文不足 500 字时保守回退整页，不误选侧栏', () => {
  const html = [
    '<!doctype html><html lang="zh-CN"><head><title>办事指南</title></head><body>',
    '<header><nav><a href="/">首页</a><a href="/list">通知公告</a><a href="/contact">联系我们</a></nav></header>',
    '<div class="content"><div class="side"><a href="/a">在线办理</a><a href="/b">表格下载</a></div>',
    '<div id="zoom" class="TRS_Editor"><h1>临时通知</h1><p>本周六系统维护，暂停服务。</p></div></div>',
    '<footer>主办单位 · 服务热线 12345</footer>',
    '</body></html>'
  ].join('');
  const { w, IL } = makeEnv(html);
  IL.init({});
  const main = IL.findMain();
  assert.strictEqual(main.detected, false, '短正文不应被当成独立正文');
  assert.strictEqual(main.reason, 'fallback', '应保守回退整页');
  assert.strictEqual(IL.scanStructure().quick.length >= 2, true, '短页仍应提供便民入口');
  IL.destroy();
});
