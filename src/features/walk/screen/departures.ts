import type { Href } from 'expo-router';

/** Le prossime partenze verso la meta di partenza: chi le apre è alla fermata, e da lì si parte. */
export const departuresHref = ({ name, lat, lng }: { name: string; lat: number; lng: number }): Href => ({
  pathname: '/guida/partenze',
  params: { name, lat: String(lat), lng: String(lng) },
});
