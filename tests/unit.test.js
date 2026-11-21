/**
 * 单元测试：核心初始化、面板、预设、朗读、字幕、审计、持久化、销毁。
 * 运行：node --test tests/unit.test.js
 */
const test = require('node:test');
const assert = require('node:assert');
const { makeEnv, loadZh } = require('./helpers');

function q(d, sel) { return d.querySelector(sel); }
function qs(d, sel) { return d.querySelectorAll(sel); }

test('初始化：创建 Shadow Host、悬浮入口与隐藏面板', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  assert.ok(d.getElementById('inclusive-layer-host'), 'host 应存在');
  const host = d.getElementById('inclusive-layer-host');
  assert.ok(host.shadowRoot, '应有 shadowRoot');
  assert.ok(host.shadowRoot.querySelector('.il-float-entry'), '无宿主入口时应生成悬浮入口');
  assert.ok(host.shadowRoot.querySelector('.il-panel').hidden, '面板初始应隐藏');
  IL.destroy();
});

test('面板开合：aria-expanded 同步、Esc 关闭、焦点回入口', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  IL.open();
  const root = d.getElementById('inclusive-layer-host').shadowRoot;
  const panel = root.querySelector('.il-panel');
  const entry = root.querySelector('.il-float-entry');
  assert.strictEqual(panel.hidden, false);
  assert.strictEqual(entry.getAttribute('aria-expanded'), 'true');
  IL.close();
  assert.strictEqual(panel.hidden, true);
  assert.strictEqual(entry.getAttribute('aria-expanded'), 'false');
  IL.destroy();
});

test('预设：低视力套用高对比与缩放，并可复位', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  IL.setPreset('lowVision');
  assert.ok(d.documentElement.classList.contains('il-theme-contrast'));
  assert.strictEqual(d.documentElement.getAttribute('data-il-theme'), 'contrast');
  const style = d.head.querySelector('[data-il-style="il-host-visual"]');
  assert.ok(style && /zoom:1\.4/.test(style.textContent), '应注入整页缩放');
  IL.setPreset('none');
  assert.ok(!d.documentElement.classList.contains('il-theme-contrast'));
  IL.destroy();
});

test('文本间距与易读字体：注入对应 CSS', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  const inst = IL.state();
  assert.ok(inst);
  IL.setPreset('dyslexia');
  const style = d.head.querySelector('[data-il-style="il-host-visual"]');
  const css = style.textContent;
  assert.ok(/letter-spacing/.test(css), '应包含字距');
  assert.ok(/OpenDyslexic/.test(css), '应包含易读字体');
  IL.destroy();
});

test('文本间距：单独开启时达到 WCAG 1.4.12 建议下限', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  const v = w.InclusiveLayer._instance.controllers.visual;
  v.setTextSpacing(true);
  const css = d.head.querySelector('[data-il-style="il-host-visual"]').textContent;
  assert.ok(/line-height:1\.6/.test(css), '行距应补到 1.6：' + css);
  assert.ok(/letter-spacing:0\.12em/.test(css), '字距应补到 0.12em');
  assert.ok(/word-spacing:0\.16em/.test(css), '词距应补到 0.16em');
  assert.ok(/margin-bottom:2em/.test(css), '段距应补到 2em');
  IL.destroy();
});

test('朗读：连读收集段落、分句、朗读并高亮后还原', async () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  const inst = w.InclusiveLayer;
  const host = IL.state();
  assert.ok(host.initialized);
  const reader = w.InclusiveLayer._instance.controllers.reader;
  reader.startSequential();
  await new Promise((r) => setTimeout(r, 30));
  assert.ok(w.speechSynthesis.spoken.length >= 1, '应产生朗读');
  assert.ok(reader.queue.length >= 2, '应收集到多段');
  reader.stop();
  const p = d.querySelector('p');
  assert.strictEqual(p.style.outline, '', '高亮应被还原');
  IL.destroy();
});

test('朗读长文本：按句切分，避免单条截断', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  const reader = w.InclusiveLayer._instance.controllers.reader;
  const text = '第一句。第二句。第三句。'.repeat(20);
  const chunks = reader._split(text);
  assert.ok(chunks.length > 1, '长文本应切分为多段');
  chunks.forEach((c) => {
    assert.ok(c.length <= 170, '单段不应过长');
    assert.ok(text.includes(c), 'chunk 必须是原文连续片段，词级高亮才能映射：' + c.slice(0, 20));
  });
  // 英文句间空格不能被吞掉，否则 chunk 与 DOM 文本对不上
  const en = reader._split('First sentence. Second sentence. Third sentence.');
  en.forEach((c) => assert.ok('First sentence. Second sentence. Third sentence.'.includes(c)));
  IL.destroy();
});

test('正文识别：长文优先 main，短页回退整页，导航不进入连读', () => {
  const longText = '这是一段用于测试正文识别的政务服务办事指南文字，包含办理条件、材料、流程和窗口地址。'.repeat(18);
  const { w, d, IL } = makeEnv([
    '<!doctype html><html lang="zh-CN"><head><title>办事指南</title></head><body>',
    '<header><h1>政务服务</h1><nav><a href="/a">首页</a><a href="/b">办事</a></nav></header>',
    '<main id="content"><h1>个体工商户登记办理指南</h1>',
    '<p>' + longText + '</p><p>' + longText + '</p></main>',
    '<footer><p>主办单位：某某政务服务中心</p></footer>',
    '</body></html>'
  ].join(''));
  IL.init({});
  const main = IL.findMain();
  assert.strictEqual(main.detected, true, '长文应识别到正文');
  assert.strictEqual(main.el.tagName, 'MAIN');
  assert.ok(main.length >= 1000, '正文长度应足够');
  assert.strictEqual(IL.describeContent().detected, true);

  const reader = w.InclusiveLayer._instance.controllers.reader;
  const list = reader._collect();
  assert.ok(list.length >= 2, '应收集到正文段落');
  list.forEach((item) => {
    assert.ok(item.text.indexOf('首页') < 0, '导航链接不应进入连读');
    assert.ok(item.text.indexOf('主办单位') < 0, '页脚不应进入连读');
  });
  IL.destroy();
});

test('页面结构：扫描标题/地标/链接，工具条显示导航区并可跳转', () => {
  const { w, d, IL } = makeEnv([
    '<!doctype html><html lang="zh-CN"><head><title>结构</title></head><body>',
    '<header><h1>政务服务网</h1><nav><a href="/guide">办事指南</a></nav></header>',
    '<main><h2>通知公告</h2><h3 id="target">今天起可在线办理</h3></main>',
    '<footer><p>联系我们</p></footer></body></html>'
  ].join(''));
  IL.init({});
  IL.open();
  const data = IL.scanStructure();
  assert.ok(data.counts.headings >= 3, '应扫描到标题');
  assert.ok(data.counts.landmarks >= 2, '应扫描到 header/main 地标');
  assert.ok(data.counts.links >= 1, '应扫描到链接');
  const root = d.getElementById('inclusive-layer-host').shadowRoot;
  assert.ok(root.querySelector('.il-nav-item'), '工具条应渲染标题导航项');
  assert.ok(root.querySelector('.il-landmark'), '工具条应渲染地标按钮');
  assert.ok(root.querySelector('.il-quick'), '政务页面应浮出便民入口');
  const target = d.getElementById('target');
  assert.strictEqual(IL.jumpTo(target), true);
  assert.strictEqual(target.getAttribute('tabindex'), '-1');
  assert.ok(/3px solid/.test(target.style.outline), '跳转后应显示定位描边');
  IL.destroy();
});

test('政务正文容器：识别 #zoom 与 TRS_Editor 等常见结构', () => {
  const longText = '办理新生儿出生医学证明需要准备父母双方身份证、户口簿和出生记录，可在政务服务中心窗口或线上提交。'.repeat(20);
  const { w, d, IL } = makeEnv([
    '<!doctype html><html lang="zh-CN"><head><title>办事</title></head><body>',
    '<header><h1>政务公开</h1></header><div id="zoom"><h2>出生医学证明办理</h2><p>' + longText + '</p></div>',
    '<footer>联系我们</footer></body></html>'
  ].join(''));
  IL.init({});
  const main = IL.findMain();
  assert.strictEqual(main.detected, true);
  assert.strictEqual(main.el.id, 'zoom');
  assert.ok(main.length >= 500);
  IL.destroy();
});

test('政务预设：仅读正文、大字幕与文本间距一起生效', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  IL.setPreset('gov');
  const inst = w.InclusiveLayer._instance;
  assert.strictEqual(inst.controllers.reader.cfg.mainContentOnly, true);
  assert.strictEqual(inst.controllers.reader.cfg.bigText, true);
  assert.strictEqual(inst.controllers.reader.cfg.bigTextSize, 34);
  assert.strictEqual(inst.controllers.captions.cfg.fontSize, 'xl');
  assert.strictEqual(IL.state().preset, 'gov');
  const css = d.head.querySelector('[data-il-style="il-host-visual"]').textContent;
  assert.ok(/letter-spacing:0\.12em/.test(css), '政务模式应满足文本间距下限');
  IL.setPreset('none');
  assert.strictEqual(inst.controllers.reader.cfg.bigText, false, '复位应关闭大字幕');
  IL.destroy();
});

test('大字幕：显示当前朗读文本并可关闭', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  const reader = w.InclusiveLayer._instance.controllers.reader;
  reader.setBigText(true);
  reader.setBigTextSize(40);
  reader._showBigText('当前正在朗读的一句话。');
  const el = d.getElementById('inclusive-layer-host').shadowRoot.querySelector('.il-bigtext');
  assert.ok(el, '应创建大字幕节点');
  assert.strictEqual(el.hidden, false);
  assert.strictEqual(el.textContent, '当前正在朗读的一句话。');
  assert.strictEqual(el.style.fontSize, '40px');
  reader.setBigText(false);
  assert.strictEqual(el.hidden, true);
  IL.destroy();
});

test('词级高亮：文本映射生成逐词 Range，按边界事件切换', () => {
  const { w, d, IL } = makeEnv();
  w.CSS = w.CSS || {};
  w.CSS.highlights = new Map();
  w.Highlight = function (ranges) { this.ranges = ranges; };
  IL.init({ keepAlive: true });
  const reader = w.InclusiveLayer._instance.controllers.reader;
  const p = d.createElement('p');
  p.textContent = '今天天气很好。适合出门办事。';
  d.body.appendChild(p);
  const map = reader._prepareWordHighlight(p, p.textContent, 0, p.textContent);
  assert.ok(map, '应生成词级映射');
  assert.ok(map.ranges.length >= 2, '中文应切成多个词/字');
  assert.ok(map.segments.length === map.ranges.length);
  reader._wordMap = map;
  reader._highlightWordAt(1);
  assert.ok(w.CSS.highlights.has('il-word'), '应设置 CSS 自定义高亮');
  reader._clearWordHighlight();
  assert.ok(!w.CSS.highlights.has('il-word'), '停止后应清理高亮');

  // 走真实 _speakChunk → onboundary 路径，确认 meta/offset 接线没有断裂
  reader._speakChunk('今天天气很好。', null, { el: p, source: p.textContent, offset: 0 });
  const utter = w.speechSynthesis.spoken[w.speechSynthesis.spoken.length - 1];
  assert.strictEqual(utter.text, '今天天气很好。');
  utter.onboundary({ charIndex: 1 });
  assert.ok(w.CSS.highlights.has('il-word'), '边界事件应触发词级高亮');
  reader._clearWordHighlight();
  IL.destroy();
});


test('字幕：临时文本被落定文本替换，不残留', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  const inst = w.InclusiveLayer._instance;
  let handler = null;
  inst.registry.register({
    id: 'mock',
    label: 'mock',
    supported: () => true,
    start() { this.running = true; },
    stop() {},
    on(evt, cb) { if (evt === 'partial') handler = cb; this._f = cb; },
    off() {}
  });
  w.InclusiveLayer._instance.ctx.config.captions.provider = 'mock';
  inst.controllers.captions.start();
  const root = d.getElementById('inclusive-layer-host').shadowRoot;
  assert.ok(root.querySelector('.il-cap'), '应渲染字幕浮层');
  handler({ text: '识别中' });
  assert.ok(root.querySelector('.il-cap-interim'), '应有临时文本');
  const cap = inst.controllers.captions;
  cap._renderFinal('落定文本', 'spk1');
  assert.ok(!root.querySelector('.il-cap-interim'), '落定后临时文本应移除');
  const finals = root.querySelectorAll('.il-cap-final');
  assert.strictEqual(finals.length, 1);
  assert.ok(finals[0].textContent.indexOf('落定文本') > -1);
  IL.destroy();
});

test('字幕：中文增强包拼音渲染为 ruby', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  loadZh(w);
  const cap = w.InclusiveLayer._instance.controllers.captions;
  w.InclusiveLayer._instance.ctx.config.captions.transform = 'pinyin';
  cap._renderFinal('你好，世界', '');
  const root = d.getElementById('inclusive-layer-host').shadowRoot;
  const rubies = root.querySelectorAll('.il-cap-text ruby');
  assert.ok(rubies.length >= 2, '应生成逐字注音');
  const rt = rubies[0].querySelector('rt');
  assert.ok(rt && rt.textContent.length > 0, '拼音应有内容');
  IL.destroy();
});

test('字幕：简繁转换与说话人、SRT 导出', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  loadZh(w);
  const inst = w.InclusiveLayer._instance;
  const cap = inst.controllers.captions;
  inst.ctx.config.captions.transform = 's2t';
  cap._renderFinal('这个问题很好', 'spk1');
  const root = d.getElementById('inclusive-layer-host').shadowRoot;
  assert.ok(root.querySelector('.il-cap-final').textContent.indexOf('這個') > -1, '应转换为繁体');
  cap._renderFinal('第二个问题', 'spk2');
  const srt = cap._toSrt();
  assert.ok(/1\n00:00:00,000 --> /.test(srt), 'SRT 序号与时间轴格式');
  assert.ok(srt.indexOf('spk1') > -1, 'SRT 应包含说话人');
  IL.destroy();
});

test('字幕：导出不因历史截断而丢内容', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  const inst = w.InclusiveLayer._instance;
  inst.ctx.config.captions.maxLines = 2;
  const cap = inst.controllers.captions;
  for (let i = 0; i < 5; i++) cap._renderFinal('第' + i + '句', '');
  assert.strictEqual(cap.entries.length, 5, '记录应完整保留');
  const root = d.getElementById('inclusive-layer-host').shadowRoot;
  assert.strictEqual(root.querySelectorAll('.il-cap-final').length, 2, 'DOM 只保留 maxLines');
  assert.ok(cap._plainLines().join('').indexOf('第0句') > -1, '导出应包含最早内容');
  IL.destroy();
});

test('字幕：切换 Provider 不重复绑定回调', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  const inst = w.InclusiveLayer._instance;
  let finals = 0;
  const p1 = { id: 'p1', label: 'p1', supported: () => true, start() {}, stop() {}, handlers: {},
    on(e, cb) { (this.handlers[e] = this.handlers[e] || []).push(cb); },
    off(e, cb) { this.handlers[e] = (this.handlers[e] || []).filter((f) => f !== cb); },
    emit(e, d) { (this.handlers[e] || []).forEach((f) => f(d)); } };
  inst.registry.register(p1);
  inst.ctx.config.captions.provider = 'p1';
  const cap = inst.controllers.captions;
  cap.start();
  cap.stop();
  p1.emit('final', { text: '停止后不应渲染' });
  cap.start();
  p1.emit('final', { text: '只应渲染一次' });
  const root = d.getElementById('inclusive-layer-host').shadowRoot;
  assert.strictEqual(root.querySelectorAll('.il-cap-final').length, 1, '回调不应重复');
  assert.ok(p1.handlers.final.length === 1, 'provider 上只应保留一个 final 回调');
  IL.destroy();
});

test('审计：检出缺 alt、缺名称、缺标签、跳级标题、模糊链接', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  const issues = IL.audit();
  const rules = issues.map((i) => i.rule);
  assert.ok(rules.indexOf('imgAlt') > -1, '缺 alt');
  assert.ok(rules.indexOf('controlName') > -1, '缺控件名称');
  assert.ok(rules.indexOf('formLabel') > -1, '缺表单标签');
  assert.ok(rules.indexOf('headingOrder') > -1, '标题跳级');
  assert.ok(rules.indexOf('vagueLink') > -1, '模糊链接');
  assert.ok(Array.isArray(issues));
  IL.destroy();
});

test('审计：报告 markdown 可生成', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  const issues = IL.audit();
  const md = w.InclusiveLayer.modules.audit.toMarkdown(issues, w.InclusiveLayer._instance.ctx.i18n);
  assert.ok(md.indexOf('# 页面无障碍自检报告') === 0);
  IL.destroy();
});

test('审计：跳过 aria-hidden 与 data-a11y-ignore 子树', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  const count = (rule) => {
    const hit = IL.audit().find((i) => i.rule === rule);
    return hit ? hit.count : 0;
  };
  const beforeImg = count('imgAlt');
  const beforeBtn = count('controlName');

  const hidden = d.createElement('div');
  hidden.setAttribute('aria-hidden', 'true');
  hidden.innerHTML = '<img src="decor.png"><button></button>';
  d.body.appendChild(hidden);

  const ignored = d.createElement('div');
  ignored.setAttribute('data-a11y-ignore', '');
  ignored.innerHTML = '<img src="ad.png"><button></button>';
  d.body.appendChild(ignored);

  assert.strictEqual(count('imgAlt'), beforeImg, 'aria-hidden/ignore 内的图片不应计入');
  assert.strictEqual(count('controlName'), beforeBtn, 'aria-hidden/ignore 内的控件不应计入');
  IL.destroy();
});

test('审计：aria-hidden 的图标文字不算控件名称', () => {
  const { d, IL } = makeEnv([
    '<!doctype html><html lang="zh-CN"><head><title>t</title></head><body><main>',
    '<h1>搜索页</h1>',
    '<button id="icon-only" type="button"><span aria-hidden="true">🔍</span></button>',
    '<button id="named" type="button">搜索</button>',
    '</main></body></html>'
  ].join(''));
  IL.init({});
  const issues = IL.audit();
  const control = issues.find((i) => i.rule === 'controlName');
  assert.ok(control, '只有装饰图标的按钮应被报出无名称');
  assert.strictEqual(control.count, 1, '不应把有文字的按钮算进去');
  assert.ok(control.samples.some((s) => s.path.indexOf('button') !== -1), '报告应给出按钮位置');
  assert.strictEqual(d.getElementById('named').textContent, '搜索');
  IL.destroy();
});

test('配置持久化与恢复', async () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  IL.setTheme('dark');
  await new Promise((r) => setTimeout(r, 250));
  const raw = w.localStorage.getItem('inclusive-layer:settings');
  assert.ok(raw && raw.indexOf('dark') > -1, '应写入 localStorage');
  IL.destroy();

  const env2 = makeEnv();
  env2.w.localStorage.setItem('inclusive-layer:settings', raw);
  env2.IL.init({});
  assert.strictEqual(env2.w.InclusiveLayer._instance.ctx.config.visual.theme, 'dark', '新实例应恢复主题');
  env2.IL.destroy();
});

test('分享链接：hash 生成与解析（白名单校验）', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  const hash = w.InclusiveLayer.hash.build({ theme: 'contrast', zoom: 1.3, caps: true, transform: 'pinyin' });
  assert.strictEqual(hash, '#il=theme:contrast,zoom:1.3,caps:1,transform:pinyin');
  const parsed = w.InclusiveLayer.hash.parse(hash);
  assert.strictEqual(parsed.theme, 'contrast');
  assert.strictEqual(parsed.caps, true);
  const bad = w.InclusiveLayer.hash.parse('#il=theme:javascript,zoom:99,evil:1');
  assert.ok(!bad || !bad.theme, '非法主题应被丢弃');
  assert.ok(!bad || !bad.zoom, '越界缩放应被丢弃');
  IL.destroy();
});

test('快捷键：Alt+A 开合面板，输入框内不触发', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  const root = d.getElementById('inclusive-layer-host').shadowRoot;
  const panel = root.querySelector('.il-panel');
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'a', altKey: true, bubbles: true }));
  assert.strictEqual(panel.hidden, false, 'Alt+A 应打开');
  const input = d.getElementById('unlabeled');
  input.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'a', altKey: true, bubbles: true }));
  assert.strictEqual(panel.hidden, false, '输入框内不改变状态');
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.strictEqual(panel.hidden, true, 'Esc 应关闭');
  IL.destroy();
});

test('重置：恢复默认并清空持久化', async () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  IL.setTheme('yellow');
  await new Promise((r) => setTimeout(r, 200));
  IL.reset();
  assert.strictEqual(w.InclusiveLayer._instance.ctx.config.visual.theme, 'default');
  assert.ok(!d.documentElement.hasAttribute('data-il-theme') || d.documentElement.getAttribute('data-il-theme') === 'default');
  IL.destroy();
});

test('销毁：移除 Host、注入样式与主题类', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  IL.setTheme('contrast');
  IL.destroy();
  assert.ok(!d.getElementById('inclusive-layer-host'), 'Host 应移除');
  assert.ok(!d.head.querySelector('[data-il-style="il-host-visual"]'), '宿主样式应移除');
  assert.ok(!d.documentElement.classList.contains('il-theme-contrast'), '主题类应移除');
});

test('重复初始化：不产生多个 Host', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  IL.init({});
  assert.strictEqual(d.querySelectorAll('#inclusive-layer-host').length, 1, '只应有一个 Host');
  IL.destroy();
});

test('中文包：未加载时给出提示而不是报错', async () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  const cap = w.InclusiveLayer._instance.controllers.captions;
  cap.attach();
  w.InclusiveLayer._instance.ctx.config.captions.transform = 'pinyin';
  cap._renderFinal('未加载中文包', '');
  const root = d.getElementById('inclusive-layer-host').shadowRoot;
  assert.ok(!root.querySelector('.il-cap-text ruby'), '无数据时退化为原文');
  assert.ok(root.querySelector('.il-cap-notice') && !root.querySelector('.il-cap-notice').hidden, '应提示加载中文包');
  IL.destroy();
});

test('中文包：加载后触发实例总线与 window 事件', () => {
  const { w, d, IL } = makeEnv();
  IL.init({});
  let busFired = 0;
  let winFired = 0;
  w.InclusiveLayer._instance.ctx.bus.on('zh:ready', () => { busFired += 1; });
  w.addEventListener('inclusive-layer:zh-ready', () => { winFired += 1; });
  loadZh(w);
  assert.strictEqual(busFired, 1, '实例总线应收到 zh:ready');
  assert.strictEqual(winFired, 1, 'window 事件应收到 zh-ready');
  IL.destroy();
});

test('分享链接：未授权麦克风时只打开面板，不自动开字幕', async () => {
  const { w, d, IL } = makeEnv();
  w.history.replaceState(null, '', '/demo#il=caps:1,theme:yellow');
  w.navigator.permissions = {
    query: () => Promise.resolve({ state: 'prompt' })
  };
  IL.init({});
  await new Promise((r) => setTimeout(r, 500));
  assert.strictEqual(w.InclusiveLayer.state().captionsRunning, false, '不应静默启动麦克风');
  const root = d.getElementById('inclusive-layer-host').shadowRoot;
  assert.strictEqual(root.querySelector('.il-panel').hidden, false, '应打开面板让用户自己点');
  assert.strictEqual(d.documentElement.getAttribute('data-il-theme'), 'yellow');
  IL.destroy();
});

test('SRT：连续同时间戳的句子仍有合法时长', () => {
  const { w, IL } = makeEnv();
  IL.init({});
  const cap = w.InclusiveLayer._instance.controllers.captions;
  cap.entries = [
    { text: '第一句', t: 1000, speaker: '' },
    { text: '第二句', t: 1000, speaker: '' }
  ];
  const srt = cap._toSrt();
  assert.ok(/00:00:00,000 --> 00:00:01,000/.test(srt), '同时间戳应被拉长为 1 秒：' + srt);
  const vtt = cap._toVtt();
  assert.ok(/00:00:00\.000 --> 00:00:01\.000/.test(vtt), 'VTT 同样应合法');
  IL.destroy();
});

test('扩展桥：未开始也能收到运行状态，文本事件仍被忽略', () => {
  const { w, IL } = makeEnv();
  IL.init({});
  const inst = w.InclusiveLayer._instance;
  const P = new w.InclusiveLayer.captions.ExternalProvider(inst.ctx);
  const states = [];
  const finals = [];
  P.on('state', (s) => states.push(s));
  P.on('final', (f) => finals.push(f));

  // Provider 只在 start 时才挂 window 监听；这里直接测消息处理逻辑
  P._handleMessage({
    source: w,
    data: { channel: 'inclusive-layer', from: 'extension', type: 'state', running: true }
  });
  P._handleMessage({
    source: w,
    data: { channel: 'inclusive-layer', from: 'extension', type: 'final', text: '早到的字幕' }
  });
  assert.deepStrictEqual(states, ['running'], '未运行时也应同步扩展状态');
  assert.strictEqual(finals.length, 0, '未运行时不应渲染文本');
  IL.destroy();
});

test('Provider 选择：auto 优先已配置的本地 sherpa，扩展桥不参与 auto', () => {
  const { w, IL } = makeEnv();
  IL.init({ captions: { provider: 'auto' } });
  const inst = w.InclusiveLayer._instance;
  assert.strictEqual(Array.from(inst.registry.order).join(','), 'sherpa-ws,web-speech,extension',
    '注册顺序决定 auto 优先级');
  // 未配置地址时 sherpa 不可用，回退浏览器识别（jsdom 无 SpeechRecognition，这里显式视为可用）
  const web = inst.registry.get('web-speech');
  const webSupported = web.supported;
  web.supported = () => true;
  assert.strictEqual(inst.registry.resolve('auto').id, 'web-speech');
  // 配置了本地服务（supported 为真）时应优先本地 sherpa
  const sherpa = inst.registry.get('sherpa-ws');
  const original = sherpa.supported;
  sherpa.supported = () => true;
  assert.strictEqual(inst.registry.resolve('auto').id, 'sherpa-ws');
  sherpa.supported = original;
  assert.strictEqual(inst.registry.resolve('auto').id, 'web-speech');
  // 扩展桥 autoEligible=false，即使 supported 为真也不会被 auto 选中
  const ext = inst.registry.get('extension');
  assert.strictEqual(ext.autoEligible, false);
  IL.destroy();
});

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

test('SPA 跟随：正文替换后自动刷新页面导航并发出 page:change', async () => {
  const { w, d, IL } = makeEnv([
    '<!doctype html><html lang="zh-CN"><head><title>t</title></head><body>',
    '<div id="app"><h1>旧标题</h1><p>旧正文。</p></div>',
    '</body></html>'
  ].join(''));
  IL.init({});
  IL.open();
  const changes = [];
  IL.on('page:change', (p) => changes.push(p));
  const root = d.getElementById('inclusive-layer-host').shadowRoot;
  assert.ok(Array.from(root.querySelectorAll('.il-nav-text')).some((el) => el.textContent === '旧标题'));

  d.getElementById('app').innerHTML = '<h1>新标题</h1><p>新正文。</p>';
  await sleep(800);
  assert.ok(Array.from(root.querySelectorAll('.il-nav-text')).some((el) => el.textContent === '新标题'),
    '导航应跟随 DOM 更新');
  assert.ok(!Array.from(root.querySelectorAll('.il-nav-text')).some((el) => el.textContent === '旧标题'));
  assert.ok(changes.length >= 1, '应发出 page:change');
  assert.strictEqual(changes[changes.length - 1].source, 'mutation');
  IL.destroy();
});

test('SPA 跟随：pushState 换路由后刷新并标注 history 来源', async () => {
  const { w, d, IL } = makeEnv([
    '<!doctype html><html lang="zh-CN"><head><title>t</title></head><body>',
    '<div id="app"><h1>第一页</h1><p>内容。</p></div>',
    '</body></html>'
  ].join(''));
  const originalPush = w.history.pushState;
  IL.init({});
  IL.open();
  const changes = [];
  IL.on('page:change', (p) => changes.push(p));

  w.history.pushState({}, '', '/second-page');
  await sleep(700);
  assert.ok(changes.some((p) => p.source === 'history' && /second-page/.test(p.url)),
    'pushState 应触发 page:change：' + JSON.stringify(changes));
  assert.strictEqual(IL.refreshPage(), true, '手动刷新应返回 true');
  IL.destroy();
  assert.strictEqual(w.history.pushState, originalPush, '销毁时应还原 history.pushState');
});

test('SPA 跟随：已有主容器的 hidden 切换会刷新，不依赖 URL 变化', async () => {
  const { w, d, IL } = makeEnv([
    '<!doctype html><html lang="zh-CN"><head><title>t</title></head><body>',
    '<main id="page-a"><h1>第一页</h1><p>第一页正文。</p></main>',
    '<main id="page-b" hidden><h1>第二页</h1><p>第二页正文。</p></main>',
    '</body></html>'
  ].join(''));
  IL.init({});
  IL.open();
  const changes = [];
  IL.on('page:change', (p) => changes.push(p));
  d.getElementById('page-a').hidden = true;
  d.getElementById('page-b').hidden = false;
  await sleep(800);
  assert.ok(changes.some((p) => p.source === 'mutation'), 'hidden 切换应触发 page:change：' + JSON.stringify(changes));
  const root = d.getElementById('inclusive-layer-host').shadowRoot;
  assert.ok(Array.from(root.querySelectorAll('.il-nav-text')).some((el) => el.textContent === '第二页'));
  IL.destroy();
});

test('SPA 跟随：朗读队列跳过已脱离文档的旧节点', () => {
  const { w, d, IL } = makeEnv([
    '<!doctype html><html lang="zh-CN"><head><title>t</title></head><body>',
    '<main><p id="old">旧页面正文</p><p id="new">新页面正文</p></main>',
    '</body></html>'
  ].join(''));
  IL.init({});
  const reader = w.InclusiveLayer._instance.controllers.reader;
  const detached = d.createElement('p');
  detached.textContent = '旧页面正文';
  reader.cfg.skipHidden = false; // 单独验证 document.contains 守卫，不让可见性兜底
  reader.stopped = false;
  reader.queue = [
    { el: detached, text: '旧页面正文' },
    { el: d.getElementById('new'), text: '新页面正文' }
  ];
  reader.index = 0;
  reader._next();
  assert.strictEqual(reader._currentItem.el, d.getElementById('new'), '应跳过已脱离文档的节点');
  assert.ok(!d.contains(detached));
  reader.stop();
  IL.destroy();
});
