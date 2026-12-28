#!/usr/bin/env python3
"""Cross-platform YACut-plugin validator and clean ZIP packager.

Produces three clearly named, 100% portable, POSIX-path, __MACOSX-free archives under dist/:
  1. dist/yacut-editor-common.zip      — Universal pure-CLI Skill ZIP (SKILL.md at archive root, zero MCP, zero Node.js)
                                         for WorkBuddy, Claude Code, Cursor, Codex, OpenClaw, Trae, Windsurf, Copilot, Cline, Roo Code
  2. dist/yacut-editor-doubao.zip      — Doubao Office (豆包办公「添加插件」直接上传, plugin.json + skills/yacut-editor/, zero MCP)
  3. dist/yacut-editor-antigravity.zip — Antigravity full MCP App plugin (includes aux_pane Review Deck MCP server)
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
    "gemini-extension.json",
    ".claude-plugin/plugin.json",
    ".claude-plugin/marketplace.json",
    ".cursor-plugin/plugin.json",
    ".cursor-plugin/marketplace.json",
    ".codebuddy-plugin/plugin.json",
    ".codex-plugin/plugin.json",
    ".agents/plugins/marketplace.json",
]

AGY_PLUGIN_FILES = [
    "LICENSE",
    "README.md",
    "plugin.json",
    "mcp_config.json",
    "gemini-extension.json",
    ".codebuddy-plugin/plugin.json",
    ".claude-plugin/plugin.json",
    ".claude-plugin/marketplace.json",
    ".cursor-plugin/plugin.json",
    ".cursor-plugin/marketplace.json",
    ".codex-plugin/plugin.json",
    ".agents/plugins/marketplace.json",
    "ai.workbuddy/assets/icon.svg",
    "assets/logo.svg",
    "rules/AGENTS.md",
    "rules/yacut-editor.mdc",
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
    print("==> [1/2] Validating JSON manifests & skill/rule metadata ...")
    if (ROOT / "mcp.json").exists():
        sys.exit(
            "Forbidden root mcp.json detected: non-Antigravity clients must run pure CLI Skill with zero MCP."
        )

    for rel in MANIFESTS:
        p = ROOT / rel
        if not p.is_file():
            sys.exit(f"Missing manifest: {rel}")
        data = json.loads(p.read_text(encoding="utf-8"))
        if rel == "mcp_config.json":
            if not isinstance(data, dict) or not isinstance(data.get("mcpServers"), dict):
                sys.exit(f"Invalid MCP manifest: {rel}")
        else:
            if not isinstance(data, dict) or not data.get("name"):
                sys.exit(f"Invalid plugin/marketplace manifest: {rel}")
            if "mcpServers" in data:
                sys.exit(f"Non-Antigravity manifest must not declare mcpServers: {rel}")
        print(f"  [OK] {rel}")

    for req in (
        "mcp/mcp-server.cjs",
        "mcp/preview.html",
        "skills/yacut-editor/SKILL.md",
        "skills/yacut-editor/assets/preview.html",
        "rules/AGENTS.md",
        "rules/yacut-editor.mdc",
    ):
        if not (ROOT / req).is_file():
            sys.exit(
                f"Missing required artifact: {req} (run `npm run build && npm run sync-plugin` in review-deck/)"
            )

    skill_text = (ROOT / "skills/yacut-editor/SKILL.md").read_text(encoding="utf-8")
    if not skill_text.startswith("---") or "name: yacut-editor" not in skill_text or "description:" not in skill_text:
        sys.exit("Invalid SKILL.md YAML frontmatter (missing name/description)")

    mdc_text = (ROOT / "rules/yacut-editor.mdc").read_text(encoding="utf-8")
    if not mdc_text.startswith("---") or "description:" not in mdc_text:
        sys.exit("Invalid rules/yacut-editor.mdc YAML frontmatter (missing description)")

    print("  [OK] skills/yacut-editor/SKILL.md & rules/yacut-editor.mdc")


def build_zips() -> None:
    print("==> [2/2] Building clean platform-named ZIP archives ...")
    DIST.mkdir(parents=True, exist_ok=True)
    skill_dir = ROOT / "skills" / "yacut-editor"

    # Remove any legacy/old-named ZIPs so dist/ only contains the 3 clear platform archives.
    for old_zip in DIST.glob("*.zip"):
        old_zip.unlink()

    # 1. Universal pure-CLI Skill ZIP (SKILL.md at archive root, zero MCP, zero Node.js).
    common_zip = DIST / "yacut-editor-common.zip"
    with zipfile.ZipFile(common_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        for p in sorted(skill_dir.rglob("*")):
            if p.is_file() and p.name not in IGNORED_NAMES:
                zf.write(p, p.relative_to(skill_dir).as_posix())

    # 2. Doubao Office (豆包办公「添加插件」直接上传 — plugin.json + pure CLI skill, zero MCP).
    doubao_zip = DIST / "yacut-editor-doubao.zip"
    with zipfile.ZipFile(doubao_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        for rel in PURE_SKILL_PLUGIN_FILES:
            p = ROOT / rel
            if p.is_file():
                zf.write(p, rel)
        for p in sorted(skill_dir.rglob("*")):
            if p.is_file() and p.name not in IGNORED_NAMES:
                zf.write(p, p.relative_to(ROOT).as_posix())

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

    print(
        f"  [OK] {common_zip.name} ({common_zip.stat().st_size / 1024:.1f} KiB) -> Universal Skill ZIP (WorkBuddy / Claude Code / Cursor / Codex / OpenClaw / Trae / Windsurf / Copilot / Cline / Roo Code, zero MCP)"
    )
    print(
        f"  [OK] {doubao_zip.name} ({doubao_zip.stat().st_size / 1024:.1f} KiB) -> 豆包办公「添加插件」(plugin.json + pure CLI Skill, zero MCP)"
    )
    print(
        f"  [OK] {agy_zip.name} ({agy_zip.stat().st_size / 1024:.1f} KiB) -> Antigravity 完整插件 (含右侧 aux_pane MCP App)"
    )


def main() -> None:
    validate_manifests()
    build_zips()


if __name__ == "__main__":
    main()
