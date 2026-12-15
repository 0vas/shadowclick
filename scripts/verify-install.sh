#!/bin/bash
# Exercise a copy after ejecting the DMG, without modifying /Applications or the user's profile.
set -euo pipefail
dmg=$1
version=$2
tmp=$(mktemp -d "${TMPDIR:-/tmp}/sc-launch.XXXXXXXX")
tmp=$(cd "$tmp" && pwd -P)
mnt="$tmp/Volume"
app="$tmp/Applications/ShadowClick.app"
cleanup(){
  if [[ -d "$mnt/ShadowClick.app" ]]; then hdiutil detach -quiet "$mnt" || return; fi
  rm -rf "$tmp"
}
trap cleanup EXIT
mkdir "$mnt" "$tmp/Applications"
codesign --verify --strict "$dmg"
xcrun stapler validate "$dmg"
spctl --assess --type open --context context:primary-signature -v "$dmg"
hdiutil attach -nobrowse -readonly -quiet -mountpoint "$mnt" "$dmg"
[[ "$(readlink "$mnt/Applications")" == /Applications && -s "$mnt/.DS_Store" && -s "$mnt/.background.png" ]]
ditto "$mnt/ShadowClick.app" "$app"
hdiutil detach -quiet "$mnt"
[[ "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$app/Contents/Info.plist")" == "$version" ]]
codesign --verify --deep --strict "$app"
xcrun stapler validate "$app"
spctl --assess --type execute -v "$app"
syspolicy_check distribution "$app"
node scripts/launch-services.cjs "$app" "$tmp/profile"
node scripts/smoke.cjs "$app/Contents/MacOS/ShadowClick"
