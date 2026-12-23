// Descrizione e foto delle schede dei piatti: `dishes.generated.json`, composto da
// `tools/guide-catalog/build.mjs` (testi dalle voci di Wikipedia, foto di Commons con licenza verificata).
import type { PlacePhoto } from '../../catalog/types';
import type { GuideText } from '../../model';

import raw from './dishes.generated.json';

export interface DishMedia {
  summary: GuideText;
  photos: PlacePhoto[];
  source: string;
  verifiedAt: string;
}

export const DISH_MEDIA = raw as unknown as Readonly<Record<string, DishMedia>>;
