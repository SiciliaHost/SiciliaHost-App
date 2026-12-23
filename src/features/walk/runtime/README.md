# Runtime della passeggiata

| File | Contenuto |
|---|---|
| `controller.ts` | la macchina a stati, con dipendenze iniettate; l'unica uscita è `finish` |
| `instance.ts` | l'istanza unica, usata da schermate e task (qui si iniettano i moduli e `pickStory`) |
| `expo.ts` | lo strato su expo-location, expo-notifications, expo-speech, AsyncStorage (solo sì e no) |
| `task.ts` | il task in background, importato da `src/app/_layout.tsx` |
| `instruction.ts`, `stops.ts`, `texts.ts` | funzioni pure: che cosa dire, fin dove si va a piedi, le frasi |

Le posizioni restano in memoria: mai su disco, nei log, nei testi delle notifiche, nei parametri di
rotta o in rete (lo controlla `__tests__/walk-runtime.test.ts`).

La prima volta `start` risponde `notice` senza leggere né chiedere nulla: `StartWalkButton` mostra l'avviso
sulla posizione (anche a permesso già dato) e solo il tocco sul pulsante richiama `start` con
`noticeAccepted`. Il sì si salva quando il permesso c'è. Serve a Google Play e al suo video: non toglierlo.

Per avviare la guida da un'altra schermata:

```tsx
<StartWalkButton kind="tour" stops={[{ id, name, lat, lng }]} label={w('start.tour')} />
```
