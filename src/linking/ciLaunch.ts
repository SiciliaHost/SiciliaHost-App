// Rete di sicurezza della CI iOS: `xcrun simctl launch … -shDevFormati 1` apre la schermata di
// prova anche se il simulatore chiede conferma per il link siciliahost://dev/formati. Gli
// argomenti di lancio arrivano in NSUserDefaults. Porta SOLO a dev/formati.
import { Platform, Settings } from 'react-native';

export function ciWantsFormats(): boolean {
  if (Platform.OS !== 'ios') return false;
  try {
    return !!Settings.get('shDevFormati');
  } catch {
    return false; // modulo nativo assente (test)
  }
}
