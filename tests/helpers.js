/**
 * 测试环境：jsdom + 浏览器 API 桩。
 */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const DIST = path.join(__dirname, '..', 'dist');

function readBundle(name) {
  return fs.readFileSync(path.join(DIST, name), 'utf8');
}

function installStubs(w) {
  // jsdom 缺失的布局 API
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLElement.prototype.attachInternals = w.HTMLElement.prototype.attachInternals || function () {};
  // jsdom 不做布局，统一给出可见尺寸
  w.Element.prototype.getBoundingClientRect = function () {
    return { top: 0, left: 0, right: 200, bottom: 40, width: 200, height: 40, x: 0, y: 0 };
  };

  // 语音合成
  class Utterance {
    constructor(text) {
      this.text = text;
      this.rate = 1;
      this.volume = 1;
      this.lang = '';
      this.voice = null;
      this.onend = null;
      this.onerror = null;
    }
  }
  w.SpeechSynthesisUtterance = Utterance;
  const spoken = [];
  w.speechSynthesis = {
    spoken,
    paused: false,
    getVoices: () => [{ voiceURI: 'v-zh', name: '测试中文', lang: 'zh-CN', default: true }],
    speak(u) { spoken.push(u); setTimeout(() => { if (u.onend) u.onend(); }, 0); },
    cancel() {},
    pause() { this.paused = true; },
    resume() { this.paused = false; },
    addEventListener() {},
    removeEventListener() {}
  };

  // 媒体采集
  w.navigator.mediaDevices = w.navigator.mediaDevices || {};
  w.navigator.mediaDevices.getUserMedia = () => Promise.resolve({
    getTracks: () => [{ stop() {} }]
  });

  // URL / Blob
  if (!w.URL.createObjectURL) w.URL.createObjectURL = () => 'blob:mock';
  if (!w.URL.revokeObjectURL) w.URL.revokeObjectURL = () => {};

  w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
  w.prompt = () => '张三';
  w.confirm = () => true;
}

function makeEnv(html) {
  const dom = new JSDOM(html || [
    '<!doctype html><html lang="zh-CN"><head><title>t</title></head><body>',
    '<header><h1 id="title">标题</h1></header>',
    '<main><p>第一段正文。</p><p>第二段正文，用来验证连读。</p>',
    '<img src="x.png" id="noalt">',
    '<button id="unnamed"><span></span></button>',
    '<a href="#" id="vague">点击这里</a>',
    '<h3>跳级标题</h3>',
    '<input id="unlabeled">',
    '</main></body></html>'
  ].join(''), {
    url: 'https://example.com/demo',
    pretendToBeVisual: true,
    runScripts: 'outside-only'
  });
  const w = dom.window;
  installStubs(w);

  // 预置配置，避免自动初始化干扰
  w.InclusiveLayerConfig = { autoInit: false };
  w.eval(readBundle('inclusive-layer.js'));

  return { dom, w, d: w.document, IL: w.InclusiveLayer };
}

function loadZh(w) {
  w.eval(readBundle('inclusive-layer-zh.js'));
  return w.InclusiveLayer;
}

module.exports = { makeEnv, loadZh, readBundle };
