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
P="$APP/Contents/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleName Pomodoro" -c "Set :CFBundleDisplayName Pomodoro" \
  -c "Set :CFBundleIdentifier com.local.pomodoro" "$P"
codesign --force --deep --sign - "$APP"
echo "Built $APP"
