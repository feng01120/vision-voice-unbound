# 政务页面回归样本

这两个文件是公开政务文章页在 2026-11-21 的静态快照，只用于回归测试正文识别、页面结构导航和连读范围。为保证快照可安全打开、测试可复现，已移除 `<script>`、外部样式表、`iframe` 与自动跳转 meta；正文 DOM、容器 class/id、导航、附件链接和页脚保持原样。

| 文件 | 来源 | 覆盖的建站特征 |
| --- | --- | --- |
| `govcn-article-ucap.html` | 中国政府网《响应群众呼声 办好民生实事》<br>https://www.gov.cn/zhengce/202506/content_7027249.htm | `.content` 外层包裹、`.pages_content#UCAP-CONTENT`、`.trs_editor_view`、面包屑、政策导航、联系我们 |
| `sthjt-article-trs.html` | 云南省生态环境厅《关于印发云南省加快补齐医疗机构污水处理设施短板…的通知》<br>https://sthjt.yn.gov.cn/zfxxgk/zcwjhzc/qtwj/202112/t20211230_2672097.html | TRS `/TRS_Editor` 双层容器、内嵌排版 `<style>`、无 `h1` 的标题栏、附件下载链接 |

回归重点：

1. 外层 `.content` 与内层 `#UCAP-CONTENT` 同时命中时，优先选政务专用容器，不把面包屑和推荐位读进正文。
2. `TRS_Editor` 里内嵌的 CSS 不得计入正文长度，也不能被朗读。
3. 真实页面的站点导航、页头、页脚不进入连读队列。
4. 结构导航能列出标题、链接和「联系我们」等便民入口；没有语义标题的页面会从文章标题栏（缺失时再用 `document.title`）补一个“页面”标题入口，仍能用“跳到正文”到达内容。
