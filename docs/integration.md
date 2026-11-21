# 站点接入指南

本文面向**站点开发 / 内容方**：如何引入 inclusive-layer，以及为了让朗读、字幕、读屏更准确，页面需要配合哪些标注。

## 1. 引入资源

建议 CSS 在前、脚本在 body 底部：

```html
<head>
  <link rel="stylesheet" href="/assets/inclusive-layer/inclusive-layer.css">
</head>
<body>
  <button type="button" id="a11yToggle">无障碍浏览</button>
  <!-- 页面内容 -->
  <script src="/assets/inclusive-layer/inclusive-layer.js"></script>
</body>
```

- 若页面已有入口按钮，把选择器写入配置 `entrySelector` 即可复用。
- 没有入口按钮时，插件自动在右下角生成悬浮入口。
- 脚本引入后自动初始化；如需覆盖默认配置，在引入脚本前设置 `window.InclusiveLayerConfig`。

## 2. 页面标注规范

工具条无法准确猜测图片、图标按钮、非语义标签的含义，需要内容方补全标注：

| 场景 | 标注方式 | 示例 |
| --- | --- | --- |
| 图片 | `alt` 描述内容；纯装饰图留空 `alt=""` | `<img src="map.png" alt="校区平面示意图">` |
| 图标按钮 | `aria-label` 或 `title` | `<button aria-label="搜索">🔍</button>` |
| 无语义容器 | `role` + `title` 标注真实角色 | `<div role="button" title="提交表单">提交</div>` |
| 链接 / 按钮 | 文本可读，避免“点击这里” | `<a href="...">查看无障碍声明（新窗口）</a>` |
| 表单 | `label` 关联控件 | `<label for="name">姓名</label><input id="name">` |

## 3. 可被插件识别的约定

| 标记 | 作用 |
| --- | --- |
| `.a11y-hide` | 朗读 / 字幕流程中统一隐藏的模块（如广告、侧栏推荐） |
| `data-a11y-ignore` | 跳过该节点及其子树（如重复装饰、代码示例） |
| `.a11y-decor` / `[data-a11y-decor]` | 纯文本阅读模式下隐藏的装饰节点 |
| `.a11y-long-text` | 标记大段文本区域，后续版本可按句切分朗读（预留约定） |

## 4. 常见接入问题

**Q：引入后面板打不开？**
检查浏览器控制台是否脚本报错；确认 CSS 与 JS 路径一致；`entrySelector` 选择器是否命中了不存在的元素。

**Q：朗读跳过了某段文字？**
该节点可能命中了忽略规则（`.a11y-hide` / `data-a11y-ignore`），或元素不可见（`display:none`、宽高为 0）。请检查元素标注与可见性。

**Q：放大后布局错位？**
多为站点使用了固定高度、绝对定位或 px 硬编码尺寸。建议内容区使用相对单位（rem / 百分比 / `clamp()`），并在 200% 缩放下自测。

**Q：字幕没有声音转文字？**
先确认：浏览器是否支持 Web Speech（见 [asr-guide.md](asr-guide.md) 兼容表）；麦克风权限是否已授予；识别是否需要联网。需要离线字幕请接入本地 ASR Provider。

**Q：能否在单页应用（SPA）中使用？**
可以。路由切换后如需重新扫描朗读队列，下次点击「连读」时会重新收集当前 DOM；实例无需重建。若切换语言，调用 `InclusiveLayer.init({ lang })` 重建实例即可。

## 5. 上线前自测清单

- [ ] 键盘只靠 Tab / 方向键 / Enter / Esc 可操作工具条全部功能。
- [ ] 放大到 200% 后无横向滚动、无内容被裁切。
- [ ] 图片均有 `alt`，图标按钮有可读标签。
- [ ] 高对比主题下文字与背景对比可读。
- [ ] 朗读顺序符合页面阅读逻辑，重复 / 无关内容已标注忽略。
- [ ] 在目标用户常用的浏览器上验证字幕与 TTS 表现。
