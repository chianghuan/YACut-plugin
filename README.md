<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/wordmark-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./assets/wordmark-light.svg">
    <img alt="YACut Plugin" src="./assets/wordmark-light.svg" height="54">
  </picture>
</p>

> **Status**: ✅ **Core Skill + YACut Review Deck MCP App Ready** — Multi-platform plugin manifests, 7-step Agent Skill, and the unified **YACut Review Deck** (Web preview shell + stdio MCP bridge) are live and verified on **Antigravity**, **Tencent WorkBuddy**, and **Doubao Office (豆包办公)** under the **MIT License**.

**YACut Agent Plugin** is the official, permissive-licensed (`MIT`) AI Agent Skill & Plugin wrapper for **[YACut.CLI](https://github.com/chianghuan/YACut-cli)** — an Agent-Native cross-platform video, audio, subtitle, and GPU shader editing engine.

It uses a **single shared `agentskills.io` skill core** (`skills/yacut-editor/SKILL.md`) paired with lightweight platform manifests so one repository serves **Antigravity, Claude Code, Cursor, OpenAI Codex, Gemini CLI, OpenClaw (ClawHub), Tencent WorkBuddy / CodeBuddy, and ByteDance Trae IDE**.

---

## License Separation Notice (Important)

- **This Plugin Repository (`YACut-plugin`)**: Licensed under the **MIT License** ([`LICENSE`](LICENSE)). Contains only plain-text `SKILL.md` instructions, references, templates, SVG assets, and plugin manifests — **zero engine source code and zero compiled binaries**.
- **Underlying Engine (`YACut.CLI` / `yacut` binary)**: Hosted separately at [chianghuan/YACut-cli](https://github.com/chianghuan/YACut-cli) and dual-licensed under **`AGPL-3.0-or-later OR LicenseRef-YACut-Commercial`**. Users install the `yacut` CLI binary independently (e.g., via Homebrew / Scoop / GitHub Releases) and keep it on `PATH`.
- **Security & Privacy Boundary**: This plugin contains no remote auto-install hooks (`curl | sh`), no bundled executables, and no telemetry; agents only invoke the local `yacut` binary on user-specified media and output paths.

---

## Repository Structure

```text
YACut-plugin/
├── LICENSE                                  # MIT License (plugin wrapper, Review Deck UI & MCP bridge)
├── README.md                                # Overview, architecture, setup & platform matrix
├── plugin.json                              # Antigravity / portable root plugin manifest
├── mcp_config.json                          # Antigravity MCP server config (aux_pane MCP App)
├── mcp.json                                 # WorkBuddy / Agent Plugins 1.0.0 MCP config (YACUT_MCP_HOST=workbuddy)
├── gemini-extension.json                    # Gemini CLI Extensions Gallery manifest
├── .claude-plugin/plugin.json               # Claude Code official directory manifest
├── .cursor-plugin/plugin.json               # Cursor Marketplace manifest (MIT-compliant)
├── .codebuddy-plugin/plugin.json            # Tencent WorkBuddy / CodeBuddy Agent Plugins 1.0.0 manifest
├── .agents/plugins/marketplace.json         # Local / team OpenAI Codex & portable catalog
├── ai.workbuddy/assets/icon.svg             # WorkBuddy plugin icon
├── assets/logo.svg                          # 128x128 square SVG icon
├── rules/AGENTS.md                          # Always-on guardrails (incl. Review Deck auto-open & note loop)
├── mcp/                                     # Prebuilt zero-dependency runtime bundles (shared across all hosts)
│   ├── mcp-server.cjs                       # Self-contained stdio MCP server (host-aware: AGY / WorkBuddy / Doubao)
│   └── preview.html                         # Single-file YACut Review Deck Web UI (< 500 KiB)
├── web-preview/                             # TypeScript source for YACut Review Deck UI + MCP bridge
│   ├── ui/                                  # Canvas renderer, zero-button gestures (pin/lasso/rect), Apply Now
│   ├── mcp/                                 # server.ts + daemon_manager.ts (spawns `yacut preview-server`)
│   └── scripts/sync-plugin.mjs              # One-command sync to repo + local AGY / WorkBuddy / Doubao
├── skills/
│   └── yacut-editor/
│       ├── SKILL.md                         # Core Agent Skill (7-step workflow + Step 6.5 Review Deck loop)
│       └── references/
│           ├── editorial-craft.md           # Aspect-ratio integrity, editorial restraint & visual veto gates
│           ├── draft-v1-cheat-sheet.md      # Draft v1 schema, L1/L2/L3, coordinates & validation error fixes
│           ├── presets-and-effects.md       # 5 Workflows, 17 Presets, preflight rules & .yafx index
│           └── recipes.md                   # 5 validated Edit Script + Draft v1 recipes
├── examples/
│   └── README.md                            # Reproducible reviewer test cases (TODO)
└── scripts/
    └── package-release.sh                   # Clean ZIP packager (validates manifests, strips __MACOSX/.DS_Store)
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
  - **WorkBuddy, Doubao Office (豆包办公), Claude Code, Cursor & Codex**: **Pure Skill — zero MCP Server, zero Node.js, zero connector setup!** Agents control Review Deck directly via `yacut preview open <draft.json> --resource-root <dir> --json`, `yacut preview notes --json`, and `yacut preview clear-notes --json` (WorkBuddy opens `preview_url` in its right results pane via `present_files([preview_url])`).

### One-Command Build, Sync & Package Workflow

```bash
cd web-preview
npm run release
```

This runs:
1. `npm run build` — TypeScript check + Vite single-file `preview.html` + esbuild single-file `mcp-server.cjs`;
2. `npm run sync-plugin` — syncs `mcp/` + `skills/` to repo root and local Antigravity (`~/.gemini/config/plugins/yacut-editor`), and syncs the **pure CLI Skill** (`SKILL.md` + `references/` + `assets/preview.html`, zero MCP) to local WorkBuddy (`~/.workbuddy/...`) and local Doubao (`~/Doubao/skills/yacut-editor`);
3. `npm run package` (`scripts/package-release.py`) — validates all JSON manifests and builds clean, 100% portable ZIP bundles under `dist/`:
   - `dist/yacut-editor-skill.zip`: **Universal Pure Skill ZIP** (`SKILL.md` at root + `assets/preview.html`, zero MCP, zero Node.js — for WorkBuddy / Doubao「上传技能」, Claude Code, Cursor, Codex);
   - `dist/yacut-editor-doubao-plugin.zip`: **Pure-Skill Plugin ZIP** (`plugin.json` + `skills/yacut-editor/`, no `mcp.json`, zero MCP — for Doubao Office「添加插件」& WorkBuddy);
   - `dist/yacut-editor-plugin.zip`: **Full Antigravity MCP App Plugin ZIP** (includes `mcp/mcp-server.cjs` + `mcp_config.json`).

---

## Content & Implementation Checklist (TODO)

### 1. Core Skill & References (`skills/yacut-editor/`)
- [x] **`SKILL.md` & `references/editorial-craft.md` 完整编写**：完善 7 步标准剪辑闭环与反 AI 塑料感审美护栏（画幅错配三段式构图与缩放上限、克制转场/配色、素材冲突诚实反馈、主体可读性一票否决）。
- [x] **`references/draft-v1-cheat-sheet.md`**：提炼 Draft v1 Schema 速查表（资产类型、相对 POSIX 路径、三套时间坐标系、L1/L2/L3 边界、富文本 `spans`/局部 `.yafx`、`validate` 错误码速查）。
- [x] **`references/presets-and-effects.md`**：补全 5 档 Workflow Preset、17 档 Export Preset、Preflight 兼容矩阵与 5 个官方内置 `.yafx` 特效/转场参数表。
- [x] **`references/recipes.md`**：编写并实测通过 `yacut validate --json`（0 error / 0 warning）的 5 套高频剪辑 Recipe（口播去气口粗剪、9:16 竖屏花字+局部霓虹+SRT、卡点转场混剪、Log IDT 调色、透明视频导出），均附 Edit Script 对照。
- [x] **`rules/AGENTS.md`**：精简并定稿常驻安全与工作流护栏规则。
- [ ] **（后续联动 `YACut-cli` P0-2）实时内联 Shader 创作流**：接入 `inline_effect`（GLSL 450 运行时编译）与 `yacut effect check` / `yacut effect pack` 指导（未完成）。

### 2. Prerequisites, Testing & Packaging
- [ ] **`YACut-cli` CLI 便捷安装分发**：在 `YACut-cli` 补齐 GitHub Releases 跨平台预编译包 + Homebrew Tap / Scoop 安装说明，并在本仓 README 补充完整安装文档（未完成）。
- [ ] **`examples/` 审核复现套件**：提供轻量免版权测试素材（或生成脚本）、示例 `draft.json` 与 3 条端到端标准测试 Prompt，供人工审核与自动化评测复现（未完成）。
- [ ] **端到端 Agent 评测**：拿真实任务验证“自然语言 + Skill → 首次 `validate` 通过率 & 成片画质/音画达标率”（未完成）。
- [ ] **`scripts/package-release.sh` 增强**：增加 `SKILL.md` YAML Frontmatter / 字数 / i18n 校验与 `claude plugin validate` 集成（未完成）。
- [ ] **视觉资产优化**：完善 `assets/logo.svg` 及商店展示截图/GIF（当前为占位 SVG）。

### 3. Multi-Platform Marketplace Admission & Publishing Status

| Platform | Manifest / Entry | Packaging & Compliance Status | Publishing Status |
| :--- | :--- | :--- | :---: |
| **Agent Skills Standard** (`agentskills.io`) | `skills/yacut-editor/SKILL.md` | Stub created (MIT) | 🚧 TODO |
| **Antigravity Plugin** | `plugin.json` + `mcp_config.json` + `mcp/` + `skills/` + `rules/AGENTS.md` | ✅ Verified end-to-end (right `aux_pane` Review Deck + direct 「马上修改」) | Local ready; Marketplace pending |
| **Gemini CLI Extensions Gallery** | `gemini-extension.json` + GitHub topic `gemini-cli-extension` | Stub created (MIT); topic tag pending | 🚧 TODO |
| **OpenClaw / ClawHub** | `skills/yacut-editor/` (`clawhub skill publish`) | Stub created (MIT); security scan pending | 🚧 TODO |
| **Claude Code Official Directory** | `.claude-plugin/plugin.json` (`claude plugin validate`) | Stub created (MIT); needs full README & portal submission (`claude.ai/directory/manage`) | 🚧 TODO |
| **Cursor Marketplace** | `.cursor-plugin/plugin.json` | Stub created (**MIT** — satisfies permissive-only policy); needs `~/.cursor/plugins/local` test & manual review (`cursor.com/marketplace/publish`) | 🚧 TODO |
| **OpenAI Plugin Directory** (Codex / ChatGPT) | `plugin.json` + `.agents/plugins/marketplace.json` + clean ZIP | Stub created (MIT); needs org/identity verification & reviewer test prompts | 🚧 TODO |
| **Tencent WorkBuddy / CodeBuddy** | `dist/yacut-editor-skill.zip` / `.codebuddy-plugin/plugin.json` + `skills/` | ✅ Pure CLI Skill (zero MCP / zero Node.js); `yacut preview open` + `present_files` right-pane Review Deck | Local ready; `open.workbuddy.cn` pending |
| **Doubao Office (豆包办公) & Trae IDE** | `dist/yacut-editor-doubao-plugin.zip` / `dist/yacut-editor-skill.zip` | ✅ Pure CLI Skill (zero MCP / zero Node.js; 100% portable ZIP for 「添加插件」/「上传技能」) | Local ready |
| **ByteDance Doubao App / Coze Store** *(Phase 2 Cloud)* | Cloud HTTPS API / Remote MCP Server + OpenAPI Schema | Not started — cloud sandbox cannot invoke local `yacut` CLI; requires hosted headless Linux backend & real-name verification | ⏳ Phase 2 TODO |
