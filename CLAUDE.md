# SiciliaHost — app ospiti (iOS + Android)

App Expo per i viaggiatori di siciliahost.com. Specifica approvata:
`docs/superpowers/specs/2026-12-01-app-ospiti-design.md`. Piani in `docs/superpowers/plans/`.
Il backend (Functions, regole, sito) **non si tocca**: nessun deploy fa parte di questo repo.
Con il titolare si parla in italiano; commit in italiano.

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm run verify` | typecheck, ESLint (zero avvisi), jest, `sync-from-site --check`. Da far passare prima di ogni commit |
| `npm test` / `npx jest __tests__/x.test.ts` | solo i test |
| `npm run sync:site` | rigenera `src/site/` dal sito (`-- --ref <ref>` per un altro ref) |
| `node tools/embed-leaflet.mjs` | rigenera `src/ui/map/leafletAssets.ts` dopo un aggiornamento di leaflet |
| `npx expo install <pacchetto>` | per ogni dipendenza Expo o nativa (mai `npm install` a mano) |
| `npx expo-doctor` | controlla le versioni |

**Android** (solo nel checkout principale `SiciliaHost-App`, **mai in un worktree**: su Windows
CMake si rompe oltre 260 caratteri; i worktree eseguono solo `npm run verify`). Anche nel checkout
principale il limite si supera: `plugins/withShortCmakePaths.js` sposta le cartelle di lavoro C++
in `C:\shcxx\` (solo cache, cancellabile a mano; `SH_CXX_DIR` per cambiarla) e mette
`expo.android.cmakeObjectPathMax=0`, così CMake accorcia i nomi degli oggetti (il valore di Expo,
1024, lo impedisce). Servono tutte e due. `subst` non serve: l'autolinking di Expo torna ai
percorsi di `C:`.

```powershell
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"; npx expo prebuild -p android; cd android; .\gradlew.bat assembleDebug "-PreactNativeArchitectures=arm64-v8a"
```

APK: `android/app/build/outputs/apk/debug/app-debug.apk`. Contiene il bundle JavaScript
(`plugins/withBundledDebug.js`): si installa sul telefono senza Metro. **Niente emulatore** salvo
richiesta esplicita del titolare.

**iOS**: solo in CI (`.github/workflows/ios.yml`, a mano o push su `main`; `[skip ios]` nel
messaggio dell'ultimo commit lo salta; il repo è pubblico, quindi i minuti macOS sono gratuiti).
Tre modi (`-f modo=…`): `simulatore` (predefinito, schermate), `telefono` (archivio per iPhone vero, senza
chiavi né invii), `testflight` (firma e carica: solo se il titolare lo chiede, vedi `docs/testflight.md`). Gli screenshot sono
nell'artefatto `ios-schermate` (`gh run download <id>`): **guardarli**, un giro verde non basta.
Se il job resta in coda e viene annullato dopo 15 minuti («not acquired by Runner», poca capacità
sui runner arm64), non è il codice: `gh workflow run ios.yml -f runner=macos-26-intel` (circa 55
minuti). `macos-15` non va bene: il suo Xcode si ferma alla 26.3 e l'SDK 58 vuole la 26.4.

## Struttura

```
app.config.ts       tutta la configurazione nativa (ios/ e android/ sono generate e ignorate da git)
src/app/            rotte Expo Router (sottili: la logica sta in src/features/<area>/)
src/features/       explore (A), booking (B), account (C), events (D)
src/ui/             componenti base e MapView           (importare da '@/ui')
src/theme/          token di DESIGN.md: unico posto di colori, spazi, font, ombre
src/api/            client unico del backend            (importare da '@/api')
src/auth/           useAuth
src/i18n/           provider, polyfill Intl, app/<area>.<lingua>.json
src/linking/        link di siciliahost.com -> rotte
src/site/           GENERATA dal sito: non modificare a mano
tools/              sync dal sito, Leaflet, script CI
__tests__/          test (mai dentro src/app: lì ogni file è una rotta)
```

## Aree della fase 2 e proprietà dei file

| Area | Rotte in `src/app/` | Cartella e testi |
|---|---|---|
| A Esplora | `(tabs)/index`, `(tabs)/soggiorni` (le case), `search`, `zona/[slug]`, `casa/[id]` | `features/explore`, `explore.*.json` |
| B Prenotazione | `prenota/[id]`, `prenotazione-inviata`, `pagamento/[bookingId]` | `features/booking`, `booking.*.json` |
| C Account | `accedi`, `registrati`, `miei-soggiorni`, `(tabs)/profilo`, `messaggi/*` | `features/account`, `account.*.json` |
| D Eventi e Hub | `hub/[bookingId]`, `guest/[code]`, `(tabs)/eventi`, `eventi/*`, `esperienze`, `assistenza`, `privacy`, `termini`, `cookie`, `diventa-host` | `features/events`, `events.*.json` |

- Ogni area lavora nel proprio worktree e ramo `feat/<area>` e tocca **solo** i propri file.
- `src/ui`, `src/api`, `src/theme`, i layout: solo modifiche piccole, additive e citate nel
  resoconto finale. `core.*.json` è delle fondamenta.
- Ogni segnaposto ha il commento «Area X — sostituire». La schermata nuova conserva
  `testID="route:<file>"` sul contenitore (di norma `<Screen testID=…>`) **in ogni suo stato,
  anche mentre carica**: lo controlla `__tests__/routes.test.tsx`. Le aree **non modificano quel
  test** (il backend vi è già finto e non risponde mai): scrivono i propri in file nuovi.
  Tutti i segnaposto sono stati sostituiti (fase 3): `src/ui/Placeholder.tsx` non esiste più.
- Metro esclude `.claude/` (`metro.config.js`, come jest ed ESLint): la build Android nel
  checkout principale funziona anche con i worktree delle sessioni presenti (provato in fase 3).
- Domande: alla sessione orchestratrice, mai al titolare.

## Come si scrive una schermata

```tsx
import { useTranslations } from 'use-intl';
import { searchProperties } from '@/api';
import { Button, ErrorState, Header, LoadingState, Screen, TAB_EDGES } from '@/ui';

const t = useTranslations('searchBar');        // catalogo del sito
const a = useTranslations('app.explore');      // src/i18n/app/explore.<lingua>.json
```

- **Testi**: prima il catalogo del sito; le stringhe solo dell'app in `app/<area>.it.json` (più
  en/fr/pl: ciò che manca ripiega sull'italiano; un test rifiuta chiavi non presenti in italiano).
  Namespace del sito esclusi: `host`, `seo` (`EXCLUDED_NAMESPACES` in
  `tools/sync-from-site.mjs`; per riaverne uno si toglie da lì e si rifà il sync).
- I tipi di `use-intl` non conoscono le chiavi: dove TypeScript protesta si tipizza `t` sul posto
  (vedi `src/ui/Header.tsx`).
- **Lingua**: `useLanguage()` da `@/i18n` → `{ language, setLanguage, ready }`. Il Profilo chiama
  `setLanguage` e, se connessi, `updateMyProfile`. Per le email di Firebase impostare
  `accountAuth().languageCode`.
- **Testi del backend** (`MultilingualText`): `localizedText(testo, language)` di `@/site/localizedText`.
- **Backend**: solo funzioni di `@/api` (stessi nomi del sito; `sendMessage` = `sendChatMessage`).
  Le letture e le callable lanciano `ApiError` (`key`, `code`, `details`); `getPropertyDetail` e
  `getEventDetail` danno `null` se non esiste. I tre moduli (`submitEventProposal`,
  `sendHostMessage`, `sendSupportMessage`) non lanciano: `{ ok: false, error }`.
  `loadGuestHub(code)` lancia `GuestHubNotFoundError` per un codice inesistente.
- **Errori a schermo**: `<ErrorState error={e} onRetry={…} />`, oppure `t(errorMessageKey(e))`.
  Mai testo grezzo. Errori di accesso: `authErrorKey` di `@/site/authErrors` (namespace
  `auth.errors` del sito); `isEmailNotVerifiedError`/`isRecentLoginRequiredError` di
  `@/site/accountErrors`.
- **Sessione**: `useAuth()` da `@/auth` → `{ user, loading, emailVerified, signOut, refreshUser }`.
  Dopo la verifica dell'email chiamare `refreshUser()` prima di qualunque callable (§9-bis).
  Azioni di accesso: `firebase/auth` con `accountAuth()`.
- **Pulsanti Google/Apple**: mostrarli solo se `authProviders(Platform.OS)` di `@/config` lo dice.
  I pacchetti `@react-native-google-signin/google-signin` ed `expo-apple-authentication` sono
  installati; gli id si mettono in `app.config.ts` (variabili `GOOGLE_WEB_CLIENT_ID`,
  `GOOGLE_IOS_CLIENT_ID`, `APPLE_SIGN_IN=1`) e il client id web/iOS arriva in `config.auth`.
- **Mappe**: un pulsante che porta a un luogo apre `/mappa` con `placeMapHref()` di `@/features/map`, mai Google/Apple
  Maps (solo il link in fondo a quella schermata, o quando mancano le coordinate). Disegno: solo `<MapView>`. `area` non mostra mai un punto:
  per la scheda casa si usa sempre quella (`publicArea` + `areaRadiusM`), anche se arrivano le
  coordinate esatte. `exact` è per il Guest Hub e il luogo di un evento.
- **Navigazione a piedi** (`src/features/walk/`, rotta `/cammina`): percorso calcolato sul telefono (`engine/`, grafo
  OpenStreetMap incluso, si rigenera con `tools/walk-graph/`), guida e background in `runtime/` (leggere i README). La
  guida continua in background con un servizio in primo piano avviato ad app aperta: **mai** il permesso «Consenti
  sempre», mai geofencing. La posizione resta in memoria: mai salvata, nei log, nelle rotte o in rete. Si avvia solo
  con `<StartWalkButton>`, che la prima volta mostra l'avviso sulla posizione (per Google Play: non toglierlo).
  Il Cactus delle notifiche è in `cactus/`; le curiosità in `stories/` (`tools/walk-stories/`).
- **Luoghi**: ogni luogo della guida ha una scheda (`placeHref(id)`); dove compare il suo nome si usa `<PlaceLink id>`
  (per i piatti `DishLink`), mai dentro una frase. Foto di Wikimedia sempre con `photoSource(uri)`: senza il nostro
  User-Agent rispondono 403.
- **Filtri**: nelle schermate-elenco stanno in un foglio (`FiltersButton` + `FiltersSheet`), non in fila sulla pagina.
- **Design**: `src/theme` e `AppText`/`Button`/`Card`/`Input`; un solo pulsante corallo per
  schermata; JetBrains Mono (`variant="price"|"date"`) solo per prezzi e date; niente
  recensioni, valutazioni o cuori; niente caratteri al posto delle icone (`Icon`); niente
  `fontWeight` con i font del tema; testi senza altezze fisse; etichette accessibili ovunque.

## Trappole

- **SDK 58** è recente: prima di usare un'API di Expo/Router controllare i tipi in
  `node_modules` o `https://docs.expo.dev/versions/v58.0.0/…`. Le schede sono in
  `expo-router/js-tabs`. In `__tests__`, `render`, `renderHook`, `fireEvent` e `renderRouter`
  sono asincroni (`await`).
- **Intl sul telefono non è quello di Node** (jest ha tutto). Visto su iOS (Hermes) in CI il
  2026-12-01: `PluralRules` **manca** (polyfill), `formatRange` **manca** (ripiego «inizio – fine»,
  che non abbrevia: «1 dicembre – 4 dicembre»), `RelativeTimeFormat` e `ListFormat` **assenti**:
  non usare `format.relativeTime`, `format.list` né i due costruttori senza aggiungere un
  polyfill. Date con Europe/Rome, prezzi in EUR e `en-CA` funzionano. Su Android non è verificato.
- `src/i18n/polyfills.ts` e `nativeIntl.ts` dipendono dall'ordine degli import.
- Firebase: solo `accountAuth()`, `guestHubAuth()`, `functionsClient()` di `@/api` (mai `getAuth`
  diretto: perderebbe la persistenza). Nessun dato del Guest Hub salvato sul telefono.
- `react-native-webview`: nel JSX va scritto `<WebView<object>>`.
- Lo strumento di scrittura trasforma ` ` in un carattere vero: ricontrollare le regex.

## Sync dal sito

`tools/sync-from-site.mjs` legge `../Siciliahost.it` (anche da un worktree; altrimenti
`SITE_REPO=…`) **solo con `git show <ref>`**, mai dal working tree, e non fa `fetch`. `src/site/`
non si modifica mai a mano; lo sha è nell'intestazione dei `.ts` e in `src/site/_source.json`.
`--check` confronta con quello sha (non con l'ultimo `origin/master`); in CI il repo del sito non
c'è e il controllo avvisa e passa. Per copiare un modulo in più: elenco `MODULES`.

## Segreti

Mai nel repo né nei log: `SECRETS.md`, `*adminsdk*.json`, `siciliahostservicekey.json`,
`apphosting.yaml`, `firebaseconfig.*`. Nell'app entrano solo i valori web pubblici di Firebase
(già in `app.config.ts`). Mai dati veri di ospiti in test, fixture o screenshot.
`../Siciliahost.it`, `../Androidapp`, `../SiciliaHost-iOS` sono di sola lettura.

## Da sapere

- `sendSupportMessage` è pubblicata ma il suo codice (ramo del sito `feat/pagina-assistenza`) non
  è in `origin/master`: il tipo è scritto in `src/api/forms.ts` e i testi `support.*` non ci sono
  (l'area D li mette in `events.*.json`).
- **Elimina account con Apple** (area C): `revokeAccessToken` del JS SDK esiste ma invia sempre
  `tokenType: ACCESS_TOKEN`, mentre l'accesso nativo Apple restituisce un **codice di
  autorizzazione**: passarlo a `revokeAccessToken` non basta. Via probabile, da verificare: la
  REST `https://identitytoolkit.googleapis.com/v2/accounts:revokeToken?key=<apiKey web>` con
  `{ providerId: 'apple.com', tokenType: 'CODE', token: <codice>, idToken }`.
- Restano al titolare i passi di §9 della specifica. I link universali funzioneranno quando il
  sito pubblicherà AASA e `assetlinks.json` (fase 3).
- `dev/formati` e `dev/mappa` sono le schermate di prova della CI (nessun link ci porta).
