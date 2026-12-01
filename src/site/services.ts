// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/services.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
import { SERVICE_CATEGORIES } from './types';
import type { PublicService } from './api';

export function groupServices(services: PublicService[]) {
  return SERVICE_CATEGORIES.map((category) => ({
    category,
    items: services.filter((s) => s.category === category),
  })).filter((group) => group.items.length > 0);
}

// What a guest scans for first, in this order. Everything else follows in the host's own order.
const PRIORITY = [
  'wifi',
  'air_conditioning',
  'kitchen',
  'washing_machine',
  'parking',
  'pool',
  'sea_view',
  'terrace_balcony',
  'heating',
  'tv',
  'workspace',
  'dishwasher',
];

export function previewServices(services: PublicService[], limit: number): PublicService[] {
  const rank = (s: PublicService) => {
    const i = PRIORITY.indexOf(s.key);
    return i === -1 ? PRIORITY.length : i;
  };
  return services
    .map((service, index) => ({ service, index }))
    .sort((a, b) => rank(a.service) - rank(b.service) || a.index - b.index)
    .slice(0, limit)
    .map((x) => x.service);
}
