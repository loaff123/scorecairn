#!/bin/sh
set -eu
mkdir -p dist
node cli.mjs --example city >dist/input.json
node cli.mjs >dist/report.json
node cli.mjs dist/input.json >dist/repeat.json
cmp dist/report.json dist/repeat.json
node cli.mjs --verify dist/report.json
node cli.mjs --challenge dist/input.json >dist/challenge.json
for n in input report challenge;do cmp "dist/$n.json" "evidence/$n.json";done
node tests/core.mjs
node tests/challenge.mjs >dist/boxes.json
cat dist/boxes.json
python3 -B tests/oracle.py >dist/oracle.json
cat dist/oracle.json
if [ "${BENCH:-0}" = 1 ];then
  node tests/bench.mjs
  python3 -B tests/city.py >dist/city.json
  cat dist/city.json
fi
if [ "${BROWSER:-0}" = 1 ];then
  node tests/browser.mjs
fi
