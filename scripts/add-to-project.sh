#!/usr/bin/env bash
# Copies the kit into a project without touching its layout or packages.
# `node bin/glass-kit.mjs init` does the copy, the wiring and the install in one go.
#   scripts/add-to-project.sh <project path> [--dest src/glass] [--with-globe] [--with-mesh] [--force]
set -euo pipefail
[ $# -ge 1 ] || { echo "usage: $0 <project path> [--dest src/glass] [--with-globe] [--with-mesh] [--force]"; exit 1; }
exec node "$(cd "$(dirname "$0")/.." && pwd)/bin/glass-kit.mjs" init "$@" --no-wire --no-install
