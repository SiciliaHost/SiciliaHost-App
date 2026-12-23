// Le pose del Cactus, rese dal modello 3D con tools/cactus/ (600 px: 200 pt @3x). Inquadratura e
// scala sono le stesse per tutte, quindi si possono sovrapporre in dissolvenza.
export type CactusPose = 'guide' | 'story' | 'arrived' | 'lost';

export const CACTUS_IMAGES: Record<CactusPose, number> = {
  guide: require('../../../../assets/cactus/guide.png'),
  story: require('../../../../assets/cactus/story.png'),
  arrived: require('../../../../assets/cactus/arrived.png'),
  lost: require('../../../../assets/cactus/lost.png'),
};
