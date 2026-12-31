#!/usr/bin/env bash
# CI iOS: archivio Release per iPhone vero, senza certificati, e controllo di ciò che Apple guarda.
#   bash tools/ci/ios-archive.sh <percorso .xcarchive>
# L'archivio non si firma con un certificato: farlo richiederebbe un certificato di sviluppo nuovo a ogni
# giro. Si mette una firma «ad hoc» che porta i soli entitlement; quella vera la mette ios-testflight.sh.
set -euo pipefail

ARCHIVE="$1"
LOG="$RUNNER_TEMP/archive.log"

if ! xcodebuild -workspace ios/SiciliaHost.xcworkspace -scheme SiciliaHost -configuration Release \
    -destination 'generic/platform=iOS' -archivePath "$ARCHIVE" CODE_SIGNING_ALLOWED=NO archive > "$LOG" 2>&1; then
  grep -nE "error:|\*\* ARCHIVE FAILED \*\*|The following build commands failed" -A4 "$LOG" | tail -120
  tail -40 "$LOG"
  exit 1
fi
tail -2 "$LOG"

APP="$ARCHIVE/Products/Applications/SiciliaHost.app"
# Prima i framework incorporati: con uno non firmato, codesign rifiuta l'app.
find "$APP/Frameworks" -maxdepth 1 -name '*.framework' -exec codesign --force --sign - {} +
codesign --force --sign - --entitlements ios/SiciliaHost/SiciliaHost.entitlements "$APP"

fail() { echo "::error::$1"; exit 1; }
plist() { /usr/libexec/PlistBuddy -c "Print :$1" "$APP/Info.plist" 2>/dev/null || true; }
echo "Bundle: $(plist CFBundleIdentifier) · versione $(plist CFBundleShortVersionString) ($(plist CFBundleVersion)) · SDK $(plist DTSDKName) · iOS minimo $(plist MinimumOSVersion)"
[ "$(plist CFBundleIdentifier)" = com.siciliahost.app ] || fail "bundle id inatteso"
[ "$(plist CFBundleVersion)" = "$IOS_BUILD_NUMBER" ] || fail "numero di build inatteso"
[ "$(plist ITSAppUsesNonExemptEncryption)" = false ] || fail "manca la dichiarazione sulla crittografia"
[ "$(lipo -archs "$APP/SiciliaHost")" = arm64 ] || fail "l'app non è per il solo arm64"
[ -n "$(plist NSLocationWhenInUseUsageDescription)" ] || fail "manca il testo del permesso di posizione"
MODES=$(plist UIBackgroundModes)
[[ "$MODES" == *location* ]] || fail "manca la modalità in background della guida a piedi"
[[ "$MODES" != *fetch* ]] || fail "modalità in background «fetch» dichiarata e non usata"
# La guida usa solo «mentre usi l'app»: un testo per «sempre» farebbe domandare ad Apple perché.
for key in NSLocationAlwaysUsageDescription NSLocationAlwaysAndWhenInUseUsageDescription; do
  [ -z "$(plist "$key")" ] || fail "$key non deve esserci"
done
[ -f "$APP/PrivacyInfo.xcprivacy" ] || fail "manca il manifesto della privacy"
[ -f "$APP/main.jsbundle" ] || fail "manca il JavaScript dell'app"
[ -f "$APP/Assets.car" ] || fail "manca l'icona"
ENTITLEMENTS=$(codesign -d --entitlements - --xml "$APP" 2>/dev/null | plutil -convert xml1 -o - -)
echo "$ENTITLEMENTS"
[[ "$ENTITLEMENTS" == *applinks:siciliahost.com* ]] || fail "mancano i link universali"
[[ "$ENTITLEMENTS" != *aps-environment* ]] || fail "le notifiche push non si usano: non vanno dichiarate"
echo "Testi dei permessi nell'app:"
grep -oE '<key>NS[A-Za-z]+UsageDescription</key>' <<< "$(plutil -convert xml1 -o - "$APP/Info.plist")" || true
# Apple guarda le API citate nel codice, non quelle usate (ITMS-90683, per email dopo il caricamento).
echo "API sensibili citate nel codice:"
for api in requestAlwaysAuthorization CMMotionActivityManager AVCaptureDevice PHAsset PHPhotoLibrary EKEventStore CNContactStore ATTrackingManager LAContext CBCentralManager; do
  for bin in "$APP/SiciliaHost" "$APP"/Frameworks/*.framework/*; do
    [ -f "$bin" ] && LC_ALL=C grep -aq "$api" "$bin" && echo "  $api in $(basename "$bin")" || true
  done
done
echo "Manifesto della privacy:"
plutil -p "$APP/PrivacyInfo.xcprivacy"
du -sh "$APP"
