#!/bin/zsh
# Builds dist-app/Pomodoro.app from the local Electron runtime (no extra tooling).
set -e
cd "$(dirname "$0")"
APP=dist-app/Pomodoro.app
rm -rf dist-app && mkdir dist-app
cp -R node_modules/electron/dist/Electron.app "$APP"
mkdir -p "$APP/Contents/Resources/app"
cp -R package.json index.html electron "$APP/Contents/Resources/app/"
rm -f "$APP/Contents/Resources/default_app.asar"
# App icon from tomoato.jpg (replaces Electron's default electron.icns)
ICONSET=$(mktemp -d)/icon.iconset && mkdir -p "$ICONSET"
for s in 16 32 128 256 512; do
  sips -s format png -z $s $s tomoato.jpg --out "$ICONSET/icon_${s}x${s}.png" >/dev/null
  sips -s format png -z $((s*2)) $((s*2)) tomoato.jpg --out "$ICONSET/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$ICONSET" -o "$APP/Contents/Resources/electron.icns"
P="$APP/Contents/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleName Pomodoro" -c "Set :CFBundleDisplayName Pomodoro" \
  -c "Set :CFBundleIdentifier com.local.pomodoro" "$P"
codesign --force --deep --sign - "$APP"
echo "Built $APP"
