// Numeri e servizi utili a Palermo. Ogni voce viene da una pagina UFFICIALE letta il 2026-12-01
// (indirizzo in `source`). Cosa NON c'è, di proposito, perché nessuna fonte ufficiale leggibile lo
// conferma: 116117, consolati, ufficio oggetti smarriti del Comune, Villa Sofia, perimetro dei
// varchi e prezzo del pass della ZTL, regola dei 15 minuti. I numeri portano il nome che dà la
// fonte: 112 = Carabinieri (elenco del Ministero dell'Interno), 091 6954111 = centralino della
// Polizia Municipale (non la sala operativa), 091 7034901 = Cure primarie dell'ASP (non una linea
// di guardia medica).
import { everyDay } from '../../hours';
import { gt } from '../../localized';
import type { GuideText, LatLng, Sourced, WeeklyHours } from '../../model';

const VERIFIED = '2026-12-01';
export const INTERNO = 'https://www.interno.gov.it/it/numeri-utili';
export const ASP_CONTINUITA = 'https://www.asppalermo.org/amministrazione/unita_organizzativa/continuita-assistenziale/';

export interface EmergencyNumber extends Sourced {
  number: string;
  label: GuideText;
}

export const EMERGENCY_NUMBERS: EmergencyNumber[] = [
  { number: '112', label: gt('Carabinieri', 'Carabinieri', 'Carabinieri', 'Carabinieri'), source: INTERNO, verifiedAt: VERIFIED },
  { number: '113', label: gt('Polizia di Stato', 'State Police', 'Police d’État', 'Policja Państwowa'), source: INTERNO, verifiedAt: VERIFIED },
  { number: '115', label: gt('Vigili del fuoco', 'Fire brigade', 'Sapeurs-pompiers', 'Straż pożarna'), source: INTERNO, verifiedAt: VERIFIED },
  { number: '118', label: gt('Emergenza sanitaria', 'Medical emergency', 'Urgence médicale', 'Pogotowie ratunkowe'), source: ASP_CONTINUITA, verifiedAt: VERIFIED },
  { number: '1530', label: gt('Guardia costiera: emergenza in mare', 'Coast Guard: emergency at sea', 'Garde côtière : urgence en mer', 'Straż przybrzeżna: ratunek na morzu'), source: 'https://www.guardiacostiera.gov.it', verifiedAt: VERIFIED },
  { number: '1515', label: gt('Incendio boschivo', 'Forest fire', 'Incendie de forêt', 'Pożar lasu'), source: INTERNO, verifiedAt: VERIFIED },
];

/** Un recapito con nome, numero e/o indirizzo. Le coordinate (per la mappa dell'app) vengono da OpenStreetMap, con l'oggetto citato accanto. */
export interface Contact extends Sourced {
  id: string;
  /** Nome proprio o testo breve. */
  name: GuideText;
  number?: string;
  /** Indirizzo scritto dalla fonte. */
  address?: string;
  coordinates?: LatLng;
  note?: GuideText;
  url?: string;
}

export const HOSPITALS: Contact[] = [
  {
    id: 'civico',
    name: gt('Ospedale Civico · Pronto soccorso', 'Civico hospital · Emergency department', 'Hôpital Civico · Urgences', 'Szpital Civico · Pogotowie'),
    number: '091 6665517',
    address: 'Piazza Nicola Leotta 4, 90127 Palermo',
    // L'ingresso del pronto soccorso, da via Tricomi (node 6265239433).
    coordinates: { lat: 38.10176, lng: 13.35666 },
    note: gt('Padiglione 8, piano terra, ingresso da via Tricomi. Il numero è per informazioni: in emergenza chiama il 118.', 'Pavilion 8, ground floor, entrance from via Tricomi. The number is for information: in an emergency call 118.', 'Pavillon 8, rez-de-chaussée, entrée par la via Tricomi. Le numéro est pour des renseignements : en urgence, appelez le 118.', 'Pawilon 8, parter, wejście od via Tricomi. Numer służy do informacji: w nagłym wypadku dzwoń pod 118.'),
    source: 'https://www.arnascivico.it/index.php/il-pronto-soccorso',
    verifiedAt: VERIFIED,
  },
  {
    id: 'di-cristina',
    name: gt('Ospedale Di Cristina · Pronto soccorso pediatrico', 'Di Cristina hospital · Paediatric emergency', 'Hôpital Di Cristina · Urgences pédiatriques', 'Szpital Di Cristina · Pogotowie dziecięce'),
    number: '091 6666028',
    coordinates: { lat: 38.1092, lng: 13.35579 }, // relation 2071045
    note: gt('Padiglione Centrale, piano terra. Il numero è per informazioni.', 'Central pavilion, ground floor. The number is for information.', 'Pavillon central, rez-de-chaussée. Le numéro est pour des renseignements.', 'Pawilon Centralny, parter. Numer służy do informacji.'),
    source: 'https://www.arnascivico.it/index.php/il-pronto-soccorso',
    verifiedAt: VERIFIED,
  },
  {
    id: 'policlinico',
    name: gt('Policlinico Paolo Giaccone', 'Policlinico Paolo Giaccone', 'Policlinico Paolo Giaccone', 'Policlinico Paolo Giaccone'),
    number: '091 6551111',
    address: 'Via del Vespro 129, 90127 Palermo',
    coordinates: { lat: 38.10608, lng: 13.35996 }, // way 133636731, il civico 129
    note: gt('Centralino. Si arriva con l’autobus 246 dalla Stazione Centrale o con la metro (fermata Vespri).', 'Switchboard. Take bus 246 from Stazione Centrale or the metro (Vespri stop).', 'Standard. Bus 246 depuis la gare Centrale ou métro (arrêt Vespri).', 'Centrala. Dojazd autobusem 246 ze Stazione Centrale lub metrem (przystanek Vespri).'),
    source: 'https://www.policlinico.pa.it/',
    verifiedAt: VERIFIED,
  },
];

export const ASP_CONTACTS: Contact[] = [
  { id: 'asp-centralino', name: gt('ASP Palermo · centralino', 'ASP Palermo · switchboard', 'ASP Palerme · standard', 'ASP Palermo · centrala'), number: '091 7031111', source: 'https://www.asppalermo.org', verifiedAt: VERIFIED },
  {
    id: 'asp-cure-primarie',
    name: gt('ASP Palermo · Cure primarie', 'ASP Palermo · Primary care', 'ASP Palerme · Soins primaires', 'ASP Palermo · Opieka podstawowa'),
    number: '091 7034901',
    note: gt('Solo informazioni: non è la linea della guardia medica.', 'Information only: this is not the doctor-on-call line.', 'Renseignements uniquement : ce n’est pas la ligne du médecin de garde.', 'Tylko informacje: to nie jest linia lekarza dyżurnego.'),
    source: ASP_CONTINUITA,
    verifiedAt: VERIFIED,
  },
];

export const GUARDIA_MEDICA_FEES = gt('Se non sei residente: visita ambulatoriale 15 €, visita a domicilio 25 €.', 'If you are not a resident: surgery visit €15, home visit €25.', 'Si vous n’êtes pas résident : consultation 15 €, visite à domicile 25 €.', 'Jeśli nie jesteś rezydentem: wizyta w przychodni 15 €, wizyta domowa 25 €.');

export const LINKS = {
  guardiaSites: 'https://www.asppalermo.org/wp-content/uploads/2025/12/Presidi-di-Continuita-Assistenziale-Distretto-42.pdf',
  guardiaTuristica: 'https://www.asppalermo.org/guardia-medica-turistica/',
  pharmacyDay: 'https://www.ordinefarmacistipalermo.it/turno.asp?c=90100',
  pharmacyNight: 'https://www.ordinefarmacistipalermo.it/turno.asp?c=NOTTURNO',
  ztlPortal: 'https://ztl.comune.palermo.it/',
  blueZones: 'https://www.amat.pa.it/zone-blu/',
  parkingUngheria: 'https://www.amat.pa.it/parcheggio-piazzale-ungheria/',
  lostAirport: 'https://www.aeroportodipalermo.it/en/services-at-the-airport/oggetti-smarriti',
} as const;

export const POLICE: Contact = {
  id: 'polizia-municipale',
  name: gt('Polizia Municipale di Palermo', 'Palermo Municipal Police', 'Police municipale de Palerme', 'Policja Miejska w Palermo'),
  number: '091 6954111',
  address: 'Via Ugo La Malfa 72, Palermo',
  coordinates: { lat: 38.16114, lng: 13.31456 }, // way 280097939
  note: gt('Centralino del comando, non un numero di emergenza.', 'Command switchboard, not an emergency number.', 'Standard du commandement, pas un numéro d’urgence.', 'Centrala komendy, nie numer alarmowy.'),
  source: 'https://repository.comune.palermo.it/polizia-municipale.php',
  verifiedAt: VERIFIED,
};

export const LOST_AIRPORT: Contact & { hours: WeeklyHours } = {
  id: 'oggetti-smarriti-aeroporto',
  name: gt('Aeroporto Falcone-Borsellino · Oggetti smarriti', 'Falcone-Borsellino airport · Lost property', 'Aéroport Falcone-Borsellino · Objets trouvés', 'Lotnisko Falcone-Borsellino · Rzeczy znalezione'),
  number: '+39 091 7020454',
  note: gt('Gli oggetti restano 48 ore presso l’ufficio del Terminal Area Duty Manager (primo piano, sala Partenze, davanti alle biglietterie), poi passano al magazzino. La restituzione è su appuntamento, via email: il recapito è sul sito dell’aeroporto.', 'Items are kept for 48 hours at the Terminal Area Duty Manager’s office (first floor, Departures hall, opposite the ticket offices), then go to the lost-property store. Return is by appointment, by email: the address is on the airport website.', 'Les objets sont gardés 48 heures au bureau du Terminal Area Duty Manager (premier étage, hall des Départs, face aux guichets), puis vont au dépôt. La restitution se fait sur rendez-vous, par e-mail : l’adresse est sur le site de l’aéroport.', 'Rzeczy są przechowywane 48 godzin w biurze Terminal Area Duty Manager (pierwsze piętro, hala odlotów, naprzeciw kas), potem trafiają do magazynu. Zwrot po umówieniu, e-mailem: adres jest na stronie lotniska.'),
  hours: {
    ...Object.fromEntries((['mon', 'tue', 'wed', 'thu', 'fri'] as const).map((day) => [day, [{ from: '10:00', to: '13:00' }, { from: '13:30', to: '15:00' }]])),
  },
  url: LINKS.lostAirport,
  source: LINKS.lostAirport,
  verifiedAt: VERIFIED,
};

export const DOCUMENTS_NOTE = gt('Documenti smarriti o rubati: la denuncia si fa alla Polizia di Stato o ai Carabinieri.', 'Lost or stolen documents: report it to the State Police or the Carabinieri.', 'Documents perdus ou volés : la déclaration se fait à la Police d’État ou aux Carabinieri.', 'Zgubione lub skradzione dokumenty: zgłoś to Policji Państwowej lub Carabinieri.');

// --- ZTL e parcheggi (portale ztl.comune.palermo.it, avviso «ORARI ZTL»; AMAT) ---

export const ZTL_SOURCE = 'https://ztl.comune.palermo.it/ztl/pu/push-tabella-notizie-hp.do?nomeTabella=FOZTL_NEWS&NEW_COD=2871074';
const MON_THU = [{ from: '08:00', to: '20:00' }];

/** Dal 1° maggio al 31 ottobre. */
export const ZTL_SUMMER: WeeklyHours = {
  ...everyDay([]),
  mon: MON_THU,
  tue: MON_THU,
  wed: MON_THU,
  thu: MON_THU,
  fri: [{ from: '08:00', to: '24:00' }],
  sat: [{ from: '00:00', to: '06:00' }, { from: '20:00', to: '24:00' }],
  sun: [{ from: '00:00', to: '06:00' }],
};

/** Dal 1° novembre al 30 aprile. */
export const ZTL_WINTER: WeeklyHours = {
  ...ZTL_SUMMER,
  fri: [{ from: '08:00', to: '20:00' }, { from: '23:00', to: '24:00' }],
  sat: [{ from: '00:00', to: '06:00' }, { from: '23:00', to: '24:00' }],
};

export const ZTL_HOURS_TEXT = gt(
  'Lun-gio 8:00-20:00. Dal 1° maggio al 31 ottobre: venerdì dalle 8:00 al sabato alle 6:00, poi sabato dalle 20:00 alla domenica alle 6:00. Dal 1° novembre al 30 aprile: venerdì 8:00-20:00 e dalle 23:00 al sabato alle 6:00, poi sabato dalle 23:00 alla domenica alle 6:00.',
  'Mon-Thu 8:00-20:00. 1 May to 31 October: Friday from 8:00 to Saturday 6:00, then Saturday from 20:00 to Sunday 6:00. 1 November to 30 April: Friday 8:00-20:00 and from 23:00 to Saturday 6:00, then Saturday from 23:00 to Sunday 6:00.',
  'Lun-jeu 8 h-20 h. Du 1er mai au 31 octobre : vendredi dès 8 h jusqu’à samedi 6 h, puis samedi dès 20 h jusqu’à dimanche 6 h. Du 1er novembre au 30 avril : vendredi 8 h-20 h et dès 23 h jusqu’à samedi 6 h, puis samedi dès 23 h jusqu’à dimanche 6 h.',
  'Pon-czw 8:00-20:00. Od 1 maja do 31 października: piątek od 8:00 do soboty 6:00, potem sobota od 20:00 do niedzieli 6:00. Od 1 listopada do 30 kwietnia: piątek 8:00-20:00 i od 23:00 do soboty 6:00, potem sobota od 23:00 do niedzieli 6:00.'
);

export const ZTL_RULE = gt(
  'Quando la ZTL è attiva, per entrare in auto serve un pass. Il pass giornaliero si attiva con l’app PalerMobilità o allo sportello. Prezzo del pass e regole: sul portale ufficiale.',
  'When the ZTL is active you need a pass to enter by car. The day pass is activated with the PalerMobilità app or at the desk. Pass price and rules: on the official portal.',
  'Quand la ZTL est active, il faut un pass pour entrer en voiture. Le pass journalier s’active avec l’appli PalerMobilità ou au guichet. Prix du pass et règles : sur le portail officiel.',
  'Gdy strefa ZTL jest aktywna, do wjazdu autem potrzebna jest przepustka. Przepustkę dzienną aktywuje się w aplikacji PalerMobilità lub w okienku. Cena przepustki i zasady: na oficjalnym portalu.'
);

export const ZTL_DESK = gt('Sportello ZTL: Via A. Borrelli 16, lun-ven 8:00-13:00 (lun e mer anche 14:45-17:00).', 'ZTL desk: Via A. Borrelli 16, Mon-Fri 8:00-13:00 (Mon and Wed also 14:45-17:00).', 'Guichet ZTL : Via A. Borrelli 16, lun-ven 8 h-13 h (lun et mer aussi 14 h 45-17 h).', 'Okienko ZTL: Via A. Borrelli 16, pon-pt 8:00-13:00 (pon i śr także 14:45-17:00).');
export const ZTL_CALLCENTER = { label: gt('Call center ZTL', 'ZTL call centre', 'Centre d’appels ZTL', 'Infolinia ZTL'), number: '+39 328 987 1083', note: gt('Lun-ven 8:00-13:00.', 'Mon-Fri 8:00-13:00.', 'Lun-ven 8 h-13 h.', 'Pon-pt 8:00-13:00.') };

export const BLUE_ZONES = gt(
  'Da lunedì a sabato, 8:00-20:00, 1 € all’ora. A Mondello (zona D) e Sferracavallo (zona E): tutti i giorni 8:00-24:00, dal 1° maggio al 31 ottobre.',
  'Monday to Saturday, 8:00-20:00, €1 per hour. At Mondello (zone D) and Sferracavallo (zone E): every day 8:00-24:00, from 1 May to 31 October.',
  'Du lundi au samedi, 8 h-20 h, 1 € de l’heure. À Mondello (zone D) et Sferracavallo (zone E) : tous les jours 8 h-24 h, du 1er mai au 31 octobre.',
  'Od poniedziałku do soboty, 8:00-20:00, 1 € za godzinę. W Mondello (strefa D) i Sferracavallo (strefa E): codziennie 8:00-24:00, od 1 maja do 31 października.'
);
export const BLUE_SOURCE = LINKS.blueZones;

export const PARKING_UNGHERIA = {
  name: gt('Parcheggio di Piazzale Ungheria (AMAT)', 'Piazzale Ungheria car park (AMAT)', 'Parking de Piazzale Ungheria (AMAT)', 'Parking Piazzale Ungheria (AMAT)'),
  address: 'Piazzale Ungheria 38, Palermo',
  coordinates: { lat: 38.12191, lng: 13.35613 }, // way 757735375
  text: gt('8:00-20:00: 1,50 € all’ora o frazione. 20:00-8:00: 1 € a forfait per 12 ore. Si paga alle casse AMAT prima di ritirare l’auto. Tariffe da riverificare sul sito AMAT.', '8:00-20:00: €1.50 per hour or part. 20:00-8:00: flat €1 for 12 hours. Pay at the AMAT cash desks before collecting the car. Check the rates again on the AMAT website.', '8 h-20 h : 1,50 € l’heure ou fraction. 20 h-8 h : forfait de 1 € pour 12 heures. On paie aux caisses AMAT avant de reprendre la voiture. Tarifs à revérifier sur le site AMAT.', '8:00-20:00: 1,50 € za godzinę lub jej część. 20:00-8:00: ryczałt 1 € za 12 godzin. Płaci się w kasach AMAT przed odbiorem auta. Stawki sprawdź jeszcze na stronie AMAT.'),
  source: LINKS.parkingUngheria,
  verifiedAt: VERIFIED,
};

export const GUARDIA_MEDICA_SOURCE = { source: ASP_CONTINUITA, verifiedAt: VERIFIED };
export const GUARDIA_TURISTICA_SOURCE = { source: LINKS.guardiaTuristica, verifiedAt: VERIFIED };
export const PHARMACY_SOURCE = { source: 'https://www.ordinefarmacistipalermo.it/', verifiedAt: VERIFIED };
export const ZTL_SOURCE_INFO = { source: ZTL_SOURCE, verifiedAt: VERIFIED };
