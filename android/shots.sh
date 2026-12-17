#!/usr/bin/env bash
# What the emulator showed and said, on a branch of its own that holds nothing else.
set -e; mkdir -p build/android/shots; cp build/android/shots-log.txt build/android/shots/log.txt 2>/dev/null || true; tail -c 60000 /tmp/emulator.log > build/android/shots/emulator.txt 2>/dev/null || true
cd build/android/shots; rm -rf .git; git init -q -b android-shots; git add -A; git -c user.name=De-Pattern -c user.email=actions@users.noreply.github.com commit -q -m "Android test screens"
git push -q -f "https://x-access-token:${GITHUB_TOKEN:-$GH_TOKEN}@github.com/$GITHUB_REPOSITORY.git" android-shots
