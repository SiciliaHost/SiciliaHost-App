import { useLocalSearchParams } from 'expo-router';

import { MyStayHub } from '@/features/events/hub/GuestHubScreens';

export default function HubBookingIdScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  return <MyStayHub key={bookingId} testID="route:hub/[bookingId]" bookingId={bookingId ?? ''} />;
}
