// «Da €80 a notte»: in mono solo la cifra. Il prezzo pieno barrato compare solo se una
// promozione lo ha abbassato.
import { StyleSheet } from 'react-native';

import { AppText } from '@/ui';
import type { CardPrice } from '@/site/cardPrice';

import { useT } from '../i18n';

export function FromPrice({ price, original }: CardPrice) {
  const t = useT('propertyCard');
  return (
    <AppText variant="small" color="ombra70">
      {original !== undefined ? (
        <AppText variant="date" color="ombra45" style={styles.struck}>
          {`€${original}`}
        </AppText>
      ) : null}
      {original !== undefined ? ' ' : null}
      {t.rich('priceRich', {
        price,
        b: (chunks) => (
          <AppText key="price" variant="price" color={original !== undefined ? 'corallo' : 'ombra'}>
            {chunks}
          </AppText>
        ),
      })}
    </AppText>
  );
}

const styles = StyleSheet.create({ struck: { textDecorationLine: 'line-through' } });
