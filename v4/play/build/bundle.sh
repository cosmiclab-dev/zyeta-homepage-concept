#!/bin/sh
# Bundles the game. Needs three, @dimforge/rapier3d-compat and esbuild.  usage: NODE_MODULES=/path/to/node_modules sh bundle.sh [look]
cd "$(dirname "$0")/.." || exit 1; B="$NODE_MODULES/.bin/esbuild"; export NODE_PATH="$NODE_MODULES"
[ "$1" = look ] && exec "$B" build/look.src.js --bundle --format=esm --target=es2022 --outfile=build/look.js --log-level=warning
"$B" src/main.js --bundle --minify --format=esm --target=es2022 --outfile=js/play.js --legal-comments=eof --log-level=warning && ls -la js/play.js | awk '{print $5, $9}'
