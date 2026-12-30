#!/usr/bin/env python3
"""Cross-platform YACut-plugin validator, craft drift-checker, and clean ZIP packager.

Verifies that upstream external skills declared in external-skills.json (YACut-craft) are
in byte-for-byte sync with the vendored `skills/yacut-editor/references/craft/` directory
(so both Git-clone installs and ZIP archives carry identical single-entry `yacut-editor`
skills), and produces three clearly named, 100% portable, POSIX-path, __MACOSX-free
archives under dist/:
  1. dist/yacut-editor-common.zip      — Universal pure-CLI Skill ZIP (SKILL.md at root + references/craft/, zero MCP)
  2. dist/yacut-editor-doubao.zip      — Doubao Office (豆包办公「添加插件」, plugin.json + skills/yacut-editor, zero MCP)
  3. dist/yacut-editor-antigravity.zip — Antigravity full MCP App plugin (includes aux_pane Review Deck + skills/yacut-editor)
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


def _collect_rel_files(base_dir: pathlib.Path) -> dict[str, bytes]:
    if not base_dir.is_dir():
        return {}
    out: dict[str, bytes] = {}
    for p in sorted(base_dir.rglob("*")):
        if p.is_file() and p.name not in IGNORED_NAMES:
            rel = p.relative_to(base_dir).as_posix()
            out[rel] = p.read_bytes()
    return out


def resolve_and_verify_external_skills() -> dict[str, pathlib.Path]:
    print("==> [1/3] Resolving external skills & checking vendored references/craft/ sync ...")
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
        refs_dir = skill_dir / "references"
        if not (refs_dir / "aesthetic-guardrails.md").is_file():
            sys.exit(f"External skill '{name}' missing references/aesthetic-guardrails.md at {refs_dir}")

        resolved[name] = skill_dir
        print(f"  [OK] {name} <- {source_label}")

    craft_dir = resolved.get("yacut-craft")
    if craft_dir is None:
        sys.exit("Missing required external skill 'yacut-craft'")

    upstream_files = _collect_rel_files(craft_dir / "references")
    vendored_dir = ROOT / "skills" / "yacut-editor" / "references" / "craft"
    vendored_files = _collect_rel_files(vendored_dir)
    if upstream_files != vendored_files:
        only_up = sorted(set(upstream_files) - set(vendored_files))
        only_ven = sorted(set(vendored_files) - set(upstream_files))
        diff_content = sorted(
            k for k in (set(upstream_files) & set(vendored_files)) if upstream_files[k] != vendored_files[k]
        )
        sys.exit(
            "Drift detected between upstream YACut-craft and skills/yacut-editor/references/craft/!\n"
            f"  missing in vendored: {only_up}\n"
            f"  stale in vendored:   {only_ven}\n"
            f"  content mismatch:    {diff_content}\n"
            "Run `node review-deck/scripts/sync-plugin.mjs` to sync before packaging."
        )
    print(f"  [OK] skills/yacut-editor/references/craft/ ({len(vendored_files)} files in exact sync)")
    return resolved


def validate_manifests() -> None:
    print("==> [2/3] Validating JSON manifests & skill/rule metadata ...")
    if (ROOT / "mcp.json").exists():
        sys.exit(
            "Forbidden root mcp.json detected: non-Antigravity clients must run pure CLI Skill with zero MCP."
        )
    if (ROOT / "skills" / "yacut-craft").exists():
        sys.exit(
            "Unexpected standalone skills/yacut-craft/ detected: YACut-craft must be bundled under skills/yacut-editor/references/craft/."
        )
    if (ROOT / "skills" / "yacut-editor" / "references" / "editorial-craft.md").exists():
        sys.exit(
            "Legacy fallback card skills/yacut-editor/references/editorial-craft.md must be removed (superseded by references/craft/aesthetic-guardrails.md)."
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
        "skills/yacut-editor/references/review-deck.md",
        "skills/yacut-editor/references/inspect/video-inspect.md",
        "skills/yacut-editor/references/inspect/audio-inspect.md",
        "skills/yacut-editor/assets/preview.html",
        "skills/yacut-editor/references/craft/aesthetic-guardrails.md",
        "skills/yacut-editor/references/craft/motion-and-chart-design.md",
        "skills/yacut-editor/references/craft/pacing-and-storyboard.md",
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

    templates_dir = ROOT / "skills/yacut-editor/references/craft/templates"
    template_files = sorted(p for p in templates_dir.glob("*.md") if p.is_file())
    if not template_files:
        sys.exit("No industry templates found under skills/yacut-editor/references/craft/templates/")
    for tpl in template_files:
        expected_link = f"references/craft/templates/{tpl.name}"
        if expected_link not in skill_text:
            sys.exit(f"Industry template '{expected_link}' is not linked in skills/yacut-editor/SKILL.md")
    print(f"  [OK] All {len(template_files)} industry templates linked in skills/yacut-editor/SKILL.md")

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


def build_zips() -> None:
    print("==> [3/3] Building clean platform-named ZIP archives ...")
    DIST.mkdir(parents=True, exist_ok=True)
    skill_dir = ROOT / "skills" / "yacut-editor"

    # Remove any legacy/old-named ZIPs (such as yacut-craft-common.zip) so dist/ only contains the 3 unified archives.
    for old_zip in DIST.glob("*.zip"):
        old_zip.unlink()

    # 1. Universal pure-CLI Skill ZIP (SKILL.md at archive root + bundled references/craft/, zero MCP).
    common_zip = DIST / "yacut-editor-common.zip"
    with zipfile.ZipFile(common_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        _write_dir_to_zip(zf, skill_dir)

    # 2. Doubao Office (豆包办公「添加插件」直接上传 — plugin.json + skills/yacut-editor with references/craft/, zero MCP).
    doubao_zip = DIST / "yacut-editor-doubao.zip"
    with zipfile.ZipFile(doubao_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        for rel in PURE_SKILL_PLUGIN_FILES:
            p = ROOT / rel
            if p.is_file():
                zf.write(p, rel)
        _write_dir_to_zip(zf, skill_dir, "skills/yacut-editor")

    # 3. Antigravity full MCP App plugin ZIP (includes aux_pane Review Deck + skills/yacut-editor with references/craft/).
    agy_zip = DIST / "yacut-editor-antigravity.zip"
    with zipfile.ZipFile(agy_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        for rel in AGY_PLUGIN_FILES:
            p = ROOT / rel
            if p.is_file():
                zf.write(p, rel)
        _write_dir_to_zip(zf, skill_dir, "skills/yacut-editor")

    print(
        f"  [OK] {common_zip.name} ({common_zip.stat().st_size / 1024:.1f} KiB) -> Universal Skill ZIP (yacut-editor + references/craft/, zero MCP)"
    )
    print(
        f"  [OK] {doubao_zip.name} ({doubao_zip.stat().st_size / 1024:.1f} KiB) -> 豆包办公「添加插件」(plugin.json + skills/yacut-editor, zero MCP)"
    )
    print(
        f"  [OK] {agy_zip.name} ({agy_zip.stat().st_size / 1024:.1f} KiB) -> Antigravity 完整插件 (含右侧 aux_pane MCP App + skills/yacut-editor)"
    )


def main() -> None:
    resolve_and_verify_external_skills()
    validate_manifests()
    build_zips()


if __name__ == "__main__":
    main()
