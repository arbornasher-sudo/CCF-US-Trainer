#!/usr/bin/env bash
# Rebuilds ../app/body.js, ../app/marks.js, ../app/relief.js and ../app/anat*.js from the source meshes.
# Usage: ./build.sh            everything
#        ./build.sh fast       one part: skin, needle, heart, lung, fast or aorta
# Needs git, Node 20+, and Python 3 with requirements.txt installed.
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p out
part="${1:-all}"; want() { [ "$part" = all ] || [ "$part" = "$1" ]; }
[ -d node_modules ] || npm ci
# The meshes are BodyParts3D (CC BY 4.0). This repository holds a converted copy; its own code is AGPL-3.0, so use only the meshes.
if [ ! -d source ]; then
  git init -q source; git -C source remote add origin https://github.com/Yoosseph/pocus-bedside-simulator
  git -C source fetch -q --depth 1 origin f028fbe046e51e1de942d96418d3f4d51f10802e; git -C source checkout -q FETCH_HEAD
fi
[ -f skin.json ] || node ex.mjs
[ -f parts/idx.json ] || node ex2.mjs
if want skin || [ ! -f b.npz ]; then python3 prep.py; python3 marks.py; python3 relief.py; fi   # body.js, marks.js, relief.js, and b.npz used by every later step
if want needle; then
  for k in ij subclav femoral radial axillary piv knee; do python3 mk.py $k > out/mk_$k.txt & done; wait
  for k in ij subclav femoral radial axillary piv knee; do cp vol_$k.npz base_$k.npz; done
  python3 grow.py; python3 pack.py                                        # anat.js
fi
if want heart; then python3 h2.py; python3 hb.py; fi                      # anat2.js
if want lung; then python3 lb.py; fi                                      # anat3.js
if want fast; then
  for k in ruq luq pelvis; do python3 fb.py $k & done; wait; python3 fpack.py  # anat4.js
fi
if want aorta; then python3 ao.py; python3 apack.py; fi                   # anat5.js
