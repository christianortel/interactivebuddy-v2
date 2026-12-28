#!/bin/bash
set -euo pipefail

app="${RUNNER_TEMP:?}/Classic/Build/Products/Debug-iphonesimulator/Classic.app"
frame="$RUNNER_TEMP/portrait.png"
test -d "$app"
test ! -e "$app/game.swf"

# A 36-byte SWF 8 created just for this test. Its only frame sets a 550x400
# stage to #15D8CB at 40 fps. The file exists only inside the simulator app.
xxd -r -p > "$app/game.swf" <<'HEX'
46575308 24000000
7800055f00000fa000 0028 0100
4411 00000000
4302 15d8cb
4000 0000
HEX

xcrun swiftc ios/checks/check-frame.swift -o "$RUNNER_TEMP/check-frame"
device=$(xcrun simctl list devices available -j | python3 -c '
import json, sys
devices = json.load(sys.stdin)["devices"]
phones = [(tuple(map(int, runtime.split(".iOS-")[1].split("-"))), d["udid"])
          for runtime, entries in devices.items() if ".iOS-" in runtime
          for d in entries if d["name"].startswith("iPhone")]
if not phones:
    sys.exit("No available iPhone simulator")
print(max(phones, key=lambda p: p[0])[1])
')

echo "Booting iPhone $device"
xcrun simctl boot "$device"
for attempt in {1..40}; do
  sleep 3
  if xcrun simctl install "$device" "$app" &&
     xcrun simctl launch "$device" com.christianortel.buddyclassic; then
    break
  fi
  if [[ $attempt == 40 ]]; then exit 1; fi
done
for attempt in {1..20}; do
  sleep 3
  if xcrun simctl io "$device" screenshot "$frame" && "$RUNNER_TEMP/check-frame" "$frame"; then
    exit 0
  fi
done
echo 'The generated Flash frame did not appear in the iPhone player' >&2
xcrun simctl spawn "$device" log show --last 3m --style compact --predicate 'process == "Classic"' | tail -80 || true
exit 1
