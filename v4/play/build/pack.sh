#!/bin/sh
# Squeezes models from Blender into assets/.  usage: NODE_MODULES=/path sh pack.sh OUT name...
A="$(dirname "$0")/../assets"; O="$1"; shift
for n in "$@"; do "$NODE_MODULES/.bin/gltf-transform" meshopt "$O/$n.glb" "$A/$n.glb" --quantize-position $([ $n = city ] && echo 16 || echo 14) --quantize-texcoord 14 --quantize-color 10 >/dev/null && gzip -9nf "$A/$n.glb" && ls -la "$A/$n.glb.gz" | awk '{print $5, $9}'; done
# phones get the same city with coarser hidden data (light directions, light map places, colours). Simplifying the shapes was tried and rejected: wires turn into bands
for n in "$@"; do [ "$n" = city ] && "$NODE_MODULES/.bin/gltf-transform" meshopt "$O/city.glb" "$A/city_s.glb" --quantize-position 16 --quantize-normal 8 --quantize-texcoord 13 --quantize-color 8 >/dev/null && gzip -9nf "$A/city_s.glb"; done; true
