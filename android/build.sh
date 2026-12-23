#!/usr/bin/env bash
# The Android app from the built game, with Google's own tools and nothing else (no Gradle): needs ANDROID_HOME, a JDK, and dist/ (npm run build).
#   bash android/build.sh            build/android/fallow-unsigned.apk, aligned, to be signed by tools/android-sign.mjs
#   bash android/build.sh debug      build/android/fallow-debug.apk, signed with a throwaway key, its web view open to a debugger: for the tests only
set -euo pipefail
cd "$(dirname "$0")/.."
KIND="${1:-release}" OUT=build/android
BT="$(ls -d "$ANDROID_HOME"/build-tools/*.*.? | sort -V | tail -1)"
API="$(ls "$ANDROID_HOME/platforms" | grep -E '^android-[0-9]+$' | sort -V | tail -1)"
JAR="$ANDROID_HOME/platforms/$API/android.jar"
V="$(node -p "require('./package.json').version")"
CODE="$(node -p "const [a,b,c]=require('./package.json').version.split('.').map(Number);a*1000000+b*1000+c")"
echo "fallow $V ($CODE), $KIND, $BT, $API"
rm -rf "$OUT/$KIND"; mkdir -p "$OUT/$KIND"/{res,gen,classes,dex,assets/www}
W="$OUT/$KIND"
cp -r dist/. "$W/assets/www/"
cp -r android/res/. "$W/res/"
node android/icons.mjs "$W/res"
"$BT/aapt2" compile --dir "$W/res" -o "$W/res.zip"
# EDITION=remaster: an app of its own, beside the other on the same phone, with its own kept games
cp android/AndroidManifest.xml "$W/manifest.xml"; REN=(); if [ "${EDITION:-}" = remaster ]; then sed -i 's/android:label="Fallow"/android:label="Fallow remaster"/' "$W/manifest.xml"; REN=(--rename-manifest-package io.github.depattern.fallow.remaster); fi
DBG=(); [ "$KIND" = debug ] && DBG=(--debug-mode)
"$BT/aapt2" link -o "$W/base.apk" -I "$JAR" --manifest "$W/manifest.xml" "${REN[@]}" --java "$W/gen" -A "$W/assets" \
  --min-sdk-version 26 --target-sdk-version 35 --version-code "$CODE" --version-name "${V%.0}" "${DBG[@]}" \
  -0 webp -0 glb -0 hdr -0 png -0 ico "$W/res.zip"
javac --release 11 -Xlint:-options -cp "$JAR" -d "$W/classes" $(find android/java "$W/gen" -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$JAR" --output "$W/dex" $(find "$W/classes" -name '*.class')
(cd "$W/dex" && zip -q -X ../base.apk classes.dex)
"$BT/zipalign" -f -p 4 "$W/base.apk" "$W/aligned.apk"
if [ "$KIND" = debug ]; then
  keytool -genkeypair -keystore "$W/debug.p12" -storetype PKCS12 -storepass android -alias d -keyalg RSA -keysize 2048 -validity 30 -dname CN=test > /dev/null 2>&1
  "$BT/apksigner" sign --ks "$W/debug.p12" --ks-pass pass:android --out "$OUT/fallow-debug.apk" "$W/aligned.apk"; ls -l "$OUT/fallow-debug.apk"
else cp "$W/aligned.apk" "$OUT/fallow-unsigned.apk"; ls -l "$OUT/fallow-unsigned.apk"; fi
