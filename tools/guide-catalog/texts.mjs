// Una frase per luogo, in quattro lingue. Solo fatti verificabili sulla voce di Wikipedia (it) del luogo
// o sulle fonti già usate dai mondi della Guida: niente orari, prezzi o aneddoti non controllati.
// Ordine delle lingue: italiano, inglese, francese, polacco.
const t = (it, en, fr, pl) => ({ it, en, fr, pl });

export const SUMMARIES = {
  // —— Già nei mondi della Guida ——
  'palazzo-normanni': t(
    'Antica residenza dei sovrani normanni, oggi sede dell’Assemblea regionale siciliana; ospita la Cappella Palatina.',
    'Ancient residence of the Norman kings, now the seat of the Sicilian Regional Assembly; it houses the Palatine Chapel.',
    'Ancienne résidence des rois normands, aujourd’hui siège de l’Assemblée régionale sicilienne ; elle abrite la chapelle Palatine.',
    'Dawna rezydencja królów normańskich, dziś siedziba Zgromadzenia Regionalnego Sycylii; mieści Kaplicę Palatyńską.',
  ),
  cattedrale: t(
    'Principale luogo di culto cattolico della città e sede dell’arcivescovo, con parti di epoche molto diverse.',
    'The city’s main Catholic place of worship and seat of the archbishop, with parts from very different eras.',
    'Principal lieu de culte catholique de la ville et siège de l’archevêque, avec des parties de périodes très différentes.',
    'Główne miejsce kultu katolickiego w mieście i siedziba arcybiskupa, z częściami z bardzo różnych epok.',
  ),
  'monreale-duomo': t(
    'Costruito dal 1172 per volere di Guglielmo II, è la cattedrale di Monreale, sopra la città.',
    'Begun in 1172 at the wish of William II, it is the cathedral of Monreale, above the city.',
    'Commencée en 1172 à la demande de Guillaume II, c’est la cathédrale de Monreale, au-dessus de la ville.',
    'Rozpoczęta w 1172 roku z woli Wilhelma II, to katedra w Monreale, powyżej miasta.',
  ),
  'teatro-massimo': t(
    'Il più grande edificio teatrale lirico d’Italia, tra i più grandi d’Europa.',
    'The largest opera house building in Italy and one of the largest in Europe.',
    'Le plus grand bâtiment d’opéra d’Italie et l’un des plus grands d’Europe.',
    'Największy budynek opery w Włoszech i jeden z największych w Europie.',
  ),
  abatellis: t(
    'Palazzo nobiliare di via Alloro, nella Kalsa, oggi museo d’arte.',
    'Noble palace on via Alloro, in the Kalsa, now an art museum.',
    'Palais noble de la via Alloro, dans la Kalsa, aujourd’hui musée d’art.',
    'Szlachecki pałac przy via Alloro w dzielnicy Kalsa, dziś muzeum sztuki.',
  ),
  salinas: t(
    'Una delle collezioni archeologiche più ricche d’Italia, con testimonianze dalla preistoria in poi.',
    'One of Italy’s richest archaeological collections, with finds from prehistory onwards.',
    'L’une des collections archéologiques les plus riches d’Italie, avec des témoignages depuis la préhistoire.',
    'Jedna z najbogatszych kolekcji archeologicznych Włoch, z zabytkami od prehistorii.',
  ),
  martorana: t(
    'Chiesa di Santa Maria dell’Ammiraglio, nota come Martorana, nel centro storico.',
    'The church of Santa Maria dell’Ammiraglio, known as the Martorana, in the historic centre.',
    'L’église Santa Maria dell’Ammiraglio, connue sous le nom de Martorana, dans le centre historique.',
    'Kościół Santa Maria dell’Ammiraglio, zwany Martoraną, w historycznym centrum.',
  ),
  'san-cataldo': t(
    'Chiesa del XII secolo vicino a piazza Bellini.',
    'Twelfth-century church close to piazza Bellini.',
    'Église du XIIe siècle près de la piazza Bellini.',
    'Dwunastowieczny kościół w pobliżu piazza Bellini.',
  ),
  'san-giovanni-eremiti': t(
    'Chiesa arabo-normanna, monumento nazionale, con un piccolo giardino.',
    'Arab-Norman church, a national monument, with a small garden.',
    'Église arabo-normande, monument national, avec un petit jardin.',
    'Kościół arabsko-normański, pomnik narodowy, z niewielkim ogrodem.',
  ),
  'catacombe-cappuccini': t(
    'Le famose catacombe nel sotterraneo del convento dei Cappuccini.',
    'The famous catacombs beneath the Capuchin convent.',
    'Les célèbres catacombes sous le couvent des Capucins.',
    'Słynne katakumby pod klasztorem kapucynów.',
  ),
  'quattro-canti': t(
    'Piazza ottagonale all’incrocio dei due assi principali: via Maqueda e il Cassaro.',
    'Octagonal square at the crossing of the two main axes: via Maqueda and the Cassaro.',
    'Place octogonale au croisement des deux axes principaux : via Maqueda et le Cassaro.',
    'Ośmiokątny plac na skrzyżowaniu dwóch głównych osi: via Maqueda i Cassaro.',
  ),
  zisa: t(
    'Palazzo arabo-normanno nel parco reale normanno, fuori dalle antiche mura.',
    'Arab-Norman palace in the Norman royal park, outside the old city walls.',
    'Palais arabo-normand dans le parc royal normand, hors des anciennes murailles.',
    'Pałac arabsko-normański w normańskim parku królewskim, poza dawnymi murami miasta.',
  ),
  'orto-botanico': t(
    'Istituzione museale e scientifica dell’Università, accanto a Villa Giulia.',
    'A university museum and science institution, next to Villa Giulia.',
    'Institution muséale et scientifique de l’Université, à côté de la Villa Giulia.',
    'Uniwersytecka instytucja muzealna i naukowa, obok Villa Giulia.',
  ),
  steri: t(
    'Palazzo fortificato in piazza Marina: residenza reale, poi sede dell’Inquisizione spagnola in Sicilia.',
    'Fortified palace on piazza Marina: a royal residence, later seat of the Spanish Inquisition in Sicily.',
    'Palais fortifié de la piazza Marina : résidence royale, puis siège de l’Inquisition espagnole en Sicile.',
    'Warowny pałac przy piazza Marina: rezydencja królewska, później siedziba hiszpańskiej inkwizycji na Sycylii.',
  ),
  gam: t(
    'Museo civico d’arte moderna in via Sant’Anna, nella Kalsa.',
    'Municipal modern art museum on via Sant’Anna, in the Kalsa.',
    'Musée municipal d’art moderne de la via Sant’Anna, dans la Kalsa.',
    'Miejskie muzeum sztuki nowoczesnej przy via Sant’Anna w dzielnicy Kalsa.',
  ),
  marionette: t(
    'Museo di tradizioni popolari nato attorno a una collezione di pupi siciliani, burattini e marionette.',
    'Folk-traditions museum built around a collection of Sicilian rod puppets, hand puppets and marionettes.',
    'Musée des traditions populaires né d’une collection de pupi siciliens, marionnettes et burattini.',
    'Muzeum tradycji ludowych wyrosłe z kolekcji sycylijskich pupi, kukiełek i marionetek.',
  ),
  'ponte-ammiraglio': t(
    'Ponte arabo-normanno a dodici arcate, patrimonio UNESCO dal 2015.',
    'Arab-Norman bridge with twelve arches, a UNESCO site since 2015.',
    'Pont arabo-normand à douze arches, inscrit à l’UNESCO depuis 2015.',
    'Arabsko-normański most o dwunastu arkadach, wpisany na listę UNESCO w 2015 roku.',
  ),
  'palazzina-cinese': t(
    'Antica dimora reale dei Borbone, al margine del Parco della Favorita.',
    'Former royal residence of the Bourbons, at the edge of the Favorita park.',
    'Ancienne demeure royale des Bourbons, en bordure du parc de la Favorita.',
    'Dawna rezydencja królewska Burbonów, na skraju parku Favorita.',
  ),
  'santa-cita': t(
    'Oratorio nel centro storico, in via Valverde, accanto alla chiesa di Santa Cita.',
    'Oratory in the historic centre, on via Valverde, next to the church of Santa Cita.',
    'Oratoire du centre historique, via Valverde, à côté de l’église Santa Cita.',
    'Oratorium w historycznym centrum, przy via Valverde, obok kościoła Santa Cita.',
  ),
  ballaro: t(
    'Mercato storico di Palermo, con Vucciria, Il Capo e Lattarini.',
    'A historic Palermo market, along with Vucciria, Il Capo and Lattarini.',
    'Marché historique de Palerme, avec la Vucciria, Il Capo et Lattarini.',
    'Historyczny targ Palermo, obok Vucciria, Il Capo i Lattarini.',
  ),
  vucciria: t(
    'Mercato storico tra via Roma, la Cala e il Cassaro, intorno alla piazza del Garraffello.',
    'Historic market between via Roma, the Cala and the Cassaro, around piazza Garraffello.',
    'Marché historique entre la via Roma, la Cala et le Cassaro, autour de la piazza Garraffello.',
    'Historyczny targ między via Roma, Calą i Cassaro, wokół piazza Garraffello.',
  ),
  capo: t(
    'Antico quartiere del centro storico: con lo stesso nome si indica anche il suo mercato.',
    'An old quarter of the historic centre; the name also means its market.',
    'Ancien quartier du centre historique ; le même nom désigne aussi son marché.',
    'Dawna dzielnica historycznego centrum; ta sama nazwa oznacza także jej targ.',
  ),
  'borgo-vecchio': t(
    'Quartiere nella parte centrale della città, con il suo mercato.',
    'A district in the central part of the city, with its own market.',
    'Quartier du centre de la ville, avec son marché.',
    'Dzielnica w centralnej części miasta, z własnym targiem.',
  ),
  mondello: t(
    'Località turistica di mare e frazione di Palermo.',
    'Seaside resort and a district of Palermo.',
    'Station balnéaire et quartier de Palerme.',
    'Nadmorski kurort i dzielnica Palermo.',
  ),
  sferracavallo: t(
    'Borgata di mare di Palermo, in parte nella riserva naturale di Capo Gallo.',
    'Seaside village of Palermo, partly inside the Capo Gallo nature reserve.',
    'Village balnéaire de Palerme, en partie dans la réserve naturelle de Capo Gallo.',
    'Nadmorska osada Palermo, częściowo w rezerwacie przyrody Capo Gallo.',
  ),

  // —— Monumenti e luoghi notevoli ——
  'fontana-pretoria': t(
    'Fontana del 1554 di Francesco Camilliani, arrivata da Firenze, in piazza Pretoria.',
    'Fountain made in 1554 by Francesco Camilliani, brought from Florence, on piazza Pretoria.',
    'Fontaine réalisée en 1554 par Francesco Camilliani, venue de Florence, sur la piazza Pretoria.',
    'Fontanna z 1554 roku autorstwa Francesca Camillianiego, sprowadzona z Florencji, na piazza Pretoria.',
  ),
  'porta-nuova': t(
    'Per secoli il principale accesso alla città da terra, accanto al Palazzo dei Normanni.',
    'For centuries the main way into the city by land, next to the Palazzo dei Normanni.',
    'Pendant des siècles la principale entrée de la ville par terre, à côté du Palazzo dei Normanni.',
    'Przez wieki główne wejście do miasta od strony lądu, obok Palazzo dei Normanni.',
  ),
  'porta-felice': t(
    'Una delle porte della città: l’ingresso dal mare al Cassaro.',
    'One of the city gates: the entrance from the sea to the Cassaro.',
    'L’une des portes de la ville : l’entrée du Cassaro côté mer.',
    'Jedna z bram miasta: wejście od strony morza na Cassaro.',
  ),
  'castello-a-mare': t(
    'Antica fortezza presso la Cala, nel parco archeologico del Castellammare.',
    'Old fortress near the Cala, in the Castellammare archaeological park.',
    'Ancienne forteresse près de la Cala, dans le parc archéologique du Castellammare.',
    'Dawna twierdza w pobliżu Cala, w parku archeologicznym Castellammare.',
  ),
  cuba: t(
    'Padiglione normanno di delizie, nel quartiere Cuba-Calatafimi.',
    'Norman pleasure pavilion, in the Cuba-Calatafimi district.',
    'Pavillon de plaisance normand, dans le quartier Cuba-Calatafimi.',
    'Normańska altana rozkoszy w dzielnicy Cuba-Calatafimi.',
  ),
  'teatro-politeama': t(
    'Teatro in piazza Ruggero Settimo, sede dell’Orchestra Sinfonica Siciliana.',
    'Theatre on piazza Ruggero Settimo, home of the Sicilian Symphony Orchestra.',
    'Théâtre de la piazza Ruggero Settimo, siège de l’Orchestre symphonique sicilien.',
    'Teatr przy piazza Ruggero Settimo, siedziba Sycylijskiej Orkiestry Symfonicznej.',
  ),
  'albergo-povere': t(
    'Grande edificio storico in corso Calatafimi 217.',
    'Large historic building at corso Calatafimi 217.',
    'Grand édifice historique au 217 corso Calatafimi.',
    'Duży zabytkowy budynek przy corso Calatafimi 217.',
  ),
  'foro-italico': t(
    'Ampia area verde sul lungomare, dalla Cala a Villa Giulia.',
    'A wide green seafront area, from the Cala to Villa Giulia.',
    'Vaste espace vert en bord de mer, de la Cala à la Villa Giulia.',
    'Rozległy zielony teren nad morzem, od Cala do Villa Giulia.',
  ),
  'la-cala': t(
    'L’antico porto di Palermo, tra via Francesco Crispi e il Foro Italico.',
    'Palermo’s oldest harbour, between via Francesco Crispi and the Foro Italico.',
    'Le plus ancien port de Palerme, entre la via Francesco Crispi et le Foro Italico.',
    'Najstarszy port Palermo, między via Francesco Crispi a Foro Italico.',
  ),
  'monte-pellegrino': t(
    'Promontorio calcareo alto 606 metri che si protende sul Tirreno.',
    'A limestone headland 606 metres high jutting into the Tyrrhenian Sea.',
    'Promontoire calcaire de 606 mètres s’avançant dans la mer Tyrrhénienne.',
    'Wapienny przylądek o wysokości 606 m wcinający się w Morze Tyrreńskie.',
  ),
  'santuario-santa-rosalia': t(
    'Santuario del Seicento dedicato alla santa patrona, oggi meta di pellegrinaggio e di escursioni.',
    'Seventeenth-century shrine to the city’s patron saint, now a destination for pilgrims and walkers.',
    'Sanctuaire du XVIIe siècle dédié à la sainte patronne de la ville, but de pèlerins et de promeneurs.',
    'Siedemnastowieczne sanktuarium poświęcone patronce miasta, dziś cel pielgrzymek i wycieczek.',
  ),
  'castello-utveggio': t(
    'Edificio neogotico rosa pallido a 346 metri, con vista sulla città.',
    'Pale-pink neo-Gothic building at 346 metres, overlooking the city.',
    'Édifice néogothique rose pâle à 346 mètres, avec vue sur la ville.',
    'Neogotycki budynek w bladoróżowym kolorze na wysokości 346 m, z widokiem na miasto.',
  ),
  'piazza-marina': t(
    'Piazza della Kalsa con al centro il giardino Garibaldi.',
    'A square in the Kalsa with the Garibaldi garden at its centre.',
    'Place de la Kalsa avec le jardin Garibaldi en son centre.',
    'Plac w Kalsie z ogrodem Garibaldiego pośrodku.',
  ),

  // —— Palazzi e ville ——
  'palazzo-mirto': t(
    'Palazzo storico di Palermo, oggi casa-museo.',
    'Historic palace in Palermo, now a house museum.',
    'Palais historique de Palerme, aujourd’hui maison-musée.',
    'Zabytkowy pałac w Palermo, dziś dom-muzeum.',
  ),
  'palazzo-butera': t(
    'Complesso monumentale nella Kalsa, con affaccio sul Foro Italico e sulla Passeggiata delle Cattive.',
    'A monumental complex in the Kalsa, facing the Foro Italico and the Passeggiata delle Cattive.',
    'Ensemble monumental de la Kalsa, face au Foro Italico et à la Passeggiata delle Cattive.',
    'Monumentalny kompleks w Kalsie, z widokiem na Foro Italico i Passeggiata delle Cattive.',
  ),
  'palazzo-conte-federico': t(
    'Palazzo seicentesco di Palermo.',
    'Seventeenth-century palace in Palermo.',
    'Palais du XVIIe siècle à Palerme.',
    'Siedemnastowieczny pałac w Palermo.',
  ),
  'palazzo-delle-aquile': t(
    'Sede di rappresentanza del Comune, in piazza Pretoria, vicino ai Quattro Canti.',
    'The city hall’s ceremonial seat, on piazza Pretoria, near the Quattro Canti.',
    'Siège de représentation de la mairie, piazza Pretoria, près des Quattro Canti.',
    'Reprezentacyjna siedziba urzędu miejskiego przy piazza Pretoria, blisko Quattro Canti.',
  ),
  'palazzo-sclafani': t(
    'Edificio storico sul Piano di Palazzo, vicino al Palazzo dei Normanni.',
    'Historic building on the Piano di Palazzo, near the Palazzo dei Normanni.',
    'Édifice historique sur le Piano di Palazzo, près du Palazzo dei Normanni.',
    'Zabytkowy budynek na Piano di Palazzo, blisko Palazzo dei Normanni.',
  ),
  'palazzo-ajutamicristo': t(
    'Palazzo nobiliare del XV secolo con prospetto su via Garibaldi.',
    'Fifteenth-century noble palace with its front on via Garibaldi.',
    'Palais noble du XVe siècle donnant sur la via Garibaldi.',
    'Szlachecki pałac z XV wieku z fasadą od via Garibaldi.',
  ),
  'palazzo-gangi': t(
    'Palazzo settecentesco vicino alla Galleria d’arte moderna di Sant’Anna.',
    'Eighteenth-century palace near the Sant’Anna modern art gallery.',
    'Palais du XVIIIe siècle près de la galerie d’art moderne Sant’Anna.',
    'Osiemnastowieczny pałac w pobliżu Galerii Sztuki Nowoczesnej Sant’Anna.',
  ),
  'villino-florio': t(
    'Edificio monumentale vicino alla Zisa, in viale Regina Margherita, oggi sede di rappresentanza della Regione.',
    'Monumental building near the Zisa, on viale Regina Margherita, now a ceremonial seat of the Region.',
    'Édifice monumental près de la Zisa, viale Regina Margherita, aujourd’hui siège de représentation de la Région.',
    'Monumentalny budynek niedaleko Zisy, przy viale Regina Margherita, dziś reprezentacyjna siedziba Regionu.',
  ),
  'villa-igiea': t(
    'Storico hotel di lusso sul mare, nella borgata dell’Acquasanta, sotto il Monte Pellegrino.',
    'Historic luxury hotel by the sea, in the Acquasanta district, beneath Monte Pellegrino.',
    'Hôtel de luxe historique en bord de mer, dans le quartier de l’Acquasanta, sous le Monte Pellegrino.',
    'Zabytkowy luksusowy hotel nad morzem, w dzielnicy Acquasanta, pod Monte Pellegrino.',
  ),
  'villa-malfitano': t(
    'Dimora in via Dante 167, sede della Fondazione Giuseppe Whitaker.',
    'House at via Dante 167, home of the Giuseppe Whitaker Foundation.',
    'Demeure au 167 via Dante, siège de la Fondation Giuseppe Whitaker.',
    'Rezydencja przy via Dante 167, siedziba Fundacji Giuseppe Whitakera.',
  ),
  'villa-niscemi': t(
    'Villa storica nella Piana dei Colli, accanto al Parco della Favorita.',
    'Historic villa in the Piana dei Colli, next to the Favorita park.',
    'Villa historique de la Piana dei Colli, à côté du parc de la Favorita.',
    'Zabytkowa willa w Piana dei Colli, obok parku Favorita.',
  ),
  'villa-whitaker': t(
    'Dimora storica in via Cavour 6, oggi sede della Prefettura.',
    'Historic house at via Cavour 6, now the seat of the Prefecture.',
    'Demeure historique au 6 via Cavour, aujourd’hui siège de la Préfecture.',
    'Zabytkowa rezydencja przy via Cavour 6, dziś siedziba prefektury.',
  ),
  'grand-hotel-des-palmes': t(
    'Storico albergo di via Roma 398, tra i Locali storici d’Italia.',
    'Historic hotel at via Roma 398, one of the Locali storici d’Italia.',
    'Hôtel historique au 398 via Roma, parmi les Locali storici d’Italia.',
    'Zabytkowy hotel przy via Roma 398, wśród Locali storici d’Italia.',
  ),
  'palazzo-comitini': t(
    'Palazzo del 1766-1781, sede della Città metropolitana e del Consiglio comunale.',
    'Palace built in 1766–1781, seat of the Metropolitan City and the city council.',
    'Palais construit en 1766-1781, siège de la Ville métropolitaine et du conseil municipal.',
    'Pałac z lat 1766–1781, siedziba Miasta Metropolitalnego i rady miejskiej.',
  ),
  'tonnara-florio': t(
    'Ex tonnara dei Florio all’Arenella, con la Palazzina dei Quattro Pizzi.',
    'Former Florio tuna fishery at the Arenella, with the Palazzina dei Quattro Pizzi.',
    'Ancienne madrague des Florio à l’Arenella, avec la Palazzina dei Quattro Pizzi.',
    'Dawna tonnara rodziny Florio na Arenelli, z Palazzina dei Quattro Pizzi.',
  ),

  // —— Chiese e oratori ——
  'gesu-casa-professa': t(
    'Una delle chiese più importanti del tardo manierismo e del barocco in Sicilia.',
    'One of the most important churches of late Mannerism and Baroque in Sicily.',
    'L’une des églises les plus importantes du maniérisme tardif et du baroque en Sicile.',
    'Jeden z najważniejszych kościołów późnego manieryzmu i baroku na Sycylii.',
  ),
  'san-domenico': t(
    'Dopo la Cattedrale, il secondo edificio religioso più importante della città, in piazza San Domenico.',
    'After the Cathedral, the city’s second most important religious building, on piazza San Domenico.',
    'Après la cathédrale, le deuxième édifice religieux de la ville, piazza San Domenico.',
    'Po katedrze drugi najważniejszy budynek sakralny miasta, przy piazza San Domenico.',
  ),
  'santa-caterina': t(
    'Chiesa di Santa Caterina delle Donne, unita a un monastero domenicano del Trecento.',
    'Church of Santa Caterina delle Donne, joined to a fourteenth-century Dominican monastery.',
    'Église Santa Caterina delle Donne, unie à un monastère dominicain du XIVe siècle.',
    'Kościół Santa Caterina delle Donne, połączony z czternastowiecznym klasztorem dominikańskim.',
  ),
  'san-francesco-assisi': t(
    'Basilica minore nel centro storico, vicino al corso Vittorio Emanuele.',
    'A minor basilica in the historic centre, near corso Vittorio Emanuele.',
    'Basilique mineure du centre historique, près du corso Vittorio Emanuele.',
    'Bazylika mniejsza w historycznym centrum, blisko corso Vittorio Emanuele.',
  ),
  'santa-maria-catena': t(
    'Chiesa gotico-catalana vicino alla Cala.',
    'Gothic-Catalan church near the Cala.',
    'Église gothique-catalane près de la Cala.',
    'Gotycko-kataloński kościół w pobliżu Cala.',
  ),
  spasimo: t(
    'Chiesa incompiuta nella Kalsa, una delle parti più antiche della città.',
    'Unfinished church in the Kalsa, one of the oldest parts of the city.',
    'Église inachevée dans la Kalsa, l’une des plus anciennes parties de la ville.',
    'Niedokończony kościół w Kalsie, jednej z najstarszych części miasta.',
  ),
  'san-giovanni-lebbrosi': t(
    'Chiesa romanica siculo-normanna nel quartiere Settecannoli.',
    'Romanesque Sicilian-Norman church in the Settecannoli district.',
    'Église romane sicilo-normande dans le quartier Settecannoli.',
    'Romański sycylijsko-normański kościół w dzielnicy Settecannoli.',
  ),
  'santo-spirito': t(
    'Chiesa normanna detta «del Vespro», già abbazia cistercense, dentro il cimitero di Sant’Orsola.',
    'Norman church known as «of the Vespers», once a Cistercian abbey, inside the Sant’Orsola cemetery.',
    'Église normande dite « des Vêpres », ancienne abbaye cistercienne, dans le cimetière de Sant’Orsola.',
    'Normański kościół zwany «Nieszporów», dawne opactwo cystersów, na cmentarzu Sant’Orsola.',
  ),
  'san-giuseppe-teatini': t(
    'Chiesa dei Padri Teatini che si affaccia sul Cassaro, nel centro storico.',
    'Church of the Theatine Fathers on the Cassaro, in the historic centre.',
    'Église des Pères théatins sur le Cassaro, dans le centre historique.',
    'Kościół teatynów przy Cassaro, w historycznym centrum.',
  ),
  'immacolata-capo': t(
    'Chiesa barocca nel quartiere Capo, vicino a Porta Carini.',
    'Baroque church in the Capo district, near Porta Carini.',
    'Église baroque du quartier Capo, près de la Porta Carini.',
    'Barokowy kościół w dzielnicy Capo, blisko Porta Carini.',
  ),
  'carmine-maggiore': t(
    'Chiesa e convento dei Carmelitani nel quartiere Albergheria.',
    'Church and convent of the Carmelites in the Albergheria district.',
    'Église et couvent des Carmes dans le quartier Albergheria.',
    'Kościół i klasztor karmelitów w dzielnicy Albergheria.',
  ),
  'san-matteo': t(
    'Chiesa che si affaccia sul Cassaro, oggi via Vittorio Emanuele.',
    'Church on the Cassaro, today’s via Vittorio Emanuele.',
    'Église donnant sur le Cassaro, aujourd’hui via Vittorio Emanuele.',
    'Kościół przy Cassaro, dzisiejszej via Vittorio Emanuele.',
  ),
  'oratorio-san-domenico': t(
    'Oratorio del Rosario in via dei Bambinai, vicino alla Vucciria.',
    'Oratory of the Rosary on via dei Bambinai, near the Vucciria.',
    'Oratoire du Rosaire, via dei Bambinai, près de la Vucciria.',
    'Oratorium Różańca przy via dei Bambinai, blisko Vucciria.',
  ),
  'oratorio-san-lorenzo': t(
    'Oratorio del centro storico, tra quelli sorti fra fine Cinquecento e Seicento.',
    'Oratory in the historic centre, among those built between the late sixteenth and the seventeenth century.',
    'Oratoire du centre historique, parmi ceux construits entre la fin du XVIe et le XVIIe siècle.',
    'Oratorium w historycznym centrum, jedno z powstałych między końcem XVI a XVII wiekiem.',
  ),
  'chiesa-sant-agostino': t(
    'Chiesa nel quartiere del Capo.',
    'Church in the Capo district.',
    'Église du quartier du Capo.',
    'Kościół w dzielnicy Capo.',
  ),

  // —— Musei ——
  'museo-pitre': t(
    'Museo etnografico fondato nel 1909 dallo studioso Giuseppe Pitrè, di proprietà del Comune.',
    'Ethnographic museum founded in 1909 by the scholar Giuseppe Pitrè, owned by the city.',
    'Musée ethnographique fondé en 1909 par l’érudit Giuseppe Pitrè, propriété de la ville.',
    'Muzeum etnograficzne założone w 1909 roku przez badacza Giuseppe Pitrè, własność miasta.',
  ),
  'museo-diocesano': t(
    'Museo ecclesiastico negli ambienti del Palazzo Arcivescovile.',
    'Church museum in rooms of the Archbishop’s Palace.',
    'Musée ecclésiastique dans des salles du palais archiépiscopal.',
    'Muzeum kościelne w salach Pałacu Arcybiskupiego.',
  ),
  'museo-gemmellaro': t(
    'Museo di paleontologia e geologia dell’Università.',
    'The university’s palaeontology and geology museum.',
    'Musée de paléontologie et de géologie de l’Université.',
    'Uniwersyteckie muzeum paleontologii i geologii.',
  ),

  // —— Giardini ——
  'villa-giulia': t(
    'Giardino pubblico tra via Lincoln e il Foro Italico, accanto all’Orto botanico.',
    'Public garden between via Lincoln and the Foro Italico, next to the Botanical Garden.',
    'Jardin public entre la via Lincoln et le Foro Italico, à côté du Jardin botanique.',
    'Park publiczny między via Lincoln a Foro Italico, obok Ogrodu Botanicznego.',
  ),
  'giardino-inglese': t(
    'Parco pubblico progettato nel 1851 da Giovan Battista Filippo Basile.',
    'Public park designed in 1851 by Giovan Battista Filippo Basile.',
    'Parc public conçu en 1851 par Giovan Battista Filippo Basile.',
    'Park publiczny zaprojektowany w 1851 roku przez Giovana Battistę Filippa Basile.',
  ),
  'villa-bonanno': t(
    'Giardino pubblico nel quartiere del Palazzo Reale.',
    'Public garden in the Palazzo Reale district.',
    'Jardin public du quartier du Palazzo Reale.',
    'Park publiczny w dzielnicy Palazzo Reale.',
  ),
  'giardino-garibaldi': t(
    'Giardino pubblico al centro di piazza Marina, progettato da Giovan Battista Filippo Basile.',
    'Public garden at the centre of piazza Marina, designed by Giovan Battista Filippo Basile.',
    'Jardin public au centre de la piazza Marina, conçu par Giovan Battista Filippo Basile.',
    'Park publiczny pośrodku piazza Marina, zaprojektowany przez Giovana Battistę Filippa Basile.',
  ),
  'parco-favorita': t(
    'Parco cittadino ai piedi del Monte Pellegrino, nato a fine Settecento come tenuta reale.',
    'City park at the foot of Monte Pellegrino, created in the late eighteenth century as a royal estate.',
    'Parc urbain au pied du Monte Pellegrino, créé à la fin du XVIIIe siècle comme domaine royal.',
    'Park miejski u stóp Monte Pellegrino, powstały pod koniec XVIII wieku jako posiadłość królewska.',
  ),
  'parco-orleans': t(
    'Giardino zoologico urbano accanto al palazzo d’Orléans, unico parco ornitologico d’Italia.',
    'Urban zoo garden next to Palazzo d’Orléans, the only ornithological park in Italy.',
    'Jardin zoologique urbain à côté du palais d’Orléans, seul parc ornithologique d’Italie.',
    'Miejski ogród zoologiczny obok Palazzo d’Orléans, jedyny park ornitologiczny we Włoszech.',
  ),
  'villa-trabia': t(
    'Villa storica con un piccolo parco seicentesco e un edificio settecentesco.',
    'Historic villa with a small seventeenth-century park and an eighteenth-century building.',
    'Villa historique avec un petit parc du XVIIe siècle et un bâtiment du XVIIIe.',
    'Zabytkowa willa z niewielkim siedemnastowiecznym parkiem i osiemnastowiecznym budynkiem.',
  ),

  // —— Quartieri ——
  kalsa: t(
    'Uno dei quattro rioni storici del centro, detto anche Tribunali.',
    'One of the four historic districts of the centre, also called Tribunali.',
    'L’un des quatre quartiers historiques du centre, aussi appelé Tribunali.',
    'Jedna z czterech historycznych dzielnic centrum, zwana też Tribunali.',
  ),
  albergheria: t(
    'Quartiere storico attorno al Palazzo Reale, sede del mercato di Ballarò.',
    'Historic district around the Palazzo Reale, home of the Ballarò market.',
    'Quartier historique autour du Palazzo Reale, où se tient le marché de Ballarò.',
    'Historyczna dzielnica wokół Palazzo Reale, z targiem Ballarò.',
  ),
  castellammare: t(
    'Il rione storico detto anche Loggia, tra la Cala e la Vucciria.',
    'The historic district also called Loggia, between the Cala and the Vucciria.',
    'Le quartier historique aussi appelé Loggia, entre la Cala et la Vucciria.',
    'Historyczna dzielnica zwana też Loggia, między Cala a Vucciria.',
  ),

  // —— Cibo ——
  'focacceria-san-francesco': t(
    'Locale storico della Kalsa, noto per il pani câ mèusa.',
    'Historic eatery in the Kalsa, known for pani câ mèusa.',
    'Établissement historique de la Kalsa, réputé pour le pani câ mèusa.',
    'Zabytkowy lokal w Kalsie, znany z pani câ mèusa.',
  ),

  // —— Fuori città ——
  barcarello: t(
    'La spiaggia di Barcarello è la parte meridionale del litorale di Sferracavallo, borgata di Palermo.',
    'Barcarello beach is the southern part of the shore of Sferracavallo, a seaside district of Palermo.',
    'La plage de Barcarello est la partie sud du littoral de Sferracavallo, quartier maritime de Palerme.',
    'Plaża Barcarello to południowa część wybrzeża Sferracavallo, nadmorskiej dzielnicy Palermo.',
  ),
  'isola-delle-femmine': t(
    'Paese sul mare con di fronte l’isolotto omonimo, oggi riserva naturale, su cui resta una torre in gran parte diroccata.',
    'A seaside town facing the islet of the same name, now a nature reserve, where a largely ruined tower still stands.',
    'Bourg du bord de mer face à l’îlot du même nom, aujourd’hui réserve naturelle, avec une tour en grande partie ruinée.',
    'Miasteczko nad morzem naprzeciw wysepki o tej samej nazwie, dziś rezerwatu, z mocno zrujnowaną wieżą.',
  ),
  'capo-zafferano': t(
    'Piccolo promontorio nel territorio di Santa Flavia, dove inizia il golfo di Palermo, con calette rocciose per scendere al mare.',
    'A small headland in Santa Flavia where the Gulf of Palermo begins, with rocky coves giving access to the sea.',
    'Petit promontoire de Santa Flavia où commence le golfe de Palerme, avec des criques rocheuses pour accéder à la mer.',
    'Niewielki przylądek w gminie Santa Flavia, gdzie zaczyna się Zatoka Palermo, ze skalistymi zatoczkami.',
  ),
  cefalu: t(
    'Cittadina sul mare ai piedi di un promontorio roccioso, nota meta balneare; il suo duomo è Patrimonio dell’umanità UNESCO.',
    'A seaside town at the foot of a rocky headland and a well-known beach resort; its cathedral is a UNESCO World Heritage site.',
    'Ville côtière au pied d’un promontoire rocheux, station balnéaire réputée ; sa cathédrale est au patrimoine mondial de l’UNESCO.',
    'Nadmorskie miasteczko u stóp skalistego cypla i znany kurort; tutejsza katedra jest na liście UNESCO.',
  ),
  zingaro: t(
    'Area naturale protetta istituita nel 1981, a ovest del golfo di Castellammare, tra Castellammare del Golfo e San Vito Lo Capo.',
    'A protected natural area established in 1981, west of the Gulf of Castellammare, between Castellammare del Golfo and San Vito Lo Capo.',
    'Espace naturel protégé créé en 1981, à l’ouest du golfe de Castellammare, entre Castellammare del Golfo et San Vito Lo Capo.',
    'Obszar chroniony utworzony w 1981 roku na zachód od zatoki Castellammare, między Castellammare del Golfo a San Vito Lo Capo.',
  ),
  'san-vito-lo-capo': t(
    'Località balneare all’estremità ovest del golfo di Castellammare; è diffusa anche l’arrampicata.',
    'A seaside resort at the western end of the Gulf of Castellammare; rock climbing is also popular here.',
    'Station balnéaire à l’extrémité ouest du golfe de Castellammare ; l’escalade y est aussi très pratiquée.',
    'Kurort nadmorski na zachodnim krańcu zatoki Castellammare; popularna jest tu także wspinaczka.',
  ),
  monreale: t(
    'Città della città metropolitana di Palermo, sede arcivescovile; la sua cattedrale fa parte del sito UNESCO arabo-normanno.',
    'A town next to Palermo and seat of an archbishop; its cathedral is part of the Arab-Norman UNESCO site.',
    'Ville de la métropole de Palerme, siège d’un archevêché ; sa cathédrale fait partie du site UNESCO arabo-normand.',
    'Miasto tuż obok Palermo, siedziba arcybiskupstwa; jego katedra należy do arabsko-normańskiego obiektu UNESCO.',
  ),
  bagheria: t(
    'Detta «Città delle ville», è il comune più popoloso dell’area metropolitana dopo Palermo e comprende la frazione marinara di Aspra.',
    'Known as the “town of villas”, it is the most populous town of the area after Palermo and includes the seaside village of Aspra.',
    'Surnommée « la ville des villas », la plus peuplée de la métropole après Palerme, elle comprend le village marin d’Aspra.',
    'Zwana „miastem willi”, największe po Palermo w obszarze metropolitalnym; należy do niej nadmorska osada Aspra.',
  ),
  corleone: t(
    'Città di montagna a 542 metri, nell’interno; nel suo territorio ci sono le Gole del Drago e la cascata delle Due Rocche.',
    'An inland mountain town at 542 metres; its territory includes the Gole del Drago gorges and the Due Rocche waterfall.',
    'Ville de montagne à 542 mètres, dans l’intérieur ; on y trouve les gorges du Drago et la cascade des Due Rocche.',
    'Górskie miasto w głębi wyspy, 542 m n.p.m.; w okolicy są wąwozy Gole del Drago i wodospad Due Rocche.',
  ),
  erice: t(
    'Il centro sta sulla vetta del monte omonimo, sopra Trapani; il nome viene da Eryx, personaggio mitologico figlio di Afrodite.',
    'The old town sits on top of the mountain of the same name, above Trapani; its name comes from Eryx, a mythical son of Aphrodite.',
    'Le vieux bourg occupe le sommet du mont du même nom, au-dessus de Trapani ; son nom vient d’Éryx, fils mythique d’Aphrodite.',
    'Stare miasto leży na szczycie góry o tej samej nazwie nad Trapani; nazwa pochodzi od Eryksa, mitycznego syna Afrodyty.',
  ),
  segesta: t(
    'Antica città elima sul Monte Barbaro: nel parco archeologico ci sono un tempio dorico e un teatro di età ellenistica.',
    'An ancient Elymian city on Monte Barbaro: the archaeological park holds a Doric temple and a Hellenistic theatre.',
    'Ancienne cité élyme sur le Monte Barbaro : le parc archéologique abrite un temple dorique et un théâtre hellénistique.',
    'Starożytne miasto Elymów na Monte Barbaro: w parku archeologicznym są świątynia dorycka i teatr hellenistyczny.',
  ),
  'trapani-saline': t(
    'Città su una penisola a forma di falce; nella vicina riserva delle saline si estrae ancora il sale e sostano i fenicotteri.',
    'A city on a sickle-shaped peninsula; in the nearby salt-pan reserve sea salt is still produced and flamingos stop over.',
    'Ville sur une péninsule en forme de faucille ; dans la réserve des salines voisine, on récolte encore le sel et les flamants font halte.',
    'Miasto na półwyspie w kształcie sierpa; w pobliskim rezerwacie salin wciąż pozyskuje się sól i zatrzymują się flamingi.',
  ),
};
