#!/bin/sh
# Tests the game, and only if everything passes merges the branch into main, which publishes it.
# usage: NODE_MODULES=/path sh build/ship.sh "What changed"     needs a web server at http://localhost:8123 on the repository root
set -e; cd "$(dirname "$0")/.."; node build/bundle.mjs; U=http://localhost:8123/v4/play/; T=$(mktemp -d)
NODE_PATH=$NODE_MODULES $NODE_MODULES/.bin/esbuild build/drive.test.mjs --bundle --platform=node --format=esm --outfile=$T/drive.mjs --log-level=error --define:__STAMP__='""'; (node $T/drive.mjs assets/district.json > $T/drive.log 2>&1 || touch $T/failed) &
# three at a time: every browser here draws in software, and more than that makes the clock, not the game, fail
for set in "loop nav weather" "touch page site" "games menu controls" "cars project"; do for t in $set; do (node build/test.js $U $t > $T/$t.log 2>&1 || touch $T/failed) & done; wait; done
cat $T/*.log | grep -c "^ok" ; if [ -e $T/failed ]; then grep -h FAIL $T/*.log; echo "Not published."; exit 1; fi
B=$(git branch --show-current); git add -A ..; git diff --cached --quiet || git commit -qm "$1"; git push -q origin "$B"; git fetch -q origin main; git checkout -q -B main origin/main; git merge -q --no-ff "$B" -m "Publish: $1" || { git merge --abort; git checkout -q "$B"; exit 1; }; git push -q origin main; git checkout -q "$B"; git merge -q --ff-only main; git push -q origin "$B"; echo "Published $(git log -1 --format=%h main)"
