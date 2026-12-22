#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR=$(git rev-parse --show-toplevel)
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST_DIR="${APP_DIR}/dist"

tsc -p "${APP_DIR}/tsconfig.dist.json"

# In our monorepo, all dependencies are declared in the repository root;
# We use the repository’s root package-lock.json to pin packages.
cp "${ROOT_DIR}/package-lock.json" "${DIST_DIR}/package-lock.json"
# Use the app’s package.json ("."), but with some overrides from the root package.json ("input").
# This is necessary for generating correct lock-files.
jq '. + (input | {allowScripts,overrides}) | del(.devDependencies, .scripts)' \
  "${APP_DIR}/package.json" \
  "${ROOT_DIR}/package.json" \
  > "${DIST_DIR}/package.json"
# Re-generate package-lock.json and install packages without dev dependencies.
npm prune --omit=dev --prefix "${DIST_DIR}"
