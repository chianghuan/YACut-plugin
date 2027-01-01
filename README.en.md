<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/wordmark-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./assets/wordmark-light.svg">
    <img alt="YACut Plugin" src="./assets/wordmark-light.svg" height="54">
  </picture>
</p>

> Official multi-platform AI Agent plugin, pure-CLI Skill, and local Review Deck for YACut

[简体中文](./README.md) · **English**

[![CI](https://github.com/chianghuan/YACut-plugin/actions/workflows/ci.yml/badge.svg)](https://github.com/chianghuan/YACut-plugin/actions/workflows/ci.yml)
![Status](https://img.shields.io/badge/status-pre--1.0%20WIP-orange)
![Format](https://img.shields.io/badge/format-agentskills.io%20%7C%20MCP%20App-blue)
![Platforms](https://img.shields.io/badge/platforms-macOS%20%7C%20Windows%20%7C%20Linux-blue)
[![License](https://img.shields.io/badge/license-MIT-informational)](LICENSE)

> [!NOTE]
> **Active Pre-1.0 Development**: The core pure-CLI Skill, multi-platform manifests, and local YACut Review Deck are live and verified across Antigravity, Tencent WorkBuddy, and Doubao Office, while plugin and skill layouts may still evolve. Prebuilt `yacut` binaries, Homebrew / Scoop distribution, and official marketplace submissions are in progress — for now, build [`YACut-cli`](https://github.com/chianghuan/YACut-cli) from source and place `yacut` on `PATH`.

**YACut Agent Plugin** is the official permissive-licensed (`MIT`) AI Agent Skill & Plugin wrapper for **[YACut.CLI](https://github.com/chianghuan/YACut-cli)**. It pairs a **single shared `agentskills.io` skill core** (`skills/yacut-editor/SKILL.md`) with lightweight platform manifests so one repository serves **Antigravity, Claude Code, Cursor, OpenAI Codex, Gemini CLI, OpenClaw (ClawHub), Tencent WorkBuddy / CodeBuddy, Doubao Office, VS Code GitHub Copilot Agent, Windsurf, ByteDance Trae IDE, Cline, and Roo Code**.

---

## Three-Repository Ecosystem & Licensing Boundary

YACut separates the **engine**, the **Agent tool plugin**, and the **editorial craft knowledge** into three focused repositories:

- **[`YACut-cli`](https://github.com/chianghuan/YACut-cli)** (`AGPL-3.0-or-later OR LicenseRef-YACut-Commercial`) — The native C++20 / GPU video, audio, subtitle, and shader editing engine (`yacut` headless binary). Users install `yacut` independently and keep it on `PATH`.
- **[`YACut-plugin`](https://github.com/chianghuan/YACut-plugin)** (*this repo*, **MIT License**) — Multi-platform plugin manifests, the unified single-entry `yacut-editor` Skill (`skills/yacut-editor/SKILL.md`, bundling `references/craft/`), the YACut Review Deck web UI & Antigravity MCP App, and the release packager & drift checker (`external-skills.json` + `scripts/package-release.py`). Contains **zero engine source code and zero compiled binaries**.
- **[`YACut-craft`](https://github.com/chianghuan/YACut-craft)** (**MIT License**) — Upstream pure-Markdown source repository for editorial aesthetics, fast/full director storyboarding SOP, and 6 industry templates (talking-head / 9:16 vertical reel / vlog / brand promo / tutorial & screencast / commentary & recap). Automatically synced into `skills/yacut-editor/references/craft/` across both this Git repository and all `dist/` release archives (no standalone installation required or recommended).
- **Security & Privacy Boundary**: This plugin contains no remote auto-install hooks (`curl | sh`), no bundled executables, and no telemetry; agents only invoke the local `yacut` binary on user-specified media and output paths.

---

## Quick Install by Platform

> **Prerequisite**: Install the local `yacut` binary from [chianghuan/YACut-cli](https://github.com/chianghuan/YACut-cli) and verify it is on `PATH` (`yacut doctor --json`). Except for Antigravity's native MCP App, all other clients run **pure CLI Skill (zero MCP server, zero Node.js runtime)**.

| Platform | One-Line Install / Upload Instructions |
| :--- | :--- |
| **Universal (`npx skills`)** *(Claude Code, Cursor, Codex, Copilot, Windsurf, Trae, Cline, Roo Code)* | `npx skills add chianghuan/YACut-plugin` |
| **Claude Code** *(CLI Plugin)* | `/plugin marketplace add chianghuan/YACut-plugin` then `/plugin install yacut-editor@yacut-plugins` |
| **Cursor** *(Plugin / Skill)* | Add `https://github.com/chianghuan/YACut-plugin` in **Settings → Customize → Add Marketplace** *(or unzip `dist/yacut-editor-common.zip` to `~/.cursor/skills/yacut-editor/`)* |
| **OpenAI Codex** *(CLI / Team Marketplace)* | `codex plugin marketplace add https://github.com/chianghuan/YACut-plugin` *(or unzip `dist/yacut-editor-common.zip` to `~/.codex/skills/yacut-editor/` or `~/.agents/skills/yacut-editor/`)* |
| **Gemini CLI** | `gemini extensions install https://github.com/chianghuan/YACut-plugin` |
| **OpenClaw / ClawHub** | `openclaw skills install yacut-editor` *(or `clawhub install yacut-editor` once published; locally unzip `dist/yacut-editor-common.zip` into your workspace skills directory)* |
| **Tencent WorkBuddy** | UI: **Skills → Upload Skill** → upload `dist/yacut-editor-common.zip` *(or unpack into `~/.workbuddy/skills/yacut-editor/`)* |
| **Doubao Office (豆包办公)** | UI: **Add Plugin (添加插件)** → upload `dist/yacut-editor-doubao.zip` *(pure CLI plugin ZIP with `plugin.json` + `skills/yacut-editor/` bundling `references/craft/`, zero MCP)* |
| **VS Code GitHub Copilot Agent** | Unzip `dist/yacut-editor-common.zip` to `~/.copilot/skills/yacut-editor/` *(or `.github/skills/yacut-editor/` / `~/.agents/skills/yacut-editor/`)* |
| **Windsurf** | Unzip `dist/yacut-editor-common.zip` to `~/.windsurf/skills/yacut-editor/` *(or `~/.agents/skills/yacut-editor/`)* |
| **ByteDance Trae IDE** | Unzip `dist/yacut-editor-common.zip` to `~/.trae/skills/yacut-editor/` *(or `~/.agents/skills/yacut-editor/`)* |
| **Cline** | Unzip `dist/yacut-editor-common.zip` to `~/.cline/skills/yacut-editor/` *(Windows: `%USERPROFILE%\.cline\skills\yacut-editor\`)* |
| **Roo Code** | Unzip `dist/yacut-editor-common.zip` to `~/.roo/skills/yacut-editor/` *(or `~/.agents/skills/yacut-editor/`)* |
| **Antigravity** *(Native `aux_pane` MCP App)* | Unzip `dist/yacut-editor-antigravity.zip` into `~/.gemini/config/plugins/yacut-editor/` |

---

## Repository Structure

```text
YACut-plugin/
├── LICENSE                                  # MIT License (plugin wrapper, Review Deck UI & MCP bridge)
├── README.md                                # Simplified Chinese README
├── README.en.md                             # English README (this file)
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
├── assets/
│   ├── logo.svg                             # 128x128 square brand icon
│   ├── wordmark-light.svg                   # Light-mode wordmark
│   └── wordmark-dark.svg                    # Dark-mode wordmark
├── rules/
│   ├── AGENTS.md                            # Always-on guardrails (Antigravity / Gemini CLI / general)
│   └── yacut-editor.mdc                     # Cursor `.mdc` rule with YAML frontmatter
├── mcp/                                     # Prebuilt Antigravity MCP App runtime bundles
│   ├── mcp-server.cjs                       # Self-contained stdio MCP server (Antigravity only)
│   └── preview.html                         # Single-file YACut Review Deck Web UI (Vite singlefile)
├── review-deck/                             # TypeScript source for YACut Review Deck UI & Antigravity MCP bridge
│   ├── ui/                                  # Canvas renderer, multi-track thumbnail timeline, gestures, 15-locale i18n, preview & export popovers
│   ├── mcp/                                 # server.ts + daemon_manager.ts + ws_rpc.ts (spawns `yacut preview-server`)
│   └── scripts/sync-plugin.mjs              # One-command sync to repo + local AGY / WorkBuddy / Doubao
├── skills/
│   └── yacut-editor/
│       ├── SKILL.md                         # Unified single-entry Agent Skill (8-step workflow + craft routing + Review Deck loop)
│       ├── assets/preview.html              # Single-file Review Deck Web UI for pure-CLI `yacut preview`
│       └── references/
│           ├── craft/                       # Bundled from YACut-craft (aesthetic guardrails, 6-step Director SOP & 6 templates)
│           │   ├── aesthetic-guardrails.md
│           │   ├── pacing-and-storyboard.md
│           │   └── templates/
│           ├── draft-v1-cheat-sheet.md      # Draft v1 schema, L1/L2/L3, coordinates & validation error fixes
│           ├── presets.md                   # 5 Workflows, 17 Export Presets, CLI overrides & Preflight rules
│           ├── glsl-shaders.md              # Plaintext `package.json` GLSL shaders, multi-pass & multi-outlet mattes
│           ├── lua-vector.md                # Lua 5.4 4-module vector DSL, Skia brushes & `CanvasPass` spec
│           ├── long-form-scale.md           # Long-form & >25-clip playbook (<=5 min chunked ASR, subagents & Python builder)
│           ├── recipes.md                   # Lazy-load recipe routing index
│           └── recipes/                     # 5 modular on-demand Edit Script + Draft v1 recipes
├── docs/
│   └── skill_parity_audit.md                # CLI/Draft v1/effect parity audit, Skill compression baseline & multimodal backlog
├── examples/
│   └── README.md                            # Reproducible reviewer test cases (TODO)
└── scripts/
    ├── check-skills.mjs                     # Zero-dependency Skill CI gate (frontmatter, size, bijection, DRY, Craft sync)
    ├── package-release.py                   # Cross-platform manifest validator, external-skill resolver & ZIP packager
    └── package-release.sh                   # POSIX wrapper delegating to scripts/package-release.py
```

---

## YACut Review Deck (Live Preview & Annotation Loop)

<p>
  <img alt="YACut Review Deck" src="assets/review-deck-screenshot.jpg" width="760">
</p>

This plugin ships a unified **YACut Review Deck** powered by the local `yacut` engine (`yacut preview` + `yacut preview-server`):

- **Multi-track thumbnail timeline (read-only inspection & click-to-note)**:
  - Powered by `yacut preview-server` `ThumbnailService` + `MediaGrabber` with a 2-tier L1 in-memory LRU + L2 disk cache (`~/.yacut/thumb_cache/`), with zero contention against live preview GPU/audio playback; features viewport thumbnail prefetching, unified 2D scrolling, playhead edge clamping / edge auto-scroll / auto-reveal, taller auto-expanded height with drag-to-resize (double-click to reset), and zoom down to **10 ms minor ticks**;
  - **Real audio waveforms, Track Matte / Guide Track badges & stage hover OBB overlay**: audio clips render viewport-virtualized symmetric waveforms via `/api/waveform`; guide and matted tracks surface `GUIDE` / `◐` badges with an inline right-side hover tooltip and matte-source cross-highlighting; hovering timeline clips overlays their rotated OBB bounding box and anchor crosshair on the stage via `get_clip_bounds`;
  - Click-to-note directly on timeline **clips, effects, and transitions**.
- **Zero-button direct canvas mouse gestures**:
  - **Left click**: drop a numbered pin sticky note;
  - **Left drag**: freehand lasso (auto-smoothed into a closed Catmull-Rom curve);
  - **Right drag / `Shift` + Left drag**: draw a crisp rectangle region.
- **Live preview settings, offline Export Popover & transport controls**:
  - **Live preview switcher**: switch preview resolution (Original / 1080p / 720p / 540p / 360p) and preview FPS (15 / 24 / 30 / 60 fps) on the fly;
  - **Offline Export Popover**: background export with 8 curated presets, a **top-level Frame Rate selector (including 120 fps)**, codec/container/quality overrides, and subtitle mode + **subtitle sidecar (SRT / VTT / ASS)** options (ProRes master presets and `audio_master_wav` default to `subtitle.mode = none` + `sidecar_format = srt`);
  - **Volume & reserved canvas tools**: mute toggle + continuous volume slider, plus reserved canvas tool slots (aspect ratio / background / cover, queued for upcoming implementation).
- **15-locale i18n & RTL support**:
  - Localized across 15 languages (`zh-CN`, `zh-TW`, `en`, `ja`, `ko`, `es`, `fr`, `de`, `pt-BR`, `ru`, `it`, `vi`, `th`, `id`, `ar`) with regional platform preset labels and full Arabic RTL layout.
- **Zero-MCP CLI architecture for general agents, native MCP App for Antigravity**:
  - **Antigravity**: uses `mcp/mcp-server.cjs` (MCP App `ui://yacut/preview.html`) to render natively inside Antigravity's right Side Pane (`aux_pane`) with one-click Apply Now message injection (`open_preview` / `get_review_notes` / `clear_review_notes`).
  - **WorkBuddy, Doubao Office, Claude Code, Cursor, Codex, Gemini CLI, OpenClaw, Trae, Windsurf, Copilot, Cline & Roo Code**: **Pure CLI Skill — zero MCP Server, zero Node.js, zero connector setup.** Agents control Review Deck directly via `yacut preview open <draft.json> --resource-root <dir> --json`, `yacut preview notes --json`, and `yacut preview clear-notes --json` (WorkBuddy opens `preview_url` in its right results pane via `present_files([preview_url])`).

### One-Command Build, Sync & Package Workflow

```bash
cd review-deck
npm run release
```

This runs:

1. `npm run build` — TypeScript check + Vite single-file `preview.html` + esbuild single-file `mcp-server.cjs`;
2. `npm run sync-plugin` — syncs `mcp/` and `skills/yacut-editor/` (including `references/craft/` synced from `../YACut-craft` or `YACUT_CRAFT_DIR`) to the repo root and local Antigravity (`~/.gemini/config/plugins/yacut-editor`), WorkBuddy (`~/.workbuddy/...`), and Doubao Office (`~/Doubao/skills/...`);
3. `npm run package` (`python ../scripts/package-release.py`) — verifies byte-for-byte sync between `skills/yacut-editor/references/craft/` and upstream `YACut-craft` (`external-skills.json`) plus template link coverage in `SKILL.md`, validates all 10 JSON manifests (asserting no root `mcp.json` and zero `mcpServers` in non-Antigravity manifests) and YAML frontmatter, and emits 3 clean, `__MACOSX`-free ZIP bundles under `dist/`:
   - `dist/yacut-editor-common.zip` — **Universal pure-CLI Skill ZIP** (`SKILL.md` at archive root with `references/craft/` bundled, zero MCP / zero Node.js) for WorkBuddy, Claude Code, Cursor, Codex, OpenClaw, Trae IDE, Windsurf, VS Code Copilot Agent, Cline, and Roo Code;
   - `dist/yacut-editor-doubao.zip` — **Doubao Office plugin ZIP** (`plugin.json` + `skills/yacut-editor/`, zero MCP / zero Node.js);
   - `dist/yacut-editor-antigravity.zip` — **Antigravity full MCP App plugin ZIP** (`mcp/mcp-server.cjs` + `mcp_config.json` native right `aux_pane` Review Deck + `skills/yacut-editor/`).

---

## Content & Implementation Checklist (TODO)

### 1. Core Skill & References (`skills/yacut-editor/`)
- [x] **`SKILL.md` & `references/craft/`**: Unified 8-step single-entry editing workflow with bundled `YACut-craft` (3-zone framed vertical layout, `scale <= 1.8x` ceiling, fast/full 6-step Director Funnel, 6 industry templates, subject-readability veto gates, and complete CLI Review Deck manual).
- [x] **`references/draft-v1-cheat-sheet.md`**: Draft v1 schema cheat sheet (asset types, relative POSIX paths, 3 coordinate systems, L1/L2/L3 boundaries, rich-text `spans`/local `.yafx`, and `validate` error fixes).
- [x] **`references/presets.md`, `glsl-shaders.md` & `lua-vector.md`**: 5 Workflow Presets, 17 Export Presets, Preflight compatibility matrix, and plaintext `package.json` GLSL 450 / Lua 5.4 vector & multi-pass authoring specs.
- [x] **`references/recipes.md`, `references/recipes/` & `references/long-form-scale.md`**: Modular lazy-loaded Edit Script + Draft v1 recipes (talking-head silence trim, 9:16 vertical titles + local neon + SRT, beat-synced montage, Log IDT grading, alpha export) plus the long-form scaling playbook (`<= 5 min` chunked ASR, subagent isolation, and deterministic Python assembly for `> 25` clips).
- [x] **`rules/AGENTS.md` & `rules/yacut-editor.mdc`**: Concise always-on safety and workflow guardrails (including Cursor `.mdc` rule).
- [x] **Plaintext GLSL Shader & Lua Vector Authoring (`YACut-cli` P0-2)**: Integrated bare-directory `package.json` GLSL/Lua authoring and `yacut effect check` guidance (see `references/glsl-shaders.md` & `references/lua-vector.md`).
- [x] **`scripts/check-skills.mjs` (`npm run check:skills`) Skill Quality Gate**: Automated frontmatter safety, `SKILL.md` size budget (`10.50 KiB`), `25/25` reference link bijection, cross-file DRY checks, and byte-for-byte `YACut-craft` sync parity (`0 error, 0 warning`; see [`docs/skill_parity_audit.md`](docs/skill_parity_audit.md)).
- [ ] **Multimodal Context & Contact-Sheet Slimming (coordinated with `YACut-cli`)**: Optimize contact-sheet cell resolution/JPEG token budget, standardize one-read timecode notes reuse with affected-timestamp-only re-inspection, and isolate heavy media triage/ASR/verification in subagents (TODO).
- [ ] **External `subtitle` Track Partial Effects (coordinated with `YACut-cli` Subtitle Phase 2)**: Extend external `.srt` / `.asr.json` subtitle tracks beyond track-global `text_style` to support per-cue / keyword `spans[]` and partial-span `[start, end)` `.yafx` effect overrides (TODO).

### 2. Prerequisites, Testing & Packaging
- [ ] **(Top Priority — Beta Release) Prebuilt `YACut-cli` Beta Distribution**: Ship the first cross-platform prebuilt `YACut-cli` Beta release (GitHub Releases + Homebrew Tap / Scoop instructions) and link one-line install instructions here (TODO).
- [ ] **`examples/` Reviewer Repro Suite**: Lightweight royalty-free sample media (or generator script), sample `draft.json`, and 3 end-to-end reviewer test prompts (TODO).
- [ ] **End-to-End Agent Evaluation**: Benchmark first-pass `validate` pass rate and output visual/audio quality on real editing prompts (TODO).
- [x] **`scripts/package-release.py` Cross-Platform Packager & Drift Validator**: Verifies byte-for-byte sync between `references/craft/` and `external-skills.json`, validates all JSON manifests (including zero non-AGY MCP assertions) and `SKILL.md` / `.mdc` YAML frontmatter, and outputs 3 clean `__MACOSX`-free ZIPs.
- [ ] **Storefront Visual Assets**: Add marketplace screenshots / GIF walkthroughs (TODO).

### 3. Multi-Platform Marketplace Admission & Publishing Status

| Platform | Manifest / Entry | Packaging & Compliance Status | Publishing Status |
| :--- | :--- | :--- | :---: |
| **Agent Skills Standard** (`agentskills.io`) | `skills/yacut-editor/SKILL.md` + `dist/yacut-editor-common.zip` | ✅ Pure CLI Skill (zero MCP, MIT, `npx skills add` ready) | Ready |
| **Antigravity Plugin** | `plugin.json` + `mcp_config.json` + `mcp/` + `skills/` + `rules/AGENTS.md` | ✅ Verified end-to-end (right `aux_pane` Review Deck + direct Apply Now) | Local ready; Marketplace pending |
| **Gemini CLI Extensions Gallery** | `gemini-extension.json` + GitHub topic `gemini-cli-extension` | ✅ Manifest ready (v1.0.1, MIT, zero MCP); topic tag pending | 🚧 TODO |
| **OpenClaw / ClawHub** | `skills/yacut-editor/` (`clawhub skill publish`) | ✅ Pure CLI Skill ready (MIT); security scan pending | 🚧 TODO |
| **Claude Code Official Directory** | `.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json` | ✅ Manifests ready (v1.0.1, MIT, zero MCP); portal submission (`claude.ai/directory/manage`) pending | 🚧 TODO |
| **Cursor Marketplace** | `.cursor-plugin/plugin.json` + `.cursor-plugin/marketplace.json` + `rules/yacut-editor.mdc` | ✅ Manifests & `.mdc` rule ready (v1.0.1, **MIT**, zero MCP); manual review pending | 🚧 TODO |
| **OpenAI Codex Plugin Directory** | `plugin.json` + `.codex-plugin/plugin.json` + `.agents/plugins/marketplace.json` | ✅ Manifests ready (v1.0.1, MIT, zero MCP); org/identity verification pending | 🚧 TODO |
| **Tencent WorkBuddy / CodeBuddy** | `dist/yacut-editor-common.zip` / `.codebuddy-plugin/plugin.json` + `skills/` | ✅ Pure CLI Skill (zero MCP / zero Node.js); `yacut preview open` + `present_files` right-pane Review Deck | Local ready; `open.workbuddy.cn` pending |
| **Doubao Office (豆包办公)** | `dist/yacut-editor-doubao.zip` | ✅ Pure CLI Plugin ZIP (`plugin.json` + `skills/yacut-editor/` bundling `references/craft/`, zero MCP) | Local ready |
| **VS Code Copilot / Windsurf / Trae / Cline / Roo Code** | `dist/yacut-editor-common.zip` / `npx skills add chianghuan/YACut-plugin` | ✅ Pure CLI Skill (`agentskills.io` `SKILL.md` native discovery, zero MCP) | Ready |
| **Pure-Cloud Agent Platforms** *(Doubao App Cloud / Coze Store / Dify)* | — | **Explicitly Out of Scope** — YACut is strictly **local-first** (invokes local `yacut` CLI directly on user media); no hosted cloud rendering backend or remote MCP server is planned | ⛔ Not Planned |

---

## License (MIT License)

Copyright © 2026 **Jiang Huan**. All rights reserved.

- **This Plugin Repository ([`LICENSE`](LICENSE))**: Licensed under the **MIT License**; contains only plain-text skills, reference docs, Review Deck UI/bridge code, and platform manifests.
- **Underlying Engine ([`YACut-cli`](https://github.com/chianghuan/YACut-cli))**: Hosted separately and dual-licensed under **GNU AGPLv3 + Commercial License** (`AGPL-3.0-or-later OR LicenseRef-YACut-Commercial`).

---

## Feedback & Contact

- **Bug Reports & Feature Requests**: Open an issue on [GitHub Issues](https://github.com/chianghuan/YACut-plugin/issues)
- **Contributing**: The architecture is evolving rapidly during Pre-1.0; please open an issue to discuss before submitting large PRs
- **Email**: [jianghuan419@gmail.com](mailto:jianghuan419@gmail.com)
