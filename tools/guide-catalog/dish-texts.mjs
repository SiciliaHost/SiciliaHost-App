// Due o tre frasi per piatto (cos'è, come si mangia), in quattro lingue. Solo fatti letti il 2026-12-23
// sulla voce di it.wikipedia indicata in `dishes.mjs`. Niente prezzi, orari o aneddoti.
// Ordine delle lingue: italiano, inglese, francese, polacco.
const t = (it, en, fr, pl) => ({ it, en, fr, pl });

export const DISH_SUMMARIES = {
  'pani-ca-meusa': t(
    'Panino morbido con semi di sesamo, farcito di milza e polmone di vitello soffritti nello strutto. Si mangia caldo, semplice (schettu) o con caciocavallo o ricotta (maritatu).',
    'A soft sesame-seed roll filled with veal spleen and lung fried in lard. Eaten hot, either plain (schettu) or with caciocavallo cheese or ricotta (maritatu).',
    'Petit pain moelleux au sésame garni de rate et de poumon de veau revenus au saindoux. Il se mange chaud, nature (schettu) ou avec du caciocavallo ou de la ricotta (maritatu).',
    'Miękka bułka z sezamem z cielęcą śledzioną i płucami smażonymi na smalcu. Je się ją na ciepło, samą (schettu) albo z serem caciocavallo lub ricottą (maritatu).',
  ),
  panelle: t(
    'Frittelle di farina di ceci, acqua e prezzemolo. Si mangiano da sole con sale, pepe e limone, oppure, più spesso, dentro un panino al sesamo: pane e panelle.',
    'Fritters made of chickpea flour, water and parsley. Eaten on their own with salt, pepper and lemon or, more often, in a sesame roll: pane e panelle.',
    'Beignets de farine de pois chiches, d’eau et de persil. On les mange seuls avec sel, poivre et citron ou, plus souvent, dans un pain au sésame : pane e panelle.',
    'Placuszki z mąki z ciecierzycy, wody i pietruszki. Je się je same, z solą, pieprzem i cytryną, albo częściej w bułce z sezamem: pane e panelle.',
  ),
  crocche: t(
    'Cilindri di patate fritti, che a Palermo si chiamano anche cazzilli: nell’impasto solo patate, sale, pepe e menta, senza panatura. Spesso si mangiano con le panelle.',
    'Fried potato rolls, also called cazzilli in Palermo: just potato, salt, pepper and mint, with no breadcrumb coating. They are often eaten with panelle.',
    'Petits rouleaux de pomme de terre frits, appelés aussi cazzilli à Palerme : pomme de terre, sel, poivre et menthe, sans panure. On les mange souvent avec les panelle.',
    'Smażone wałeczki z ziemniaków, w Palermo zwane też cazzilli: tylko ziemniaki, sól, pieprz i mięta, bez panierki. Często je się je razem z panelle.',
  ),
  arancina: t(
    'Palla o cono di riso impanato e fritto, di 8-10 cm, farcito di solito con ragù, piselli e caciocavallo oppure con prosciutto e mozzarella. A Palermo è tradizione mangiarne per Santa Lucia.',
    'A breaded, fried ball or cone of rice, 8–10 cm across, usually filled with meat sauce, peas and caciocavallo, or with ham and mozzarella. In Palermo it is traditional on St Lucy’s day.',
    'Boule ou cône de riz pané et frit, de 8 à 10 cm, garni le plus souvent de ragù, petits pois et caciocavallo, ou de jambon et mozzarella. À Palerme, on en mange pour la Sainte-Lucie.',
    'Panierowana, smażona kula lub stożek z ryżu (8–10 cm), zwykle z ragù, groszkiem i caciocavallo albo z szynką i mozzarellą. W Palermo tradycyjnie je się je w dzień św. Łucji.',
  ),
  sfincione: t(
    'Pane pizza morbido e lievitato, coperto di salsa di pomodoro, cipolla, acciughe, origano e caciocavallo. È uno dei cibi da strada più simbolici di Palermo.',
    'A soft, spongy pizza-like bread topped with tomato sauce, onion, anchovies, oregano and caciocavallo. It is one of Palermo’s most iconic street foods.',
    'Pain-pizza moelleux et levé, couvert de sauce tomate, d’oignon, d’anchois, d’origan et de caciocavallo. C’est l’un des plats de rue les plus emblématiques de Palerme.',
    'Miękkie, wyrośnięte ciasto jak na pizzę z sosem pomidorowym, cebulą, anchois, oregano i caciocavallo. To jedno z najbardziej charakterystycznych dań ulicznych Palermo.',
  ),
  stigghiola: t(
    'Budella, soprattutto di agnello, lavate, condite con prezzemolo, infilate su uno spiedino o avvolte su un cipollotto e cotte sulla brace. Si mangiano calde, per strada, con sale e limone.',
    'Intestines, mainly lamb, washed, seasoned with parsley, skewered or wound around a spring onion and grilled over embers. Eaten hot, in the street, with salt and lemon.',
    'Boyaux, surtout d’agneau, lavés, assaisonnés de persil, enfilés sur une brochette ou enroulés autour d’un oignon nouveau et grillés à la braise. On les mange chauds, dans la rue, avec sel et citron.',
    'Jelita, głównie jagnięce, umyte, przyprawione pietruszką, nadziane na szpadkę lub owinięte wokół dymki i pieczone nad żarem. Je się je na gorąco, na ulicy, z solą i cytryną.',
  ),
  frittola: t(
    'Frattaglie e scarti di vitello bolliti e poi rosolati, spesso nello strutto, tenuti caldi in una cesta coperta da un panno. Il venditore le prende con la mano e le serve su carta o in un panino.',
    'Veal offal and trimmings, boiled then browned, often in lard, and kept hot in a cloth-covered basket. The seller scoops them out by hand and serves them on paper or in a roll.',
    'Abats et parures de veau bouillis puis rissolés, souvent au saindoux, gardés au chaud dans un panier couvert d’un linge. Le vendeur les sort à la main et les sert sur du papier ou dans un petit pain.',
    'Cielęce podroby i okrawki, gotowane, potem podsmażane, często na smalcu, trzymane w cieple w koszu pod ściereczką. Sprzedawca wyjmuje je ręką i podaje na papierze lub w bułce.',
  ),
  quarume: t(
    'Diverse parti della trippa di vitello bollite con cipolle, sedano, carote e prezzemolo. Si serve calda, nel brodo di cottura oppure asciutta con sale, pepe e olio.',
    'Several kinds of veal tripe boiled with onions, celery, carrots and parsley. Served hot, either in its cooking broth or drained, with salt, pepper and oil.',
    'Différentes parties des tripes de veau bouillies avec oignons, céleri, carottes et persil. Servie chaude, dans son bouillon ou égouttée avec sel, poivre et huile.',
    'Różne części cielęcych flaków gotowane z cebulą, selerem, marchewką i pietruszką. Podawane na gorąco, w wywarze albo odsączone, z solą, pieprzem i oliwą.',
  ),
  iris: t(
    'Dolce di pasta lievitata fritta, di forma tonda, ripieno di crema di ricotta e cioccolato. A Palermo si mangia caldo, a tutte le ore; esiste anche cotto al forno.',
    'A round sweet of fried leavened dough filled with ricotta cream and chocolate. In Palermo it is eaten warm at any time of day; there is also an oven-baked version.',
    'Douceur ronde en pâte levée frite, fourrée de crème de ricotta et de chocolat. À Palerme on la mange chaude à toute heure ; elle existe aussi cuite au four.',
    'Okrągły słodki wypiek ze smażonego ciasta drożdżowego z kremem z ricotty i czekoladą. W Palermo je się go na ciepło o każdej porze; jest też wersja pieczona.',
  ),
  cannolo: t(
    'Cialda croccante a tubo ripiena di ricotta, un classico della pasticceria siciliana nato come dolce di carnevale. Va riempito al momento, perché la cialda resti croccante.',
    'A crisp tube of fried pastry filled with ricotta, a Sicilian classic that began as a Carnival treat. It should be filled just before eating so the shell stays crunchy.',
    'Tube de pâte croustillante fourré de ricotta, un classique de la pâtisserie sicilienne né pour le carnaval. On le garnit au dernier moment pour qu’il reste croustillant.',
    'Chrupiąca rurka z ciasta nadziewana ricottą, sycylijska klasyka, która zaczęła jako karnawałowy przysmak. Nadziewa się ją tuż przed jedzeniem, by pozostała chrupiąca.',
  ),
  cassata: t(
    'Torta di ricotta zuccherata, gocce di cioccolato, pan di Spagna, pasta reale e frutta candita. Un tempo si preparava per Pasqua; esiste anche in versione piccola, la cassatina.',
    'A cake of sweetened ricotta, chocolate chips, sponge, marzipan and candied fruit. It was once made for Easter; there is also a single-portion version, the cassatina.',
    'Gâteau de ricotta sucrée, pépites de chocolat, génoise, pâte d’amande et fruits confits. Autrefois préparé pour Pâques, il existe aussi en portion individuelle, la cassatina.',
    'Tort ze słodzonej ricotty, kawałków czekolady, biszkoptu, marcepanu i kandyzowanych owoców. Dawniej robiono go na Wielkanoc; jest też mała porcja, cassatina.',
  ),
  granita: t(
    'Dolce freddo al cucchiaio di acqua, zucchero e frutta o altri gusti, come caffè, mandorla o pistacchio, servito in bicchiere. Con la brioche è la colazione tipica siciliana, soprattutto d’estate.',
    'A semi-frozen spoon dessert of water, sugar and fruit or flavours such as coffee, almond or pistachio, served in a glass. With a brioche it is a typical Sicilian breakfast, especially in summer.',
    'Dessert glacé à la cuillère à base d’eau, de sucre et de fruits ou d’autres parfums (café, amande, pistache), servi en verre. Avec une brioche, c’est le petit-déjeuner sicilien, surtout l’été.',
    'Półmrożony deser z wody, cukru i owoców lub innych smaków (kawa, migdał, pistacja), podawany w szklance. Z brioszką to typowe sycylijskie śniadanie, zwłaszcza latem.',
  ),
};
