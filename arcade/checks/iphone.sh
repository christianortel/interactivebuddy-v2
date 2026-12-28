#!/usr/bin/env bash
# Run on a Mac with Xcode and an iOS Simulator runtime installed.
set -euo pipefail
cd "$(dirname "$0")/.."
out="$PWD/output/iphone"
mkdir -p "$out"

xcodebuild -version
project=(-project ios/BuddyLab.xcodeproj -scheme BuddyLab)
verify_game() {
  for asset in index.html style.css *.js fonts/*.woff2 fonts/*.LICENSE; do
    cmp "$asset" "$1/Game/$asset"
    echo "Verified $asset"
  done
}

if [[ ${1:-} == --device ]]; then
  # Compile for physical iPhone hardware without putting signing identities in CI.
  xcodebuild "${project[@]}" -destination 'generic/platform=iOS' \
    -configuration Release -derivedDataPath "$out/DerivedData" CODE_SIGNING_ALLOWED=NO build
  app="$out/DerivedData/Build/Products/Release-iphoneos/BuddyLab.app"
  verify_game "$app"
  xcrun lipo -verify_arch arm64 "$app/BuddyLab"
  stage=$(mktemp -d "$out/Device.XXXXXX")
  ditto "$app" "$stage/Payload/BuddyLab.app"
  ditto -c -k --norsrc --keepParent "$stage/Payload" "$out/BuddyLab-unsigned.ipa"
  unzip -tq "$out/BuddyLab-unsigned.ipa"
  exit 0
fi

# Ask the selected Xcode which simulators can run this scheme, excluding
# placeholders and unavailable runtimes from other installed Xcode versions.
destinations=$(xcodebuild "${project[@]}" -showdestinations)
udid=$(awk '
  /Ineligible destinations/ {exit}
  /platform:[ ]*iOS Simulator/ && /name:[ ]*iPhone/ && match($0,/id: *[A-Fa-f0-9-]+/) {
    id = substr($0,RSTART+3,RLENGTH-3)
    sub(/^ */, "", id)
    print id
    exit
  }' <<< "$destinations")
if [[ -z "$udid" ]]; then
  printf 'No eligible iPhone found. Xcode reported\n%s\n' "$destinations" >&2
  exit 1
fi
echo "Using iPhone simulator $udid"
xcodebuild "${project[@]}" -destination "platform=iOS Simulator,id=$udid" \
  -configuration Debug -derivedDataPath "$out/DerivedData" CODE_SIGNING_ALLOWED=NO build

app="$out/DerivedData/Build/Products/Debug-iphonesimulator/BuddyLab.app"
verify_game "$app"

xcrun simctl bootstatus "$udid" -b
xcrun simctl install "$udid" "$app"
xcrun simctl launch "$udid" com.christianortel.buddylab

# A cold WebKit process may still be drawing the first frame after launch.
for attempt in 1 2 3; do
  sleep 4
  xcrun simctl io "$udid" screenshot --type=png "$out/portrait.png"
  if xcrun swift checks/check-frame.swift "$out/portrait.png"; then
    ditto -c -k --keepParent "$app" "$out/BuddyLab-Simulator.zip"
    exit 0
  fi
  echo "The game was not visible on attempt $attempt."
done
echo "Inspect the portrait screenshot for an empty game or a startup error." >&2
exit 1
