// La scheda «Soggiorni»: le case di SiciliaHost, tutte, con la ricerca (date, ospiti, zona, filtri, risultati in
// colonne). È l'unico posto dove stanno le case; i soggiorni dell'utente sono in `/miei-soggiorni`.
import { SearchView } from '@/features/explore/screens/SearchScreen';

export default function StaysTabScreen() {
  return <SearchView testID="route:(tabs)/soggiorni" />;
}
