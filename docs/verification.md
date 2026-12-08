# 验收记录（2026-12-08）

环境：Windows，Node.js v24.14.1，Edge headless（`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`）。以下只记录实际跑过的结果；没有跑过的项明确写“未验证”。

## 1. 单测

```text
node --test tests/scoring.test.mjs
# 16 tests, 16 pass, 0 fail
```

覆盖：72 条题量、每维 6 条/2 条反向、5 点标签、0–100 计分、未答处理、证据只取正向题、排序 tie-break、双主设、清晰度边界、一致性、直选/中间提示、组合优先级、场外标签与不计分、文案字段/对称关系/禁用词、12 页分组。

## 2. 构建

```text
node scripts/build.mjs
# 成功，生成 dist/app.js
```

构建使用本机 `bami-test/node_modules/@esbuild/win32-x64/esbuild.exe`；换机器需要安装 `esbuild` 或放入 PATH。

## 3. 浏览器全流程

```text
npm run e2e
# BROWSER E2E PASS
# 结果：浮力系 / 依赖系 / 56%
```

覆盖：

- 封面 → 72 条计分（12 组，每组 6 条）→ 3 道场外 → 结果；
- 上一组返回、答案保留、重新作答；
- 结果页 12 维条、三张 meta、四个读法卡、三个具体时刻、证据 1–3 条、搭子/相克、辅助人设、场外三问、边界声明；
- 1280×900 与 390×844 无横向溢出；
- `file://` 直接打开可完成流程；
- 除 favicon 外的 HTTP 请求无 4xx/5xx，console 无 error；
- 清 localStorage 后可以重新开始。

测试结束清理临时目录时仍偶发 `EPERM` 警告，但不影响 `BROWSER E2E PASS` 与退出码 0；这是 Windows 临时目录清理问题，不是页面逻辑失败。

## 4. 截图与视觉检查

已生成：

- `docs/screenshots/01-landing-desktop.png`
- `docs/screenshots/01c-landing-desktop-dark.png`
- `docs/screenshots/01b-method-desktop.png`
- `docs/screenshots/02-result-desktop.png`
- `docs/screenshots/02b-result-desktop-hero.png`
- `docs/screenshots/02c-result-desktop-dark.png`
- `docs/screenshots/03-landing-mobile.png`
- `docs/screenshots/04-result-mobile.png`
- `docs/screenshots/04b-result-mobile-hero.png`
- `docs/screenshots/04c-result-mobile-dark.png`
- `docs/screenshots/05-offline-result.png`
- `docs/screenshots/06-quiz-desktop.png`
- `docs/screenshots/07-quiz-mobile.png`

实际查看结论：

- 桌面 1280×900 答题页：一屏可读 6 条完整题目；题干 19.5px，量表标签 11.5px，数字圆点 24px，按钮高 62px；没有出现标签挤压或横向滚动。
- 移动 390×844 答题页：一屏可读 4 条完整题目 + 5 点量表；题干 18px，标签 10.5px，按钮高 56px；没有横向滚动。
- 移动端页脚与封面 meta 已改为“72 条自评 + 3 道场外 / 约 7–8 分钟”，不再出现 27 题/24 道。
- 结果页首屏仍以雷达图开场（桌面可接受；移动端“名字→定义→标签→雷达图”的调整已写入 MiniMax 提示词，当前页面尚未改序）。

视觉检查是截图级检查，不是像素级回归测试；没有做真实 iOS Safari / Android Chrome 的跨浏览器矩阵。

## 5. 文案与边界检查

- 页面、README、设计说明中已把旧版“24 道迫选 / 27 题 / 4–6 分钟”改为“72 条五级自评 + 3 道场外 / 7–8 分钟”。
- 结果页保留“没有常模、没有百分位、不是诊断”的边界。
- 没有出现“心理学认证”“准确率 95%”“临床有效”等未经验证的说法。
- `grep` 仍会命中 `research-notes.md` 里的“24 道迫选”“8 次曝光”，那是历史对照，不是当前产品文案；`views.js` 里也保留一段解释“旧版为什么是迫选”，属于方法说明。

## 6. 未验证 / 不能声称

- 没有做 EFA/CFA，不能证明 12 因子结构成立。
- 没有大样本常模、百分位、标准分、人群排名。
- 没有重测信度、内部一致性（α/ω）、测量不变性、效标关联效度。
- 没有临床 cutoff，不能用于诊断、筛选中重度心理问题、择偶决策或招聘。
- 没有做 8–12 人认知访谈；反向题是否被正确理解，需要预试确认。
- 没有在真实 iOS Safari / Android Chrome 上手动走完 72 题。
- 分享卡的 `navigator.share` 成功路径、系统分享面板、剪贴板权限没有在真机验证；失败回退到下载 PNG 的路径已在代码中实现。
- 键盘 1–5、← 返回只做了代码实现与部分自动化检查，没有做完整的人工键盘走查。
- 没有屏幕阅读器（VoiceOver / NVDA）实测。

## 7. 公网部署

- 地址：https://778672151.github.io/twelve-systems/
- 托管：GitHub Pages，仓库 `778672151/twelve-systems`，`main` 分支根目录，HTTPS 强制。
- 2026-12-08 上线后检查：首页 200（2375 bytes）、`assets/css/styles.css` 200（39038 bytes）、`dist/app.js` 200（123122 bytes）。
- 公网冒烟（Playwright + Edge，1280×900、浅色）通过：标题正确、封面渲染、开始按钮 1 个、进入答题、首组 6 条、首题可选中；0 console error、0 HTTP ≥400。
- 截图：`docs/screenshots/08-live-public.png`、`docs/screenshots/09-live-quiz.png`（截图不随仓库发布，`.gitignore` 已排除）。
- 说明：首次用 `networkidle` 等待超时（页面本身已加载），改用 `domcontentloaded` + `.landing` 可见性等待后通过；这是测试等待条件问题，不是页面加载失败。

## 8. 结论

这版可以作为“结构更合理的自我探索工具”交付：72 条独立自评、5 点、每维 6 条、24 条反向、12 页、0–100 分、清晰度/一致性/质量提示、边界声明齐全。它**不是**经过心理测量学验证的量表，不能把“更合理”说成“更准确”或“已认证”。

下一步若要提高“准确性”的证据等级，按 `docs/design.md` 第 9 节做认知访谈、预试、EFA/CFA、信度与重测；在那之前，结果页继续用“画像/倾向”，不用“类型/诊断”。
