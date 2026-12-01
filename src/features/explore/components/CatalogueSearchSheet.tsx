// Il foglio di ricerca con le zone delle case pubblicate. Se l'elenco non arriva, il foglio
// funziona lo stesso (la zona si scrive a mano).
import type { PublicProperty } from '@/api';

import { useCatalogue } from '../data';
import { SearchSheet, type SearchSheetProps } from './SearchSheet';

export function zonesOf(properties: PublicProperty[]): string[] {
  return [...new Set(properties.map((property) => property.zone).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'it'));
}

export function CatalogueSearchSheet(props: Omit<SearchSheetProps, 'zones'>) {
  const catalogue = useCatalogue();
  return <SearchSheet {...props} zones={catalogue.status === 'ready' ? zonesOf(catalogue.data) : []} />;
}
