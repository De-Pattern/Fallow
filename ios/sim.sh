#!/usr/bin/env bash
# The app started on a simulated iPhone: it walks in by itself (-fallowTest), says every five seconds how things stand, and is photographed. What it said and
# the pictures go to build/ios/shots, and from there to a branch of their own that holds nothing else. A simulator is not a phone: it shows that the app starts,
# that the page loads from the bundle and that the game begins, not how fast a phone draws it or what it sounds like.
set -uo pipefail
cd "$(dirname "$0")/.."
OUT=build/ios SH=build/ios/shots ID=io.github.depattern.fallow; [ "${EDITION:-}" = remaster ] && ID="$ID.remaster"; mkdir -p "$SH"
DEV="$(xcrun simctl list devices available -j | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const d=JSON.parse(s).devices,all=[];for(const k of Object.keys(d).sort())if(/iOS/.test(k))for(const v of d[k])if(/^iPhone/.test(v.name))all.push([k,v]);const p=all.filter(a=>/iPhone 1[5-9]( Pro)?$/.test(a[1].name)).pop()||all.pop();console.log(p?p[1].udid+' '+p[1].name+' '+p[0].split('.').pop():'')})")"
echo "simulator: $DEV" | tee "$SH/log.txt"; U="${DEV%% *}"; [ -n "$U" ] || { echo "no simulated iPhone here" | tee -a "$SH/log.txt"; exit 1; }
xcrun simctl boot "$U"; xcrun simctl bootstatus "$U" -b > /dev/null 2>&1
xcrun simctl install "$U" "$OUT/sim/Fallow.app" 2>&1 | tee -a "$SH/log.txt"
xcrun simctl launch "$U" "$ID" -fallowTest 2>&1 | tee -a "$SH/log.txt"
DATA=""; OK=1
for i in $(seq 1 60); do sleep 10
  [ -n "$DATA" ] || DATA="$(xcrun simctl get_app_container "$U" "$ID" data 2>/dev/null || true)"
  L="$DATA/Documents/fallow-log.txt"
  if [ "$i" = 3 ] || [ "$i" = 12 ]; then xcrun simctl io "$U" screenshot "$SH/at-$((i * 10))s.png" > /dev/null 2>&1; fi
  if [ -f "$L" ] && grep -q '"started":true' "$L" && grep -q '"kept":1' "$L"; then OK=0; sleep 15; break; fi
done
xcrun simctl io "$U" screenshot "$SH/end.png" > /dev/null 2>&1
[ -f "$L" ] && { grep -vE '^[0-9:]+  test ' "$L" | head -60; grep -E '^[0-9:]+  test ' "$L" | tail -4; } | tee -a "$SH/log.txt"
ls -l "$DATA/Documents" 2>/dev/null | tee -a "$SH/log.txt"
[ "$OK" = 0 ] && echo "PASSED: the game began on the simulated phone and a file from the page reached the app's documents" | tee -a "$SH/log.txt" || echo "FAILED: the game did not begin within ten minutes" | tee -a "$SH/log.txt"
exit "$OK"
