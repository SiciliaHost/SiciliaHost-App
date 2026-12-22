// L'API pubblica della Guida di Palermo verso la home e verso i mondi. Contratto e istruzioni:
// README.md di questa cartella.
export { GuideTiles, type GuideTilesProps } from './components/GuideTiles';
export { GuideShortcuts } from './components/GuideShortcuts';
export { GuideWorld, GuideSection, useWorldStyle, type GuideWorldProps, type GuideSectionProps } from './components/GuideWorld';
export { PlaceCard, type PlaceCardProps } from './components/PlaceCard';
export { StatusLine, statusLabel } from './components/StatusLine';
export { SourceNote, sourceHost } from './components/SourceNote';
export { WorldArt, ART_FIELD, type WorldArtProps } from './art/WorldArt';
export { GUIDE_WORLD_IDS, WORLD_STYLES, SEA_TEAL, isGuideWorld, type GuideWorldId, type WorldStyle } from './worlds';
export type { GuideOrigin, GuidePlace, GuideText, LatLng, Sourced, TimeRange, Weekday, WeeklyHours } from './model';
export { WEEKDAYS } from './model';
export { ALWAYS_OPEN, everyDay, isOpenNow, nextOpening, openStatus, romeInstant, formatMinutes, toMinutes, type NextOpening, type OpenStatus } from './hours';
export { PALERMO_CENTER, distanceKm, distanceLabel, formatDistance } from './geo';
export { nativeMapUrl, transitUrl, openTransit, openInMaps, openUrl, safeWebUrl, telUrl, type MapTarget } from './links';
export { isInAmatArea, AMAT_AREA, AIRPORT_PMO } from './transitZone';
export { useGuideActions } from './useGuideActions';
export { useGuideText, pickText, gt } from './localized';
export { useGuideT, useSiteT, type GuideTranslate } from './useT';
