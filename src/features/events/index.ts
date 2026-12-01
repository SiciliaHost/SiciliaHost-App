// L'API pubblica dell'area D verso le altre aree (la home usa il primo piano degli eventi).
export { FeaturedEventsRail, type FeaturedEventsRailProps } from './components/FeaturedEventsRail';
export { useFeaturedEvents, type UseFeaturedEvents } from './useFeaturedEvents';
export { featuredEvents, FEATURED_DEFAULTS, isLongEvent, type FeaturedEntry, type FeaturedOptions } from './list/featured';
