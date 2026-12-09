// I percorsi suggeriti: nove, uno per tema, ognuno con tappe ordinate (id del catalogo), una
// riga di presentazione e, dove serve, una nota per tappa. I tempi non stanno qui: si calcolano
// (`plan.ts`) dalle coordinate e dal tempo di visita di ogni luogo. Le note non ripetono la
// scheda del luogo e non portano cifre: orari e prezzi stanno solo dove c'è la fonte.
import { gt } from '../localized';

import type { GuideRoute } from './model';

const stop = (placeId: string, note?: ReturnType<typeof gt>, extra: { stayMinutes?: number } = {}) => ({ placeId, ...(note ? { note } : {}), ...extra });

export const ROUTES: readonly GuideRoute[] = [
  {
    id: 'arabo-normanno',
    kind: 'suggested',
    coverId: 'palazzo-normanni',
    title: gt('Palermo arabo-normanna', 'Arab-Norman Palermo', 'Palerme arabo-normande', 'Arabsko-normańskie Palermo'),
    lead: gt(
      'Palazzi e chiese dell’età normanna, tutti nel sito UNESCO «Palermo arabo-normanna». Si parte dalla Zisa e si finisce a San Cataldo.',
      'Palaces and churches from the Norman age, all in the UNESCO site “Arab-Norman Palermo”. It starts at the Zisa and ends at San Cataldo.',
      'Palais et églises de l’époque normande, tous dans le site UNESCO « Palerme arabo-normande ». On part de la Zisa et on finit à San Cataldo.',
      'Pałace i kościoły z epoki normańskiej, wszystkie wpisane na listę UNESCO „Arabsko-normańskie Palermo”. Zaczynamy od Zisy, kończymy w San Cataldo.'
    ),
    stops: [stop('zisa'), stop('palazzo-normanni'), stop('san-giovanni-eremiti'), stop('cattedrale'), stop('martorana'), stop('san-cataldo')],
  },
  {
    id: 'barocco',
    kind: 'suggested',
    coverId: 'quattro-canti',
    title: gt('Il Barocco in centro', 'Baroque in the centre', 'Le baroque du centre', 'Barok w centrum'),
    lead: gt(
      'Dai Quattro Canti alla fontana di piazza Pretoria e alle chiese lungo il Cassaro: il cuore barocco della città.',
      'From the Quattro Canti to the fountain in Piazza Pretoria and the churches along the Cassaro: the baroque heart of the city.',
      'Des Quattro Canti à la fontaine de la place Pretoria et aux églises le long du Cassaro : le cœur baroque de la ville.',
      'Od Quattro Canti po fontannę na Piazza Pretoria i kościoły wzdłuż Cassaro: barokowe serce miasta.'
    ),
    stops: [stop('quattro-canti'), stop('fontana-pretoria'), stop('santa-caterina'), stop('san-giuseppe-teatini'), stop('san-matteo'), stop('gesu-casa-professa')],
  },
  {
    id: 'mercati-cibo-strada',
    kind: 'suggested',
    coverId: 'ballaro',
    title: gt('Mercati e cibo di strada', 'Markets and street food', 'Marchés et street food', 'Targi i street food'),
    lead: gt(
      'Dal Capo a Ballarò passando dalla Vucciria, di mattina: si cammina tra i banchi e si assaggia dove la fonte dice di trovare i piatti.',
      'From Il Capo to Ballarò via the Vucciria, in the morning: you walk between the stalls and taste where the sources say the dishes are found.',
      'Du Capo à Ballarò en passant par la Vucciria, le matin : on marche entre les étals et on goûte là où les sources disent trouver les plats.',
      'Od Il Capo przez Vucciria do Ballarò, rano: spacer między straganami i degustacja tam, gdzie źródła wskazują dania.'
    ),
    stops: [stop('capo'), stop('vucciria'), stop('focacceria-san-francesco'), stop('ballaro')],
  },
  {
    id: 'mare',
    kind: 'suggested',
    coverId: 'foro-italico',
    title: gt('Il mare di Palermo', "Palermo's seafront", 'La mer de Palerme', 'Morze w Palermo'),
    lead: gt(
      'La Cala, le porte sul porto e il Foro Italico a piedi; poi, per fare il bagno, Mondello con l’autobus.',
      'La Cala, the gates on the harbour and the Foro Italico on foot; then, for a swim, Mondello by bus.',
      'La Cala, les portes sur le port et le Foro Italico à pied ; puis, pour se baigner, Mondello en bus.',
      'La Cala, bramy portowe i Foro Italico pieszo; potem, żeby popływać, Mondello autobusem.'
    ),
    stops: [stop('la-cala'), stop('porta-felice'), stop('foro-italico'), stop('mondello', gt('Qui serve un mezzo: apri «Bus e tram» dalla scheda.', 'You need transport here: open “Bus and tram” from the card.', 'Ici il faut un transport : ouvrez « Bus et tram » depuis la fiche.', 'Tu potrzebny jest transport: otwórz „Autobus i tramwaj” z karty miejsca.'))],
  },
  {
    id: 'bambini',
    kind: 'suggested',
    coverId: 'orto-botanico',
    title: gt('Palermo con i bambini', 'Palermo with children', 'Palerme avec des enfants', 'Palermo z dziećmi'),
    lead: gt(
      'Marionette, giardini e il lungomare: tappe dove i più piccoli possono muoversi, con pause all’aperto fra una visita e l’altra.',
      'Puppets, gardens and the seafront: stops where little ones can move around, with outdoor breaks between visits.',
      'Marionnettes, jardins et front de mer : des étapes où les petits peuvent bouger, avec des pauses en plein air.',
      'Marionetki, ogrody i bulwar nad morzem: miejsca, gdzie maluchy mogą się ruszać, z przerwami na świeżym powietrzu.'
    ),
    stops: [stop('marionette'), stop('giardino-garibaldi'), stop('villa-giulia'), stop('orto-botanico'), stop('foro-italico')],
  },
  {
    id: 'sera-movida',
    kind: 'suggested',
    coverId: 'teatro-massimo',
    title: gt('La sera in centro', 'Evening in the centre', 'Soirée au centre', 'Wieczór w centrum'),
    lead: gt(
      'Dal Teatro Massimo ai Quattro Canti, alla Vucciria e a piazza Marina, fino al lungomare: luoghi da passeggio per una serata fuori.',
      'From the Teatro Massimo to the Quattro Canti, the Vucciria and Piazza Marina, down to the seafront: places to stroll on an evening out.',
      'Du Teatro Massimo aux Quattro Canti, à la Vucciria et à la place Marina, jusqu’au front de mer : des lieux de promenade pour une soirée dehors.',
      'Od Teatro Massimo przez Quattro Canti, Vucciria i Piazza Marina aż po bulwar: miejsca na wieczorny spacer.'
    ),
    stops: [stop('teatro-massimo'), stop('quattro-canti'), stop('vucciria'), stop('san-domenico'), stop('piazza-marina'), stop('foro-italico')],
  },
  {
    id: 'chiese-oratori',
    kind: 'suggested',
    coverId: 'oratorio-san-lorenzo',
    title: gt('Chiese e oratori', 'Churches and oratories', 'Églises et oratoires', 'Kościoły i oratoria'),
    lead: gt(
      'Gli oratori e le chiese del centro storico: poco cammino, molto da guardare dentro.',
      'The oratories and churches of the old town: little walking, a lot to see inside.',
      'Les oratoires et les églises du centre historique : peu de marche, beaucoup à voir à l’intérieur.',
      'Oratoria i kościoły starego miasta: niewiele chodzenia, dużo do oglądania w środku.'
    ),
    stops: [stop('santa-cita'), stop('oratorio-san-domenico'), stop('san-domenico'), stop('oratorio-san-lorenzo'), stop('san-francesco-assisi'), stop('spasimo')],
  },
  {
    id: 'cassaro',
    kind: 'suggested',
    coverId: 'porta-nuova',
    title: gt('Il Cassaro, dalla Porta Nuova al mare', 'The Cassaro, from Porta Nuova to the sea', 'Le Cassaro, de la Porta Nuova à la mer', 'Cassaro: od Porta Nuova do morza'),
    lead: gt(
      'L’asse più antico della città, oggi corso Vittorio Emanuele: da Porta Nuova, accanto al Palazzo dei Normanni, fino a Porta Felice, sul mare.',
      'The city’s oldest axis, today corso Vittorio Emanuele: from Porta Nuova, beside the Palazzo dei Normanni, down to Porta Felice, on the sea.',
      'L’axe le plus ancien de la ville, aujourd’hui corso Vittorio Emanuele : de la Porta Nuova, à côté du Palazzo dei Normanni, jusqu’à la Porta Felice, sur la mer.',
      'Najstarsza oś miasta, dziś corso Vittorio Emanuele: od Porta Nuova, obok Palazzo dei Normanni, do Porta Felice nad morzem.'
    ),
    stops: [stop('porta-nuova'), stop('cattedrale'), stop('quattro-canti'), stop('san-giuseppe-teatini'), stop('san-matteo'), stop('porta-felice')],
  },
  {
    id: 'giornata-classica',
    kind: 'suggested',
    coverId: 'cattedrale',
    title: gt('Una giornata classica', 'A classic day', 'Une journée classique', 'Klasyczny dzień'),
    lead: gt(
      'Il meglio del centro in un giorno: i monumenti normanni la mattina, pranzo al mercato di Ballarò, poi i Quattro Canti e il Teatro Massimo.',
      'The best of the centre in a day: the Norman monuments in the morning, lunch at the Ballarò market, then the Quattro Canti and the Teatro Massimo.',
      'Le meilleur du centre en une journée : les monuments normands le matin, déjeuner au marché de Ballarò, puis les Quattro Canti et le Teatro Massimo.',
      'Najlepsze z centrum w jeden dzień: rano zabytki normańskie, obiad na targu Ballarò, potem Quattro Canti i Teatro Massimo.'
    ),
    stops: [stop('palazzo-normanni'), stop('san-giovanni-eremiti'), stop('ballaro', gt('Pranzo di cibo di strada.', 'Street-food lunch.', 'Déjeuner de street food.', 'Obiad: street food.')), stop('martorana'), stop('quattro-canti'), stop('teatro-massimo')],
  },
];

export const ROUTE_BY_ID: Readonly<Record<string, GuideRoute>> = Object.fromEntries(ROUTES.map((route) => [route.id, route]));
export const routeById = (id: string): GuideRoute | undefined => ROUTE_BY_ID[id];
export const routesWithPlace = (placeId: string): GuideRoute[] => ROUTES.filter((route) => route.stops.some((s) => s.placeId === placeId));
