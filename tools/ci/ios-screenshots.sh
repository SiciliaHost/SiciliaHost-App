#!/usr/bin/env bash
# CI iOS: installa l'app sul simulatore, la avvia e fotografa le schermate principali e quelle di
# prova (aperte con i deep link siciliahost://). Fallisce se l'app si chiude.
#   bash tools/ci/ios-screenshots.sh <percorso .app> <cartella di uscita>
set -euo pipefail

APP="$1"
OUT="$2"
BUNDLE=com.siciliahost.app
SCHEME=siciliahost
mkdir -p "$OUT"

# Un iPhone «Pro» sul runtime iOS più recente disponibile.
UDID=$(xcrun simctl list devices available -j | node -e '
const { devices } = JSON.parse(require("fs").readFileSync(0, "utf8"));
const runtimes = Object.keys(devices).filter((r) => r.includes("SimRuntime.iOS"))
  .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
for (const runtime of runtimes) {
  const list = devices[runtime];
  const pick = list.find((d) => /^iPhone \d+ Pro$/.test(d.name)) || list.find((d) => d.name.startsWith("iPhone"));
  if (pick) { console.log(pick.udid); process.stderr.write(`Simulatore: ${pick.name} (${runtime})\n`); break; }
}')
[ -n "$UDID" ] || { echo "Nessun simulatore iPhone disponibile"; exit 1; }

boot() {
  xcrun simctl boot "$UDID" 2>/dev/null || true
  xcrun simctl bootstatus "$UDID" -b
}

boot
# Senza questa approvazione `simctl openurl` mostra «Aprire in SiciliaHost?» invece di aprire.
PLIST="$HOME/Library/Developer/CoreSimulator/Devices/$UDID/data/Library/Preferences/com.apple.launchservices.schemeapproval.plist"
mkdir -p "$(dirname "$PLIST")"
[ -f "$PLIST" ] || /usr/bin/plutil -create xml1 "$PLIST"
/usr/libexec/PlistBuddy -c "Add :com.apple.CoreSimulator.CoreSimulatorBridge-->$SCHEME string $BUNDLE" "$PLIST" || true
# Le preferenze si rileggono all'avvio.
xcrun simctl shutdown "$UDID"
boot

xcrun simctl install "$UDID" "$APP"
xcrun simctl spawn "$UDID" log stream --level info --style compact \
  --predicate 'process == "SiciliaHost"' > "$OUT/app.log" 2>&1 &
LOG_PID=$!
trap 'kill $LOG_PID 2>/dev/null || true' EXIT

shot() {
  xcrun simctl io "$UDID" screenshot "$OUT/$1.png"
}

# Il processo dell'app è ancora vivo? (un crash non deve passare per uno screenshot della home di iOS)
# L'uscita si raccoglie prima: con pipefail un «grep -q» in coda può fallire anche quando trova
# (launchctl riceve SIGPIPE). E una voce con PID «-» è un'app già morta.
alive() {
  local jobs pid
  jobs=$(xcrun simctl spawn "$UDID" launchctl list)
  pid=$(awk -v name="UIKitApplication:$BUNDLE" 'index($3, name) == 1 { print $1 }' <<< "$jobs")
  if ! [[ "$pid" =~ ^[0-9]+$ ]]; then
    echo "ERRORE: l'app non è più in esecuzione ($1)"
    shot "errore-$1"
    tail -80 "$OUT/app.log" || true
    cp ~/Library/Logs/DiagnosticReports/SiciliaHost*.ips "$OUT/" 2>/dev/null || true
    exit 1
  fi
}

open_link() {
  # Sui runner Intel `simctl openurl` a volte va in timeout (code=60) con l'app viva: si riprova
  # una volta, poi alive() decide se l'app c'è ancora.
  if ! xcrun simctl openurl "$UDID" "$SCHEME://$1"; then
    echo "openurl $1 non riuscito, riprovo"
    sleep 10
    alive "$2-openurl"
    xcrun simctl openurl "$UDID" "$SCHEME://$1"
  fi
  sleep "$3"
  alive "$2"
  shot "$2"
}

xcrun simctl launch "$UDID" "$BUNDLE"
sleep 30
# La home: ricerca di un luogo con il meteo, megamenù (Palermo, Eventi, Soggiorni, Profilo), Luoghi/Percorsi/La tua giornata, gli slider degli eventi e di Esplora Palermo. Niente case.
# La barra ha cinque voci: Esplora · Palermo · Eventi · Soggiorni · Profilo.
alive 01-esplora
shot 01-esplora

# La schermata del cancello della fase 1, con il deep link.
open_link dev/formati 02-formati-deeplink 15
open_link dev/mappa 03-mappa 20
open_link dev/hub 03b-hub 8
open_link dev/barra 03c-barra 8
open_link eventi 04-eventi 6
# «Soggiorni» sono le case con la ricerca; «I miei soggiorni» ha la sua rotta.
open_link soggiorni 05-soggiorni 8
open_link miei-soggiorni 05b-miei-soggiorni 6
open_link profilo 06-profilo 6

# Fase 3: le schermate delle aree A-D (dati veri del backend pubblico, nessun accesso).
open_link search 08-ricerca 10
open_link accedi 09-accedi 5
open_link registrati 10-registrati 5
open_link messaggi 11-messaggi 5
open_link esperienze 12-esperienze 8
open_link eventi/proponi 13-proponi-evento 5
open_link assistenza 14-assistenza 5
open_link privacy 15-privacy 5
open_link diventa-host 16-diventa-host 5
# Codice inventato: deve mostrare «codice non trovato», non un errore grezzo.
open_link guest/CODICEFINTO0 17-guest-codice-errato 12

# Scheda «Palermo» (la Guida di Palermo nella barra, aperta con il deep link `guida`): i sei
# pulsanti e i sottomondi; le partenze AMAT verso Mondello (senza posizione: la schermata spiega e
# chiede il permesso solo al tocco).
open_link guida 18-palermo 6
open_link guida/aeroporto 19-guida-aeroporto 6
open_link guida/spiagge 20-guida-spiagge 6
open_link guida/cibo 21-guida-cibo 6
open_link guida/musei 22-guida-musei 6
open_link guida/gite 23-guida-gite 6
open_link guida/numeri 24-guida-numeri 6
open_link guida/luoghi 24b-guida-luoghi 10
open_link guida/percorsi 24c-guida-percorsi 6
open_link guida/giornata 24d-guida-giornata 6
open_link "mappa?name=Teatro%20Massimo&lat=38.1203&lng=13.3573&address=Piazza%20Verdi" 24e-mappa-luogo 10
open_link "guida/partenze?name=Mondello&lat=38.2006&lng=13.3221" 25-partenze-amat 10

# Schede di dettaglio: un luogo con la galleria e un percorso a tappe.
open_link guida/luogo/gesu-casa-professa 26-luogo 10
open_link guida/percorsi/barocco 27-percorso 10

# Con il permesso e una posizione simulata ai Quattro Canti: «Intorno a me», la mappa e le partenze.
# Il permesso si dà ad app chiusa: cambiarlo mentre gira la fa terminare dal sistema.
xcrun simctl terminate "$UDID" "$BUNDLE"
xcrun simctl privacy "$UDID" grant location "$BUNDLE"
xcrun simctl location "$UDID" set 38.1157,13.3613
xcrun simctl launch "$UDID" "$BUNDLE"
sleep 15
open_link guida/intorno 28-intorno 15
open_link "mappa?name=Teatro%20Massimo&lat=38.1203&lng=13.3573&address=Piazza%20Verdi" 29-mappa-posizione 12
open_link "guida/partenze?name=Mondello&lat=38.2006&lng=13.3221" 30-partenze-posizione 15

# Seconda via per dev/formati, senza deep link: riavvio con l'argomento di lancio. Prova anche
# che Auth riparte da una sessione già inizializzata.
xcrun simctl terminate "$UDID" "$BUNDLE"
sleep 3
xcrun simctl launch "$UDID" "$BUNDLE" -shDevFormati 1
sleep 20
alive 07-formati-riavvio
shot 07-formati-riavvio

echo "Schermate in $OUT:"
ls -la "$OUT"
