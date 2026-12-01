# Fase 1 — Fondamenta dell'app ospiti SiciliaHost: piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> Il piano è scritto per essere eseguito dalla sessione che lo ha redatto: riporta per intero decisioni, file, interfacce, casi di test e comandi; il codice per esteso sta nei file del repo, non è duplicato qui.

**Goal:** Un'app Expo che si compila su Android (locale) e iOS (GitHub Actions) con tema, componenti base, i18n sincronizzata dal sito, client tipizzati di tutte le funzioni ospite, sessione di accesso, tutte le rotte segnaposto e `npm run verify` verde.

**Architecture:** Expo Router in `src/app/`; il codice condiviso in `src/{theme,ui,api,auth,i18n,linking}`; `src/site/` è generata da `tools/sync-from-site.mjs` leggendo il repo del sito a un ref fissato; ogni area della fase 2 possiede le proprie rotte, `src/features/<area>/` e `src/i18n/app/<area>.<lingua>.json`.

**Tech Stack:** Expo SDK 58 (React Native 0.88, React 19.3, TypeScript 6), Expo Router 58, Firebase JS SDK, use-intl, react-native-webview + Leaflet, react-native-svg, jest-expo + @testing-library/react-native 14.

**Spec:** `docs/superpowers/specs/2026-12-01-app-ospiti-design.md` (§3, §4, §5, §7, §8 «Fase 1»).

## Global Constraints

- Nome «SiciliaHost», bundle/package `com.siciliahost.app`, schema `siciliahost`, Apple Team `4D6QBBJVG5`.
- `ios/` e `android/` non si committano: tutta la configurazione nativa sta in `app.config.ts` e in `plugins/`.
- Mai nel repo: `SECRETS.md`, `*adminsdk*.json`, `siciliahostservicekey.json`, `apphosting.yaml`, `firebaseconfig.*`.
- `../Siciliahost.it`, `../Androidapp`, `../SiciliaHost-iOS`: sola lettura. Il sito si legge con `git -C ../Siciliahost.it show origin/master:<percorso>`. Mai `git fetch` nel repo del sito.
- Nessun deploy. Niente emulatore Android.
- Mai dati reali di ospiti in test, fixture o screenshot.
- Commit piccoli, in italiano, ultima riga `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Push a gruppi (ogni push su `main` può far partire macOS).
- Dipendenze native o Expo: `npx expo install` (mai `npm install` a mano per queste).
- SDK 58: prima di usare un'API di Expo/Router, controllare i tipi in `node_modules` o la documentazione `https://docs.expo.dev/...md`.

## Rilevazioni fatte prima del piano (valgono per l'esecuzione)

- SDK stabile: 58.1; iOS minimo **16.4** (la specifica dice «minimi di Expo», che oggi sono questi), Xcode ≥ 26.4, `compileSdk` 37.
- `sendSupportMessage` è pubblicata (GET → 405) ma il suo sorgente è solo nel working tree del sito (`feat/pagina-assistenza`, non committato). Firma letta da lì in sola lettura: `POST /sendSupportMessage {name,email,message,language,website}` → `{ok:true}` | `{error}`. Il tipo si scrive a mano in `src/api/`; non entra in `src/site/`. Segnalato all'orchestratore.
- `submitEventProposal` (nome nella specifica) = funzione HTTP `/submitEvent`.
- La apiKey web in `apphosting.yaml` è un riferimento a un secret: il valore pubblico è stato letto dal JavaScript che siciliahost.com serve ai visitatori.
- `ANDROID_HOME` vuota (SDK in `%LOCALAPPDATA%\Android\Sdk`), nessun NDK installato, `LongPathsEnabled=0`.

## Struttura dei file

```
app.config.ts            configurazione Expo (id, link, plugin condizionali, extra pubblici)
plugins/withBundledDebug.js   il debug APK include il bundle JS (il titolare lo prova senza Metro)
tools/sync-from-site.mjs      copia dal sito a ref fissato + --check
tools/sync-lib.mjs            logica pura dello script (testabile)
tools/embed-leaflet.mjs       genera src/ui/map/leafletAssets.ts
src/app/                 rotte (una per riga di §6 + dev/formati, +native-intent, +not-found)
src/theme/               token (unico posto)
src/ui/                  componenti base + MapView
src/api/                 firebase.ts, errors.ts, http.ts, public.ts, callables.ts, guestHub.ts, index.ts
src/auth/                AuthProvider + useAuth
src/i18n/                provider, caricamento cataloghi, polyfill Intl, app/<area>.<lingua>.json
src/linking/rewrite.ts   link del sito → rotte dell'app
src/config.ts            lettura di extra + interruttori Google/Apple
src/features/{explore,booking,account,events}/   cartelle delle aree
src/site/                GENERATA
__tests__/               test (mai dentro src/app)
.github/workflows/{verify,ios}.yml
```

---

### Task 1: Scaffold, configurazione e `npm run verify`

**Files:** `package.json`, `app.config.ts`, `tsconfig.json`, `metro.config.js`, `jest.config.js`, `jest.setup.ts`, `eslint.config.js`, `.gitignore`, `.gitattributes`, `src/config.ts`, `plugins/withBundledDebug.js`, `assets/**`, `src/app/_layout.tsx` + `index` provvisoria, `__tests__/config.test.ts`

**Produces:** `config: { firebase: {apiKey,authDomain,projectId,storageBucket}, functionsBaseUrl: string, auth: {googleWebClientId,googleIosClientId,appleSignIn} }` e `authProviders(platform, auth): { google: boolean; apple: boolean }` da `src/config.ts`.

- [ ] Generare il template `create-expo-app@latest --template default` nello scratchpad; copiare nel repo solo `package.json`, `tsconfig.json`, `.gitignore` (niente demo, `.claude/`, `AGENTS.md`).
- [ ] Ridurre le dipendenze a quelle usate; aggiungere con `npx expo install`: `expo-router expo-constants expo-linking expo-font expo-splash-screen expo-status-bar expo-localization expo-clipboard expo-web-browser expo-apple-authentication expo-build-properties @react-native-google-signin/google-signin react-native-webview react-native-svg @react-native-async-storage/async-storage react-native-safe-area-context react-native-screens firebase use-intl`; font `@expo-google-fonts/{bricolage-grotesque,karla,jetbrains-mono}`; dev: `jest-expo jest @testing-library/react-native test-renderer @types/jest eslint eslint-config-expo`.
- [ ] `metro.config.js`: `resolver.disableHierarchicalLookup` NON serve se la cartella madre `SIciliahost/node_modules` contiene solo cache (verificato: `.vite`, `.vitest-cache`); non lo si imposta, per non rompere le dipendenze annidate di npm.
- [ ] `app.config.ts`: nome, slug `siciliahost`, scheme, `ios.bundleIdentifier`, `android.package`, `ios.appleTeamId`, `ios.associatedDomains: ['applinks:siciliahost.com','applinks:www.siciliahost.com']`, `android.intentFilters` (VIEW, `autoVerify: true`, https, host `siciliahost.com` e `www.`, `pathPrefix` `/guest/` e per ogni lingua `/{it,en,fr,pl}/{property/,eventi,pagamento/}`), `ios.infoPlist.ITSAppUsesNonExemptEncryption=false`, `userInterfaceStyle: 'light'`, plugin `expo-router`, `expo-font`, `expo-splash-screen`, `expo-localization`, `expo-web-browser`, `./plugins/withBundledDebug`; plugin Google **solo se** `GOOGLE_IOS_CLIENT_ID` è valorizzato (`iosUrlScheme` = client id rovesciato), plugin Apple + `ios.usesAppleSignIn` **solo se** `APPLE_SIGN_IN=1`.
- [ ] Test `__tests__/config.test.ts` su `authProviders`: senza id → entrambi false; Android con web id → google; iOS con web+ios id senza Apple → google false (linea guida 4.8); iOS con tutto → entrambi; Apple su Android sempre false.
- [ ] Icone e splash dal logo (`git show origin/master:LOGO_SICILIAHOST_OFFICIAL.png`, `site/public/brand/logo-icon.png`) generate con `sharp` installato nello scratchpad: `assets/images/{icon,adaptive-foreground,splash-icon}.png`.
- [ ] Script npm: `typecheck` = `tsc --noEmit`, `lint` = `eslint . --max-warnings 0`, `test` = `jest --ci`, `sync:site` = `node tools/sync-from-site.mjs`, `sync:check` = `... --check`, `verify` = i quattro in fila.
- [ ] `.gitattributes`: `* text=auto eol=lf` (il confronto del sync non deve rompersi per i CRLF di Windows).
- [ ] `npm run verify` (sync:check aggiunto nel Task 2) → verde. Commit.

### Task 2: `tools/sync-from-site.mjs` e `src/site/`

**Files:** `tools/sync-from-site.mjs`, `tools/sync-lib.mjs`, `src/site/**` (generata), `__tests__/sync-from-site.test.ts`

**Produces:** `src/site/messages/{it,en,fr,pl}.json`, `src/site/<modulo>.ts`, `src/site/_source.json` `{ref, sha, files}`.

- [ ] Elenco copiato tale e quale (da `site/src/lib/`): `types messaging shuttle pricePreview cardPrice bookingPolicy availability dateRange eventDate eventFilters eventPage localizedText stay stayFilters searchQuery serviceCatalog services zones mapConfig mapPins mapsUrl checkoutCountdown authErrors accountErrors`.
- [ ] Moduli di soli tipi estratti con l'API del compilatore TypeScript: `api.ts` (tutte le `export interface`/`export type` di `lib/api.ts`), `firebaseTypes.ts` (da `lib/firebase.ts` solo: `CreateBookingInput StayPriceBreakdown CreateBookingResult DepositInstructions DepositPaymentData GuestHubData AppLanguage MyBooking StartConversationInput`), con i soli import usati. Se un nome richiesto manca → errore.
- [ ] Cataloghi: `site/src/messages/{it,en,fr,pl}.json` senza `EXCLUDED_NAMESPACES = ['host','zones','seo']` (una sola costante).
- [ ] Intestazione TS: `// File copiato dal sito (SiciliaHost, ref <sha>): <percorso>. NON modificare a mano: npm run sync:site`. Per i JSON lo sha sta in `_source.json`.
- [ ] Repo del sito: `SITE_REPO`, poi `<radice>/../Siciliahost.it`, poi accanto al checkout principale (`git rev-parse --git-common-dir`, per i worktree). Solo `git show`/`rev-parse`/`cat-file`.
- [ ] `--check`: rigenera in memoria **dallo sha registrato** e confronta (CRLF normalizzati), segnala anche file in più o mancanti; repo del sito assente → avviso, uscita 0; repo presente ma sha sconosciuto → uscita 1.
- [ ] Test (`sync-lib`): estrazione dei tipi da un sorgente di prova (tiene solo i richiesti e i soli import usati; nome mancante lancia), `stripNamespaces`, `diffTrees` (diverso, mancante, in più, CRLF ignorati). In più un test che i namespace del sito non includano `app`.
- [ ] `npm run sync:site && npm run sync:check` → «allineata a <sha>»; `npm run typecheck` verde su `src/site/`. Commit.

### Task 3: Tema, font, componenti base, MapView

**Files:** `src/theme/{colors,typography,layout,index}.ts`, `src/ui/{Text,Button,Card,Input,Skeleton,StateView,Header,Screen,Icon,Logo,index}.tsx`, `src/ui/map/{MapView.tsx,mapHtml.ts,leafletAssets.ts}`, `tools/embed-leaflet.mjs`, `__tests__/{theme,ui,mapHtml,MapView}.test.ts(x)`

**Produces:** `theme.{colors,spacing,radius,fonts,type,shadow}`; `<AppText variant>`, `<Button label onPress variant loading disabled>`, `<Card framed>`, `<Input label error hint>`, `<Skeleton width height radius>`, `<EmptyState title body actionLabel onAction>`, `<ErrorState messageKey onRetry>`, `<Header title back right>`, `<Screen scroll edges>`, `<Icon name>`, `<Logo size>`, `<MapView center zoom markers area exact onMarkerPress style accessibilityLabel>`.

- [ ] Token da DESIGN.md (frontmatter + «Elevation»: registro di navigazione: ombre `soft`/`lift`, filetti `ombra12`, pillole). Test: i colori coincidono con i valori di DESIGN.md; coral è `#C9481F`; il testo `ombra45` su `calce` ha contrasto ≥ 4.5:1 (calcolato).
- [ ] Font con `useFonts` (Bricolage 500/700/800, Karla 400/500/700, JetBrains Mono 500/700 solo per prezzi e date, regola «biglietto»).
- [ ] Icone: tracciati di `site/src/components/NavIcon.tsx` con react-native-svg, più `back`, `close`.
- [ ] Ogni controllo con `accessibilityRole` ed etichetta; altezza minima 44–48; nessuna altezza fissa sui testi (font grandi).
- [ ] `ErrorState` mostra `t(messageKey)` e il pulsante «Riprova»; test: preme «Riprova» → chiama `onRetry`; non mostra mai testo d'errore grezzo.
- [ ] Leaflet: `tools/embed-leaflet.mjs` scrive JS e CSS di `node_modules/leaflet/dist` in `leafletAssets.ts` (niente CDN).
- [ ] `buildMapHtml(opts)` puro: dati incorporati con `<` → `<`; tessere `TILE_URL` di `src/site/mapConfig`; attribuzione OSM; `<meta name="referrer" content="strict-origin-when-cross-origin">`; area = cerchio cielo senza marcatore con zoom ≤ 15 (`AREA_ZOOM`); `exact` = disco sole; marcatori a pillola con testo via `textContent`.
- [ ] `MapView`: `source={{ html, baseUrl: 'https://siciliahost.com/' }}` (dà il Referer), `originWhitelist={['*']}`, navigazioni esterne aperte con `Linking` e bloccate nella WebView, `onMessage` → `onMarkerPress(id)` con JSON validato.
- [ ] Test mapHtml: contiene attribuzione, referrer, nessun `</script>` iniettabile da un'etichetta ostile; in modalità area non crea marcatori sul centro; zoom iniziale limitato a 15. Test MapView: `baseUrl` corretto, messaggi non validi ignorati. Commit.

### Task 4: i18n

**Files:** `src/i18n/{languages,messages,I18nProvider,intlPolyfills,index}.ts(x)`, `src/i18n/app/{core,explore,booking,account,events}.{it,en,fr,pl}.json`, `__tests__/i18n*.test.ts(x)`

**Produces:** `type AppLanguage`; `resolveLanguage(deviceTags: string[], stored: string|null): AppLanguage`; `getMessages(lang)`; `<I18nProvider>`; `useLanguage(): { language, setLanguage(l: AppLanguage): Promise<void>, ready }`; `nativeIntl: {pluralRules:boolean, formatRange:boolean}`.

- [ ] Lingua: scelta salvata (`AsyncStorage` `sh.language`) → altrimenti la **prima** lingua del telefono se it/en/fr/pl → altrimenti `en`.
- [ ] Stringhe mancanti → italiano (fusione profonda `it` ← `lang`), per sito e app. Cataloghi d'area montati sotto `app.<area>`.
- [ ] Provider `use-intl` con `timeZone="Europe/Rome"`; `onError` non fa crashare (log in dev).
- [ ] Polyfill, importati per primi da `_layout`: prima si registra cosa è nativo (`nativeIntl`), poi `@formatjs/intl-getcanonicallocales`, `intl-locale`, `intl-pluralrules` (con dati it/en/fr/pl) solo se mancano; ripiego di `formatRange` («a – b») solo se manca (usato da `src/site/eventDate`).
- [ ] Test: ripiego sull'italiano; lingua telefono `de` → `en`; `fr-CA` → `fr`; scelta salvata vince; plurale `searchBar.nights` (1 e 3) in it/en/pl; ogni chiave di `<area>.{en,fr,pl}.json` esiste in `<area>.it.json`; nessun namespace del sito si chiama `app`; il ripiego di formatRange funziona con `formatRange` rimosso. Commit.

### Task 5: API, errori, Firebase, sessione

**Files:** `src/api/{errors,http,firebase,public,account,booking,messaging,guestHub,types,index}.ts`, `src/auth/{AuthProvider.tsx,index.ts}`, `src/i18n/app/core.*.json`, `__tests__/api*.test.ts`, `__tests__/auth.test.tsx`

**Produces:**
- `class ApiError extends Error { key: ApiErrorKey; status?: number; code?: string }`, `toApiError(unknown): ApiError`, `errorMessageKey(unknown): \`app.core.errors.${ApiErrorKey}\``.
- Pubblici HTTP: `searchProperties`, `getPropertyDetail` (404 → `null`), `getPropertyAvailability`, `listEvents`, `getEventDetail` (404 → `null`) lanciano `ApiError`; i moduli `submitEventProposal`, `sendHostMessage`, `sendSupportMessage` rispondono `{ok:true,…} | {ok:false,error:string}` come sul sito (rete → `'network'`).
- Callable con gli stessi nomi di `site/src/lib/firebase.ts`: `createDirectBooking`, `getDepositPayment`, `exchangeGuestHubCode`, `signInToGuestHub`, `getGuestHubData`, `loadGuestHub`, `listMyBookings`, `getMyGuestHubData`, `redeemGuestHubCode`, `getMyProfile`, `updateMyProfile`, `deleteMyAccount`, `startConversation`, `listConversations`, `getConversation`, `sendChatMessage`, `getMessagingStatus`. Lanciano `ApiError`.
- `accountAuth()`, `guestHubAuth()`; `useAuth(): { user, loading, emailVerified, signOut(), refreshUser() }`.

- [ ] Chiavi errore: `network timeout not-found unauthenticated email-not-verified recent-login-required permission-denied invalid-argument rate-limited unavailable payment-details owns-properties staff-account dates-unavailable promo-invalid too-many-guests own-property booking-not-confirmed stay-ended generic` — con testo in `core.{it,en,fr,pl}.json` (test: ogni chiave ha il testo in tutte le lingue).
- [ ] Mappatura: `details.reason` (`payment-details`, `owns-properties`, `own-property`, `rate`) ha la precedenza, poi i messaggi esatti del server (`email-not-verified`, `recent-login-required`, `Dates not available`, `Promotion code is not valid or has expired`, `Too many guests for this property`, `Staff accounts cannot be deleted here`, `The booking is not confirmed`, `The stay has ended`), poi il codice `functions/*`. `ApiError.code` e `details` restano quelli del server, così `authErrors`/`accountErrors` del sito continuano a funzionare.
- [ ] `http.ts`: base `config.functionsBaseUrl`, timeout 20 s con `AbortController`, rete → `network`, abort → `timeout`, 429 → `rate-limited`, 5xx → `unavailable`, JSON rotto → `generic`.
- [ ] `firebase.ts`: app `[DEFAULT]` e `guest-hub`; per ciascuna `initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })` una sola volta (cache + `getAuth` solo se `auth/already-initialized`); `functionsClient(name)` inizializza **prima** l'Auth della stessa app.
- [ ] Tipi RN di Firebase: `customConditions: ["react-native"]` (verificare in `expo/tsconfig.base`); annotare se `revokeAccessToken` è esportata (serve all'area C).
- [ ] `useAuth.refreshUser()`: `user.reload()` + `getIdToken(true)` e nuovo render (§9-bis); `signOut()` esce solo dall'account, non dal Guest Hub.
- [ ] Test con `firebase/*` e `fetch` finti: URL e query di `searchProperties`; 404 → null; mappatura errori (tabella completa); `getConversation` omette `after` se non passato; `loadGuestHub` → `GuestHubNotFoundError` su `functions/not-found`, errore di rete non travestito; gli hub usano l'app `guest-hub`; `initializeAuth` chiamata una volta per app; `useAuth` (utente, email verificata, uscita, refresh). Commit.

### Task 6: Rotte, tab, collegamenti, `dev/formati`

**Files:** tutte le rotte di §6 in `src/app/`, `src/app/{_layout,+not-found}.tsx`, `src/app/+native-intent.tsx`, `src/linking/rewrite.ts`, `src/ui/Placeholder.tsx`, `src/app/dev/formati.tsx`, `src/features/*/.gitkeep`, `__tests__/{routes,rewrite,formati}.test.ts(x)`

- [ ] `_layout`: import dei polyfill, splash finché i font non sono pronti, `SafeAreaProvider` → `I18nProvider` → `AuthProvider` → `Stack` (`headerShown: false`, sfondo calce), `ErrorBoundary` tradotto.
- [ ] `(tabs)/_layout`: `Tabs` da `expo-router/js-tabs`, Esplora/Eventi/Soggiorni/Profilo con le icone del sito, attiva ombra, inattive ombra45, fondo calcePuro.
- [ ] Un file per riga di §6, prima riga `// Area X — sostituire`, schermata `<Placeholder>` con `testID="route:<file>"`.
  A: `(tabs)/index search zona/[slug] casa/[id]` · B: `prenota/[id] prenotazione-inviata pagamento/[bookingId]` · C: `accedi registrati (tabs)/soggiorni (tabs)/profilo messaggi/index messaggi/[id] messaggi/nuovo` · D: `hub/[bookingId] guest/[code] (tabs)/eventi eventi/[id] eventi/proponi esperienze assistenza privacy termini cookie diventa-host`.
- [ ] `rewriteSitePath(path)`: `/{loc}/property/ID` → `/casa/ID`; `/{loc}/eventi` → `/eventi`; `/{loc}/eventi/proponi` → `/eventi/proponi`; `/{loc}/eventi/ID[/slug]` → `/eventi/ID`; `/{loc}/pagamento/BID?t=` → `/pagamento/BID?t=`; `/guest/CODE` invariato; vale per `https://(www.)siciliahost.com/…`, `siciliahost://…` e percorsi nudi; altro invariato; mai eccezioni. Query conservata.
- [ ] `dev/formati` (anche in Release, nessun link che ci porti): per `it` ed `en` affiancati: plurale ICU `searchBar.nights` (1 e 3), data con ora in Europe/Rome, prezzo EUR 1234.5, intervallo di date di `formatEventDateRange`; motore (Hermes sì/no), `Intl.PluralRules` nativo/polyfill, `formatRange` nativo/ripiego; stato Auth delle due app (`authStateReady`, tipo di persistenza `LOCAL`, utente) e eventuale errore in rosso.
- [ ] Solo per la CI, in `_layout` su iOS: se `Settings.get('shDevFormati')` è presente (argomento di lancio `-shDevFormati 1`) apre `/dev/formati`. Rete di sicurezza se il simulatore chiede conferma del deep link.
- [ ] Test: `renderRouter('./src/app')` → ogni percorso di §6 risolve sul proprio `testID` (inclusa la convivenza `(tabs)/eventi` / `eventi/[id]` / `eventi/proponi`); tabella di `rewriteSitePath`; `dev/formati` mostra «1 notte», «3 notti», «1 night», «3 nights». Commit.

### Task 7: CI

**Files:** `.github/workflows/verify.yml`, `.github/workflows/ios.yml`, `tools/ci/ios-screenshots.sh`

- [ ] `verify.yml`: ogni push e PR, ubuntu, Node 22, `npm ci`, `npm run verify`, e `npx expo config --type public` per validare `app.config.ts`.
- [ ] `ios.yml`: `workflow_dispatch` + push su `main` (ignorando `docs/**` e `*.md`), saltato con `[skip ios]` nel messaggio; `concurrency` con `cancel-in-progress`; `macos-26`, Xcode più recente; `npm ci` → `npx expo prebuild -p ios --no-install` → `pod install` → `xcodebuild -configuration Release -sdk iphonesimulator CODE_SIGNING_ALLOWED=NO ARCHS=arm64`; simulatore iPhone: pre-approvazione dello schema nel plist `com.apple.launchservices.schemeapproval`, installazione, screenshot della home, `simctl openurl siciliahost://dev/formati` + screenshot, poi rilancio con `-shDevFormati 1` + screenshot; log dell'app e log di build come artefatti, caricati anche se fallisce.
- [ ] Commit (ancora senza far partire iOS: `[skip ios]`).

### Task 8: Build Android debug

- [ ] `npx expo prebuild -p android --clean`; `ANDROID_HOME`/`ANDROID_SDK_ROOT` nel comando; `android\gradlew.bat assembleDebug -PreactNativeArchitectures=arm64-v8a` in background.
- [ ] Se CMake/ninja fallisce per la lunghezza dei percorsi: `subst` di una lettera sul repo e build da lì (senza toccare il registro).
- [ ] Verificare che l'APK contenga `assets/index.android.bundle`; riportare il percorso assoluto.
- [ ] Push su `main` (con `[skip ios]` se il giro macOS non è ancora voluto); `gh run watch` del job `verify` → verde.

### Task 9: Cancello iOS

- [ ] `gh workflow run ios.yml`; attendere; se fallisce, leggere i log, correggere, rilanciare (pochi giri).
- [ ] `gh run download` → **aprire le immagini** e controllare: plurali giusti in it ed en, data e prezzo localizzati, Hermes sì, Auth inizializzata con persistenza `LOCAL` senza errori. La fase non è finita senza questo controllo.

### Task 10: `CLAUDE.md`, `README.md`, note per le aree

- [ ] `CLAUDE.md`: comandi, struttura, aree e proprietà dei file (§8), segreti, niente build Android nei worktree, sync dal sito, nomi di hook/client/componenti, trappole (SDK 58, Intl su Hermes: niente `relativeTime`/`ListFormat` senza polyfill).
- [ ] `README.md` breve.
- [ ] Nota di consegna nella cartella condivisa delle sessioni.
- [ ] Revisione finale (spec §3–§5, §7, §8), `npm run verify`, push, resoconto.

## Autoverifica del piano

§3 → Task 1, 5, 8 · §4 → Task 2, 4 · §5 → Task 1 (logo), 3 · §6 (rotte, link, mappe) → Task 1, 3, 6 · §7 → Task 3, 5, 7 · §8 Fase 1 (cancello) → Task 6, 7, 9 · §9 / §9-bis (interruttori, refresh del token) → Task 1, 5. Il ramo del sito per AASA/assetlinks è della Fase 3 (orchestratore).
