// Le foto della casa: la galleria comune di `src/ui` (le foto delle case non hanno un credito).
import { PhotoGallery } from '@/ui';

export function Gallery({ photos, title }: { photos: string[]; title: string }) {
  return <PhotoGallery name={title} photos={photos.map((uri) => ({ source: { uri } }))} />;
}
