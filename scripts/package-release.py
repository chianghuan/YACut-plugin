#!/usr/bin/env python3
"""Cross-platform YACut-plugin validator and clean ZIP packager.

Produces three clearly named, 100% portable, POSIX-path, __MACOSX-free archives under dist/:
  1. dist/yacut-editor-doubao.zip          — Doubao Office (豆包办公「添加插件」直接上传，纯 CLI 零 MCP)
  2. dist/yacut-editor-workbuddy-skill.zip — WorkBuddy「上传技能」& Claude Code / Cursor / Codex / OpenClaw 通用 Skill 包 (SKILL.md 在根目录，零 MCP)
  3. dist/yacut-editor-antigravity.zip     — Antigravity 完整插件包 (含右侧 aux_pane MCP App)
"""

import json
import pathlib
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"

MANIFESTS = [
    "plugin.json",
    "mcp_config.json",
    "mcp.json",
    "gemini-extension.json",
    ".claude-plugin/plugin.json",
    ".cursor-plugin/plugin.json",
    ".codebuddy-plugin/plugin.json",
    ".agents/plugins/marketplace.json",
]

AGY_PLUGIN_FILES = [
    "LICENSE",
    "README.md",
    "plugin.json",
    "mcp.json",
    "mcp_config.json",
    "gemini-extension.json",
    ".codebuddy-plugin/plugin.json",
    ".claude-plugin/plugin.json",
    ".cursor-plugin/plugin.json",
    ".agents/plugins/marketplace.json",
    "ai.workbuddy/assets/icon.svg",
    "assets/logo.svg",
    "rules/AGENTS.md",
    "mcp/mcp-server.cjs",
    "mcp/preview.html",
]

PURE_SKILL_PLUGIN_FILES = [
    "LICENSE",
    "README.md",
    "plugin.json",
    ".codebuddy-plugin/plugin.json",
    "ai.workbuddy/assets/icon.svg",
    "assets/logo.svg",
]

IGNORED_NAMES = {".DS_Store", "Thumbs.db"}


def validate_manifests() -> None:
    print("==> [1/2] Validating JSON manifests ...")
    for rel in MANIFESTS:
        p = ROOT / rel
        if not p.is_file():
            sys.exit(f"Missing manifest: {rel}")
        data = json.loads(p.read_text(encoding="utf-8"))
        if rel in ("mcp_config.json", "mcp.json"):
            if not isinstance(data, dict) or not isinstance(data.get("mcpServers"), dict):
                sys.exit(f"Invalid MCP manifest: {rel}")
        else:
            if not isinstance(data, dict) or not data.get("name"):
                sys.exit(f"Invalid plugin manifest: {rel}")
        print(f"  [OK] {rel}")

    for req in (
        "mcp/mcp-server.cjs",
        "mcp/preview.html",
        "skills/yacut-editor/SKILL.md",
        "skills/yacut-editor/assets/preview.html",
    ):
        if not (ROOT / req).is_file():
            sys.exit(f"Missing required artifact: {req} (run `npm run build && npm run sync-plugin` in web-preview/)")


def build_zips() -> None:
    print("==> [2/2] Building clean platform-named ZIP archives ...")
    DIST.mkdir(parents=True, exist_ok=True)
    skill_dir = ROOT / "skills" / "yacut-editor"

    # Remove any legacy/old-named ZIPs so dist/ only contains the 3 clear platform archives.
    for old_zip in DIST.glob("*.zip"):
        old_zip.unlink()

    # 1. Doubao Office (豆包办公「添加插件」直接上传 — plugin.json + pure CLI skill, zero MCP).
    doubao_zip = DIST / "yacut-editor-doubao.zip"
    with zipfile.ZipFile(doubao_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        for rel in PURE_SKILL_PLUGIN_FILES:
            p = ROOT / rel
            if p.is_file():
                zf.write(p, rel)
        for p in sorted(skill_dir.rglob("*")):
            if p.is_file() and p.name not in IGNORED_NAMES:
                zf.write(p, p.relative_to(ROOT).as_posix())

    # 2. WorkBuddy「上传技能」& general agentskills.io ZIP (SKILL.md at archive root, zero MCP).
    wb_skill_zip = DIST / "yacut-editor-workbuddy-skill.zip"
    with zipfile.ZipFile(wb_skill_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        for p in sorted(skill_dir.rglob("*")):
            if p.is_file() and p.name not in IGNORED_NAMES:
                zf.write(p, p.relative_to(skill_dir).as_posix())

    # 3. Antigravity full MCP App plugin ZIP.
    agy_zip = DIST / "yacut-editor-antigravity.zip"
    with zipfile.ZipFile(agy_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        for rel in AGY_PLUGIN_FILES:
            p = ROOT / rel
            if p.is_file():
                zf.write(p, rel)
        for p in sorted(skill_dir.rglob("*")):
            if p.is_file() and p.name not in IGNORED_NAMES:
                zf.write(p, p.relative_to(ROOT).as_posix())

    print(f"  [OK] {doubao_zip.name} ({doubao_zip.stat().st_size / 1024:.1f} KiB) -> 豆包办公「添加插件」(零 MCP)")
    print(f"  [OK] {wb_skill_zip.name} ({wb_skill_zip.stat().st_size / 1024:.1f} KiB) -> WorkBuddy「上传技能」/ 通用 Skill (零 MCP)")
    print(f"  [OK] {agy_zip.name} ({agy_zip.stat().st_size / 1024:.1f} KiB) -> Antigravity 完整插件 (含 MCP App)")


def main() -> None:
    validate_manifests()
    build_zips()


if __name__ == "__main__":
    main()
