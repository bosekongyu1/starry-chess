# 推送日清单（星夜弈 / Starry Chess）

> 目标：一次推完，Pages 能打开，README 上的图和视频都能显示。
> 现状：仓库在 `/workspace/project`，本轮收尾已改在工作区（提交前跑一遍本清单）。

## 0. 前置检查（只读，不动仓库）

```bash
cd /workspace/project
git status --porcelain          # 预期：M README.md src/app.js src/ui.js src/scene3d.js + 未跟踪的 docs/verify tools/*
git log -1 --oneline            # 预期：e9b61a0
node tools/verify-fixes.cjs     # 预期：14/14 PASS
node tools/test-i18n.mjs        # 预期：10 语 × 124 键 ALL PASS
node tools/verify-closeout.cjs  # 预期：18 条全 PASS（语言 / 摘星 / 求和 / 悔棋入口 / 夜 4）
ls -l docs/demo.mp4 docs/demo-*.gif docs/screenshots/
```

## 1. 全文件清点（推送前逐项确认在仓库里）

| 路径 | 用途 | 检查点 |
| --- | --- | --- |
| `index.html` | 唯一入口 | 里面引的 `src/*.js` 全在 |
| `src/app.js` `ui.js` `scene3d.js` `rules.js` `ai.js` `fx.js` `run.js` `lessons.js` `plat-browser.js` `plat-wx.js` `wx-adapter.js` | 代码 | 无 `console.log` 调试残留 |
| `vendor/three.module.min.js` | vendored three.js r160 | 存在（不依赖 CDN） |
| `audio/*.mp3` | move / capture / captureBig / combo / slam / win / night / **check** | **`audio/check.mp3` 必须在**（16849a0 引入，漏了就没有将军音） |
| `docs/demo.mp4` | 演示片（新增） | ≤ 90s，能播放 |
| `docs/demo.gif` | README 首屏动图 | 首帧不是黑屏（分章 gif 不进仓库，用 `tools/make-demo.py` 现生成） |
| `docs/screenshots/*.png` | README 用 | 与本轮版本一致（重截） |
| `docs/verify/*.png` + `flows.jsonl` + `closeout.jsonl` + `README.md` | 测试证据与索引 | 一起推（回答评审用），每流程一张代表图 |
| `docs/facts-before-after.md` | 赛前/赛中切分 | 新增 |
| `LICENSE`（MIT）`README.md` | 开源门面 | MIT 年份与作者正确 |
| `tools/*.cjs` `tools/*.mjs` | 截图/录制/测试/模拟器 | 每个都能 `node` 直接跑 |
| `.gitignore` | 忽略 node_modules 等 | 不误伤 `audio/` `docs/` |

快速核对文件一个不少：

```bash
git ls-files | wc -l                         # 记录基线数字
find audio docs tools -type f | sort         # 肉眼扫一遍
du -sh docs                                  # 体积（Pages 仓库 < 100MB/文件 100MB 以内）
```

## 2. 提交与推送

```bash
cd /workspace/project
git add -A
git commit -m "修复：战役进度落盘、认输入口、黑子远景对比度、落点圆点与容错、首页误触；补齐逐帧测试与演示片"
git push origin HEAD:main
```

**令牌权限（这一步最常卡）**：细粒度 PAT 必须带

- `Contents: Read and write` ← 推送**缺这个会 403**
- `Metadata: Read`（细粒度令牌自动带）
- 若是经典 PAT：勾 `repo`

403 时按返回体判断缺哪一项，**不要换 token 猜**：

```bash
git push origin HEAD:main 2>&1 | tail -5
# remote: Permission to <owner>/<repo>.git denied → Contents 没有 write
# 401 Bad credentials → token 过期或被撤销
```

## 3. 推送后实测 Pages（不要看构建日志就宣布成功）

```bash
# 仓库 Pages 设置：Settings → Pages → Source: Deploy from a branch (main / root)
gh api repos/<owner>/<repo>/pages --jq '.status,.html_url'      # 预期 built
curl -sI https://<owner>.github.io/<repo>/ | head -3            # 预期 200
curl -s https://<owner>.github.io/<repo>/ | grep -o '<title>[^<]*'  # 预期 Starry Chess
curl -sI https://<owner>.github.io/<repo>/docs/demo.mp4 | head -3    # 视频 200 + video/mp4
curl -sI https://<owner>.github.io/<repo>/audio/check.mp3 | head -3  # 音频 200（大小写敏感）
```

再在**浏览器**里过一遍（不是只 curl）：

1. 打开 Pages 首页 → 星空在动、点「开局」能进对局。
2. 手机上打开同一地址 → 竖屏棋盘不切边、点棋子能选中。
3. 打开 README 渲染页 → 截图、`docs/demo.gif` 都显示（不是裂图）。
4. 关掉声音再开一次 → BGM 与音效都正常（Pages 是 https，音频不会被拦截）。

## 4. 常见坑

- **大小写**：`audio/check.mp3` 在 Linux 上区分大小写，代码里写 `check.mp3` 就不能叫 `Check.mp3`。
- **Pages 延迟**：第一次发布 1–3 分钟；推送后立刻 404 属正常，等一轮再测。
- **缓存**：改了 `app.js` 但页面没变 → 强制刷新或用 `?v=2` 打开，确认不是缓存问题。
- **LFS**：视频若 > 100MB 必须走 Git LFS；本片目标 < 10MB，不会触发。
- **未提交就推送**：先 `git status` 确认工作区干净，别把调试脚本的临时产物（`/tmp/demo/`）带进来。

## 5. 收尾记录（推送完填）

```
推送 commit：
Pages URL：
实测时间：
首页 / 对局 / 战役 / 教程 四项截图：
遗留问题：
```
