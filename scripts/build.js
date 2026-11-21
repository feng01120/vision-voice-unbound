#!/usr/bin/env node
/**
 * 构建主包：按 manifest 顺序拼接源码为 IIFE 单文件，并把 Shadow UI 样式内联进 JS。
 * 零第三方运行时依赖；Node >= 18。
 *
 * 用法：node scripts/build.js
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const srcDir = path.join(root, 'src');
const distDir = path.join(root, 'dist');

const MANIFEST = [
  'inclusive-layer.js',
  'core/logger.js',
  'core/config.js',
  'core/store.js',
  'core/bus.js',
  'core/dom.js',
  'core/i18n.js',
  'core/hash.js',
  'core/shortcuts.js',
  'modules/content.js',
  'modules/reader.js',
  'modules/visual.js',
  'modules/presets.js',
  'modules/audit.js',
  'modules/structure.js',
  'modules/page-watch.js',
  'modules/captions/provider.js',
  'modules/captions/transforms.js',
  'modules/captions/audio.js',
  'modules/captions/web-speech.js',
  'modules/captions/sherpa-ws.js',
  'modules/captions/external.js',
  'modules/captions/index.js',
  'ui/widgets.js',
  'ui/toast.js',
  'ui/toolbar.js',
  'api.js'
];

function read(rel) {
  const p = path.join(srcDir, rel);
  if (!fs.existsSync(p)) throw new Error('缺少源文件: ' + rel);
  return fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
}

function main() {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  fs.mkdirSync(distDir, { recursive: true });

  const css = read('inclusive-layer.css');
  const banner = `/*! inclusive-layer v${pkg.version} | ${pkg.license} | ${pkg.description} */\n`;
  const cssBlock = `(function (IL) {\n  IL.css = ${JSON.stringify(css)};\n})(window.InclusiveLayer = window.InclusiveLayer || {});\n`;

  const body = MANIFEST.map((f) => `\n/* ===== ${f} ===== */\n` + read(f)).join('\n');
  const out = banner + '\n/* ===== inline css ===== */\n' + cssBlock + body + '\n';

  fs.writeFileSync(path.join(distDir, 'inclusive-layer.js'), out, 'utf8');
  fs.copyFileSync(path.join(srcDir, 'inclusive-layer.css'), path.join(distDir, 'inclusive-layer.css'));

  console.log(`[build] dist/inclusive-layer.js  (${(Buffer.byteLength(out) / 1024).toFixed(1)} KiB)`);
  console.log(`[build] dist/inclusive-layer.css (${(Buffer.byteLength(css) / 1024).toFixed(1)} KiB, 参考用)`);
}

main();
