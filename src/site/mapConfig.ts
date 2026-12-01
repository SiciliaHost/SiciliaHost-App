// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/mapConfig.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/mapConfig.ts
// Shared constants for the property map. Tiles come from OpenStreetMap by default; a hosted
// provider can be swapped in with NEXT_PUBLIC_MAP_TILE_URL (same {z}/{x}/{y} template) and no
// code change if the public OSM tile server ever becomes too busy for us.
export const TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

// Attribution is required by the OSM tile usage policy.
export const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

// Public area map: can zoom OUT freely but never in past ~street-block level, so a visitor
// can't just keep tightening toward the house.
export const AREA_ZOOM = { min: 12, max: 15, initial: 15 } as const;
// Guest Hub (confirmed booking): free zoom down to individual buildings.
export const EXACT_ZOOM = { min: 10, max: 19, initial: 17 } as const;

// Mirrors of tailwind.config.ts tokens (cielo, ombra, sole) -- Leaflet paints SVG paths with
// literal colours, it cannot read Tailwind classes. Keep in sync with the config.
export const MAP_COLORS = { cielo: '#1C63C4', ombra: '#211E18', sole: '#EBA83B' } as const;

// Zoom buttons are inline SVG, not text glyphs (DESIGN.md: no glyph icons).
const SVG_ATTRS =
  'aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"';
export const ZOOM_IN_SVG = `<svg ${SVG_ATTRS}><path d="M8 3v10M3 8h10"/></svg>`;
export const ZOOM_OUT_SVG = `<svg ${SVG_ATTRS}><path d="M3 8h10"/></svg>`;
