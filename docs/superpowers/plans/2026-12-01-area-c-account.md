# Area C — Account, soggiorni, profilo, messaggi: piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Caselle `- [ ]` da spuntare.

**Goal:** sostituire i sette segnaposto dell'area C con accesso, registrazione, soggiorni, profilo (con
eliminazione dell'account) e messaggi.

**Architecture:** logica pura in moduli senza React Native (testati uno per uno), hook sottili che
legano la logica a `@/api` e al ciclo di vita delle schermate, componenti e rotte per ultimi, dopo
`git merge main` (guscio di navigazione: `Hub`/`HubTile`, `Header` compatto, barra a pillola).

**Tech Stack:** Expo SDK 58, Expo Router, TypeScript, `use-intl`, Firebase JS SDK 13.4, jest-expo.

## Global Constraints

- Perimetro: `src/app/{accedi,registrati}.tsx`, `src/app/(tabs)/{soggiorni,profilo}.tsx`,
  `src/app/messaggi/*`, `src/features/account/`, `src/i18n/app/account.*.json`, `__tests__/account-*`.
  Fuori perimetro solo modifiche piccole e additive, da elencare nel resoconto.
- **Verifica** = `npm run verify` **più** `npx jest --ci --testMatch "**/__tests__/**/*.test.[jt]s?(x)"`
  (nel worktree il `jest` di verify non trova test: nota condivisa `area-c-jest-nei-worktree.md`).
- Ogni schermata tiene `testID="route:<file>"` sul contenitore **in ogni stato**. Da disconnessi si
  mostra l'invito ad accedere: **nessun redirect automatico** (il test delle rotte sparirebbe).
- Nessuna chiamata a Firebase a livello di modulo o durante il render; i moduli nativi di Google e
  Apple si caricano con `require` dentro la funzione che li usa.
- Utente non verificato: **nessuna** callable dei soggiorni o dei messaggi; si mostra l'avviso di verifica.
- Mai testo d'errore grezzo. Un solo pulsante corallo per schermata. Niente caratteri al posto delle
  icone. Niente `formatRange`, `format.relativeTime`, `format.list`. Solo dati inventati nei test.
- Niente build Android, prebuild, `expo start`, push, merge in `main`, deploy, account veri.

## File

| File | Responsabilità |
|---|---|
| `features/account/verifiedToken.ts` | ritenta una volta dopo `email-not-verified` rinnovando il token |
| `features/account/authForm.ts` | regole dei moduli di accesso/registrazione/recupero, chiavi d'errore |
| `features/account/authActions.ts` | login, registrazione, recupero, reinvio verifica (con `languageCode`) |
| `features/account/appleRevoke.ts` | revoca Apple via REST, isolata, non lancia mai |
| `features/account/providers.ts` | Google e Apple nativi (require pigri), credenziali Firebase |
| `features/account/deleteAccount.ts` | scelta della riautenticazione e orchestrazione (dipendenze iniettate) |
| `features/account/deleteAccountDeps.ts` | dipendenze vere dell'orchestrazione |
| `features/account/stays.ts` | ordine dei soggiorni, Guest Hub aperto, parametri «Scrivi all'host» |
| `features/account/dates.ts` | `isoToDate`, `romeToday`, formati |
| `features/account/chat.ts` | stato della chat (invio ottimista), chiavi d'errore dei messaggi |
| `features/account/profileMenu.ts` | sezioni del megamenu e righe di anteprima |
| `features/account/usePolling.ts` | intervallo attivo solo con schermata a fuoco e app in primo piano |
| `features/account/useRemote.ts` | caricamento/errore/riprova di una lettura legata all'utente |
| `features/account/useChat.ts` | conversazione: carico iniziale, nuovi ogni 8 s, invio |
| `features/account/useNewConversation.ts` | primo messaggio |
| `features/account/useUnread.ts` | badge non lette |
| `features/account/components/*` | viste (dopo il merge di `main`) |

## Task 1 — Token fresco e moduli di accesso

**Interfaces (produce):**
```ts
withVerifiedToken<T>(fn: () => Promise<T>, refresh?: () => Promise<unknown>): Promise<T>
MIN_PASSWORD_LENGTH = 8
canSubmitLogin(email, password): boolean
registerProblem({ name, email, password, consent }): 'incomplete' | 'passwordTooShort' | null
resetOutcome(error: unknown): { sent: true } | { sent: false; errorKey: AuthErrorKey }
login(email, password, language): Promise<void>
register({ name, email, password }, language): Promise<void>   // dopo la creazione tutto è best effort
requestPasswordReset(email, language): Promise<void>
resendVerification(language): Promise<void>
```
- [ ] Test `__tests__/account-auth.test.ts`: ritenta solo su `email-not-verified` e una volta sola;
  il recupero dice «inviato» per `user-not-found` e mostra solo `network`, `invalidEmail`,
  `tooManyRequests`; `register` imposta `languageCode` **prima** di `sendEmailVerification`, e se
  `updateProfile`/invio/`updateMyProfile` falliscono non lancia; `createUser` fallito lancia.
- [ ] Rosso → implementazione → verde → commit.

## Task 2 — Revoca Apple (REST)

**Verifica fatta (2026-12-01):** `revokeAccessToken` di @firebase/auth 1.13.11 manda sempre
`tokenType: ACCESS_TOKEN`. La REST `POST v2/accounts:revokeToken?key=<apiKey>` accetta `CODE`; la
pagina di riferimento dice `redirectUri` obbligatorio con `CODE`, ma `RevokeTokenRequest.swift`
dell'SDK iOS di Firebase manda solo `providerId`, `tokenType` (codice di autorizzazione), `token`,
`idToken`. Si copia l'SDK iOS, con il nome documentato `CODE` e l'intestazione
`X-Ios-Bundle-Identifier` che anche quell'SDK manda.

**Interfaces:**
```ts
revokeAppleAuthorizationCode(input: { apiKey: string; idToken: string; authorizationCode: string | null;
  bundleId?: string; fetchImpl?: typeof fetch; timeoutMs?: number }): Promise<boolean>   // mai rifiuta
```
- [ ] Test `__tests__/account-apple-revoke.test.ts` con fetch finto: URL e chiave codificata, corpo
  esatto, intestazioni; `false` per non-2xx, errore di rete, timeout (AbortController); senza codice
  non chiama `fetch`.
- [ ] Rosso → implementazione → verde → commit.

## Task 3 — Eliminazione dell'account

`deleteMyAccount` vuole un accesso di meno di 300 s **per tutti** i provider.

**Interfaces:**
```ts
type ReauthMethod = 'apple' | 'password' | 'google' | 'unavailable'
reauthMethod(providerIds: string[], available: { apple: boolean; google: boolean }): ReauthMethod
interface DeleteDeps {
  reauthPassword(password): Promise<void>; reauthGoogle(): Promise<void>;
  reauthApple(): Promise<{ authorizationCode: string | null }>;
  freshIdToken(): Promise<string>; revokeApple(code, idToken): Promise<boolean>;
  deleteAccount(): Promise<void>; signOut(): Promise<void>;
}
type DeleteResult =
  | { status: 'deleted'; appleRevoked: boolean | null }
  | { status: 'cancelled' }
  | { status: 'error'; messageKey: string }   // chiave completa del catalogo
runDeleteAccount(method, password, deps): Promise<DeleteResult>
```
Ordine Apple: autorizzazione → riautenticazione → token fresco → revoca → `deleteMyAccount` → esci.
La revoca viene prima perché vuole un account ancora vivo; se poi arriva `owns-properties`, resta
revocato solo il consenso Apple (al prossimo accesso lo richiede di nuovo).
Errori della callable → `app.core.errors.<chiave>` (`owns-properties` rimanda già all'app host);
riautenticazione → `auth.errors.<authErrorKey>`
(`auth/user-mismatch` → `app.account.delete.userMismatch`); annullamento → `cancelled`.

- [ ] Test `__tests__/account-delete.test.ts`: tutti i rami, l'ordine delle chiamate, revoca fallita
  o che lancia → si elimina lo stesso; errore della callable → niente `signOut`; `signOut` fallito → `deleted`.
- [ ] `providers.ts`: `appleAuthorization()` (nonce casuale + SHA-256, serve `expo-crypto`: si installa
  **dopo** il merge di `main` per non scontrarsi sul lockfile), `googleIdToken()`, `isUserCancel(e)`.
- [ ] Verde → commit.

## Task 4 — Soggiorni, date, chat, megamenu (logica pura)

**Interfaces:**
```ts
isoToDate('2026-12-05'): Date            // mezzogiorno UTC, si formatta con timeZone 'UTC'
isHubOpen(booking, today): boolean       // confirmed e today <= checkOut + 7 (come il server)
splitStays(bookings, today): { current: MyBooking[]; past: MyBooking[] }  // current: crescente
writeHostHref(booking): `/messaggi/nuovo?casa=…&prenotazione=…`
chatReducer(state, action)   // loaded | received | queued | sent | failed | draft
sendErrorKey(error): 'rate' | 'send'
startErrorKey(error): 'rate' | 'unavailable' | 'verify' | 'ownProperty' | 'send'
newConversationParams(raw): { propertyId, bookingId?, checkIn?, checkOut?, guests? } | null
profileSections(): ProfileSectionId[]    // account, language, messages, info, host
```
- [ ] Test `__tests__/account-logic.test.ts`: confini dei 7 giorni, annullate nello storico, merge senza
  doppioni, invio fallito che rimette il testo davanti alla bozza nuova, parametri non validi.
- [ ] Rosso → implementazione → verde → commit.

## Task 5 — Hook

- `usePolling(tick, ms, enabled)`: subito al focus, poi ogni `ms`; fermo a schermata non a fuoco o
  app in background; niente chiamate sovrapposte.
- `useRemote(load, key)`: `{ data, error, loading, reload }`; cambia `key` (uid) → azzera; un
  aggiornamento fallito non cancella i dati già mostrati.
- `useChat(conversationId)`: carico completo, poi `getConversation(…, lastAt)`; invio ottimista.
- `useNewConversation(params)`, `useUnread(enabled)`.
- [ ] Test `__tests__/account-hooks.test.tsx` con timer finti: nessuna chiamata senza focus o in
  background; `after` = ultimo messaggio confermato; 30 s elenco, 8 s chat.
- [ ] Verde → commit.

## Task 6 — Testi

- [ ] `account.it.json` con en/fr/pl: solo ciò che il catalogo del sito non ha (`auth`, `profile`,
  `messages`, `nav`, `stays`). Dove il testo del sito parla di «qui sul sito», «ricarica la pagina»,
  «Ctrl+Invio» si usa una stringa dell'app.
- [ ] Test `__tests__/account-i18n.test.ts`: stesse chiavi nelle quattro lingue.

## Task 7 — Merge di `main` e schermate

Si parte quando in `git log main` c'è il commit del guscio.
- [ ] `git merge main`; `npm ci`; verifica completa. `npx expo install expo-crypto`.
- [ ] Leggere `PRODUCT.md`, `DESIGN.md`, `Hub`/`HubTile`; lanciare `impeccable:impeccable` dalla
  radice del worktree e seguirla per ogni schermata (nativa).
- [ ] Componenti comuni: `SignInInvite`, `VerifyEmailNotice` (reinvia / «Ho verificato» →
  `refreshUser()`; `refreshUser` anche al ritorno in primo piano).
- [ ] `accedi`, `registrati` (consenso con link a `/privacy` e `/termini`; Google/Apple solo se
  `authProviders(Platform.OS)`). Dopo l'accesso verificato: `router.back()`, altrimenti `/profilo`.
- [ ] `(tabs)/soggiorni`: elenco, «Aggiungi con codice»; solo i soggiorni con Guest Hub aperto
  portano a `/hub/<id>` (il server rifiuta gli altri); gli altri mostrano stato e «Scrivi all'host».
- [ ] `(tabs)/profilo`: megamenu (intestazione con nome ed email, un riquadro per categoria),
  sezione a tutta pagina nello stato della schermata, `BackHandler` che torna al menu.
- [ ] `messaggi/index`, `messaggi/[id]`, `messaggi/nuovo`.
- [ ] Test `__tests__/account-screens.test.tsx`: disconnesso, non verificato, errore con riprova,
  elenco pieno, conferma esplicita prima di eliminare. Test delle rotte verde.
- [ ] Commit per schermata.

## Task 8 — Chiusura

- [ ] Verifica completa, revisione del diff, nota per l'area A sui parametri di `messaggi/nuovo`.
- [ ] Commit; resoconto finale.

## Stato a fine lavoro (2026-12-01)

Eseguito tutto. Scostamenti dal piano:
- `profileMenu.ts` ha anche `profileSectionVisible`; «Diventa host» non è una sezione ma apre `/diventa-host`
  (`Hub` controllato con `open` + `onOpenChange`).
- La sezione «Messaggi» del Profilo mostra l'elenco delle conversazioni (stesso componente della rotta
  `/messaggi`, `MessagesInbox`); la chat si apre con `push` su `/messaggi/<id>`.
- Registrazione: la lingua preferita è quella dell'app (niente selettore, si cambia dal Profilo).
- Solo i soggiorni con Guest Hub aperto portano a `/hub/<id>` (il server rifiuta gli altri).
- Errori della callable di eliminazione: sempre `app.core.errors.<chiave>`; `owns-properties` rimanda già all'app host.
- Test di schermata e di chiavi dei testi: `account-screens`, `account-i18n`, `account-providers`.
- Non fatti (non nella specifica): modifica del nome, cambio password.
