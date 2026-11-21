# 贡献指南

感谢参与 **启明通听（Vision & Voice Unbound）**。这是一个中文优先、可嵌入网页的无障碍增强层，项目由 **@烬羽鱼** 发起和维护。内部包名、文件名与 `window.InclusiveLayer` API 仍沿用 `inclusive-layer`，以保持兼容。

## 开发环境

- Node.js >= 18（CI 使用 Node 22）
- Python 3.10+（仅本地字幕服务与协议测试需要）
- Edge 或 Chrome（仅 `test:e2e` 需要）

```bash
npm install
npm run build:all
npm test
npm run test:asr
npm run test:e2e
```

`tests/unit.test.js` 和 `tests/gov-regression.test.js` 读取 `dist/`，修改 `src/` 后必须先执行 `npm run build:all`。

## 提交前

1. 保持改动聚焦，一个 PR 解决一个问题；
2. 新增行为要有测试；修复 bug 先补能复现的断言；
3. 不提交模型、音频、真实用户数据或未经清理的政务页面；
4. 涉及 UI 的改动至少在 390×844 与 320×568 两个视口自测；
5. 提交信息建议使用 `type: 描述`，例如 `fix: 自检跳过 aria-hidden 装饰文字`。

## 政务页面样本

`tests/fixtures/gov/` 只保留公开页面的静态快照，并已移除脚本、iframe、外部样式与自动跳转。新增样本请：

- 在 `tests/fixtures/gov/README.md` 写明来源 URL、抓取日期与覆盖点；
- 清理个人信息、表单值和第三方追踪；
- 确保测试只读静态 HTML，不访问网络、不执行页面脚本。

## 行为准则

讨论对事不对人；不接受人身攻击、歧视、骚扰或泄露他人隐私。维护者可以删除不当内容并限制参与。

## 作者

- **@烬羽鱼** — 项目发起与维护
