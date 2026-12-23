// File copiato dal sito (SiciliaHost, ref 7bdfba1f7e0a926d9aef31ce81ba07feb85aa751): site/src/lib/mapPins.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/mapPins.ts

// Room one price pill takes on screen (px), a little more than its drawn box so stacked pills
// never touch.
export const PIN_BOX = { width: 66, height: 31 };

// Homes a few streets apart land on the same spot at the zoom that shows the whole province: one
// pill would hide the others. Pills that would overlap are stacked upwards from the southernmost,
// each still its own button. Returns the vertical offset per home in px (0 = on its point,
// negative = moved up).
export function stackOffsets(points: { id: string; x: number; y: number }[]): Map<string, number> {
  const placed: { x: number; y: number }[] = [];
  const offsets = new Map<string, number>();
  for (const point of [...points].sort((a, b) => b.y - a.y || a.x - b.x)) {
    let dy = 0;
    while (
      placed.some((box) => Math.abs(box.x - point.x) < PIN_BOX.width && Math.abs(box.y - (point.y + dy)) < PIN_BOX.height)
    ) {
      dy -= PIN_BOX.height;
    }
    placed.push({ x: point.x, y: point.y + dy });
    offsets.set(point.id, dy);
  }
  return offsets;
}
