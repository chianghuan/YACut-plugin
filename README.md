<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/wordmark-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./assets/wordmark-light.svg">
    <img alt="YACut Plugin" src="./assets/wordmark-light.svg" height="54">
  </picture>
</p>

> **Status**: ✅ **Core Skill + YACut Review Deck Ready** — Multi-platform plugin manifests, 7-step pure-CLI Agent Skill (zero MCP, zero Node.js for all general CLI & desktop agents), and the native **YACut Review Deck** MCP App for **Antigravity** are live and verified under the **MIT License**.

**YACut Agent Plugin** is the official, permissive-licensed (`MIT`) AI Agent Skill & Plugin wrapper for **[YACut.CLI](https://github.com/chianghuan/YACut-cli)** — an Agent-Native cross-platform video, audio, subtitle, and GPU shader editing engine.

It uses a **single shared `agentskills.io` skill core** (`skills/yacut-editor/SKILL.md`) paired with lightweight platform manifests so one repository serves **Antigravity, Claude Code, Cursor, OpenAI Codex, Gemini CLI, OpenClaw (ClawHub), Tencent WorkBuddy / CodeBuddy, Doubao Office (豆包办公), VS Code GitHub Copilot Agent, Windsurf, ByteDance Trae IDE, Cline, and Roo Code**.

---

## Quick Install by Platform

> **Prerequisite**: Install the local `yacut` binary from [chianghuan/YACut-cli](https://github.com/chianghuan/YACut-cli) and ensure `yacut` is on `PATH` (`yacut doctor --json`). All non-Antigravity clients run **pure CLI Skill (zero MCP server, zero Node.js runtime)**.

| Platform | One-Line Install / Upload Instructions |
| :--- | :--- |
| **Universal (`npx skills`)** *(Claude Code, Cursor, Codex, Copilot, Windsurf, Trae, Cline, Roo Code)* | `npx skills add chianghuan/YACut-plugin` |
| **Claude Code** *(CLI Plugin)* | `/plugin marketplace add chianghuan/YACut-plugin` then `/plugin install yacut-editor@yacut-plugins` |
| **Cursor** *(Plugin / Skill)* | Add `https://github.com/chianghuan/YACut-plugin` in **Settings → Customize → Add Marketplace** *(or unzip `dist/yacut-editor-common.zip` to `~/.cursor/skills/yacut-editor/`)* |
| **OpenAI Codex** *(CLI / Team Marketplace)* | `codex plugin marketplace add https://github.com/chianghuan/YACut-plugin` *(or unzip `dist/yacut-editor-common.zip` to `~/.codex/skills/yacut-editor/` / `~/.agents/skills/yacut-editor/`)* |
| **Gemini CLI** | `gemini extensions install https://github.com/chianghuan/YACut-plugin` |
| **OpenClaw / ClawHub** | `openclaw skills install yacut-editor` *(or `clawhub install yacut-editor` once published; local: unzip `dist/yacut-editor-common.zip` into workspace skills dir)* |
| **Tencent WorkBuddy** | UI: **技能 → 上传技能** → upload `dist/yacut-editor-common.zip` *(or unpack into `~/.workbuddy/skills/yacut-editor/`)* |
| **Doubao Office (豆包办公)** | UI: **添加插件** → upload `dist/yacut-editor-doubao.zip` *(pure CLI plugin ZIP with `plugin.json` + `skills/yacut-editor/`, zero MCP)* |
| **VS Code GitHub Copilot Agent** | Unzip `dist/yacut-editor-common.zip` to `~/.copilot/skills/yacut-editor/` *(or `.github/skills/yacut-editor/` / `~/.agents/skills/yacut-editor/`)* |
| **Windsurf** | Unzip `dist/yacut-editor-common.zip` to `~/.windsurf/skills/yacut-editor/` *(or `~/.agents/skills/yacut-editor/`)* |
| **Trae IDE** | Unzip `dist/yacut-editor-common.zip` to `~/.trae/skills/yacut-editor/` *(or `~/.agents/skills/yacut-editor/`)* |
| **Cline** | Unzip `dist/yacut-editor-common.zip` to `~/.cline/skills/yacut-editor/` *(Windows: `%USERPROFILE%\.cline\skills\yacut-editor\`)* |
| **Roo Code** | Unzip `dist/yacut-editor-common.zip` to `~/.roo/skills/yacut-editor/` *(or `~/.agents/skills/yacut-editor/`)* |
| **Antigravity** *(Native `aux_pane` MCP App)* | Install `dist/yacut-editor-antigravity.zip` into `~/.gemini/config/plugins/yacut-editor/` |

---

## Three-Repository Architecture & License Separation

YACut separates the **engine**, the **tool plugin**, and the **editorial craft knowledge** into three focused repositories:

- **[`YACut-cli`](https://github.com/chianghuan/YACut-cli)** (`AGPL-3.0-or-later OR LicenseRef-YACut-Commercial`) — The native C++/GPU video, audio, subtitle, and shader editing engine (`yacut` binary). Users install `yacut` independently and keep it on `PATH`.
- **[`YACut-plugin`](https://github.com/chianghuan/YACut-plugin)** (*this repo*, **MIT License**) — Multi-platform plugin manifests, `yacut-editor` tool Skill (`skills/yacut-editor/SKILL.md`), YACut Review Deck web UI & Antigravity MCP App, and release packager (`external-skills.json` + `scripts/package-release.py`). Zero engine source code and zero compiled binaries.
- **[`YACut-craft`](https://github.com/chianghuan/YACut-craft)** (**MIT License**) — Pure-Markdown editorial aesthetics, shot pacing & storyboarding SOP, and industry templates (口播快剪 / 9:16 竖屏混剪 / Vlog 叙事 / 品牌宣传片). Declared in `external-skills.json` and automatically bundled into `dist/` release archives by `scripts/package-release.py` (or installable standalone via `npx skills add chianghuan/YACut-craft`).
- **Security & Privacy Boundary**: This plugin contains no remote auto-install hooks (`curl | sh`), no bundled executables, and no telemetry; agents only invoke the local `yacut` binary on user-specified media and output paths.

---

## Repository Structure

```text
YACut-plugin/
├── LICENSE                                  # MIT License (plugin wrapper, Review Deck UI & MCP bridge)
├── README.md                                # Overview, quick install matrix, 3-repo architecture & packaging
├── external-skills.json                     # External skill sources bundled at package time (YACut-craft)
├── plugin.json                              # Portable root plugin manifest (Antigravity / Doubao / Codex)
├── mcp_config.json                          # Antigravity-only MCP App config (aux_pane Review Deck)
├── gemini-extension.json                    # Gemini CLI Extensions Gallery manifest
├── .claude-plugin/
│   ├── plugin.json                          # Claude Code plugin manifest (zero MCP)
│   └── marketplace.json                     # Claude Code `/plugin marketplace add` catalog
├── .cursor-plugin/
│   ├── plugin.json                          # Cursor Marketplace manifest (MIT-compliant, zero MCP)
│   └── marketplace.json                     # Cursor Customize / Marketplace catalog
├── .codebuddy-plugin/plugin.json            # Tencent WorkBuddy / CodeBuddy Agent Plugins 1.0.0 manifest (zero MCP)
├── .codex-plugin/plugin.json                # OpenAI Codex native plugin manifest (zero MCP)
├── .agents/plugins/marketplace.json         # OpenAI Codex & portable agent catalog
├── ai.workbuddy/assets/icon.svg             # WorkBuddy plugin icon
├── assets/logo.svg                          # 128x128 square SVG icon
├── rules/
│   ├── AGENTS.md                            # Always-on guardrails (Antigravity / Gemini CLI / general)
│   └── yacut-editor.mdc                     # Cursor `.mdc` rule with YAML frontmatter
├── mcp/                                     # Prebuilt Antigravity MCP App runtime bundles
│   ├── mcp-server.cjs                       # Self-contained stdio MCP server (Antigravity only)
│   └── preview.html                         # Single-file YACut Review Deck Web UI (< 500 KiB)
├── review-deck/                             # TypeScript source for YACut Review Deck UI + Antigravity MCP bridge
│   ├── ui/                                  # Canvas renderer, zero-button gestures (pin/lasso/rect), Apply Now
│   ├── mcp/                                 # server.ts + daemon_manager.ts (spawns `yacut preview-server`)
│   └── scripts/sync-plugin.mjs              # One-command sync to repo + local AGY / WorkBuddy / Doubao
├── skills/
│   └── yacut-editor/
│       ├── SKILL.md                         # Core Agent Skill (7-step workflow + Step 6.5 Review Deck loop)
│       ├── assets/preview.html              # Single-file Review Deck Web UI for pure-CLI `yacut preview`
│       └── references/
│           ├── editorial-craft.md           # Aspect-ratio integrity, editorial restraint & visual veto gates
│           ├── draft-v1-cheat-sheet.md      # Draft v1 schema, L1/L2/L3, coordinates & validation error fixes
│           ├── presets-and-effects.md       # 5 Workflows, 17 Presets, preflight rules & .yafx index
│           └── recipes.md                   # 5 validated Edit Script + Draft v1 recipes
├── examples/
│   └── README.md                            # Reproducible reviewer test cases (TODO)
└── scripts/
    ├── package-release.py                   # Cross-platform manifest validator & clean ZIP packager
    └── package-release.sh                   # POSIX wrapper delegating to scripts/package-release.py
```

---

## YACut Review Deck (Live Preview & Annotation Loop)

This plugin ships a unified **YACut Review Deck** powered by the local `yacut` engine (`yacut preview` + `yacut preview-server`):
- **Zero-button direct mouse gestures**:
  - **Left click**: drop a numbered pin sticky note;
  - **Left drag**: freehand lasso (auto-smoothed into a closed Catmull-Rom curve);
  - **Right drag / `Shift` + Left drag**: draw a crisp rectangle region.
- **Zero-MCP CLI architecture for general agents, native MCP App for Antigravity**:
  - **Antigravity**: uses `mcp/mcp-server.cjs` (MCP App `ui://yacut/preview.html`) to render natively inside Antigravity's right Side Pane (`aux_pane`) with one-click 「马上修改」 message injection (`open_preview` / `get_review_notes` / `clear_review_notes`).
  - **WorkBuddy, Doubao Office (豆包办公), Claude Code, Cursor, Codex, Gemini CLI, OpenClaw, Trae, Windsurf, Copilot, Cline & Roo Code**: **Pure Skill — zero MCP Server, zero Node.js, zero connector setup!** Agents control Review Deck directly via `yacut preview open <draft.json> --resource-root <dir> --json`, `yacut preview notes --json`, and `yacut preview clear-notes --json` (WorkBuddy opens `preview_url` in its right results pane via `present_files([preview_url])`).

### One-Command Build, Sync & Package Workflow

```bash
cd review-deck
npm run release
```

This runs:
1. `npm run build` — TypeScript check + Vite single-file `preview.html` + esbuild single-file `mcp-server.cjs`;
2. `npm run sync-plugin` — syncs `mcp/` + `skills/yacut-editor/` (and `skills/yacut-craft/` when `../YACut-craft` or `YACUT_CRAFT_DIR` is present) to repo root and local Antigravity (`~/.gemini/config/plugins/yacut-editor`), WorkBuddy (`~/.workbuddy/...`), and Doubao (`~/Doubao/skills/...`);
3. `npm run package` (`python ../scripts/package-release.py`) — resolves `external-skills.json` (`YACUT_CRAFT_DIR` → `../YACut-craft` → shallow clone into `.cache/external-skills/`), validates all JSON manifests (asserting zero root `mcp.json` and zero `mcpServers` in non-Antigravity manifests), and builds 4 clearly platform-named ZIP bundles under `dist/`:
   - `dist/yacut-editor-common.zip`: **通用纯 CLI Skill 包**（`SKILL.md` 在根目录，内置合并 `references/craft/` 审美与模板库，零 MCP / 零 Node.js），适用于 **WorkBuddy「上传技能」**、Claude Code、Cursor、Codex、OpenClaw、Trae IDE、Windsurf、VS Code Copilot Agent、Cline、Roo Code；
   - `dist/yacut-craft-common.zip`: **独立剪辑审美与模板 Skill 包**（`YACut-craft` `SKILL.md` 在根目录，含审美护栏、拉片节奏 SOP 与 4 套行业模板，零 MCP / 零 Node.js）；
   - `dist/yacut-editor-doubao.zip`: **豆包办公（Doubao Office）**专用包（「添加插件」直接上传，含 `plugin.json` + `skills/yacut-editor/` + `skills/yacut-craft/`，零 MCP / 零 Node.js）；
   - `dist/yacut-editor-antigravity.zip`: **Antigravity** 完整插件包（含 `mcp/mcp-server.cjs` + `mcp_config.json` 原生右侧 `aux_pane` 审片台 + `skills/yacut-editor/` + `skills/yacut-craft/`）。

---

## Content & Implementation Checklist (TODO)

### 1. Core Skill & References (`skills/yacut-editor/`)
- [x] **`SKILL.md` & `references/editorial-craft.md` 完整编写**：完善 7 步标准剪辑闭环与反 AI 塑料感审美护栏（画幅错配三段式构图与缩放上限、克制转场/配色、素材冲突诚实反馈、主体可读性一票否决）。
- [x] **`references/draft-v1-cheat-sheet.md`**：提炼 Draft v1 Schema 速查表（资产类型、相对 POSIX 路径、三套时间坐标系、L1/L2/L3 边界、富文本 `spans`/局部 `.yafx`、`validate` 错误码速查）。
- [x] **`references/presets-and-effects.md`**：补全 5 档 Workflow Preset、17 档 Export Preset、Preflight 兼容矩阵与 5 个官方内置 `.yafx` 特效/转场参数表。
- [x] **`references/recipes.md`**：编写并实测通过 `yacut validate --json`（0 error / 0 warning）的 5 套高频剪辑 Recipe（口播去气口粗剪、9:16 竖屏花字+局部霓虹+SRT、卡点转场混剪、Log IDT 调色、透明视频导出），均附 Edit Script 对照。
- [x] **`rules/AGENTS.md` & `rules/yacut-editor.mdc`**：精简并定稿常驻安全与工作流护栏规则（含 Cursor `.mdc` 规则）。
- [ ] **（后续联动 `YACut-cli` P0-2）实时内联 Shader 创作流**：接入 `inline_effect`（GLSL 450 运行时编译）与 `yacut effect check` / `yacut effect pack` 指导（未完成）。

### 2. Prerequisites, Testing & Packaging
- [ ] **`YACut-cli` CLI 便捷安装分发**：在 `YACut-cli` 补齐 GitHub Releases 跨平台预编译包 + Homebrew Tap / Scoop 安装说明，并在本仓 README 补充完整安装文档（未完成）。
- [ ] **`examples/` 审核复现套件**：提供轻量免版权测试素材（或生成脚本）、示例 `draft.json` 与 3 条端到端标准测试 Prompt，供人工审核与自动化评测复现（未完成）。
- [ ] **端到端 Agent 评测**：拿真实任务验证“自然语言 + Skill → 首次 `validate` 通过率 & 成片画质/音画达标率”（未完成）。
- [x] **`scripts/package-release.py` 跨平台打包与校验**：校验全部 JSON manifest（含零非 AGY MCP 断言）与 `SKILL.md` / `.mdc` YAML Frontmatter，输出 3 个无 `__MACOSX` 的干净 ZIP 包。
- [ ] **视觉资产优化**：完善 `assets/logo.svg` 及商店展示截图/GIF（当前为占位 SVG）。

### 3. Multi-Platform Marketplace Admission & Publishing Status

| Platform | Manifest / Entry | Packaging & Compliance Status | Publishing Status |
| :--- | :--- | :--- | :---: |
| **Agent Skills Standard** (`agentskills.io`) | `skills/yacut-editor/SKILL.md` + `dist/yacut-editor-common.zip` | ✅ Pure CLI Skill (zero MCP, MIT, `npx skills add` ready) | Ready |
| **Antigravity Plugin** | `plugin.json` + `mcp_config.json` + `mcp/` + `skills/` + `rules/AGENTS.md` | ✅ Verified end-to-end (right `aux_pane` Review Deck + direct 「马上修改」) | Local ready; Marketplace pending |
| **Gemini CLI Extensions Gallery** | `gemini-extension.json` + GitHub topic `gemini-cli-extension` | ✅ Manifest ready (v1.0.1, MIT, zero MCP); topic tag pending | 🚧 TODO |
| **OpenClaw / ClawHub** | `skills/yacut-editor/` (`clawhub skill publish`) | ✅ Pure CLI Skill ready (MIT); security scan pending | 🚧 TODO |
| **Claude Code Official Directory** | `.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json` | ✅ Manifests ready (v1.0.1, MIT, zero MCP); portal submission (`claude.ai/directory/manage`) pending | 🚧 TODO |
| **Cursor Marketplace** | `.cursor-plugin/plugin.json` + `.cursor-plugin/marketplace.json` + `rules/yacut-editor.mdc` | ✅ Manifests & `.mdc` rule ready (v1.0.1, **MIT**, zero MCP); manual review (`cursor.com/marketplace/publish`) pending | 🚧 TODO |
| **OpenAI Codex Plugin Directory** | `plugin.json` + `.codex-plugin/plugin.json` + `.agents/plugins/marketplace.json` | ✅ Manifests ready (v1.0.1, MIT, zero MCP); org/identity verification pending | 🚧 TODO |
| **Tencent WorkBuddy / CodeBuddy** | `dist/yacut-editor-common.zip` / `.codebuddy-plugin/plugin.json` + `skills/` | ✅ Pure CLI Skill (zero MCP / zero Node.js); `yacut preview open` + `present_files` right-pane Review Deck | Local ready; `open.workbuddy.cn` pending |
| **Doubao Office (豆包办公)** | `dist/yacut-editor-doubao.zip` | ✅ Pure CLI Plugin ZIP (`plugin.json` + `skills/yacut-editor/`, zero MCP / zero Node.js) | Local ready |
| **VS Code Copilot / Windsurf / Trae / Cline / Roo Code** | `dist/yacut-editor-common.zip` / `npx skills add chianghuan/YACut-plugin` | ✅ Pure CLI Skill (`agentskills.io` `SKILL.md` native discovery, zero MCP) | Ready |
| **Pure-Cloud Agent Platforms** *(Doubao App Cloud / Coze Store / Dify)* | — | **Explicitly Out of Scope** — YACut is strictly **local-first** (invokes local `yacut` CLI directly on user media); no hosted cloud rendering backend or remote MCP server is planned | ⛔ Not Planned |
