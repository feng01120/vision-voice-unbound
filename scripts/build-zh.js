#!/usr/bin/env node
/**
 * 构建中文增强包：拼音（带声调）、简繁互转。
 * 产物独立于主包，按需加载，避免主包体积膨胀。
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const outPath = path.join(root, 'dist', 'inclusive-layer-zh.js');

function read(rel) {
  return fs.readFileSync(path.join(root, 'src', rel), 'utf8').replace(/^\uFEFF/, '');
}

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
if (!fs.existsSync(path.join(root, 'src', 'data', 'zh-data.js'))) {
  console.error('[build-zh] 缺少 src/data/zh-data.js，请先运行 node scripts/gen-zh-data.js');
  process.exit(1);
}

const out =
  `/*! inclusive-layer-zh v${pkg.version} | ${pkg.license} | pinyin-pro + opencc-js 数据 */\n` +
  read('data/zh-data.js') + '\n' + read('zh/pack.js') + '\n';

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, out, 'utf8');
console.log(`[build-zh] dist/inclusive-layer-zh.js (${(Buffer.byteLength(out) / 1024).toFixed(1)} KiB)`);
