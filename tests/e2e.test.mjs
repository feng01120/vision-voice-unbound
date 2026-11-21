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

  console.log('PASS E2E：单脚本 / Shadow DOM / 预设 / 自检 / 中文包 / 本地字幕全链路');
  console.log('字幕样例：' + captionText.slice(0, 40));
} finally {
  if (browser) await browser.close().catch(() => {});
  web.kill();
  asr.kill();
}
