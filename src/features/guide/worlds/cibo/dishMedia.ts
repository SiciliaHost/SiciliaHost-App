// Descrizione e foto delle schede dei piatti. Il file dei dati (`dishes.generated.json`, stesso
// formato di questo tipo) non c'è ancora: finché manca la scheda usa i testi del mondo «cibo».
import type { PlacePhoto } from '../../catalog/types';
import type { GuideText } from '../../model';

export interface DishMedia {
  summary: GuideText;
  photos: PlacePhoto[];
  source: string;
  verifiedAt: string;
}

export const DISH_MEDIA: Readonly<Record<string, DishMedia>> = {};
