# 本地 fork 约定（huyi9531/pi-web · my-pi-web）

本仓库是 pi-web 的个人迭代版，专门用来持续改进我们自己的 pi-web，而不是只做一次性补丁。

- 工作目录：`D:/Development/my-pi-web`
- `origin`：`https://github.com/huyi9531/pi-web.git`（我们的 fork，推送目标）
- `upstream`：`https://github.com/agegr/pi-web.git`（官方仓库，只用来同步）
- 当前基线：`main` = `79eac71` 之后叠加两次 revert 与文档更新；等价于「上游 `b23d997`（v0.26.1 之后的官方提交，已含 PR #2314 粘贴文件修复）+ PR #2410 最终版 `ce27038`（处理详情在右侧 Steps 面板，四轮修复）+ 本地 docs/AGENTS 说明」。
  - 说明：旧 fork main 上的本地 composer 工具条 picker 提交（`951a889`、`3ec6223`，用户已决定放弃自维护补丁、工作台恢复底部 widget）已从 `main` revert 清除，其 `hooks/useAgentSession.ts` 探测会破坏上游单测/e2e；这些提交只留在旧 `D:/Cache/pi-web-steps` 缓存里作历史参考，不在本仓库。
  - `D:/Cache/pi-web-steps` 里的 `5704e95`、`4a3e760`（粘贴/相对提及）其内容已包含在上游 `b23d997`（`f324d2ca`），不属于 fork 独有改动。
- 旧工作目录/构建缓存（仅作参考，不是这个项目的工作区）：
  - `D:/Cache/pi-web-steps`、`D:/Cache/pi-web-steps-pr-submit`、`D:/Cache/pi-web-pr-2314`
  - `D:/Cache/pi-web-official/`（旧构建与 `.next` 备份）、`20261228-pi-web步骤面板/20261228-local-release/`（30141 发布脚本/状态）

## 分支模型

- `main` 是**本地整合分支**：包含我们所有已验收的改动，也是本机部署构建的来源。
- 新功能从 `main` 开 `feat/<主题>` 分支；在分支上提交、验证后 `git merge --no-ff` 合回 `main`。
- `main` 允许为整合上游而 merge upstream，不要 rebase 已推送的 `main`。
- 推送 `origin`（我们自己的 fork）前按全局规则确认；往 `upstream` 提 PR 必须单独授权，且需先核对 `CONTRIBUTING.md` 的 out-of-scope（新主题/皮肤/自定义主题格式目前明确不收，只收现有主题可读性修复）。

### 同步上游

```bash
HTTPS_PROXY=http://127.0.0.1:7897 HTTP_PROXY=http://127.0.0.1:7897 git fetch upstream
git merge upstream/main        # 在 main 上；有冲突按文件职责解决
```

上游很活跃（约 11 次提交/天，2–3 天一个版本）。主题改动要尽量落在新文件里（`app/theme-pack.css`、`lib/theme-pack.ts` 等）和少量调用点，别往 `app/globals.css` / `app/settings.css` / `SettingsPanel.tsx` 堆大量结构，否则每次同步都会冲突。

## 环境与命令（Windows）

- Node v25.2.1（要求 ≥22.19）；npm 11。
- **这个 shell 的 `NODE_ENV=production` 会让 `npm ci` 跳过 devDependencies**（表现为 `@tailwindcss/postcss`、`typescript` 缺失、构建报 `Cannot find module '@tailwindcss/postcss'`）：
  ```bash
  env -u NODE_ENV npm ci --include=dev --no-audit --no-fund
  ```
- 类型检查：`node_modules/.bin/tsc --noEmit`
- Lint：`npm run lint`
- 单测：`npm test`（已知 Windows 既有失败：`components/SettingsPanel.test.mjs` 的 sign-out 正则因 CRLF 不匹配，与本次改动无关；其余应全绿）
- 构建：`env -u NODE_ENV npm run build`（产物 `.next/`）。**不要和 dev server 同时跑 build**；构建/删除 `.next` 后若 `tsc` 报 `.next/types/validator.ts` 缺失，删掉 `tsconfig.tsbuildinfo` 再跑，或先跑 `next typegen`。
- 本地 dev（30141 常被本机安装版占用，开发用别的端口 + 隔离数据目录）：
  ```bash
  env -u NODE_ENV NODE_ENV=development PI_CODING_AGENT_DIR=<临时空目录> PI_WEB_PASSWORD= \
    node_modules/.bin/next dev -H 127.0.0.1 -p 30145
  ```
  `next dev` 可能会重写 `AGENTS.md` 尾部的 `nextjs-agent-rules` / `nextjs-agent-upgrade` 自动块；这是上游已有机制，保持提交进去即可，不要手工删成未跟踪修改。
- `next dev` 默认用 Turbopack；不要回退 `next dev --webpack`（见上游 `AGENTS.md`）。

### 部署到本机 30141

30141 现在跑的是 `D:\nodejs-global\node_modules\@agegr\pi-web`（全局安装版，`.next` 可能已被换成本地构建）。重新部署时：
1. 保留当前 `.next` 备份（`D:/Cache/pi-web-official/backup-*` 的现有做法）。
2. 在本项目 `npm run build` 得到新 `.next`。
3. 停止 30141，把新 `.next` 换入全局包目录（或按现有脚本），启动后检查 `/` 状态与登录保护；失败切回备份。
4. 发布脚本和状态记录沿用 `20261228-pi-web步骤面板/20261228-local-release/`，避免重复造轮子。

## 当前迭代主题

1. **主题系统（下一步，见 `D:/Development/WorkSpace/20261229-pi-web主题评估/report.md`）**
   - 目标是完整主题：界面、代码语法、终端 ANSI、diff/状态、Mermaid 共用一套调色板；先移植 Catppuccin（Latte/Mocha）与 Rosé Pine（Dawn/main）各一对（均 MIT），并修 Light/Zenburn 代码 token 对比度。
   - 上游已关闭新主题/皮肤类 PR（#1204/#1241/#1419/#1585/#1933），所以这是本地 fork 功能，不提上游（除非拆出窄可读性修复）。
2. 历史已完成：步骤面板侧栏（PR #2410，`ce27038`，未合并上游）。旧 composer 工具条 picker 已按用户决定放弃并 revert，不再保留。

## 已知问题与注意

- Git 访问 GitHub 需要代理：`HTTPS_PROXY=http://127.0.0.1:7897`（`gh` 命令不需要）。
- 复制/同步上游时注意 `demo/` 冻结、`site/` 首页别乱动（上游 `AGENTS.md` 有说明）。
- 任何改动先查 `docs/agents/` 里对应主题文件；改 UI 交互/主题/终端/文件预览前尤其要看 `chat-transcript.md`、`client-platform.md`、`settings-ui.md`。
- 不要把 `/api/*`、会话数据、凭证等写进仓库或截图。
