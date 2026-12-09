// La scheda «Cerca»: la ricerca delle case di SiciliaHost (date, ospiti, zona, filtri, risultati in
// colonne). `/soggiorni` resta il suo indirizzo; i soggiorni dell'utente sono in `/miei-soggiorni`.
import { SearchView } from '@/features/explore/screens/SearchScreen';

export default function SearchTabScreen() {
  return <SearchView testID="route:(tabs)/soggiorni" />;
}
