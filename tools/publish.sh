#!/bin/bash
# Rebuild the site and publish it everywhere in one go:
#   1. the GitHub copy (this repo, served by GitHub Pages and hidden from search engines)
#   2. the public copy on Cloudflare Pages, if tools/public.local.json exists on this computer
#
# Usage:  tools/publish.sh "What changed"
#         tools/publish.sh --dry-run      (build both copies, publish nothing)
#
# tools/public.local.json (not in git):
#   {"site": "https://example.com/", "email": "hello@example.com", "cloudflareProject": "my-project", "cfBeaconToken": "optional Web Analytics token"}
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
rm -rf "$REPO/.wrangler"
git add -A
if git diff --cached --name-only | grep -qiE "wrangler|public\.local"; then echo "!! Cloudflare settings were about to be committed; stopping"; exit 1; fi
if git diff --cached --quiet; then echo "   no changes to commit"; else git commit -q -m "$MSG"; fi
git push -q && echo "   pushed"

if [ -f "$CFG" ]; then
  echo "== Publishing the public copy to Cloudflare (static site on Workers, with its own domain)"
  python3 - "$CFG" "$TOOLS/build-public" <<'PY'
import json, sys, datetime
from urllib.parse import urlparse
cfg, out = json.load(open(sys.argv[1])), sys.argv[2]
host = urlparse(cfg['site']).hostname
json.dump({'name': cfg['cloudflareProject'], 'compatibility_date': '2026-11-01',
           'assets': {'directory': out + '/site', 'html_handling': 'auto-trailing-slash'},
           'routes': [{'pattern': host, 'custom_domain': True}, {'pattern': 'www.' + host, 'custom_domain': True}]},
          open(out + '/wrangler.json', 'w'), indent=2)
PY
  # run from the ignored build folder so the tool's own cache (which names the account) never lands in the repo
  (cd "$TOOLS/build-public" && npx --yes wrangler@4 deploy --config wrangler.json)
  rm -rf "$REPO/.wrangler"
fi
echo "== Done"
