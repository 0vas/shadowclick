#!/bin/bash
# Same pinned dmgbuild toolset as electron-builder, used after Apple staples the app.
set -euo pipefail
umask 022
tool=$1
if [[ "$2" == --prepare ]]; then
  case $(uname -m) in
    arm64) sha=793404d0c96687e27d5ee40a668d498c92e36a64d6c2906df511031adb33cbeb ;;
    x86_64) sha=1664972f9cc2d6e8fce3b63e42cd30078aff602669c5856939c4519921200433 ;;
    *) exit 1 ;;
  esac
  mkdir -p "$tool"
  curl -fsSL --retry 3 -o "$tool/dmg.tgz" "https://github.com/electron-userland/electron-builder-binaries/releases/download/dmg-builder@1.2.5/dmgbuild-bundle-$(uname -m)-75c8a6c.tar.gz"
  echo "$sha  $tool/dmg.tgz" | shasum -a 256 -c -
  tar -xzf "$tool/dmg.tgz" -C "$tool"
  test -x "$tool/dmgbuild"
  exit
fi
app=$2
dmg=$3
volume="ShadowClick $4"
layout="$(dirname "$dmg")/layout.json"
python3 -I - "$app" "$layout" "$volume" <<'PY'
import json, pathlib, sys
app, layout, title = sys.argv[1:]
config = {
 'title': title, 'format':'UDZO', 'filesystem':'HFS+', 'icon-size':100, 'text-size':13,
 'background':str(pathlib.Path('build/install.png').resolve()),
 'window':{'position':{'x':200,'y':180},'size':{'width':560,'height':320}},
 'contents':[{'type':'file','path':app,'x':135,'y':139},
             {'type':'link','path':'/Applications','x':425,'y':139}],
}
pathlib.Path(layout).write_text(json.dumps(config))
PY
"$tool/dmgbuild" -s "$layout" "$volume" "$dmg"
