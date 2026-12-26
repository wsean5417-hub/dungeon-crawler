#!/bin/bash
# Usage: lab/run.sh <script> [arguments]   Builds lab/<script>.ts and runs it on one core.
cd "$(dirname "$0")/.."; out=${OUT:-/tmp/dungeon-lab}/$1; script=$1; shift
npx vite build --ssr "lab/$script.ts" --outDir "$out" --emptyOutDir --logLevel error --config lab/vite.ts && exec node "$out/$script.js" "$@"
