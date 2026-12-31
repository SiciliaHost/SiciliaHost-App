# TestFlight: portare l'app ospiti sull'iPhone

La build si fa su GitHub (`.github/workflows/ios.yml`), non serve un Mac. Il repo è pubblico: chiavi
solo nei segreti di GitHub, mai in un file, in un commit o in una chat.

## Una volta sola (titolare)

1. **Identificativo.** [developer.apple.com](https://developer.apple.com/account/resources/identifiers/list) →
   Identifiers → **+** → App IDs → App. Bundle ID *Explicit*: `com.siciliahost.app`. Fra le capability spuntare
   **Associated Domains** e nient'altro.
2. **Scheda dell'app.** [App Store Connect](https://appstoreconnect.apple.com/apps) → **+** → Nuova app: iOS, nome
   `SiciliaHost`, bundle ID `com.siciliahost.app` (compare solo dopo il passo 1), SKU `siciliahost_app`. Se il nome
   è già preso si può scegliere un altro nome per lo Store.
3. **Chiave API.** App Store Connect → Utenti e accessi → Integrazioni → API di App Store Connect → **Chiavi del
   team**. Serve il ruolo **Admin**: con un ruolo inferiore la firma gestita da Apple di solito viene rifiutata.
   Va bene quella di CactusHost se è Admin e se il file `.p8` è ancora disponibile: Apple lo fa scaricare una
   volta sola e GitHub non fa rileggere i segreti. Altrimenti se ne crea una nuova.
4. **Segreti.** [GitHub → Settings → Secrets and variables → Actions](https://github.com/SiciliaHost/SiciliaHost-App/settings/secrets/actions) →
   New repository secret, tre volte:

   | Nome | Valore |
   |---|---|
   | `APP_STORE_CONNECT_KEY_ID` | ID della chiave |
   | `APP_STORE_CONNECT_ISSUER_ID` | Issuer ID, in cima alla pagina delle chiavi |
   | `APP_STORE_CONNECT_PRIVATE_KEY` | tutto il contenuto del file `.p8`, righe BEGIN ed END comprese |

   Chi può scrivere nel repo può usare questi segreti: dare l'accesso in scrittura solo a persone fidate.

## A ogni build

```powershell
gh workflow run ios.yml -R SiciliaHost/SiciliaHost-App --ref <ramo> -f modo=testflight
```

- Il numero di build cresce da solo; la versione (`1.0.0`) sta in `app.config.ts`.
- Il giro verde dice che il caricamento è riuscito. Poi Apple elabora la build e scrive per email se qualcosa
  non va: va guardata la pagina TestFlight, non solo GitHub.
- La prima volta: TestFlight → Test interni → **+** → un gruppo con il proprio account. Sull'iPhone si installa
  l'app TestFlight e si accetta l'invito. I tester interni non richiedono la revisione di Apple.

`-f modo=telefono` fa la stessa compilazione e gli stessi controlli senza chiavi e senza inviare nulla.

## Se fallisce

- **Mancano i segreti**: passo 4.
- **Cloud signing permission**: la chiave non è Admin (passo 3).
- **No suitable application records**: manca la scheda dell'app (passo 2).
- **Job annullato dopo 15 minuti, «not acquired by Runner»**: nessun Mac libero. Si ripete, o si aggiunge
  `-f runner=macos-26-intel` (più lento).
- **ITMS-90683 per email**: Apple ha trovato nel codice un'API sensibile senza testo del permesso. Il passo
  «Archivio per iPhone e controlli» elenca quelle citate.
  Al 31/12/2026 sono: `CMMotionActivityManager` (solo dentro un messaggio d'errore di expo-location: il codice è
  escluso dalla compilazione), `PHAsset` e `PHPhotoLibrary` (expo-file-system, che arriva con Expo e l'app non usa
  direttamente), `LAContext` (origine non trovata nei sorgenti: forse una libreria nativa). Se Apple ne contesta
  una, si aggiunge il testo in `locales/` e in `app.config.ts`.

## Da provare solo su un telefono vero

Guida a piedi camminando, a schermo spento e con un'altra app aperta; avvisi di svolta e di arrivo; voce;
partenze con la posizione vera.
