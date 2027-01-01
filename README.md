<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/wordmark-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./assets/wordmark-light.svg">
    <img alt="YACut Plugin" src="./assets/wordmark-light.svg" height="54">
  </picture>
</p>

> 面向主流 AI Agent 的 YACut 官方多平台插件、纯 CLI Skill 与本地审片台（Review Deck）

**简体中文** · [English](./README.en.md)

[![CI](https://github.com/chianghuan/YACut-plugin/actions/workflows/ci.yml/badge.svg)](https://github.com/chianghuan/YACut-plugin/actions/workflows/ci.yml)
![Status](https://img.shields.io/badge/status-pre--1.0%20WIP-orange)
![Format](https://img.shields.io/badge/format-agentskills.io%20%7C%20MCP%20App-blue)
![Platforms](https://img.shields.io/badge/platforms-macOS%20%7C%20Windows%20%7C%20Linux-blue)
[![License](https://img.shields.io/badge/license-MIT-informational)](LICENSE)

> [!NOTE]
> 当前处于 **Pre-1.0 活跃开发阶段**：核心纯 CLI Skill、多平台清单与 YACut Review Deck 本地审片台已在 Antigravity、腾讯 WorkBuddy、豆包办公等客户端跑通，但插件与 Skill 结构仍可能演进；`yacut` 预编译二进制包、Homebrew / Scoop 分发以及各官方插件商店上架正在准备中，现阶段需先从 [`YACut-cli`](https://github.com/chianghuan/YACut-cli) 源码编译并将 `yacut` 加入 `PATH`。

**YACut Agent Plugin** 是 **[YACut.CLI](https://github.com/chianghuan/YACut-cli)** 官方维护的宽松许可（`MIT`）AI Agent 插件与技能包装仓。它采用**单一共享 `agentskills.io` 核心技能**（`skills/yacut-editor/SKILL.md`）搭配各平台轻量清单，一仓适配 **Antigravity、Claude Code、Cursor、OpenAI Codex、Gemini CLI、OpenClaw (ClawHub)、腾讯 WorkBuddy / CodeBuddy、豆包办公（Doubao Office）、VS Code GitHub Copilot Agent、Windsurf、字节 Trae IDE、Cline 与 Roo Code**。

---

## 三仓生态与许可边界

YACut 将**底层引擎**、**Agent 工具插件**与**剪辑审美方法论**拆分为三个职责清晰的仓库：

- **[`YACut-cli`](https://github.com/chianghuan/YACut-cli)**（`AGPL-3.0-or-later OR LicenseRef-YACut-Commercial`）：原生 C++20 / GPU 音视频、字幕与着色器剪辑引擎（`yacut` 无头二进制程序）。用户独立安装并配置至 `PATH`。
- **[`YACut-plugin`](https://github.com/chianghuan/YACut-plugin)**（*本仓*，**MIT License**）：多平台插件清单、统一入口 `yacut-editor` 剪辑 Skill（`skills/yacut-editor/SKILL.md`，内置 `references/craft/` 审美与模板库）、YACut Review Deck 审片台 Web UI 与 Antigravity MCP App，以及发布打包与防漂移校验脚本（`external-skills.json` + `scripts/package-release.py`）。**不包含任何引擎源码与预编译二进制文件**。
- **[`YACut-craft`](https://github.com/chianghuan/YACut-craft)**（**MIT License**）：纯 Markdown 剪辑审美护栏、快慢分流导演 SOP 与 6 套行业模板（口播快剪 / 9:16 竖屏混剪 / Vlog 叙事 / 品牌宣传片 / 教程与录屏讲解 / 解说混剪）的上游维护源仓。通过 `sync-plugin.mjs` 与 `external-skills.json` 自动同步内置于 `skills/yacut-editor/references/craft/`（Git 直装与全部 ZIP 发行包开箱自带，无需也不建议单独安装 `YACut-craft`）。
- **安全与隐私边界**：本插件不包含任何远程自动下载执行脚本（`curl | sh`）、不捆绑可执行文件、无遥测上报；Agent 仅在用户指定目录下调用本地 `yacut` 二进制程序处理素材与输出成片。

---

## 各平台快速安装

> **前置条件**：先从 [chianghuan/YACut-cli](https://github.com/chianghuan/YACut-cli) 安装本地 `yacut` 二进制程序并确保已在 `PATH` 中（运行 `yacut doctor --json` 验证）。除 Antigravity 原生 MCP App 外，其余所有客户端均采用**纯 CLI Skill（零 MCP Server、零 Node.js 运行时）**。

| 平台 | 一键安装 / 上传方式 |
| :--- | :--- |
| **通用 CLI（`npx skills`）** *（Claude Code / Cursor / Codex / Copilot / Windsurf / Trae / Cline / Roo Code）* | `npx skills add chianghuan/YACut-plugin` |
| **Claude Code** *（CLI Plugin）* | `/plugin marketplace add chianghuan/YACut-plugin` 然后 `/plugin install yacut-editor@yacut-plugins` |
| **Cursor** *（Plugin / Skill）* | 在 **Settings → Customize → Add Marketplace** 添加 `https://github.com/chianghuan/YACut-plugin` *（或解压 `dist/yacut-editor-common.zip` 至 `~/.cursor/skills/yacut-editor/`）* |
| **OpenAI Codex** *（CLI / 团队市场）* | `codex plugin marketplace add https://github.com/chianghuan/YACut-plugin` *（或解压 `dist/yacut-editor-common.zip` 至 `~/.codex/skills/yacut-editor/` 或 `~/.agents/skills/yacut-editor/`）* |
| **Gemini CLI** | `gemini extensions install https://github.com/chianghuan/YACut-plugin` |
| **OpenClaw / ClawHub** | `openclaw skills install yacut-editor` *（或上架后使用 `clawhub install yacut-editor`；本地可直接解压 `dist/yacut-editor-common.zip` 到工作区 skills 目录）* |
| **腾讯 WorkBuddy** | 客户端内 **技能 → 上传技能** → 上传 `dist/yacut-editor-common.zip` *（或解压至 `~/.workbuddy/skills/yacut-editor/`）* |
| **豆包办公（Doubao Office）** | 客户端内 **添加插件** → 上传 `dist/yacut-editor-doubao.zip` *（纯 CLI 插件包，含 `plugin.json` + `skills/yacut-editor/`，内置 `references/craft/`，零 MCP）* |
| **VS Code GitHub Copilot Agent** | 解压 `dist/yacut-editor-common.zip` 至 `~/.copilot/skills/yacut-editor/` *（或 `.github/skills/yacut-editor/` / `~/.agents/skills/yacut-editor/`）* |
| **Windsurf** | 解压 `dist/yacut-editor-common.zip` 至 `~/.windsurf/skills/yacut-editor/` *（或 `~/.agents/skills/yacut-editor/`）* |
| **字节 Trae IDE** | 解压 `dist/yacut-editor-common.zip` 至 `~/.trae/skills/yacut-editor/` *（或 `~/.agents/skills/yacut-editor/`）* |
| **Cline** | 解压 `dist/yacut-editor-common.zip` 至 `~/.cline/skills/yacut-editor/` *（Windows：`%USERPROFILE%\.cline\skills\yacut-editor\`）* |
| **Roo Code** | 解压 `dist/yacut-editor-common.zip` 至 `~/.roo/skills/yacut-editor/` *（或 `~/.agents/skills/yacut-editor/`）* |
| **Antigravity** *（原生右侧 `aux_pane` MCP App）* | 将 `dist/yacut-editor-antigravity.zip` 解压安装至 `~/.gemini/config/plugins/yacut-editor/` |

---

## 仓库目录结构

```text
YACut-plugin/
├── LICENSE                                  # MIT License（插件包装、Review Deck UI 与 MCP 桥接）
├── README.md                                # 项目总览、多平台安装矩阵、三仓架构与打包说明
├── external-skills.json                     # 打包时自动拉取合并的外部技能源（YACut-craft）
├── plugin.json                              # 通用根插件清单（Antigravity / 豆包办公 / Codex）
├── mcp_config.json                          # Antigravity 专用 MCP App 配置（右侧 aux_pane 审片台）
├── gemini-extension.json                    # Gemini CLI Extensions Gallery 清单
├── .claude-plugin/
│   ├── plugin.json                          # Claude Code 插件清单（零 MCP）
│   └── marketplace.json                     # Claude Code `/plugin marketplace add` 市场索引
├── .cursor-plugin/
│   ├── plugin.json                          # Cursor Marketplace 清单（MIT 合规，零 MCP）
│   └── marketplace.json                     # Cursor Customize / Marketplace 市场索引
├── .codebuddy-plugin/plugin.json            # 腾讯 WorkBuddy / CodeBuddy Agent Plugins 1.0.0 清单（零 MCP）
├── .codex-plugin/plugin.json                # OpenAI Codex 原生插件清单（零 MCP）
├── .agents/plugins/marketplace.json         # OpenAI Codex 与通用 Agent 市场索引
├── ai.workbuddy/assets/icon.svg             # WorkBuddy 插件图标
├── assets/
│   ├── logo.svg                             # 128x128 方形品牌图标
│   ├── wordmark-light.svg                   # 浅色主题字标
│   └── wordmark-dark.svg                    # 深色主题字标
├── rules/
│   ├── AGENTS.md                            # 常驻安全与工作流护栏（Antigravity / Gemini CLI / 通用）
│   └── yacut-editor.mdc                     # Cursor `.mdc` 规则（含 YAML Frontmatter）
├── mcp/                                     # 预构建 Antigravity MCP App 运行时产物
│   ├── mcp-server.cjs                       # 单文件零依赖 stdio MCP Server（仅 Antigravity 使用）
│   └── preview.html                         # 单文件 YACut Review Deck Web UI（Vite 单文件打包）
├── review-deck/                             # YACut Review Deck Web UI 与 Antigravity MCP 桥接源码（TypeScript）
│   ├── ui/                                  # Canvas 渲染、多轨缩略图时间轴、无按钮手势批注、15 语种 i18n、预览设置与离线导出弹窗
│   ├── mcp/                                 # server.ts + daemon_manager.ts + ws_rpc.ts（拉起 `yacut preview-server`）
│   └── scripts/sync-plugin.mjs              # 一键同步至仓库与本地 Antigravity / WorkBuddy / 豆包办公
├── skills/
│   └── yacut-editor/
│       ├── SKILL.md                         # 唯一统一入口 Agent Skill（8 步剪辑流 + 模板路由 + Review Deck 闭环）
│       ├── assets/preview.html              # 供纯 CLI `yacut preview` 使用的单文件审片台前端
│       └── references/
│           ├── craft/                       # 自动同步自 YACut-craft 的剪辑审美、六步导演 SOP 与 6 套行业模板
│           │   ├── aesthetic-guardrails.md
│           │   ├── pacing-and-storyboard.md
│           │   └── templates/
│           ├── draft-v1-cheat-sheet.md      # Draft v1 Schema、L1/L2/L3 边界、坐标系与校验错误速查
│           ├── presets.md                   # 5 档工作流、17 档导出预设、CLI 覆盖参数与 Preflight 兼容矩阵
│           ├── glsl-shaders.md              # 明文 `package.json` GLSL 着色器、多 Pass 与多出口蒙版规范
│           ├── lua-vector.md                # Lua 5.4 四模块矢量 DSL、Skia 画刷与 `CanvasPass` 规范
│           ├── long-form-scale.md           # 长视频/多切片规模化手册（5 分钟分窗 ASR、子 Agent 隔离、确定性组装脚本）
│           ├── recipes.md                   # 按需懒加载 Recipe 路由索引
│           └── recipes/                     # 5 套独立按场景加载的 Edit Script + Draft v1 范例
├── docs/
│   └── skill_parity_audit.md                # CLI/Draft v1/特效一致性审计、Skill 瘦身基线与多模态上下文优化待办
├── examples/
│   └── README.md                            # 可复现审核与评测用例套件（TODO）
└── scripts/
    ├── check-skills.mjs                     # 零依赖 Skill CI 质量门禁（Frontmatter / 体积 / 链接双射 / DRY / Craft 同步）
    ├── package-release.py                   # 跨平台清单校验、外部技能解析与干净 ZIP 打包器
    └── package-release.sh                   # POSIX 封装脚本（转发调用 scripts/package-release.py）
```

---

## YACut Review Deck（本地审片台与批注闭环）

<p>
  <img alt="YACut Review Deck" src="assets/review-deck-screenshot.jpg" width="760">
</p>

本插件内置由本地 `yacut` 引擎驱动的 **YACut Review Deck**（`yacut preview` + `yacut preview-server`）：

- **多轨缩略图时间轴（只读检视与点击批注）**：
  - 由 `yacut preview-server` `ThumbnailService` + `MediaGrabber` 驱动，配备 L1 内存 LRU + L2 磁盘二级缓存（`~/.yacut/thumb_cache/`），与主预览 GPU/音频零争抢；支持视口预取、统一 2D 滚动、播放头边缘钳位/自动滚屏/自动跟随、自适应展开高度与顶部拖拽调节高度（双击恢复默认），最高缩放至 **10ms 细分刻度**；
  - **真音频波形、Track Matte / Guide 轨可视化与舞台悬停包围盒**：音频片段通过 `/api/waveform` 渲染高缩放视口虚拟化对称波形；Guide 轨道与 Track Matte 轨道自动显示 `GUIDE` / `◐` 徽标、右侧内联悬停提示与蒙版来源轨道/特效联动高亮；鼠标悬停时间轴片段时，通过 `get_clip_bounds` 在预览舞台实时叠加旋转 OBB 包围盒与锚点十字线；
  - 支持直接点击时间轴上的**片段（clip）/ 特效（effect）/ 转场（transition）**附着精准定位批注。
- **零按钮直觉画布手势批注**：
  - **左键单击**：在画面上放置带编号的图钉便签；
  - **左键拖拽**：自由套索圈选（自动平滑为闭合 Catmull-Rom 曲线）；
  - **右键拖拽 / `Shift` + 左键拖拽**：框选规整矩形区域。
- **实时预览设置、离线导出弹窗与播放控制**：
  - **实时预览画质切换**：底栏一键切换预览分辨率（原画 / 1080p / 720p / 540p / 360p）与预览帧率（15 / 24 / 30 / 60 fps）；
  - **离线导出弹窗（Export Popover）**：内置 8 档高频交付预设、**一级帧率选择器（含 120 fps）**及编码/封装/画质/字幕模式与**旁挂字幕（SRT / VTT / ASS）**选项（其中 ProRes 影视母版与 `audio_master_wav` 默认 `subtitle.mode = none` + `sidecar_format = srt`），在后台线程执行导出并实时回传进度；
  - **音频与预留工具槽**：内置静音按钮与连续音量滑杆，并在底栏预留画布工具槽位（画幅比例 / 背景 / 封面，后续版本实装）。
- **15 语种国际化与 RTL 支持**：
  - 完整支持 15 种语言（简中 / 繁中 / English / 日本語 / 한국어 / Español / Français / Deutsch / Português / Русский / Italiano / Tiếng Việt / ไทย / Bahasa Indonesia / العربية），含按语种自适应的区域平台预设命名与阿拉伯语 RTL 布局。
- **通用 Agent 零 MCP 纯 CLI 架构，Antigravity 原生 MCP App**：
  - **Antigravity**：通过 `mcp/mcp-server.cjs`（MCP App `ui://yacut/preview.html`）直接嵌入右侧 Side Pane（`aux_pane`），支持点击「马上修改」一键回传批注（`open_preview` / `get_review_notes` / `clear_review_notes`）。
  - **WorkBuddy、豆包办公、Claude Code、Cursor、Codex、Gemini CLI、OpenClaw、Trae、Windsurf、Copilot、Cline 与 Roo Code**：**纯 CLI Skill——零 MCP Server、零 Node.js、零连接器配置**。Agent 直接通过 `yacut preview open <draft.json> --resource-root <dir> --json`、`yacut preview notes --json` 与 `yacut preview clear-notes --json` 完成审片与修改闭环（WorkBuddy 可通过 `present_files([preview_url])` 在右侧结果栏展示）。

### 一键构建、同步与打包

```bash
cd review-deck
npm run release
```

该命令依次执行：

1. `npm run build` — TypeScript 类型检查 + Vite 单文件 `preview.html` + esbuild 单文件 `mcp-server.cjs`；
2. `npm run sync-plugin` — 将 `mcp/` 与 `skills/yacut-editor/`（含从 `../YACut-craft` 或 `YACUT_CRAFT_DIR` 同步的 `references/craft/`）更新至仓库根目录及本地 Antigravity（`~/.gemini/config/plugins/yacut-editor`）、WorkBuddy（`~/.workbuddy/...`）与豆包办公（`~/Doubao/skills/...`）；
3. `npm run package`（`python ../scripts/package-release.py`）— 校验 `skills/yacut-editor/references/craft/` 与 `external-skills.json` 上游 `YACut-craft` 逐字节一致且全部行业模板已挂载至 `SKILL.md`，校验全部 10 份 JSON 清单（断言不存在根 `mcp.json` 且非 Antigravity 清单零 `mcpServers`）与 YAML Frontmatter，在 `dist/` 下生成 3 个命名清晰、无 `__MACOSX` 的跨平台 ZIP 包：
   - `dist/yacut-editor-common.zip`：**通用纯 CLI Skill 包**（`SKILL.md` 在根目录，内置 `references/craft/` 审美与 6 套模板库，零 MCP / 零 Node.js），适用于 **WorkBuddy「上传技能」**、Claude Code、Cursor、Codex、OpenClaw、Trae IDE、Windsurf、VS Code Copilot Agent、Cline、Roo Code；
   - `dist/yacut-editor-doubao.zip`：**豆包办公（Doubao Office）**专用包（「添加插件」直接上传，含 `plugin.json` + `skills/yacut-editor/`，零 MCP / 零 Node.js）；
   - `dist/yacut-editor-antigravity.zip`：**Antigravity** 完整插件包（含 `mcp/mcp-server.cjs` + `mcp_config.json` 原生右侧 `aux_pane` MCP App + `skills/yacut-editor/`）。

---

## 内容与实现进度（TODO）

### 1. 核心 Skill 与参考文档（`skills/yacut-editor/`）
- [x] **`SKILL.md` & `references/craft/`**：完成 8 步统一入口剪辑闭环与内置 `YACut-craft`（双向画幅完整性与 `scale <= 1.8x`、快慢分流与六步导演漏斗、6 套行业模板、主体可读性一票否决及全平台 Review Deck CLI 规范）。
- [x] **`references/draft-v1-cheat-sheet.md`**：完成 Draft v1 Schema 速查表（资产类型、相对 POSIX 路径、三套时间坐标系、L1/L2/L3 边界、富文本 `spans`/局部 `.yafx`、`validate` 错误码速查）。
- [x] **`references/presets.md`、`glsl-shaders.md` & `lua-vector.md`**：补全 5 档 Workflow Preset、17 档 Export Preset、Preflight 兼容矩阵，以及明文 `package.json` GLSL 450 / Lua 5.4 矢量与多 Pass 特效编写规范。
- [x] **`references/recipes.md`、`references/recipes/` & `references/long-form-scale.md`**：拆分按需懒加载的 5 套高频剪辑 Recipe（口播去气口粗剪、9:16 竖屏花字+局部霓虹+SRT、卡点转场混剪、Log IDT 调色、透明视频导出），并补充长视频分窗听译与 `> 25` 切片确定性 Python 组装器手册。
- [x] **`rules/AGENTS.md` & `rules/yacut-editor.mdc`**：精简并定稿常驻安全与工作流护栏规则（含 Cursor `.mdc` 规则）。
- [x] **（联动 `YACut-cli` P0-2）实时内联 Shader 与 Lua 矢量创作流**：已接入明文 `package.json` GLSL/Lua 特效包与 `yacut effect check` 指导（详见 `references/glsl-shaders.md` 与 `references/lua-vector.md`）。
- [x] **`scripts/check-skills.mjs`（`npm run check:skills`）Skill 质量门禁**：自动校验 Frontmatter 安全、`SKILL.md` 体积预算（10.50 KiB）、25/25 参考文档链接双射、跨文件 DRY 重复度与 `YACut-craft` 逐字节同步（`0 error, 0 warning`，详见 [`docs/skill_parity_audit.md`](docs/skill_parity_audit.md)）。
- [ ] **（后续联动 `YACut-cli`）多模态上下文与接触表瘦身**：优化接触表默认分辨率与 JPEG 压缩预算、固化“接触表一次阅读 + 文字时间码复用 + 仅复检受影响时间戳”规范，并将重型素材初筛/ASR/审片进一步下沉至子 Agent 隔离上下文（未完成）。
- [ ] **（后续联动 `YACut-cli` 字幕 Phase 2）外挂 `subtitle` 轨局部特效支持**：在现有整轨全局 `text_style` 基础上，支持对外挂 `.srt` / `.asr.json` 字幕按句/词或关键词声明局部 `spans[]` 与局部 `[start, end)` `.yafx` 特效覆盖（未完成）。

### 2. 前置分发、测试与打包
- [ ] **（当前最高优先级 / Beta 发布）`YACut-cli` 跨平台预编译 Beta 分发**：在 `YACut-cli` 发布首个跨平台预编译 Beta 版（GitHub Releases + Homebrew Tap / Scoop 安装说明），并在本仓补充一键安装指引（未完成）。
- [ ] **`examples/` 审核复现套件**：提供轻量免版权测试素材（或生成脚本）、示例 `draft.json` 与 3 条端到端标准测试 Prompt，供人工审核与自动化评测复现（未完成）。
- [ ] **端到端 Agent 评测**：拿真实任务验证“自然语言 + Skill → 首次 `validate` 通过率 & 成片画质/音画达标率”（未完成）。
- [x] **`scripts/package-release.py` 跨平台打包与防漂移校验**：校验 `references/craft/` 与 `external-skills.json` 上游逐字节同步、校验全部 JSON 清单（含零非 AGY MCP 断言）与 `SKILL.md` / `.mdc` YAML Frontmatter，输出 3 个无 `__MACOSX` 的干净 ZIP 包。
- [ ] **商店视觉展示素材**：补充商店展示截图 / GIF（未完成）。

### 3. 多平台商店接入与发布状态

| 平台 | 清单 / 入口 | 打包与合规状态 | 发布状态 |
| :--- | :--- | :--- | :---: |
| **Agent Skills Standard** (`agentskills.io`) | `skills/yacut-editor/SKILL.md` + `dist/yacut-editor-common.zip` | ✅ 纯 CLI Skill（零 MCP，MIT，支持 `npx skills add`） | 就绪 |
| **Antigravity Plugin** | `plugin.json` + `mcp_config.json` + `mcp/` + `skills/` + `rules/AGENTS.md` | ✅ 端到端验证通过（右侧 `aux_pane` 审片台 + 一键「马上修改」） | 本地就绪；待上架 |
| **Gemini CLI Extensions Gallery** | `gemini-extension.json` + GitHub topic `gemini-cli-extension` | ✅ 清单就绪（v1.0.1，MIT，零 MCP）；待添加 topic 标签 | 🚧 TODO |
| **OpenClaw / ClawHub** | `skills/yacut-editor/`（`clawhub skill publish`） | ✅ 纯 CLI Skill 就绪（MIT）；待安全扫描 | 🚧 TODO |
| **Claude Code Official Directory** | `.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json` | ✅ 清单就绪（v1.0.1，MIT，零 MCP）；待提交 `claude.ai/directory/manage` | 🚧 TODO |
| **Cursor Marketplace** | `.cursor-plugin/plugin.json` + `.cursor-plugin/marketplace.json` + `rules/yacut-editor.mdc` | ✅ 清单与 `.mdc` 规则就绪（v1.0.1，**MIT**，零 MCP）；待人工审核 | 🚧 TODO |
| **OpenAI Codex Plugin Directory** | `plugin.json` + `.codex-plugin/plugin.json` + `.agents/plugins/marketplace.json` | ✅ 清单就绪（v1.0.1，MIT，零 MCP）；待组织/身份认证 | 🚧 TODO |
| **腾讯 WorkBuddy / CodeBuddy** | `dist/yacut-editor-common.zip` / `.codebuddy-plugin/plugin.json` + `skills/` | ✅ 纯 CLI Skill（零 MCP / 零 Node.js）；`yacut preview open` + `present_files` 右侧审片台 | 本地就绪；待提交 `open.workbuddy.cn` |
| **豆包办公（Doubao Office）** | `dist/yacut-editor-doubao.zip` | ✅ 纯 CLI 插件 ZIP（`plugin.json` + `skills/yacut-editor/`，内置 `references/craft/`，零 MCP） | 本地就绪 |
| **VS Code Copilot / Windsurf / Trae / Cline / Roo Code** | `dist/yacut-editor-common.zip` / `npx skills add chianghuan/YACut-plugin` | ✅ 纯 CLI Skill（原生支持 `agentskills.io` `SKILL.md` 自动发现，零 MCP） | 就绪 |
| **纯云端 Agent 平台** *（豆包 App 云端 / 扣子 Coze Store / Dify）* | — | **明确不在规划范围内** — YACut 坚持**本地优先（Local-First）**架构（直接调用本地 `yacut` CLI 处理用户素材），无托管云端渲染后端或远程 MCP Server 计划 | ⛔ Not Planned |

---

## 许可证（MIT License）

Copyright © 2026 **Jiang Huan**. All rights reserved.

- **本插件仓（[`LICENSE`](LICENSE)）**：遵循 **MIT License** 开源，仅包含文本 Skill、参考文档、Review Deck 前端/桥接代码与各平台清单。
- **底层引擎（[`YACut-cli`](https://github.com/chianghuan/YACut-cli)）**：独立托管并采用 **GNU AGPLv3 + 商业授权** 双重许可（`AGPL-3.0-or-later OR LicenseRef-YACut-Commercial`）。

---

## 反馈与联系

- **问题反馈与需求建议**：欢迎提交 [GitHub Issues](https://github.com/chianghuan/YACut-plugin/issues)
- **参与贡献**：项目当前处于 Pre-1.0 快速演进期，建议先通过 Issue 讨论方案后再提交较大规模 PR
- **反馈邮箱**：[jianghuan419@gmail.com](mailto:jianghuan419@gmail.com)
