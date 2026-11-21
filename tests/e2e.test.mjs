/**
 * 浏览器端到端测试（Edge / Chrome，puppeteer-core）
 * 覆盖：单脚本接入、Shadow DOM、面板开合、预设、自检、中文包、本地字幕全链路。
 *
 * 运行：node tests/e2e.test.mjs
 * 可用环境变量：EDGE_PATH、IL_E2E_PORT、IL_ASR_PORT
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PAGE_PORT = process.env.IL_E2E_PORT || '8099';
const ASR_PORT = process.env.IL_ASR_PORT || '8811';
const PY = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');

const CANDIDATES = [
  process.env.EDGE_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/microsoft-edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].filter(Boolean);
const EDGE = CANDIDATES.find((p) => fs.existsSync(p));
if (!EDGE) {
  console.log('SKIP 未找到 Edge/Chrome：' + CANDIDATES.join(', '));
  process.exit(0);
}

function waitLine(child, needle, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout waiting for ' + needle)), timeoutMs);
    child.stdout.on('data', (b) => {
      if (b.toString().includes(needle)) { clearTimeout(timer); resolve(); }
    });
    child.stderr.on('data', (b) => process.stderr.write(b));
    child.on('exit', (c) => reject(new Error('child exited ' + c)));
  });
}

const web = spawn(process.execPath, [path.join(ROOT, 'scripts', 'serve.js'), '--port', PAGE_PORT], {
  cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe']
});
const asr = spawn(PY, [path.join(ROOT, 'server', 'asr_server.py'), '--engine', 'mock', '--port', ASR_PORT, '--verbose'], {
  cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe']
});
const asrLog = [];
asr.stdout.on('data', (b) => asrLog.push(b.toString()));

let browser;
try {
  await waitLine(web, '[serve]', 5000);
  await waitLine(asr, '[ready]', 8000);

  browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      '--autoplay-policy=no-user-gesture-required'
    ]
  });
  const page = await browser.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') console.log('[page:error]', m.text());
  });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  page.on('console', (m) => { if (m.type() === 'warning') console.log('[page:warn]', m.text()); });

  await page.goto(`http://127.0.0.1:${PAGE_PORT}/demo/`, { waitUntil: 'load' });

  await page.waitForFunction(() => window.InclusiveLayer && window.InclusiveLayer._instance, { timeout: 8000 });

  const hasCssLink = await page.evaluate(() => !!document.querySelector('link[href*="inclusive-layer.css"]'));
  assert.strictEqual(hasCssLink, false, 'v0.2 不应再通过 link 引入页面 CSS');

  const shadowCss = await page.evaluate(() => {
    const host = document.getElementById('inclusive-layer-host');
    const root = host && host.shadowRoot;
    if (!root) return false;
    const adopted = root.adoptedStyleSheets && root.adoptedStyleSheets.length > 0;
    const inline = !!root.querySelector('style');
    return { adopted, inline };
  });
  assert.ok(shadowCss.adopted || shadowCss.inline, 'Shadow DOM 内应有构造样式表或回退 style');

  const panelStyle = await page.evaluate(() => {
    const host = document.getElementById('inclusive-layer-host');
    const p = host.shadowRoot.querySelector('.il-panel');
    const cs = getComputedStyle(p);
    return { position: cs.position, width: cs.width, bg: cs.backgroundColor };
  });
  assert.strictEqual(panelStyle.position, 'fixed', '面板应被插件样式定位为 fixed');
  assert.ok(parseFloat(panelStyle.width) > 200, '面板应有可读宽度');

  // 宿主入口复用 + 面板打开
  await page.click('#a11yToggle');
  await page.waitForFunction(() => {
    const host = document.getElementById('inclusive-layer-host');
    const p = host && host.shadowRoot && host.shadowRoot.querySelector('.il-panel');
    return p && !p.hidden;
  }, { timeout: 3000 });

  // 预设
  await page.click('[data-preset="lowVision"]');
  await page.waitForFunction(() => document.documentElement.classList.contains('il-theme-contrast'), { timeout: 2000 });
  const theme = await page.evaluate(() => document.documentElement.getAttribute('data-il-theme'));
  assert.strictEqual(theme, 'contrast');

  // 政务模式与页面结构导航
  await page.evaluate(() => document.querySelector('[data-preset="gov"]').click());
  const gov = await page.evaluate(() => {
    const inst = window.InclusiveLayer._instance;
    const data = window.InclusiveLayer.scanStructure();
    const root = document.getElementById('inclusive-layer-host').shadowRoot;
    return {
      preset: window.InclusiveLayer.state().preset,
      bigText: inst.controllers.reader.cfg.bigText,
      mainContentOnly: inst.controllers.reader.cfg.mainContentOnly,
      headings: data.counts.headings,
      navItems: root.querySelectorAll('.il-nav-item').length
    };
  });
  assert.strictEqual(gov.preset, 'gov');
  assert.strictEqual(gov.bigText, true, '政务模式应打开大字幕');
  assert.strictEqual(gov.mainContentOnly, true, '政务模式应只读正文');
  assert.ok(gov.headings >= 5, '应扫描到演示页标题');
  assert.ok(gov.navItems >= 5, '面板应渲染标题导航项');

  // 自检
  await page.click('#run-audit');
  await page.waitForFunction(() => document.querySelectorAll('#audit-list li').length > 0, { timeout: 2000 });
  const auditText = await page.$eval('#audit-list', (el) => el.textContent);
  assert.ok(/imgAlt|图片/.test(auditText), '自检应报出图片替代文本问题');
  assert.ok(/formLabel|标签/.test(auditText), '自检应报出表单标签问题');
  assert.ok(/controlName|控件/.test(auditText), '自检应报出无名称控件问题');

  // 中文增强包
  await page.evaluate(() => window.InclusiveLayer.close());
  await page.evaluate(() => document.getElementById('load-zh').click());
  await page.waitForFunction(() => window.InclusiveLayer.zh && window.InclusiveLayer.zh.ready, { timeout: 5000 });

  // 本地字幕：假麦克风 -> AudioWorklet/Processor -> WS mock -> 字幕 DOM
  await page.evaluate((port) => {
    document.getElementById('ws-url').value = 'ws://127.0.0.1:' + port;
    document.getElementById('start-sherpa').click();
  }, ASR_PORT);

  const started = await page.evaluate(() => ({
    hasApi: typeof window.InclusiveLayer.startCaptions === 'function',
    running: window.InclusiveLayer.state().captionsRunning,
    provider: window.InclusiveLayer.state().provider
  }));
  assert.ok(started.hasApi, '应有公开 startCaptions');
  assert.ok(started.running, '点击后字幕应进入运行状态，实际 provider=' + started.provider);

  await page.waitForFunction(() => {
    const host = document.getElementById('inclusive-layer-host');
    const root = host && host.shadowRoot;
    const cap = root && root.querySelector('.il-cap-final');
    return cap && cap.textContent.trim().length >= 4;
  }, { timeout: 15000 }).catch(async (e) => {
    const dbg = await page.evaluate(() => {
      const host = document.getElementById('inclusive-layer-host');
      const root = host && host.shadowRoot;
      return {
        state: window.InclusiveLayer.state(),
        notice: root && root.querySelector('.il-cap-notice') ? root.querySelector('.il-cap-notice').textContent : '',
        capHtml: root && root.querySelector('.il-cap') ? root.querySelector('.il-cap').textContent.slice(0, 120) : '',
        emptyHidden: root && root.querySelector('.il-cap-empty') ? root.querySelector('.il-cap-empty').hidden : null
      };
    });
    console.log('DEBUG state:', JSON.stringify(dbg));
    console.log('DEBUG server:', asrLog.join('').slice(-600));
    throw e;
  });

  const captionText = await page.evaluate(() => {
    const host = document.getElementById('inclusive-layer-host');
    return host.shadowRoot.querySelector('.il-cap-final').textContent.trim();
  });
  assert.ok(captionText.length >= 4, '字幕应有文本');

  // 停止后音轨释放、状态回落
  await page.evaluate(() => document.getElementById('stop-caps').click());
  await page.waitForFunction(() => !window.InclusiveLayer.state().captionsRunning, { timeout: 3000 });

  const state = await page.evaluate(() => window.InclusiveLayer.state());
  assert.strictEqual(state.initialized, true);
  assert.ok(state.zhPack, '中文包应已加载');

  // SPA 跟随：pushState + 正文替换后，面板导航自动刷新
  await page.evaluate(() => {
    window.__ilPageChanges = [];
    window.InclusiveLayer.on('page:change', (p) => window.__ilPageChanges.push(p));
    window.InclusiveLayer.open();
    const root = document.getElementById('inclusive-layer-host').shadowRoot;
    root.querySelectorAll('.il-section').forEach((d) => { d.open = true; });
  });
  await page.evaluate(() => {
    const main = document.querySelector('main');
    main.innerHTML = '<h2>SPA 新页面标题</h2><p>路由切换后的新正文，用来验证导航自动跟随。</p>';
    history.pushState({}, '', '/spa-new-page');
  });
  await page.waitForFunction(() => {
    const host = document.getElementById('inclusive-layer-host');
    const root = host && host.shadowRoot;
    if (!root) return false;
    return Array.from(root.querySelectorAll('.il-nav-text')).some((el) => el.textContent.indexOf('SPA 新页面标题') !== -1);
  }, { timeout: 4000 });
  const spa = await page.evaluate(() => ({
    changes: window.__ilPageChanges,
    manual: window.InclusiveLayer.refreshPage(),
    scope: window.InclusiveLayer.describeContent()
  }));
  assert.ok(spa.changes.some((p) => /spa-new-page/.test(p.url)),
    'pushState 换页应发出 page:change：' + JSON.stringify(spa.changes));
  assert.strictEqual(spa.manual, true, '手动刷新应成功');

  // 移动端窄屏 + 触控目标回归
  const mobile = await browser.newPage();
  await mobile.setViewport({ width: 390, height: 844, isMobile: false, hasTouch: true, deviceScaleFactor: 1 });
  await mobile.goto(`http://127.0.0.1:${PAGE_PORT}/demo/`, { waitUntil: 'load' });
  await mobile.waitForFunction(() => window.InclusiveLayer && window.InclusiveLayer._instance, { timeout: 8000 });
  await mobile.evaluate(() => document.getElementById('a11yToggle').click());
  await mobile.waitForFunction(() => {
    const host = document.getElementById('inclusive-layer-host');
    const p = host && host.shadowRoot && host.shadowRoot.querySelector('.il-panel');
    return p && !p.hidden;
  }, { timeout: 3000 });
  await mobile.evaluate(() => {
    const root = document.getElementById('inclusive-layer-host').shadowRoot;
    root.querySelectorAll('.il-section').forEach((d) => { d.open = true; });
    const inst = window.InclusiveLayer._instance;
    inst.controllers.captions.attach();
    inst.controllers.reader.setBigText(true);
    inst.controllers.reader._showBigText('这是一段用于窄屏测试的大字幕，应该完整落在 390 像素视口内。');
  });
  await mobile.evaluate(() => {
    window.__ilMeasureLayout = () => {
      const root = document.getElementById('inclusive-layer-host').shadowRoot;
      const panel = root.querySelector('.il-panel');
      const pr = panel.getBoundingClientRect();
      const targets = Array.from(root.querySelectorAll('button, select, input, summary'))
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { el, r };
        })
        .filter((x) => x.r.width > 0 && x.r.height > 0 && x.r.top < innerHeight && x.r.bottom > 0);
      const minTarget = targets.length ? Math.min.apply(null, targets.map((x) => Math.min(x.r.width, x.r.height))) : 0;
      const smallTargets = targets
        .filter((x) => Math.min(x.r.width, x.r.height) < 24)
        .map((x) => ({
          cls: x.el.className,
          tag: x.el.tagName,
          text: (x.el.textContent || '').trim().slice(0, 20),
          w: Math.round(x.r.width * 10) / 10,
          h: Math.round(x.r.height * 10) / 10
        }));
      const big = root.querySelector('.il-bigtext').getBoundingClientRect();
      const capEl = root.querySelector('.il-cap');
      const cap = capEl.getBoundingClientRect();
      return {
        viewport: innerWidth,
        viewportHeight: innerHeight,
        panel: { left: pr.left, right: pr.right, width: pr.width, height: pr.height, overflowX: panel.scrollWidth - panel.clientWidth },
        minTarget,
        smallTargets,
        big: { left: big.left, right: big.right, width: big.width },
        cap: { left: cap.left, right: cap.right, width: cap.width, overflowX: capEl.scrollWidth - capEl.clientWidth }
      };
    };
  });
  const layout = await mobile.evaluate(() => window.__ilMeasureLayout());
  assert.ok(layout.panel.left >= 0 && layout.panel.right <= layout.viewport + 1,
    '面板应完整落在窄屏视口内：' + JSON.stringify(layout.panel));
  assert.ok(layout.panel.overflowX <= 1, '面板不应横向溢出：' + layout.panel.overflowX);
  assert.ok(layout.panel.height <= 844, '面板高度不应超过视口：' + layout.panel.height);
  assert.ok(layout.minTarget >= 24, '触控目标最小边应不小于 24px：' + layout.minTarget + ' viewport=' + layout.viewport + ' panel=' + JSON.stringify(layout.panel) + ' ' + JSON.stringify(layout.smallTargets));
  assert.ok(layout.big.left >= 0 && layout.big.right <= layout.viewport + 1,
    '大字幕应完整落在窄屏视口内：' + JSON.stringify(layout.big));
  assert.ok(layout.cap.left >= 0 && layout.cap.right <= layout.viewport + 1,
    '字幕浮层应完整落在窄屏视口内：' + JSON.stringify(layout.cap));
  assert.ok(layout.cap.overflowX <= 1, '字幕浮层不应横向溢出：' + layout.cap.overflowX);

  // 320px 极窄屏：网页字体/系统字体放大后仍要能完整落在视口内
  await mobile.setViewport({ width: 320, height: 568, isMobile: false, hasTouch: true, deviceScaleFactor: 1 });
  await new Promise((r) => setTimeout(r, 200));
  const narrow = await mobile.evaluate(() => window.__ilMeasureLayout());
  assert.strictEqual(narrow.viewport, 320, '应实际测到 320px 布局视口：' + narrow.viewport);
  assert.ok(narrow.panel.left >= 0 && narrow.panel.right <= 321,
    '320px 面板应完整落在视口内：' + JSON.stringify(narrow.panel));
  assert.ok(narrow.panel.overflowX <= 1, '320px 面板不应横向溢出：' + narrow.panel.overflowX);
  assert.ok(narrow.panel.height <= 568, '320px 面板高度不应超过视口：' + narrow.panel.height);
  assert.ok(narrow.minTarget >= 24, '320px 触控目标最小边应不小于 24px：' + narrow.minTarget + ' ' + JSON.stringify(narrow.smallTargets));
  assert.ok(narrow.big.left >= 0 && narrow.big.right <= 321,
    '320px 大字幕应完整落在视口内：' + JSON.stringify(narrow.big));
  assert.ok(narrow.cap.left >= 0 && narrow.cap.right <= 321,
    '320px 字幕浮层应完整落在视口内：' + JSON.stringify(narrow.cap));
  assert.ok(narrow.cap.overflowX <= 1, '320px 字幕浮层不应横向溢出：' + narrow.cap.overflowX);
  await mobile.close();

  console.log('PASS E2E：单脚本 / Shadow DOM / 预设 / 自检 / 中文包 / 本地字幕全链路');
  console.log('PASS E2E：SPA 跟随 / 390px + 320px 窄屏与触控目标');
  console.log('字幕样例：' + captionText.slice(0, 40));
} finally {
  if (browser) await browser.close().catch(() => {});
  web.kill();
  asr.kill();
}
