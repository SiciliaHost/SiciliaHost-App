# Product

<!-- impeccable:product-schema 1 -->

> Ricavato **senza intervista** (il titolare ha delegato le decisioni all'orchestratore) dal
> `PRODUCT.md` del sito (`origin/master`, 5d265c8) e dalla specifica approvata
> `docs/superpowers/specs/2026-12-01-app-ospiti-design.md`.

## Platform

adaptive

## Users

Viaggiatori in vacanza, in italiano, inglese, francese e polacco, con il telefono in mano.

- **Chi sta scegliendo**: vuole capire in pochi minuti se una casa a Palermo e dintorni fa per lui
  e chiedere la prenotazione.
- **Chi ha già prenotato**: apre il Guest Hub in viaggio, spesso appena arrivato, con una mano
  occupata dalle valigie e a volte con poca rete: indirizzo, Wi-Fi, check-in, regole, recapiti.

Gli host **non** sono utenti di quest'app: hanno le proprie app di gestione.

## Product Purpose

L'app degli ospiti di SiciliaHost: porta su iOS e Android tutto il sito pubblico siciliahost.com
(cercare case, scheda casa, prenotare, istruzioni della caparra, eventi, account, i miei soggiorni,
messaggi con l'host, Guest Hub). Riesce se la scelta di una casa è rapida e sicura e se, durante il
soggiorno, ogni informazione si trova al primo tentativo.

## Positioning

Una raccolta curata di poche case (circa 1-15), scelte e gestite con cura da chi le conosce, non un
mercato di annunci. Si prenota direttamente con l'host, senza intermediari.

## Operating Context

- Ricerca per zona, date e ospiti → scheda casa → richiesta di prenotazione.
- Nessun pagamento nell'app: l'ospite versa il 30% di caparra direttamente all'host (bonifico o
  PayPal.me). Cancellazione uguale per tutte le case: fino a 15 giorni prima dell'arrivo la caparra
  si rende per intero.
- L'anteprima del prezzo è indicativa; vale l'importo calcolato dal server.
- L'indirizzo e il punto esatto di una casa compaiono solo nel Guest Hub di una prenotazione
  confermata; la scheda pubblica mostra un'area approssimata.

## Capabilities and Constraints

- Expo / React Native (TypeScript), un codice per iOS e Android. Il backend è quello del sito e non
  cambia.
- Testi: i cataloghi del sito più le stringhe solo dell'app; ciò che manca ripiega sull'italiano.
- Prezzi in EUR, per notte, «a partire da» sulle schede.
- Notifiche: solo quelle locali della guida a piedi, mentre si cammina.
- Fuori ambito nella v1: notifiche push, uso offline, preferiti, recensioni, pagamenti in app,
  pannello host, layout ottimizzato per tablet.

## Brand Commitments

- Nome **SiciliaHost**; logo del fico d'India (`assets/brand/logo-icon.png`). Identità vincolante,
  la stessa del sito: palette, font e voce.
- Voce: calda, in prima persona plurale, sobria, da chi ha scelto le case. L'italiano è la lingua
  d'origine.
- **Struttura di navigazione come l'app host** di SiciliaHost (richiesta del titolare,
  2026-12-01): barra a pillola flottante, intestazione compatta, menu a riquadri nelle schermate
  lunghe. Si prende la struttura, **non i colori**.
- L'interfaccia si progetta con la skill **impeccable** (richiesta del titolare).

## Evidence on Hand

- Le foto vere delle case e i contenuti scritti dagli host (arrivano dal backend).
- Non esistono recensioni, valutazioni, premi, citazioni, numeri di ospiti o loghi di partner:
  **non si inventano**. Non esiste una funzione «preferiti».
- Mai dati veri di ospiti in test, fixture o schermate di prova.

## Product Principles

1. La scelta è rapida e col pollice: le case prima di tutto.
2. In viaggio ogni informazione sta al massimo a due tocchi.
3. Onestà nel percorso: i numeri provvisori si dichiarano tali, nulla fa credere a un addebito.
4. Identità siciliana, non cliché da agenzia di viaggi.
5. Nessun buco di traduzione e nessun testo d'errore grezzo.

## Accessibility & Inclusion

Obiettivo WCAG 2.1 AA: contrasto sufficiente, etichette accessibili su ogni controllo (VoiceOver e
TalkBack), bersagli di almeno 44 pt (48 dp su Android per la barra e i pulsanti), testo che segue la
dimensione del sistema senza essere tagliato, «riduci movimento» rispettato.
