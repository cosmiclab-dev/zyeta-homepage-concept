#!/bin/sh
# One model from Blender script to assets.  usage: PY=python NODE_MODULES=... sh model.sh OUT auto
cd "$(dirname "$0")/.." || exit 1; $PY "blender/$2.py" "$1" 2>&1 | grep -E "Error|error|triangles|valid|line [0-9]+|colliders"; sh build/pack.sh "$1" "$2"
[ -f "$1/$2_ao.png" ] && $PY -c "from PIL import Image; Image.open('$1/$2_ao.png').convert('L').save('assets/$2_ao.webp', quality=80, method=6)"
