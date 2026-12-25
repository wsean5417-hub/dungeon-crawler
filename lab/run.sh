#!/bin/bash
# Usage: lab/run.sh <seconds each> [config...]   Spreads the ideas over 3 processes, so the machine keeps one core free.
cd "$(dirname "$0")/.."; out=${OUT:-/tmp/lab}; npx vite build --ssr lab/sim.ts --outDir "$out" --emptyOutDir --logLevel error
f=$(ls "$out"/sim.*js); secs=$1; shift
if [ $# = 0 ]; then mapfile -t all < <(node "$f" list); else all=("$@"); fi
printf '%s\0' "${all[@]}" | xargs -0 -n1 -P${JOBS:-3} node "$f" "$secs"
