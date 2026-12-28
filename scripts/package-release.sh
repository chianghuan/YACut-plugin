#!/usr/bin/env bash
# Package YACut-plugin into clean, marketplace-ready ZIP archives (stripping
# macOS __MACOSX / .DS_Store metadata) and validate all JSON manifests.
#
# TODO: Add frontmatter linter (name/description/i18n limits) and `claude plugin validate` check.

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST_DIR="${ROOT_DIR}/dist"

echo "==> [1/2] Validating JSON manifests ..."
python3 - "${ROOT_DIR}" <<'PY'
import json, pathlib, sys
root = pathlib.Path(sys.argv[1])
manifests = [
    "plugin.json",
    "mcp_config.json",
    "mcp.json",
    "gemini-extension.json",
    ".claude-plugin/plugin.json",
    ".cursor-plugin/plugin.json",
    ".codebuddy-plugin/plugin.json",
    ".agents/plugins/marketplace.json",
]
for rel in manifests:
    p = root / rel
    assert p.exists(), f"Missing manifest: {rel}"
    data = json.loads(p.read_text(encoding="utf-8"))
    if rel in ("mcp_config.json", "mcp.json"):
        assert isinstance(data, dict) and isinstance(data.get("mcpServers"), dict), f"Invalid manifest: {rel}"
    else:
        assert isinstance(data, dict) and data.get("name"), f"Invalid manifest: {rel}"
    print(f"  [OK] {rel}")
PY

echo "==> [2/2] Building clean ZIP bundles (excluding __MACOSX / .DS_Store / .git) ..."
mkdir -p "${DIST_DIR}"
rm -f "${DIST_DIR}/yacut-plugin.zip" "${DIST_DIR}/yacut-editor-skill.zip"

(
  cd "${ROOT_DIR}"
  COPYFILE_DISABLE=1 zip -r "${DIST_DIR}/yacut-plugin.zip" \
    LICENSE README.md plugin.json mcp_config.json mcp.json gemini-extension.json \
    .claude-plugin .cursor-plugin .codebuddy-plugin .agents \
    ai.workbuddy assets rules skills examples mcp \
    -x "*.DS_Store" "__MACOSX/*" "*/__MACOSX/*"
)

(
  cd "${ROOT_DIR}/skills"
  COPYFILE_DISABLE=1 zip -r "${DIST_DIR}/yacut-editor-skill.zip" \
    yacut-editor \
    -x "*.DS_Store" "__MACOSX/*" "*/__MACOSX/*"
)

echo "==> Done:"
ls -lh "${DIST_DIR}/yacut-plugin.zip" "${DIST_DIR}/yacut-editor-skill.zip"
