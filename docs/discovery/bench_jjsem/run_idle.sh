#!/bin/sh
# P-2026-12-13-0311: the idle rerun, bench A then bench B, each behind waitidle.mjs. From the repo root:
#   sh docs/discovery/bench_jjsem/run_idle.sh
# Results in docs/discovery/bench_jjsem/results/idle/ (load.txt, benchA.txt/.json, benchB.txt/.json).
set -e
D=docs/discovery/bench_jjsem
R=$D/results/idle
T=${TMPDIR:-/tmp}/bench_jjsem
mkdir -p "$R"
: > "$R/load.txt"
node $D/waitidle.mjs benchA >> "$R/load.txt"
node $D/build.mjs > "$R/benchA.txt"
cp "$T/benchA.json" "$R/benchA.json"
echo "[benchA] end $(date -u +%Y-%m-%dT%H:%M:%SZ); uptime: $(uptime)" >> "$R/load.txt"
node docs/discovery/bench_ol_det/gen_det.mjs
node $D/hand/gen_hand.mjs
node $D/waitidle.mjs benchB >> "$R/load.txt"
DETR=1 OUT_DIR="$R" node $D/nuxmv.mjs > "$R/benchB.txt"
echo "[benchB] end $(date -u +%Y-%m-%dT%H:%M:%SZ); uptime: $(uptime)" >> "$R/load.txt"
