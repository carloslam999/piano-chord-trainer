#!/bin/bash
# Rebuild the site and publish it everywhere in one go:
#   1. the GitHub copy (this repo, served by GitHub Pages and hidden from search engines)
#   2. the public copy on Cloudflare Pages, if tools/public.local.json exists on this computer
#
# Usage:  tools/publish.sh "What changed"
#         tools/publish.sh --dry-run      (build both copies, publish nothing)
#
# tools/public.local.json (not in git):
#   {"site": "https://example.com/", "email": "hello@example.com", "cloudflareProject": "my-project"}
set -euo pipefail

TOOLS="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$TOOLS/.." && pwd)"
MSG="${1:-Update the site}"
DRY=0; [ "${1:-}" = "--dry-run" ] && DRY=1

echo "== Building the GitHub copy"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
python3 "$TOOLS/build_site.py" "$TOOLS" "$TMP" | tail -1 | cut -c1-120
mkdir -p "$TMP/site/assets" && cp -n "$REPO/assets/preview.png" "$TMP/site/assets/" 2>/dev/null || true
rsync -a "$TMP/site/" "$REPO/"

CFG="$TOOLS/public.local.json"
if [ -f "$CFG" ]; then
  echo "== Building the public copy"
  rm -rf "$TOOLS/build-public"; mkdir -p "$TOOLS/build-public"
  python3 "$TOOLS/build_site.py" "$TOOLS" "$TOOLS/build-public" "$CFG" | tail -1 | cut -c1-120
  if grep -rlq "github" "$TOOLS/build-public/site"; then echo "!! the public copy still mentions GitHub; stopping"; exit 1; fi
fi

if [ $DRY = 1 ]; then echo "== Dry run: nothing published. Public copy is in tools/build-public/site"; exit 0; fi

echo "== Publishing the GitHub copy"
cd "$REPO"
git add -A
if git diff --cached --quiet; then echo "   no changes to commit"; else git commit -q -m "$MSG"; fi
git push -q && echo "   pushed"

if [ -f "$CFG" ]; then
  echo "== Publishing the public copy to Cloudflare Pages"
  PROJECT="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["cloudflareProject"])' "$CFG")"
  npx --yes wrangler@4 pages deploy "$TOOLS/build-public/site" --project-name "$PROJECT" --branch main --commit-dirty=true
fi
echo "== Done"
