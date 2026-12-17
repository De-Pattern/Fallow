#!/usr/bin/env bash
# An Android emulator on a GitHub machine, waited for until it is up.
set -euo pipefail
export ANDROID_AVD_HOME="$HOME/avd"; mkdir -p "$ANDROID_AVD_HOME"
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules > /dev/null; sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm
CT="$(ls -d "$ANDROID_HOME"/cmdline-tools/*/bin | tail -1)"
yes | "$CT/sdkmanager" "$IMAGE" emulator platform-tools > /dev/null || true
echo no | "$CT/avdmanager" create avd -n phone -k "$IMAGE" -d pixel_6 --force > /dev/null
echo "hw.ramSize=6144" >> "$ANDROID_AVD_HOME"/phone.avd/config.ini; echo "hw.keyboard=no" >> "$ANDROID_AVD_HOME"/phone.avd/config.ini
"$ANDROID_HOME/platform-tools/adb" start-server
nohup "$ANDROID_HOME/emulator/emulator" -avd phone -no-window -no-audio -no-boot-anim -no-snapshot -gpu swangle_indirect -memory 6144 -cores 4 -partition-size 6000 > /tmp/emulator.log 2>&1 &
export PATH="$ANDROID_HOME/platform-tools:$PATH"; echo "$ANDROID_HOME/platform-tools" >> "$GITHUB_PATH"
timeout 600 adb wait-for-device; timeout 600 bash -c 'until [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d "\r")" = 1 ]; do sleep 3; done' || { tail -40 /tmp/emulator.log; exit 1; }
adb shell settings put global window_animation_scale 0; adb shell settings put global hide_error_dialogs 1; adb shell settings put secure immersive_mode_confirmations confirmed; adb shell wm size 540x1200; adb shell wm density 210; adb shell input keyevent 82; echo "the emulator is up"
