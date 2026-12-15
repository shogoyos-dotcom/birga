#!/usr/bin/env bash
# Job-local disposable AVD only. The guest is offline before any app is installed.
set -Eeuo pipefail
[[ "$GITHUB_ACTIONS" == true && -c /dev/kvm ]]
export ANDROID_AVD_HOME="$RUNNER_TEMP/allwallet-avd"
export QA_DIR="$RUNNER_TEMP/native-qa"
mkdir -p "$QA_DIR" "$ANDROID_AVD_HOME"
exec > >(tee "$QA_DIR/steps.log") 2>&1
mode="$1"
node tools/verify-upgrade-apks.mjs "$mode"
sudo chgrp "$(id -gn)" /dev/kvm
sudo chmod g+rw /dev/kvm
tools="$(dirname "$(find "$ANDROID_HOME/cmdline-tools" -path '*/bin/sdkmanager' | sort -V | tail -1)")"
image='system-images;android-36;google_apis_ps16k;x86_64'
(set +o pipefail; yes | "$tools/sdkmanager" --licenses) >/dev/null
"$tools/sdkmanager" --verbose --install emulator "$image" > "$QA_DIR/sdk.log" 2>&1
curl -fsSL --retry 3 https://dl.google.com/android/repository/platform-tools_r36.0.2-linux.zip -o "$RUNNER_TEMP/tools.zip"
unzip -q "$RUNNER_TEMP/tools.zip" -d "$RUNNER_TEMP/qa-adb"
export PATH="$RUNNER_TEMP/qa-adb/platform-tools:$PATH"
python3 -m pip install --quiet pillow
emu="$ANDROID_HOME/emulator/emulator"
{
  echo "$GITHUB_SHA $ImageOS $ImageVersion"; uname -a
  cat /etc/os-release "$ANDROID_HOME/system-images/android-36/google_apis_ps16k/x86_64/source.properties" "$ANDROID_HOME/emulator/source.properties"
  echo; adb version; node --version; "$tools/sdkmanager" --version
} | tee "$QA_DIR/versions.log"
"$tools/avdmanager" create avd -n allwallet_qa_36_16k -k "$image" <<< no
# Both SwiftShader modes selected the same indirect backend and exited 139
# after WebView allocation warnings. Try Mesa on a fresh guest, still without Vulkan.
"$emu" -avd allwallet_qa_36_16k -port 5554 -no-window -no-audio -no-boot-anim -no-snapshot \
  -memory 4096 -gpu lavapipe -feature -Vulkan -verbose > "$QA_DIR/emulator.log" 2>&1 &
pid=$!
device(){ timeout 20 adb -s emulator-5554 "$@"; }
cleanup(){
  status=$?
  trap - EXIT
  set +e
  device shell dumpsys activity exit-info uz.birga.hamyon.debug > "$QA_DIR/exits.log"
  device logcat -b crash -d > "$QA_DIR/crash.log"
  sudo dmesg -T | grep -Ei 'segfault|out of memory|killed process|qemu|emulator' > "$QA_DIR/host-crash.log"
  if ! kill -0 "$pid" 2>/dev/null; then
    wait "$pid"; echo "Emulator exited $?" | tee -a "$QA_DIR/host-crash.log"
    status=1
  else
    kill "$pid" 2>/dev/null
  fi
  if grep -Eq 'reason=[0-9]+ \((CRASH|CRASH_NATIVE|ANR)\)' "$QA_DIR/exits.log"; then status=1; fi
  # Keep diagnostics, omit credentials and ephemeral emulator auth data.
  sed -i -E '/pubkey|adbkey|authorization:|bearer |access_token|refresh_token|password=|BEGIN .*PRIVATE KEY|grpc.*token/Id' "$QA_DIR"/*.log
  exit "$status"
}
trap cleanup EXIT
for i in {1..100}; do
  [[ "$(device shell getprop sys.boot_completed 2>/dev/null | tr -d '\r' || true)" == 1 ]] && break
  kill -0 "$pid"; sleep 3
done
[[ "$(device shell getprop sys.boot_completed)" == 1 ]]
adb -s emulator-5554 logcat -b all -v threadtime > "$QA_DIR/logcat.log" 2>&1 &
api=$(device shell getprop ro.build.version.sdk)
size=$(device shell getconf PAGE_SIZE)
echo "API=$api PAGE_SIZE=$size"
[[ "$api" == 36 && "$size" == 16384 ]]
device shell cmd connectivity airplane-mode enable
device shell svc wifi disable
device shell svc data disable
device shell settings put system screen_off_timeout 1200000
device shell input keyevent KEYCODE_WAKEUP
device shell wm dismiss-keyguard
device shell am start -W -a android.settings.SETTINGS
# Longer than either previous post-launch crash interval. Exercise system rendering.
for i in {1..8}; do
  sleep 10
  kill -0 "$pid"; device get-state
  device shell input swipe 220 550 220 220 350
done
device shell input keyevent KEYCODE_HOME
echo "PASS system UI without APK for 80 s"
# Five locale changes, full offline restarts and guide restores via UI Automator.
timeout 1650 node tests/upgrade-native.mjs "$mode"
