import { useTranslations } from 'use-intl';

import type { WalkTranslate } from '../runtime/texts';

export const useWalkT = (): WalkTranslate => useTranslations('app.walk' as never) as unknown as WalkTranslate;
