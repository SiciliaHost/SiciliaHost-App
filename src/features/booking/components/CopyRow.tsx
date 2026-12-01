// Un dato da riportare nel bonifico: etichetta, valore (selezionabile) e «Copia». Dopo la copia
// il pulsante dice «copiato» per due secondi e lo annuncia ai lettori di schermo.
import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { AppText, Button } from '@/ui';

import { useT } from '../format';

export interface CopyRowProps {
  label: string;
  value: string;
  /** Ciò che finisce negli appunti, se diverso da ciò che si legge (IBAN senza spazi). */
  copyValue?: string;
  /** Il valore è un importo: si legge in monospazio. */
  figure?: boolean;
  /** Se c'è, «Copia» diventa l'invito della schermata: pulsante pieno sotto il valore. */
  prominentLabel?: string;
}

export function CopyRow({ label, value, copyValue, figure = false, prominentLabel }: CopyRowProps) {
  const t = useT('depositPayment');
  const a = useT('app.booking.deposit');
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    if (state !== 'copied') return;
    const timer = setTimeout(() => setState('idle'), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await Clipboard.setStringAsync(copyValue ?? value);
      setState('copied');
      AccessibilityInfo.announceForAccessibility(a('copiedField', { field: label }));
    } catch {
      setState('failed');
    }
  }

  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <View style={styles.texts}>
          <AppText variant="caption" color="ombra45">
            {label}
          </AppText>
          <AppText variant={figure ? 'price' : 'bodyStrong'} selectable>
            {value}
          </AppText>
        </View>
        {prominentLabel ? null : (
          <Button
            variant="link"
            label={state === 'copied' ? t('copied') : t('copy')}
            accessibilityHint={a('copyField', { field: label })}
            onPress={() => void copy()}
          />
        )}
      </View>
      {prominentLabel ? (
        <Button
          label={state === 'copied' ? t('copied') : prominentLabel}
          accessibilityHint={a('copyField', { field: label })}
          onPress={() => void copy()}
        />
      ) : null}
      {state === 'failed' ? (
        <AppText variant="small" color="coralloFondo" accessibilityRole="alert">
          {a('copyFailed')}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  texts: { flex: 1, gap: 2 },
});
