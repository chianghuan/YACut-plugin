---
name: yacut-editor
description: >-
  Edit, analyze, validate, visually inspect, and export multi-track video,
  audio, rich-text titles, subtitles, color-managed HDR/Log footage, and .yafx
  GPU effects/transitions using the local YACut CLI (`yacut`). Use whenever the
  user asks to cut, trim, merge, speed-change, subtitle, grade, add transitions
  or text animations to videos/audio, or inspect/fix a YACut Draft v1 JSON.
license: MIT
compatibility: >-
  Requires the local `yacut` CLI binary on PATH (installed separately from
  https://github.com/chianghuan/YACut-cli). Works offline on macOS, Linux, and
  Windows with terminal execution access.
metadata:
  author: Jiang Huan
  version: "0.1.0"
  repository: https://github.com/chianghuan/YACut-plugin
  engine_repository: https://github.com/chianghuan/YACut-cli
---

# YACut Video Editor Skill (Stub — TODO)

> **Status**: Skeleton stub created for multi-platform plugin scaffolding. Full
> authoring, recipes, and end-to-end agent evaluation are tracked in the root
> `README.md` TODO checklist.

## Standard 6-Step Editing Loop (TODO)

1. **Preflight & Capabilities** — Run `yacut doctor --json` and `yacut presets --json`.
   - TODO: Document installation guidance when `yacut` is missing on PATH (Homebrew / Scoop / GitHub Releases).
2. **Multimodal Media Perception** — Run `yacut probe <file> --json`, `yacut audio analyze <file> --json`, and `yacut inspect-video <file> --contact-sheet 3x3 -o ...`.
   - TODO: Detail rotation/HDR/Dolby Vision/silence/LUFS interpretation rules.
3. **Declarative Draft Authoring** — Build or patch a Draft v1 JSON using POSIX relative asset paths.
   - TODO: Link `references/draft-v1-cheat-sheet.md`, `references/presets-and-effects.md`, and `references/recipes.md`.
4. **Offline Validation & Self-Repair** — Run `yacut validate <draft.json> --json` and fix every JSON Pointer diagnostic until `ok: true`.
   - TODO: Document common validation error codes and exact fixes.
5. **Visual & Audio Self-Check** — Render a contact sheet via `yacut inspect-video <draft.json> --contact-sheet ...` and visually verify framing, titles, subtitles, and transitions.
   - TODO: Add visual inspection checklist (safe margins, text clipping, transition seam, rotation).
6. **Compliant Delivery Export** — Run `yacut export <draft.json> -o <out> --workflow ... --preset ... --json`.
   - TODO: Document JSONL progress handling, `-14/-16 LUFS` loudness normalization, and atomic output guarantees.

## Guardrails & Common Pitfalls (TODO)

- TODO: Relative POSIX paths only (no leading `/`, backslashes, drive letters, or `content://` URIs).
- TODO: Coordinate-system distinction (timeline ms vs clip-local ms vs normalized `[0.0, 1.0]` effect arg keyframes).
- TODO: L2 `clip.effects[]` (including `[start, end)` partial-span `.yafx` on text clips) vs L1 `text_style.spans[]`.
- TODO: Transition `handle` / `ripple` overlap budget rules.
- TODO: SDR-to-HDR preset preflight rules and commercial LGPL vs GPL codec constraints.
- TODO (Future P0-2): Inline GLSL shader (`inline_effect`) workflow + `yacut effect check` / `yacut effect pack`.
