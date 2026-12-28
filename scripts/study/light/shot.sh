#!/bin/bash
# One lighting study, from the game's own camera. Three to five minutes on two cores.
#   scripts/study/light/shot.sh hall 1280 720 150  20.4 20.2 1  -2.02 0.15 4.3  2.3 out.jpg
#   view, size, rays a pixel, where the owl stands, which way it looks and how far down, camera distance, exposure, picture
# The others: well 23.5 15.7 1.28 -3.08 0.27 4.3 2.3; yard 15.7 26.3 0 -2.8 0.12 4.3 3.1; control 16.1 5.7 4.6 1.42 0.25 4.3 2.1; board (1600 420) 6.8 -5.1 -0.55 1.5708 0 0 3.2
# Needs gcc, and Python with numpy and OpenCV.
set -e
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/../../.." && pwd); out=$(realpath "${12}")
tmp=${TMPDIR:-/tmp}/dead-letter-light; mkdir -p "$tmp"; cd "$tmp"
[ -f vex.tri ] || python3 "$here/mesh.py" "$root"
gcc -O3 -march=native -ffast-math -o pt "$here/pt.c" -lm -lpthread
(cd "$root" && npx tsx "$here/scene.ts" "$1" "$tmp/$1.txt")
./pt "$1.txt" "$1.bin" "$2" "$3" "$4" "$5" "$6" "$7" "$8" "$9" "${10}"
python3 "$here/grade.py" "$1.bin" "$out" "$2" "$3" "${11}"
