// Aptica leggera. Su Android si usa il feedback di sistema (rispetta l'impostazione «vibrazione
// al tocco» e non chiede permessi). Un telefono senza motore non deve dare errori.
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const ignore = () => undefined;

/** Alla pressione di un pulsante, di un riquadro o di una scheda toccabile. */
export function tapHaptic(): void {
  const done =
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Context_Click)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  done.catch(ignore);
}

/** Al cambio di scheda. */
export function selectionHaptic(): void {
  const done =
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Segment_Tick)
      : Haptics.selectionAsync();
  done.catch(ignore);
}
