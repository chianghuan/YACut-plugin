#!/usr/bin/env bash
# Package YACut-plugin into clean, marketplace-ready ZIP archives via scripts/package-release.py.

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec python3 "${ROOT_DIR}/scripts/package-release.py"
