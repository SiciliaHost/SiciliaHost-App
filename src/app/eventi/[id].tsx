import { useLocalSearchParams } from 'expo-router';

import { EventDetailScreen } from '@/features/events/detail/EventDetailScreen';

export default function EventDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EventDetailScreen key={id} id={id ?? ''} />;
}
