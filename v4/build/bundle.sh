#!/bin/sh
# Bundles src/home.js with three.js. Needs: npm i three esbuild   usage: NODE_MODULES=/path/to/node_modules sh v4/build/bundle.sh
cd "$(dirname "$0")/.." && NODE_PATH="$NODE_MODULES" "$NODE_MODULES/.bin/esbuild" src/home.js --bundle --minify --format=esm --target=es2021 --outfile=js/home.js --legal-comments=eof --external:../js/site.js
