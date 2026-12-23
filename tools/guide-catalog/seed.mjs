// Elenco curato dei luoghi della Guida di Palermo: chi, dove (quartiere), di che tipo, quanto ci si ferma.
// Coordinate, voce di Wikipedia e foto NON stanno qui: le risolve `build.mjs` da Wikidata e da Wikimedia
// Commons e le scrive in `src/features/guide/catalog/catalog.generated.json`. I testi stanno in `texts.mjs`.
//
//   p(id, voce di it.wikipedia, nome, categoria, quartiere, etichette, minuti di visita, extra)
//
// Categorie: monument church palace museum market food district garden landmark.
// `ref`: il luogo esiste già in un mondo della Guida (musei, cibo, spiagge): dati pratici da lì.
const list = [];
const p = (id, wiki, name, category, zone, tags, visit, extra = {}) => list.push({ id, wiki, name, category, zone, tags, visit, ...extra });

// —— Già nei mondi della Guida (orari, prezzi e coordinate restano nel mondo) ——
p('palazzo-normanni', 'Palazzo dei Normanni', 'Palazzo dei Normanni e Cappella Palatina', 'palace', 'Albergheria', ['arabNorman', 'unesco', 'mosaics'], 90, { ref: 'musei' });
p('cattedrale', 'Cattedrale di Palermo', 'Cattedrale di Palermo', 'church', 'Cassaro', ['arabNorman', 'unesco', 'panorama'], 60, { ref: 'musei' });
p('monreale-duomo', 'Duomo di Monreale', 'Duomo di Monreale', 'church', 'Monreale', ['arabNorman', 'unesco', 'mosaics'], 90, { ref: 'musei' });
p('teatro-massimo', 'Teatro Massimo (Palermo)', 'Teatro Massimo', 'monument', 'Politeama', ['evening'], 60, { ref: 'musei' });
p('abatellis', 'Palazzo Abatellis', 'Palazzo Abatellis', 'museum', 'Kalsa', ['baroque'], 75, { ref: 'musei' });
p('salinas', 'Museo archeologico regionale Antonio Salinas', 'Museo archeologico Salinas', 'museum', 'Centro storico', ['archaeology', 'kids'], 75, { ref: 'musei' });
p('martorana', "Chiesa di Santa Maria dell'Ammiraglio", 'La Martorana', 'church', 'Quattro Canti', ['arabNorman', 'unesco', 'mosaics'], 30, { ref: 'musei' });
p('san-cataldo', 'Chiesa di San Cataldo (Palermo)', 'San Cataldo', 'church', 'Quattro Canti', ['arabNorman', 'unesco'], 20, { ref: 'musei' });
p('san-giovanni-eremiti', 'Chiesa di San Giovanni degli Eremiti', 'San Giovanni degli Eremiti', 'church', 'Albergheria', ['arabNorman', 'unesco', 'garden', 'kids'], 45, { ref: 'musei' });
p('catacombe-cappuccini', 'Catacombe dei Cappuccini', 'Catacombe dei Cappuccini', 'museum', 'Cappuccini', ['macabre'], 45, { ref: 'musei', noPhoto: 'resti umani e, dentro, la fotografia è vietata: nessuna immagine' });
p('quattro-canti', 'Quattro Canti', 'Quattro Canti', 'monument', 'Quattro Canti', ['baroque', 'center', 'evening'], 15, { ref: 'musei', wikiAlt: 'Quattro Canti (Palermo)' });
p('zisa', 'La Zisa', 'Castello della Zisa', 'palace', 'Zisa', ['arabNorman', 'unesco', 'kids'], 60, { ref: 'musei' });
p('orto-botanico', 'Orto botanico di Palermo', 'Orto botanico', 'garden', 'Kalsa', ['kids', 'garden', 'shade'], 75, { ref: 'musei' });
p('steri', 'Palazzo Chiaramonte-Steri', 'Palazzo Steri-Chiaramonte', 'palace', 'Kalsa', ['gothic', 'history'], 60, { ref: 'musei' });
p('gam', 'Galleria d\'arte moderna Empedocle Restivo', "Galleria d'arte moderna", 'museum', 'Politeama', ['art'], 60, { ref: 'musei' });
p('marionette', 'Museo internazionale delle marionette Antonio Pasqualino', 'Museo internazionale delle marionette', 'museum', 'Kalsa', ['kids', 'puppets'], 60, { ref: 'musei' });
p('ponte-ammiraglio', "Ponte dell'Ammiraglio", "Ponte dell'Ammiraglio", 'monument', 'Brancaccio', ['arabNorman', 'unesco'], 15, { ref: 'musei' });
p('palazzina-cinese', 'Palazzina Cinese', 'Palazzina Cinese', 'palace', 'Parco della Favorita', ['garden', 'kids'], 45, { ref: 'musei' });
p('santa-cita', 'Oratorio del Rosario di Santa Cita', 'Oratorio di Santa Cita', 'church', 'Centro storico', ['baroque', 'oratory', 'stucco'], 30, { ref: 'musei' });
p('ballaro', 'Ballarò (Palermo)', 'Mercato di Ballarò', 'market', 'Albergheria', ['streetfood', 'market', 'morning'], 60, { ref: 'cibo' });
p('vucciria', 'Vucciria', 'Mercato della Vucciria', 'market', 'Castellammare', ['streetfood', 'market', 'evening'], 45, { ref: 'cibo' });
p('capo', 'Il Capo (Palermo)', 'Mercato del Capo', 'market', 'Capo', ['streetfood', 'market', 'morning'], 45, { ref: 'cibo', coordinates: { lat: 38.11923, lng: 13.35374 } });
p('borgo-vecchio', 'Borgo Vecchio (Palermo)', 'Mercato di Borgo Vecchio', 'market', 'Borgo Vecchio', ['streetfood', 'market'], 40, { ref: 'cibo' });
p('mondello', 'Mondello', 'Mondello', 'landmark', 'Mondello', ['sea', 'kids'], 180, { ref: 'spiagge' });
p('sferracavallo', 'Sferracavallo', 'Sferracavallo', 'landmark', 'Sferracavallo', ['sea', 'evening', 'streetfood'], 120, { ref: 'spiagge' });

// —— Monumenti e luoghi notevoli ——
p('fontana-pretoria', 'Fontana Pretoria', 'Fontana Pretoria', 'monument', 'Kalsa', ['baroque', 'center', 'evening'], 15);
p('porta-nuova', 'Porta Nuova (Palermo)', 'Porta Nuova', 'monument', 'Albergheria', ['center', 'history'], 10);
p('porta-felice', 'Porta Felice', 'Porta Felice', 'monument', 'Kalsa', ['baroque', 'evening', 'seafront'], 10);
p('castello-a-mare', 'Castello a Mare (Palermo)', 'Castello a Mare', 'monument', 'Cala', ['history', 'seafront'], 30);
p('cuba', 'Cuba (Palermo)', 'La Cuba', 'palace', 'Cuba', ['arabNorman', 'garden'], 30);
p('teatro-politeama', 'Teatro Politeama (Palermo)', 'Teatro Politeama Garibaldi', 'monument', 'Politeama', ['evening', 'center'], 20);
p('albergo-povere', 'Albergo dei Poveri (Palermo)', 'Real Albergo dei Poveri', 'palace', 'Albergheria', ['baroque', 'history'], 20);
p('foro-italico', 'Foro Italico (Palermo)', 'Foro Italico', 'landmark', 'Kalsa', ['seafront', 'evening', 'kids', 'sea'], 60);
p('la-cala', 'La Cala (Palermo)', 'La Cala', 'landmark', 'Cala', ['seafront', 'evening', 'sea'], 30);
p('monte-pellegrino', 'Monte Pellegrino', 'Monte Pellegrino', 'landmark', 'Monte Pellegrino', ['panorama', 'nature'], 120);
p('santuario-santa-rosalia', 'Santuario di Santa Rosalia', 'Santuario di Santa Rosalia', 'church', 'Monte Pellegrino', ['panorama', 'nature', 'history'], 60);
p('castello-utveggio', 'Castello Utveggio', 'Castello Utveggio', 'landmark', 'Monte Pellegrino', ['panorama'], 20);
p('piazza-marina', 'Piazza Marina', 'Piazza Marina', 'landmark', 'Kalsa', ['evening', 'garden', 'center', 'kids'], 30);

// —— Palazzi, ville ——
p('palazzo-mirto', 'Palazzo Mirto', 'Palazzo Mirto', 'palace', 'Kalsa', ['baroque', 'history'], 45);
p('palazzo-butera', 'Palazzo Butera', 'Palazzo Butera', 'palace', 'Kalsa', ['baroque', 'art', 'seafront'], 60);
p('palazzo-conte-federico', 'Palazzo Conte Federico', 'Palazzo Conte Federico', 'palace', 'Albergheria', ['history', 'arabNorman'], 45);
p('palazzo-delle-aquile', 'Palazzo Pretorio (Palermo)', 'Palazzo delle Aquile', 'palace', 'Quattro Canti', ['center', 'baroque'], 20);
p('palazzo-sclafani', 'Palazzo Sclafani', 'Palazzo Sclafani', 'palace', 'Albergheria', ['gothic', 'history'], 20);
p('palazzo-ajutamicristo', 'Palazzo Ajutamicristo', 'Palazzo Ajutamicristo', 'palace', 'Kalsa', ['history', 'gothic'], 20);
p('palazzo-gangi', 'Palazzo Valguarnera-Gangi', 'Palazzo Valguarnera-Gangi', 'palace', 'Kalsa', ['baroque', 'history'], 30);
p('villino-florio', 'Villino Florio', 'Villino Florio', 'palace', 'Libertà', ['liberty'], 15);
p('villa-igiea', 'Villa Igiea', 'Villa Igiea', 'palace', 'Acquasanta', ['liberty', 'seafront'], 20);
p('villa-malfitano', 'Villa Malfitano', 'Villa Malfitano Whitaker', 'palace', 'Libertà', ['garden', 'history'], 60);
p('villa-niscemi', 'Villa Niscemi', 'Villa Niscemi', 'palace', 'Parco della Favorita', ['garden', 'baroque'], 30);
p('villa-whitaker', 'Villa Whitaker', 'Villa Whitaker', 'palace', 'Libertà', ['history'], 15);
p('grand-hotel-des-palmes', 'Grand Hotel et des Palmes', 'Grand Hotel et des Palmes', 'palace', 'Politeama', ['history'], 15);
p('palazzo-comitini', 'Palazzo Comitini', 'Palazzo Comitini', 'palace', 'Quattro Canti', ['baroque', 'center'], 20);
p('tonnara-florio', "Tonnara Florio", "Tonnara Florio dell'Arenella", 'palace', 'Arenella', ['seafront', 'history'], 30);

// —— Chiese e oratori ——
p('gesu-casa-professa', 'Chiesa del Gesù (Palermo)', 'Chiesa del Gesù (Casa Professa)', 'church', 'Albergheria', ['baroque', 'stucco'], 30);
p('san-domenico', 'Chiesa di San Domenico (Palermo)', 'Chiesa di San Domenico', 'church', 'Castellammare', ['baroque', 'evening', 'history'], 30);
p('santa-caterina', 'Chiesa di Santa Caterina (Palermo)', "Chiesa di Santa Caterina d'Alessandria", 'church', 'Quattro Canti', ['baroque', 'center'], 30);
p('san-francesco-assisi', "Chiesa di San Francesco d'Assisi (Palermo)", "Chiesa di San Francesco d'Assisi", 'church', 'Kalsa', ['gothic', 'history'], 30);
p('santa-maria-catena', 'Chiesa di Santa Maria della Catena (Palermo)', 'Santa Maria della Catena', 'church', 'Cala', ['seafront', 'history'], 20);
p('spasimo', 'Chiesa di Santa Maria dello Spasimo (Palermo)', 'Lo Spasimo', 'church', 'Kalsa', ['gothic', 'evening', 'history'], 30);
p('san-giovanni-lebbrosi', 'Chiesa di San Giovanni dei Lebbrosi', 'San Giovanni dei Lebbrosi', 'church', 'Brancaccio', ['arabNorman'], 20);
p('santo-spirito', 'Chiesa del Santo Spirito (Palermo)', 'Chiesa di Santo Spirito (Vespri)', 'church', 'Sant\'Orsola', ['history', 'arabNorman'], 20);
p('san-giuseppe-teatini', 'Chiesa di San Giuseppe dei Teatini', 'San Giuseppe dei Teatini', 'church', 'Quattro Canti', ['baroque', 'center'], 20);
p('immacolata-capo', 'Chiesa dell\'Immacolata Concezione al Capo', 'Immacolata Concezione al Capo', 'church', 'Capo', ['baroque', 'stucco'], 20);
p('carmine-maggiore', 'Chiesa del Carmine Maggiore', 'Chiesa del Carmine Maggiore', 'church', 'Albergheria', ['baroque', 'market'], 20);
p('san-matteo', 'Chiesa di San Matteo al Cassaro', 'San Matteo al Cassaro', 'church', 'Cassaro', ['baroque'], 20);
p('oratorio-san-domenico', 'Oratorio del Rosario di San Domenico', 'Oratorio del Rosario in San Domenico', 'church', 'Castellammare', ['baroque', 'oratory', 'stucco'], 30);
p('oratorio-san-lorenzo', 'Oratorio di San Lorenzo (Palermo)', 'Oratorio di San Lorenzo', 'church', 'Kalsa', ['baroque', 'oratory', 'stucco'], 30);
p('chiesa-sant-agostino', 'Chiesa di Sant\'Agostino (Palermo)', "Chiesa di Sant'Agostino", 'church', 'Capo', ['baroque', 'market'], 20);

// —— Musei (nuovi) ——
p('museo-pitre', 'Museo etnografico siciliano Giuseppe Pitrè', 'Museo etnografico Pitrè', 'museum', 'Parco della Favorita', ['history', 'kids', 'puppets'], 60);
p('museo-diocesano', 'Museo diocesano (Palermo)', 'Museo diocesano', 'museum', 'Cassaro', ['art', 'baroque'], 45);
p('museo-gemmellaro', 'Museo di paleontologia e geologia Gaetano Giorgio Gemmellaro', 'Museo geologico Gemmellaro', 'museum', 'Albergheria', ['kids', 'science'], 45);

// —— Giardini ——
p('villa-giulia', 'Villa Giulia (Palermo)', 'Villa Giulia', 'garden', 'Kalsa', ['kids', 'garden', 'shade'], 45);
p('giardino-inglese', 'Giardino Inglese (Palermo)', 'Giardino Inglese', 'garden', 'Libertà', ['garden', 'shade', 'kids'], 45);
p('villa-bonanno', 'Villa Bonanno', 'Villa Bonanno', 'garden', 'Albergheria', ['garden', 'center', 'kids'], 20);
p('giardino-garibaldi', 'Giardino Garibaldi', 'Giardino Garibaldi', 'garden', 'Kalsa', ['garden', 'kids', 'shade'], 20);
p('parco-favorita', 'Parco della Favorita', 'Parco della Favorita', 'garden', 'Parco della Favorita', ['garden', 'nature', 'kids'], 120);
p('parco-orleans', "Parco d'Orléans", "Parco d'Orléans", 'garden', 'Albergheria', ['garden', 'kids'], 45);
p('villa-trabia', 'Villa Trabia', 'Villa Trabia', 'garden', 'Libertà', ['garden', 'shade'], 30);

// —— Quartieri ——
p('kalsa', 'Kalsa', 'La Kalsa', 'district', 'Kalsa', ['arabNorman', 'baroque', 'evening', 'center'], 120);
p('albergheria', 'Albergheria', 'Albergheria', 'district', 'Albergheria', ['market', 'arabNorman', 'streetfood'], 120);
p('castellammare', 'Castellammare (Palermo)', 'Castellammare (Loggia)', 'district', 'Castellammare', ['evening', 'market', 'seafront'], 90);

// —— Cibo ——
p('focacceria-san-francesco', 'Antica focacceria San Francesco', 'Antica Focacceria San Francesco', 'food', 'Kalsa', ['streetfood', 'evening', 'kids'], 45);

export const SEED = list;

// —— Fuori città: spiagge e mete delle gite (`outside.generated.json`, fuori dal catalogo e dai percorsi) ——
// Id uguali a quelli dei mondi. Spiagge: coordinate dal mondo «spiagge» (`ref`). Mete delle gite senza
// spiaggia: coordinate e fonte del punto come in `worlds/gite/data.ts`.
const outside = [];
const o = (id, wiki, name, category, zone, tags, visit, extra = {}) => outside.push({ id, wiki, name, category, zone, tags, visit, noOfficialUrl: true, ...extra });
const wp = (title) => `https://it.wikipedia.org/wiki/${title}`;
const at = (lat, lng, coordinatesSource) => ({ coordinates: { lat, lng }, coordinatesSource });
const beach = (lat, lng) => ({ ref: 'spiagge', coordinates: { lat, lng } });

o('barcarello', 'Sferracavallo', 'Barcarello', 'beach', 'Sferracavallo', ['sea'], 120, beach(38.1955, 13.2765));
o('isola-delle-femmine', 'Isola delle Femmine', 'Isola delle Femmine', 'beach', 'Isola delle Femmine', ['sea', 'nature'], 180, beach(38.2, 13.25));
o('capo-zafferano', 'Capo Zafferano', 'Capo Zafferano', 'nature', 'Aspra', ['sea', 'nature', 'panorama'], 120, beach(38.1111, 13.5361));
o('cefalu', 'Cefalù', 'Cefalù', 'town', 'Cefalù', ['sea', 'history', 'unesco'], 360, beach(38.0394, 14.0219));
o('zingaro', 'Riserva naturale orientata dello Zingaro', 'Riserva dello Zingaro', 'nature', 'Scopello e San Vito Lo Capo', ['nature', 'sea', 'panorama'], 360, { ...beach(38.0817, 12.8085), officialUrl: 'https://www.riservazingaro.it/' });
o('san-vito-lo-capo', 'San Vito Lo Capo', 'San Vito Lo Capo', 'town', 'San Vito Lo Capo', ['sea'], 360, beach(38.1667, 12.75));
o('monreale', 'Monreale', 'Monreale', 'town', 'Monreale', ['history', 'arabNorman', 'unesco'], 240, at(38.0817, 13.2889, wp('Monreale')));
o('bagheria', 'Bagheria', 'Bagheria', 'town', 'Bagheria', ['history', 'baroque'], 240, at(38.0833, 13.5, wp('Bagheria')));
o('corleone', 'Corleone', 'Corleone', 'town', 'Corleone', ['nature', 'history'], 360, at(37.8167, 13.3, wp('Corleone')));
o('erice', 'Erice', 'Erice', 'town', 'Erice e Trapani', ['history', 'panorama'], 360, at(38.0375, 12.5875, wp('Erice')));
o('segesta', 'Segesta', 'Segesta', 'monument', 'Calatafimi-Segesta', ['archaeology', 'history', 'panorama'], 180, at(37.9414, 12.8325, wp('Segesta')));
o('trapani-saline', 'Trapani', 'Trapani e le saline', 'town', 'Trapani e Paceco', ['nature', 'sea'], 360, {
  ...at(38.0176, 12.5365, wp('Trapani')),
  categories: ['Saline di Trapani e Paceco'],
});

export const OUTSIDE_SEED = outside;
