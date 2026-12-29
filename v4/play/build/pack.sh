#!/bin/sh
# Squeezes models from Blender into assets/.  usage: NODE_MODULES=/path sh pack.sh OUT name...
A="$(dirname "$0")/../assets"; O="$1"; shift
for n in "$@"; do "$NODE_MODULES/.bin/gltf-transform" meshopt "$O/$n.glb" "$A/$n.glb" --quantize-position $(case $n in city*) echo 16;; *) echo 14;; esac) --quantize-texcoord 14 --quantize-color 10 >/dev/null && gzip -9nf "$A/$n.glb" && ls -la "$A/$n.glb.gz" | awk '{print $5, $9}'; done
