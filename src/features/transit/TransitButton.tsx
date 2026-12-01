// Il pulsante che i mondi della Guida mettono vicino a un luogo: apre /guida/partenze con la
// meta. Non importa nulla di nativo (né la posizione né la mappa): costa quanto un pulsante.
import { useRouter } from 'expo-router';
import type { StyleProp, ViewStyle } from 'react-native';

import { Button, Icon } from '@/ui';

import type { Destination } from './types';
import { useTransitT } from './useT';

export interface TransitButtonProps {
  destination: Destination;
  /** La casa, solo se si conosce il punto esatto (Guest Hub): offre «Da {casa}» come partenza. */
  home?: Destination | null;
  /** Predefinito: «Bus e tram: prossime partenze». */
  label?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function TransitButton({ destination, home, label, style, testID = 'transit-button' }: TransitButtonProps) {
  const router = useRouter();
  const t = useTransitT('button');
  const open = () =>
    router.push({
      pathname: '/guida/partenze',
      params: {
        name: destination.name,
        lat: String(destination.lat),
        lng: String(destination.lng),
        ...(home ? { fromName: home.name, fromLat: String(home.lat), fromLng: String(home.lng) } : {}),
      },
    });
  return (
    <Button
      variant="secondary"
      label={label ?? t('label')}
      accessibilityHint={t('hint', { name: destination.name })}
      icon={<Icon name="bus" size={20} />}
      onPress={open}
      style={style}
      testID={testID}
    />
  );
}
