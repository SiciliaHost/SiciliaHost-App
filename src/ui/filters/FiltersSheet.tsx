// Il foglio dei filtri: tutte le scelte, «Azzera» e «Mostra N». I filtri valgono subito: chi lo usa
// cambia il proprio stato a ogni tocco, «Mostra N» chiude soltanto.
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { Button } from '../Button';
import { Sheet } from '../sheet/Sheet';
import { useFiltersT } from './useFiltersT';

export interface FiltersSheetProps {
  onClose: () => void;
  onReset: () => void;
  /** Quanti filtri sono attivi: a zero «Azzera» è spento. */
  count: number;
  /** L'etichetta intera del pulsante che chiude, già tradotta: «Mostra 12 luoghi». */
  resultLabel: string;
  children: ReactNode;
  testID?: string;
}

export function FiltersSheet({ onClose, onReset, count, resultLabel, children, testID }: FiltersSheetProps) {
  const t = useFiltersT();
  return (
    <Sheet
      testID={testID}
      title={t('title')}
      onClose={onClose}
      footer={
        <>
          <Button label={t('reset')} variant="link" disabled={count === 0} onPress={onReset} />
          <Button label={resultLabel} variant="secondary" onPress={onClose} style={styles.show} />
        </>
      }
    >
      {children}
    </Sheet>
  );
}

const styles = StyleSheet.create({ show: { flex: 1 } });
