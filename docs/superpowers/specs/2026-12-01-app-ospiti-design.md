# App ospiti SiciliaHost (iOS + Android) — design

Data: 2026-12-01. Stato: approvato (le decisioni le ha prese l'orchestratore su delega esplicita del titolare: «rispondi al posto mio»).

## 1. Cosa costruiamo

Una **nuova app separata** per i viaggiatori, «SiciliaHost», su App Store e Play Store, che porta in app **tutto il sito pubblico siciliahost.com per gli ospiti**: cercare case, scheda casa, prenotare, pagina della caparra, eventi, account, «I miei soggiorni», messaggi con l'host, Guest Hub. Le app host esistenti (CactusHost su Android, SiciliaHost Manager su iOS) restano gli strumenti di lavoro e non vengono toccate.

Fuori dall'app (scelta): il pannello host `/host/*` (c'è già nelle app host), l'accettazione degli inviti `/invito/*` (resta all'app host), qualunque pagamento in app (la caparra si versa all'host fuori dalla piattaforma: niente acquisti in-app, niente Stripe). «Diventa host» è una schermata informativa che apre il sito/lo store dell'app host.

## 2. Approccio scelto: Expo (React Native, TypeScript), un solo codice per le due piattaforme

Alternative valutate:
- **Guscio WebView/Capacitor sul sito vivo** — scartata: Google blocca l'accesso OAuth dentro le WebView (`disallowed_useragent`) e Apple rifiuta i siti impacchettati (linea guida 4.2).
- **Due app native (Compose + SwiftUI)** — scartata: ogni funzione due volte, in 4 lingue, da tenere allineata al sito per sempre; il titolare lavora su Windows e l'iOS si compila solo in CI.
- **Expo / React Native (scelta)** — un codice, interfaccia nativa (supera la 4.2), stesso linguaggio del sito (TypeScript): si **riusano tali e quali** i cataloghi `messages/*.json` del sito (formato ICU di next-intl, letti con `use-intl`, il nucleo di next-intl) e i moduli di logica pura del sito (anteprima prezzo, politica della caparra, tipi). Android si compila in locale su Windows, iOS su GitHub Actions (macOS).

Il backend **non cambia**: tutte le pagine ospite del sito leggono dati da endpoint pubblici HTTP (`searchProperties`, `getPropertyDetail`, `getPropertyAvailability`, `listEvents`, `getEventDetail`, `submitEventProposal`, `sendSupportMessage`) e da callable (`createDirectBooking`, `getDepositPayment`, `exchangeGuestHubCode`, `getGuestHubData`, `listMyBookings`, `getMyGuestHubData`, `redeemGuestHubCode`, `getMyProfile`, `updateMyProfile`, `deleteMyAccount`, `startConversation`, `listConversations`, `getConversation`, `sendMessage`, `getMessagingStatus`). Fonte di verità per firme e forme: `../Siciliahost.it/site/src/lib/api.ts` e `../Siciliahost.it/site/src/lib/firebase.ts` (e i loro tipi). Progetto Firebase `siciliahostmanager`, Functions in `us-central1`. **Nessun deploy di Functions, regole o sito fa parte di questo progetto.**

## 3. Identità tecnica

- Repo: `C:\Users\Aless\Desktop\PROGETTI\SIciliahost\SiciliaHost-App`, ramo `main`; remoto privato `github.com/SiciliaHost/SiciliaHost-App` (serve per la CI iOS).
- Nome «SiciliaHost», bundle id / package `com.siciliahost.app`, Apple Team `4D6QBBJVG5`. iPhone + telefoni Android (tablet: layout che regge, non ottimizzato). iOS 15.1+ / Android 7+ (minimi di Expo).
- Expo SDK stabile più recente (`create-expo-app@latest`, template TypeScript), **Expo Router** (rotte a file), **dev build / prebuild** (non Expo Go: servono moduli nativi per Google/Apple Sign-In). Nessun account Expo/EAS richiesto: build Android con Gradle in locale, iOS con `expo prebuild` + `xcodebuild` in GitHub Actions.
- **`ios/` e `android/` non si committano** (`.gitignore`): li rigenera `npx expo prebuild`; tutta la configurazione nativa sta in `app.config.ts` e nei config plugin.
- **Percorsi lunghi su Windows**: CMake/ninja della build Android si rompono oltre 260 caratteri. La build Android si fa **solo nel checkout principale** (`SiciliaHost-App`), mai nei worktree delle sessioni, che eseguono solo `npm run verify`.
- **Segreti**: mai copiare nel repo `SECRETS.md`, `*adminsdk*.json`, `siciliahostservicekey.json`, `apphosting.yaml` o `firebaseconfig.*` del sito; nell'app entrano solo i valori pubblici `NEXT_PUBLIC_FIREBASE_*` (apiKey web, authDomain, projectId, storageBucket).
- Firebase **JS SDK** (come il sito) con persistenza di Auth su AsyncStorage (`initializeAuth` + `getReactNativePersistence`). Config web pubblica = quella del sito (`NEXT_PUBLIC_FIREBASE_*` in `../Siciliahost.it/apphosting.yaml`, file non tracciato: copiare i valori in `app.config.ts`/`.env` dell'app; sono chiavi web pubbliche, non segreti). Base URL delle funzioni HTTP: `https://us-central1-siciliahostmanager.cloudfunctions.net`.
- Guest Hub anonimo: come il sito, in un'app Firebase **con nome** (`guest-hub`) per non sostituire la sessione dell'account.

## 4. Riuso dal sito: `tools/sync-from-site.mjs`

Script che copia dal repo del sito **a un ref fissato** (predefinito `origin/master`, letto con `git -C ../Siciliahost.it show <ref>:site/...`, **mai dal working tree**, che può essere su un altro ramo con modifiche non salvate) dentro `src/site/` (cartella generata e committata, mai modificata a mano, intestazione «file copiato dal sito, ref <sha>»): i cataloghi `src/messages/{it,en,fr,pl}.json` **senza** i namespace che servono solo al sito (`host`, `zones`, e quanto altro non usato dall'app) e i moduli di logica pura che servono (es. `pricePreview.ts`, `cardPrice.ts`, `bookingPolicy.ts`, `types.ts`, `messaging.ts` puro, date/valute). Modalità `--check` (fallisce se la copia è diversa da quella del ref indicato nell'intestazione) eseguita da `npm run verify` **solo in locale**: se `../Siciliahost.it` non esiste (CI) stampa un avviso e passa. Le stringhe **solo dell'app** stanno in `src/i18n/app/<area>.<lingua>.json` (un file per area di funzioni, così le sessioni parallele non si pestano), unite a runtime; le lingue mancanti ripiegano sull'italiano come il sito. Lingua: quella del telefono se tra it/en/fr/pl, altrimenti inglese; modificabile dal Profilo.

## 5. Design

Registro «pagine di navigazione» di `../Siciliahost.it/DESIGN.md` (redesign stile Airbnb del 2026-11-28 con l'identità SiciliaHost): colori `ombra #211E18`, `calce #FBF5E9`, `calce-puro #FFFDF7`, `sole #EBA83B`, `cielo #1C63C4`, `corallo #C9481F`, `verde #2F7A47`; font Bricolage Grotesque (titoli) e Karla (testo) via `expo-font`/`@expo-google-fonts`; bordi sottili, ombre morbide, pulsanti a pillola, raggi morbidi. Logo da `../Siciliahost.it/site/public/brand/` e `LOGO_SICILIAHOST_OFFICIAL*.png`. Niente recensioni, valutazioni o cuori inventati. Token in `src/theme/` (un solo posto); componenti base in `src/ui/`. Testo con ridimensionamento del sistema rispettato (font grandi: niente testo tagliato), contrasto AA, etichette di accessibilità su ogni controllo.

## 6. Navigazione e schermate

Barra a schede in basso: **Esplora** · **Eventi** · **Soggiorni** · **Profilo** (Messaggi raggiungibile dal Profilo e dalle schede soggiorno, con badge non lette da `getMessagingStatus().guest`).

Mappa delle rotte (Expo Router) e **chi le possiede** (vedi §8):

| Rotta | Contenuto | Fonte sul sito | Area |
|---|---|---|---|
| `(tabs)/index` | Home: ricerca a pillola (zona, date, ospiti), griglia case, «Case per zona» | `(main)/page.tsx` | A |
| `search` | Risultati di ricerca con filtri | home/soggiorni | A |
| `zona/[slug]` | Case per zona | `case-vacanza/[zone]` | A |
| `casa/[id]` | Scheda casa: galleria, schede (panoramica, servizi, regole, dintorni, host), mappa dell'area approssimata (mai il pin esatto), calendario disponibilità con prezzi, pulsante «Prenota» → `prenota/[id]`, «Scrivi all'host» → `messaggi/nuovo?casa=` | `property/[id]` | A |
| `prenota/[id]` | Date, ospiti, anteprima prezzo (non autoritativa), promozione, nome/email, navetta, consenso → `createDirectBooking`; errori `payment-details`, `not-found` | `BookingWidget` | B |
| `prenotazione-inviata` | Conferma manuale in attesa | `booking-requested` | B |
| `pagamento/[bookingId]` (param `t`) | Istruzioni caparra: IBAN copiabile, causale, PayPal.me (apre il browser), scadenza | `pagamento/[bookingId]` | B |
| `accedi`, `registrati` | Email+password (verifica email obbligatoria), Google, Apple (solo iOS), password dimenticata | `accedi`, `registrati` | C |
| `(tabs)/soggiorni` | I miei soggiorni (`listMyBookings`), «Aggiungi con codice» (`redeemGuestHubCode`) | `soggiorni` | C |
| `(tabs)/profilo` | Lingua (`updateMyProfile`), messaggi, assistenza, legali, diventa host, esci, **elimina account** (`deleteMyAccount`, con l'errore `owns-properties`) | `profilo`, `elimina-account` | C |
| `messaggi`, `messaggi/[id]`, `messaggi/nuovo` | Elenco e chat (polling 30 s elenco / 8 s chat, invio ottimista), nuova conversazione | `messaggi` | C |
| `hub/[bookingId]` | Guest Hub di un mio soggiorno (`getMyGuestHubData`) | `soggiorni` → hub | D |
| `guest/[code]` | Guest Hub con codice/link (`exchangeGuestHubCode` → custom token sull'app `guest-hub` → `getGuestHubData`) | `guest/[code]` | D |
| `(tabs)/eventi`, `eventi/[id]`, `eventi/proponi` | Eventi con filtro genere, dettaglio, proposta di un evento | `eventi/*` | D |
| `esperienze` | Esperienze | `esperienze` | D |
| `assistenza`, `privacy`, `termini`, `cookie`, `diventa-host` | Pagine informative / modulo assistenza (`sendSupportMessage`) | omonime | D |

Il Guest Hub (`components` della vista) è uno solo, usato da `hub/[bookingId]` e `guest/[code]`: Wi-Fi (copia), indirizzo e mappa col pin esatto (apre Mappe/Google Maps), check-in/out, regole, consigli locali, recapiti host (`tel:`, `wa.me`).

Mappe: Leaflet in `react-native-webview` con tessere OpenStreetMap (come il sito), intestazione `Referer: https://siciliahost.com/` e attribuzione OSM visibile; un solo componente `src/ui/MapView`. Nessuna chiave Google Maps richiesta.

Collegamenti: schema `siciliahost://` subito. Link universali / App Links per `https://siciliahost.com/guest/*`, `/*/property/*`, `/*/eventi/*`, `/*/pagamento/*`: l'app li dichiara (`associatedDomains`, `intentFilters` con `autoVerify`), il sito andrà aggiornato (`apple-app-site-association` e `assetlinks.json`, aggiungendo `4D6QBBJVG5.com.siciliahost.app` e il package `com.siciliahost.app` accanto a CactusHost, che tiene `/invito/*`): **modifica preparata su un ramo del sito, non pushata** (la pubblica il titolare con l'app).

## 7. Errori, dati sensibili, qualità

- Ogni chiamata passa da un client unico (`src/api/`) che traduce gli errori Firebase/HTTP in chiavi di messaggio; nessuna schermata mostra testo d'errore grezzo. Stati vuoti, caricamento (scheletri) e «riprova» ovunque. Rete assente = messaggio chiaro.
- L'anteprima del prezzo è solo indicativa; vale l'importo del server.
- Mai dati reali di ospiti in test, fixture o screenshot (dati inventati).
- Nessun dato del Guest Hub salvato sul telefono oltre alla sessione Firebase.
- Test: `jest-expo` + `@testing-library/react-native` per logica e componenti chiave; `tsc --noEmit`; ESLint; `sync-from-site --check`. Comando unico `npm run verify`.
- CI: GitHub Actions — job Linux `verify` a ogni push; job macOS `ios` (prebuild, `pod install`, `xcodebuild` per simulatore, avvio nel simulatore e screenshot delle schermate principali come artefatto) **solo su `workflow_dispatch` e push su `main`**, con `concurrency` che annulla i giri superati (i minuti macOS costano 10×). Android: `npx expo prebuild -p android` + `gradlew assembleDebug` in locale; APK in `android/app/build/outputs/apk/debug/app-debug.apk`.
- Verifica visiva Android: **niente emulatore salvo richiesta esplicita** (regola del titolare); si verifica con test, build e screenshot della CI iOS. Il titolare proverà l'APK sul telefono.

## 8. Organizzazione del lavoro

- **Fase 1 — Fondamenta (una sessione)**: scaffold Expo, tema e componenti base, font e logo, i18n + sync dal sito, client Firebase/API (tutte le funzioni ospite tipizzate, anche quelle che useranno le altre aree), sessione di accesso (contesto `useAuth`), barra a schede e **file segnaposto per ogni rotta della tabella §6** (le aree sostituiscono solo i propri file), MapView, `npm run verify`, CI, `CLAUDE.md` del repo, prima build Android debug. **Cancello della fase 1**: un giro della CI iOS verde con lo screenshot di una schermata di prova che mostri un plurale ICU, una data e un prezzo in EUR formattati da `use-intl` sul motore Hermes, e la persistenza di Auth inizializzata senza errori (jest gira su Node con ICU completo, il telefono no). Le aree della fase 2 partono solo dopo.
- **Fase 2 — Aree in parallelo (quattro sessioni, ognuna nel proprio worktree e ramo `feat/<area>`)**: A Esplora + scheda casa; B Prenotazione + caparra; C Account, soggiorni, profilo, messaggi; D Eventi, Guest Hub, pagine informative. Regole: ogni area tocca solo le proprie rotte, `src/features/<area>/`, `src/i18n/app/<area>.*.json`; una modifica a `src/ui`, `src/api`, `src/theme` o ai layout è ammessa solo se piccola, additiva e citata nel resoconto finale. Domande → all'orchestratore (sessione madre), mai al titolare.
- **Fase 3 — Integrazione (orchestratore)**: unione dei rami in `main`, `npm run verify`, revisione del codice, build Android, CI iOS verde con screenshot, ramo del sito per i link universali, elenco dei passi che restano al titolare.

## 9. Passi che restano al titolare (non automatizzabili da qui)

Registrare le app `com.siciliahost.app` (iOS e Android) nel progetto Firebase e creare i client OAuth per Google Sign-In (iOS client id, SHA-1 Android); abilitare Apple come provider in Firebase Auth e la capability Sign in with Apple sull'App ID; App Store Connect / Play Console (schede, icone, screenshot, privacy, account revisori); chiave di firma di rilascio; pubblicare il ramo del sito con AASA/assetlinks. Fino ad allora l'accesso con email+password funziona; i pulsanti Google/Apple sono **nascosti** da un interruttore di configurazione finché mancano gli id (un pulsante che non funziona è un rifiuto App Review 2.1); su iOS Google compare solo se compare anche Apple (linea guida 4.8).

## 9-bis. Regole dell'accesso (area C)

- Dopo che l'utente ha verificato l'email nel browser, prima di qualunque callable: `user.reload()` e `getIdToken(true)`, altrimenti il token vecchio dà `email-not-verified`.
- **Elimina account con Apple**: `deleteMyAccount` sul server NON revoca il token Apple. Per un utente con provider `apple.com` l'app chiede una nuova autorizzazione Apple (codice di autorizzazione), chiama `revokeAccessToken` del Firebase JS SDK (verificare che la versione usata lo esponga) e poi `deleteMyAccount`. Errore `owns-properties`: messaggio che rimanda all'app host.

## 10. Fuori ambito v1

Notifiche push, salvataggio offline, preferiti, recensioni, pagamenti in app, tablet ottimizzato, widget, pannello host.
