#!/usr/bin/env bash
# The iPhone app from the built game, with the compiler and nothing else (no Xcode project): needs a Mac with Xcode, and dist/ (npm run build).
#   bash ios/build.sh      build/ios/Fallow-<version>-ios-unsigned.ipa, for a phone, to be signed by whoever installs it (Sideloadly, AltStore, a developer's own key)
#                          build/ios/sim/Fallow.app, the same for the simulator, for ios/sim.sh
set -euo pipefail
cd "$(dirname "$0")/.."
V="$(node -p "require('./package.json').version.replace(/\.0\$/, '')")" OUT=build/ios
echo "fallow $V, $(xcodebuild -version | tr '\n' ' ')"
rm -rf "$OUT"; mkdir -p "$OUT/icons"
# the icon at the sizes a phone and a tablet ask for
for q in "60x60@2x 120" "60x60@3x 180" "76x76@2x~ipad 152" "83.5x83.5@2x~ipad 167"; do set -- $q; sips -z "$2" "$2" ios/icon-1024.png --out "$OUT/icons/AppIcon$1.png" > /dev/null; done
mkdir -p "$OUT/Assets.xcassets/AppIcon.appiconset"; cp ios/icon-1024.png "$OUT/Assets.xcassets/AppIcon.appiconset/icon-1024.png"
echo '{"info":{"author":"xcode","version":1}}' > "$OUT/Assets.xcassets/Contents.json"
echo '{"images":[{"filename":"icon-1024.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}' > "$OUT/Assets.xcassets/AppIcon.appiconset/Contents.json"
make() {   # sdk, target, folder, platform as the list wants it, platform in small letters
  local APP="$OUT/$3/Fallow.app"; mkdir -p "$APP"
  xcrun --sdk "$1" swiftc -target "$2" -O -parse-as-library ios/Main.swift -o "$APP/Fallow" -framework UIKit -framework WebKit -framework AVFoundation
  cp -R dist "$APP/www"; cp "$OUT"/icons/*.png "$APP/"
  sed -e "s/@VERSION@/$V/" -e "s/@BUILD@/${GITHUB_RUN_NUMBER:-1}/" -e "s/@PLATFORM@/$4/" -e "s/@platform@/$5/" ios/Info.plist > "$APP/Info.plist"; if [ "${EDITION:-}" = remaster ]; then plutil -replace CFBundleIdentifier -string io.github.depattern.fallow.remaster "$APP/Info.plist"; plutil -replace CFBundleDisplayName -string "Fallow remaster" "$APP/Info.plist"; fi; plutil -lint "$APP/Info.plist"
  printf 'APPL????' > "$APP/PkgInfo"
  # the same icon as the phone's own catalogue of pictures, where the home screen looks first; without it the loose files above still serve
  xcrun actool "$OUT/Assets.xcassets" --compile "$APP" --platform "$5" --minimum-deployment-target 15.0 --app-icon AppIcon --target-device iphone --target-device ipad --output-partial-info-plist "$OUT/$3/icons.plist" > "$OUT/$3/actool.txt" 2>&1 || { echo "actool did not make a catalogue:"; tail -5 "$OUT/$3/actool.txt"; }
  ls "$APP" | head -30; du -sh "$APP"
}
make iphoneos arm64-apple-ios15.0 device iPhoneOS iphoneos
make iphonesimulator "$(uname -m)-apple-ios15.0-simulator" sim iPhoneSimulator iphonesimulator
codesign --force --sign - "$OUT/sim/Fallow.app"
file "$OUT/device/Fallow.app/Fallow"
( cd "$OUT/device" && mkdir Payload && cp -R Fallow.app Payload/ && zip -qry "../Fallow-$V-ios-unsigned.ipa" Payload )
ls -l "$OUT"/*.ipa
