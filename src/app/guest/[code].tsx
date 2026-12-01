import { useLocalSearchParams } from 'expo-router';

import { GuestCodeHub } from '@/features/events/hub/GuestHubScreens';

export default function GuestCodeScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  return <GuestCodeHub key={code} testID="route:guest/[code]" code={code ?? ''} />;
}
