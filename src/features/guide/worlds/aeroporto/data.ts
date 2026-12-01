// I modi per andare dall'aeroporto Falcone-Borsellino (Punta Raisi) al centro di Palermo.
// Ogni dato viene da una pagina UFFICIALE letta il 2026-12-01 (indirizzo in `source`):
// aeroportodipalermo.it, prestiaecomande.it, trenitalia.com. Quello che le fonti non dicono in
// modo leggibile (prezzo e primo/ultimo orario del bus, tempo del taxi) NON c'è: la scheda scrive
// «sul sito ufficiale» e dà il link. Niente stime da blog o da aggregatori di biglietti.
import { gt } from '../../localized';
import type { GuideText, Sourced } from '../../model';

export interface AirportContact {
  /** Nome proprio: non si traduce. */
  label: string;
  number: string;
}

export interface AirportOption extends Sourced {
  id: 'bus' | 'train' | 'taxi' | 'sharing' | 'rental';
  title: GuideText;
  /** Il nome di chi lo gestisce, come lo scrive la fonte. */
  name: string;
  time?: GuideText;
  /** Cifra in euro. `from` = «da», `fixed` = tariffa unica. */
  price?: { amount: number; kind: 'from' | 'fixed'; note: GuideText };
  frequency?: GuideText;
  details: GuideText[];
  contacts?: AirportContact[];
  officialUrl: string;
  ticketsUrl?: string;
}

const VERIFIED = '2026-12-01';
const AIRPORT = 'https://www.aeroportodipalermo.it/in-aeroporto/raggiungi-aeroporto';

export const AIRPORT_OPTIONS: AirportOption[] = [
  {
    id: 'bus',
    title: gt('Autobus', 'Bus', 'Autobus', 'Autobus'),
    name: 'Prestia e Comandè',
    time: gt('circa 50 minuti fino alla Stazione Centrale', 'about 50 minutes to Stazione Centrale', 'environ 50 minutes jusqu’à la gare Centrale', 'ok. 50 minut do Stazione Centrale'),
    frequency: gt('una corsa ogni 30 minuti, tutto l’anno, anche nei festivi', 'one bus every 30 minutes, all year, holidays included', 'un bus toutes les 30 minutes, toute l’année, jours fériés compris', 'autobus co 30 minut, przez cały rok, także w święta'),
    details: [
      gt('Fermate in città: Via Roma (davanti alla Rinascente), Politeama e Stazione Centrale.', 'City stops: Via Roma (in front of Rinascente), Politeama and Stazione Centrale.', 'Arrêts en ville : Via Roma (devant la Rinascente), Politeama et gare Centrale.', 'Przystanki w mieście: Via Roma (przed Rinascente), Politeama i Stazione Centrale.'),
      gt('Biglietteria in aeroporto dalle 7:30 alle 23:00; dopo le 23:00 il biglietto si fa a bordo.', 'Ticket desk at the airport 7:30–23:00; after 23:00 you buy on board.', 'Guichet à l’aéroport de 7 h 30 à 23 h ; après 23 h, le billet s’achète à bord.', 'Kasa na lotnisku 7:30–23:00; po 23:00 bilet kupuje się w autobusie.'),
    ],
    contacts: [{ label: 'Prestia e Comandè', number: '+39 091 586351' }],
    officialUrl: 'https://www.prestiaecomande.it/orari-e-linee/',
    ticketsUrl: 'https://www.prestiaecomande.it/biglietti-e-abbonamenti/',
    source: 'https://www.prestiaecomande.it/orari-e-linee/',
    verifiedAt: VERIFIED,
  },
  {
    id: 'train',
    title: gt('Treno', 'Train', 'Train', 'Pociąg'),
    name: 'Trenitalia · Genio express',
    time: gt('poco più di mezz’ora fino a Palermo Notarbartolo (treni con meno fermate)', 'a little over half an hour to Palermo Notarbartolo (trains with fewer stops)', 'un peu plus d’une demi-heure jusqu’à Palermo Notarbartolo (trains avec moins d’arrêts)', 'nieco ponad pół godziny do Palermo Notarbartolo (pociągi z mniejszą liczbą postojów)'),
    price: {
      amount: 6.8,
      kind: 'fixed',
      note: gt('biglietto adulti; per i ragazzi (4-12 anni) ci sono tariffe ridotte', 'adult ticket; reduced fares for children (4-12)', 'billet adulte ; tarifs réduits pour les enfants (4-12 ans)', 'bilet dla dorosłych; zniżki dla dzieci (4-12 lat)'),
    },
    frequency: gt('2 treni l’ora per direzione (in alcune fasce 1 l’ora)', '2 trains an hour each way (1 an hour at some times)', '2 trains par heure dans chaque sens (1 par heure à certaines heures)', '2 pociągi na godzinę w każdą stronę (czasem 1 na godzinę)'),
    details: [
      gt('I Genio express fermano solo a Palermo Centrale, Notarbartolo e Aeroporto.', 'The Genio express trains stop only at Palermo Centrale, Notarbartolo and the airport.', 'Les Genio express ne s’arrêtent qu’à Palermo Centrale, Notarbartolo et l’aéroport.', 'Pociągi Genio express zatrzymują się tylko w Palermo Centrale, Notarbartolo i na lotnisku.'),
      gt('Nei giorni feriali: primo treno alle 04:00 da Centrale e alle 05:18 dall’aeroporto; ultimo alle 22:12 da Centrale e alle 00:20 dall’aeroporto.', 'On weekdays: first train at 04:00 from Centrale and 05:18 from the airport; last at 22:12 from Centrale and 00:20 from the airport.', 'En semaine : premier train à 04 h 00 de Centrale et 05 h 18 de l’aéroport ; dernier à 22 h 12 de Centrale et 00 h 20 de l’aéroport.', 'W dni robocze: pierwszy pociąg o 04:00 z Centrale i 05:18 z lotniska; ostatni o 22:12 z Centrale i 00:20 z lotniska.'),
    ],
    officialUrl: 'https://www.trenitalia.com/it/regionale/collegamenti-regionale/collegamenti-con-aeroporto-falcone-e-borsellino.html',
    source: 'https://www.trenitalia.com/it/regionale/collegamenti-regionale/collegamenti-con-aeroporto-falcone-e-borsellino.html',
    verifiedAt: VERIFIED,
  },
  {
    id: 'taxi',
    title: gt('Taxi', 'Taxi', 'Taxi', 'Taksówka'),
    name: 'Coop. Trinacria · Autoradio Taxi',
    price: {
      amount: 39,
      kind: 'from',
      note: gt('tariffa fissa per zona: 39 € (Viale Michelangelo / Viale Lazio), 44 € (Corso Calatafimi / Corso Vittorio Emanuele), 50 € (Stazione Centrale / Brancaccio)', 'fixed fare by zone: €39 (Viale Michelangelo / Viale Lazio), €44 (Corso Calatafimi / Corso Vittorio Emanuele), €50 (Stazione Centrale / Brancaccio)', 'tarif fixe par zone : 39 € (Viale Michelangelo / Viale Lazio), 44 € (Corso Calatafimi / Corso Vittorio Emanuele), 50 € (gare Centrale / Brancaccio)', 'stała cena za strefę: 39 € (Viale Michelangelo / Viale Lazio), 44 € (Corso Calatafimi / Corso Vittorio Emanuele), 50 € (Stazione Centrale / Brancaccio)'),
    },
    details: [
      gt('I taxi aspettano all’uscita dell’Area Arrivi quando atterrano i voli; negli altri momenti si chiamano (attesa circa 20 minuti).', 'Taxis wait at the Arrivals exit when flights land; at other times you call one (about 20 minutes’ wait).', 'Les taxis attendent à la sortie des Arrivées à l’atterrissage des vols ; sinon, on les appelle (attente d’environ 20 minutes).', 'Taksówki czekają przy wyjściu z hali przylotów, gdy lądują samoloty; w innych porach trzeba zadzwonić (czekanie ok. 20 minut).'),
    ],
    contacts: [
      { label: 'Coop. Trinacria', number: '+39 091 225455' },
      { label: 'Autoradio Taxi', number: '+39 091 513311' },
    ],
    officialUrl: `${AIRPORT}/taxi/`,
    source: `${AIRPORT}/taxi/`,
    verifiedAt: VERIFIED,
  },
  {
    id: 'sharing',
    title: gt('Taxi sharing', 'Shared taxi', 'Taxi partagé', 'Taxi sharing'),
    name: 'Taxi sharing',
    price: {
      amount: 10,
      kind: 'fixed',
      note: gt('a passeggero, solo con almeno 4 passeggeri', 'per passenger, only with at least 4 passengers', 'par passager, seulement à partir de 4 passagers', 'za osobę, tylko od 4 pasażerów'),
    },
    details: [
      gt('Due stalli nella zona Arrivi. Si prenota sul sito della Coop. Trinacria.', 'Two bays in the Arrivals area. Book on the Coop. Trinacria website.', 'Deux emplacements dans la zone Arrivées. Réservation sur le site de la Coop. Trinacria.', 'Dwa stanowiska w strefie przylotów. Rezerwacja na stronie Coop. Trinacria.'),
    ],
    officialUrl: `${AIRPORT}/taxi/`,
    ticketsUrl: 'https://www.6878.it/taxi-sharing',
    source: `${AIRPORT}/taxi/`,
    verifiedAt: VERIFIED,
  },
  {
    id: 'rental',
    title: gt('Noleggio auto', 'Car rental', 'Location de voiture', 'Wypożyczalnia aut'),
    name: 'Autonoleggi',
    details: [
      gt('Gli uffici sono nella Hall Arrivi; l’auto si ritira nel parcheggio di fronte, con percorso segnalato.', 'The offices are in the Arrivals hall; you collect the car in the car park opposite, on a signed route.', 'Les bureaux sont dans le hall des Arrivées ; la voiture se retire sur le parking en face, par un parcours fléché.', 'Biura są w hali przylotów; auto odbiera się na parkingu naprzeciwko, oznaczoną trasą.'),
      gt('In aerostazione: Locauto, Noleggiare, Goldcar, Sixt. Presenti anche Avis, Europcar, Hertz, Maggiore, Sicily by Car e altre.', 'In the terminal: Locauto, Noleggiare, Goldcar, Sixt. Also Avis, Europcar, Hertz, Maggiore, Sicily by Car and others.', 'Dans l’aérogare : Locauto, Noleggiare, Goldcar, Sixt. Aussi Avis, Europcar, Hertz, Maggiore, Sicily by Car et d’autres.', 'W terminalu: Locauto, Noleggiare, Goldcar, Sixt. Są też Avis, Europcar, Hertz, Maggiore, Sicily by Car i inne.'),
    ],
    officialUrl: `${AIRPORT}/autonoleggi/`,
    source: `${AIRPORT}/autonoleggi/`,
    verifiedAt: VERIFIED,
  },
];
