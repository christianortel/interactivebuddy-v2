#!/bin/bash
set -euo pipefail

sdk=$1
case "$sdk" in
  iphoneos) configuration=Release; destination='generic/platform=iOS' ;;
  iphonesimulator) configuration=Debug; destination='generic/platform=iOS Simulator' ;;
  *) echo "Unsupported SDK $sdk" >&2; exit 2 ;;
esac

derived="${RUNNER_TEMP:?}/Classic"
xcodebuild -quiet -project ios/Classic.xcodeproj -scheme Classic \
  -sdk "$sdk" -configuration "$configuration" -destination "$destination" \
  -derivedDataPath "$derived" CODE_SIGNING_ALLOWED=NO ARCHS=arm64 build

app="$derived/Build/Products/$configuration-$sdk/Classic.app"
for asset in web/index.html web/runtime/ruffle.js; do
  test -s "$app/$asset"
  cmp "ios/$asset" "$app/$asset"
done
if [[ -n "$(find "$app" -iname '*.swf' -print -quit)" ]]; then
  echo 'Unexpected movie in the player bundle' >&2
  exit 1
fi

if [[ "$sdk" == iphoneos ]]; then
  xcrun lipo "$app/Classic" -verify_arch arm64
  staging=$(mktemp -d "$RUNNER_TEMP/package.XXXXXX")
  mkdir "$staging/Payload"
  ditto "$app" "$staging/Payload/Classic.app"
  ditto -c -k --norsrc --keepParent "$staging/Payload" "$RUNNER_TEMP/Classic-unsigned.ipa"
  unzip -tq "$RUNNER_TEMP/Classic-unsigned.ipa"
fi
