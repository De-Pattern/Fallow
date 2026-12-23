#!/bin/bash
# Waits its turn for the graphics card, then runs the command given: bash tools/turn.sh node tools/x.mjs ...   First come, first served, two at a time. A ticket whose owner died is passed over after 25 s.
Q=/tmp/fallow-turns; mkdir -p $Q; T=$Q/$(date +%s%N)-$$; touch $T; (while [ -e $T ]; do touch -c $T; sleep 6; done) & B=$!; trap 'rm -f $T; kill $B 2>/dev/null' EXIT INT TERM
while :; do find $Q -type f -mmin +0.45 -delete 2>/dev/null; [ -e $T ] || touch $T; ahead=$(ls $Q | sort | grep -n "$(basename $T)" | cut -d: -f1); [ -n "$ahead" ] && [ "$ahead" -le 2 ] && break; sleep 1.5; done
"$@"
