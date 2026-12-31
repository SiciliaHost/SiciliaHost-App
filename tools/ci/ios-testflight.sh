#!/usr/bin/env bash
# CI iOS: firma l'archivio con il certificato gestito da Apple («cloud signing») e lo carica su
# App Store Connect.   bash tools/ci/ios-testflight.sh <percorso .xcarchive>
# Non revoca nessun certificato e non ne crea di locali. Al primo uso Apple può creare quello che gestisce lei.
# Serve una chiave API con ruolo Admin (docs/testflight.md). Il repo è pubblico: niente chiavi nei log e
# niente pacchetto firmato fra gli artefatti, che chiunque potrebbe scaricare.
set -euo pipefail

ARCHIVE="$1"
WORK=$(mktemp -d "$RUNNER_TEMP/testflight.XXXXXX")
trap 'rm -rf "$WORK"' EXIT
KEY="$WORK/AuthKey.p8"
(umask 077; printf '%s\n' "$ASC_PRIVATE_KEY" > "$KEY")

# Il nome del titolare compare nei messaggi di firma: non deve finire in un log pubblico.
redact() {
  sed -E -e 's/(Distribution|Development|Developer): [^"(]*/\1: *** /g' -e 's/([Tt]eam) "[^"]*"/\1 "***"/g' \
    -e 's/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/***/g'
}

export_archive() { # <destination> <cartella>
  cat > "$WORK/options.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>$1</string>
  <key>signingStyle</key><string>automatic</string>
  <key>teamID</key><string>4D6QBBJVG5</string>
  <key>manageAppVersionAndBuildNumber</key><false/>
</dict></plist>
PLIST
  if ! xcodebuild -exportArchive -archivePath "$ARCHIVE" -exportPath "$2" -exportOptionsPlist "$WORK/options.plist" \
      -allowProvisioningUpdates -authenticationKeyPath "$KEY" -authenticationKeyID "$ASC_KEY_ID" \
      -authenticationKeyIssuerID "$ASC_ISSUER_ID" > "$WORK/export.log" 2>&1; then
    { grep -iE "error|failed|denied|permission" "$WORK/export.log" || true; } | sort -u | redact | tail -40
    echo "--- fine del log"
    tail -40 "$WORK/export.log" | redact
    if grep -qi "cloud signing permission" "$WORK/export.log"; then
      echo "::error::La chiave API non può usare la firma gestita da Apple: serve il ruolo Admin (docs/testflight.md)"
    fi
    exit 1
  fi
}

# Prima si firma in locale e si guarda il risultato: i link universali devono essere sopravvissuti.
export_archive export "$WORK/ipa"
unzip -q "$WORK"/ipa/*.ipa -d "$WORK/unzipped"
APP="$WORK/unzipped/Payload/SiciliaHost.app"
codesign --verify --deep --strict "$APP"
ENTITLEMENTS=$(codesign -d --entitlements - --xml "$APP" 2>/dev/null | plutil -convert xml1 -o - -)
[[ "$ENTITLEMENTS" == *applinks:siciliahost.com* ]] || { echo "::error::La firma ha perso i link universali"; exit 1; }
SIGNATURE=$(codesign -dvv "$APP" 2>&1)
[[ "$SIGNATURE" == *"Authority=Apple Distribution"* ]] || { echo "::error::Firma non di distribuzione"; exit 1; }
echo "Firma di distribuzione valida, link universali presenti."

export_archive upload "$WORK/upload"
echo "Caricata la build $IOS_BUILD_NUMBER: in TestFlight compare dopo l'elaborazione di Apple."
