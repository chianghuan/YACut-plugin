#!/usr/bin/env python3
"""Cross-platform YACut-plugin validator and clean ZIP packager.

Produces three clean, 100% portable, POSIX-path, __MACOSX-free archives under dist/:
  1. dist/yacut-editor-skill.zip          — Universal Pure Skill ZIP (SKILL.md at root + assets/preview.html,
                                            ZERO MCP, ZERO Node.js — for WorkBuddy / Doubao "上传技能", Claude Code, Cursor, Codex)
  2. dist/yacut-editor-doubao-plugin.zip  — Pure-Skill Plugin ZIP (plugin.json + skills/yacut-editor/, NO mcp.json,
                                            ZERO MCP, ZERO Node.js — for Doubao Office "添加插件" & WorkBuddy)
  3. dist/yacut-editor-plugin.zip         — Full Antigravity MCP App Plugin ZIP (includes mcp/mcp-server.cjs + mcp_config.json)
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
    print("==> [2/2] Building clean portable ZIP archives ...")
    DIST.mkdir(parents=True, exist_ok=True)
    skill_dir = ROOT / "skills" / "yacut-editor"

    # Clean up obsolete local-only ZIP if present.
    obsolete = DIST / "yacut-editor-doubao-local.zip"
    if obsolete.exists():
        obsolete.unlink()

    # 1. Universal Pure Skill ZIP (SKILL.md at archive root, zero MCP, zero Node.js).
    skill_zip = DIST / "yacut-editor-skill.zip"
    with zipfile.ZipFile(skill_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        for p in sorted(skill_dir.rglob("*")):
            if p.is_file() and p.name not in IGNORED_NAMES:
                zf.write(p, p.relative_to(skill_dir).as_posix())

    # 2. Pure-Skill Plugin ZIP (plugin.json + skills/yacut-editor/, NO mcp.json).
    #    100% portable for Doubao Office "添加插件" and WorkBuddy without creating any MCP connector.
    doubao_plugin_zip = DIST / "yacut-editor-doubao-plugin.zip"
    with zipfile.ZipFile(doubao_plugin_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        for rel in PURE_SKILL_PLUGIN_FILES:
            p = ROOT / rel
            if p.is_file():
                zf.write(p, rel)
        for p in sorted(skill_dir.rglob("*")):
            if p.is_file() and p.name not in IGNORED_NAMES:
                zf.write(p, p.relative_to(ROOT).as_posix())

    # 3. Full Antigravity MCP App Plugin ZIP.
    plugin_zip = DIST / "yacut-editor-plugin.zip"
    with zipfile.ZipFile(plugin_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        for rel in AGY_PLUGIN_FILES:
            p = ROOT / rel
            if p.is_file():
                zf.write(p, rel)
        for p in sorted(skill_dir.rglob("*")):
            if p.is_file() and p.name not in IGNORED_NAMES:
                zf.write(p, p.relative_to(ROOT).as_posix())

    print(f"  [OK] {skill_zip} ({skill_zip.stat().st_size / 1024:.1f} KiB) [Pure Skill — zero MCP]")
    print(f"  [OK] {doubao_plugin_zip} ({doubao_plugin_zip.stat().st_size / 1024:.1f} KiB) [Doubao/WorkBuddy Plugin — zero MCP]")
    print(f"  [OK] {plugin_zip} ({plugin_zip.stat().st_size / 1024:.1f} KiB) [Antigravity Full MCP App Plugin]")


def main() -> None:
    validate_manifests()
    build_zips()


if __name__ == "__main__":
    main()
