#!/usr/bin/env python3
"""Cross-platform YACut-plugin validator and clean ZIP packager.

Resolves external skills declared in external-skills.json (e.g. YACut-craft) and produces
four clearly named, 100% portable, POSIX-path, __MACOSX-free archives under dist/:
  1. dist/yacut-editor-common.zip      — Universal pure-CLI Skill ZIP (SKILL.md at root + references/craft/ merged, zero MCP)
  2. dist/yacut-craft-common.zip       — Standalone YACut Craft Skill ZIP (SKILL.md at root, aesthetics/pacing/templates, zero MCP)
  3. dist/yacut-editor-doubao.zip      — Doubao Office (豆包办公「添加插件」, plugin.json + skills/yacut-editor + skills/yacut-craft, zero MCP)
  4. dist/yacut-editor-antigravity.zip — Antigravity full MCP App plugin (includes aux_pane Review Deck + skills/yacut-editor + skills/yacut-craft)
"""

import json
import os
import pathlib
import subprocess
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
CACHE_DIR = ROOT / ".cache" / "external-skills"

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


def resolve_external_skills() -> dict[str, pathlib.Path]:
    print("==> [1/3] Resolving external skills from external-skills.json ...")
    cfg_path = ROOT / "external-skills.json"
    if not cfg_path.is_file():
        sys.exit("Missing external-skills.json")

    cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
    sources = cfg.get("sources")
    if not isinstance(sources, list) or not sources:
        sys.exit("Invalid external-skills.json: expected non-empty 'sources' list")

    resolved: dict[str, pathlib.Path] = {}
    for entry in sources:
        name = entry.get("name")
        repo_url = entry.get("repo")
        ref = entry.get("ref", "main")
        local_env = entry.get("localEnv")
        local_fallback = entry.get("localFallback")
        if not name or not repo_url:
            sys.exit(f"Invalid external skill entry: {entry}")

        repo_dir: pathlib.Path | None = None
        source_label = ""

        # 1. Explicit environment override
        if local_env and os.environ.get(local_env):
            env_path = pathlib.Path(os.environ[local_env]).expanduser().resolve()
            if env_path.is_dir():
                repo_dir = env_path
                source_label = f"env:{local_env} ({env_path})"

        # 2. Local sibling fallback
        if repo_dir is None and local_fallback:
            fb_path = (ROOT / local_fallback).resolve()
            if fb_path.is_dir():
                repo_dir = fb_path
                source_label = f"localFallback ({fb_path})"

        # 3. Shallow git clone into .cache/external-skills/<name>
        if repo_dir is None:
            CACHE_DIR.mkdir(parents=True, exist_ok=True)
            cached = CACHE_DIR / name
            if (cached / ".git").is_dir():
                subprocess.run(
                    ["git", "-C", str(cached), "fetch", "--depth", "1", "origin", ref],
                    check=True,
                )
                subprocess.run(
                    ["git", "-C", str(cached), "checkout", "FETCH_HEAD"],
                    check=True,
                )
            else:
                subprocess.run(
                    ["git", "clone", "--depth", "1", "--branch", ref, repo_url, str(cached)],
                    check=True,
                )
            repo_dir = cached
            source_label = f"git:{repo_url}@{ref}"

        skill_dir = repo_dir / "skills" / name
        skill_md = skill_dir / "SKILL.md"
        if not skill_md.is_file():
            sys.exit(f"External skill '{name}' missing SKILL.md at {skill_md}")

        skill_text = skill_md.read_text(encoding="utf-8")
        if not skill_text.startswith("---") or f"name: {name}" not in skill_text or "description:" not in skill_text:
            sys.exit(f"Invalid YAML frontmatter in external skill {skill_md}")

        resolved[name] = skill_dir
        print(f"  [OK] {name} <- {source_label}")

    return resolved


def validate_manifests() -> None:
    print("==> [2/3] Validating JSON manifests & skill/rule metadata ...")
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


def _write_dir_to_zip(zf: zipfile.ZipFile, src_dir: pathlib.Path, arc_prefix: str = "") -> None:
    prefix = arc_prefix.strip("/")
    for p in sorted(src_dir.rglob("*")):
        if p.is_file() and p.name not in IGNORED_NAMES:
            rel = p.relative_to(src_dir).as_posix()
            arcname = f"{prefix}/{rel}" if prefix else rel
            zf.write(p, arcname)


def build_zips(external_skills: dict[str, pathlib.Path]) -> None:
    print("==> [3/3] Building clean platform-named ZIP archives ...")
    DIST.mkdir(parents=True, exist_ok=True)
    skill_dir = ROOT / "skills" / "yacut-editor"
    craft_dir = external_skills.get("yacut-craft")
    if craft_dir is None:
        sys.exit("Missing required external skill 'yacut-craft'")

    # Remove any legacy/old-named ZIPs so dist/ only contains the 4 clear platform archives.
    for old_zip in DIST.glob("*.zip"):
        old_zip.unlink()

    # 1. Universal pure-CLI Skill ZIP (SKILL.md at archive root + yacut-craft references merged under references/craft/, zero MCP).
    common_zip = DIST / "yacut-editor-common.zip"
    with zipfile.ZipFile(common_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        _write_dir_to_zip(zf, skill_dir)
        craft_refs = craft_dir / "references"
        if craft_refs.is_dir():
            _write_dir_to_zip(zf, craft_refs, "references/craft")

    # 2. Standalone YACut Craft Skill ZIP (SKILL.md at archive root, zero MCP).
    craft_zip = DIST / "yacut-craft-common.zip"
    with zipfile.ZipFile(craft_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        _write_dir_to_zip(zf, craft_dir)

    # 3. Doubao Office (豆包办公「添加插件」直接上传 — plugin.json + skills/yacut-editor + skills/yacut-craft, zero MCP).
    doubao_zip = DIST / "yacut-editor-doubao.zip"
    with zipfile.ZipFile(doubao_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        for rel in PURE_SKILL_PLUGIN_FILES:
            p = ROOT / rel
            if p.is_file():
                zf.write(p, rel)
        _write_dir_to_zip(zf, skill_dir, "skills/yacut-editor")
        _write_dir_to_zip(zf, craft_dir, "skills/yacut-craft")

    # 4. Antigravity full MCP App plugin ZIP (includes both skills/yacut-editor and skills/yacut-craft).
    agy_zip = DIST / "yacut-editor-antigravity.zip"
    with zipfile.ZipFile(agy_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        for rel in AGY_PLUGIN_FILES:
            p = ROOT / rel
            if p.is_file():
                zf.write(p, rel)
        _write_dir_to_zip(zf, skill_dir, "skills/yacut-editor")
        _write_dir_to_zip(zf, craft_dir, "skills/yacut-craft")

    print(
        f"  [OK] {common_zip.name} ({common_zip.stat().st_size / 1024:.1f} KiB) -> Universal Skill ZIP (yacut-editor + references/craft/, zero MCP)"
    )
    print(
        f"  [OK] {craft_zip.name} ({craft_zip.stat().st_size / 1024:.1f} KiB) -> Standalone YACut Craft Skill ZIP (aesthetics/pacing/templates, zero MCP)"
    )
    print(
        f"  [OK] {doubao_zip.name} ({doubao_zip.stat().st_size / 1024:.1f} KiB) -> 豆包办公「添加插件」(plugin.json + yacut-editor + yacut-craft, zero MCP)"
    )
    print(
        f"  [OK] {agy_zip.name} ({agy_zip.stat().st_size / 1024:.1f} KiB) -> Antigravity 完整插件 (含右侧 aux_pane MCP App + yacut-editor + yacut-craft)"
    )


def main() -> None:
    external_skills = resolve_external_skills()
    validate_manifests()
    build_zips(external_skills)


if __name__ == "__main__":
    main()
