# 十二系 · 情感投入测评

72 条五级自评 + 3 道场外题，生成一张十二维情感投入画像：一个主人设、一个辅助人设、三个隐藏组合。

它不测「你是什么型的人」，也不做人群排名。没有常模、没有百分位、没有信度效度声明，不构成心理诊断或咨询建议。

## 在线地址

https://778672151.github.io/twelve-systems/

托管在 GitHub Pages；页面是纯静态文件，答案仍然只存在访客自己的浏览器。

## 本地运行

需要 Node.js 22+（`npm run e2e` 使用全局 `WebSocket`；只浏览页面不需要 Node）。

```bash
npm run serve
# http://127.0.0.1:4173
```

也可以直接双击 `index.html`（`file://`）离线作答；分享卡下载、剪贴板在 `file://` 下受浏览器安全策略限制，建议用本地服务器。

## 命令

```bash
npm run build    # 把 assets/js/app.js 打包成 dist/app.js
npm test         # 16 条计分/结构/文案边界单测
npm run e2e      # Edge headless 全流程 + 390px + file:// 验收 + 截图
npm run verify   # build + test + e2e
```

`npm run build` 优先使用本机 `bami-test/node_modules/@esbuild/win32-x64/esbuild.exe`；换机器时安装 `esbuild` 或把它放进 PATH。

## 量表结构

- 12 个维度，每维 6 条，共 72 条计分题；每维 4 条正向、2 条反向，共 24 条反向题。
- 5 点符合度：完全不像我 / 不太像我 / 说不好 / 比较像我 / 非常像我。
- 每页 6 条，尽量覆盖 6 个不同维度；12 页完成，加 3 道不计分场外题，共 15 步。
- 题目不出现维度名；反向题按 `6 − 原分` 计入。
- 最后 3 道场外题不计分，只决定结果页的「此时状态 / 天气 / 想要的动作」。

## 怎么算

- 维度分 = `((6 条键控均值 − 1) / 4) × 100`，范围 0–100。
- 主人设 = 分数最高的维度；辅助人设 = 第二高。前二差 ≤ 5 时标记「双主设」。
- 清晰度 = 最高分相对十二维平均分的集中程度，0–100；只描述这次答案的集中程度，不是准确率。
- 作答一致性 = 每维两条反向题分别与同维正向题均值比较，换算成 0–100；是作答提示，不是信度。
- 质量提示：整列同选 ≥ 80% 提示「直选」；中间选项 ≥ 60% 提示「中间选项偏多」。只建议重测，不判定无效。
- 两个维度同时 ≥ 75 才触发隐藏组合；优先级写在 `assets/js/core/scoring.js`。

计分是纯函数：`computeScores`、`rankDims`、`clarityOf`、`consistencyOf`、`responseQuality`、`comboOf`、`buildResult` 都不读 DOM、不读时间、不随机。

## 目录

```text
index.html
assets/css/styles.css
assets/js/app.js                 路由、分组答题流程、结果渲染、分享动作
assets/js/core/scoring.js        分数、排名、清晰度、一致性、组合、结果对象
assets/js/core/storage.js        localStorage 进度/结果（v2）
assets/js/core/audio.js          WebAudio 轻音效（默认关闭）
assets/js/data/dims.js           12 套维度文案与配色
assets/js/data/questions.js      72 条计分题 + 3 道场外题 + 12 页分组
assets/js/ui/views.js            首页/答题/结果/方法页
assets/js/ui/art.js              封面柱状图、雷达轨道、印章
assets/js/ui/share.js            分享卡 Canvas 与文本
assets/js/ui/dom.js              轻量 DOM 构造器
dist/app.js                      构建产物，页面直接引用
scripts/build.mjs
scripts/serve.mjs
tests/scoring.test.mjs           16 条计分/结构测试
tests/browser.e2e.mjs            Edge CDP 全流程验收
docs/design.md                   设计说明
docs/research-notes.md           研究依据与准确性边界
docs/minimax-frontend-prompt.md  前端修复提示词
docs/verification.md             实测记录
docs/screenshots/                验收截图
```

## 隐私

所有答案、进度、结果只存在当前浏览器的 `localStorage`，不上传服务器；页面不发统计请求，字体不外链。清空站点数据或换设备，结果不会保留。

## 边界

这是描述性自我报告 + 娱乐向画像，不是临床、招聘、婚恋匹配或教育分流工具。它没有做过量表信度/效度验证，也不应该被当作「依恋类型确诊」或「你适合什么样的人」的断言。结果页的每个系都有长处、代价和误读，不把任何一系写成更高级。

研究依据、改版理由和“准确性”能说到什么程度，见 [docs/research-notes.md](docs/research-notes.md)。验收环境、实际输出和未验证项见 [docs/verification.md](docs/verification.md)。
