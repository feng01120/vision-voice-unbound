# 缺陷清理记录（0.2：3 轮 × 10 项 + 4 项追加；0.3：5 项）

方法：每轮按不同风险面各查 10 项，先写可复现证据，再定位根因、修复、验证。不是“列一堆可能的问题”，
每条都对应一次真实改动。0.2 共 34 项；0.3 在正文/结构/词级高亮落地时又记录 5 项。

验证命令：

```bash
node scripts/build.js && node --test tests/unit.test.js
python -m unittest discover -s server -p "test_*.py"
node tests/sherpa-mock.test.mjs
IL_MODEL_DIR=... node tests/sherpa-real.test.mjs
node tests/e2e.test.mjs
```

最终结果：jsdom **33/33**、服务端 **6/6**、mock WS 通过、真实 14M 模型通过、Edge E2E 通过。
扩展链路（offscreen/tabCapture）目前以代码审查为主，未纳入自动化。

---

## 第一轮：基础与交互（1–10）

检查面：配置生命周期、Shadow DOM、面板渲染、i18n、持久化、分享链接。

| # | 证据 | 根因 | 修复 | 验证 |
| --- | --- | --- | --- | --- |
| 1 | 改主题后点复位，主题回到“上一次的值”而不是默认 | `config.resolve` 把 `DEFAULTS` 的子对象直接引用进运行时配置，修改反向污染默认值 | `deepMerge` 递归深拷贝；`deepFreeze(DEFAULTS)` | 预设复位、重置、销毁三项单测 |
| 2 | 打开面板渲染字幕区时 `this.c.registry` 为 undefined，面板构建中断 | registry 只传给 Captions 构造器，没挂到 `ctx` | 控制器创建后补 `ctx.registry = registry` | 面板开合、字幕区渲染单测 |
| 3 | 面板未打开时启动字幕，报 `appendChild of null` | `_renderFinal/_renderInterim` 默认 `_list` 已存在 | 渲染前惰性 `attach()` | 字幕临时/落定、E2E 字幕 DOM |
| 4 | `setPreset('none')` / `reset()` 后主题类与缩放仍残留 | 与 #1 同源：默认值被污染，复位读到的不是原始默认 | 同 #1；复位后重建视觉状态 | 预设套用与复位单测 |
| 5 | 中文包加载完成，实例总线的 `zh:ready` 从不触发 | 包尾判断 `IL.bus && IL._instance`，而 `IL.bus` 根本不存在 | 改为 `IL._instance.ctx.bus.emit`，并额外派发 `window` CustomEvent | 中文包加载事件单测（总线 + window 各 1 次） |
| 6 | `IL.init` 里 `explicitInit` 赋值后从未读取 | 重构残留死代码 | 删除变量与分支 | `node --check`、初始化单测 |
| 7 | `toolbar.resetAll` 里 `this.c.reader._voices = this.c.reader._voices || []` 永不生效 | reader 没有 `_voices` 字段，兜底是空操作 | 删除；语音列表统一从 `reader.voices()` 取 | 语音列表与复位单测 |
| 8 | 中文包 8 秒超时后再次触发加载，脚本可能执行两次 | 超时只 `reject`，未移除 `<script>`、未清监听与 timer | `done` 守卫；超时清 timer、移除节点、置空 onload/onerror | 代码审查；重复加载路径不再注册第二个脚本 |
| 9 | 打开 `#il=caps:1` 分享链接，页面无用户手势就弹麦克风权限 | hash 直接调用 `startCaptions()` | 扩展桥可直接启动；其他 Provider 只在 `permissions.query` 为 `granted` 时启动，否则只开面板并 toast | “未授权麦克风时只打开面板”单测 |
| 10 | 扩展先开始采集、页面后点开始时，第一条 `state` 消息被丢弃 | `_handleMessage` 在 `!running` 时对所有消息直接 return | `state` 永远处理；文本事件仍要求 running | 扩展桥状态单测 |

---

## 第二轮：音频、协议与服务端（11–20）

检查面：PCM 采集、WebSocket 握手、模型加载、失败释放、服务端安全、扩展启动。

| # | 证据 | 根因 | 修复 | 验证 |
| --- | --- | --- | --- | --- |
| 11 | 连续同时间戳的字幕导出 SRT，出现 `00:00:00 --> 00:00:00` | `to` 直接取下一句时间，相同则 0 时长 | `to <= from` 时强制 `from + 1000`；VTT 同规则 | SRT/VTT 合法时长单测 |
| 12 | 音频节点启动失败后，麦克风指示灯仍亮 | 失败分支只 `emit error`，没有停 `getUserMedia` 的 track | 失败路径统一 `_stopCapture()`；`stop()` 兜底停 track | 代码审查；E2E 正常路径释放无残留 |
| 13 | Node WebSocket 客户端连服务端始终 non-101 | 握手把 `Upgrade` 检查写在 request line 上，而它在 headers 里 | 改为从 headers 读取 `Upgrade`/`Connection` | mock WS 集成握手成功、ready 正常 |
| 14 | 官方 14M 模型目录加载失败，提示找不到 encoder | 文件名带 `epoch-99-avg-1` 前缀，代码按精确名找 | `_pick` 改前缀 + 后缀匹配，优先 int8 | 真实模型集成 final=1、文本正确 |
| 15 | 发送 `stop` 后最后一句 speaker 为空 / None | 音频结尾无静音，端点未触发，`stop()` 硬编码 None | 落定句复用 `_speaker_for_segment()` | 真实模型测试 speaker="1"；mock 说话人 1/2 |
| 16 | 任意网页都能连本机 8765 并推音频 | 服务端接受任意 `Origin` | 默认白名单（空 Origin、扩展、localhost/127.0.0.1），`--allow-origin` 追加；拒绝后 `origin-not-allowed` + 1008 | 服务端 Origin 3 项单测（本机/扩展放行，远程站点拒绝） |
| 17 | 说话人编号出现第 7、8 种，前端颜色不够用 | 聚类只新建质心，没有上限 | `SpeakerTracker(max_speakers=6)`，超出归最近质心 | 服务端“上限 6 人”单测 |
| 18 | 扩展重复加载/重复注入后字幕出现两遍 | content script 每次注入都注册一套监听 | `window.__IL_CONTENT_READY__` 幂等守卫 | 代码审查；重复注入只保留一套监听 |
| 19 | 页面注入失败仍启动 offscreen，用户看到“ON”但没有字幕 | `startForTab` 没检查注入/boot 结果 | 注入与 boot 失败抛错；外层 catch 关闭 offscreen、badge 置 `!` | 代码审查；受限页面应显示 `!`（未自动化） |
| 20 | 服务端不回 `ready` 时，offscreen 静默等，用户以为坏了 | 没有握手超时 | 5 秒 `ready` 超时，报 `extension-not-ready` 并 `stop(true)` | 代码审查；错端口/无服务场景提示明确（未自动化） |

---

## 第三轮：稳定性、可访问性与使用体验（21–30）

检查面：停止时序、Provider 切换、并发限制、扩展设置、减少动效、控件状态、审计误报。

| # | 证据 | 根因 | 修复 | 验证 |
| --- | --- | --- | --- | --- |
| 21 | 点停止后最后一句 final 偶尔丢失 | `stop()` 立即 `ws.close()`，服务端最后一句还在路上 | `closeWs(ws, 300)` 延迟关闭，先让 final 到达 | 代码审查；mock 协议 final 正常 |
| 22 | 页面已用 web-speech 时点扩展，仍走麦克风、字幕不出现 | 扩展 boot 只注入，不改页面 captions 配置 | boot 强制 `provider='extension'`、`audioSource='external'`；在跑其他 Provider 先 `stopCaptions()` | 代码审查（扩展链路未自动化） |
| 23 | 扩展桥只认 `{state:'running'}`，后台发 `{running:true}` 时状态不更新 | 消息形态没统一 | `state` 消息同时支持 `data.state` 与 `data.running` | 扩展桥单测（running:true 形态） |
| 24 | 多个慢客户端连接时 accept/广播被阻塞 | 无连接上限，广播同步写 socket | 最大 32 连接；每连接有界队列；广播只入队 | 代码审查；服务端单测不受影响 |
| 25 | 客户端可发超大文本帧打爆内存 | 只处理 JSON，没有长度上限 | `MAX_TEXT` 64 KB；超限回 `message-too-large` 并忽略 | 代码审查 |
| 26 | options 保存后不重测，用户以为配置已生效 | 保存与“测试连接”是两个独立按钮 | 保存成功后自动重跑握手并展示结果 | 代码审查；options 手测（未自动化） |
| 27 | 填 `http://host:8765` 后 WS 永远连不上 | 地址未归一化，`WebSocket` 只接受 `ws://`/`wss://` | 保存前归一化；非法协议直接提示 | 代码审查；options 手测 |
| 28 | 开启“暂停动画”后，减少动效用户不知道发生了什么 | 只改 CSS，没有说明 | 面板补说明与 `aria-live` 提示；`prefers-reduced-motion` 下默认减少过渡 | 代码审查 |
| 29 | Provider 下拉列出 web-speech/extension，当前浏览器不支持也能选，选了没反应 | 下拉项没有 `disabled` 状态 | 按 `supported()` 禁用并标注“（当前浏览器不可用）”；保留 auto | 代码审查；E2E 页面面板可正常渲染 |
| 30 | 审计把 `aria-hidden` / 装饰节点里的图片、控件误报；朗读也会读隐藏内容；同句重复 | `push()` 与朗读收集没有统一过滤；`data-a11y-ignore` 只查元素自身不查祖先；字幕没有时间去重 | `IL.dom.isIgnored()` 统一用 `closest()` 覆盖 `aria-hidden` / `data-a11y-ignore` / `.a11y-hide` 祖先；审计、朗读统一过滤；同文同人 1.5 秒去重；sherpa 重连只提示一次 | 审计跳过 `aria-hidden`/`data-a11y-ignore` 子树单测；去重/重连为代码审查 |

---

## 追加回归（31–34）

第 3 轮结束后按“更方便/更稳定”复查又发现 4 项，一并修掉。

| # | 证据 | 根因 | 修复 | 验证 |
| --- | --- | --- | --- | --- |
| 31 | 配好 `sherpa.url` 后 `provider:'auto'` 仍选浏览器识别，本地离线能力被绕过 | 注册顺序是 web-speech 在前，`resolve('auto')` 取第一个可用 | 注册顺序改为 sherpa → web-speech → extension；扩展 `autoEligible=false` 不参与 auto | 新增 Provider 选择单测（auto 回退与优先本地） |
| 32 | 单独打开“文本间距”，字距/词距/段距仍是 0，没有达到 WCAG 1.4.12 的建议值 | 开关只改 `textSpacing` 布尔，默认间距值为 0，预设才填具体值 | 开启时补下限：行距 ≥1.5（实际 1.6）、字距 0.12em、词距 0.16em、段距 2em；已有更大值保留 | 新增文本间距下限单测（检查注入 CSS） |
| 33 | 分享链接 `#il=transform:pinyin` 打开后要等第一句字幕才提示加载中文包 | hash 只写配置，没有触发预加载 | 初始化时若 transform 非 none，调用 `loadZhPack()`，成功后刷新字幕区 | 代码审查；jsdom 不加载脚本，未自动化 |
| 34 | 打开“文本间距”、链接高亮、隐藏图片等视觉开关后刷新页面，设置又回到默认 | 视觉区两个 toggle 回调只改状态/重渲染，没有调用 `saveConfig()` | 文本间距与通用视觉 toggle 都补 `ctx.saveConfig()` | 代码审查；持久化通用路径已有测试覆盖 |

---

## v0.3.0：正文、结构、词级高亮（35–39）

| # | 证据 | 根因 | 修复 | 验证 |
| --- | --- | --- | --- | --- |
| 35 | 面板一打开就报 `this._buildStructureSection is not a function`，整个工具条不可用 | `render()` 先接线，两个新方法还没实现 | 补齐 `_updateScopeHint` 与 `_buildStructureSection`；结构区在 `IL.structure` 缺失时安全返回空区 | 初始化、面板开合、结构导航单测 |
| 36 | 页面导航只列出 `main`，`header/nav/footer` 地标全被过滤 | 结构扫描复用了朗读的 `IL.dom.isIgnored`，其中 `SKIP_TAGS` 明确跳过 NAV/HEADER/FOOTER | 结构扫描改用独立可见性判断：只排除隐藏、aria-hidden 与插件自身 UI | 结构单测（header/main/footer 地标 ≥2） |
| 37 | 点“跳到标题”有时不聚焦，键盘用户不知道跳到了哪 | 用 `el.focus.length` 判断是否支持参数，函数 arity 不可靠 | 直接 `try focus({preventScroll:true})`，失败再 `focus()`；保留 2.6 秒描边 | 结构跳转单测检查 tabindex 与 outline |
| 38 | 中文长句开词级高亮后整段没有逐词标黄；英文多句 chunk 与原文对不上 | 分句先 `trim()` 再拼接，句间空格/换行丢失，chunk 不再是原文连续片段；`map.text !== source` 直接返回 null | 按正则匹配位置切原文，chunk 保持为原文连续片段；映射改为“offset 命中 chunk 就用，否则在标准化文本里搜 chunk”；允许 innerText/textContent 块级空白差异 | 词级 Range 单测 + chunk 连续性断言（中英）；中文政务长文连读不回归 |
| 39 | 套用 `gov`/`none` 后，朗读音量、字幕字号等仍残留上一个预设；低视力预设开了文本间距但字距/词距/段距为 0 | 预设只覆盖显式键，没有先复位 reader/captions；视觉预设也没走 1.4.12 下限 | 预设对 reader/captions 全组复位再覆盖；`textSpacing` 为真时补足行距/字距/词距/段距下限 | 政务预设单测（含复位）与既有低视力测试 |

---

## 未覆盖 / 仍待验证

- **扩展全链路自动化**：tabCapture、offscreen、service worker 生命周期需要 Chrome 扩展测试框架；当前只有代码审查与手测。
- **移动端实机**：Safari iOS、Firefox Android 的语音/音频行为未做矩阵测试。
- **大模型准确率**：只实测 14M 中文模型；更大模型、中英混说、强噪声未量化。
- **真实读屏**：NVDA/VoiceOver 只做人工抽查建议，未纳入 CI。
- **长时稳定性**：30 分钟以上连续字幕、内存增长、WS 重连风暴未做 soak test。

这些会在后续版本补；当前文档不把“未测”写成“已支持”。
