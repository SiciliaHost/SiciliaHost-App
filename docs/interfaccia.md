# Come si scrive un'interfaccia nell'app

Completa «Come si scrive una schermata» di [CLAUDE.md](../CLAUDE.md). Regole visive:
[DESIGN.md](../DESIGN.md) (sezione «Navigazione e menù»); prodotto: [PRODUCT.md](../PRODUCT.md).

## Regole

1. **Usare la skill impeccable per ogni schermata** (richiesta del titolare). `PRODUCT.md` e
   `DESIGN.md` stanno nella radice: il comando `impeccable context` va eseguito da lì (dalla radice
   del proprio worktree).
2. **Schede principali** (Esplora, Palermo, Eventi, Soggiorni, Profilo): **niente intestazione**. Il
   contenuto parte dall'alto; un titolo di pagina è la prima riga del contenuto
   (`<AppText variant="title" accessibilityRole="header">`).
3. **Spazio sotto la barra**: lo mette `Screen`. Niente `paddingBottom` proprio, niente
   `TAB_EDGES` obbligatorio (resta esportato, non fa danni).
4. **Secondo livello**: `<Screen header={<Header title={…} />}>`. Una riga, titolo fino a due
   righe, azioni in `right`.
5. **Schermate lunghe** (scheda casa, Profilo, Guest Hub): `Hub`. Le sezioni **non** sono rotte.
6. In ogni stato (anche caricamento ed errore) la schermata tiene `testID="route:<file>"`;
   `Hub` lo accetta e lo passa al suo `Screen`.
7. Tutto si importa da `@/ui`.

## Componenti

| Componente | A cosa serve |
|---|---|
| `AppText` | ogni testo (`variant`, `color`, `align`) |
| `Button` | `primary` (uno per schermata) / `secondary` / `link`; molla e aptica incluse |
| `Card` | contenitore; `framed` = registro incorniciato; con `onPress` (+ `accessibilityLabel`) è toccabile |
| `Input` | campo con etichetta, errore, suggerimento |
| `LoadingState`, `Skeleton`, `EmptyState`, `ErrorState` | stati |
| `Screen` | base della schermata: `header`, `scroll`, `flush`, `edges`, `tabBarInset`, `testID` |
| `Header` | intestazione compatta: `title`, `back`, `onBack`, `right` |
| `Hub`, `HubTile` | menu a riquadri |
| `previewLines`, `visibleSections`, `hubColumns` | logica pura del menu |
| `useTabBarInset`, `useInTabs`, `useKeyboardVisible` | solo per liste proprie nelle schede |
| `PressableScale` | superficie toccabile su misura con molla e aptica |
| `tapHaptic`, `selectionHaptic` | aptica |
| `Icon` (`ICON_NAMES`), `Logo`, `MapView` | disegni e mappa |
| `Sheet` | foglio modale di un compito a sé: `title`, `onClose`, `footer` |
| `FiltersButton` | «Filtri» / «Filtri (n)»: `count`, `onPress` |
| `ActiveFilters` | pillole dei filtri attivi (`items`: `id`, `label`, `onRemove`) e «Azzera» (`onReset`); nulla se vuote |
| `FiltersSheet` | foglio dei filtri: `count`, `onReset`, `onClose`, `resultLabel` = etichetta intera («Mostra 12 luoghi») |
| `FilterGroup` | un gruppo di scelte dentro il foglio dei filtri |
| `PhotoGallery` | striscia e visore con zoom: `photos` (`source` completo di intestazioni, `fullSource`, `credit`), `name`, `onOpenLink` |
| `PlaceLink`, `CurrentPlaceProvider` | (da `features/guide/components/PlaceLink`) nome di un luogo → sua scheda; blocco, non dentro una frase |

Icone disponibili: `explore stays experiences events messages profile back close search info wifi
pin calendar rules key bed users globe shield help logout phone tips clock photos price home bus`.

La barra (`PillTabBar`, in `src/ui/tabbar/`) è montata solo da `src/app/(tabs)/_layout.tsx`.

## `Header`

```tsx
<Screen testID="route:messaggi/[id]" header={<Header title={nomeCasa} right={<AzioneInfo />} />}>
```

`back` è `true` per difetto; senza `onBack` torna indietro, o alla home se aperta da un link.

## `Hub`

È una schermata intera: si restituisce dal file di rotta, non va dentro un altro `Screen`.

```tsx
const t = useTranslations('app.events' as never) as (key: string) => string;

return (
  <Hub
    testID="route:hub/[bookingId]"
    title={localizedText(data.property.title, language)}   // nelle schede principali: non passarlo
    header={<FotoCasa />}                                   // a tutta riga, facoltativo
    footer={<RecapitiHost />}                               // a tutta riga, facoltativo
    sections={[
      {
        key: 'wifi',
        title: t('wifi'),
        icon: 'wifi',                                       // nome di Icon o elemento proprio
        preview: {
          lines: previewLines([data.property.wifiInfo?.ssid]),   // 1-2 righe con dati VERI
          alert: data.property.wifiInfo?.password ? null : t('wifiNoPassword'),
        },
        visible: !!data.property.wifiInfo,                  // senza dati la sezione sparisce
        content: () => <WifiSection info={data.property.wifiInfo!} />,
        // scroll: false  -> se la sezione ha una lista propria o è una chat
        // flush: true    -> foto o mappa a tutta larghezza
      },
    ]}
  />
);
```

- Altre proprietà: `back` (freccia al menu: predefinito sì fuori dalle schede, no dentro),
  `actions` (a destra nell'intestazione del menu), `initialOpen`, `open` + `onOpenChange` (se
  serve decidere dall'esterno quale sezione è aperta, per esempio da un parametro del link).
- Aperta una sezione, l'intestazione mostra il suo titolo; freccia e Indietro di Android tornano al
  menu. Su iOS lo scorrimento dal bordo è sospeso finché la sezione è aperta (uscirebbe
  dall'intera schermata).
- `content` si chiama solo a sezione aperta. È una funzione, non un componente: se la sezione usa
  hook, restituire un componente (`content: () => <WifiSection />`).
- Passando da sezione a menu lo scorrimento riparte dall'alto.
- Con `Hub` in una scheda (Profilo) non passare `title`: il menu parte dall'alto, e il titolo di
  pagina, se serve, va in `header`.

## Schede con una lista propria (`FlatList`, chat)

`Screen` riserva lo spazio restringendo il contenuto. Per far scorrere la lista **dietro** la barra:

```tsx
const inset = useTabBarInset();
<Screen tabBarInset="none" flush>
  <FlatList contentContainerStyle={{ paddingBottom: inset + 12 }} … />
</Screen>
```

## Numero da leggere su una scheda

`options.tabBarBadge` sulla scheda (`navigation.setOptions({ tabBarBadge: n || undefined })` dalla
schermata della scheda, oppure nelle `options` di `(tabs)/_layout.tsx`).

## Nei test

`react-native-reanimated` è finto (`test-mocks/reanimated.js`), come aptica e sfocatura
(`jest.setup.ts`). **Le aree non modificano quei due file**: le API di Reanimated non elencate nei
finti non fanno nulla invece di rompere; se un test ha bisogno di un comportamento preciso, lo
finge nel proprio file di test con `jest.mock`. Un test che monta `Hub` senza il router deve
fingere `useNavigation` e `useFocusEffect` di `expo-router` (vedi `__tests__/hub.test.tsx`).

## Prove

`siciliahost://dev/hub` (anche esempio d'uso) e `siciliahost://dev/barra`.

## Non verificato su un dispositivo

La sfocatura (solo iOS; su Android e con «riduci trasparenza» la barra è quasi opaca), le molle e
il rimbalzo, l'aptica, il tasto Indietro di Android sul telefono, lo scorrimento-indietro di iOS
sospeso nel `Hub`, la barra con i caratteri grandi e con la tastiera.
