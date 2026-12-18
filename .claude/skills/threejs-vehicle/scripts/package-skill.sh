#!/usr/bin/env bash
# Build a portable ZIP of this skill (for claude.ai Settings → Skills upload, or ~/.claude/skills/).
# Keeps code, prebuilt dist/, references and the screenshot contact sheets (_*.jpg); drops individual renders.
# usage: bash scripts/package-skill.sh [out.zip]
set -euo pipefail
SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${1:-$SKILL_DIR/../../../skills-dist/threejs-vehicle.zip}"
mkdir -p "$(dirname "$OUT")"
OUT="$(cd "$(dirname "$OUT")" && pwd)/$(basename "$OUT")"
STAGE="$(mktemp -d)"
trap 'rm -rf -- "$STAGE"' EXIT
D="$STAGE/threejs-vehicle"
mkdir -p "$D/screenshots"
cp -r "$SKILL_DIR"/{SKILL.md,lib,examples,scripts,templates,reference,dist} "$D/"
cp "$SKILL_DIR"/screenshots/_*.jpg "$D/screenshots/"
rm -f -- "$OUT"
(cd "$STAGE" && zip -qr9 "$OUT" threejs-vehicle)
echo "wrote $OUT ($(du -h "$OUT" | cut -f1))"
