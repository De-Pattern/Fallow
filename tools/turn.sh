#!/bin/bash
# (The game in a test browser asks Windows for about 5 GB; when the promise of memory runs out the page dies with no reason given. So the third at a time starts only if 20 GB can still be promised, the second if 13, the first if 6.)
# NEXT=1 puts a run right behind the two that are going.
# Waits its turn for the graphics card, then runs the command given: bash tools/turn.sh node tools/x.mjs ...   First come, first served, two at a time. A ticket whose owner died is passed over after 25 s.
Q=/tmp/fallow-turns; mkdir -p $Q; T=$Q/$(date +%s%N)-$$; [ -n "$NEXT" ] && T=$Q/$(ls $Q 2>/dev/null | sort | sed -n 2p | cut -d- -f1)1-$$; touch $T; (while [ -e $T ]; do touch -c $T; sleep 6; done) & B=$!; trap 'rm -f $T; kill $B 2>/dev/null' EXIT; trap 'exit 143' INT TERM
while :; do find $Q -type f -mmin +0.45 -delete 2>/dev/null; [ -e $T ] || touch $T; ahead=$(ls $Q | sort | grep -n "$(basename $T)" | cut -d: -f1); if [ -n "$ahead" ] && [ "$ahead" -le 2 ]; then free=$(powershell -NoProfile -Command "[int]((Get-CimInstance Win32_OperatingSystem).FreeVirtualMemory/1MB)" 2>/dev/null | tr -d "\r"); need=6; [ "$ahead" = 2 ] && need=13; [ "$ahead" = 3 ] && need=20; [ "$ahead" = 4 ] && need=27; [ "${free:-0}" -ge $need ] && break; sleep 2; fi; sleep 1.5; done
"$@"
