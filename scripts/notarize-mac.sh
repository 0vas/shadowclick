#!/bin/bash
# Runs on an isolated macOS signer. Only process a reviewed, pinned ShadowClick ZIP.
set +x
set -euo pipefail
umask 077
die() { echo "$1" >&2; exit 1; }
[[ $# == 4 ]] || die "Expected ZIP SHA-256 VERSION OUTPUT_DIR"
archive=$1
version=$3
out=$4
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die 'Invalid version'
[[ "$(shasum -a 256 < "$archive" | cut -d' ' -f1)" == "$2" ]] || die 'SHA-256 mismatch'
if [[ "$out" != --check-input ]]; then
for name in CSC_LINK CSC_KEY_PASSWORD APPLE_ID APPLE_APP_SPECIFIC_PASSWORD APPLE_TEAM_ID; do
  [[ -n "${!name:-}" ]] || die "Missing $name"
done
fi
[[ $(uname -s) == Darwin ]] || die 'macOS required'
work=$(mktemp -d "${TMPDIR:-/tmp}/shadow-notary.XXXXXXXX")
work=$(cd "$work" && pwd -P)
kc="$work/sign.keychain-db"
restore=0
previous=()
mount="$work/mount"
cleanup() {
  if [[ "$restore" == 1 ]]; then
    security list-keychains -d user -s "${previous[@]}" || true
    security delete-keychain "$kc" >/dev/null 2>&1 || true
  fi
  if [[ -d "$mount/ShadowClick.app" ]]; then hdiutil detach -quiet "$mount" || return; fi
  rm -rf "$work"
}
trap cleanup EXIT
mkdir "$work/stage" "$mount"
ditto -x -k "$archive" "$work/stage"
app="$work/stage/ShadowClick.app"
[[ -d "$app" && ! -L "$app" ]] || die 'Missing ShadowClick.app'
info="$app/Contents/Info.plist"
[[ $(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$info") == app.shadowclick.desktop ]] || die 'Wrong bundle ID'
[[ $(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$info") == "$version" ]] || die 'Wrong version'
for binary in "$app/Contents/MacOS/ShadowClick" "$app/Contents/Resources"/{shadow-relay,shadow-spaces,cloudflared,koffi/darwin_{arm64,x64}/koffi.node} "$app/Contents/Frameworks/Electron Framework.framework/Electron Framework"; do
  for arch in arm64 x86_64; do lipo "$binary" -verify_arch "$arch"; done
done
codesign --verify --strict --deep "$app"
echo 'Verified input'
if [[ "$out" == --check-input ]]; then exit 0; fi
pass=$(openssl rand -hex 32)
while IFS= read -r file; do
  [[ -n "$file" ]] && previous+=("$file")
done < <(security list-keychains -d user | cut -d '"' -f2)
[[ ${#previous[@]} -gt 0 ]] || die 'Missing user keychain list'
restore=1
security create-keychain -p "$pass" "$kc"
security list-keychains -d user -s "$kc" "${previous[@]}"
security set-keychain-settings -lut 3600 "$kc"
security unlock-keychain -p "$pass" "$kc"
printf '%s' "${CSC_LINK#data:application/x-pkcs12;base64,}" | base64 -D > "$work/sign.p12"
security import "$work/sign.p12" -k "$kc" -P "$CSC_KEY_PASSWORD" -T /usr/bin/codesign >/dev/null
rm "$work/sign.p12"
unset CSC_LINK CSC_KEY_PASSWORD
security set-key-partition-list -S apple-tool:,apple:,codesign: -s -k "$pass" "$kc" >/dev/null
unset pass
identity=$(security find-identity -v -p codesigning "$kc" | awk -v team="($APPLE_TEAM_ID)" '/Developer ID Application:/ && index($0,team) {print $2}')
[[ "$identity" =~ ^[0-9a-fA-F]{40}$ ]] || die 'Expected a single Developer ID Application certificate for this team'
security find-identity -v -p codesigning | grep -F "$identity" >/dev/null || die 'Signing keychain unavailable'
echo 'Developer ID ready'
# Keep the keychain private, but allow all users to read the distributed ticket.
umask 022
sign() {
  codesign --force --sign "$identity" --options runtime --timestamp "$@"
}
# Sign from leaves to root. Only Electron processes need JIT execution.
fw="$app/Contents/Frameworks"
resources="$app/Contents/Resources"
electron="$fw/Electron Framework.framework/Versions/A"
for item in "$resources"/{shadow-relay,shadow-spaces,cloudflared} \
  "$resources"/koffi/darwin_{arm64,x64}/koffi.node \
  "$electron"/Libraries/*.dylib "$electron"/Helpers/{app_shim_loader,chrome_crashpad_handler} \
  "$fw/Squirrel.framework/Versions/A/Resources/ShipIt" "$fw"/*.framework; do
  sign "$item"
done
printf '%s\n' '<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict><key>com.apple.security.cs.allow-jit</key><true/></dict></plist>' > "$work/electron.plist"
for item in "$fw"/*.app "$app"; do sign --entitlements "$work/electron.plist" "$item"; done
codesign --verify --deep --strict "$app"
codesign -dv --verbose=4 "$app" 2>"$work/identity"
grep -q '^Authority=Developer ID Application:' "$work/identity"
submit() {
  local result="$work/submission.json"
  xcrun notarytool submit "$1" --apple-id "$APPLE_ID" --password "$APPLE_APP_SPECIFIC_PASSWORD" \
    --team-id "$APPLE_TEAM_ID" --wait --timeout 25m --output-format json > "$result"
  local status id
  status=$(plutil -extract status raw "$result")
  id=$(plutil -extract id raw "$result")
  echo "Apple: $status ($id)"
  if [[ "$status" != Accepted ]]; then
    xcrun notarytool log "$id" --apple-id "$APPLE_ID" --password "$APPLE_APP_SPECIFIC_PASSWORD" \
      --team-id "$APPLE_TEAM_ID" | plutil -extract issues json -o - -
    die 'Apple rejected this submission'
  fi
}
staple() {
  for delay in 0 10 20 40 60; do
    sleep "$delay"
    if xcrun stapler staple "$1"; then xcrun stapler validate "$1"; return; fi
  done
  die 'No ticket received'
}
verify() {
  codesign --verify --deep --strict "$1"
  xcrun stapler validate "$1"
  spctl --assess --type execute --verbose=2 "$1"
}
ditto -c -k --keepParent "$app" "$work/ShadowClick.zip"
submit "$work/ShadowClick.zip"
staple "$app"
chmod 644 "$app/Contents/CodeResources"
verify "$app"
dmg="$work/ShadowClick-$version-universal.dmg"
env -i HOME="$HOME" TMPDIR="${TMPDIR:-/tmp}" PATH=/usr/bin:/bin:/usr/sbin:/sbin \
  /bin/bash scripts/mac-dmg.sh "$RUNNER_TEMP/dmg-tool" "$app" "$dmg" "$version"
codesign --sign "$identity" --timestamp "$dmg"
submit "$dmg"
staple "$dmg"
codesign --verify --strict "$dmg"
spctl --assess --type open --context context:primary-signature -v "$dmg"
hdiutil attach -quiet -readonly -nobrowse -mountpoint "$mount" "$dmg"
verify "$mount/ShadowClick.app"
hdiutil detach -quiet "$mount"
mkdir -p "$out"
# Squirrel.Mac needs the stapled application, never the unsigned build input.
ditto -c -k --keepParent "$app" "$out/ShadowClick-$version-mac-update.zip"
cp "$dmg" "$out/"
shasum -a 256 "$out/$(basename "$dmg")"
