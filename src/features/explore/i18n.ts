// I tipi di use-intl non conoscono le chiavi dei cataloghi: il traduttore si tipizza qui, una volta.
import type { ReactNode } from 'react';
import { useTranslations } from 'use-intl';

type Values = Record<string, string | number>;

export type Translate = ((key: string, values?: Values) => string) & {
  rich(key: string, values: Record<string, string | number | ((chunks: ReactNode) => ReactNode)>): ReactNode;
};

export function useT(namespace: string): Translate {
  return useTranslations(namespace as never) as unknown as Translate;
}
