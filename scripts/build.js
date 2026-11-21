#!/usr/bin/env node
/**
 * 极简构建：按 manifest 顺序拼接 src 下的普通脚本为 IIFE 单文件，复制样式到 dist。
 * 零第三方依赖；Node >= 18 即可运行。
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
  'modules/reader.js',
  'modules/visual.js',
  'modules/captions/provider.js',
  'modules/captions/web-speech.js',
  'modules/captions/remote.js',
  'modules/captions/index.js',
  'ui/widgets.js',
  'ui/toast.js',
  'ui/toolbar.js',
  'api.js'
];

function read(file) {
  return fs.readFileSync(path.join(srcDir, file), 'utf8');
}

function main() {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  fs.mkdirSync(distDir, { recursive: true });

  const banner = `/*! inclusive-layer v${pkg.version} | ${pkg.license} | ${pkg.description} */\n`;
  const body = MANIFEST.map((f) => `\n/* ===== ${f} ===== */\n` + read(f)).join('\n');

  fs.writeFileSync(path.join(distDir, 'inclusive-layer.js'), banner + body + '\n', 'utf8');
  fs.copyFileSync(path.join(srcDir, 'inclusive-layer.css'), path.join(distDir, 'inclusive-layer.css'));

  const jsBytes = Buffer.byteLength(banner + body);
  console.log(`[build] dist/inclusive-layer.js  (${(jsBytes / 1024).toFixed(1)} KiB)`);
  console.log('[build] dist/inclusive-layer.css');
}

main();
