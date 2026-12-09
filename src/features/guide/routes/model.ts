// Un percorso: tappe ordinate (id del catalogo), con una nota per tappa se serve. I percorsi
// suggeriti sono scritti a mano; quello della procedura «La tua giornata» è composto sul telefono
// con lo stesso modello, quindi si mostra con la stessa schermata.
import type { GuideText } from '../model';

export interface RouteStop {
  /** Id di un `CatalogPlace`. */
  placeId: string;
  /** Perché si passa di qui, in una riga (solo se aggiunge qualcosa a ciò che dice la scheda del luogo). */
  note?: GuideText;
  /** Minuti di permanenza se diversi da quelli della scheda del luogo. */
  stayMinutes?: number;
  /** La tappa è il pranzo di cibo di strada (solo nei percorsi composti). */
  lunch?: boolean;
}

export interface GuideRoute {
  id: string;
  title: GuideText;
  lead: GuideText;
  /** Luogo la cui foto illustra il percorso nel menu. */
  coverId: string;
  stops: RouteStop[];
  /** `suggested`: del catalogo; `custom`: composto da «La tua giornata» (resta sul telefono). */
  kind: 'suggested' | 'custom';
  /** Solo `custom`: ora di partenza in minuti da mezzanotte e giorno `AAAA-MM-GG` di riferimento. */
  startMinutes?: number;
  day?: string;
}
