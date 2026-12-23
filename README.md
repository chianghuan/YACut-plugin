<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/wordmark-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./assets/wordmark-light.svg">
    <img alt="YACut Plugin" src="./assets/wordmark-light.svg" height="54">
  </picture>
</p>

> **Status**: 🚧 **WIP / Scaffolding Only** — Multi-platform plugin manifests and directory stubs are initialized under the **MIT License**. Detailed skill instructions, references, recipes, reviewer examples, and marketplace submissions are tracked in the TODO checklist below.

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
├── LICENSE                                  # MIT License (plugin wrapper & docs only)
├── README.md                                # Overview, license boundary & TODO tracker
├── plugin.json                              # Antigravity / portable root plugin manifest
├── gemini-extension.json                    # Gemini CLI Extensions Gallery manifest
├── .claude-plugin/plugin.json               # Claude Code official directory manifest
├── .cursor-plugin/plugin.json               # Cursor Marketplace manifest (MIT-compliant)
├── .codebuddy-plugin/plugin.json            # Tencent WorkBuddy / CodeBuddy manifest
├── .agents/plugins/marketplace.json         # Local / team OpenAI Codex & portable catalog
├── assets/logo.svg                          # 128x128 square SVG icon
├── rules/AGENTS.md                          # Always-on lightweight safety guardrails
├── skills/
│   └── yacut-editor/
│       ├── SKILL.md                         # Core Agent Skill (7-step perception -> planning -> draft -> verify -> export)
│       └── references/
│           ├── editorial-craft.md           # Aspect-ratio integrity, editorial restraint & visual veto gates
│           ├── draft-v1-cheat-sheet.md      # Draft v1 schema, L1/L2/L3, coordinates & validation error fixes
│           ├── presets-and-effects.md       # 5 Workflows, 17 Presets, preflight rules & .yafx index
│           └── recipes.md                   # 5 validated Edit Script + Draft v1 recipes
├── examples/
│   └── README.md                            # Reproducible reviewer test cases (TODO)
└── scripts/
    └── package-release.sh                   # Clean ZIP packager (strips __MACOSX/.DS_Store)
```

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
| **Antigravity Plugin** | `plugin.json` + `skills/` + `rules/AGENTS.md` | Stub created (MIT) | 🚧 TODO |
| **Gemini CLI Extensions Gallery** | `gemini-extension.json` + GitHub topic `gemini-cli-extension` | Stub created (MIT); topic tag pending | 🚧 TODO |
| **OpenClaw / ClawHub** | `skills/yacut-editor/` (`clawhub skill publish`) | Stub created (MIT); security scan pending | 🚧 TODO |
| **Claude Code Official Directory** | `.claude-plugin/plugin.json` (`claude plugin validate`) | Stub created (MIT); needs full README & portal submission (`claude.ai/directory/manage`) | 🚧 TODO |
| **Cursor Marketplace** | `.cursor-plugin/plugin.json` | Stub created (**MIT** — satisfies permissive-only policy); needs `~/.cursor/plugins/local` test & manual review (`cursor.com/marketplace/publish`) | 🚧 TODO |
| **OpenAI Plugin Directory** (Codex / ChatGPT) | `plugin.json` + `.agents/plugins/marketplace.json` + clean ZIP | Stub created (MIT); needs org/identity verification & reviewer test prompts | 🚧 TODO |
| **Tencent WorkBuddy / CodeBuddy** | `.codebuddy-plugin/plugin.json` (`codebuddy --plugin-dir`) | Stub created (MIT); needs `open.workbuddy.cn` real-name verification & clean ZIP (`__MACOSX`-free) | 🚧 TODO |
| **ByteDance Trae IDE** (Doubao local) | `skills/yacut-editor/SKILL.md` (`.trae/skills/` or ZIP import) | Stub created (MIT); zero extra manifest needed | 🚧 TODO |
| **ByteDance Doubao App / Coze Store** *(Phase 2 Cloud)* | Cloud HTTPS API / Remote MCP Server + OpenAPI Schema | Not started — cloud sandbox cannot invoke local `yacut` CLI; requires hosted headless Linux backend & real-name verification | ⏳ Phase 2 TODO |
