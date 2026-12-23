import { useTranslations } from 'use-intl';

/** I testi `app.core.gallery`: i tipi di use-intl non conoscono le chiavi. */
export const useGalleryT = () => useTranslations('app.core.gallery' as never) as unknown as (key: string, values?: Record<string, string | number>) => string;
