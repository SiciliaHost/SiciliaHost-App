import { useTranslations } from 'use-intl';

/** I testi `app.core.filters`: i tipi di use-intl non conoscono le chiavi. */
export const useFiltersT = () => useTranslations('app.core.filters' as never) as unknown as (key: string, values?: Record<string, string | number>) => string;
