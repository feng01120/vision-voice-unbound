#!/usr/bin/env node
/**
 * 生成中文增强包数据：拼音索引 + 简繁单字映射。
 * 数据来源：pinyin-pro（MIT）、opencc-js（MIT/Apache-2.0 数据）。
 * 产物：src/data/zh-data.js（由 scripts/build-zh.js 打包为 dist/inclusive-layer-zh.js）
 */
const fs = require('fs');
const path = require('path');
const { pinyin } = require('pinyin-pro');
const OpenCC = require('opencc-js');

const root = path.join(__dirname, '..');

// 基础汉字范围（BMP 常用 + 扩展 A 常用段），跳过兼容/生僻扩展区以控制体积
function* chars() {
  for (let code = 0x4e00; code <= 0x9fa5; code++) yield String.fromCharCode(code);
  for (let code = 0x3400; code <= 0x4dbf; code++) yield String.fromCharCode(code);
}

const toTrad = OpenCC.Converter({ from: 'cn', to: 'tw' });
const toSimp = OpenCC.Converter({ from: 'tw', to: 'cn' });

const groups = {};      // pinyin -> 字符集合
const s2t = {};         // 简 -> 繁
const t2s = {};         // 繁 -> 简
let counted = 0;

for (const ch of chars()) {
  const py = pinyin(ch, { toneType: 'symbol', type: 'string' });
  if (py && /^\p{L}+$/u.test(py)) {
    (groups[py] = groups[py] || []).push(ch);
    counted++;
  }
  const t = toTrad(ch);
  if (t && t !== ch && t.length === 1) s2t[ch] = t;
  const s = toSimp(ch);
  if (s && s !== ch && s.length === 1) t2s[ch] = s;
}

const payload = {
  v: 1,
  source: 'pinyin-pro + opencc-js',
  pinyinIndex: Object.keys(groups).map((k) => k + ':' + groups[k].join('')),
  s2t: Object.keys(s2t).map((k) => k + s2t[k]).join(''),
  t2s: Object.keys(t2s).map((k) => k + t2s[k]).join('')
};

const outPath = path.join(root, 'src', 'data', 'zh-data.js');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
const json = JSON.stringify(payload);
const file = `/*!
 * inclusive-layer 中文增强包数据（自动生成，请勿手改）
 * 来源：pinyin-pro（MIT）、opencc-js（MIT）；生成脚本 scripts/gen-zh-data.js
 */
(function (IL) {
  'use strict';
  IL.zhData = ${json};
})(window.InclusiveLayer = window.InclusiveLayer || {});
`;
fs.writeFileSync(outPath, file, 'utf8');

const kb = (n) => (Buffer.byteLength(n) / 1024).toFixed(1) + ' KiB';
console.log('chars with pinyin:', counted);
console.log('pinyin groups:', Object.keys(groups).length);
console.log('s2t pairs:', Object.keys(s2t).length, '| t2s pairs:', Object.keys(t2s).length);
console.log('zh-data.js:', kb(file));
